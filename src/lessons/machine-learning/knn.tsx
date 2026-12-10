import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CurseOfDimensionality, KRegions, NeighborVote, ScalingEffect } from "./widgets/knn";

export default function Knn() {
  return (
    <>
      <Lead>
        <p>
          k-nearest neighbors is the simplest model that actually works: to classify a point, look at the k most similar training examples and let
          them vote. Because it has almost no machinery, it is the perfect place to see three ideas interviewers love: how one hyperparameter trades
          bias for variance, why feature scaling matters, and why distances break down in high dimensions.
        </p>
      </Lead>

      <Section id="algorithm" title="The algorithm: ask the neighbors" eyebrow="Basics">
        <p>
          k-NN has no training step beyond storing the data. That makes it a <strong>lazy</strong>, <strong>non-parametric</strong> model: its
          complexity grows with the dataset instead of living in a fixed set of weights. To predict at a new point x:
        </p>
        <ol>
          <li>Compute the distance from x to every training point.</li>
          <li>
            Take the k closest: the neighborhood <Tex>{String.raw`N_k(x)`}</Tex>.
          </li>
          <li>Classification: majority vote of their labels. Regression: average of their targets.</li>
        </ol>
        <Formula
          label="k-NN prediction"
          tex={String.raw`\hat y(x) = \arg\max_{c}\sum_{i \in N_k(x)} w_i\,\mathbf 1[y_i = c] \qquad\qquad \hat y_{\text{reg}}(x) = \frac{\sum_{i\in N_k(x)} w_i\, y_i}{\sum_{i\in N_k(x)} w_i}`}
          where={[
            [String.raw`N_k(x)`, "indices of the k training points closest to x"],
            [String.raw`w_i`, "vote weight: 1 (uniform) or 1/d(x, x_i) (distance-weighted)"],
            [String.raw`\mathbf 1[\cdot]`, "1 if the condition holds, else 0"],
          ]}
        >
          The fraction of neighbors in class c is also a crude probability estimate, which is what <code>predict_proba</code> returns.
        </Formula>
        <NeighborVote />
        <QuickCheck
          question="With k = 1, what is the accuracy of k-NN on its own training set (no duplicate points)?"
          options={["About 50%", "Whatever the test accuracy is", "100%", "It depends on the distance metric"]}
          answer={2}
          explanation={
            <>
              Every training point is its own nearest neighbor at distance 0, so it predicts its own label. Training accuracy of 1-NN is always 100%
              (barring identical points with different labels), which tells you nothing about generalization.
            </>
          }
        />
      </Section>

      <Section id="choosing-k" title="Choosing k: the bias–variance dial" eyebrow="Core">
        <p>
          k controls how local the model is. A small k listens to a handful of points, so the boundary bends around every noisy example: low bias,
          high variance. A large k averages over a big region, so the boundary is smooth but can&apos;t follow real curves: high bias, low variance.
          At the extreme k = n, every prediction is the overall majority class.
        </p>
        <KRegions />
        <p>
          Pick k with cross-validation, not training error (which always favors k = 1). Rules of thumb such as{" "}
          <Tex>{String.raw`k \approx \sqrt n`}</Tex> are only a starting point. For two classes use odd k so votes can&apos;t tie; with more classes,
          ties are broken by distance or by distance-weighted voting.
        </p>
        <CodeBlock
          title="Tune k inside a pipeline (scaling included)"
          code={`from sklearn.model_selection import GridSearchCV
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

pipe = make_pipeline(StandardScaler(), KNeighborsClassifier())
grid = {"kneighborsclassifier__n_neighbors": range(1, 52, 2),
        "kneighborsclassifier__weights": ["uniform", "distance"],
        "kneighborsclassifier__p": [1, 2]}          # Manhattan or Euclidean
search = GridSearchCV(pipe, grid, cv=5, scoring="accuracy").fit(X_train, y_train)
print(search.best_params_, search.best_score_)`}
          highlightLines={[6]}
        />
        <Callout kind="intuition">
          <p>
            Why does larger k reduce variance? The prediction is an average of k labels. Averaging k roughly independent noisy votes shrinks their
            variance roughly like 1/k, but the neighbors come from farther away, where the true class probability may differ: that drift is bias.
          </p>
        </Callout>
      </Section>

      <Section id="distance" title="Distance metrics and feature scaling" eyebrow="Core">
        <p>
          &quot;Nearest&quot; needs a definition of distance. The Minkowski family covers the usual choices:
        </p>
        <Formula
          label="Minkowski distance"
          tex={String.raw`d_p(x, z) = \Big(\sum_{j=1}^{d} |x_j - z_j|^p\Big)^{1/p}, \qquad p=1:\ \text{Manhattan},\quad p=2:\ \text{Euclidean},\quad p\to\infty:\ \max_j |x_j - z_j|`}
        >
          Every feature enters the sum on its own scale. A feature measured in dollars will swamp one measured in years, no matter which is more
          informative.
        </Formula>
        <ScalingEffect />
        <CompareTable
          head={["Metric", "Formula", "Use it for"]}
          rows={[
            ["Euclidean (L2)", "√Σ(xⱼ − zⱼ)²", "Dense continuous features on comparable scales (after standardizing)"],
            ["Manhattan (L1)", "Σ|xⱼ − zⱼ|", "Grid-like movement; a bit more robust to one large coordinate difference"],
            ["Cosine distance", "1 − x·z / (‖x‖‖z‖)", "Text (TF-IDF), embeddings: direction matters, length doesn't"],
            ["Hamming", "# positions that differ", "Binary or one-hot categorical features"],
            ["Mahalanobis", "√((x−z)ᵀ Σ⁻¹ (x−z))", "Correlated features: rescales by the covariance"],
          ]}
        />
        <Callout kind="pitfall">
          <p>
            Fit the scaler on the training data only and apply it to validation and test data (a <code>Pipeline</code> does this for you).
            Standardizing with statistics from the full dataset leaks information about the test set into training.
          </p>
        </Callout>
      </Section>

      <Section id="curse" title="The curse of dimensionality" eyebrow="Advanced">
        <p>
          k-NN relies on nearby points being similar. In high dimensions there are no nearby points. For n points spread uniformly in the unit cube{" "}
          <Tex>{String.raw`[0,1]^d`}</Tex>, the squared distance between two random points is a sum of d independent terms, each with mean 1/6. By
          the law of large numbers it concentrates around d/6:
        </p>
        <Formula
          label="Distance concentration"
          tex={String.raw`\mathbb E\,\|x - z\|^2 = \frac{d}{6}, \qquad \operatorname{sd}\big(\|x-z\|^2\big) = \sqrt{\tfrac{7d}{180}} \quad\Longrightarrow\quad \frac{\operatorname{sd}(\|x - z\|)}{\mathbb E\,\|x - z\|} \approx \frac{0.59}{\sqrt d} \to 0`}
        >
          Each coordinate contributes <Tex>{String.raw`(x_j - z_j)^2`}</Tex> with mean 1/6 and variance 7/180. The typical distance grows like{" "}
          <Tex>{String.raw`\sqrt{d/6}`}</Tex> while its spread stays roughly constant, so relative differences between &quot;near&quot; and
          &quot;far&quot; vanish.
        </Formula>
        <CurseOfDimensionality />
        <p>
          A second view: to capture a fraction r of uniformly spread data, a sub-cube needs edge length <Tex>{String.raw`r^{1/d}`}</Tex>. For r = 1%
          and d = 10 that is <Tex>{String.raw`0.01^{1/10} \approx 0.63`}</Tex>: the &quot;local&quot; neighborhood spans 63% of every feature&apos;s
          range.
        </p>
        <Callout kind="tip">
          <p>
            Real data is rarely uniform: it usually lives near a lower-dimensional manifold, which is why k-NN on good embeddings works well. The
            practical fixes are the same either way: drop irrelevant features, reduce dimension (PCA, autoencoders), or learn a metric/embedding where
            distance reflects similarity.
          </p>
        </Callout>
        <QuickCheck
          question="You add 200 pure-noise features to a 5-feature k-NN classifier. What happens?"
          options={["Nothing: k-NN ignores useless features", "Accuracy usually drops, because noise dominates the distances", "Accuracy rises: more features, more information", "Only training time changes"]}
          answer={1}
          explanation={
            <>
              k-NN weights every feature equally in the distance. 200 noise dimensions contribute far more to each distance than the 5 informative
              ones, so the &quot;nearest&quot; neighbors become nearly random. Unlike a linear model, k-NN can&apos;t learn to give a feature zero
              weight.
            </>
          }
        />
      </Section>

      <Section id="speed" title="Making it fast" eyebrow="In practice">
        <p>
          Training is O(1), but a brute-force query costs O(n·d): distances to every stored point. With millions of points and many queries,
          that&apos;s the bottleneck, and the reason for index structures:
        </p>
        <CompareTable
          head={["Method", "Query cost", "Notes"]}
          rows={[
            ["Brute force", "O(n·d)", "Exact, trivially parallel on GPUs; fine up to ~10⁵–10⁶ points"],
            ["KD-tree", "~O(log n) for low d", "Exact; splits on one coordinate at a time; degrades toward brute force beyond ~20 dimensions"],
            ["Ball tree", "~O(log n) for moderate d", "Exact; nested hyperspheres; works with any metric"],
            ["Approximate NN (HNSW, IVF, LSH)", "Sub-linear", "Trades a little recall for big speedups; FAISS, ScaNN, Annoy; standard for embedding search"],
          ]}
        />
        <SubHeading>k-NN for regression</SubHeading>
        <p>
          Replace the vote with an average of neighbors&apos; targets. The prediction is a step-like function that can&apos;t extrapolate beyond the
          range of the training targets, a common follow-up question.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Lazy, non-parametric", body: "Store the data; predict by a vote (or average) of the k nearest points. No training, slow prediction." },
            { title: "k is the dial", body: "Small k: jagged boundary, low bias, high variance. Large k: smooth, high bias. Choose by cross-validation." },
            { title: "Scale features", body: "Distances add raw units, so standardize (inside a pipeline) or the largest-scale feature wins." },
            { title: "Metric matters", body: "Euclidean for dense numeric, cosine for text/embeddings, Hamming for binary. Weight by 1/d to favor closer points." },
            { title: "Curse of dimensionality", body: "Distances concentrate as d grows: near ≈ far. Remove noise features or reduce dimension." },
            { title: "Speed", body: "Brute force O(nd) per query; KD/ball trees in low d; approximate NN (HNSW, FAISS) at scale." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How does k-NN work, and what does 'lazy learner' mean?",
            a: (
              <p>
                It stores the training set. At prediction time it finds the k training points closest to the query and returns the majority label
                (classification) or the mean target (regression). &quot;Lazy&quot; means all the work is deferred to prediction time: fitting is just
                memorizing, so training is instant but each prediction scans the data (or an index).
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why must you scale features before k-NN?",
            a: (
              <p>
                Distance sums differences across features in their own units. A feature with a large range (income in dollars) dominates one with a
                small range (age in years), even if the latter is the informative one. Standardizing (or min-max scaling) puts features on a common
                scale so each contributes comparably. Fit the scaler on training data only.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does the choice of k affect bias and variance? How would you choose it?",
            a: (
              <p>
                Small k gives a flexible, jagged boundary: low bias, high variance (1-NN has zero training error). Large k averages more points: smoother,
                lower variance but higher bias, and k = n predicts the majority class everywhere. Choose k by cross-validation over a range of odd values,
                looking at validation error rather than training error, possibly with distance weighting.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What's the time and memory complexity of k-NN, and how do you speed it up?",
            a: (
              <p>
                Memory O(n·d) for the stored data. Brute-force prediction O(n·d) per query plus O(n) selection of the k smallest (a heap gives O(n log
                k)). Speedups: KD-trees or ball trees for low to moderate dimension, approximate nearest neighbor indexes (HNSW graphs, IVF/product
                quantization in FAISS, LSH) for large-scale or high-dimensional embeddings, dimensionality reduction, and condensing the training set.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you handle categorical features in k-NN?",
            a: (
              <p>
                Euclidean distance on label-encoded categories invents a fake order (is &quot;blue&quot; between &quot;red&quot; and
                &quot;green&quot;?). Use one-hot encoding with Hamming or scaled Euclidean distance, or a mixed metric such as Gower distance, which
                handles numeric and categorical columns separately. Decide how much a category mismatch should weigh relative to numeric differences.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Explain the curse of dimensionality and why it hurts k-NN specifically.",
            a: (
              <p>
                In d dimensions the squared distance between random points is a sum of d terms, so it concentrates: its mean grows like d while its
                standard deviation grows like √d. The ratio of nearest to farthest distance tends to 1, so the nearest neighbor is barely nearer than
                anyone else. Also, a neighborhood that contains a fixed fraction r of the data needs edge <Tex>{String.raw`r^{1/d}`}</Tex>, almost the
                whole range. k-NN&apos;s core assumption (close points share labels) then has nothing to grab onto. Mitigate with feature selection,
                PCA, or learned embeddings where data lie on a low-dimensional manifold.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "As n → ∞, how good can 1-NN get?",
            a: (
              <p>
                Cover and Hart (1967) showed the asymptotic error of 1-NN is at most twice the Bayes error rate (more precisely, at most{" "}
                <Tex>{String.raw`R^*(2 - \tfrac{K}{K-1}R^*)`}</Tex> for K classes). If you also let k grow with n while k/n → 0, k-NN is universally
                consistent: its error converges to the Bayes rate. The catch is the rate of convergence, which gets exponentially worse with dimension.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
