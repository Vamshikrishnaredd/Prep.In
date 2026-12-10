import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ClosestPointOnLine, NormalEquationsMeters, ProjectionMatrixLab, RegressionAsProjection } from "./widgets/projections-least-squares";

export default function Lesson() {
  return (
    <>
      <Lead>
        Linear regression looks like calculus (minimize a sum of squares) but it is really geometry: your target vector y sits in a high-dimensional space, your
        features span a flat subspace inside it, and the best fit is the point of that subspace nearest to y. The error of the nearest point is always
        perpendicular to the subspace. Every formula in this lesson, the normal equations included, is that one picture written out.
      </Lead>

      <Section id="closest-point" title="The closest point on a line" eyebrow="Basics">
        <p>
          Start in the plane. Given a direction <Tex>{String.raw`\mathbf a`}</Tex> and a point <Tex>{String.raw`\mathbf b`}</Tex>, which multiple{" "}
          <Tex>{String.raw`t\,\mathbf a`}</Tex> of the line is closest to b? Minimizing <Tex>{String.raw`\|\mathbf b - t\mathbf a\|^2`}</Tex> is a parabola in t, and
          setting its derivative to zero gives the answer. The punchline is what the answer means: at the minimum, the gap b − ta has zero dot product with a.
        </p>
        <ClosestPointOnLine />
        <Formula
          tex={String.raw`\hat t=\frac{\mathbf a^\top \mathbf b}{\mathbf a^\top \mathbf a},\qquad \mathrm{proj}_{\mathbf a}(\mathbf b)=\frac{\mathbf a^\top \mathbf b}{\mathbf a^\top \mathbf a}\,\mathbf a,\qquad \mathbf a^\top(\mathbf b-\hat t\,\mathbf a)=0`}
          label="Projection onto a line"
          where={[
            [String.raw`\mathbf a`, "direction of the line"],
            [String.raw`\mathbf b`, "the point being projected"],
            [String.raw`\mathbf b-\hat t\mathbf a`, "residual, perpendicular to a"],
          ]}
        />
        <QuickCheck
          question={
            <>
              Project b = (2, 4) onto the line through a = (1, 1). What is the projected point?
            </>
          }
          options={["(2, 2)", "(3, 3)", "(4, 4)", "(1, 1)"]}
          answer={1}
          explanation="t = aᵀb / aᵀa = (2 + 4) / 2 = 3, so the point is 3·(1, 1) = (3, 3). Check: the residual (2, 4) − (3, 3) = (−1, 1) has dot product −1 + 1 = 0 with a."
        />
      </Section>

      <Section id="regression-as-projection" title="Regression is a projection" eyebrow="Core idea">
        <p>
          Now swap the picture. Take three observations. The vector of targets <Tex>{String.raw`\mathbf y=(y_1,y_2,y_3)`}</Tex> is one point in{" "}
          <Tex>{String.raw`\mathbb R^3`}</Tex>, one axis per observation. The columns of the design matrix X (a column of ones and a column of x values) are also
          vectors in this space. Any prediction <Tex>{String.raw`X\beta=\beta_0\mathbf 1+\beta_1\mathbf x`}</Tex> is a combination of those columns, so it lies on
          the plane they span: the <strong>column space</strong>. A perfect fit would need y itself to lie on that plane, and with noisy data it does not.
        </p>
        <RegressionAsProjection />
        <Callout kind="intuition" title="Why squared error and perpendicular go together">
          Squared error is the squared Euclidean length of y − Xβ. The point of a subspace nearest to y in Euclidean distance is always the foot of the
          perpendicular. So &ldquo;minimize the sum of squares&rdquo; and &ldquo;make the residual orthogonal to every column&rdquo; are the same statement.
          Use absolute error instead and you leave this geometry behind: no dot products, no closed form.
        </Callout>
        <Callout kind="note" title="Two facts you can read off the figure">
          With an intercept column of ones, e · 1 = 0 means the residuals sum to zero. And e · x = 0 means the residuals are uncorrelated with the feature in the
          sample. Both hold for the least-squares fit, always, no matter how bad the model is.
        </Callout>
      </Section>

      <Section id="normal-equations" title="The normal equations" eyebrow="Core idea">
        <p>
          Orthogonality is one equation per column. Requiring <Tex>{String.raw`\mathbf e\perp\text{every column of }X`}</Tex> is the single matrix statement{" "}
          <Tex>{String.raw`X^\top(\mathbf y-X\beta)=\mathbf 0`}</Tex>. Rearranged, that is the normal equations. Try to satisfy them by hand below, and see that
          the two meters are exactly the two rows of Xᵀe.
        </p>
        <NormalEquationsMeters />
        <Formula
          tex={String.raw`X^\top X\,\hat\beta = X^\top \mathbf y\quad\Longrightarrow\quad \hat\beta=(X^\top X)^{-1}X^\top \mathbf y`}
          label="Normal equations and the least-squares solution"
          where={[
            [String.raw`X\in\mathbb R^{n\times p}`, "design matrix, full column rank"],
            [String.raw`X^\top X`, "p × p Gram matrix of the columns"],
            [String.raw`X^\top\mathbf y`, "how much each column correlates with y"],
          ]}
        >
          The gradient of <Tex>{String.raw`\|\mathbf y-X\beta\|^2`}</Tex> is <Tex>{String.raw`-2X^\top(\mathbf y-X\beta)`}</Tex>, so setting it to zero gives the same
          equations. Calculus and geometry agree, as they must.
        </Formula>
        <QuickCheck
          question="X has 100 rows and 3 independent columns. What is the shape of XᵀX, and how many equations are in the normal equations?"
          options={["100 × 100, 100 equations", "3 × 3, 3 equations", "3 × 100, 3 equations", "100 × 3, 100 equations"]}
          answer={1}
          explanation="XᵀX is (3×100)(100×3) = 3×3: one equation per coefficient, no matter how many observations you have. The sample size n only changes the entries, not the size of the system."
        />
      </Section>

      <Section id="projection-matrix" title="The projection matrix" eyebrow="Advanced">
        <p>
          Plug the solution back in: <Tex>{String.raw`\hat{\mathbf y}=X\hat\beta=X(X^\top X)^{-1}X^\top\mathbf y`}</Tex>. The matrix in the middle is the{" "}
          <strong>projection matrix</strong> (the &ldquo;hat matrix&rdquo; in statistics, because it puts the hat on y). For a single column it is{" "}
          <Tex>{String.raw`\mathbf a\mathbf a^\top/\mathbf a^\top\mathbf a`}</Tex>, the matrix form of the first figure.
        </p>
        <ProjectionMatrixLab />
        <Formula
          tex={String.raw`P=X(X^\top X)^{-1}X^\top,\qquad P^2=P,\qquad P^\top=P,\qquad \operatorname{tr}P=\operatorname{rank}X=p`}
          label="Properties of the hat matrix"
          where={[
            [String.raw`P^2=P`, "idempotent: projecting twice changes nothing"],
            [String.raw`P^\top=P`, "symmetric: this makes it an orthogonal projection"],
            [String.raw`I-P`, "projects onto the residual space, orthogonal to col(X)"],
          ]}
        >
          Eigenvalues are only 0 and 1: 1 on the column space (kept), 0 on its orthogonal complement (removed). Then <Tex>{String.raw`\hat{\mathbf y}=P\mathbf y`}</Tex> and{" "}
          <Tex>{String.raw`\mathbf e=(I-P)\mathbf y`}</Tex>, with <Tex>{String.raw`\|\mathbf y\|^2=\|\hat{\mathbf y}\|^2+\|\mathbf e\|^2`}</Tex> (Pythagoras).
          The diagonal entries <Tex>{String.raw`h_{ii}`}</Tex> are the leverages, and they sum to p.
        </Formula>
        <QuickCheck
          question="A matrix M satisfies M² = M but M ≠ Mᵀ. What can you say about it?"
          options={[
            "It is not a projection of any kind",
            "It is an oblique (non-orthogonal) projection",
            "It is an orthogonal projection",
            "It must be the identity",
          ]}
          answer={1}
          explanation="M² = M makes it a projection onto its range, but without symmetry the 'shadow' falls along a slanted direction instead of the perpendicular. Least squares always uses the symmetric (orthogonal) one."
        />
      </Section>

      <Section id="ml-connection" title="From geometry to machine learning" eyebrow="In practice">
        <p>
          The normal equations are a derivation tool, not a recipe. Libraries solve least squares with a QR or SVD factorization of X, because forming{" "}
          <Tex>{String.raw`X^\top X`}</Tex> <strong>squares the condition number</strong>: <Tex>{String.raw`\kappa(X^\top X)=\kappa(X)^2`}</Tex>. With nearly
          collinear features, XᵀX is almost singular, the inverse blows up, and small noise in y swings the coefficients wildly. In the picture: two columns
          that point almost the same way describe the plane badly, so tiny changes in y move the foot of the perpendicular a lot along the column directions.
        </p>
        <p>
          <strong>Ridge regression</strong> repairs this by adding <Tex>{String.raw`\lambda I`}</Tex> to the Gram matrix:{" "}
          <Tex>{String.raw`\hat\beta_{\text{ridge}}=(X^\top X+\lambda I)^{-1}X^\top\mathbf y`}</Tex>. Every eigenvalue of XᵀX rises by λ, so the matrix is always
          invertible (even when p &gt; n) and the condition number falls. The cost is a small bias: the result is no longer an exact orthogonal projection of y
          onto col(X), it is shrunk toward zero along the weak directions.
        </p>
        <CodeBlock
          lang="python"
          title="Three ways to solve the same fit"
          code={`import numpy as np

x = np.array([0.0, 1.0, 2.0])
y = np.array([0.5, 2.5, 2.0])
X = np.column_stack([np.ones_like(x), x])   # design matrix [1, x]

# 1) normal equations (fine for teaching, worse numerically)
beta_ne = np.linalg.solve(X.T @ X, X.T @ y)

# 2) lstsq: SVD-based, the one to use
beta_ls, *_ = np.linalg.lstsq(X, y, rcond=None)

# 3) ridge: add lambda * I (usually do not penalize the intercept)
lam = 0.1
beta_r = np.linalg.solve(X.T @ X + lam * np.eye(2), X.T @ y)

e = y - X @ beta_ls
print(np.round(beta_ls, 4), np.allclose(beta_ne, beta_ls))
print(np.round(X.T @ e, 10))   # orthogonality: ~[0, 0]`}
          output={`[0.9167 0.75  ] True
[0. 0.]`}
        />
        <Callout kind="pitfall" title="Perfectly collinear columns">
          If one column is a linear combination of others (a dummy-variable trap, a duplicated feature), X loses rank and XᵀX is singular. The projection ŷ
          is still unique, but infinitely many β produce it. Drop a column, use the pseudo-inverse (lstsq returns the minimum-norm solution), or regularize.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Fitting is projecting", body: "Least squares finds ŷ = Xβ, the point of col(X) nearest to y. The residual e = y − ŷ is perpendicular to the whole column space." },
            { title: "Normal equations", body: "Xᵀe = 0 rearranges to XᵀXβ = Xᵀy: one equation per feature. Same result as setting the gradient of the squared error to zero." },
            { title: "Hat matrix", body: "P = X(XᵀX)⁻¹Xᵀ is symmetric and idempotent (P² = P) with eigenvalues 0 and 1; tr P = p. ŷ = Py, e = (I − P)y." },
            { title: "Free consequences", body: "With an intercept, residuals sum to zero and are uncorrelated with every feature. SST = SSR + SSE follows from Pythagoras." },
            { title: "Numerics and ridge", body: "κ(XᵀX) = κ(X)², so solve with QR or SVD. Ridge adds λI to make XᵀX invertible, trading a little bias for stability." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain linear regression geometrically.",
            a: "The columns of X span a subspace of R^n, and the target y is a vector in R^n that usually isn't in it. OLS picks the point of that subspace closest to y, which is the orthogonal projection of y onto col(X). The residual is perpendicular to every column.",
          },
          {
            level: "Easy",
            q: "Derive the normal equations.",
            a: "Minimize ‖y − Xβ‖². The gradient is −2Xᵀ(y − Xβ); setting it to zero gives XᵀXβ = Xᵀy. Equivalently, require the residual to be orthogonal to each column: Xᵀ(y − Xβ) = 0. If X has full column rank, β = (XᵀX)⁻¹Xᵀy.",
          },
          {
            level: "Medium",
            q: "Why do OLS residuals sum to zero when there is an intercept?",
            a: "The intercept column is a vector of ones, and the residual is orthogonal to every column, so 1ᵀe = Σeᵢ = 0. Without an intercept this is not guaranteed.",
          },
          {
            level: "Medium",
            q: "What are the properties of the hat matrix, and what do its diagonal entries mean?",
            a: "P = X(XᵀX)⁻¹Xᵀ is symmetric and idempotent, so it is an orthogonal projection with eigenvalues 0 and 1 and trace p. The diagonal h_ii in [0, 1] is the leverage of observation i: how much ŷ_i depends on y_i. Points with h_ii much larger than p/n deserve scrutiny.",
          },
          {
            level: "Hard",
            q: "Why is inverting XᵀX a bad idea numerically, and what do you do instead?",
            a: "Forming XᵀX squares the condition number, so nearly collinear features lose about twice as many digits. Use a QR factorization (solve Rβ = Qᵀy) or an SVD (lstsq), which work on X directly. For ill-conditioned problems add ridge regularization.",
          },
          {
            level: "Hard",
            q: "How does ridge regression change the geometry, and why is XᵀX + λI always invertible?",
            a: "XᵀX is positive semi-definite, so its eigenvalues are ≥ 0. Adding λI shifts them all to ≥ λ > 0, so it is positive definite and invertible, even when p > n. Geometrically ŷ is no longer the exact orthogonal projection onto col(X): along the SVD directions with singular value σ the fit is shrunk by σ²/(σ² + λ), which damps the weak, noisy directions most.",
          },
        ]}
      />
    </>
  );
}
