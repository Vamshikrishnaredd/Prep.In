import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { GridTransform, LinearOrNot, MatchTheMatrix, WhereDoesVLand } from "./widgets/matrices-as-transformations";

/** The unit square before and after the slant (x + y, y). 1 unit = 32 px. */
function SlantPicture() {
  return (
    <svg
      viewBox="0 0 248 136"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Left: an upright square with a blue arrow to (1, 0) and an orange arrow to (0, 1). Right: the square slanted. The blue arrow has not moved, the orange arrow now ends at (1, 1), and the point (2, 1) has moved to (3, 1)."
    >
      {[
        [14, 24, "before", "#52525b"],
        [130, 24, "after", "#52525b"],
      ].map(([x, y, t, c]) => (
        <text key={t} x={x} y={y} fontSize={11} fill={String(c)}>
          {t}
        </text>
      ))}
      <polygon points="14,110 46,110 46,78 14,78" fill="#e0e7ff" stroke="#6366f1" />
      <polygon points="130,110 162,110 194,78 162,78" fill="#e0e7ff" stroke="#6366f1" />
      <path d="M14 110H40M130 110H156" stroke="#2563eb" strokeWidth={3} />
      <path d="M14 110V84M130 110L158 82" stroke="#ea580c" strokeWidth={3} />
      <path d="M46 110l-8 -4v8zM162 110l-8 -4v8z" fill="#2563eb" />
      <path d="M14 78l-4 8h8zM162 78l-9 3 6 6z" fill="#ea580c" />
      <circle cx={78} cy={78} r={4} />
      <circle cx={226} cy={78} r={4} />
      {[
        [18, 68, "(0, 1)", "#c2410c"],
        [162, 68, "(1, 1)", "#c2410c"],
        [30, 126, "(1, 0)", "#1d4ed8"],
        [146, 126, "(1, 0)", "#1d4ed8"],
        [78, 68, "(2, 1)", "#18181b"],
        [226, 68, "(3, 1)", "#18181b"],
      ].map(([x, y, t, c]) => (
        <text key={`${x}`} x={x} y={y} fontSize={10} textAnchor="middle" fill={String(c)}>
          {t}
        </text>
      ))}
    </svg>
  );
}

