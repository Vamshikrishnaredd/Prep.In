import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ChooseKLab, FailureLab, InitLab, LloydLab } from "./widgets/k-means";

export default function KMeans() {
  return (
    <>
      <Lead>
        <p>
          k-means is the default answer to &quot;group these unlabeled points&quot;: pick k centers, assign every point to its nearest center, move
          each center to the mean of its points, repeat. It is fast and simple, and interviewers use it to probe whether you understand the
          objective it optimizes, why it only finds local optima, how to choose k and initialize well, and which data shapes break it.
        </p>
      </Lead>

      <Section id="objective" title="The objective: inertia" eyebrow="Basics">
        <p>
          k-means looks for k centers <Tex>{String.raw`\mu_1,\dots,\mu_k`}</Tex> and an assignment of every point to one of them that minimizes
          the total squared distance from points to their assigned center:
        </p>
        <Formula
          label="k-means objective (inertia, within-cluster sum of squares)"
          tex={String.raw`J(c, \mu) = \sum_{i=1}^{n} \big\lVert x_i - \mu_{c(i)} \big\rVert^2`}
          where={[
            [String.raw`c(i)`, "cluster assigned to point i"],
            [String.raw`\mu_j`, "center (centroid) of cluster j"],
            [String.raw`k`, "number of clusters, chosen by you"],
          ]}
        >
          Finding the global minimum is NP-hard, even for k = 2 in general dimension. Lloyd&apos;s algorithm is a fast heuristic that only
          guarantees a local minimum.
        </Formula>
      </Section>

      <Section id="lloyd" title="Lloyd's algorithm" eyebrow="Core">
        <StepsList
          items={[
            { title: "Initialize k centroids", body: "Random data points, or better, k-means++ (below)." },
            { title: "Assign", body: "Put every point in the cluster of its nearest centroid. Holding the centroids fixed, this is the best possible assignment." },
            { title: "Update", body: "Move each centroid to the mean of its assigned points. Holding the assignment fixed, the mean is the best possible center." },
            { title: "Repeat until no assignment changes", body: "Each iteration costs O(n·k·d) distance computations." },
          ]}
        />
        <LloydLab />
        <p>
          Why the update uses the mean: for a fixed cluster S, <Tex>{String.raw`\sum_{i\in S}\lVert x_i-\mu\rVert^2`}</Tex> is a convex bowl in{" "}
          <Tex>{String.raw`\mu`}</Tex> with gradient <Tex>{String.raw`-2\sum_{i\in S}(x_i-\mu)`}</Tex>, which is zero exactly at the mean. Both
          steps minimize J over one set of variables while holding the other fixed (coordinate descent), so J never increases. There are finitely
          many partitions, so the algorithm must stop.
        </p>
        <QuickCheck
          question="During Lloyd's algorithm, can the inertia ever go up from one step to the next?"
          options={[
            "Yes, when a centroid jumps far away",
            "Yes, when a cluster becomes empty",
            "No: each assign and each update step can only keep J the same or lower it",
            "Only with k-means++ initialization",
          ]}
          answer={2}
          explanation={
            <>
              Assigning each point to its nearest centroid can only shrink each point&apos;s term, and moving a centroid to its cluster mean minimizes
              that cluster&apos;s sum of squares. Monotone decrease plus finitely many partitions guarantees convergence, though only to a local
              optimum. (An empty cluster simply keeps its centroid or is re-seeded; J still doesn&apos;t rise.)
            </>
          }
        />
      </Section>

      <Section id="choosing-k" title="Choosing k" eyebrow="Core">
        <p>
          Inertia can&apos;t choose k by itself: it falls every time you add a cluster and hits 0 when every point is its own cluster. Instead look
          for diminishing returns (the elbow) or score how well separated the clusters are:
        </p>
        <Formula
          label="Silhouette of point i"
          tex={String.raw`s(i) = \frac{b(i) - a(i)}{\max\{a(i),\, b(i)\}} \in [-1, 1]`}
          where={[
            [String.raw`a(i)`, "mean distance from i to the other points in its own cluster"],
            [String.raw`b(i)`, "mean distance from i to the points of the nearest other cluster"],
          ]}
        >
          Near +1: well inside its cluster. Near 0: on a border. Negative: probably in the wrong cluster. Average over all points and pick the k
          with the highest mean silhouette. Computing it exactly costs O(n²), so use a sample for big data.
        </Formula>
        <ChooseKLab />
        <Callout kind="tip">
          <p>
            Say that real data rarely has a crisp elbow. Combine the elbow and silhouette with the gap statistic or BIC (with a Gaussian mixture),
            check cluster stability across resamples, and above all ask what k is useful for the business problem (five customer segments a
            marketing team can act on beats a statistically optimal 23).
          </p>
        </Callout>
      </Section>

      <Section id="initialization" title="Initialization and k-means++" eyebrow="Advanced">
        <p>
          Lloyd&apos;s algorithm only moves centroids locally, so a bad start (two centroids in one true cluster, one centroid stuck between two
          clusters) is usually never repaired. k-means++ seeds the centroids far apart, at random but weighted:
        </p>
        <Formula
          label="k-means++ seeding"
          tex={String.raw`P(\text{next center} = x) = \frac{D(x)^2}{\sum_{x'} D(x')^2}`}
          where={[[String.raw`D(x)`, "distance from x to the nearest center chosen so far"]]}
        >
          The first center is a uniformly random point. Points far from all existing centers are much more likely to be chosen, so empty regions
          get a center. Arthur and Vassilvitskii (2007) proved the seeding alone is O(log k)-competitive with the optimal clustering in
          expectation.
        </Formula>
        <InitLab />
        <p>
          In practice you also run several initializations and keep the lowest inertia (<code>n_init</code>). k-means++ costs k passes over the
          data, which is negligible next to Lloyd&apos;s iterations; for huge datasets k-means|| (scalable k-means++) does the seeding in a few
          parallel rounds.
        </p>
      </Section>

      <Section id="failures" title="When k-means fails" eyebrow="Advanced">
        <p>
          Minimizing squared Euclidean distance to a center bakes in assumptions: clusters are convex and roughly spherical, of similar spread and
          similar size, and every feature is on a comparable scale. Each assumption has a failure mode you can see:
        </p>
        <FailureLab />
        <CompareTable
          head={["Problem", "Symptom", "What to do"]}
          rows={[
            ["Features on different scales", "Clusters follow the largest-unit feature only", "Standardize (or otherwise scale) features first"],
            ["Non-convex shapes", "Moons and rings are cut by straight lines", "DBSCAN/HDBSCAN, spectral clustering"],
            ["Different spreads or elongated clusters", "Boundary at the bisector steals points", "Gaussian mixture with full covariances"],
            ["Outliers", "A centroid gets dragged toward far points", "k-medoids (PAM), trimming, or robust scaling"],
            ["Categorical features", "Means are meaningless", "k-modes / k-prototypes, or embeddings"],
            ["Very large n", "Each iteration is slow", "MiniBatchKMeans, k-means|| initialization"],
          ]}
        />
      </Section>

      <Section id="in-practice" title="In practice" eyebrow="In practice">
        <CodeBlock
          title="k-means with scaling, restarts and silhouette"
          code={`from sklearn.cluster import KMeans, MiniBatchKMeans
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score

X_s = StandardScaler().fit_transform(X)          # distances need comparable units

scores = {}
for k in range(2, 11):
    km = KMeans(n_clusters=k, init="k-means++", n_init=10, random_state=0).fit(X_s)
    scores[k] = (km.inertia_, silhouette_score(X_s, km.labels_, sample_size=5000, random_state=0))

best = KMeans(n_clusters=4, n_init=10, random_state=0).fit(X_s)
best.cluster_centers_, best.labels_

big = MiniBatchKMeans(n_clusters=4, batch_size=4096, random_state=0).fit(X_s)   # millions of rows`}
          highlightLines={[5, 9]}
        />
        <Callout kind="note">
          <p>
            In recent scikit-learn versions <code>n_init=&quot;auto&quot;</code> is the default, which runs a single k-means++ initialization. Pass{" "}
            <code>n_init=10</code> explicitly if you want multiple restarts.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Objective", body: "Minimize inertia Σ‖xᵢ − μ_c(i)‖². NP-hard globally; Lloyd finds a local minimum." },
            { title: "Lloyd's algorithm", body: "Assign to nearest centroid, move centroids to cluster means, repeat. O(nkd) per iteration." },
            { title: "Convergence", body: "Inertia never increases and partitions are finite, so it stops, but at a local optimum that depends on the start." },
            { title: "k-means++", body: "Seed with probability ∝ D(x)²; spreads centers out; O(log k)-competitive. Plus several restarts (n_init)." },
            { title: "Choosing k", body: "Elbow in inertia, peak mean silhouette, gap statistic/BIC, and business usefulness." },
            { title: "Assumptions", body: "Convex, spherical, similar-size, similar-spread clusters on scaled features. Otherwise GMM, DBSCAN, spectral." },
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
                Choose k and initialize k centroids (k-means++). Repeat: assign each point to its nearest centroid by Euclidean distance; recompute
                each centroid as the mean of its assigned points. Stop when assignments no longer change (or centroids move less than a tolerance).
                Run several initializations and keep the solution with the lowest inertia. Each iteration is O(n·k·d).
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why do you need to scale features before k-means?",
            a: (
              <p>
                k-means uses Euclidean distance, so a feature measured in large units (income in dollars) dominates one in small units (age in
                years): clusters would be formed almost entirely along the large-scale feature. Standardizing puts features on comparable scales. If
                some features should matter more, weight them deliberately rather than by accident of units.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Does k-means always converge? Does it find the best clustering?",
            a: (
              <p>
                It always converges in a finite number of steps: each assign and update step can only lower (or keep) the inertia, and there are
                finitely many ways to partition n points. But it converges to a local minimum that depends on initialization, and finding the global
                minimum is NP-hard. Mitigate with k-means++ seeding and multiple restarts, keeping the run with the lowest inertia.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you choose k?",
            a: (
              <p>
                Plot inertia vs k and look for the elbow; compute the mean silhouette for each k and prefer the peak; consider the gap statistic
                (compare inertia with that of uniform reference data) or BIC with a Gaussian mixture; check stability of clusters across bootstrap
                samples. Finally, sanity-check with the use case: clusters must be interpretable and actionable. Never minimize inertia alone, since it
                decreases monotonically to zero at k = n.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is k-means++ and why does it help?",
            a: (
              <p>
                A seeding procedure: pick the first center uniformly at random, then pick each subsequent center with probability proportional to
                D(x)², the squared distance to the nearest already-chosen center. Centers end up spread across the data, so Lloyd&apos;s algorithm
                starts near a good solution, converges in fewer iterations, and gets stuck in poor local optima far less often. The expected inertia
                of the seeding is within O(log k) of optimal.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How is k-means related to Gaussian mixture models?",
            a: (
              <p>
                k-means is a limiting case of EM for a Gaussian mixture where every component has the same spherical covariance{" "}
                <Tex>{String.raw`\sigma^2 I`}</Tex> and equal weights. As <Tex>{String.raw`\sigma \to 0`}</Tex>, the E-step&apos;s soft
                responsibilities become hard 0/1 assignments to the nearest mean, and the M-step&apos;s weighted means become plain cluster means:
                exactly Lloyd&apos;s two steps. A GMM generalizes this with soft assignments, per-cluster covariances (elliptical, different sizes) and
                mixing weights.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "You need to cluster 200 million user embeddings (d = 128) into 1,000 groups. How?",
            a: (
              <p>
                Full Lloyd iterations cost n·k·d ≈ 2.6 × 10¹³ operations each, too slow. Use mini-batch k-means (update centroids from random batches
                with per-centroid learning rates), k-means|| seeding, and approximate nearest-centroid search (e.g. FAISS with GPU) for the assign step.
                Optionally reduce dimension with PCA first, or cluster a large sample and then assign everyone to the nearest centroid. Validate with
                inertia on a held-out sample and cluster-size distributions.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
