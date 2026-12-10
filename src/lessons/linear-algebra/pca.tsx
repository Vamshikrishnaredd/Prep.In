import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BestDirectionGame, CovarianceEllipse, ScreePlot, StandardizeHijack } from "./widgets/pca";

export default function Lesson() {
  return (
    <>
      <Lead>
        PCA answers one question: if you must describe a cloud of points with fewer numbers, which directions should you keep? It keeps the ones along which
        the data varies most. The math that finds them is the eigendecomposition of the covariance matrix, which is the same thing as the SVD of the centered data.
      </Lead>

      <Section id="idea" title="The idea: keep the directions with the most spread" eyebrow="Basics">
        <p>
          Imagine a 2D cloud that is long and thin and tilted. Squash it onto a line and you lose one coordinate. Which line loses the least? Two equivalent
          answers: the line where the projected points are <strong>most spread out</strong> (maximum variance), or the line where the points are{" "}
          <strong>closest to their projections</strong> (minimum squared reconstruction error). Pythagoras ties them together: for each centered point,{" "}
          <Tex>{String.raw`\|x\|^2 = (u^\top x)^2 + \text{error}^2`}</Tex>, and <Tex>{String.raw`\|x\|^2`}</Tex> does not depend on your line. Variance up means error down.
        </p>
        <BestDirectionGame />
        <Callout kind="intuition" title="Why the two goals agree">
          Total variance is fixed. Every unit of variance your line fails to capture is a unit of squared error. So &quot;maximize variance&quot; and &quot;minimize
          reconstruction error&quot; are one optimization seen from two sides.
        </Callout>
        <QuickCheck
          question="You rotate the line and the projected variance rises from 2.1 to 3.4. The total variance of the data is 4.0. What happens to the mean squared perpendicular error?"
          options={["It rises to 3.4", "It falls from 1.9 to 0.6", "It stays at 1.9", "It falls from 2.1 to 0.6"]}
          answer={1}
          explanation="Projected variance plus error always equals the total variance (the trace of the covariance). So error goes from 4.0 - 2.1 = 1.9 to 4.0 - 3.4 = 0.6."
        />
      </Section>

      <Section id="math" title="From covariance to eigenvectors" eyebrow="Core">
        <p>
          First <strong>center</strong> each feature (subtract its mean) so that the origin sits in the middle of the cloud. Stack the centered samples as rows of{" "}
          <Tex>{String.raw`X \in \mathbb{R}^{n\times d}`}</Tex>. The sample covariance is
        </p>
        <Formula tex={String.raw`\Sigma = \frac{1}{n-1}X^\top X`} label="Covariance of centered data" />
        <p>
          The variance of the data projected on a unit vector <Tex>u</Tex> is <Tex>{String.raw`u^\top \Sigma\, u`}</Tex>. PCA maximizes this subject to{" "}
          <Tex>{String.raw`\|u\|=1`}</Tex>. Because <Tex>{String.raw`\Sigma`}</Tex> is symmetric, the answer is its top eigenvector, and the maximum value is its top eigenvalue:
        </p>
        <Formula
          tex={String.raw`\max_{\|u\|=1} u^\top \Sigma\, u = \lambda_1, \qquad \Sigma = V\Lambda V^\top`}
          where={[
            [String.raw`v_k`, "k-th principal axis (unit eigenvector, orthogonal to the rest)"],
            [String.raw`\lambda_k`, "variance of the data along v_k"],
          ]}
        />
        <p>
          The second component maximizes variance among directions orthogonal to the first, and so on. The ellipse below is the covariance made visible: its axes are
          the eigenvectors and their lengths are <Tex>{String.raw`\sqrt{\lambda_k}`}</Tex>.
        </p>
        <CovarianceEllipse />
        <Callout kind="note">
          Stretch the second slider until it passes the first and the labels swap: PC1 is whichever axis has the larger eigenvalue, not the one called
          &quot;x&quot;. Notice also that the trace never changes under rotation: <Tex>{String.raw`\lambda_1+\lambda_2 = \Sigma_{11}+\Sigma_{22}`}</Tex>.
        </Callout>
      </Section>

      <Section id="svd" title="Eigendecomposition vs SVD of the data" eyebrow="Core">
        <p>
          Real libraries do not form <Tex>{String.raw`X^\top X`}</Tex>. They take the SVD of the centered data directly, because squaring the matrix squares its
          condition number and throws away precision.
        </p>
        <Formula
          tex={String.raw`X = U S V^\top \;\Rightarrow\; \Sigma = \frac{V S^\top S V^\top}{n-1} \;\Rightarrow\; \lambda_k = \frac{s_k^2}{n-1}`}
          where={[
            [String.raw`V`, "right singular vectors = principal axes (columns)"],
            [String.raw`s_k`, "singular values of the centered data"],
            [String.raw`XV = US`, "the scores: coordinates of each sample on the new axes"],
          ]}
        />
        <CompareTable
          head={["", "Eigen of covariance", "SVD of centered X"]}
          rows={[
            ["Input", "d x d matrix Σ", "n x d matrix X"],
            ["Gives you", "axes V and variances λ", "axes V and s, with λ = s²/(n−1)"],
            ["Numerics", "Squares the condition number", "Better behaved; what sklearn uses"],
            ["Best when", "d is small, Σ is already available", "Default choice; also n < d"],
          ]}
        />
        <Callout kind="pitfall" title="Forgetting to center">
          If you skip centering, the first singular vector mostly points at the data mean, not at the direction of greatest spread. Always subtract the column
          means first (sklearn does it for you).
        </Callout>
      </Section>

      <Section id="choosing-k" title="Explained variance and choosing k" eyebrow="Practice">
        <p>
          The share of variance carried by component <Tex>k</Tex> is the explained variance ratio, and keeping the top <Tex>k</Tex> components retains the
          cumulative sum. The leftover is exactly the mean squared reconstruction error.
        </p>
        <Formula
          tex={String.raw`\text{EVR}_k = \frac{\lambda_k}{\sum_{j=1}^{d}\lambda_j}, \qquad \text{kept}(k)=\sum_{j\le k}\text{EVR}_j, \qquad \text{MSE}_k=\sum_{j>k}\lambda_j`}
        />
        <ScreePlot />
        <StepsList
          items={[
            { title: "Plot the scree curve", body: "Look for the elbow where eigenvalues stop dropping steeply and flatten into noise." },
            { title: "Or set a variance budget", body: "Keep the smallest k whose cumulative ratio passes 90 to 95 percent." },
            { title: "Or let the downstream task decide", body: "Cross-validate the model that consumes the components; k is just another hyperparameter." },
          ]}
        />
        <QuickCheck
          question="A dataset has eigenvalues 5, 3, 1, 1 (total 10). What is the cumulative explained variance for k = 2?"
          options={["50%", "60%", "80%", "90%"]}
          answer={2}
          explanation="(5 + 3) / 10 = 0.8. The discarded eigenvalues 1 + 1 = 2 are the mean squared reconstruction error."
        />
      </Section>

      <Section id="limits" title="Scaling, and what PCA cannot do" eyebrow="Advanced">
        <p>
          PCA maximizes raw variance, and variance depends on units. A feature measured in dollars has a variance millions of times that of a feature measured in
          years, so it grabs PC1 whether or not it carries any structure. Try both modes:
        </p>
        <StandardizeHijack />
        <p>
          Standardizing to z-scores makes the covariance matrix a correlation matrix. Do it whenever features have different units or wildly different scales; skip
          it only when all features share a unit and the scale itself is meaningful (pixels, for example).
        </p>
        <Callout kind="pitfall" title="Three limits to say out loud in an interview">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Linear only.</strong> A spiral or a ring has no good linear summary; use kernel PCA, t-SNE, UMAP or an autoencoder.
            </li>
            <li>
              <strong>Variance is not importance.</strong> A low-variance direction can be exactly the one that separates your classes. PCA is unsupervised and never
              looks at the label.
            </li>
            <li>
              <strong>Components are hard to name.</strong> Each is a signed mix of all features, and the sign of a component is arbitrary (v and −v are both valid).
            </li>
          </ul>
        </Callout>
        <CodeBlock
          lang="python"
          title="PCA by hand and with scikit-learn"
          code={`import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

X = np.random.default_rng(0).normal(size=(200, 8)) @ np.random.default_rng(1).normal(size=(8, 8))

# --- by hand: center, SVD, read off axes and variances ---
Xc = X - X.mean(axis=0)
U, s, Vt = np.linalg.svd(Xc, full_matrices=False)
eigvals = s**2 / (len(X) - 1)          # lambda_k = s_k^2 / (n - 1)
evr = eigvals / eigvals.sum()
scores = Xc @ Vt[:2].T                 # same as U[:, :2] * s[:2]

# --- scikit-learn: standardize first when units differ ---
Z = StandardScaler().fit_transform(X)
pca = PCA(n_components=0.95)           # keep enough PCs for 95% of the variance
Z2 = pca.fit_transform(Z)
print(pca.n_components_, pca.explained_variance_ratio_.cumsum())
X_back = pca.inverse_transform(Z2)     # reconstruction in standardized space`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Center first", body: "Subtract column means. Standardize too if features have different units or scales." },
            { title: "Max variance = min error", body: "Projected variance plus squared reconstruction error equals total variance, so the two goals pick the same line." },
            { title: "Axes = eigenvectors of Σ", body: "Σ = XᵀX/(n−1). Eigenvalue λₖ is the variance along axis vₖ, and the trace equals Σλ." },
            { title: "SVD route", body: "X = USVᵀ gives axes V, variances s²/(n−1) and scores XV = US. This is what libraries run." },
            { title: "Choose k", body: "Scree elbow, a 90 to 95 percent cumulative budget, or cross-validation on the downstream task. Linear and unsupervised: variance is not importance." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does PCA do, in one or two sentences?",
            a: "It finds orthogonal directions (principal components) ordered by how much of the data's variance they capture, so you can project onto the top few and keep most of the information in fewer dimensions.",
          },
          {
            level: "Easy",
            q: "Why do you center the data before PCA?",
            a: "Components describe spread around the mean. Without centering, the first axis is dragged toward the mean vector and the covariance formula XᵀX/(n−1) is no longer the covariance.",
          },
          {
            level: "Medium",
            q: "Why is the first principal component the top eigenvector of the covariance matrix?",
            a: "The variance along a unit vector u is uᵀΣu. Maximizing it under ‖u‖=1 with a Lagrange multiplier gives Σu = λu, and the value at the optimum is λ, so the maximizer is the eigenvector with the largest eigenvalue. Σ is symmetric, so eigenvectors are orthogonal and later components follow in the same way.",
          },
          {
            level: "Medium",
            q: "How are the SVD of the data matrix and the eigendecomposition of the covariance related?",
            a: "If centered X = USVᵀ then XᵀX = V S² Vᵀ. So the right singular vectors are the covariance eigenvectors and λₖ = sₖ²/(n−1). The SVD route avoids forming XᵀX, which squares the condition number, and it works when n < d.",
          },
          {
            level: "Medium",
            q: "When should you standardize before PCA, and what happens if you do not?",
            a: "Standardize when features have different units or scales. Otherwise the feature with the largest variance dominates PC1 purely because of its units (income in dollars beats age in years). The result is then a statement about units, not structure.",
          },
          {
            level: "Hard",
            q: "A colleague says the top components are the most important features for predicting the label. What is wrong with that?",
            a: "PCA is unsupervised: it ranks directions by variance, never by relevance to y. A low-variance direction can be the only one that separates classes, and dropping it can destroy a classifier. Also components are linear mixes of all features, so they do not rank original features. If prediction matters, use supervised reduction (LDA, PLS) or treat k as a hyperparameter and cross-validate.",
          },
        ]}
      />
    </>
  );
}
