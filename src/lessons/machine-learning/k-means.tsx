import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ChooseKLab, FailureLab, InitLab, LloydLab } from "./widgets/k-means";

/** Six houses on one street, with the two stalls in their final places. 1 step of position = 20 px. */
function TwoStallsPicture() {
  return (
    <svg
      viewBox="0 0 260 120"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Six houses on a street at positions 1, 2, 3, 10, 11 and 12. One chai stall stands at 2 and another at 11, each in the middle of its three houses"
    >
      <line x1={8} y1={56} x2={252} y2={56} stroke="#a1a1aa" strokeWidth={2} />
      {[1, 2, 3, 10, 11, 12].map((p) => (
        <g key={p}>
          <rect x={p * 20 - 7} y={40} width={14} height={14} fill={p < 6 ? "#4f46e5" : "#ea580c"} />
          <polygon points={`${p * 20 - 9},40 ${p * 20},30 ${p * 20 + 9},40`} fill="#18181b" />
          <text x={p * 20} y={70} fontSize={10} textAnchor="middle" fill="#52525b">
            {p}
          </text>
        </g>
      ))}
      <circle cx={40} cy={88} r={10} fill="#4f46e5" />
      <circle cx={220} cy={88} r={10} fill="#ea580c" />
      <text x={40} y={112} fontSize={11} textAnchor="middle" fill="#4338ca">
        stall at 2
      </text>
      <text x={220} y={112} fontSize={11} textAnchor="middle" fill="#c2410c">
        stall at 11
      </text>
    </svg>
  );
}

/** The two stalls, move by move: who goes where, where the stalls stand, total squared walk. */
const ROUNDS = [
  ["1: choose", "1", "2 3 10 11 12", "1 and 2", "246"],
  ["1: move", "1", "2 3 10 11 12", "1 and 7.6", "89.2"],
  ["2: choose", "1 2 3", "10 11 12", "1 and 7.6", "41.68"],
  ["2: move", "1 2 3", "10 11 12", "2 and 11", "4"],
  ["3: choose", "1 2 3", "10 11 12", "2 and 11", "4"],
].map((row) => row.map((cell) => cell.replaceAll(" ", "\u00a0")));

