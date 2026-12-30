import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CostFigure, HnswFigure, IvfFigure, SemanticMapFigure, SimilarityFigure } from "./widgets/vector-search";

function NearestPicture() {
  const A: [number, number][] = [[40, 40], [58, 32], [66, 52], [48, 60], [34, 56]];
  const B: [number, number][] = [[176, 118], [200, 126], [214, 104], [194, 90], [222, 128]];
  const D: [number, number][] = [[84, 132], [100, 146], [70, 148], [94, 120]];
  const near = [B[1], B[3], B[0]];
  return (
    <svg viewBox="0 0 260 170" className="h-auto w-full max-w-sm" role="img" aria-label="Dots in three clusters, a query star near the lower right cluster, and its three nearest dots circled">
      {A.map((p, i) => <circle key={`a${i}`} cx={p[0]} cy={p[1]} r="5" fill="#2563eb" />)}
      {B.map((p, i) => <circle key={`b${i}`} cx={p[0]} cy={p[1]} r="5" fill="#ea580c" />)}
      {D.map((p, i) => <circle key={`d${i}`} cx={p[0]} cy={p[1]} r="5" fill="#059669" />)}
      {near.map((p, i) => <circle key={`n${i}`} cx={p[0]} cy={p[1]} r="11" fill="none" stroke="#111827" strokeWidth="2" />)}
      {near.map((p, i) => <line key={`l${i}`} x1="196" y1="110" x2={p[0]} y2={p[1]} stroke="#111827" strokeWidth="1" strokeDasharray="3 3" />)}
      <text x="196" y="115" textAnchor="middle" fontSize="20" fill="#dc2626">★</text>
      <text x="196" y="80" textAnchor="middle" fontSize="11" fill="#dc2626" fontWeight="700">query</text>
      <text x="52" y="82" textAnchor="middle" fontSize="11" fill="#2563eb">refunds</text>
      <text x="84" y="164" textAnchor="middle" fontSize="11" fill="#059669">passwords</text>
      <text x="206" y="154" textAnchor="middle" fontSize="11" fill="#ea580c">shipping</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        You are on a big street map and want the nearest tea stall. A computer has the same problem when it hunts for the passages closest in meaning to
        your question. This lesson shows how it turns text into positions, measures closeness, and searches millions of them without checking each one.
      </Lead>

      <BigIdea
        hook="Meaning becomes position: turn every text into a point. Then searching means finding the points nearest to the question."
        because="A trained program, called an embedding model, places texts with similar meaning close together. So closeness can stand in for matching words. With millions of points, a shortcut called an index checks only a small part of them. The price: it can miss a near one."
        mnemonic="One ruler for everything: turn documents and questions into points with the same model."
      >
        <NearestPicture />
      </BigIdea>

      <Section id="by-hand" title="The nearest tea stall" eyebrow="Start here">
        <p>
          Eight tea stalls sit on a street map. Each position is written as (blocks across, blocks up). A road runs straight up the map at 5 blocks
          across. You stand at (4, 5), just west of it. You walk along streets, so the gap to a stall is blocks across plus blocks up.
        </p>
        <p>West of the road: A (1, 8), B (2, 3), C (2, 6), D (1, 1). East of it: E (6, 5), F (8, 8), G (9, 2), H (7, 1).</p>
        <QuickCheck
          kind="predict"
          question="To save time, you check only the 4 stalls on your side of the road. Will you find the closest stall?"
          options={["Yes: the closest stall is always on your side", "Not for sure: a closer one can be just across the road", "Yes, because half of the stalls are enough"]}
          answer={1}
          explanation="Not for sure. Your side’s best is C, 3 blocks away. E is only 2 blocks away, just across the road, and you never looked at it."
        />
        <CompareTable
          head={["How you search", "Checks", "3 closest"]}
          rows={[
            ["All stalls", "8", "E 2, C 3, B 4"],
            ["Your side", "4", "C 3, B 4, A 6"],
          ]}
          caption="Each letter is followed by its walk in blocks."
        />
        <p>
          Checking half the stalls did half the work. But you found only 2 of the true 3 closest (C and B), and you missed the closest one, E.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A position written as numbers, like (4, 5)", "vector (for text, hundreds of numbers long)"],
            ["How far apart two positions are", "distance (there are several ways to measure it)"],
            ["Checking all 8 stalls", "exact search, or brute force"],
            ["Checking only some stalls to save time", "approximate search"],
            ["Sorting stalls into areas beforehand", "clustering; an index built this way is called IVF"],
            ["Share of the true closest you found: 2 of 3", "recall (here recall@3)"],
          ]}
        />
      </Section>

      <Section id="embeddings" title="Texts as points" eyebrow="Basics">
        <p>
          A <strong>sentence embedding</strong> is a vector made for a whole sentence, paragraph or document. A program called an embedding model makes
          it. The model is trained so that texts with similar meaning get vectors that are close. Real models output hundreds to thousands of numbers
          (768 and 1,536 are common). Here we use <strong>2</strong>, so you can see them. The positions below were placed by hand; a real model would
          learn them.
        </p>
        <p>
          Why not just search for words? Because words and meaning are different things. “How do I get my money back?” and “Refund policy for returned
          items” share <em>no</em> important word, yet they ask the same thing. “Track my order” and “Track the storm” share a word, yet they have
          nothing to do with each other. A vector search compares meaning, not spelling.
        </p>
        <SemanticMapFigure />
        <Callout kind="note" title="How is the score computed here?">
          Each sentence is a point (x, y). The score is the <strong>cosine similarity</strong> between the question’s vector (the query) and the sentence’s
          vector. It looks at the angle between the two, seen from the centre of the map (the dashed grey line). Next, we see why cosine is the usual choice.
        </Callout>
      </Section>

      <Section id="measures" title="Three ways to measure closeness" eyebrow="Core">
        <p>Given two vectors <Tex>{String.raw`a`}</Tex> and <Tex>{String.raw`b`}</Tex>, three scores are common. First, the signs used in the table:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><Tex>{String.raw`a_i`}</Tex> is the i-th number of <Tex>{String.raw`a`}</Tex>, and <Tex>{String.raw`\sum_i`}</Tex> means “add up over every i”.</li>
          <li><Tex>{String.raw`\lVert a\rVert`}</Tex> is the length of <Tex>{String.raw`a`}</Tex>: how far its point is from the centre.</li>
        </ul>
        <p>
          For example, with <Tex>{String.raw`a=(3,4)`}</Tex> and <Tex>{String.raw`b=(4,3)`}</Tex>: the dot product is 3 × 4 + 4 × 3 = 24. Each length is 5,
          so the cosine is 24 ÷ 25 = 0.96. The straight-line gap is about 1.41.
        </p>
        <CompareTable
          head={["Measure", "Formula", "Looks at", "Closer means"]}
          rows={[
            ["Dot product", <Tex key="d">{String.raw`a\cdot b=\sum_i a_i b_i`}</Tex>, "Direction and length", "higher"],
            ["Cosine similarity", <Tex key="c">{String.raw`\dfrac{a\cdot b}{\lVert a\rVert\,\lVert b\rVert}`}</Tex>, "Direction only", "higher (max 1)"],
            ["Euclidean distance", <Tex key="e">{String.raw`\lVert a-b\rVert`}</Tex>, "Straight-line gap", "lower (min 0)"],
          ]}
        />
        <p>
          Here is the key fact. Suppose both vectors have length 1 (<strong>unit vectors</strong>). Making a vector length 1 is called normalising it. Then
          the squared distance works out to this:
        </p>
        <Formula
          tex={String.raw`\lVert a-b\rVert^2=\lVert a\rVert^2+\lVert b\rVert^2-2\,a\cdot b = 2-2\cos\theta`}
          label="Unit vectors: all three measures agree"
          where={[
            [String.raw`a,\ b`, "the two vectors being compared"],
            [String.raw`\lVert a-b\rVert^2`, "the straight-line gap between them, squared"],
            [String.raw`a\cdot b`, "their dot product: multiply matching numbers, then add"],
            [String.raw`\theta`, "the angle between the two vectors"],
            [String.raw`\cos\theta`, "cosine similarity, which equals the dot product when both lengths are 1"],
            [String.raw`\lVert a\rVert=\lVert b\rVert=1`, "both vectors normalised to length 1"],
          ]}
        >
          <strong>In words:</strong> take a = (0.8, 0.6) and b = (1, 0). Their cosine is 0.8, so the squared gap is 2 − 2 × 0.8 = 0.4. A higher cosine means
          a smaller gap, so all three scores put candidates in the same order.
        </Formula>
        <QuickCheck
          kind="predict"
          question="Two unit vectors have cosine similarity 0.8. What is the squared Euclidean distance between them?"
          options={["0.2", "0.4", "0.8", "1.6"]}
          answer={1}
          explanation="Squared distance = 2 − 2 × cosine = 2 − 1.6 = 0.4. Cosine 1 gives 0 (same point) and cosine 0 gives 2. Turn on “normalise” in the figure below and read the last column to see it for six vectors."
        />
        <SimilarityFigure />
        <Trap
          title="“A cosine of 0.9 means the two texts are 90% the same”"
          wrong="Model X gives two passages 0.90, so they are 90% alike. Use 0.8 as the cut-off everywhere."
          right="Cosine is a ranking score, not a percentage. Model X may give 0.90 to two almost identical texts, while model Y gives 0.60 to the same pair. Compare scores only within one model, and choose a cut-off by testing on your own data."
          why="Different models spread their vectors differently, so the numbers have no common scale."
        />
        <Callout kind="tip" title="Which one should I use?">
          Use the measure the embedding model was trained with (check its documentation). Many models return unit-length
          vectors, and then it does not matter. For vectors that are <em>not</em> unit length, the dot product rewards long
          vectors, which is sometimes wanted and often not.
        </Callout>
      </Section>

      <Section id="exact" title="Exact search and why it gets slow" eyebrow="Core">
        <p>
          The simplest search is <strong>brute force</strong> (also called a <em>flat</em> index): compare the query with every stored vector and keep
          the best k. With N vectors of d numbers each, that is about <Tex>{String.raw`N\times d`}</Tex> multiply-adds per query (one multiplication
          and one addition each). This is written O(N·d): the work grows with N times d. The result is always exact. It is also the yardstick every
          faster method is measured against.
        </p>
        <CostFigure />
        <p>
          For N = 10 million and d = 768 that is 7,680,000,000 multiply-adds for a single question. The machine must also read about 30 GB of vectors (4
          bytes per number). A chatbot has to answer quickly, so we need a way to skip most of the vectors. The price: we can no longer promise to find
          the exact nearest ones.
        </p>
        <CodeBlock
          title="Brute-force search with NumPy (exact)"
          lang="python"
          code={`import numpy as np

docs = np.array([[0.6, 0.8], [1.0, 0.0], [0.8, 0.6],
                 [-0.6, 0.8], [0.0, -1.0]])   # 5 unit vectors
query = np.array([0.8, 0.6])                    # also unit length

scores = docs @ query            # dot product = cosine for unit vectors
top = np.argsort(-scores)[:3]    # indices of the 3 best
print(top, scores[top].round(2))

d2 = ((docs - query) ** 2).sum(axis=1)
print(np.allclose(d2, 2 - 2 * scores))   # squared distance = 2 - 2*cosine`}
          output={`[2 0 1] [1.   0.96 0.8 ]
True`}
        />
      </Section>

      <Section id="ann" title="Approximate nearest neighbour (ANN) search" eyebrow="Advanced">
        <p>
          <strong>ANN</strong> indexes give up a little accuracy for a lot of speed. We measure the loss with <strong>recall@k</strong>. Find the true k
          nearest vectors by brute force. Recall@k is the share of them that the index also returned. Two designs power most vector search.
        </p>
        <SubHeading>IVF: open only the nearest cells</SubHeading>
        <p>
          <strong>IVF</strong> (inverted file) first groups the stored vectors into cells, using a method called <strong>k-means</strong>. Each cell has
          a centre (its centroid). Every vector is listed under its nearest centre. For a query, we compare it with the centres only. Then we open the{" "}
          <code>nprobe</code> closest cells and check just the vectors inside them.
        </p>
        <QuickCheck
          kind="predict"
          question="An IVF index has 6 cells and you search with nprobe = 1. Will it always find the true nearest neighbour?"
          options={[
            "Yes: the query's nearest centre always holds its nearest vector",
            "No: the true nearest vector can sit just across a cell border",
            "Yes, but only if k-means converged",
          ]}
          answer={1}
          explanation="Cells are cut by the centres, not by the query. A query near a border has neighbours in two or more cells, and nprobe = 1 opens only one. It is the tea stall across the road again. Drag the query to a border in the figure below to see a red ring appear."
        />
        <IvfFigure />
        <p>
          Opening more cells raises recall and raises work. The bars show it on this toy: opening all 6 cells is brute force (100% recall, 100% of the
          work). Then you tune nprobe on your own data.
        </p>
        <Callout kind="note" title="Going deeper: how many cells?">
          Real systems often start with a number of cells near the square root of N, then adjust from there.
        </Callout>
        <SubHeading>HNSW: walk a layered graph</SubHeading>
        <p>
          <strong>HNSW</strong> (Hierarchical Navigable Small World) links nearby vectors into a graph: points joined by lines. Upper layers keep only a
          few points, so one hop there covers a long distance, like a highway before local roads. Search enters at the top. It keeps hopping to a linked
          point that is closer to the query. When none is closer, it drops to the next layer from that point. On layer 0 (all points) it keeps a
          shortlist of the <code>ef</code> best candidates, called the beam.
        </p>
        <HnswFigure />
        <Callout kind="note" title="Going deeper: how this figure is simplified">
          Real HNSW inserts points one at a time. It picks links with a rule of thumb that keeps the graph well connected. Its settings are{" "}
          <code>M</code> (links per point) and <code>efConstruction</code> (beam width while building). Here every point is linked to its 4 nearest
          points in its layer, and layers are given by a fixed random draw. The search itself (always step closer, then a beam of width ef) follows the
          real idea.
        </Callout>
        <Trap
          title="“ANN search returns the exact nearest neighbours”"
          wrong="The index returned 10 results, so these are the 10 closest vectors."
          right="They are probably close, not guaranteed closest. A greedy search (always taking the step that looks best now) can stop at a point that only looks best nearby. IVF can miss a neighbour in an unopened cell. Measure recall@k against brute force on a sample of queries, then raise nprobe or ef until it is high enough."
          why="Skipping vectors is where the speed comes from, and also where the misses come from."
        />
        <CompareTable
          caption="Three index types at a glance (qualitative)"
          head={["Index", "How it skips work", "Setting you turn", "Good to know"]}
          rows={[
            ["Flat (brute force)", "It does not", "none", "Exact; fine up to about hundreds of thousands of vectors"],
            ["IVF", "Opens only nprobe cells", "nprobe", "Needs a first learning step (k-means); often combined with compression (storing vectors in fewer bytes)"],
            ["HNSW", "Greedy walk on a layered graph", "ef", "Fast and accurate; the graph costs extra memory"],
          ]}
        />
      </Section>

      <Section id="practice" title="In practice" eyebrow="Advanced">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Tools.</strong> <em>FAISS</em> is a library of flat, IVF and HNSW indexes you run in your own process.{" "}
            <em>pgvector</em> adds vector columns and indexes to PostgreSQL (a common database). Dedicated vector databases wrap HNSW or IVF-style indexes
            with storage, spare copies and a way for your program to call them (an API). The ideas above are what their settings control.
          </li>
          <li>
            <strong>Metadata filters.</strong> Metadata means labels on each document, such as its date or owner. Real queries say “only documents from 2024” or “only this customer’s files”. The
            index must combine the vector search with that filter. Filtering after the search can leave you with too few
            results, so check how your database handles it.
          </li>
          <li>
            <strong>Same model for documents and queries.</strong> Each embedding model has its own space. Vectors from two
            models cannot be compared, even when they have the same length.
          </li>
          <li>
            <strong>Changing the model means re-embedding everything</strong> and rebuilding the index. Plan for it.
          </li>
          <li>
            <strong>Chunk size matters.</strong> You embed chunks (pieces of a document), not whole files. A chunk that is too
            big blurs several topics into one point; one that is too small loses context. See <Link className="underline" href="/gen-ai/rag">RAG</Link> for chunking, and{" "}
            <Link className="underline" href="/gen-ai/advanced-rag">better RAG</Link> for hybrid search, which mixes matching exact words with vectors.
          </li>
        </ul>
        <QuickCheck
          question="Your team switches to a newer embedding model with a different vector length. What must you do with the existing index?"
          options={[
            "Nothing: old and new vectors can live in the same index",
            "Re-embed every document with the new model and rebuild the index",
            "Re-embed only the queries",
          ]}
          answer={1}
          explanation="The two models define different spaces, so old vectors mean nothing next to new ones (and may not even have the same length). Documents and queries must always come from the same model."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip through these once now, then again tomorrow.</p>
        <RecallCards
          cards={[
            {
              front: "Cost of one exact (brute-force) search?",
              back: "N × d multiply-adds: the query is compared with all N vectors of d numbers. N = 10 million, d = 768 gives 7.68 billion.",
            },
            {
              front: "Unit vectors: how do squared distance and cosine relate?",
              back: "‖a − b‖² = 2 − 2·cos. Cosine 0.8 gives 0.4; cosine 1 gives 0; cosine 0 gives 2. Same ranking, opposite direction.",
            },
            {
              front: "When do cosine, dot product and Euclidean distance rank the same?",
              back: "When all vectors have length 1. Then cosine = dot product and distance depends only on the dot product.",
            },
            {
              front: "Why does the dot product favour long vectors?",
              back: "a·b = ‖a‖‖b‖cos. A longer vector scores higher even with a worse direction. Cosine divides the lengths out.",
            },
            {
              front: "Why must queries and documents use the same embedding model?",
              back: "Each model has its own space; its axes mean different things. Vectors from two models cannot be compared. Change the model, re-embed everything.",
            },
            {
              front: "Cosine 0.9 means the texts are 90% the same. True?",
              back: "No. It is a ranking score, not a percentage. Scales differ between models, so compare only within one model and tune thresholds on your data.",
            },
            {
              front: "ANN search returns the exact nearest neighbours. True?",
              back: "No. It is approximate: recall@k can be below 1. A larger nprobe (IVF) or ef (HNSW) raises recall but costs time.",
            },
            {
              front: "IVF: 100 vectors in 5 equal cells, nprobe = 2. How many are scanned?",
              back: "2 × 20 = 40 vectors (40% of the work), plus 5 centre comparisons. Recall depends on whether the true neighbours sit in those 2 cells.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/embeddings", title: "Embeddings & word2vec", why: "How a model learns to place similar words close together; here we embed whole sentences." },
            { href: "/gen-ai/rag", title: "RAG", why: "This lesson is its retrieval half: chunk, embed, search, then answer." },
            { href: "/gen-ai/advanced-rag", title: "Better RAG", why: "Hybrid search, reranking and measuring recall of the retriever." },
            { href: "/machine-learning/knn", title: "k-nearest neighbors", why: "Vector search is k-NN at scale: same idea, plus an index to avoid checking every point." },
            { href: "/machine-learning/k-means", title: "k-means clustering", why: "IVF uses k-means to cut the space into cells." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Embedding", body: "A model maps text to a vector so that similar meaning means nearby points. Search = find the nearest points to the query." },
            { title: "Measures", body: "Dot product (direction and length), cosine (direction only), Euclidean distance. For unit vectors: cosine = dot and ‖a − b‖² = 2 − 2·cos, so all three agree." },
            { title: "Exact search", body: "Brute force costs O(N·d) per query. Always exact, too slow for tens of millions of vectors." },
            { title: "IVF and HNSW", body: "IVF opens only the nprobe nearest k-means cells. HNSW walks a layered graph greedily with a beam of width ef. Both are approximate; measure recall@k." },
            { title: "Practice", body: "Same model for documents and queries, re-embed on a model change, use metadata filters, and choose chunk size carefully." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Compare cosine similarity, dot product and Euclidean distance for vector search. When do they give the same ranking?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they agree on the order when every vector has length 1.
                </p>
                <p>
                  Dot product is <Tex>{String.raw`a\cdot b`}</Tex>: it grows with direction match and with vector length. Cosine is the dot
                  product divided by both lengths, so it uses direction only. Euclidean distance is the straight-line gap.
                </p>
                <p>
                  If every vector is normalised to length 1, cosine equals the dot product and{" "}
                  <Tex>{String.raw`\lVert a-b\rVert^2=2-2\cos\theta`}</Tex>, so all three produce the same ranking. Otherwise they can
                  differ: the dot product favours long vectors. In practice, use the metric the embedding model was trained
                  for; many models return unit vectors, so it rarely matters.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How does HNSW work, and why is it approximate?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it hops across a network of points toward the query, and can stop before reaching the true nearest.
                </p>
                <p>
                  HNSW builds a multi-layer proximity graph (points linked to their near neighbours). Layer 0 holds every vector, each linked to nearby ones; each higher layer
                  holds a random subset, so links there span long distances. A search enters at the top layer, repeatedly moves to
                  the neighbour closest to the query until none is closer, then descends a layer from that point. On layer 0 it keeps
                  a beam of <code>ef</code> candidates and returns the best.
                </p>
                <p>
                  It touches only a small part of the graph, so cost grows very slowly with N. It is approximate because greedy
                  moves can end in a local best with no path to the true nearest. Larger <code>ef</code> explores more and raises
                  recall at the cost of latency. Build parameters <code>M</code> and <code>efConstruction</code> trade graph quality
                  against memory and build time. The links also cost extra memory.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Explain IVF and the role of nprobe.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> sort the vectors into groups in advance, and nprobe says how many groups to open.
                </p>
                <p>
                  Run k-means on the vectors to make <code>nlist</code> cells and store each vector in the list of its nearest
                  centroid. At query time compare the query with the centroids, open the <code>nprobe</code> nearest cells, and
                  scan only their vectors. The work is roughly the centroid comparisons plus about nprobe/nlist of the data.
                </p>
                <p>
                  The weakness is the cell border: a true neighbour can lie in a cell that was not opened. Raising nprobe fixes that
                  and costs time; with nprobe = nlist it becomes brute force. It is often combined with compression of the stored
                  vectors (product quantisation: storing each as a short code) to save memory.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you choose the speed versus recall trade-off for an ANN index?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> measure both at several settings and take the cheapest one that is good enough.
                </p>
                <p>
                  Build ground truth (the correct answers): for a sample of real queries, run exact brute-force search. Then sweep the index knob (nprobe or
                  ef) and record recall@k and latency, the time per query (or queries per second) at each setting. Plot recall against latency and choose
                  the cheapest setting that meets your target.
                </p>
                <p>
                  Remember what you actually need: in RAG the goal is that the <em>relevant</em> chunk is in the results, not that
                  the results are the exact mathematical neighbours. Check end-to-end retrieval quality too.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How would you choose and evaluate an embedding model for your application?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> test a few models on your own questions and documents.
                </p>
                <p>
                  Build a small evaluation set from your own domain: real queries, each with the documents that should be found. Embed
                  with each candidate model and measure retrieval quality: recall@k, MRR or nDCG (the last two reward putting the right document near the top). Public leaderboards give a first
                  shortlist, but your data and language may behave differently.
                </p>
                <p>
                  Also compare practical limits: vector length (storage and speed grow with d), maximum input length (it limits chunk
                  size), languages, domain fit, and cost or latency of embedding. Test together with your chunking and, if used, hybrid
                  search and reranking.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What changes when you switch to a different embedding model?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> every document must be turned into a vector again.
                </p>
                <p>
                  Everything stored becomes invalid: each model has its own vector space, so old document vectors cannot be compared
                  with new query vectors, and the dimension may differ. You must re-embed all documents, rebuild the index, and
                  embed queries with the new model.
                </p>
                <p>
                  A safe rollout builds the new index beside the old one, compares them on the evaluation set, then switches
                  traffic. Similarity thresholds and index settings must be re-tuned, since score scales differ between models.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
