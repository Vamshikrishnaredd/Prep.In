import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DbscanStepper, KDistanceChooser, LinkageDendrogram, MethodShowdown } from "./widgets/clustering-beyond-kmeans";

export default function Lesson() {
  return (
    <>
      <Lead>
        k-means assumes clusters are round, similar in size and well separated, because it carves space into Voronoi cells around centroids. Real data is often
        crescent shaped, elongated, nested or sprinkled with outliers. Density-based (DBSCAN), connectivity-based (hierarchical) and model-based (Gaussian mixtures)
        methods each relax a different assumption. Interviews test whether you know which one to reach for and why.
      </Lead>

      <Section id="density" title="DBSCAN: clusters are dense regions" eyebrow="Density">
        <p>
          DBSCAN has two parameters: a radius <Tex>{String.raw`\varepsilon`}</Tex> and a count <code>minPts</code>. A point is a <b>core</b> point if at least
          minPts points (itself included) lie within <Tex>{String.raw`\varepsilon`}</Tex> of it. A <b>border</b> point is not core but lies within{" "}
          <Tex>{String.raw`\varepsilon`}</Tex> of a core point. Everything else is <b>noise</b>. A cluster is the set of core points connected through overlapping
          eps-circles (density-reachability) plus their border points. Because clusters grow by chaining, they can take any shape, and the number of clusters is an
          output, not an input.
        </p>
        <DbscanStepper />
        <Callout kind="tip" title="Try this">
          Press Sensible and step through: the first core point seeds a cluster, which then spreads along the moon. Now try &quot;eps too small&quot; (everything fragments
          into noise and tiny clusters) and &quot;eps too large&quot; (both moons fuse into one). Raising minPts at a fixed eps turns thin bridges into noise.
        </Callout>
        <QuickCheck
          question="A border point of cluster A is also within eps of a core point of cluster B. Which cluster does standard DBSCAN give it?"
          options={["Both, clusters may overlap", "Whichever cluster reached it first (order dependent)", "Noise, because it is ambiguous", "The larger cluster"]}
          answer={1}
          explanation="Core points and noise are deterministic; border points can be claimed by either cluster, so their assignment depends on the visiting order. That is the only order dependence in DBSCAN."
        />
      </Section>

      <Section id="hierarchical" title="Hierarchical clustering and linkage" eyebrow="Connectivity">
        <p>
          Agglomerative clustering starts with n singleton clusters and merges the closest pair until one remains. The record of merges is a{" "}
          <b>dendrogram</b>; cutting it at a height gives a flat clustering, so you can choose the number of clusters after the fact. How &quot;closest&quot; is measured
          between two clusters is the <b>linkage</b>:
        </p>
        <Formula
          tex={String.raw`d_{\text{single}}=\min_{a\in A,b\in B}\lVert a-b\rVert,\quad d_{\text{complete}}=\max_{a\in A,b\in B}\lVert a-b\rVert,\quad d_{\text{avg}}=\frac{1}{|A||B|}\sum_{a,b}\lVert a-b\rVert`}
          label="Linkage criteria"
          where={[
            ["A, B", "two clusters (sets of points)"],
            [String.raw`\lVert a-b\rVert`, "Euclidean distance (any metric works except for Ward)"],
          ]}
        >
          Ward&apos;s linkage merges the pair with the smallest increase in total within-cluster sum of squares:{" "}
          <Tex>{String.raw`\Delta=\frac{|A||B|}{|A|+|B|}\lVert\mu_A-\mu_B\rVert^2`}</Tex>.
        </Formula>
        <LinkageDendrogram />
        <Callout kind="pitfall" title="Chaining and cost">
          Single linkage follows thin bridges, which is great for elongated shapes and terrible with noise. Complete and Ward prefer compact blobs. The naive
          algorithm needs the full n x n distance matrix, so O(n^2) memory and between O(n^2) and O(n^3) time: fine for thousands of points, not millions.
        </Callout>
      </Section>

      <Section id="gmm" title="Gaussian mixtures in one paragraph" eyebrow="Model-based">
        <p>
          A Gaussian mixture models the data as <Tex>{String.raw`p(x)=\sum_{j=1}^{k}\pi_j\,\mathcal N(x\mid\mu_j,\Sigma_j)`}</Tex> and fits it by EM. The E step
          computes each point&apos;s responsibility <Tex>{String.raw`r_{ij}\propto\pi_j\,\mathcal N(x_i\mid\mu_j,\Sigma_j)`}</Tex>, a soft assignment; the M step
          re-estimates weights, means and covariances as responsibility-weighted averages. Likelihood never decreases, but EM only finds a local optimum, so
          initialise from k-means and use restarts. k-means is the limit of a GMM with equal spherical covariances and hard assignments. With full covariances a GMM
          handles elongated, tilted, differently sized blobs, and gives probabilities, but it still assumes each cluster is roughly Gaussian.
        </p>
        <MethodShowdown />
        <Callout kind="intuition" title="Read the scores carefully">
          Moons: only DBSCAN recovers the crescents; k-means and GMM cut them in the middle. Stripes: the full-covariance GMM wins, k-means slices across the
          stripes. Different densities: k-means is fine, while a single eps cannot fit a dense and a sparse blob (the sparse one fragments or turns to noise).
          Notice the silhouette often prefers the wrong round clusters, which leads to the evaluation section.
        </Callout>
      </Section>

      <Section id="eps" title="Choosing eps and minPts" eyebrow="Tuning">
        <p>
          Rule of thumb: minPts of at least dimensions + 1, typically 2 x dimensions (4 for 2D, larger for noisy or big data). Then sort every point&apos;s distance to
          its minPts-th nearest neighbour; the &quot;knee&quot; of that curve is a good eps because points left of it have dense neighbourhoods and points right of it are
          outliers. The plot is exactly the core-point test at every possible eps.
        </p>
        <KDistanceChooser />
        <Callout kind="pitfall" title="Where DBSCAN struggles">
          One global eps cannot serve clusters of very different density (HDBSCAN and OPTICS address this), and in high dimensions distances concentrate so eps
          becomes meaningless. Scale features first: eps is a distance.
        </Callout>
        <QuickCheck
          question="You double every feature's units (rescale all coordinates by 2) without changing eps or minPts. What happens?"
          options={["Nothing, DBSCAN is scale invariant", "Neighbourhoods shrink in data terms, so more points become noise or clusters fragment", "More points become core", "Only minPts is affected"]}
          answer={1}
          explanation="Distances double while eps stays the same, so each eps-circle covers half the original extent. eps is an absolute distance, so rescaling the data requires rescaling eps (or standardising first)."
        />
      </Section>

      <Section id="eval" title="Evaluating without labels" eyebrow="Evaluation">
        <p>
          Without ground truth, internal indices judge compactness and separation. The silhouette of point i is{" "}
          <Tex>{String.raw`s_i=\frac{b_i-a_i}{\max(a_i,b_i)}`}</Tex>, with <Tex>{String.raw`a_i`}</Tex> the mean distance to its own cluster and{" "}
          <Tex>{String.raw`b_i`}</Tex> the mean distance to the nearest other cluster; it lies in [-1, 1]. Davies-Bouldin (lower is better) and Calinski-Harabasz
          (higher is better) are alternatives. All three reward convex, well separated clusters, so they systematically favour k-means style answers over
          crescents; for density clusters use DBCV or judge by stability and domain sense. When labels exist, use external scores such as the adjusted Rand index or
          normalised mutual information, as the showdown above does.
        </p>
        <CompareTable
          caption="Choosing a clustering method"
          head={["", "k-means", "Hierarchical", "DBSCAN", "GMM"]}
          rows={[
            ["Cluster shape", "Convex, round", "Depends on linkage", "Arbitrary", "Elliptical (Gaussian)"],
            ["Must set k?", "Yes", "No, cut afterwards", "No (eps, minPts)", "Yes (use BIC)"],
            ["Outliers", "Distort centroids", "Single: chains; others: absorbed", "Labelled as noise", "Inflate covariances"],
            ["Assignment", "Hard", "Hard, nested", "Hard + noise", "Soft (probabilities)"],
            ["Cost", "O(nkd) per iteration", "O(n^2) memory", "O(n log n) with index, else O(n^2)", "O(nkd^2) per iteration"],
            ["Deterministic", "No (init)", "Yes", "Yes, except border ties", "No (init)"],
          ]}
        />
      </Section>

      <Section id="code" title="In scikit-learn" eyebrow="Code">
        <CodeBlock
          lang="python"
          title="Three alternatives to k-means"
          code={`from sklearn.cluster import DBSCAN, AgglomerativeClustering
from sklearn.mixture import GaussianMixture
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score

X = StandardScaler().fit_transform(X)        # eps is a distance: scale first

db = DBSCAN(eps=0.3, min_samples=5).fit(X)   # min_samples counts the point itself
labels = db.labels_                          # -1 means noise
core_mask = np.zeros_like(labels, bool)
core_mask[db.core_sample_indices_] = True

agg = AgglomerativeClustering(n_clusters=3, linkage="ward").fit(X)  # or single / complete / average

gmm = GaussianMixture(n_components=3, covariance_type="full",
                      n_init=5, random_state=0).fit(X)
soft = gmm.predict_proba(X)                  # responsibilities
print(gmm.bic(X))                            # pick k with the lowest BIC

mask = labels != -1                          # silhouette ignores noise only if you mask it
print(silhouette_score(X[mask], labels[mask]))`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "DBSCAN", body: "Core / border / noise from eps and minPts; clusters grow by density-reachability; arbitrary shapes, no k, built-in outliers; one global eps hurts with varying density." },
            { title: "Hierarchical", body: "Merge the closest pair repeatedly; the dendrogram lets you cut at any k. Single chains, complete and Ward are compact, average in between." },
            { title: "GMM + EM", body: "Soft assignments from a mixture of Gaussians; full covariances handle tilted ellipses; choose k by BIC; k-means is the hard, spherical special case." },
            { title: "Choosing eps", body: "Sorted distance to the minPts-th neighbour; take the knee. Always scale features first." },
            { title: "Evaluation", body: "Silhouette, Davies-Bouldin, Calinski-Harabasz favour convex clusters; use ARI/NMI when labels exist and exclude noise carefully." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "When does k-means fail and what do you use instead?", a: "It fails on non-convex shapes (moons, rings), very different sizes or densities, strongly elongated clusters and with outliers, since it minimises squared distance to spherical centroids. Use DBSCAN or HDBSCAN for arbitrary shapes and noise, a full-covariance GMM for elliptical clusters, hierarchical clustering when you want a nested view." },
          { level: "Easy", q: "Define core, border and noise points in DBSCAN.", a: "Core: at least minPts points (itself included) within eps. Border: not core but within eps of a core point. Noise: neither. Clusters are connected components of core points (via eps-neighbourhood) plus their border points." },
          { level: "Medium", q: "How do you pick eps and minPts?", a: "minPts is roughly 2 x dimensions (at least 3-4), larger for noisy data. For eps, plot the sorted distance of each point to its minPts-th neighbour and choose the knee. Standardise features first; check the result visually or with a stability analysis." },
          { level: "Medium", q: "Compare single, complete, average and Ward linkage.", a: "Single uses the nearest pair: handles elongated shapes but chains through noise. Complete uses the farthest pair: compact clusters, splits long ones. Average uses the mean pair distance. Ward minimises the increase in within-cluster variance: round, similar-sized clusters, Euclidean only." },
          { level: "Medium", q: "How is a Gaussian mixture different from k-means?", a: "A GMM fits means, covariances and weights by EM and returns soft responsibilities; k-means fits only means with hard assignments and implicitly assumes equal spherical clusters. k-means is the limit of a GMM with shared covariance sigma^2 I as sigma goes to 0. A GMM handles tilted ellipses but is still local-optimum prone and needs k (use BIC/AIC)." },
          { level: "Hard", q: "Why can a silhouette score mislead when comparing k-means and DBSCAN, and what would you do?", a: "Silhouette uses mean distances to cluster members, so it rewards compact convex clusters and penalises elongated or nested ones, even when they are the true structure. Noise points also need excluding. Prefer density-aware indices (DBCV), stability under resampling, external indices if any labels exist, and downstream usefulness." },
        ]}
      />
    </>
  );
}
