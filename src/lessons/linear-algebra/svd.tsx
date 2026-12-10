import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { SvdGeometry, SvdImageLab, SvdOptimality, SvdSteps } from "./widgets/svd";

export default function Lesson() {
  return (
    <>
      <Lead>
        Eigen-decomposition only works for certain square matrices. The SVD works for <em>every</em> matrix of any shape, and it says the same thing each time: look at the right directions and the matrix just rotates, stretches along the axes, and rotates again. It sits underneath PCA, least squares, recommenders, and image compression.
      </Lead>

      <Section id="geometry" title="What a matrix does to a circle" eyebrow="Basics">
        <p>
          Feed every unit vector into a 2×2 matrix <Tex>A</Tex>. The outputs trace an <strong>ellipse</strong>. The ellipse has a longest and a shortest radius, and those lengths are the <strong>singular values</strong> <Tex>{String.raw`\sigma_1 \ge \sigma_2 \ge 0`}</Tex>. The directions of the axes are the <strong>left singular vectors</strong> <Tex>{String.raw`u_1, u_2`}</Tex>. The inputs that land on the axes are the <strong>right singular vectors</strong> <Tex>{String.raw`v_1, v_2`}</Tex>, and they are always perpendicular.
        </p>
        <SvdGeometry />
        <Callout kind="intuition" title="The key fact">
          <Tex>{String.raw`A v_i = \sigma_i u_i`}</Tex>. Among all unit inputs, <Tex>{String.raw`v_1`}</Tex> is stretched the most (by <Tex>{String.raw`\sigma_1`}</Tex>) and <Tex>{String.raw`v_2`}</Tex> the least. That is why <Tex>{String.raw`\sigma_1 = \|A\|_2`}</Tex>, the largest possible stretch.
        </Callout>
      </Section>

      <Section id="decomposition" title="A = UΣVᵀ as three simple moves" eyebrow="Core">
        <Formula
          tex={String.raw`A = U\,\Sigma\,V^\top`}
          label="Singular value decomposition"
          where={[
            [String.raw`V^\top`, "orthogonal: rotates (or reflects) so v₁, v₂ become the axes"],
            [String.raw`\Sigma`, "diagonal with σ₁ ≥ σ₂ ≥ … ≥ 0: stretches each axis"],
            [String.raw`U`, "orthogonal: rotates (or reflects) onto the final directions"],
          ]}
        />
        <p>Read it right to left, the order in which a vector meets the factors. Step through it:</p>
        <SvdSteps />
        <p>
          Only <Tex>{String.raw`\Sigma`}</Tex> changes shape. The two orthogonal factors preserve lengths and angles, so all the &quot;strength&quot; of the matrix lives in the singular values. For an <Tex>{String.raw`m \times n`}</Tex> matrix, the full SVD has <Tex>U</Tex> as <Tex>{String.raw`m\times m`}</Tex>, <Tex>{String.raw`\Sigma`}</Tex> as <Tex>{String.raw`m\times n`}</Tex> and <Tex>V</Tex> as <Tex>{String.raw`n\times n`}</Tex>. The <strong>thin</strong> (economy) version keeps only the first <Tex>{String.raw`r=\min(m,n)`}</Tex> columns, which is what you want in practice.
        </p>
        <SubHeading>How it connects to eigenvectors</SubHeading>
        <Formula
          tex={String.raw`A^\top A = V\,\Sigma^2\,V^\top, \qquad A A^\top = U\,\Sigma^2\,U^\top`}
          label="SVD from two symmetric eigenproblems"
        >
          The right singular vectors are the eigenvectors of <Tex>{String.raw`A^\top A`}</Tex>, the left ones are the eigenvectors of <Tex>{String.raw`AA^\top`}</Tex>, and <Tex>{String.raw`\sigma_i = \sqrt{\lambda_i}`}</Tex>. Both matrices are symmetric positive semi-definite, so their eigenvalues are real and non-negative and their eigenvectors can be chosen orthogonal. That is exactly why the SVD always exists.
        </Formula>
        <CompareTable
          caption="Eigen-decomposition versus SVD"
          head={["", "Eigen-decomposition", "SVD"]}
          rows={[
            ["Applies to", "Square matrices (and diagonalizable ones)", "Any m × n matrix"],
            ["Form", <Tex key="a">{String.raw`A = Q\Lambda Q^{-1}`}</Tex>, <Tex key="b">{String.raw`A = U\Sigma V^\top`}</Tex>],
            ["Basis vectors", "Need not be orthogonal; can be complex", "Two orthonormal sets, always real"],
            ["Values", "Any sign, possibly complex", "Always ≥ 0"],
            ["Same thing when", "Symmetric PSD matrix: Λ = Σ and Q = U = V", ""],
          ]}
        />
      </Section>

      <Section id="rank-compression" title="Rank and low-rank approximation" eyebrow="Core">
        <p>
          Expand the product column by column and the SVD becomes a sum of rank-one pieces, ordered from most to least important:
        </p>
        <Formula tex={String.raw`A = \sum_{i=1}^{r} \sigma_i\, u_i v_i^\top`} label="Sum of rank-one layers" />
        <p>
          The <strong>rank</strong> of <Tex>A</Tex> is the number of non-zero singular values. Numerically, the &quot;effective rank&quot; is the number of singular values that are not tiny compared with <Tex>{String.raw`\sigma_1`}</Tex>. Keeping only the first <Tex>k</Tex> layers gives <Tex>{String.raw`A_k`}</Tex>, which needs <Tex>{String.raw`k(m+n+1)`}</Tex> numbers instead of <Tex>mn</Tex>.
        </p>
        <SvdImageLab />
        <QuickCheck
          question={
            <>
              A 100 × 100 image is approximated at rank 10 by storing <Tex>{String.raw`\sigma_i, u_i, v_i`}</Tex>. Roughly what fraction of the original 10,000 numbers is stored?
            </>
          }
          options={["1%", "10%", "20%", "50%"]}
          answer={2}
          explanation="k(m+n+1) = 10 × 201 = 2,010 numbers, about 20% of 10,000. Savings only exist while k(m+n+1) < mn, i.e. below k ≈ 49 here."
        />
        <Callout kind="tip" title="Why images compress at all">
          A natural image has smooth regions and long edges, so its rows are highly correlated and the spectrum drops fast. White noise has a flat spectrum and cannot be compressed this way. Real codecs (JPEG) use other bases, but low-rank is the same idea.
        </Callout>
      </Section>

      <Section id="optimal" title="Why truncation is the best you can do" eyebrow="Advanced">
        <Formula
          tex={String.raw`\min_{\operatorname{rank}(B)\le k}\|A-B\|_F^2 = \|A-A_k\|_F^2 = \sum_{i=k+1}^{r}\sigma_i^2`}
          label="Eckart–Young–Mirsky theorem"
        >
          The same <Tex>{String.raw`A_k`}</Tex> is also optimal in the spectral norm, where the error is exactly <Tex>{String.raw`\sigma_{k+1}`}</Tex>.
        </Formula>
        <SvdOptimality />
        <p>
          Energy is the sum of squared singular values: <Tex>{String.raw`\|A\|_F^2 = \sum_i \sigma_i^2`}</Tex>. So &quot;the first k components keep 95% of the energy&quot; is just a ratio of partial sums, and choosing k from the cumulative curve is the same recipe as choosing the number of PCA components.
        </p>
        <QuickCheck
          question={
            <>
              A matrix has singular values 5, 3, 1, 0.5. What is the Frobenius error of the best rank-2 approximation?
            </>
          }
          options={[
            <Tex key="a">{String.raw`\sqrt{1.25}\approx 1.12`}</Tex>,
            <Tex key="b">{String.raw`1.5`}</Tex>,
            <Tex key="c">{String.raw`\sqrt{34}\approx 5.83`}</Tex>,
            <Tex key="d">{String.raw`1`}</Tex>,
          ]}
          answer={0}
          explanation="Discard σ₃ and σ₄: sqrt(1² + 0.5²) = sqrt(1.25) ≈ 1.118. The spectral-norm error would instead be σ₃ = 1."
        />
      </Section>

      <Section id="applications" title="Pseudo-inverse, PCA and friends" eyebrow="Advanced">
        <SubHeading>Pseudo-inverse and least squares</SubHeading>
        <Formula
          tex={String.raw`A^{+} = V\,\Sigma^{+}\,U^\top, \qquad \hat x = A^{+}b`}
          label="Moore–Penrose pseudo-inverse"
          where={[[String.raw`\Sigma^{+}`, "invert each non-zero σᵢ, leave zeros as zeros, and transpose the shape"]]}
        >
          <Tex>{String.raw`\hat x = A^{+}b`}</Tex> is the least-squares solution of <Tex>{String.raw`Ax\approx b`}</Tex>, and when many solutions exist it is the one with the smallest norm. Unlike the normal equations, it does not square the condition number, which is why <code>np.linalg.lstsq</code> uses it.
        </Formula>
        <Callout kind="pitfall" title="Condition number and ridge">
          The condition number <Tex>{String.raw`\kappa = \sigma_1/\sigma_r`}</Tex> tells you how much errors in <Tex>b</Tex> are amplified in <Tex>x</Tex>. Tiny singular values mean huge amplification. Ridge regression replaces <Tex>{String.raw`1/\sigma_i`}</Tex> by <Tex>{String.raw`\sigma_i/(\sigma_i^2+\lambda)`}</Tex>, shrinking exactly those unstable directions.
        </Callout>
        <SubHeading>PCA</SubHeading>
        <p>
          Center the data matrix <Tex>X</Tex> (n samples × p features) and take <Tex>{String.raw`X = U\Sigma V^\top`}</Tex>. The columns of <Tex>V</Tex> are the principal directions, the scores are <Tex>{String.raw`XV = U\Sigma`}</Tex>, and the variance along component <Tex>i</Tex> is <Tex>{String.raw`\sigma_i^2/(n-1)`}</Tex>. This is the standard, numerically stable way to compute PCA: it avoids ever forming the covariance matrix.
        </p>
        <SubHeading>Where else it shows up</SubHeading>
        <ul className="list-disc space-y-1 pl-6">
          <li><strong>Latent semantic analysis:</strong> a truncated SVD of a TF-IDF term-document matrix gives k latent &quot;topics&quot;. Documents that never share a word can still land close together.</li>
          <li><strong>Recommenders:</strong> a rating matrix is approximated by <Tex>{String.raw`P Q^\top`}</Tex> with k latent factors per user and item. Real ratings matrices are mostly missing, so production systems fit this with ALS or SGD on the observed entries rather than running a plain SVD.</li>
          <li><strong>Denoising and rank estimation:</strong> keep the large singular values, drop the noise floor.</li>
        </ul>
        <CodeBlock
          lang="python"
          title="SVD in NumPy"
          code={`import numpy as np

A = np.random.default_rng(0).normal(size=(6, 4))

# thin SVD: U is 6x4, s is length 4, Vt is 4x4
U, s, Vt = np.linalg.svd(A, full_matrices=False)

# rank-k approximation
k = 2
A_k = U[:, :k] @ np.diag(s[:k]) @ Vt[:k, :]
err = np.linalg.norm(A - A_k, "fro")        # equals sqrt(sum(s[k:]**2))
energy = np.cumsum(s**2) / np.sum(s**2)      # cumulative energy

# pseudo-inverse / least squares
b = np.arange(6.0)
x = Vt.T @ ((U.T @ b) / s)                   # same as np.linalg.pinv(A) @ b
rank = np.sum(s > 1e-10 * s[0])
cond = s[0] / s[-1]`}
          highlightLines={[4, 8, 9, 14]}
        />
        <Callout kind="note" title="Sign ambiguity">
          If <Tex>{String.raw`(u_i, v_i)`}</Tex> works, so does <Tex>{String.raw`(-u_i,-v_i)`}</Tex>. Different libraries can return flipped signs, so never compare singular vectors across runs without fixing a convention. Singular values are unique.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Rotate, stretch, rotate", body: "A = UΣVᵀ for any matrix. The singular values σᵢ ≥ 0 are the semi-axes of the ellipse the unit sphere becomes." },
            { title: "Link to eigen", body: "V = eigenvectors of AᵀA, U = eigenvectors of AAᵀ, σᵢ = √λᵢ. Rank = number of non-zero σ; ‖A‖₂ = σ₁; ‖A‖_F² = Σσᵢ²; κ = σ₁/σᵣ." },
            { title: "Best low-rank copy", body: "Truncating to k terms is optimal (Eckart–Young). Frobenius error² = Σ_{i>k} σᵢ²; spectral error = σ_{k+1}. Storage is k(m+n+1)." },
            { title: "Pseudo-inverse", body: "A⁺ = VΣ⁺Uᵀ gives the minimum-norm least-squares solution and handles rank-deficient systems; small σ are the unstable directions." },
            { title: "PCA and LSA", body: "PCA = SVD of the centered data (variance σᵢ²/(n−1)); LSA = truncated SVD of a term-document matrix. Use full_matrices=False in NumPy." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "State the SVD and say what each factor does geometrically.",
            a: "A = UΣVᵀ. Vᵀ is orthogonal (rotation/reflection) aligning the right singular vectors with the axes, Σ is diagonal with non-negative singular values that stretch each axis, and U is orthogonal and rotates to the output directions. It exists for every real matrix, of any shape.",
          },
          {
            level: "Easy",
            q: "How are singular values related to eigenvalues?",
            a: "σᵢ are the square roots of the eigenvalues of AᵀA (equivalently AAᵀ). The columns of V are the eigenvectors of AᵀA and the columns of U those of AAᵀ. For a symmetric positive semi-definite matrix the SVD and eigen-decomposition coincide; for a symmetric matrix with negative eigenvalues, σᵢ = |λᵢ|.",
          },
          {
            level: "Medium",
            q: "How do you get the rank, the condition number and the norms from the SVD?",
            a: "Rank is the count of non-zero (above a tolerance) singular values. The spectral norm is σ₁, the Frobenius norm is sqrt(Σσᵢ²), and the condition number is σ₁/σ_min (over the non-zero ones). A huge condition number means near-singularity and unstable solves.",
          },
          {
            level: "Medium",
            q: "What does the Eckart–Young theorem say, and why does it matter?",
            a: "Truncating the SVD to the top k terms gives the closest rank-k matrix in both Frobenius and spectral norm, with error sqrt(Σ_{i>k}σᵢ²) and σ_{k+1} respectively. It justifies using the SVD for compression, denoising, PCA and LSA: you can never do better at a given rank, and the error is read straight from the spectrum.",
          },
          {
            level: "Medium",
            q: "How is PCA computed with the SVD, and why prefer it to an eigendecomposition of the covariance?",
            a: "Center X and compute X = UΣVᵀ. The principal axes are the columns of V, the scores are UΣ, and the variances are σᵢ²/(n−1). Forming XᵀX squares the condition number and loses precision for small components; the SVD works directly on X and is more stable.",
          },
          {
            level: "Hard",
            q: "How do you solve an under- or over-determined or rank-deficient least-squares problem, and what changes with noise?",
            a: "Use x = A⁺b = VΣ⁺Uᵀb, inverting only singular values above a tolerance. This gives the least-squares fit and, among all minimizers, the one of minimum norm. With noise, tiny σᵢ blow up the components of x along vᵢ (error amplified by 1/σᵢ), so truncate (TSVD) or use ridge, which replaces 1/σᵢ with σᵢ/(σᵢ²+λ).",
          },
        ]}
      />
    </>
  );
}
