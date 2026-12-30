import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ItemSimilarity, LatentMap, MFTrainer, RatingMatrix } from "./widgets/recommender-systems";

/** Three friends, four films: one box is empty, and the matching friend's box fills it. */
function FriendsPicture() {
  const rows = [
    { name: "Asha", cells: ["3", "4", "5", "?"], y: 30 },
    { name: "Bala", cells: ["3", "4", "5", "4"], y: 64 },
    { name: "Chitra", cells: ["3", "2", "1", "1"], y: 98 },
  ];
  return (
    <svg
      viewBox="0 0 230 140"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Ratings table. Asha and Bala match on three films, so Bala's 4 fills Asha's empty box. Chitra's ratings run the other way."
    >
      <text x={132} y={18} fontSize={11} textAnchor="middle" fill="#52525b">
        four films
      </text>
      {rows.map((row) => (
        <g key={row.name}>
          <text x={52} y={row.y + 19} fontSize={12} textAnchor="end" fill="#52525b">
            {row.name}
          </text>
          {row.cells.map((c, i) => (
            <g key={i}>
              <rect x={62 + i * 36} y={row.y} width={32} height={28} rx={4} fill={c === "?" ? "#ffedd5" : "#e0e7ff"} stroke={i === 3 ? "#ea580c" : "none"} strokeWidth={2} />
              <text x={78 + i * 36} y={row.y + 19} fontSize={13} textAnchor="middle" fill="#18181b">
                {c}
              </text>
            </g>
          ))}
        </g>
      ))}
      <text x={220} y={136} fontSize={11} textAnchor="end" fill="#c2410c">
        same taste as Bala, so ? is about 4
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Your friend saw a film last week and rated it 4 out of 5. You have not seen it. Would you like it? That depends on whether you and that friend
          usually like the same things.
        </p>
        <p>
          A recommender system asks this for thousands of films, songs or products at once. From everything you have not seen, it picks the few you are
          most likely to want. We will guess one missing rating by hand, in two different ways.
        </p>
      </Lead>

      <BigIdea
        hook="To guess what you will like, borrow from people whose past choices match yours."
        because="Taste is fairly steady. Two people who agreed on many films are likely to agree on the next one, though not certain to."
      >
        <FriendsPicture />
      </BigIdea>

      <Section id="by-hand" title="Three friends, four films" eyebrow="Start here">
        <p>Three friends rated films from 1 (bad) to 5 (great). Asha has not seen Rooftop Run.</p>
        <CompareTable
          head={["Friend", "Laugh Riot", "Office Party", "Night Chase", "Rooftop Run"]}
          rows={[
            ["Asha", "3", "4", "5", "?"],
            ["Bala", "3", "4", "5", "4"],
            ["Chitra", "3", "2", "1", "1"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Bala gave Rooftop Run 4 and Chitra gave it 1. What would you guess for Asha?"
          options={["2.5, halfway between the two friends", "4, the same as Bala", "1, the same as Chitra", "There is no way to guess"]}
          answer={1}
          explanation="About 4. An average treats both friends as equally useful. But Bala agreed with Asha on all three shared films, while Chitra's ratings went the opposite way. The two methods below show this with numbers."
        />

        <SubHeading>Way 1: ask people with similar taste</SubHeading>
        <p>Compare only the three films that all of them rated. Ask: was each film above or below that person’s own average?</p>
        <CompareTable
          head={["Friend", "Average", "Laugh Riot", "Office Party", "Night Chase"]}
          rows={[
            ["Asha", "4", "−1", "0", "+1"],
            ["Bala", "4", "−1", "0", "+1"],
            ["Chitra", "2", "+1", "0", "−1"],
          ]}
        />
        <p>
          Now score how alike two rows are. Multiply them film by film and add up. Then divide by the length of each row (square the numbers, add, take
          the square root).
        </p>
        <StepsList
          items={[
            { title: "Asha and Bala", body: "1 + 0 + 1 = 2. Each row has length √2, so the score is 2 ÷ (√2 × √2) = +1. Same taste." },
            { title: "Asha and Chitra", body: "−1 + 0 − 1 = −2. The score is −2 ÷ (√2 × √2) = −1. Opposite taste." },
            { title: "Guess", body: "Use the friend with the closest taste. Bala gave Rooftop Run 4, so guess 4 for Asha." },
          ]}
        />

        <SubHeading>Way 2: give everyone two taste numbers</SubHeading>
        <p>
          Give each person two numbers: how much they like action, and how much they like comedy. Give each film two numbers: how much action it has,
          and how much comedy. To guess a rating, multiply matching numbers and add.
        </p>
        <p>
          Asha is (2, 1): likes action 2, comedy 1. Rooftop Run is (1.5, 1): action 1.5, comedy 1. So the guess is 2 × 1.5 + 1 × 1 = <strong>4</strong>.
        </p>
        <CompareTable
          head={["Film", "Action, comedy", "Asha (2, 1)"]}
          rows={[
            ["Laugh Riot", "0, 3", "0 + 3 = 3"],
            ["Office Party", "1, 2", "2 + 2 = 4"],
            ["Night Chase", "2, 1", "4 + 1 = 5"],
            ["Rooftop Run", "1.5, 1", "3 + 1 = 4"],
          ]}
          caption="The same two numbers explain all three ratings Asha gave, and then guess the fourth."
        />
        <p>We picked these numbers by hand. In a real system the computer finds them from the ratings, as you will see below.</p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The table of people and films", "user-item matrix (an item is any thing you can recommend)"],
            ["Most boxes being empty, in real life", "the matrix is sparse"],
            ["The score from −1 to +1", "similarity: cosine, taken after removing each average"],
            ["Way 1: borrow from similar people", "user-based collaborative filtering"],
            ["The same idea, comparing films instead", "item-based collaborative filtering"],
            ["The two hidden numbers", "latent factors (latent means hidden)"],
            ["Multiply matching numbers and add", "dot product"],
            ["Finding those numbers from the table", "matrix factorization"],
          ]}
        />
      </Section>

      <Section id="the-problem" title="The ratings matrix and three families" eyebrow="Basics">
        <p>
          Picture a huge register: one row per person, one column per film. Most boxes are blank, because nobody has seen everything. The whole job is to
          guess the blanks well. Below, rate a few movies in the You row and watch the picks change.
        </p>
        <RatingMatrix />
        <p>There are three families of methods. A “feature” here is a fact about an item, such as its genre or its description.</p>
        <CompareTable
          caption="The three families"
          head={["Family", "What it looks at", "Good at", "Weak at"]}
          rows={[
            ["Content-based", "Item features (genre, text, image embeddings, which are lists of numbers standing for a picture) matched to what you liked", "Brand-new items; easy to explain", "Needs good features; can trap you with more of the same"],
            ["Collaborative", "Only who liked what", "Surprising finds across genres; no features to build", "Cold start (new people and items); favours popular items"],
            ["Hybrid", "Both, for example item features feeding a learned list of numbers", "Handles cold start and keeps collaborative quality", "More parts to build and run"],
          ]}
        />
        <Callout kind="definition" title="Explicit and implicit feedback">
          <p>
            <strong>Explicit feedback</strong> is a rating you chose to give. There is little of it, and it leans toward people who bother to rate.{" "}
            <strong>Implicit feedback</strong> is what you did: clicks, watch time, purchases, skips. There is plenty of it, but it is noisy. A blank
            does not mean dislike: often you were never shown the item. Most real systems run on implicit feedback.
          </p>
        </Callout>
      </Section>

      <Section id="item-cf" title="Item-based collaborative filtering" eyebrow="Neighbourhood methods">
        <p>
          Now turn the question around. Instead of “who is like Asha?”, ask “which film is like Rooftop Run?”. Two films are alike when the same people
          rate them in the same way. Night Chase’s column moves most like Rooftop Run’s (score 0.6; the other two are negative). Asha gave Night Chase
          5, so this method also says Asha will like Rooftop Run.
        </p>
        <p>
          This is <strong>item-based collaborative filtering</strong>. A film’s audience changes more slowly than one person’s taste profile. So the
          film-to-film scores can be worked out in advance, offline.
        </p>
        <Formula
          tex={String.raw`\operatorname{sim}(i,j)=\frac{\sum_{u}(r_{ui}-\bar r_u)(r_{uj}-\bar r_u)}{\sqrt{\sum_u (r_{ui}-\bar r_u)^2}\;\sqrt{\sum_u (r_{uj}-\bar r_u)^2}}`}
          label="Adjusted cosine"
          where={[
            [String.raw`i,\ j`, "two items (films)"],
            [String.raw`r_{ui}`, "rating of item i by user (person) u"],
            [String.raw`\bar r_u`, "user u's average rating"],
            [String.raw`\sum_u`, "add up over users who rated both items"],
          ]}
        >
          <strong>In words:</strong> take each person’s average away from their ratings, then score the two film columns as you scored two friends. For
          Night Chase and Rooftop Run, Bala and Chitra rated both, and the score is 0.6. Removing the average cancels the “harsh or generous” habit.
        </Formula>
        <p>To guess a rating, look at the few films most like the target that you have already rated.</p>
        <Formula
          tex={String.raw`\hat r_{ui}=\bar r_i+\frac{\sum_{j\in N(i)}\operatorname{sim}(i,j)\,(r_{uj}-\bar r_j)}{\sum_{j\in N(i)}|\operatorname{sim}(i,j)|}`}
          label="Prediction"
          where={[
            [String.raw`\hat r_{ui}`, "the guessed rating (the hat means “a guess”)"],
            [String.raw`\bar r_i,\ \bar r_j`, "the average rating of film i or j"],
            [String.raw`N(i)`, "the few films most similar to i that user u rated (its neighbours)"],
            [String.raw`|\cdot|`, "the size of a number, ignoring its sign"],
          ]}
        >
          <strong>In words:</strong> start from the film’s average. Add how far above or below average you rated its neighbours, counting closer
          neighbours more.
        </Formula>
        <p>In the figure below, pick a movie. Then switch to raw cosine and watch the red bars disappear.</p>
        <ItemSimilarity />
        <QuickCheck
          question="In the figure, raw cosine (missing ratings counted as 0) gives no pair a negative score. Why?"
          options={[
            "Because cosine is always positive",
            "Ratings are all positive and a missing value is 0, so no product in the sum can be below zero",
            "Because there are too few users",
            "Because the movies share genres",
          ]}
          answer={1}
          explanation="Every product is zero or more, so the total cannot be negative, whatever people's taste. Taking away each person's average gives plus and minus values, so agreement scores positive and disagreement negative."
        />
        <Trap
          title="“a high raw cosine means two people have the same taste”"
          wrong="Asha (3, 4, 5) and Chitra (3, 2, 1) score 22 ÷ (√50 × √14) = 0.83, so they are alike."
          right="Remove each person's average first: (−1, 0, +1) against (+1, 0, −1) scores −1. Their tastes are opposite."
          why="All ratings are positive, so raw rows always point in a broadly similar direction."
        />
      </Section>

      <Section id="matrix-factorization" title="Matrix factorization" eyebrow="Latent factors">
        <p>
          This is Way 2, with the computer choosing the numbers. It starts with random ones. It looks at one known rating, sees how far the guess is off,
          and nudges both sets of numbers to shrink that miss. Then it repeats, many times.
        </p>
        <p>
          The list of numbers for a person is a <strong>vector</strong>, written <Tex>{String.raw`p_u`}</Tex>. For an item it is{" "}
          <Tex>{String.raw`q_i`}</Tex>. Each list has <Tex>k</Tex> numbers (2 in our example). Stack them and you get two thin tables. Multiplying those
          tables rebuilds the big one, which is why it is called <strong>matrix factorization</strong>. Note that the computer’s two numbers do not come
          labelled “action” and “comedy”.
        </p>
        <p>
          Two cautions. Learn only from the boxes that are filled: a blank means “not seen”, so putting 0 there would teach the model that unseen means disliked. And with few ratings per person, big numbers can memorise them. So the score also
          charges a fee for big numbers. That fee is <strong>regularisation</strong>.
        </p>
        <Formula
          tex={String.raw`\min_{P,Q}\sum_{(u,i)\in\Omega}\bigl[\bigl(r_{ui}-\mu-p_u^\top q_i\bigr)^2+\lambda\bigl(\lVert p_u\rVert^2+\lVert q_i\rVert^2\bigr)\bigr]`}
          label="Regularised MF objective"
          where={[
            [String.raw`\min_{P,Q}`, "find the numbers P (people) and Q (items) that make this smallest"],
            [String.raw`\Omega`, "the known (user, item) pairs; blank boxes are left out"],
            [String.raw`\mu`, "the average of all known ratings (real systems also add an offset per user and per item)"],
            [String.raw`p_u^\top q_i`, "the dot product"],
            [String.raw`\lVert p_u\rVert^2`, "the squares of the numbers in the list, added up"],
            [String.raw`\lambda`, "lambda: the size of the fee; higher means smaller numbers and smoother guesses"],
          ]}
        >
          <strong>In words:</strong> over every known rating, add the squared miss and the fee, and make the total small. By hand, Asha’s dot product
          with Rooftop Run was 2 × 1.5 + 1 × 1 = 4. The computer first starts from the average of our 11 ratings, 3.18, and lets the numbers explain the
          difference.
        </Formula>
        <p>
          There are two common ways to find the numbers. <strong>SGD</strong> (stochastic gradient descent) is the one-rating-at-a-time nudging above:
        </p>
        <Formula
          tex={String.raw`p_u\leftarrow p_u+\eta\,(e_{ui}\,q_i-\lambda p_u),\qquad e_{ui}=r_{ui}-\hat r_{ui}`}
          label="One SGD step"
          where={[
            [String.raw`e_{ui}`, "the miss: real rating minus guess"],
            [String.raw`\eta`, "eta, the learning rate: how big each nudge is"],
            [String.raw`\leftarrow`, "replace the old value with the new one"],
          ]}
        >
          <strong>In words:</strong> move your numbers toward the item’s numbers if the guess was too low, away if too high, and shrink them a little.
          The item’s numbers <Tex>{String.raw`q_i`}</Tex> get the matching step.
        </Formula>
        <p>
          <strong>ALS</strong> (alternating least squares) holds the item numbers still and solves all the people’s numbers exactly. Then it swaps, and
          repeats. Each exact solve is a small ridge regression (a straight-line fit with the same kind of fee).
        </p>
        <p>
          In the figure below, press <strong>Train</strong> and watch the two misses. “Hidden” ratings are ones the model never sees while learning.
        </p>
        <MFTrainer />
        <Callout kind="tip" title="Things to try">
          <p>
            Set k to 8 and lambda to 0, then train. The training miss drops toward zero, but the hidden miss does not follow and creeps back up. That gap
            is <strong>overfitting</strong>: memorising instead of learning. Now set lambda to 0.2, press Reset and train again. The training fit is
            worse, but the hidden miss is better. Finally try k = 1: one number already separates the two audiences, but it has no room for finer
            detail.
          </p>
        </Callout>
        <p>With k = 2, each person and movie is a dot on a flat map. Train, then turn on the true genres. Nobody told the model about them.</p>
        <LatentMap />
        <QuickCheck
          question="You test a recommender by hiding 10% of ratings at random and measuring RMSE (the typical miss) on them. What is the biggest mismatch with real use?"
          options={[
            "RMSE cannot be computed on hidden ratings",
            "Real use shows a short list of unseen items; a small miss on rated items says little about whether the top 10 are good",
            "Random splits leak the item average",
            "The hidden set is too small",
          ]}
          answer={1}
          explanation="People see only the top few places. Rating error treats a mistake at place 500 like one at place 1. Use ranking measures (precision@k, recall@k, NDCG@k), ideally training on the past and testing on the future."
        />
      </Section>

      <Section id="production" title="Metrics, architecture and cold start" eyebrow="In production">
        <p>
          An app does not show you predicted ratings. It shows a short list. So we check the list. Say the app shows 5 films. Later we learn you liked 4
          films in all, and 2 of them were in the list, in places 1 and 3.
        </p>
        <StepsList
          items={[
            { title: "Precision@5: how much of the list was good?", body: "2 of the 5 shown: 2 ÷ 5 = 0.40." },
            { title: "Recall@5: how much of the good stuff did it catch?", body: "2 of your 4: 2 ÷ 4 = 0.50." },
            { title: "NDCG@5: were the good ones near the top?", body: "A hit counts 1 in place 1 and 0.5 in place 3, total 1.5. The best list (hits in places 1 to 4) would score 2.56. So 1.5 ÷ 2.56 = 0.59." },
          ]}
        />
        <Formula
          tex={String.raw`\text{P@}k=\frac{|\text{rec}_k\cap\text{rel}|}{k},\qquad \text{R@}k=\frac{|\text{rec}_k\cap\text{rel}|}{|\text{rel}|},\qquad \text{NDCG@}k=\frac{\sum_{i=1}^{k}\frac{\text{rel}_i}{\log_2(i+1)}}{\text{IDCG@}k}`}
          label="Ranking metrics"
          where={[
            [String.raw`\text{rec}_k`, "the k items shown"],
            [String.raw`\text{rel}`, "the relevant items: the ones you really liked or used"],
            [String.raw`|\cdot\cap\cdot|`, "how many items are in both"],
            [String.raw`\text{rel}_i`, "1 if the item in place i is relevant, else 0"],
            [String.raw`\log_2(i+1)`, "a discount that grows as you go down the list"],
            [String.raw`\text{IDCG@}k`, "the same top sum (DCG) for the ideal order, so NDCG lies between 0 and 1"],
          ]}
        >
          <strong>In words:</strong> precision divides the hits by the list length, recall divides them by all the good items, and NDCG gives more
          credit to hits near the top.
        </Formula>
        <p>
          A big app cannot score millions of items for every visit. So it works like hiring: a quick screening first, then a careful interview of the
          few who pass.
        </p>
        <StepsList
          items={[
            { title: "Candidate retrieval", body: "Quickly pick a few hundred items. Often a two-tower model: one neural network turns the user into a list of numbers (an embedding), another does the same for each item. Item lists are prepared in advance, and an ANN (approximate nearest neighbour) index such as FAISS, ScaNN or HNSW finds the closest by dot product." },
            { title: "Ranking", body: "A heavier model (gradient-boosted trees or a deep network) scores each candidate using facts about the user, item and moment, such as the chance of a click or a watch." },
            { title: "Re-ranking", body: "Apply rules: drop seen items, avoid ten near-copies, add fresh content, respect policy and fairness limits." },
          ]}
        />
        <Callout kind="note" title="Going deeper: training and feeding the funnel">
          <p>
            The two towers are often trained with sampled softmax or in-batch negatives: other items in the same training batch serve as “not chosen”
            examples. Several retrievers (popular, recent, collaborative) are merged. Rankers often predict several things at once (several “heads”).
          </p>
          <p>
            With implicit feedback the goal changes. Items you used are positives. BPR (Bayesian personalised ranking) samples unused items as negatives
            and asks the used one to score higher. Weighted ALS instead gives every unused pair a low-confidence zero.
          </p>
        </Callout>
        <Callout kind="pitfall" title="Cold start and popularity bias">
          <p>
            <strong>Cold start:</strong> a new person has no row of ratings and a new item has no column, so there is nothing to learn their numbers
            from. Fixes: show popular or trending items, ask a few questions at sign-up, use content features for new items, and give new items a few
            test showings (exploration, often with “bandit” methods).
          </p>
          <p>
            <strong>Popularity bias:</strong> shown items get clicked, gather more data and get shown even more. Counter it with diversity in
            re-ranking, and by correcting in training for how often each item was shown.
          </p>
        </Callout>
        <p>Here are both ways in Python, on the three friends’ table. Then the SGD loop learns the numbers on its own.</p>
        <CodeBlock
          lang="python"
          title="Matrix factorization with SGD in NumPy"
          highlightLines={[27, 28, 29, 30]}
          code={`import numpy as np

# rows: Asha, Bala, Chitra. Columns: Laugh Riot, Office Party, Night Chase, Rooftop Run
R = np.array([[3, 4, 5, np.nan],
              [3, 4, 5, 4],
              [3, 2, 1, 1]])

# way 1: compare the three shared films
d = R[:, :3] - R[:, :3].mean(axis=1, keepdims=True)   # take away each average
d /= np.linalg.norm(d, axis=1, keepdims=True)         # make each row length 1
print("similarity to Asha:", (d[1:] @ d[0]).round(2))

# way 2: taste numbers, multiply and add (@ does that)
asha = np.array([2, 1])                               # likes action, likes comedy
rooftop = np.array([1.5, 1])                          # has action, has comedy
print("Asha x Rooftop Run:", asha @ rooftop)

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
    return np.argsort(-scores)[:n]

# the computer finds the numbers itself, from the 11 known ratings
known = [(u, i, R[u, i]) for u in range(3) for i in range(4) if not np.isnan(R[u, i])]
mu, P, Q = mf_sgd(known, 3, 4, k=2, epochs=500)
print("learned guess:", round(float(mu + P[0] @ Q[3]), 2))
print("recommend to Asha:", recommend(0, mu, P, Q, seen={0, 1, 2}, n=1))`}
          output={`similarity to Asha: [ 1. -1.]
Asha x Rooftop Run: 4.0
learned guess: 4.24
recommend to Asha: [3]`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "User-based or item-based collaborative filtering: what is the difference?", back: "User-based borrows from people like you. Item-based borrows from your own ratings of items like the target." },
            { front: "Matrix factorization guesses a rating how?", back: "Average rating + dot product of the user's and item's hidden numbers. Multiply matching numbers and add." },
            { front: "Precision@k and recall@k?", back: "Hits in the top k, divided by k (precision) or by all relevant items (recall)." },
            { front: "Why remove each person's average before cosine?", back: "It cancels harsh or generous habits, so only taste is left and opposite taste scores negative." },
            { front: "Why can't collaborative filtering handle a brand-new film?", back: "Nobody has rated it, so it has no column to compare and no learned numbers. Use its features, or show it to some people." },
            { front: "Is an empty box a rating of 0?", back: "No. It is unknown. Fit matrix factorization on known ratings only. With clicks, a blank is weak evidence, not proof of dislike." },
            { front: "Does a low RMSE mean the top-10 list is good?", back: "Not necessarily. RMSE scores rating misses; users see a ranked list. Check precision@k, recall@k or NDCG@k." },
            { front: "User (2, 1), film (1.5, 1). Dot product?", back: "2 × 1.5 + 1 × 1 = 4" },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/knn", title: "K-nearest neighbours", why: "The same idea: answer by looking at the closest examples." },
            { href: "/deep-learning/embeddings", title: "Embeddings", why: "Taste numbers are a small embedding: a list of numbers learned to describe a thing." },
            { href: "/gen-ai/vector-search", title: "Vector search", why: "The ANN indexes that fetch candidates are explained there." },
            { href: "/system-design/ml-system-design", title: "ML system design", why: "Retrieve, then rank, is a common design answer." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Collaborative filtering uses only behaviour", body: "Similar users or similar items. Item-based is usually more stable and can be prepared in advance. Remove averages, and shrink scores built from few shared raters." },
            { title: "MF learns hidden tastes", body: "The table is approximated by μ + P Qᵀ (ᵀ flips rows and columns), fitted on known boxes with a fee on big numbers (L2). Use SGD or ALS; add user and item offsets in practice." },
            { title: "k and lambda control capacity", body: "A large k with a small lambda can memorise sparse data. Tune on hidden ratings and stop early if their miss rises." },
            { title: "Judge rankings, not ratings", body: "Use precision@k, recall@k and NDCG@k, training on the past and testing on the future. Also watch coverage (how much of the catalogue gets shown) and diversity." },
            { title: "Production is retrieve then rank", body: "Two-tower embeddings plus ANN fetch candidates, a richer ranker orders them, re-ranking adds variety. Cold start needs content features and exploration." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between content-based and collaborative filtering?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> content-based looks at what the item is; collaborative looks at who liked it.
                </p>
                <p>
                  Content-based recommends items whose features resemble what you liked before, so it needs item features but not other users.
                  Collaborative filtering uses only the interaction matrix (who did what with which item), so it needs no features but fails for new
                  users and items.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why do we mean-center ratings before computing similarity?",
            a: "People rate from different starting points: one gives everything 4 or 5, another is harsh. Raw cosine mostly measures that shared positive level. Subtracting each user's average (mean-centering) leaves only taste, so similarity can be negative and agreement really means agreement.",
          },
          {
            level: "Medium",
            q: "Write the matrix factorization objective and explain why unknown cells are excluded.",
            a: "Minimise, over the observed pairs, the sum of (r_ui − μ − p_u · q_i)² plus λ times the squared lengths of p_u and q_i. Unknown cells are not zeros; they are missing. Treating them as zero would teach the model that unseen means disliked. Only observed cells enter the score, and the learned numbers then fill the rest.",
          },
          {
            level: "Medium",
            q: "SGD versus ALS for matrix factorization: when would you pick each?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> SGD for flexibility and new data arriving; ALS for running on many machines and for implicit feedback.
                </p>
                <p>
                  SGD is simple and handles streaming updates and many kinds of loss, but needs a learning rate and is harder to parallelise. ALS
                  alternates exact ridge solves (each user or item is independent), spreads across machines, converges in few rounds and extends cleanly
                  to implicit feedback with confidence weights. Its cost is solving a k by k system for every user and item.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How would you evaluate a recommender offline, and what can go wrong?",
            a: "Train on the past and test on the future, then compute top-list measures: precision@k, recall@k, NDCG@k, plus coverage and diversity. Traps: a random split lets the model peek at the future; logged data is shaped by the old recommender (only shown items get feedback); and offline gains often fail to show up live, so confirm with an A/B test (show old and new to different users).",
          },
          {
            level: "Hard",
            q: "Design a recommender for a new streaming service with millions of items and strict latency.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> fetch a few hundred candidates fast, rank them carefully, then adjust the list.
                </p>
                <p>
                  Train a two-tower model on implicit feedback with in-batch negatives. Precompute item embeddings into an ANN index and compute the
                  user embedding at request time; merge these candidates with trending and recent-content retrievers. A ranker (GBDT, gradient-boosted
                  decision trees, or a deep model) scores them with rich features, and a re-ranker enforces diversity, freshness and business rules.
                  Handle cold start with content embeddings, sign-up questions and bandit exploration. Watch for popularity bias and feedback loops.
                  Validate with a time-based offline split, then an online A/B test.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
