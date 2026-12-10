import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DeterminantArea, GaussianElimination, InverseUndo, RankNullSpace } from "./widgets/determinant-inverse-rank";

export default function DeterminantInverseRank() {
  return (
    <>
      <Lead>
        <p>
          Determinant, inverse and rank are three answers to one question: <strong>does this matrix destroy information?</strong> They decide whether a
          linear system has a unique solution, whether <Tex>{String.raw`X^\top X`}</Tex> can be inverted in a regression, and what multicollinearity
          really is. You will see each one as a picture: an area that can shrink to zero, a transformation you can undo, and a plane that collapses onto a
          line.
        </p>
      </Lead>

      <Section id="determinant" title="The determinant measures area" eyebrow="Basics">
        <p>
          A 2×2 matrix sends the unit square to the parallelogram spanned by its columns. The determinant is the <strong>signed area</strong> of that
          parallelogram: the factor by which the matrix scales every area, negative when it also flips orientation (a mirror image).
        </p>
        <Formula
          label="2×2 determinant"
          tex={String.raw`\det\begin{bmatrix} a & b \\ c & d \end{bmatrix} = ad - bc`}
          where={[
            [String.raw`|\det A|`, "area scale factor (volume in 3-D)"],
            [String.raw`\operatorname{sign}(\det A)`, "+ keeps orientation, − mirrors it"],
          ]}
        >
          ad is the area of the rectangle you would get without the off-diagonal entries; bc is what the shear and rotation take back.
        </Formula>
        <DeterminantArea />
        <CompareTable
          head={["Property", "Why it's true geometrically"]}
          rows={[
            ["det(AB) = det(A) det(B)", "Doing B scales areas by det B, then A scales them by det A"],
            ["det(A⁻¹) = 1 / det(A)", "Undoing A must undo its area scaling"],
            ["det(kA) = kⁿ det(A) for n×n A", "Each of the n directions is stretched by k"],
            ["det(Aᵀ) = det(A)", "Rows and columns span parallelograms of the same volume"],
            ["Swapping two rows flips the sign", "Swapping two axes is a reflection"],
            ["Triangular: product of the diagonal", "Shears don't change area, so only the diagonal stretches count"],
            ["det(A) = product of eigenvalues", "Each eigen-direction is stretched by its eigenvalue"],
          ]}
        />
        <QuickCheck
          question="A is a 3×3 matrix with det(A) = 2. What is det(2A)?"
          options={["4", "8", "16", "2"]}
          answer={2}
          explanation={
            <>
              Multiplying the matrix by 2 stretches all three directions by 2, so volumes grow by <Tex>{String.raw`2^3 = 8`}</Tex>:{" "}
              <Tex>{String.raw`\det(2A) = 2^3 \det A = 16`}</Tex>. Answering 4 (just doubling the determinant) is the common slip.
            </>
          }
        />
      </Section>

      <Section id="inverse" title="The inverse undoes the transformation" eyebrow="Core">
        <p>
          <Tex>{String.raw`A^{-1}`}</Tex> is the matrix with <Tex>{String.raw`A^{-1}A = AA^{-1} = I`}</Tex>: apply A, then A⁻¹, and every point is back
          where it started. For 2×2 matrices there is a formula worth memorizing:
        </p>
        <Formula
          label="2×2 inverse"
          tex={String.raw`\begin{bmatrix} a & b \\ c & d \end{bmatrix}^{-1} = \frac{1}{ad - bc}\begin{bmatrix} d & -b \\ -c & a \end{bmatrix}`}
        >
          Swap the diagonal, negate the off-diagonal, divide by the determinant. The division is the whole story: it only works when det ≠ 0.
        </Formula>
        <InverseUndo />
        <p>All of the following say the same thing about a square n×n matrix A. If one is true, all are:</p>
        <StepsList
          items={[
            { title: "A is invertible", body: "There is a matrix A⁻¹ that undoes it." },
            { title: "det A ≠ 0", body: "No dimension is collapsed: n-dimensional volume survives." },
            { title: "The columns are linearly independent", body: "Equivalently they span ℝⁿ: rank A = n." },
            { title: "The null space is {0}", body: "Ax = 0 only for x = 0. No direction is crushed." },
            { title: "Ax = b has exactly one solution for every b", body: "Namely x = A⁻¹b." },
            { title: "0 is not an eigenvalue", body: "Because det A is the product of the eigenvalues." },
          ]}
        />
        <Callout kind="pitfall" title="Nearly singular is the real danger">
          <p>
            A matrix with det = 10⁻¹² is invertible on paper, but its inverse has enormous entries, and tiny changes in b swing the solution wildly. This
            happens in regression when two features are almost copies of each other: <Tex>{String.raw`X^\top X`}</Tex> is nearly singular and the
            coefficients explode. Measure it with the condition number (ratio of largest to smallest singular value), not with the determinant, and fix
            it with ridge regularization: <Tex>{String.raw`X^\top X + \lambda I`}</Tex> has every eigenvalue at least λ, so it is always invertible.
          </p>
        </Callout>
      </Section>

      <Section id="rank" title="Rank, column space and null space" eyebrow="Core">
        <p>
          The <strong>column space</strong> of A is the set of all outputs <Tex>{String.raw`A\mathbf x`}</Tex>, the span of the columns. Its dimension is
          the <strong>rank</strong>: how many genuinely different directions the matrix can produce. The <strong>null space</strong> is the set of inputs
          sent to zero, <Tex>{String.raw`\{\mathbf x : A\mathbf x = \mathbf 0\}`}</Tex>. Every dimension the matrix fails to reach on the output side
          shows up as a null-space dimension on the input side:
        </p>
        <Formula
          label="Rank–nullity theorem"
          tex={String.raw`\operatorname{rank}(A) + \dim\operatorname{null}(A) = n \quad\text{for } A \in \mathbb R^{m\times n}`}
        >
          Also: row rank = column rank, so <Tex>{String.raw`\operatorname{rank}(A) \le \min(m, n)`}</Tex>. A 1000×3 data matrix has rank at most 3,
          however many rows it has.
        </Formula>
        <RankNullSpace />
        <QuickCheck
          question="A regression design matrix X (1,000 rows) has columns: intercept, height_cm, height_in, weight. What goes wrong?"
          options={[
            "Nothing: 1,000 rows is plenty of data",
            "rank(X) = 3, not 4, so XᵀX is singular and the coefficients are not unique",
            "The intercept column must be removed for X to be full rank",
            "rank(X) = 1000, so the model overfits",
          ]}
          answer={1}
          explanation={
            <>
              height_in = height_cm / 2.54 exactly, so one column is a multiple of another and the rank drops to 3. The null space contains the direction
              (0, 1, −2.54, 0): you can add any multiple of it to the coefficients without changing a single prediction. Drop one column, or regularize.
            </>
          }
        />
      </Section>

      <Section id="elimination" title="Solving Ax = b by elimination" eyebrow="Advanced">
        <p>
          How do computers actually find x? Gaussian elimination: combine equations to knock out unknowns until the system is triangular, then
          back-substitute. Each row operation is itself multiplication by a simple invertible matrix, which is why the solutions never change.
        </p>
        <GaussianElimination />
        <p>
          The forward pass costs about <Tex>{String.raw`\tfrac{2}{3}n^3`}</Tex> floating-point operations, and it is really computing an LU
          factorization <Tex>{String.raw`A = LU`}</Tex> (with a permutation for row swaps). Once you have L and U, each new right-hand side costs only{" "}
          <Tex>{String.raw`O(n^2)`}</Tex>. Real solvers also use <strong>partial pivoting</strong>: at each step they swap in the row with the largest
          pivot candidate, because dividing by a tiny pivot amplifies rounding error.
        </p>
        <CodeBlock
          title="Solve, don't invert"
          code={`import numpy as np

A = np.array([[2., 1., -1.], [-3., -1., 2.], [-2., 1., 2.]])
b = np.array([8., -11., -3.])

x = np.linalg.solve(A, b)        # LU with partial pivoting -> [ 2.  3. -1.]
x_bad = np.linalg.inv(A) @ b     # same answer here, but slower and less accurate

np.linalg.det(A)                 # -1.0 (up to rounding)
np.linalg.matrix_rank(A)         # 3: counts singular values above a tolerance
np.linalg.cond(A)                # condition number: how much errors get amplified

import scipy.linalg as sla
lu, piv = sla.lu_factor(A)       # factor once ...
sla.lu_solve((lu, piv), b)       # ... then solve for many b cheaply`}
          highlightLines={[6]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Determinant", body: "Signed area/volume scale factor. 2×2: ad − bc. Negative = mirrored, zero = collapsed." },
            { title: "Products", body: "det(AB) = det A · det B, det(kA) = kⁿ det A, det(A⁻¹) = 1/det A." },
            { title: "Inverse", body: "Exists iff det ≠ 0. 2×2: swap diagonal, negate off-diagonal, divide by det. (AB)⁻¹ = B⁻¹A⁻¹." },
            { title: "Rank", body: "Dimension of the column space = number of independent columns = number of pivots." },
            { title: "Rank–nullity", body: "rank + nullity = number of columns. Lost output dimensions = crushed input directions." },
            { title: "In practice", body: "Solve with LU (np.linalg.solve), not inv. Judge near-singularity by condition number, fix with ridge." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does it mean when a matrix has determinant 0?",
            a: (
              <p>
                Geometrically it squashes space into a lower dimension: the unit square (cube) maps to something with zero area (volume). Algebraically the
                columns are linearly dependent, the rank is less than n, there is a nonzero x with Ax = 0, 0 is an eigenvalue, and the matrix has no
                inverse. Ax = b then has either no solution or infinitely many.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Invert the matrix [[4, 7], [2, 6]].",
            a: (
              <p>
                det = 4·6 − 7·2 = 10. Swap the diagonal, negate the off-diagonal, divide by 10:{" "}
                <Tex>{String.raw`\frac{1}{10}\begin{bmatrix} 6 & -7 \\ -2 & 4\end{bmatrix} = \begin{bmatrix} 0.6 & -0.7 \\ -0.2 & 0.4\end{bmatrix}`}</Tex>.
                Check one entry of the product: 4·0.6 + 7·(−0.2) = 2.4 − 1.4 = 1.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why shouldn't you compute A⁻¹ to solve Ax = b?",
            a: (
              <p>
                Forming the inverse costs roughly three times the work of an LU factorization and is less accurate, because you do extra arithmetic and then
                a matrix-vector product that can amplify rounding error. <code>np.linalg.solve</code> factors A = PLU and does two triangular solves. For
                non-square or rank-deficient problems use <code>lstsq</code> (QR/SVD). You almost never need the explicit inverse; even
                &quot;A⁻¹B&quot; should be a solve with many right-hand sides.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When is XᵀX not invertible in linear regression, and what do you do about it?",
            a: (
              <p>
                When the columns of X are linearly dependent: perfectly collinear features (height in cm and in inches), the dummy-variable trap (one-hot
                encoding every category plus an intercept), or more features than samples (p &gt; n, so rank ≤ n &lt; p). The coefficients are then not
                unique. Fixes: drop redundant columns, use k − 1 dummies, use the pseudo-inverse (minimum-norm solution), or add ridge regularization:{" "}
                <Tex>{String.raw`X^\top X + \lambda I`}</Tex> is positive definite for any λ &gt; 0.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is the rank of a matrix, and how would you compute it numerically?",
            a: (
              <p>
                The number of linearly independent columns (equal to the number of independent rows), i.e. the dimension of the column space. By hand:
                count the pivots after elimination. Numerically, floating-point noise makes exact zeros rare, so compute the SVD and count singular values
                above a tolerance like <Tex>{String.raw`\sigma_{\max}\cdot\max(m,n)\cdot\varepsilon_{\text{machine}}`}</Tex>; that is what{" "}
                <code>np.linalg.matrix_rank</code> does.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A is 3×5. What can you say about the solutions of Ax = 0 and of Ax = b?",
            a: (
              <p>
                rank(A) ≤ 3, so by rank–nullity the null space has dimension at least 5 − 3 = 2: Ax = 0 has infinitely many solutions (a plane of them, at
                least). For Ax = b: if b is in the column space there are infinitely many solutions (one particular solution plus the whole null space);
                otherwise none. It can never have exactly one. A wide matrix is like a model with more parameters than equations.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A matrix has a tiny determinant. Is it close to singular?",
            a: (
              <p>
                Not necessarily. The determinant depends on scale: <Tex>{String.raw`0.1 I_{10}`}</Tex> has det = 10⁻¹⁰ yet it is perfectly conditioned
                (just a uniform shrink), while <Tex>{String.raw`\begin{bmatrix} 1 & 1 \\ 1 & 1+10^{-10}\end{bmatrix}`}</Tex> also has det 10⁻¹⁰ and is
                nearly singular. Closeness to singularity is measured by the condition number <Tex>{String.raw`\kappa = \sigma_{\max}/\sigma_{\min}`}</Tex>,
                or by <Tex>{String.raw`\sigma_{\min}`}</Tex> relative to <Tex>{String.raw`\|A\|`}</Tex>: the distance to the nearest singular matrix.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
