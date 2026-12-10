import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CharPolyLab, EigenHunt, EigenSweep, PowerIteration } from "./widgets/eigenvalues-eigenvectors";

export default function EigenvaluesEigenvectors() {
  return (
    <>
      <Lead>
        <p>
          Most vectors get knocked off their line when a matrix acts on them. A few special directions don&apos;t: the matrix only stretches, shrinks or
          flips them. Those <strong>eigenvectors</strong> and their stretch factors, the <strong>eigenvalues</strong>, are behind PCA, PageRank, Markov
          chains, spectral clustering, exploding gradients and the maximum safe learning rate. Interviewers expect you to compute them for a 2×2 and to
          explain what they mean.
        </p>
      </Lead>

      <Section id="definition" title="Directions that only stretch" eyebrow="Basics">
        <Formula
          label="Eigenvector and eigenvalue"
          tex={String.raw`A\mathbf v = \lambda\mathbf v, \qquad \mathbf v \neq \mathbf 0`}
          where={[
            [String.raw`\mathbf v`, "eigenvector: a direction A keeps on its own line"],
            [String.raw`\lambda`, "eigenvalue: the stretch factor (negative = flipped)"],
          ]}
        >
          Any nonzero multiple of an eigenvector is also an eigenvector, so think of eigen-<em>directions</em> (lines through the origin), not single
          arrows.
        </Formula>
        <EigenHunt />
        <Callout kind="intuition">
          <p>
            Eigenvectors are the natural axes of a transformation. Along them the matrix is as simple as possible: plain multiplication by a number. If you
            can find enough of them to form a basis, the whole matrix becomes “stretch by λ₁ along v₁, by λ₂ along v₂”.
          </p>
        </Callout>
      </Section>

      <Section id="finding" title="Finding them: the characteristic polynomial" eyebrow="Core">
        <p>
          Rewrite <Tex>{String.raw`A\mathbf v = \lambda\mathbf v`}</Tex> as <Tex>{String.raw`(A - \lambda I)\mathbf v = \mathbf 0`}</Tex>. A nonzero v can
          only be crushed to zero if <Tex>{String.raw`A - \lambda I`}</Tex> is singular, so its determinant must vanish:
        </p>
        <Formula
          label="Characteristic equation (2×2)"
          tex={String.raw`\det(A-\lambda I) = \lambda^2 - (\operatorname{tr}A)\,\lambda + \det A = 0, \qquad \lambda_1 + \lambda_2 = \operatorname{tr}A,\quad \lambda_1\lambda_2 = \det A`}
        >
          Solve for λ, then for each λ find the null space of <Tex>{String.raw`A - \lambda I`}</Tex>. The trace and determinant identities hold for n×n
          matrices too (sum and product of all n eigenvalues) and make great sanity checks.
        </Formula>
        <Callout kind="example">
          <p>
            <Tex>{String.raw`A = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}`}</Tex>: trace 4, determinant 3, so{" "}
            <Tex>{String.raw`\lambda^2 - 4\lambda + 3 = (\lambda - 3)(\lambda - 1)`}</Tex>. For λ = 3,{" "}
            <Tex>{String.raw`A - 3I = \begin{bmatrix} -1 & 1 \\ 1 & -1\end{bmatrix}`}</Tex> kills v = (1, 1). For λ = 1,{" "}
            <Tex>{String.raw`A - I = \begin{bmatrix} 1 & 1 \\ 1 & 1\end{bmatrix}`}</Tex> kills v = (1, −1). The two directions are perpendicular, which is
            no accident: A is symmetric.
          </p>
        </Callout>
        <CharPolyLab />
        <QuickCheck
          question={
            <>
              What are the eigenvalues of <Tex>{String.raw`\begin{bmatrix} 4 & 1 \\ 2 & 3 \end{bmatrix}`}</Tex>?
            </>
          }
          options={["4 and 3 (the diagonal)", "5 and 2", "7 and 10", "6 and 1"]}
          answer={1}
          explanation={
            <>
              Trace 7, determinant 4·3 − 1·2 = 10, so <Tex>{String.raw`\lambda^2 - 7\lambda + 10 = (\lambda-5)(\lambda-2)`}</Tex>. The diagonal entries
              are the eigenvalues only for triangular (or diagonal) matrices. Check: 5 + 2 = 7 and 5 · 2 = 10.
            </>
          }
        />
      </Section>

      <Section id="sweep" title="Every direction at once, and when there are none" eyebrow="Core">
        <p>
          A 2×2 matrix can have two eigen-directions, one (a defective matrix like a shear), every direction (a multiple of I), or none at all. The last
          case happens when the characteristic polynomial has no real roots: then the eigenvalues are a complex-conjugate pair{" "}
          <Tex>{String.raw`a \pm bi`}</Tex>, and the matrix behaves like a rotation combined with a scaling. Sweep a vector all the way round to see all
          cases in one plot:
        </p>
        <EigenSweep />
      </Section>

      <Section id="diagonalization" title="Diagonalization: a matrix in its own coordinates" eyebrow="Advanced">
        <p>
          With n independent eigenvectors as the columns of V and the eigenvalues on the diagonal of Λ, the n equations{" "}
          <Tex>{String.raw`A\mathbf v_i = \lambda_i \mathbf v_i`}</Tex> stack into one:
        </p>
        <Formula
          label="Eigendecomposition"
          tex={String.raw`A = V\Lambda V^{-1}, \qquad A^k = V\Lambda^k V^{-1}`}
        >
          Read right to left: switch to eigen-coordinates (<Tex>{String.raw`V^{-1}`}</Tex>), stretch each axis (Λ), switch back (V). Powers become trivial
          because only Λ gets raised to the k: components along eigenvectors with <Tex>{String.raw`|\lambda| > 1`}</Tex> blow up, those with{" "}
          <Tex>{String.raw`|\lambda| < 1`}</Tex> die out.
        </Formula>
        <SubHeading>Symmetric matrices are the best case</SubHeading>
        <p>
          If <Tex>{String.raw`A = A^\top`}</Tex>, the <strong>spectral theorem</strong> guarantees real eigenvalues and an orthonormal set of eigenvectors,
          so <Tex>{String.raw`A = Q\Lambda Q^\top`}</Tex> with Q orthogonal (no inverse to compute). Covariance matrices, Hessians, kernel matrices and graph
          Laplacians are all symmetric, which is why eigen-decomposition is so reliable in ML. You saw it in the lab above: with “symmetric” on, the angle
          between the eigenvectors is locked at 90°.
        </p>
        <QuickCheck
          question="A has eigenvalues 2 and 0.5 with eigenvectors v₁ and v₂. For a typical starting vector x, what does Aᵏx look like for large k?"
          options={[
            "It shrinks to zero, because 2 × 0.5 = 1",
            "It lines up with v₁ and its length grows like 2ᵏ",
            "It lines up with v₂",
            "It rotates forever",
          ]}
          answer={1}
          explanation={
            <>
              Write <Tex>{String.raw`\mathbf x = c_1\mathbf v_1 + c_2\mathbf v_2`}</Tex>. Then <Tex>{String.raw`A^k\mathbf x = 2^k c_1\mathbf v_1 + 0.5^k c_2\mathbf v_2`}</Tex>:
              the first term grows, the second vanishes. (Only if c₁ = 0 exactly does the v₂ part survive.) That is the whole idea of power iteration.
            </>
          }
        />
      </Section>

      <Section id="power-iteration" title="Power iteration and PageRank" eyebrow="In practice">
        <p>
          The quiz answer is an algorithm. Multiply by A and renormalize, over and over: the dominant eigenvector takes over, and the error shrinks by a
          factor <Tex>{String.raw`|\lambda_2/\lambda_1|`}</Tex> per step. It needs only matrix-vector products, so it scales to matrices with billions of
          rows. PageRank is exactly this: the ranking is the eigenvector with eigenvalue 1 of the (damped) link matrix, and the damping factor 0.85
          guarantees <Tex>{String.raw`|\lambda_2| \le 0.85`}</Tex>, so the iteration converges quickly.
        </p>
        <PowerIteration />
        <CompareTable
          head={["Where", "Which eigenvectors", "What they mean"]}
          rows={[
            ["PCA", "Top eigenvectors of the covariance matrix", "Directions of maximum variance; eigenvalue = variance along it"],
            ["PageRank / Markov chains", "Eigenvector with λ = 1 of the transition matrix", "Stationary distribution (long-run share of time)"],
            ["Spectral clustering", "Smallest eigenvectors of the graph Laplacian", "Smooth labelings that cut few edges; #zero eigenvalues = #components"],
            ["Optimization", "Eigenvalues of the Hessian", "Curvature: all > 0 means a minimum; λmax/λmin is the conditioning; GD needs η < 2/λmax"],
            ["RNNs / dynamics", "Eigenvalues of the recurrent matrix", "|λ| > 1 explodes, |λ| < 1 vanishes over time steps"],
          ]}
        />
        <CodeBlock
          title="Eigen-decomposition in NumPy"
          code={`import numpy as np

A = np.array([[2., 1.], [1., 2.]])
vals, vecs = np.linalg.eigh(A)     # symmetric: real, ascending, orthonormal columns
# vals = [1., 3.]; vecs[:, 1] ~ [0.707, 0.707]

B = np.array([[0., -1.], [1., 0.]])
np.linalg.eig(B)[0]                # general: may be complex -> [0.+1.j, 0.-1.j]

def power_iteration(A, iters=100):
    x = np.random.randn(A.shape[0])
    for _ in range(iters):
        x = A @ x
        x /= np.linalg.norm(x)
    return x @ A @ x, x            # Rayleigh quotient estimates lambda_1`}
          highlightLines={[4]}
        />
        <Callout kind="tip">
          <p>
            Use <code>eigh</code> for symmetric matrices: it is faster, returns real eigenvalues in ascending order and orthonormal eigenvectors. Plain{" "}
            <code>eig</code> on a symmetric matrix can return tiny imaginary parts from rounding and unordered values.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Definition", body: "Av = λv, v ≠ 0: directions A only stretches (λ < 0 flips). Eigenvectors come as whole lines." },
            { title: "Computing (2×2)", body: "λ² − (tr A)λ + det A = 0, then null space of A − λI. Sum of λ = trace, product = det." },
            { title: "Special cases", body: "Triangular: diagonal entries. Rotation: complex pair. Shear: one direction only (defective)." },
            { title: "Diagonalization", body: "A = VΛV⁻¹ and Aᵏ = VΛᵏV⁻¹. Long-run behavior is ruled by the largest |λ|." },
            { title: "Symmetric matrices", body: "Real eigenvalues, orthogonal eigenvectors: A = QΛQᵀ. Covariance, Hessians, Laplacians." },
            { title: "Power iteration", body: "x ← Ax/‖Ax‖ converges to v₁ at rate |λ₂/λ₁|. PageRank is this on the web graph." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is an eigenvector, intuitively?",
            a: (
              <p>
                A nonzero vector whose direction a matrix doesn&apos;t change: <Tex>{String.raw`A\mathbf v = \lambda\mathbf v`}</Tex>. The matrix just scales
                it by λ (and flips it if λ &lt; 0). Eigenvectors are the axes along which a transformation acts like plain multiplication; for a covariance
                matrix they are the principal directions of the data.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What are the eigenvalues of a triangular matrix? And how do trace and determinant relate to eigenvalues?",
            a: (
              <p>
                For triangular (including diagonal) matrices the eigenvalues are the diagonal entries, because{" "}
                <Tex>{String.raw`\det(A-\lambda I)`}</Tex> is the product of <Tex>{String.raw`(a_{ii}-\lambda)`}</Tex>. In general the trace equals the sum
                of the eigenvalues and the determinant equals their product (counting multiplicity, including complex ones). So a zero eigenvalue ⇔ det = 0
                ⇔ singular.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why do symmetric matrices have real eigenvalues and orthogonal eigenvectors? Why does PCA care?",
            a: (
              <p>
                Orthogonality: if <Tex>{String.raw`A\mathbf v = \lambda\mathbf v`}</Tex> and <Tex>{String.raw`A\mathbf w = \mu\mathbf w`}</Tex> with λ ≠ μ,
                then <Tex>{String.raw`\lambda\,\mathbf v^\top\mathbf w = (A\mathbf v)^\top\mathbf w = \mathbf v^\top A\mathbf w = \mu\,\mathbf v^\top\mathbf w`}</Tex>,
                so <Tex>{String.raw`\mathbf v^\top\mathbf w = 0`}</Tex>. Realness: for a complex eigenvector,{" "}
                <Tex>{String.raw`\lambda\|\mathbf v\|^2 = \bar{\mathbf v}^\top A\mathbf v`}</Tex>, which equals its own conjugate when A is real symmetric.
                PCA diagonalizes the symmetric covariance matrix, so the principal components are guaranteed to be real, uncorrelated, orthogonal directions
                with real (in fact non-negative) variances.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A real 2×2 matrix has complex eigenvalues. What does it do geometrically?",
            a: (
              <p>
                No real direction stays on its own line, so it has a rotational component. With eigenvalues <Tex>{String.raw`a \pm bi`}</Tex>, in a suitable
                basis it is a rotation by <Tex>{String.raw`\arg(a+bi)`}</Tex> times a scaling by <Tex>{String.raw`\sqrt{a^2+b^2} = \sqrt{\det A}`}</Tex>. In a
                dynamical system <Tex>{String.raw`\mathbf x_{t+1} = A\mathbf x_t`}</Tex> that produces spirals: inward if the modulus is below 1, outward if
                above.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is every square matrix diagonalizable?",
            a: (
              <p>
                No. A needs n linearly independent eigenvectors. The shear <Tex>{String.raw`\begin{bmatrix}1&1\\0&1\end{bmatrix}`}</Tex> has eigenvalue 1
                twice but only one eigen-direction, so it is defective (it has a Jordan form instead). Distinct eigenvalues guarantee diagonalizability, and
                real symmetric matrices are always orthogonally diagonalizable. Over the reals, rotations aren&apos;t diagonalizable either; over the
                complex numbers they are.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Explain power iteration. How fast does it converge, and when does it fail?",
            a: (
              <p>
                Repeat <Tex>{String.raw`\mathbf x \leftarrow A\mathbf x/\|A\mathbf x\|`}</Tex>. Expanding x in eigenvectors, the k-th iterate weights each
                component by <Tex>{String.raw`\lambda_i^k`}</Tex>, so the error relative to v₁ shrinks like <Tex>{String.raw`|\lambda_2/\lambda_1|^k`}</Tex>
                , and the Rayleigh quotient <Tex>{String.raw`\mathbf x^\top A\mathbf x`}</Tex> estimates λ₁ (quadratically fast for symmetric A). It fails
                or crawls when <Tex>{String.raw`|\lambda_2| \approx |\lambda_1|`}</Tex> (e.g. λ and −λ), or if the start has no v₁ component. Remedies:
                shifts (iterate on <Tex>{String.raw`A - \sigma I`}</Tex>), inverse iteration for the eigenvalue nearest σ, deflation for the next ones, or
                Krylov methods (Lanczos, Arnoldi) for many eigenpairs.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How do eigenvalues explain exploding and vanishing gradients in RNNs?",
            a: (
              <p>
                Linearizing, backpropagating through T time steps multiplies the gradient by roughly <Tex>{String.raw`(W^\top)^T`}</Tex> (times activation
                derivatives). Components along eigenvectors scale by <Tex>{String.raw`\lambda^T`}</Tex>: if the spectral radius exceeds 1 they explode, if it
                is below 1 they vanish exponentially, so long-range dependencies are lost. Remedies: gradient clipping (explosion), orthogonal or identity
                initialization (|λ| = 1), and gated architectures (LSTM/GRU) whose additive cell-state path avoids repeated multiplication.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Gradient descent on a quadratic loss with Hessian H: what learning rates work, and what sets the speed?",
            a: (
              <p>
                In H&apos;s eigenbasis the error along eigenvector i is multiplied by <Tex>{String.raw`(1 - \eta\lambda_i)`}</Tex> each step. Stability needs{" "}
                <Tex>{String.raw`|1-\eta\lambda_i| < 1`}</Tex> for all i, i.e. <Tex>{String.raw`\eta < 2/\lambda_{\max}`}</Tex>. With the best fixed η the
                slowest direction contracts by about <Tex>{String.raw`(\kappa-1)/(\kappa+1)`}</Tex> with <Tex>{String.raw`\kappa = \lambda_{\max}/\lambda_{\min}`}</Tex>
                , so ill-conditioned problems (long narrow valleys) are slow. Feature standardization, preconditioning, momentum and Adam all attack κ.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