export default function KMeans() {
  return (
    <>
      <Lead>
        <p>
          Two chai stalls want to open on one long street. Where should they stand so that people walk as little as possible? Nobody has told you
          which house belongs to which stall. You only know where the houses are.
        </p>
        <p>
          k-means solves this kind of problem: it splits things into k groups that sit close together. It repeats two small moves until nothing
          changes. Here k is the number of groups, and you choose it.
        </p>
      </Lead>

      <BigIdea
        hook="Each point joins its nearest center. Each center moves to the middle of its points. Repeat until nothing changes."
        because="Neither move can make the total squared distance bigger. So the groups keep getting tighter, or stay as they are, and the process stops."
      >
        <TwoStallsPicture />
      </BigIdea>

      <Section id="by-hand" title="Six houses, two chai stalls" eyebrow="Start here">
        <p>
          Six houses stand on a street at positions <strong>1, 2, 3, 10, 11, 12</strong>. The two stalls start in a bad place: at 1 and at 2. Call
          them stall A and stall B. Now repeat two moves:
        </p>
        <ol>
          <li>
            <strong>Choose:</strong> every house picks its nearest stall.
          </li>
          <li>
            <strong>Move:</strong> every stall moves to the average position of its houses.
          </li>
        </ol>
        <p>
          We score the stalls like this. Take each house&apos;s walk to its stall, square it, and add up all six. Lower is better.
        </p>
        <QuickCheck
          kind="predict"
          question="Both stalls start at the left end, at 1 and 2. After repeating the two moves, where do they end up?"
          options={[
            "Both stay on the left, because they started there",
            "At 2 and 11, the middle of each bunch of houses",
            "Both near 6.5, the middle of the street",
            "One stays at 1, the other goes to 12",
          ]}
          answer={1}
          explanation="At 2 and 11. Stall B first gets five houses, so it is pulled far to the right. That frees houses 2 and 3 to switch to stall A. The table below shows each move."
        />
        <CompareTable
          head={["Round", "A gets", "B gets", "Stalls at", "Total"]}
          rows={ROUNDS}
          caption="Total = squared walks added up. In round 3 no house changes its stall, so we stop."
        />
        <p>
          The total goes 246 → 89.2 → 41.68 → 4. It never rises. For round 1: house 3 walks 1 step to stall B, and houses 10, 11 and 12 walk 8, 9
          and 10 steps. So the total is 1 + 64 + 81 + 100 = <strong>246</strong>.
        </p>

        <SubHeading>A start that ends badly</SubHeading>
        <p>
          Add a third bunch of houses at 19, 20 and 21, and a third stall. The best places are 2, 11 and 20, with a total of <strong>6</strong>. Now
          start the three stalls at 1, 2 and 3, and repeat the two moves. They stop at <strong>1, 2.5 and 15.5</strong>.
        </p>
        <p>
          Stall 1 serves house 1. Stall 2.5 serves houses 2 and 3. Stall 15.5 serves all six houses from 10 to 21. Two stalls share the first bunch,
          and one stands where nobody lives. Yet no house wants to switch, and no stall needs to move. The method is stuck with a total of{" "}
          <strong>126</strong>, although 6 was possible.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A bunch of houses sharing a stall", "cluster", ""],
            ["A stall, at the average of its houses", "centroid (center)", "μ (say “mew”)"],
            ["How many stalls you asked for", "the number of clusters", "k"],
            ["Every house picks its nearest stall", "assignment step", ""],
            ["Every stall moves to the middle", "update step", ""],
            ["The total of the squared walks", "inertia", "J"],
            ["No house changes stall, so you stop", "convergence", ""],
            ["Stuck at 126 although 6 was possible", "local minimum", ""],
          ]}
        />
      </Section>

      <Section id="objective" title="The score: inertia" eyebrow="Basics">
        <p>
          Picture a string from every point to its own centroid. Square each length and add them all. k-means wants this number to be small. It is
          called <strong>inertia</strong>, or the <strong>within-cluster sum of squares</strong>.
        </p>
        <Formula
          label="k-means objective"
          tex={String.raw`J(c, \mu) = \sum_{i=1}^{n} \big\lVert x_i - \mu_{c(i)} \big\rVert^2`}
          where={[
            [String.raw`x_i`, "point number i"],
            [String.raw`c(i)`, "the cluster that point i belongs to"],
            [String.raw`\mu_{c(i)}`, "the centroid of that cluster"],
            [String.raw`\lVert\cdot\rVert`, "straight-line (Euclidean) distance"],
            [String.raw`\sum`, "add up over all points"],
            [String.raw`n`, "the number of points"],
          ]}
        >
          <strong>In words:</strong> distance from each point to its centroid, squared, then added up. For the two stalls at 2 and 11: 1 + 0 + 1 + 1
          + 0 + 1 = 4.
        </Formula>
        <Callout kind="note" title="Going deeper: how hard is the best answer?">
          <p>
            Finding the lowest possible J over all groupings (the <strong>global minimum</strong>) is <strong>NP-hard</strong>: no fast method is
            known that always finds it. This holds even for k = 2 when points can have any number of coordinates. The two-move recipe is a fast
            shortcut. It only promises a local minimum.
          </p>
        </Callout>
      </Section>

      <Section id="lloyd" title="The two moves, on real clouds of points" eyebrow="Core">
        <p>
          The two-move recipe has a name: <strong>Lloyd&apos;s algorithm</strong>. When people say “k-means”, they usually mean this recipe.
        </p>
        <StepsList
          items={[
            { title: "Start: pick k centroids", body: "Pick k of the points at random, or better, use k-means++ (explained further down)." },
            { title: "Assign", body: "Put every point in the cluster of its nearest centroid. With the centroids held still, this is the best grouping." },
            { title: "Update", body: "Move each centroid to the mean (average) of its points. With the groups held still, the mean is the best center." },
            { title: "Repeat until no point changes cluster", body: "Then the centroids cannot move either." },
          ]}
        />
        <p>
          Press <strong>Next</strong> and watch points change color and centroids jump. Then drag a centroid somewhere odd and step through again.
        </p>
        <LloydLab />
        <QuickCheck
          question="While the two moves repeat, can the inertia ever go up from one step to the next?"
          options={[
            "Yes, when a centroid jumps far away",
            "Yes, when a cluster becomes empty",
            "No: each assign and update step can only keep it the same or lower it",
            "Only with k-means++ starting points",
          ]}
          answer={2}
          explanation={
            <>
              A point only switches to a centroid that is at least as close. A centroid only moves to the mean, which is the best spot for its points.
              There are only so many ways to group the points, so the process must stop. It may stop at a local minimum. (An empty cluster keeps its
              centroid or gets a new one, and J still does not rise.)
            </>
          }
        />
        <Callout kind="note" title="Going deeper: why the mean, and what one round costs">
          <p>
            For one cluster S, <Tex>{String.raw`\sum_{i\in S}\lVert x_i-\mu\rVert^2`}</Tex> is a single smooth bowl (a <strong>convex</strong>{" "}
            function) as <Tex>{String.raw`\mu`}</Tex> moves. Its gradient (its slope) is{" "}
            <Tex>{String.raw`-2\sum_{i\in S}(x_i-\mu)`}</Tex>. This is zero only at the mean, the bottom of the bowl.
          </p>
          <p>
            Each move lowers J by changing one thing and holding the other still. This is called <strong>coordinate descent</strong>. One round costs
            O(n·k·d): every one of n points is compared with k centroids, using d numbers per point.
          </p>
        </Callout>
      </Section>

      <Section id="choosing-k" title="How many clusters?" eyebrow="Core">
        <p>
          Why not pick the k with the lowest inertia? Try it on the six houses. Here is the best inertia for every number of stalls:
        </p>
        <CompareTable
          head={["k", "1", "2", "3", "4", "5", "6"]}
          rows={[["Inertia", "125.5", "4", "2.5", "1", "0.5", "0"]]}
        />
        <Trap
          title="“the best k is the one with the lowest inertia”"
          wrong="Six stalls give inertia 0, so pick k = 6: one stall per house."
          right="Look for where the gain collapses. Going from 1 to 2 stalls saves 121.5. Going from 2 to 3 saves only 1.5. So pick k = 2."
          why="An extra centroid can never make the best inertia worse, so inertia alone always votes for more clusters."
        />
        <p>
          Plot inertia against k and you see a sharp bend at 2. This bend is called the <strong>elbow</strong>.
        </p>
        <p>
          A second score asks each point: are you closer to your own group than to the next group? This is the <strong>silhouette</strong>.
        </p>
        <Formula
          label="Silhouette of point i"
          tex={String.raw`s(i) = \frac{b(i) - a(i)}{\max\{a(i),\, b(i)\}} \in [-1, 1]`}
          where={[
            [String.raw`a(i)`, "average distance from point i to the others in its own cluster"],
            [String.raw`b(i)`, "average distance from point i to the points of the nearest other cluster"],
            [String.raw`\max`, "the larger of the two"],
          ]}
        >
          <strong>In words:</strong> (distance to the neighbors − distance to your own group) ÷ the larger one. For house 3: a = (2 + 1) ÷ 2 = 1.5 and
          b = (7 + 8 + 9) ÷ 3 = 8, so s = 6.5 ÷ 8 ≈ 0.81.
        </Formula>
        <p>
          Near +1 means well inside its group. Near 0 means on a border. Below 0 means probably in the wrong group. Average s over all points and
          prefer the k with the highest average. For the houses it is 0.85 at k = 2 and 0.50 at k = 3.
        </p>
        <p>Slide k below. Watch for the bend in the top chart and the peak in the bottom chart.</p>
        <ChooseKLab />
        <Callout kind="tip">
          <p>
            Real data rarely has a sharp elbow. So also ask which k is useful. Five customer groups that a marketing team can act on beat 23 groups
            that only score better.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: other ways to choose k">
          <p>
            The <strong>gap statistic</strong> compares your inertia with the inertia on structureless random data. <strong>BIC</strong> is a score
            that rewards a good fit and charges for extra parts. It is used with a <strong>Gaussian mixture</strong> (a model that describes the data
            as several bell-shaped clouds). You can also re-run on random samples of the data and check that the clusters stay the same. A silhouette
            compares all pairs of points (O(n²)), so use a sample for big data.
          </p>
        </Callout>
      </Section>

      <Section id="initialization" title="A better start: k-means++" eyebrow="Advanced">
        <p>
          You saw a bad start trap the stalls at 126. The two moves only make small local changes, so they usually cannot repair such a start. The
          cure is to start the centroids far apart. But do not always take the farthest point, because that might be one strange outlier.
        </p>
        <p>
          <strong>k-means++</strong> picks the first center at random. For every next center, far points get a much bigger chance. Put the first
          stall at house 1. The squared distances of the six houses from it are 0, 1, 4, 81, 100 and 121, which add to 307. The right-hand bunch owns
          302 of the 307. So the second stall lands there about 98% of the time.
        </p>
        <Formula
          label="k-means++ seeding"
          tex={String.raw`P(\text{next center} = x) = \frac{D(x)^2}{\sum_{x'} D(x')^2}`}
          where={[
            [String.raw`P`, "the chance (probability)"],
            [String.raw`D(x)`, "distance from point x to the nearest center chosen so far"],
            [String.raw`\sum_{x'}`, "add this up over all points"],
          ]}
        >
          <strong>In words:</strong> a point&apos;s chance = its squared distance ÷ the total of all squared distances. House 12: 121 ÷ 307 ≈ 39%.
        </Formula>
        <p>Step through the picking, then press “Run 300 trials of each” to compare it with a plain random start.</p>
        <InitLab />
        <p>
          In practice you also run the whole method several times from different starts. You keep the run with the lowest inertia. In scikit-learn
          the number of runs is called <code>n_init</code>.
        </p>
        <p>
          So “converged” only means that nothing moves any more. It does not mean that the answer is the best one.
        </p>
        <Callout kind="note" title="Going deeper: the guarantee and the cost">
          <p>
            Arthur and Vassilvitskii (2007) proved that the starting centers alone are, on average, within a factor of order log k of the best
            inertia. The short way to say it is “O(log k)-competitive in expectation”. Picking them takes k passes over the data, which is small next
            to the rounds that follow. For huge data, <strong>k-means||</strong> (scalable k-means++) picks them in a few parallel rounds.
          </p>
        </Callout>
      </Section>

      <Section id="failures" title="When k-means fails" eyebrow="Advanced">
        <p>
          Think of each centroid as a stall serving everyone nearest to it. That works for round, separate bunches of about the same width and size.
          It also needs every feature (every measured number) to be on a similar scale. Switch between four shapes that break these rules:
        </p>
        <FailureLab />
        <CompareTable
          head={["Problem", "What you see", "What to do"]}
          rows={[
            ["Features on different scales", "Clusters follow only the feature with big numbers", "Standardize first: subtract the average, divide by the spread"],
            ["Curved shapes (moons, rings)", "Straight borders cut through them", "DBSCAN or HDBSCAN (follow crowded regions), or spectral clustering (follows links between neighbors)"],
            ["Different widths, or long thin clusters", "The halfway border hands points to the wrong group", "Gaussian mixture with full covariances (each cloud has its own width and tilt)"],
            ["Outliers (far-off points)", "A centroid gets dragged toward them", "k-medoids, such as PAM (the center must be a real point), trimming, or robust scaling"],
            ["Categories (city, color)", "An average has no meaning", "k-modes or k-prototypes (use the most common value), or turn categories into number lists (embeddings)"],
            ["Very many points", "Every round is slow", "MiniBatchKMeans (small random batches), k-means|| for the start"],
          ]}
        />
      </Section>

      <Section id="in-practice" title="In practice" eyebrow="In practice">
        <p>Here are the six houses in scikit-learn. It scales the data first, then tries several k.</p>
        <CodeBlock
          title="k-means with scaling, restarts and silhouette"
          code={`import numpy as np
from sklearn.cluster import KMeans, MiniBatchKMeans
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score

X = np.array([[1], [2], [3], [10], [11], [12]])  # house positions

# our hand example: start the stalls at 1 and 2
hand = KMeans(n_clusters=2, init=np.array([[1], [2]]), n_init=1).fit(X)
print(hand.cluster_centers_.ravel(), hand.inertia_)

scaler = StandardScaler()
X_s = scaler.fit_transform(X)                    # distances need comparable units

for k in range(2, 6):
    km = KMeans(n_clusters=k, init="k-means++", n_init=10, random_state=0).fit(X_s)
    sil = silhouette_score(X_s, km.labels_, sample_size=5000, random_state=0)
    print(k, round(km.inertia_, 3), round(sil, 2))

best = KMeans(n_clusters=2, n_init=10, random_state=0).fit(X_s)
print(scaler.inverse_transform(best.cluster_centers_).ravel(), best.labels_)

big = MiniBatchKMeans(n_clusters=2, batch_size=4096, random_state=0).fit(X_s)   # made for millions of rows`}
          output={`[ 2. 11.] 4.0
2 0.191 0.85
3 0.12 0.5
4 0.048 0.17
5 0.024 0.08
[11.  2.] [1 1 1 0 0 0]`}
          highlightLines={[13, 16]}
        />
        <p>
          The inertia in the loop is measured on the scaled data, so it is not 4 any more. The silhouette is the same as before, because with one
          feature scaling shrinks all distances equally.
        </p>
        <Callout kind="note">
          <p>
            In recent scikit-learn versions <code>n_init=&quot;auto&quot;</code> is the default. With k-means++ it means a single run. Pass{" "}
            <code>n_init=10</code> if you want ten starts.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "The two moves of k-means?", back: "Assign: each point joins its nearest centroid.\nUpdate: each centroid moves to the mean of its points.\nRepeat until nothing changes." },
            { front: "What is inertia?", back: "The sum over all points of the squared distance to the point’s own centroid." },
            { front: "The k-means++ rule for the next center?", back: "Pick a point with chance D² ÷ (sum of all D²), where D is its distance to the nearest center already chosen." },
            { front: "Why can inertia never go up?", back: "Assign only moves a point to a centroid at least as close. The mean is the best center for a fixed group." },
            { front: "Why scale the features first?", back: "Distance adds up all features. One with big numbers, such as income in ₹, would decide the clusters almost alone." },
            { front: "k-means converged. Is it the best clustering?", back: "Not necessarily. It can stop at a local minimum. Use k-means++ and several starts, then keep the lowest inertia." },
            { front: "Should you pick the k with the lowest inertia?", back: "No. The best inertia keeps falling and reaches 0 at one cluster per point. Use the elbow, the silhouette and usefulness." },
            { front: "A cluster holds 2, 4 and 9. Centroid and inertia?", back: "Centroid = (2 + 4 + 9) ÷ 3 = 5.\nInertia = 9 + 1 + 16 = 26." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/clustering-beyond-kmeans", title: "Clustering beyond k-means", why: "Handles the curved and stretched shapes that break k-means." },
            { href: "/machine-learning/knn", title: "k-nearest neighbors", why: "Also built on distance, so scaling matters there too. But it uses labels and k means neighbors." },
            { href: "/machine-learning/feature-engineering", title: "Feature engineering", why: "Scaling and encoding decide what “close” means." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The goal", body: "Make inertia Σ‖xᵢ − μ_c(i)‖² small. The best answer is NP-hard; Lloyd’s algorithm finds a local minimum." },
            { title: "Lloyd’s algorithm", body: "Assign to the nearest centroid, move centroids to cluster means, repeat. O(nkd) per round." },
            { title: "Convergence", body: "Inertia never increases and there are finitely many groupings, so it stops. Where it stops depends on the start." },
            { title: "k-means++", body: "Choose starts with chance ∝ D(x)², so they spread out. O(log k)-competitive. Also run several starts (n_init)." },
            { title: "Choosing k", body: "Elbow in inertia, highest mean silhouette, gap statistic or BIC, and whether the groups are useful." },
            { title: "Assumptions", body: "Round, separate clusters of similar size and spread, on scaled features. Otherwise GMM, DBSCAN or spectral." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Walk me through the k-means algorithm.",
            a: (
              <p>
                <strong>In short:</strong> points join the nearest center, centers move to the middle, repeat. Precisely: choose k and pick k starting
                centroids (k-means++). Assign each point to its nearest centroid by Euclidean distance. Recompute each centroid as the mean of its
                points. Stop when assignments no longer change, or centroids move less than a small limit. Run several starts and keep the lowest
                inertia. Each round costs O(n·k·d).
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why do you need to scale features before k-means?",
            a: (
              <p>
                Because k-means judges closeness by distance. A feature in large units (income in rupees) swamps one in small units (age in years), so
                clusters form almost entirely along the large one. Standardizing puts them on comparable scales. If a feature should matter more,
                weight it on purpose, not by accident of units.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Does k-means always converge? Does it find the best clustering?",
            a: (
              <p>
                <strong>In short:</strong> it stops, but not always at the best answer. Each assign and update step lowers or keeps the inertia, and
                there are finitely many ways to group n points, so it finishes in a finite number of steps (with a fixed rule for ties). But it
                reaches a local minimum that depends on the start, and finding the global minimum is NP-hard. Use k-means++ and several restarts, and
                keep the run with the lowest inertia.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you choose k?",
            a: (
              <p>
                <strong>In short:</strong> look for the bend, check how well separated the groups are, and ask what is useful. Plot inertia against k
                and find the elbow. Compute the mean silhouette for each k and prefer the peak. Consider the gap statistic (compare inertia with that
                of uniform random data) or BIC with a Gaussian mixture. Check that clusters stay stable on resampled data. Never just minimize
                inertia, since its best value falls all the way to zero at k = n.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is k-means++ and why does it help?",
            a: (
              <p>
                <strong>In short:</strong> it is a way to choose starting centers that are spread out. Pick the first one uniformly at random. Pick
                each next one with probability proportional to D(x)², the squared distance to the nearest chosen center. Lloyd&apos;s algorithm then
                tends to start near a good solution, needs fewer rounds and lands in a poor local minimum much less often. The expected inertia of the
                seeding is within a factor of O(log k) of the optimum.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How is k-means related to Gaussian mixture models?",
            a: (
              <p>
                <strong>In short:</strong> k-means is a strict version of a mixture of round bell-shaped clouds. A mixture gives each point a share of
                membership in every cloud, and is fitted by EM: an E-step (compute the shares) and an M-step (update the clouds). Give every cloud the
                same round shape <Tex>{String.raw`\sigma^2 I`}</Tex> and equal weight. As <Tex>{String.raw`\sigma \to 0`}</Tex>, the shares become 0
                or 1 for the nearest mean, and the weighted means become plain cluster means: exactly Lloyd&apos;s two steps. A full mixture model
                allows soft membership, elliptical clusters of different sizes and unequal weights.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "You need to cluster 200 million user embeddings (d = 128) into 1,000 groups. How?",
            a: (
              <p>
                <strong>In short:</strong> do not compare everything with everything on every round. A full round costs n·k·d ≈ 2.6 × 10¹³
                operations. Use mini-batch k-means (update centroids from random batches, with a learning rate per centroid), k-means|| seeding, and a
                fast nearest-centroid search for the assign step (such as the FAISS library on a GPU). You can also reduce the dimensions with PCA
                first, or cluster a large sample and then assign everyone to the nearest centroid. Check inertia on held-out data and the sizes of the
                clusters.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