export default function MatricesAsTransformations() {
  return (
    <>
      <Lead>
        <p>
          You draw a letter on squared paper. Now you want it in italic, leaning to the right. Do you have to work out a new place for every single
          point, one by one?
        </p>
        <p>
          No. You write one small table of four numbers, called a <strong>matrix</strong>. It is a rule that moves every point at once. You will learn
          to read that rule at a glance.
        </p>
      </Lead>

      <BigIdea
        hook="A matrix moves space, and its columns tell you where the two unit arrows land."
        because="Every point is so many steps right plus so many steps up. After the move it is the same number of steps, along the moved arrows."
      >
        <SlantPicture />
      </BigIdea>

      <Section id="by-hand" title="Make a letter italic" eyebrow="Start here">
        <p>
          A place on squared paper is written (x, y). Here x is how far right it is, and y is how far up. Our slant rule is: move every point sideways
          by its own height. So new x = x + y, and new y = y.
        </p>
        <p>The point (2, 1) has height 1, so it slides 1 to the right. It goes to (3, 1).</p>
        <QuickCheck
          kind="predict"
          question="Where does the point (2, 3) go?"
          options={["(5, 3)", "(2, 5)", "(3, 3)", "(5, 5)"]}
          answer={0}
          explanation="To (5, 3). Its height is 3, so it slides 3 to the right: 2 + 3 = 5. Its height stays 3. Higher points slide further, and that is why the letter leans."
        />
        <p>Take a small square with sides of length 1. Move its four corners:</p>
        <CompareTable
          head={["Corner", "(0, 0)", "(1, 0)", "(0, 1)", "(1, 1)"]}
          rows={[["Goes to", "(0, 0)", "(1, 0)", "(1, 1)", "(2, 1)"]]}
          caption="The bottom stays where it is. The top slides right by 1."
        />
        <p>
          Now the short way. Watch only two arrows. One step right, (1, 0), has no height, so it stays. One step up, (0, 1), goes to (1, 1). The
          point (2, 1) is 2 of the first and 1 of the second. So it lands at 2 × (1, 0) + 1 × (1, 1) = (3, 1), the same answer.
        </p>
        <p>
          Write the two landing places side by side, each standing upright:{" "}
          <Tex>{String.raw`\begin{bmatrix} 1 & 1 \\ 0 & 1 \end{bmatrix}`}</Tex>. The upright lines are (1, 0) and (1, 1).
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["An arrow from (0, 0) to a point", "vector", "v"],
            ["The rule that moves every point", "transformation", "T"],
            ["The table of four numbers", "matrix", "A"],
            ["One upright line of the table", "column", "col 1, col 2"],
            ["One step right, one step up", "basis vectors (î, ĵ)", "e₁, e₂"],
            ["This particular slant", "shear", "–"],
          ]}
        />
        <p>Say î as “i-hat” and ĵ as “j-hat”. They are the same arrows as e₁ and e₂.</p>
      </Section>

      <Section id="grid" title="A matrix moves the whole plane" eyebrow="Basics">
        <p>
          Think of squared paper made of rubber that goes on for ever. That flat sheet is the <strong>plane</strong>. A 2×2 matrix (2 rows, 2 columns)
          takes each point of it and gives a new point. A rule like this, one input to one output, is called a <strong>function</strong>.
        </p>
        <p>
          The sheet can stretch, tilt, turn or flip. Grid lines stay straight, parallel and evenly spaced, and the point (0, 0), called the{" "}
          <strong>origin</strong>, stays put. Some matrices flatten the whole sheet onto a line or a point. Then some grid lines shrink to points.
        </p>
        <p>
          Press each button below. Watch where the blue and orange arrows go, and compare them with the columns. “det” says how many times bigger an
          area becomes. θ (“theta”) is the turning angle.
        </p>
        <GridTransform />
        <p>
          Press “Rotate 45°”. The first column is about (0.71, 0.71): exactly where î went. In symbols it is (cos 45°, sin 45°). Now press “Project”.
          The second column is (0, 0): ĵ was crushed to nothing, and so was everything along the y-axis (the up-down line through the origin).
        </p>
      </Section>

      <Section id="columns" title="Columns are where the basis vectors land" eyebrow="Core">
        <p>
          Every vector is a recipe: <Tex>{String.raw`\mathbf v = x\,\hat\imath + y\,\hat\jmath`}</Tex>, so many steps of each basis vector. A
          linear rule keeps the recipe: <Tex>{String.raw`A\mathbf v = x\,(A\hat\imath) + y\,(A\hat\jmath)`}</Tex>. So two landing places tell you
          where everything lands.
        </p>
        <Formula
          label="Matrix times vector = a mix of the columns"
          tex={String.raw`\begin{bmatrix} a & b \\ c & d \end{bmatrix}\begin{bmatrix} x \\ y \end{bmatrix} = x\begin{bmatrix} a \\ c \end{bmatrix} + y\begin{bmatrix} b \\ d \end{bmatrix} = \begin{bmatrix} ax + by \\ cx + dy \end{bmatrix}`}
          where={[
            [String.raw`(a, c)`, "column 1: where î = (1, 0) lands"],
            [String.raw`(b, d)`, "column 2: where ĵ = (0, 1) lands"],
            [String.raw`x,\ y`, "the recipe: how many of î and how many of ĵ"],
          ]}
        >
          <strong>In words:</strong> x copies of column 1 plus y copies of column 2. For the slant and the point (2, 1): 2 × (1, 0) + 1 × (1, 1) = (3,
          1). The right-hand side is the school rule “row times column”, and it gives the same numbers.
        </Formula>
        <p>
          Drag v on the left, or the column tips on the right. Watch the answer, Av (the matrix A applied to v), use the same recipe.
        </p>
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
              ĵ lands on the <strong>second column</strong>, (−1, 0). Reading the second row instead gives (1, 0), the classic slip. This matrix is a
              quarter turn to the left (counterclockwise, 90°): î goes up to (0, 1), ĵ goes left to (−1, 0).
            </>
          }
        />
        <p>The same reading works for other moves. Try them on the point (2, 1):</p>
        <ul>
          <li>
            <strong>Stretch sideways by 2</strong>: columns (2, 0) and (0, 1). So (2, 1) goes to (4, 1).
          </li>
          <li>
            <strong>Quarter turn to the left</strong>: columns (0, 1) and (−1, 0). So (2, 1) goes to (−1, 2).
          </li>
        </ul>
        <p>
          In the table, [[1, 2], [3, 4]] lists the rows. s₁, s₂ and k are any numbers you choose. “det” is short for{" "}
          <strong>determinant</strong>. A minus sign there means the picture is mirrored.
        </p>
        <CompareTable
          head={["The move", "Matrix", "What the columns say", "det"]}
          rows={[
            ["Turn by θ (rotation)", "[[cos θ, −sin θ], [sin θ, cos θ]]", "î → (cos θ, sin θ), ĵ → (−sin θ, cos θ)", "1"],
            ["Stretch (scale)", "[[s₁, 0], [0, s₂]]", "each axis stretched on its own", "s₁s₂"],
            ["Slant (shear)", "[[1, k], [0, 1]]", "î stays, ĵ slides to (k, 1)", "1"],
            ["Mirror (reflect across y-axis)", "[[−1, 0], [0, 1]]", "î flips to (−1, 0)", "−1"],
            ["Flatten (project onto x-axis)", "[[1, 0], [0, 0]]", "ĵ crushed to (0, 0)", "0"],
          ]}
          caption="det is the factor by which areas change. Its sign says whether the picture is flipped. The later lessons make this precise."
        />
      </Section>

      <Section id="linearity" title="What makes a rule linear" eyebrow="Core">
        <p>
          A matrix rule keeps sums and multiples. Add two arrows and then move, or move them and then add: you land in the same place. A rule like that
          is called <strong>linear</strong>. A rule is also called a <strong>map</strong>.
        </p>
        <Formula
          label="Linearity"
          tex={String.raw`T(\mathbf u + \mathbf v) = T(\mathbf u) + T(\mathbf v), \qquad T(c\,\mathbf u) = c\,T(\mathbf u)`}
          where={[
            [String.raw`T`, "the rule (the transformation)"],
            [String.raw`\mathbf u,\ \mathbf v`, "any two vectors"],
            [String.raw`c`, "any single number (a scalar)"],
          ]}
        >
          <strong>In words:</strong> with the slant, (2, 1) goes to (3, 1) and (0, 1) goes to (1, 1). Their sum (2, 2) goes to (4, 2), which is (3, 1)
          + (1, 1). Double (2, 1) to (4, 2) and it lands on (6, 2), double of (3, 1).
        </Formula>
        <p>
          Put c = 0 in the second rule. You see that a linear map must send 0 (the zero vector) to 0. Also, matrices and linear maps are the same
          thing. Every matrix gives a linear map. Every linear map from <Tex>{String.raw`\mathbb R^n`}</Tex> (lists of n numbers) to{" "}
          <Tex>{String.raw`\mathbb R^m`}</Tex> is multiplication by some m×n matrix.
        </p>
        <p>Pick a rule below and move the slider. Watch which of the three checks fail.</p>
        <LinearOrNot />
        <Callout kind="note" title="Going deeper: shifts, affine maps and homogeneous coordinates">
          <p>
            A shift (<strong>translation</strong>) adds the same vector b to every point:{" "}
            <Tex>{String.raw`\mathbf x \mapsto \mathbf x + \mathbf b`}</Tex>, where ↦ means “goes to”. It moves the origin, so it is not linear. A
            linear map followed by a shift is called <strong>affine</strong>.
          </p>
          <p>Graphics libraries still fit it into a matrix, by adding a 1 to every point:</p>
          <p>
            <Tex>{String.raw`\begin{bmatrix} x' \\ y' \\ 1 \end{bmatrix} = \begin{bmatrix} a & b & t_x \\ c & d & t_y \\ 0 & 0 & 1 \end{bmatrix}\begin{bmatrix} x \\ y \\ 1 \end{bmatrix}`}</Tex>
          </p>
          <p>
            Here (x′, y′) is the new point and t<sub>x</sub>, t<sub>y</sub> are the shift. <strong>In words:</strong> slant (2, 1), then shift 3 right:
            you get (6, 1). In 3-D this is a shear, which is linear, so chaining moves is plain matrix multiplication. The name is{" "}
            <strong>homogeneous coordinates</strong>.
          </p>
        </Callout>
      </Section>

      <Section id="practice" title="Practice: read a matrix at a glance" eyebrow="See it">
        <p>
          There are eight targets, from easy to sneaky. Don&apos;t guess the four numbers. Decide where î must go, then where ĵ must go. The matrix
          then writes itself.
        </p>
        <MatchTheMatrix />
      </Section>

      <Section id="in-ml" title="Matrices in machine learning" eyebrow="In practice">
        <p>
          A neural network is built from layers. A plain (<strong>dense</strong>) layer computes{" "}
          <Tex>{String.raw`\mathbf y = W\mathbf x + \mathbf b`}</Tex> with <Tex>{String.raw`W \in \mathbb R^{m\times n}`}</Tex>. It turns n input
          numbers x into m output numbers y: multiply by the learned matrix W, then add the shift b. With the slant as W, input (2, 1) and b = (3,
          0), you get (6, 1).
        </p>
        <p>
          The column picture still holds. W has one column for each input number (a <strong>feature</strong>). That column says where the feature&apos;s unit arrow (1 in its own
          place, 0 elsewhere) lands among the outputs.
        </p>
        <p>
          A matrix need not be square. A 3×2 matrix lays the flat plane into 3-D space, as a tilted sheet if its two columns point different ways. A
          2×3 matrix squashes 3-D space down into a plane, so some direction must be crushed to zero.
        </p>
        <p>
          Between layers, networks usually put a bending step called an <strong>activation function</strong>. See what happens without it.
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
              A linear map followed by a linear map is linear: W₃(W₂(W₁x)) = (W₃W₂W₁)x. Depth adds nothing without a bend between the layers. A narrow
              middle layer can even lower the <strong>rank</strong> (the number of directions that survive).
            </>
          }
        />
        <Callout kind="note" title="Going deeper: a narrow middle layer">
          <p>
            A linear <strong>autoencoder</strong> squeezes data through a narrow layer and tries to rebuild it. Trained on squared error, its best
            answer keeps the same directions as <Link href="/linear-algebra/pca" className="text-indigo-700 underline">PCA</Link> (the directions in
            which the data spreads most).
          </p>
        </Callout>
        <p>
          In maths a vector stands upright and you write Ax. In data tables each point is usually a <strong>row</strong>. So you multiply from the
          other side, by the <strong>transpose</strong> <Tex>{String.raw`A^\top`}</Tex> (rows turned into columns). The code uses the slant.
        </p>
        <CodeBlock
          title="Transforming a batch of points"
          code={`import numpy as np

A = np.array([[1.0, 1.0],     # slant: column 1 = where î lands,
              [0.0, 1.0]])    #        column 2 = where ĵ lands

v = np.array([2.0, 1.0])
print(A @ v)                          # the point (2, 1) moved
print(2 * A[:, 0] + 1 * A[:, 1])      # the same, as a mix of columns

corners = np.array([[0, 0], [1, 0], [0, 1], [1, 1]])   # one point per ROW
print(corners @ A.T)                  # moves every row

X = np.random.default_rng(0).standard_normal((1000, 2))
Y = X @ A.T                           # 1000 points in one go
print(Y.shape, np.allclose(Y, (A @ X.T).T))`}
          highlightLines={[10, 11]}
          output={`[3. 1.]
[3. 1.]
[[0. 0.]
 [1. 0.]
 [1. 1.]
 [2. 1.]]
(1000, 2) True`}
        />
        <Trap
          title="“my points are rows, so X @ A applies A to them”"
          wrong="X @ A on the point (2, 1) with the slant gives (2, 3)."
          right="X @ A.T gives (3, 1), the true answer."
          why="X @ A silently uses the transpose of A. For a turn, that turns the wrong way. When A is square the shapes still fit, so no error appears."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What do the columns of a matrix tell you?", back: "Where the unit arrows land. Column 1 is where (1, 0) goes, column 2 is where (0, 1) goes." },
            { front: "Matrix times (x, y)?", back: "x × column 1 + y × column 2.\nSlant and (2, 1): 2 × (1, 0) + 1 × (1, 1) = (3, 1)." },
            { front: "The two rules for a linear map T?", back: "T(u + v) = T(u) + T(v)\nT(c × u) = c × T(u)\nSo T(0) = 0." },
            { front: "Why do two landing places fix the whole map?", back: "Every point is x steps of (1, 0) plus y steps of (0, 1). A linear map keeps that recipe and uses the landed arrows." },
            { front: "Why do stacked linear layers add no power?", back: "A linear map after a linear map is one linear map, W₂W₁. You need a bend (an activation function) between layers." },
            { front: "Is f(x) = Wx + b linear when b ≠ 0?", back: "No. It is affine: linear plus a shift. It sends 0 to b, not to 0." },
            { front: "Points stored as rows. Is the answer X @ A?", back: "No, it is X @ A.T. X @ A applies the transpose, and a square A raises no shape error." },
            { front: "Columns (3, 1) and (1, 2). Where does (1, 2) go?", back: "1 × (3, 1) + 2 × (1, 2) = (5, 5)." },
          ]}
        />
        <Connections
          items={[
            { href: "/linear-algebra/matrix-multiplication", title: "Matrix multiplication", why: "Doing one move and then another, written as a single matrix." },
            { href: "/linear-algebra/determinant-inverse-rank", title: "Determinant, inverse, rank", why: "How much areas grow, and when a move can be undone." },
            { href: "/deep-learning/neural-networks", title: "Neural networks", why: "Matrix moves with a bend after each one." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Matrix = linear map", body: "A moves every vector. Lines stay straight, parallel and evenly spaced (unless flattened). 0 stays at 0." },
            { title: "Read the columns", body: "Column j is where the j-th basis vector lands. Av = the sum (Σ) of xⱼ × column j, where xⱼ is the j-th number of v." },
            { title: "Linearity", body: "T(u + v) = T(u) + T(v) and T(cu) = cT(u). Shifts are affine, not linear." },
            { title: "Common moves", body: "Turn (columns of length 1 at right angles, det 1), slant (det 1), stretch (diagonal matrix), mirror (det −1), projection (det 0)." },
            { title: "Changing dimension", body: "An m×n matrix takes n numbers to m numbers (ℝⁿ → ℝᵐ). A wide matrix must crush some direction to 0." },
            { title: "Deep linear nets", body: "W₃W₂W₁ is one matrix. Without bends between layers, depth adds nothing new." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does the first column of a 2×2 matrix tell you?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it says where one step to the right lands.
                </p>
                <p>
                  The first basis vector î = (1, 0) goes to <Tex>{String.raw`A\mathbf e_1`}</Tex>, which is column 1. Every vector is a mix of the
                  basis vectors, so the columns decide the whole map: <Tex>{String.raw`A(x, y) = x\cdot\text{col}_1 + y\cdot\text{col}_2`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Write down the matrix that rotates the plane by θ counterclockwise.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> find where the two unit arrows go, and write those as columns.
                </p>
                <p>
                  î turns to (cos θ, sin θ) and ĵ turns to (−sin θ, cos θ). So{" "}
                  <Tex>{String.raw`R_\theta = \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix}`}</Tex>. For 90° that
                  is [[0, −1], [1, 0]].
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is f(x) = Wx + b a linear function?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> not if b is non-zero, because the origin moves.
                </p>
                <p>
                  f(0) = b ≠ 0, and f(u + v) = W(u + v) + b ≠ f(u) + f(v). It is affine (linear plus a shift). You can make it linear in one more
                  dimension with homogeneous coordinates: add a 1 to the end of x and put b as an extra column of W.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why do neural networks need nonlinear activation functions?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> without them, the whole stack of layers acts like one layer.
                </p>
                <p>
                  Linear (or affine) maps in a row give a linear (or affine) map:{" "}
                  <Tex>{String.raw`W_2(W_1\mathbf x + \mathbf b_1) + \mathbf b_2 = (W_2W_1)\mathbf x + (W_2\mathbf b_1 + \mathbf b_2)`}</Tex>. A
                  deep linear network can do nothing that a single layer can&apos;t. Bends such as ReLU (negative numbers become 0) let each layer bend space, so the stack
                  can draw bent borders between classes.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "You have 10,000 2-D points in an array X of shape (10000, 2). How do you rotate all of them by 30°?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> build the turn matrix R and compute <code>X @ R.T</code>.
                </p>
                <p>
                  Use θ = π/6 (30°). Rows are points, so each row x becomes <Tex>{String.raw`(R\mathbf x)^\top = \mathbf x^\top R^\top`}</Tex>. It
                  is one array multiplication with no Python loop, and the work grows in step with the number of points, O(n). <code>X @ R</code> would
                  turn by −30°, because <Tex>{String.raw`R^\top = R_{-\theta}`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What does a 2×3 matrix do geometrically? And a 3×2 matrix?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a 2×3 matrix flattens 3-D into 2-D, and a 3×2 matrix places 2-D inside 3-D.
                </p>
                <p>
                  A 2×3 matrix maps <Tex>{String.raw`\mathbb R^3 \to \mathbb R^2`}</Tex>. Its three columns are where the three basis vectors land,
                  all in one plane. Three vectors in a plane are never independent. So at least one direction in 3-D is crushed to 0, and the map
                  can&apos;t be undone. The crushed directions are the <strong>null space</strong>.
                </p>
                <p>
                  A 3×2 matrix maps <Tex>{String.raw`\mathbb R^2 \to \mathbb R^3`}</Tex>: it lays the plane into space as a flat sheet through the
                  origin. If the columns are parallel you get a line (or only the origin, if both are zero). So most of{" "}
                  <Tex>{String.raw`\mathbb R^3`}</Tex> is never reached. The determinant lesson returns to this.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Show that a rotation matrix preserves lengths. Why do numerical people love orthogonal matrices?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> turning never stretches, so it never blows up small errors.
                </p>
                <p>
                  A turn has <strong>orthonormal</strong> columns: each of length 1, at right angles. So <Tex>{String.raw`R^\top R = I`}</Tex>, where I
                  is the identity (the matrix that changes nothing). Then{" "}
                  <Tex>{String.raw`\|R\mathbf x\|^2 = \mathbf x^\top R^\top R\,\mathbf x = \|\mathbf x\|^2`}</Tex>, where ‖x‖ is the length of x.
                  Angles are kept the same way.
                </p>
                <p>
                  Any square matrix with <Tex>{String.raw`Q^\top Q = I`}</Tex> (turns and mirrors) is <strong>orthogonal</strong>. Its inverse, the
                  undo matrix, is its transpose. Its determinant is ±1. Its condition number (how much it can magnify relative errors) is 1. That is
                  why the QR and SVD methods are built around them.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
