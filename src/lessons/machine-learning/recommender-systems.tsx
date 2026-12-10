import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ItemSimilarity, LatentMap, MFTrainer, RatingMatrix } from "./widgets/recommender-systems";

export default function Lesson() {
  return (
    <>
      <Lead>
        A recommender system answers one question: of the thousands of things this user has not seen, which few will they
        want? The data is a giant user-by-item matrix that is almost entirely empty, and the whole field is about filling
        the gaps sensibly. Collaborative filtering does it by borrowing from similar people and items; matrix
        factorization does it by discovering a handful of hidden tastes.
      </Lead>

      <Section id="the-problem" title="The ratings matrix and three families" eyebrow="Basics">
        <p>
          Rows are users, columns are items, and a cell holds a rating if the user gave one. Most cells are unknown, and
          that sparsity shapes every design choice. Below is a toy version with ten users and twelve movies. Rate a few
          movies in the You row and watch personalised picks appear.
        </p>
        <RatingMatrix />
        <CompareTable
          caption="The three families"
          head={["Family", "Signal it uses", "Strength", "Weakness"]}
          rows={[
            ["Content-based", "Item features (genre, text, image embeddings) matched to a user profile", "Works for brand-new items; explainable", "Needs good features; traps users in a bubble of similar things"],
            ["Collaborative", "Only the interaction matrix: who liked what", "Finds surprising, cross-genre taste; no feature engineering", "Cold start for new users and items; popularity bias"],
            ["Hybrid", "Both, e.g. item features feeding a learned embedding", "Covers cold start and keeps collaborative quality", "More moving parts to build and serve"],
          ]}
        />
        <Callout kind="definition" title="Explicit vs implicit feedback">
          Explicit feedback is a rating the user chose to give: sparse, biased toward people who bother, and on a 1 to 5
          scale. Implicit feedback is behaviour: clicks, watch time, purchases, skips. It is abundant and honest but
          noisy, and a missing entry does not mean dislike, only that the item was never shown. Most production systems
          are built on implicit data, so they optimise ranking quality rather than rating error.
        </Callout>
      </Section>

      <Section id="item-cf" title="Item-based collaborative filtering" eyebrow="Neighbourhood methods">
        <p>
          Treat every movie as a column vector of ratings. Two movies are similar when the same people rate them alike.
          Item-based CF scores an unseen movie by looking at the similar movies you did rate. Item neighbourhoods are
          more stable than user neighbourhoods (a movie&apos;s audience changes slowly), so item-item similarities can be
          precomputed offline.
        </p>
        <Formula
          tex={String.raw`\operatorname{sim}(i,j)=\frac{\sum_{u}(r_{ui}-\bar r_u)(r_{uj}-\bar r_u)}{\sqrt{\sum_u (r_{ui}-\bar r_u)^2}\;\sqrt{\sum_u (r_{uj}-\bar r_u)^2}}`}
          label="Adjusted cosine"
          where={[
            [String.raw`r_{ui}`, "rating of item i by user u"],
            [String.raw`\bar r_u`, "user u's average rating (removes the harsh-versus-generous bias)"],
            [String.raw`\sum_u`, "over users who rated both items"],
          ]}
        />
        <Formula
          tex={String.raw`\hat r_{ui}=\bar r_i+\frac{\sum_{j\in N(i)}\operatorname{sim}(i,j)\,(r_{uj}-\bar r_j)}{\sum_{j\in N(i)}|\operatorname{sim}(i,j)|}`}
          label="Prediction"
          where={[[String.raw`N(i)`, "the few most similar items that user u has rated"]]}
        />
        <ItemSimilarity />
        <QuickCheck
          question="In the figure, raw cosine (missing ratings counted as 0) gives high similarity to almost every pair. Why?"
          options={[
            "Because cosine is always positive",
            "Ratings are all positive and a missing value is 0, so the vectors point in a similar direction regardless of taste",
            "Because there are too few users",
            "Because the movies share genres",
          ]}
          answer={1}
          explanation="All-positive vectors share a large common component, so their angle is small whatever the taste. Mean-centering per user removes it, leaving a signed similarity where agreement is positive and disagreement negative."
        />
      </Section>

      <Section id="matrix-factorization" title="Matrix factorization" eyebrow="Latent factors">
        <p>
          Instead of comparing raw columns, assume a few hidden tastes explain everything. Give every user a vector{" "}
          <Tex>{String.raw`p_u\in\mathbb{R}^k`}</Tex> and every item a vector <Tex>{String.raw`q_i\in\mathbb{R}^k`}</Tex>;
          the predicted rating is their dot product, so the full matrix is approximated by a product of two thin matrices.
          Fit only on the cells you observed, and regularise, because with few ratings per user the factors would
          otherwise memorise them.
        </p>
        <Formula
          tex={String.raw`\min_{P,Q}\sum_{(u,i)\in\Omega}\bigl(r_{ui}-\mu-p_u^\top q_i\bigr)^2+\lambda\bigl(\lVert p_u\rVert^2+\lVert q_i\rVert^2\bigr)`}
          label="Regularised MF objective"
          where={[
            [String.raw`\Omega`, "the set of observed (user, item) pairs; unknown cells never enter the loss"],
            [String.raw`\mu`, "global mean (real systems also add user and item biases)"],
            [String.raw`\lambda`, "L2 strength; higher means smaller factors and smoother predictions"],
          ]}
        />
        <p>
          Two standard optimisers. SGD loops over observed ratings and nudges both vectors along the error:{" "}
          <Tex>{String.raw`p_u\leftarrow p_u+\eta\,(e_{ui}\,q_i-\lambda p_u)`}</Tex>, with{" "}
          <Tex>{String.raw`e_{ui}=r_{ui}-\hat r_{ui}`}</Tex> (and symmetrically for <Tex>{String.raw`q_i`}</Tex>). ALS fixes
          one factor matrix and solves the other exactly as a ridge regression, then swaps; it parallelises well and
          handles implicit data gracefully. Below, SGD runs live on the toy matrix.
        </p>
        <MFTrainer />
        <Callout kind="tip" title="Things to try">
          Set k to 8 and lambda to 0, then train: training RMSE collapses toward zero while the held-out error stays
          flat or rises. That gap is overfitting. Now raise lambda to about 0.2 and reset: the training fit is a little
          worse, but the held-out error improves. Finally try k = 1: one factor is enough to split the two audiences but
          misses finer structure.
        </Callout>
        <p>
          With k = 2 we can draw the factors directly. Nobody told the model about genres, yet users and movies
          self-organise by taste, and you can place a brand-new user in the same space from only a few ratings.
        </p>
        <LatentMap />
        <QuickCheck
          question="You evaluate a recommender by randomly hiding 10% of ratings and measuring RMSE on them. What is the biggest mismatch with how the model is used in production?"
          options={[
            "RMSE cannot be computed on hidden ratings",
            "Production ranks a short list of unseen items; a low rating error on observed items says little about whether the top 10 are good",
            "Random splits leak the item mean",
            "The hidden set is too small",
          ]}
          answer={1}
          explanation="Users only see the top few slots. Rating error treats a mistake at rank 500 like one at rank 1. Use ranking metrics (precision@k, recall@k, NDCG@k), ideally on a time-based split that mimics deployment."
        />
      </Section>

      <Section id="production" title="Metrics, architecture and cold start" eyebrow="In production">
        <SubHeadingMetrics />
        <p>
          Real systems are staged funnels because you cannot score millions of items per request. A two-tower model embeds
          users and items with separate neural networks so that item embeddings are precomputed and searched with
          approximate nearest neighbours; a heavier ranker then re-scores a few hundred candidates with rich cross-features.
        </p>
        <StepsList
          items={[
            { title: "Candidate retrieval", body: "User tower produces an embedding; an ANN index (FAISS, ScaNN, HNSW) returns the top few hundred items by dot product. Trained with sampled-softmax or in-batch negatives. Multiple retrievers (popular, recent, collaborative) are merged." },
            { title: "Ranking", body: "A gradient-boosted tree or deep network scores each candidate using user, item, context and interaction features, optimising click or watch probability, often with several heads." },
            { title: "Re-ranking", body: "Business rules and diversity: remove seen items, avoid ten near-duplicates, boost fresh content, enforce policy and fairness constraints." },
          ]}
        />
        <Callout kind="pitfall" title="Cold start and popularity bias">
          A new user has no row and a new item has no column, so the factors are untrained. Standard fixes: popularity or
          trending lists for brand-new users, onboarding questions, content-based or metadata-derived embeddings for new
          items, and exploration (bandits) so new items get impressions at all. Popularity bias is the opposite trap: items
          that are shown get clicked, get more data and get shown more. Counter it with debiasing, exposure-aware losses
          and diversity in re-ranking.
        </Callout>
        <p>
          For implicit feedback the objective changes: observed pairs are positives, and negatives are sampled from the
          unobserved ones (BPR) or all unobserved pairs get a low-confidence zero (weighted ALS).
        </p>
        <CodeBlock
          lang="python"
          title="Matrix factorization with SGD in numpy"
          highlightLines={[12, 13, 14, 15]}
          code={`import numpy as np

def mf_sgd(ratings, n_users, n_items, k=8, lr=0.05, lam=0.1, epochs=50, seed=0):
    # ratings: list of (user, item, rating) for OBSERVED cells only
    rng = np.random.default_rng(seed)
    mu = np.mean([r for _, _, r in ratings])
    P = 0.1 * rng.standard_normal((n_users, k))
    Q = 0.1 * rng.standard_normal((n_items, k))
    for _ in range(epochs):
        for idx in rng.permutation(len(ratings)):
            u, i, r = ratings[idx]
            err = r - (mu + P[u] @ Q[i])
            p_old = P[u].copy()
            P[u] += lr * (err * Q[i] - lam * P[u])
            Q[i] += lr * (err * p_old - lam * Q[i])
    return mu, P, Q

def recommend(u, mu, P, Q, seen, n=10):
    scores = mu + P[u] @ Q.T
    scores[list(seen)] = -np.inf          # never re-recommend what they have
    return np.argsort(-scores)[:n]`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Collaborative filtering uses only behaviour", body: "Similar users or similar items. Item-based is more stable and precomputable; always mean-center ratings and shrink similarities built from few co-raters." },
            { title: "MF learns hidden tastes", body: "R is approximated by mu + P Qᵀ, fit on observed cells only with L2 regularisation. Optimise with SGD or ALS; add user and item biases in practice." },
            { title: "k and lambda control capacity", body: "Large k with small lambda overfits sparse data. Tune on a held-out set and stop early if held-out error rises." },
            { title: "Judge rankings, not ratings", body: "RMSE measures rating error; users see a top-k list, so use precision@k, recall@k and NDCG@k on a time-based split, plus coverage and diversity." },
            { title: "Production is retrieve then rank", body: "Two-tower embeddings plus ANN retrieve candidates, a feature-rich ranker orders them, re-ranking adds diversity. Cold start needs content features and exploration." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between content-based and collaborative filtering?",
            a: "Content-based recommends items whose features resemble what the user liked before, so it needs item features but not other users. Collaborative filtering uses only the interaction matrix and recommends what similar users or similar items suggest, so it needs no features but fails for new users and items.",
          },
          {
            level: "Easy",
            q: "Why do we mean-center ratings before computing similarity?",
            a: "Users have different baselines: one gives everything 4 or 5, another is harsh. Raw cosine mostly measures that shared positive offset. Subtracting each user's mean leaves taste deviations, so similarity becomes signed and agreement actually means agreement.",
          },
          {
            level: "Medium",
            q: "Write the matrix factorization objective and explain why unknown cells are excluded.",
            a: "Minimise the sum over observed pairs of (r_ui - mu - p_u.q_i)^2 plus lambda times the squared norms of the factors. Unknown cells are not zeros; they are missing, and treating them as zero would teach the model that unseen means disliked. Only the observed set enters the loss, and the factors generalise to the rest.",
          },
          {
            level: "Medium",
            q: "SGD versus ALS for matrix factorization: when would you pick each?",
            a: "SGD is simple, handles streaming updates and arbitrary losses, but needs a learning rate and is sequential. ALS alternates exact ridge solves (each user or item is independent), parallelises across machines, converges in few iterations and extends cleanly to implicit feedback with confidence weights, at the cost of solving a k by k system per row.",
          },
          {
            level: "Medium",
            q: "How would you evaluate a recommender offline, and what can go wrong?",
            a: "Split by time (train on the past, test on the future) and compute top-k metrics: precision@k, recall@k, NDCG@k, plus coverage and diversity. Pitfalls: random splits leak the future, logged data is biased by the previous recommender (only shown items get feedback), and offline gains often fail to move online metrics, so confirm with an A/B test.",
          },
          {
            level: "Hard",
            q: "Design a recommender for a new streaming service with millions of items and strict latency.",
            a: "Retrieve then rank. Train a two-tower model on implicit feedback with in-batch negatives; precompute item embeddings into an ANN index and compute the user embedding at request time to get a few hundred candidates, merged with trending and recent-content retrievers. A ranker (GBDT or deep model) scores candidates with rich features; a re-ranker enforces diversity, freshness and business rules. Handle cold start with content embeddings, onboarding and bandit exploration, monitor for popularity bias and feedback loops, and validate with a time-based offline split then an online A/B test.",
          },
        ]}
      />
    </>
  );
}

function SubHeadingMetrics() {
  return (
    <>
      <p>
        RMSE asks how close the predicted rating is. A feed does not show ratings; it shows a short ranked list. So for
        top-k evaluation, compare the first k recommendations with the items the user actually engaged with later (the
        relevant set). Precision@k asks how much of the list was good, recall@k how much of the good stuff you caught, and
        NDCG rewards putting relevant items near the top.
      </p>
      <Formula
        tex={String.raw`\text{P@}k=\frac{|\text{rec}_k\cap\text{rel}|}{k},\qquad \text{R@}k=\frac{|\text{rec}_k\cap\text{rel}|}{|\text{rel}|},\qquad \text{NDCG@}k=\frac{\sum_{i=1}^{k}\frac{\text{rel}_i}{\log_2(i+1)}}{\text{IDCG@}k}`}
        label="Ranking metrics"
        where={[[String.raw`\text{IDCG@}k`, "the DCG of the ideal ordering, so NDCG lies in [0, 1]"]]}
      />
    </>
  );
}
