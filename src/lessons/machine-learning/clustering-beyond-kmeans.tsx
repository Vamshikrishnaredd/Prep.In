import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DbscanStepper, KDistanceChooser, LinkageDendrogram, MethodShowdown } from "./widgets/clustering-beyond-kmeans";

/** People at 1, 2, 5, 6 and 20 and the tree of joins. 1 position = 10 px, 1 unit of join distance = 8 px. */
function TreePicture() {
  return (
    <svg
      viewBox="0 0 250 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five dots on a line at 1, 2, 5, 6 and 20, joined into a tree. A dashed cut below the tall last join leaves two groups"
    >
      <path d="M30 140 V132 H40 V140 M70 140 V132 H80 V140 M35 132 V116 H75 V132 M55 116 V28 H220 V140" fill="none" stroke="#4f46e5" strokeWidth={2} />
      <line x1={14} y1={72} x2={236} y2={72} stroke="#ea580c" strokeWidth={2} strokeDasharray="6 4" />
      <text x={140} y={66} fontSize={11} textAnchor="middle" fill="#c2410c">
        cut here: 2 groups
      </text>
      {[30, 40, 70, 80, 220].map((x) => (
        <circle key={x} cx={x} cy={140} r={4} fill="#18181b" />
      ))}
      <text x={35} y={156} fontSize={10} textAnchor="middle" fill="#52525b">
        1, 2
      </text>
      <text x={75} y={156} fontSize={10} textAnchor="middle" fill="#52525b">
        5, 6
      </text>
      <text x={220} y={156} fontSize={10} textAnchor="middle" fill="#52525b">
        20
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Five people stand along a path. Two stand close together, two more stand close together a bit further on, and one stands far away. How many
          groups do you see? And is the far one a group, or nobody&apos;s friend? Finding groups in data with no answers given is called{" "}
          <strong>clustering</strong>, and each group is a <strong>cluster</strong>.
        </p>
        <p>
          A popular method, k-means, asks you for the number of groups and works best when they are round blobs of similar size. This lesson shows
          three other ways to group: by building a tree, by looking for crowded places, and by giving each person shares of several groups.
        </p>
      </Lead>

      <BigIdea
        hook="There are different meanings of “group”: things that join early in a tree, things in a crowded patch, or things under the same bell curve."
        because="Each meaning gives its own method (hierarchical clustering, DBSCAN, Gaussian mixture), so each one succeeds and fails on different shapes of data."
      >
        <TreePicture />
      </BigIdea>

      <Section id="by-hand" title="Five people on a line" eyebrow="Start here">
        <p>
          The five people stand at positions <strong>1, 2, 5, 6 and 20</strong> (in metres). The distance between two people is the difference of
          their positions.
        </p>
        <SubHeading>Way 1: keep joining the two closest groups</SubHeading>
        <p>
          Start with five groups of one. Join the two closest groups, write down the distance, and repeat. Here the distance between two groups is the
          gap between their nearest members.
        </p>
        <CompareTable
          head={["Join", "Who joins", "Distance"]}
          rows={[
            ["1", "1 and 2", "1"],
            ["2", "5 and 6", "1"],
            ["3", "{1,2}, {5,6}", "3"],
            ["4", "all 4, and 20", "14"],
          ]}
        />
        <p>
          Draw the joins as a small tree, as in the picture above. The distances go 1, 1, 3, then a big jump to 14. Cut the tree before the big jump,
          and you are left with two groups: {"{1, 2, 5, 6}"} and {"{20}"}. Cut lower, between 1 and 3, and you get three: {"{1, 2}"}, {"{5, 6}"}{" "}
          and {"{20}"}.
        </p>
        <SubHeading>Way 2: look for crowded places</SubHeading>
        <p>
          Give everyone an arm&apos;s reach of 1.5 metres. A place is crowded if at least 2 people are within reach, counting yourself. Crowded
          people who can reach each other form one group.
        </p>
        <QuickCheck
          kind="predict"
          question="What happens to the person at 20 in each way?"
          options={[
            "Both ways put them in the group with 5 and 6",
            "The tree joins them in at the very end; the crowd rule puts them in no group",
            "Both ways make them a normal group of their own",
            "The tree leaves them out; the crowd rule puts them in the nearest group",
          ]}
          answer={1}
          explanation="The tree always ends with everyone joined, so 20 comes in last, at distance 14. If you cut before that, 20 is alone. The crowd rule finds nobody within 1.5 of 20, so 20 belongs to no group at all. It is called noise."
        />
        <CompareTable
          head={["Person", "Within 1.5", "Result"]}
          rows={[
            ["1", "1, 2", "group A"],
            ["2", "1, 2", "group A"],
            ["5", "5, 6", "group B"],
            ["6", "5, 6", "group B"],
            ["20", "20", "noise"],
          ]}
        />
        <SubHeading>Way 3: give shares instead of yes or no</SubHeading>
        <p>
          A new person arrives at 3. Put a bell-shaped hill over each pair: one centred at 1.5, one at 5.5, both equally big and equally wide (a
          typical spread of 1.5). The height of a hill at position 3 says how well that group explains the person.
        </p>
        <StepsList
          items={[
            { title: "Height of the left hill at 3", body: "About 0.161." },
            { title: "Height of the right hill at 3", body: "About 0.066." },
            { title: "Turn the heights into shares", body: "0.161 ÷ (0.161 + 0.066) = 0.71. So the person is 71% left group and 29% right group." },
          ]}
        />
        <p>Halfway between the centres, at 3.5, both hills are equally high, so the shares are 50% and 50%.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Keep joining the closest groups", "agglomerative (bottom-up) hierarchical clustering", ""],
            ["The tree of joins", "dendrogram", ""],
            ["Gap between nearest members", "single linkage", ""],
            ["Crowd rule", "DBSCAN", ""],
            ["Arm's reach, 1.5", "eps, the radius", "ε"],
            ["At least 2 people", "min_samples (also written minPts)", ""],
            ["Crowded person", "core point", ""],
            ["Person in no group", "noise point", ""],
            ["Hills mixed together", "Gaussian mixture model (GMM)", ""],
            ["71% and 29%", "soft assignment, or responsibilities", "r"],
          ]}
        />
      </Section>

      <Section id="hierarchical" title="Trees: hierarchical clustering" eyebrow="Way 1">
        <p>
          Think of a family tree: close relatives meet low down, distant ones high up. The method starts with every point alone and joins the closest
          pair of clusters until one is left. The record of joins is the <strong>dendrogram</strong>. You may choose the number of clusters
          afterwards, by choosing the height of the cut.
        </p>
        <p>
          But “closest” needs a rule when a group has several members. That rule is the <strong>linkage</strong>. There are four common ones:
        </p>
        <CompareTable
          head={["Linkage", "Join distances", "Tends to make"]}
          rows={[
            ["single", "1, 1, 3, 14", "long chains"],
            ["complete", "1, 1, 5, 19", "tight blobs"],
            ["average", "1, 1, 4, 16.5", "in between"],
            ["Ward", "1, 1, 5.7, 20.9", "round blobs"],
          ]}
          caption="The five people. All four rules join in the same order here, but at different heights."
        />
        <Formula
          label="Linkage rules"
          tex={String.raw`\begin{aligned} d_{\text{single}} &= \min_{a\in A,\,b\in B}\lVert a-b\rVert \\ d_{\text{complete}} &= \max_{a\in A,\,b\in B}\lVert a-b\rVert \\ d_{\text{average}} &= \frac{1}{|A|\,|B|}\sum_{a\in A}\sum_{b\in B}\lVert a-b\rVert \\ \Delta_{\text{Ward}} &= \frac{|A|\,|B|}{|A|+|B|}\,\lVert\mu_A-\mu_B\rVert^2 \end{aligned}`}
          where={[
            [String.raw`A,\ B`, "the two clusters"],
            [String.raw`a,\ b`, "one member of each"],
            [String.raw`\lVert a-b\rVert`, "the straight-line (Euclidean) distance between them"],
            [String.raw`|A|`, "the number of members in A"],
            [String.raw`\mu_A`, "the average position of A"],
            [String.raw`\sum`, "add up over every pair"],
          ]}
        >
          <strong>In words:</strong> single takes the nearest pair, complete the farthest pair, average the mean of all pairs. Ward asks how much the
          total squared distance to the group centres grows if you join. For {"{1, 2}"} and {"{5, 6}"}: single 3, complete 5, average 4, and Ward Δ
          = (2 × 2 ÷ 4) × 4² = 16.
        </Formula>
        <p>
          In the figure, drag the dashed cut line up and down. Then switch the linkage to <strong>Complete</strong> and watch what happens to the
          long chain at the bottom.
        </p>
        <LinkageDendrogram />
        <Callout kind="note" title="Going deeper: chaining, other distances, cost">
          <p>
            Single linkage follows thin bridges of points. That helps with long shapes and hurts badly with noise, and is called{" "}
            <strong>chaining</strong>. Single, complete and average work with other distance measures too; Ward needs Euclidean distance. The plain
            algorithm stores all n × n distances: O(n²) memory and between O(n²) and O(n³) time. That is fine for thousands of points, not millions.
            The table of heights uses the scikit-learn and SciPy convention for Ward, height = √(2Δ): √32 ≈ 5.7.
          </p>
        </Callout>
      </Section>

      <Section id="density" title="Crowds: DBSCAN" eyebrow="Way 2">
        <p>
          Picture people in a park. A crowd can be any shape: a ring around a fountain, a long queue. DBSCAN finds such shapes by saying that a
          cluster is a connected dense region. You give it two numbers: the radius <Tex>{String.raw`\varepsilon`}</Tex> (“epsilon”) and the count
          min_samples. Each point then gets one of three kinds:
        </p>
        <CompareTable
          head={["Kind", "Rule"]}
          rows={[
            ["core", "at least min_samples points (itself included) within eps"],
            ["border", "not core, but within eps of a core point"],
            ["noise", "neither of those"],
          ]}
        />
        <p>
          Example with reach 1.5 and min_samples 3, for people at 1, 2 and 3. The person at 2 reaches all three, so is core. The people at 1 and 3
          reach only two each, but they are within reach of the core person, so they are border points.
        </p>
        <p>
          A cluster is a set of core points linked through each other&apos;s circles, plus their border points. Core points pass the cluster on;
          border points do not. So the number of clusters comes out of the data. You do not choose it.
        </p>
        <p>
          Press <strong>Play</strong> and watch clusters grow. At the starting eps of 0.20 the two crescent moons break into 8 pieces. Now slide eps
          to <strong>0.30</strong> and you get the two moons. Try 0.07 (everything is noise) and 0.50 (one big cluster).
        </p>
        <DbscanStepper />
        <QuickCheck
          question="A border point of cluster A is also within eps of a core point of cluster B. Which cluster does standard DBSCAN give it?"
          options={["Both, clusters may overlap", "Whichever cluster reaches it first (depends on the order)", "Noise, because it is unclear", "The larger cluster"]}
          answer={1}
          explanation="The cluster that reaches it first takes it. So the answer can depend on the order in which points are visited. Which points are core and which are noise does not depend on the order; only shared border points do."
        />
      </Section>

      <Section id="gmm" title="Shares: Gaussian mixtures" eyebrow="Way 3">
        <p>
          Imagine heights of men and women measured together. You see one spread of numbers, made of two overlapping bells. A{" "}
          <strong>Gaussian mixture</strong> assumes your data came from k bell curves (a Gaussian is a bell curve) and works out where they sit. In
          2-D a bell is a hill whose outline is an ellipse, so it can be stretched and tilted.
        </p>
        <Formula
          label="The mixture and the shares"
          tex={String.raw`\begin{aligned} p(x) &= \sum_{j=1}^{k}\pi_j\,\mathcal N(x\mid\mu_j,\Sigma_j) \\ r_{ij} &= \frac{\pi_j\,\mathcal N(x_i\mid\mu_j,\Sigma_j)}{p(x_i)} \end{aligned}`}
          where={[
            [String.raw`p(x)`, "how likely a point at x is under the whole mixture"],
            [String.raw`\pi_j`, "weight: the fraction of points that bell j accounts for (the weights add to 1)"],
            [String.raw`\mathcal N`, "the bell curve"],
            [String.raw`\mu_j`, "centre of bell j"],
            [String.raw`\Sigma_j`, "covariance: the width and tilt of bell j"],
            [String.raw`r_{ij}`, "share of point i that belongs to bell j"],
          ]}
        >
          <strong>In words:</strong> add up the weighted bells. A point&apos;s share of bell j is that bell&apos;s weighted height divided by the
          total height. For the person at 3, with equal weights: 0.161 ÷ (0.161 + 0.066) = 0.71.
        </Formula>
        <p>
          Nobody tells you where the bells are. The method that finds them is called <strong>EM</strong> (expectation-maximisation). It repeats two
          steps:
        </p>
        <StepsList
          items={[
            { title: "E step: hand out shares", body: "With the current bells, compute every point's share of every bell." },
            { title: "M step: move the bells", body: "Recompute each bell's weight, centre and shape as averages, with each point counted by its share." },
          ]}
        />
        <p>
          The fit of the model to the data never gets worse from step to step. But EM can stop at a solution that is only locally the best. So start
          from a k-means result and try several starts.
        </p>
        <p>
          Now compare three methods on the same points. Switch the dataset, and look at which one matches the true shapes. <strong>ARI</strong>{" "}
          (adjusted Rand index) measures that match: 1 is perfect, about 0 is random.
        </p>
        <MethodShowdown />
        <p>
          On the two moons, DBSCAN matches the shapes while k-means and GMM cut through them. On the tilted stripes, the GMM wins, because its bells
          can stretch. With different densities, k-means and GMM do well. DBSCAN at the starting eps marks many points of the loose blob as noise.
        </p>
        <Callout kind="note" title="Going deeper: k-means, and bells that collapse">
          <p>
            k-means is a limit of a GMM. Give all bells the same round shape σ²I (same width σ in every direction) and let σ go to 0: each share
            becomes 0 or 1. A GMM with full covariances handles long, tilted, differently sized blobs, but still assumes each cluster is roughly
            bell-shaped. A bell can also shrink onto a single point. Ask for 2 bells on our five people and one bell covers 1, 2, 5, 6 while the
            other sits only on 20. A GMM has no noise label: every point&apos;s shares add to 100%.
          </p>
        </Callout>
      </Section>

      <Section id="eps" title="Choosing eps and min_samples" eyebrow="Tuning">
        <p>
          Pick min_samples first. A rule of thumb is about twice the number of columns (4 for 2-D data), and at least columns + 1. Use a larger value
          for noisy or large data.
        </p>
        <p>
          Then ask each point: how far must my reach be to count as core? That is the distance to its min_samples-th nearest point, counting itself.
          For the five people with min_samples 2, sorted, it is 1, 1, 1, 1, 14. Any eps from 1 up to just under 14 separates the four from the one
          at 20. (From 3 upward it also merges the two pairs.) This sorted curve is the <strong>k-distance plot</strong>. Its sharp bend, the{" "}
          <strong>knee</strong>, is a good first guess for eps.
        </p>
        <p>
          In the figure, press <strong>Snap eps to the knee</strong>. Then nudge eps upwards and watch the number of clusters.
        </p>
        <KDistanceChooser />
        <Trap
          title="“the knee gives the right eps”"
          wrong="The knee says 0.25, so 0.25 is the answer."
          right="On these moons, 0.25 gives 4 clusters; 0.30 gives the 2 moons. Start at the knee, then look at the result."
          why="The knee only shows where distances start to jump. It does not know which shapes you care about."
        />
        <QuickCheck
          question="You double every column (all coordinates × 2) and keep eps and min_samples. What happens?"
          options={["Nothing, DBSCAN ignores units", "Each circle covers less of the data, so you get more noise or broken clusters", "More points become core", "Only min_samples is affected"]}
          answer={1}
          explanation="All distances double while eps stays the same. eps is a real distance, so if the units change, eps must change too. This is why you scale your columns first."
        />
        <Callout kind="note" title="Going deeper: where DBSCAN struggles">
          <p>
            One eps for the whole data set cannot serve clusters of very different density. HDBSCAN and OPTICS were built for that. With very many
            columns, all distances start to look alike (distances <strong>concentrate</strong>), so eps loses its meaning.
          </p>
        </Callout>
      </Section>

      <Section id="eval" title="Is the grouping any good, with no answers?" eyebrow="Evaluation">
        <p>
          A good group is tight inside and far from the others. The <strong>silhouette</strong> score turns that into a number for each point.
        </p>
        <Formula
          label="Silhouette of point i"
          tex={String.raw`s_i=\frac{b_i-a_i}{\max(a_i,b_i)}`}
          where={[
            [String.raw`a_i`, "average distance to the other points of its own cluster"],
            [String.raw`b_i`, "average distance to the points of the nearest other cluster"],
            [String.raw`\max`, "the larger of the two"],
          ]}
        >
          <strong>In words:</strong> how much closer you are to your own group than to the next one, from −1 to 1. Person 1 has a = 1 and b = (4 +
          5) ÷ 2 = 4.5, so s = 3.5 ÷ 4.5 = 0.78. The average over the four grouped people is 0.75.
        </Formula>
        <Trap
          title="“the higher silhouette is the better clustering”"
          wrong="On the moons, k-means scores 0.49 and DBSCAN 0.33, so k-means found the better groups."
          right="DBSCAN is the one that matches the two moons (ARI 0.97 against 0.24). Silhouette prefers round, compact groups."
          why="It uses average distances inside a group, and the two ends of a crescent are far apart."
        />
        <p>
          Two other scores, <strong>Davies-Bouldin</strong> (lower is better) and <strong>Calinski-Harabasz</strong> (higher is better), share this
          taste for round groups. For crowd-shaped clusters, use <strong>DBCV</strong> (a score built for density), or check that the groups stay the
          same when you resample, and whether they make sense to someone who knows the data. If you do have true answers, use ARI or{" "}
          <strong>NMI</strong> (normalised mutual information: how much one grouping tells you about the other, 0 to 1).
        </p>
        <CompareTable
          caption="Choosing a method. n = points, d = columns, k = clusters. Deterministic = same answer on every run."
          head={["", "k-means", "Hierarchical", "DBSCAN", "GMM"]}
          rows={[
            ["Cluster shape", "Round blobs", "Depends on linkage", "Any shape", "Elliptical (Gaussian)"],
            ["Must set k?", "Yes", "No, cut afterwards", "No (eps, min_samples)", "Yes (use BIC)"],
            ["Outliers", "Pull the centres", "Single: chains; others: absorbed", "Labelled as noise", "Widen the bells"],
            ["Assignment", "Hard (one group)", "Hard, nested", "Hard + noise", "Soft (shares)"],
            ["Cost", "O(nkd) per pass", "O(n²) memory", "O(n log n) with an index in few dimensions, else O(n²)", "O(nkd²) per pass"],
            ["Deterministic", "No (random start)", "Yes", "Yes, except border ties", "No (random start)"],
          ]}
        />
        <p>
          <strong>BIC</strong> (Bayesian information criterion) scores how well a mixture fits, with a penalty for every extra setting. Try several k
          and take the lowest.
        </p>
      </Section>

      <Section id="code" title="In scikit-learn" eyebrow="Code">
        <p>The five people again. StandardScaler rescales a column to average 0 and spread 1.</p>
        <CodeBlock
          lang="python"
          title="Three alternatives to k-means"
          code={`import numpy as np
from scipy.cluster.hierarchy import linkage
from sklearn.cluster import DBSCAN, AgglomerativeClustering
from sklearn.mixture import GaussianMixture
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score

X = np.array([[1], [2], [5], [6], [20]], dtype=float)   # the five people

# 1. Hierarchical: the distance of every join, then cut the tree
print(linkage(X, "single")[:, 2])
agg = AgglomerativeClustering(n_clusters=2, linkage="single").fit(X)  # or ward / complete / average
print(agg.labels_)

# 2. DBSCAN: reach 1.5, at least 2 people (min_samples counts the point itself)
db = DBSCAN(eps=1.5, min_samples=2).fit(X)
labels = db.labels_                                      # -1 means noise
core_mask = np.zeros_like(labels, bool)
core_mask[db.core_sample_indices_] = True
print(labels, core_mask.sum())

# eps is a distance, so after scaling it must be scaled too
scaler = StandardScaler()
Z = scaler.fit_transform(X)
print(DBSCAN(eps=1.5 / scaler.scale_[0], min_samples=2).fit(Z).labels_)

# 3. Gaussian mixture. First the by-hand share for a person at 3
bell = lambda centre: np.exp(-0.5 * ((3 - centre) / 1.5) ** 2)
print((bell(1.5) / (bell(1.5) + bell(5.5))).round(2))

# then let EM fit 3 bells by itself
gmm = GaussianMixture(n_components=3, covariance_type="full",
                      n_init=5, random_state=0).fit(X)
soft = gmm.predict_proba(X)                              # shares (responsibilities)
print(np.sort(gmm.means_.ravel()), soft.max(axis=1).round(2))
print(gmm.bic(X).round(1))                               # compare over k: lowest wins

mask = labels != -1                                      # leave noise out yourself
print(silhouette_score(X[mask], labels[mask]).round(3))`}
          output={`[ 1.  1.  3. 14.]
[0 0 0 0 1]
[ 0  0  1  1 -1] 4
[ 0  0  1  1 -1]
0.71
[ 1.5  5.5 20. ] [1. 1. 1. 1. 1.]
17.3
0.746`}
        />
        <p>The fitted bells are narrow, so each of the five people gets a share of almost 100% in one of them.</p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "DBSCAN: what makes a point core, border or noise?", back: "Core: at least min_samples points (itself included) within eps.\nBorder: not core, but within eps of a core point.\nNoise: neither." },
            { front: "Single, complete, average linkage: which distance?", back: "Single: nearest pair.\nComplete: farthest pair.\nAverage: mean over all pairs." },
            { front: "A GMM point's share of bell j?", back: "(weight j × height of bell j) ÷ (the sum of that over all bells). The shares add to 1." },
            { front: "Why does DBSCAN not need the number of clusters?", back: "Clusters grow from core point to core point. However many separate dense regions exist, that is how many you get, for your eps and min_samples." },
            { front: "Why scale columns before DBSCAN?", back: "eps is one real distance for all columns. A column with big numbers would decide who is close." },
            { front: "Does a higher silhouette mean better clusters?", back: "Not always. It favours round, compact groups, so it can rank a wrong round answer above true crescent shapes." },
            { front: "Does the k-distance knee give the best eps?", back: "It gives a starting guess. Run DBSCAN near it and check the clusters." },
            { front: "People at 1, 2, 5, 6, 20. Single-linkage join distances?", back: "1, 1, 3, 14. Cutting before the jump to 14 leaves {1, 2, 5, 6} and {20}." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/k-means", title: "k-means", why: "The hard, round special case that these three methods relax." },
            { href: "/machine-learning/feature-engineering", title: "Feature engineering", why: "Scaling decides what “close” means for every method here." },
            { href: "/machine-learning/knn", title: "k-nearest neighbours", why: "The same idea of distance to the nearest points, used for prediction." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Hierarchical", body: "Join the closest pair again and again; cut the dendrogram at any height. Single chains; complete and Ward are compact; average is in between." },
            { title: "DBSCAN", body: "Core, border and noise from eps and min_samples. Any shape, no k, outliers labelled. One eps struggles when densities differ." },
            { title: "GMM + EM", body: "Soft shares from a mix of bell curves. Full covariances fit tilted ellipses. Choose k by BIC. Run several starts." },
            { title: "Choosing eps", body: "Sort each point's distance to its min_samples-th neighbour; start at the knee. Scale columns first." },
            { title: "Evaluation", body: "Silhouette, Davies-Bouldin and Calinski-Harabasz favour round clusters. With true labels use ARI or NMI, and say how you treated noise." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "When does k-means fail and what do you use instead?",
            a: (
              <p>
                <strong>In short:</strong> when the groups are not round blobs of similar size. It fails on curved shapes (moons, rings), very
                different sizes or densities, long stretched clusters and with outliers, because it measures squared distance to a centre. Use DBSCAN
                or HDBSCAN for any shape plus noise, a full-covariance GMM for ellipses, and hierarchical clustering for a nested view.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Define core, border and noise points in DBSCAN.",
            a: "Core: at least minPts points (itself included) within eps. Border: not core, but within eps of a core point. Noise: neither. A cluster is a set of core points connected through each other's eps-circles, plus their border points.",
          },
          {
            level: "Medium",
            q: "How do you pick eps and minPts?",
            a: "In short: choose the count first, then read eps off a plot. minPts is roughly 2 × the number of dimensions (at least 3 to 4), larger for noisy data. For eps, plot each point's distance to its minPts-th neighbour, sorted, and look at the knee. Standardise the features first, and check the result by eye or by how stable it is.",
          },
          {
            level: "Medium",
            q: "Compare single, complete, average and Ward linkage.",
            a: "In short: they differ in how they measure the distance between two groups. Single uses the nearest pair: it follows long shapes but chains through noise. Complete uses the farthest pair: compact clusters, and it may split long ones. Average uses the mean pair distance. Ward picks the join that increases the within-cluster variance least: round, similar-sized clusters, Euclidean only.",
          },
          {
            level: "Medium",
            q: "How is a Gaussian mixture different from k-means?",
            a: "In short: a GMM also learns the shape of each group and gives shares instead of one label. It fits weights, means and covariances by EM. k-means fits only means, with hard assignments, and implicitly assumes equal round clusters; it is the limit of a GMM with shared covariance σ²I as σ goes to 0. A GMM handles tilted ellipses, can still get stuck in a local optimum, and needs k (use BIC or AIC).",
          },
          {
            level: "Hard",
            q: "Why can a silhouette score mislead when comparing k-means and DBSCAN, and what would you do?",
            a: "In short: it likes round groups. Silhouette uses mean distances to cluster members, so it rewards compact convex clusters and penalises long or nested ones, even when they are the true structure. Noise points also have to be handled. Prefer density-aware scores (DBCV), stability under resampling, external scores if any labels exist, and usefulness for the task.",
          },
        ]}
      />
    </>
  );
}
