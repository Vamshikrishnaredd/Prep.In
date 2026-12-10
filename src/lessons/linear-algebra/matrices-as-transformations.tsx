import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { GridTransform, LinearOrNot, MatchTheMatrix, WhereDoesVLand } from "./widgets/matrices-as-transformations";

export default function MatricesAsTransformations() {
  return (
    <>
      <Lead>
        <p>
          To a strong candidate a matrix is not a grid of numbers but a <strong>function that moves space</strong>. Once you see that its columns are
          simply where the basis vectors land, you can read rotations, shears, reflections and projections straight off the entries, predict what a
          layer of a neural network does to its inputs, and explain why stacking linear layers without activations buys nothing.
        </p>
      </Lead>

      <Section id="grid" title="A matrix moves the whole plane" eyebrow="Basics">
        <p>
          Multiplying a vector by a 2×2 matrix gives another vector, so the matrix is a function from the plane to the plane. Watch what it does to every
          point at once: the grid stretches, tilts or flips, but grid lines stay straight, parallel and evenly spaced, and the origin stays put.
        </p>
        <GridTransform />
        <p>
          Try the presets and compare what you see with the columns. The rotation&apos;s first column is (cos 45°, sin 45°) ≈ (0.71, 0.71): exactly
          where î went. The projection&apos;s second column is (0, 0): ĵ was crushed to nothing, and so was everything along the y-axis.
        </p>
      </Section>

      <Section id="columns" title="Columns are where the basis vectors land" eyebrow="Core">
        <p>
          Any vector is a recipe in terms of the basis: <Tex>{String.raw`\mathbf v = x\,\hat\imath + y\,\hat\jmath`}</Tex>. A linear map respects
          recipes, so <Tex>{String.raw`A\mathbf v = x\,(A\hat\imath) + y\,(A\hat\jmath)`}</Tex>. Knowing where the two basis vectors land tells you where
          everything lands, and those two landing spots are the columns:
        </p>
        <Formula
          label="Matrix times vector = combination of columns"
          tex={String.raw`\begin{bmatrix} a & b \\ c & d \end{bmatrix}\begin{bmatrix} x \\ y \end{bmatrix} = x\begin{bmatrix} a \\ c \end{bmatrix} + y\begin{bmatrix} b \\ d \end{bmatrix} = \begin{bmatrix} ax + by \\ cx + dy \end{bmatrix}`}
          where={[
            [String.raw`(a, c)`, "where î = (1, 0) lands: column 1"],
            [String.raw`(b, d)`, "where ĵ = (0, 1) lands: column 2"],
          ]}
        >
          The right-hand side is the familiar “row times vector” rule. The middle is the picture to keep in your head.
        </Formula>
        <WhereDoesVLand />
        <QuickCheck
          question={
            <>
              Where does <Tex>{String.raw`A = \begin{bmatrix} 0 & -1 \\ 1 & 0 \end{bmatrix}`}</Tex> send ĵ = (0, 1)?
            </>
          }
          options={["(0, −1)", "(1, 0)", "(−1, 0)", "(0, 1)"]}
          answer={2}
          explanation={
            <>
              ĵ lands on the <strong>second column</strong>, (−1, 0). Reading the second row instead, (1, 0), is the classic slip. This matrix is a 90°
              counterclockwise rotation: î goes up to (0, 1), ĵ goes left to (−1, 0).
            </>
          }
        />
        <CompareTable
          head={["Transformation", "Matrix", "What the columns say", "det"]}
          rows={[
            ["Rotate by θ", "[[cos θ, −sin θ], [sin θ, cos θ]]", "î → (cos θ, sin θ), ĵ → (−sin θ, cos θ)", "1"],
            ["Scale", "[[s₁, 0], [0, s₂]]", "each axis stretched on its own", "s₁s₂"],
            ["Shear", "[[1, k], [0, 1]]", "î fixed, ĵ slides to (k, 1)", "1"],
            ["Reflect across y-axis", "[[−1, 0], [0, 1]]", "î flips to (−1, 0)", "−1"],
            ["Project onto x-axis", "[[1, 0], [0, 0]]", "ĵ crushed to 0", "0"],
          ]}
          caption="det is the factor by which areas change; its sign says whether orientation flips. The next lessons make that precise."
        />
      </Section>

      <Section id="linearity" title="What makes a map linear" eyebrow="Core">
        <p>A function T is linear when it respects the two vector operations:</p>
        <Formula
          label="Linearity"
          tex={String.raw`T(\mathbf u + \mathbf v) = T(\mathbf u) + T(\mathbf v), \qquad T(c\,\mathbf u) = c\,T(\mathbf u)`}
        >
          Taking c = 0 shows a linear map must send 0 to 0. Every linear map from <Tex>{String.raw`\mathbb R^n`}</Tex> to{" "}
          <Tex>{String.raw`\mathbb R^m`}</Tex> is multiplication by some m×n matrix, and every matrix gives a linear map: the two ideas are the same thing.
        </Formula>
        <LinearOrNot />
        <Callout kind="note" title="Affine maps and homogeneous coordinates">
          <p>
            A translation <Tex>{String.raw`\mathbf x \mapsto \mathbf x + \mathbf b`}</Tex> is <em>affine</em>, not linear. Graphics and image
            augmentation libraries sneak it into a matrix anyway by appending a 1 to every point:{" "}
            <Tex>{String.raw`\begin{bmatrix} x' \\ y' \\ 1 \end{bmatrix} = \begin{bmatrix} a & b & t_x \\ c & d & t_y \\ 0 & 0 & 1 \end{bmatrix}\begin{bmatrix} x \\ y \\ 1 \end{bmatrix}`}</Tex>
            . In 3-D that is a shear, which is linear, and composing transforms becomes plain matrix multiplication.
          </p>
        </Callout>
      </Section>

      <Section id="practice" title="Practice: read a matrix at a glance" eyebrow="See it">
        <p>
          Eight targets, from easy to sneaky. Don&apos;t guess entries: decide where î must go, then where ĵ must go, and the matrix writes itself.
        </p>
        <MatchTheMatrix />
      </Section>

      <Section id="in-ml" title="Matrices in machine learning" eyebrow="In practice">
        <p>
          A dense layer computes <Tex>{String.raw`\mathbf y = W\mathbf x + \mathbf b`}</Tex> with <Tex>{String.raw`W \in \mathbb R^{m\times n}`}</Tex>: a
          linear map from <Tex>{String.raw`\mathbb R^n`}</Tex> to <Tex>{String.raw`\mathbb R^m`}</Tex>, then a shift. The column picture still holds:{" "}
          <Tex>W</Tex> has n columns, one per input feature, and each says where that feature&apos;s unit vector lands in the m-dimensional output.
          Non-square matrices change dimension: a 3×2 matrix lays the plane down as a flat sheet inside 3-D space; a 2×3 matrix squashes 3-D space onto
          a plane, so some direction must be crushed to zero.
        </p>
        <QuickCheck
          question="A network stacks three linear layers with no activation functions: y = W₃W₂W₁x. What can it represent?"
          options={[
            "More than a single linear layer, because it has three times the parameters",
            "Exactly the same functions as one linear layer W = W₃W₂W₁ (at most, since the hidden widths can cap the rank)",
            "Any continuous function, by the universal approximation theorem",
            "Only rotations",
          ]}
          answer={1}
          explanation={
            <>
              Composing linear maps gives a linear map: W₃(W₂(W₁x)) = (W₃W₂W₁)x. Depth adds nothing without a nonlinearity between layers. (A narrow
              middle layer can even restrict the product to low rank, which is how a linear autoencoder ends up doing PCA.)
            </>
          }
        />
        <CodeBlock
          title="Transforming a batch of points"
          code={`import numpy as np

A = np.array([[1.0, 1.0],     # shear: column 1 = where î lands,
              [0.0, 1.0]])    #        column 2 = where ĵ lands

v = np.array([2.0, 1.0])
A @ v                         # array([3., 1.]) = 2*A[:, 0] + 1*A[:, 1]

X = np.random.randn(1000, 2)  # data convention: one point per ROW
Y = X @ A.T                   # same as (A @ X.T).T, transforms every row`}
          highlightLines={[10]}
        />
        <Callout kind="pitfall">
          <p>
            Math writes vectors as columns and applies <Tex>{String.raw`A\mathbf x`}</Tex>; data libraries store samples as rows. With a data matrix{" "}
            <Tex>X</Tex> of shape (n, d) the transform is <code>X @ A.T</code>. Writing <code>X @ A</code> silently applies the transpose, which for a
            rotation means rotating the wrong way, and shape checks won&apos;t catch it when A is square.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Matrix = linear map", body: "Multiplying by A moves every vector. Lines stay straight, parallel and evenly spaced; 0 stays at 0." },
            { title: "Read the columns", body: "Column j is where the j-th basis vector lands. Av = Σ xⱼ · (column j)." },
            { title: "Linearity", body: "T(u + v) = T(u) + T(v) and T(cu) = cT(u). Translations are affine, not linear." },
            { title: "Common shapes", body: "Rotation (orthonormal columns, det 1), shear (det 1), scale (diagonal), reflection (det −1), projection (det 0)." },
            { title: "Changing dimension", body: "An m×n matrix maps ℝⁿ → ℝᵐ. A wide matrix must crush some direction to 0." },
            { title: "Deep linear nets", body: "W₃W₂W₁ is one matrix: without nonlinearities, depth adds no expressive power." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does the first column of a 2×2 matrix tell you?",
            a: (
              <p>
                Where the first basis vector î = (1, 0) lands: <Tex>{String.raw`A\mathbf e_1`}</Tex> is the first column. Since every vector is a
                combination of basis vectors, the columns determine the whole map: <Tex>{String.raw`A(x, y) = x\cdot\text{col}_1 + y\cdot\text{col}_2`}</Tex>.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Write down the matrix that rotates the plane by θ counterclockwise.",
            a: (
              <p>
                Ask where the basis vectors go. î rotates to (cos θ, sin θ) and ĵ rotates to (−sin θ, cos θ), so{" "}
                <Tex>{String.raw`R_\theta = \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix}`}</Tex>. For 90° that is
                [[0, −1], [1, 0]].
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is f(x) = Wx + b a linear function?",
            a: (
              <p>
                Not in the linear-algebra sense when b ≠ 0: f(0) = b ≠ 0 and f(u + v) = W(u + v) + b ≠ f(u) + f(v). It is affine (linear plus a shift).
                You can make it linear in one more dimension with homogeneous coordinates: append 1 to x and put b as an extra column of W.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why do neural networks need nonlinear activation functions?",
            a: (
              <p>
                Because a composition of linear (or affine) maps is still linear (or affine): <Tex>{String.raw`W_2(W_1\mathbf x + \mathbf b_1) + \mathbf b_2 = (W_2W_1)\mathbf x + (W_2\mathbf b_1 + \mathbf b_2)`}</Tex>.
                A deep linear network represents nothing a single layer can&apos;t. Nonlinearities like ReLU let each layer bend space, so the stack can
                carve out nonlinear decision boundaries.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "You have 10,000 2-D points in an array X of shape (10000, 2). How do you rotate all of them by 30°?",
            a: (
              <p>
                Build <Tex>{String.raw`R`}</Tex> with θ = π/6 and compute <code>X @ R.T</code> (rows are points, so each row x becomes{" "}
                <Tex>{String.raw`(R\mathbf x)^\top = \mathbf x^\top R^\top`}</Tex>). It is one vectorized matrix multiply, O(n), no Python loop.{" "}
                <code>X @ R</code> would rotate by −30°, because <Tex>{String.raw`R^\top = R_{-\theta}`}</Tex>.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What does a 2×3 matrix do geometrically? And a 3×2 matrix?",
            a: (
              <p>
                A 2×3 matrix maps <Tex>{String.raw`\mathbb R^3 \to \mathbb R^2`}</Tex>: its three columns are the images of the three basis vectors, all
                living in the plane. Three vectors in a plane are always dependent, so at least one direction in 3-D (the null space) is crushed to 0 and
                the map can&apos;t be inverted. A 3×2 matrix maps <Tex>{String.raw`\mathbb R^2 \to \mathbb R^3`}</Tex>: it lays the plane into space as
                a flat sheet through the origin (or a line, if the columns are parallel), so most of <Tex>{String.raw`\mathbb R^3`}</Tex> is never
                reached. These are the rank-nullity ideas of the determinant lesson.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Show that a rotation matrix preserves lengths. Why do numerical people love orthogonal matrices?",
            a: (
              <p>
                A rotation has orthonormal columns, so <Tex>{String.raw`R^\top R = I`}</Tex>. Then{" "}
                <Tex>{String.raw`\|R\mathbf x\|^2 = \mathbf x^\top R^\top R\,\mathbf x = \|\mathbf x\|^2`}</Tex>; angles are preserved the same way. Any
                matrix with <Tex>{String.raw`Q^\top Q = I`}</Tex> (rotations and reflections) is orthogonal: its inverse is just its transpose, its
                determinant is ±1, and its condition number is 1, so it never amplifies rounding errors. That is why QR and SVD build everything out of
                them.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
