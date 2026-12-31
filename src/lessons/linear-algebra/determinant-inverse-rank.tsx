import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DeterminantArea, GaussianElimination, InverseUndo, RankNullSpace } from "./widgets/determinant-inverse-rank";

/** The bills drawn as lines. */
function TwoBillsPicture() {
  return (
    <svg
      viewBox="0 0 260 156"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Bills as lines: crossing at tea 10, samosa 20, or lying on one line"
    >
      <path d="M10 30L70 130" stroke="#4f46e5" strokeWidth={2.5} />
      <path d="M10 72L100 97" stroke="#ea580c" strokeWidth={2.5} />
      <circle cx={40} cy={80} r={5} />
      <path d="M142 14V150" stroke="#d4d4d8" />
      <path d="M160 30L220 130" stroke="#4f46e5" strokeWidth={7} />
      <path d="M160 30L220 130" stroke="#ea580c" strokeWidth={3} strokeDasharray="7 7" />
      <text x={14} y={24} fontSize={10}>bill 1</text>
      <text x={82} y={110} fontSize={10}>bill 2</text>
      <text x={42} y={66} fontSize={10}>tea 10, samosa 20</text>
      <text x={188} y={52} fontSize={10}>same line</text>
      <text x={14} y={147} fontSize={11}>one answer</text>
      <text x={154} y={147} fontSize={11}>no single answer</text>
    </svg>
  );
}

export default function DeterminantInverseRank() {
  return (
    <>
      <Lead>
        <p>
          A tea stall lost its price list. You still have two bills. 2 teas and 1 samosa cost ₹40. 1 tea and 3 samosas cost ₹70. Can you find
          both prices?
        </p>
        <p>
          What if the second bill only doubled the first? Three tools spot this: determinant, inverse and rank. All ask one question:{" "}
          <strong>was any information lost?</strong>
        </p>
      </Lead>

      <BigIdea
        hook="A matrix that squashes the plane flat loses information, and nothing can bring it back."
        because="If two bills say the same thing, many price pairs fit both. You cannot tell which pair was the real one."
      >
        <TwoBillsPicture />
      </BigIdea>

      <Section id="by-hand" title="Two bills, two prices" eyebrow="Start here">
        <CompareTable
          head={["", "Teas", "Samosas", "Total"]}
          rows={[
            ["Bill 1", "2", "1", "₹40"],
            ["Bill 2", "1", "3", "₹70"],
          ]}
        />
        <StepsList
          items={[
            { title: "Take bill 1 three times", body: "6 teas and 3 samosas cost ₹120." },
            { title: "Take away bill 2", body: "The 3 samosas cancel. 5 teas cost 120 − 70 = ₹50." },
            { title: "Find the tea", body: "One tea costs 50 ÷ 5 = ₹10." },
            { title: "Find the samosa", body: "Bill 1 says 2 × 10 + samosa = 40. So a samosa costs ₹20." },
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Now the second bill says 4 teas and 2 samosas for ₹80 instead. Can you still find both prices?"
          options={[
            "Yes: tea ₹10 and samosa ₹20",
            "No: the second bill tells you nothing new",
            "Yes, but only with a computer",
            "No: the two bills contradict each other",
          ]}
          answer={1}
          explanation="It is bill 1 doubled. Tea ₹10, samosa ₹20 fits. So does tea ₹15, samosa ₹10. Two bills, one piece of news."
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The counts 2, 1 and 1, 3, in a table", "matrix (a table of numbers)", "A"],
            ["The two prices you want", "unknown vector (a list of numbers)", "x"],
            ["Counts × prices = totals 40 and 70", "linear system", "Ax = b"],
            ["The 5 in “5 teas cost ₹50”", "determinant", "det A"],
            ["The rule that turns totals back into prices", "inverse", "A⁻¹"],
            ["How many bills really say something new", "rank", "rank A"],
            ["A price change that no bill can notice", "a vector in the null space", "Ax = 0"],
          ]}
        />
        <p>Here det A = 2 × 3 − 1 × 1 = 5. It is not 0: one answer, rank 2. The useless pair has det 2 × 2 − 1 × 4 = 0, rank 1.</p>
      </Section>

      <Section id="determinant" title="The determinant measures area" eyebrow="Basics">
        <p>
          A matrix is also a rule that moves every point of a flat sheet (the plane). Picture a square with sides of length 1. One side is an
          arrow pointing right, the other an arrow pointing up. The columns of the matrix say where these two arrows land.
        </p>
        <p>
          The bill matrix sends them to (2, 1) and (1, 3). The square becomes a slanted box (a parallelogram) with area 5. That number is the{" "}
          <strong>determinant</strong>: how many times bigger every area becomes. A minus sign means the sheet was also flipped over, like a
          mirror image.
        </p>
        <Formula
          label="2×2 determinant"
          tex={String.raw`\det\begin{bmatrix} a & b \\ c & d \end{bmatrix} = ad - bc`}
          where={[
            [String.raw`a,\ b,\ c,\ d`, "the four numbers in the table, row by row"],
            [String.raw`\det`, "short for determinant"],
            [String.raw`|\det A|`, "the size without the sign: how much areas grow (volumes in 3-D)"],
            [String.raw`\operatorname{sign}(\det A)`, "+ means not flipped, − means mirrored"],
          ]}
        >
          <strong>In words:</strong> multiply one diagonal, then take away the other. For the bills: 2 × 3 − 1 × 1 = 5.
        </Formula>
        <p>Drag the arrow tips, then press Collapse.</p>
        <DeterminantArea />
        <p>
          Here are the main rules. A and B are square matrices (as many rows as columns). AB means: do B first, then A.
        </p>
        <CompareTable
          head={["Rule", "Why, in pictures"]}
          rows={[
            ["det(AB) = det(A) det(B)", "B scales areas first, then A scales them again"],
            ["det(A⁻¹) = 1 / det(A)", "Undoing A must undo its area change"],
            ["det(kA) = kⁿ det(A), size n×n", "Each of the n directions is stretched k times"],
            ["det(Aᵀ) = det(A)", "Aᵀ swaps rows and columns. The box keeps its volume"],
            ["Swapping two rows flips the sign", "Swapping two axes is a mirror"],
            ["Triangular: multiply the diagonal", "With zeros on one side of the diagonal, only the diagonal changes area"],
            ["det(A) = product of eigenvalues", "An eigenvalue is the stretch of an arrow that keeps its line"],
          ]}
        />
        <QuickCheck
          question="A is a 3×3 matrix with det(A) = 2. What is det(2A)?"
          options={["4", "8", "16", "2"]}
          answer={2}
          explanation={
            <>
              2A doubles all three directions, so volumes grow 2 × 2 × 2 = 8 times. So <Tex>{String.raw`\det(2A) = 2^3 \det A = 16`}</Tex>.
              Doubling the determinant once, to get 4, is the common slip.
            </>
          }
        />
      </Section>

      <Section id="inverse" title="The inverse undoes the move" eyebrow="Core">
        <p>
          The bill matrix turns prices (10, 20) into totals (40, 70). You want the way back: from totals to prices. The matrix that does this is
          the <strong>inverse</strong>, written A⁻¹. It satisfies <Tex>{String.raw`A^{-1}A = AA^{-1} = I`}</Tex>. Here I is the{" "}
          <strong>identity</strong>, which changes nothing.
        </p>
        <Formula
          label="2×2 inverse"
          tex={String.raw`\begin{bmatrix} a & b \\ c & d \end{bmatrix}^{-1} = \frac{1}{ad - bc}\begin{bmatrix} d & -b \\ -c & a \end{bmatrix}`}
          where={[
            [String.raw`a,\ b,\ c,\ d`, "the four numbers of the matrix"],
            [String.raw`{}^{-1}`, "read “inverse”: the matrix that undoes it"],
            [String.raw`ad - bc`, "the determinant"],
          ]}
        >
          <strong>In words:</strong> swap a and d, change the signs of b and c, divide by the determinant. For the bills that is{" "}
          <Tex>{String.raw`\tfrac{1}{5}\begin{bmatrix} 3 & -1 \\ -1 & 2 \end{bmatrix} = \begin{bmatrix} 0.6 & -0.2 \\ -0.2 & 0.4 \end{bmatrix}`}</Tex>.
          Tea = 0.6 × 40 − 0.2 × 70 = 10. Samosa = −0.2 × 40 + 0.4 × 70 = 20.
        </Formula>
        <p>You cannot divide by 0, so det = 0 means no inverse. Press “Do, then undo”, then try Singular.</p>
        <InverseUndo />
        <p>For a square n×n matrix A, these six lines say the same thing. If one is true, all are true.</p>
        <StepsList
          items={[
            { title: "A is invertible", body: "A⁻¹ exists." },
            { title: "det A ≠ 0", body: "No direction is flattened. Volume survives." },
            {
              title: "The columns are linearly independent",
              body: "No column can be built from the others. So they reach every list of n numbers (that set is written ℝⁿ). Rank A = n.",
            },
            { title: "The null space is {0}", body: "Ax = 0 only when x = 0. Nothing else is squashed to zero." },
            { title: "Ax = b has one answer for every b", body: "x = A⁻¹b." },
            { title: "0 is not an eigenvalue", body: "det A is all the eigenvalues multiplied, so none of them can be 0." },
          ]}
        />
        <Trap
          title="“a tiny determinant means the matrix is nearly broken”"
          wrong="0.1 times the 10×10 identity has det = 10⁻¹⁰, so it is almost impossible to invert."
          right="It shrinks every direction equally. Its inverse is 10 times the identity: perfectly safe."
          why="The determinant changes with the units you use. To judge the danger, compare the strongest stretch with the weakest one."
        />
        <p>
          The real danger is a <em>nearly</em> flat matrix. Take 2 teas + 1 samosa = ₹40 and 2 teas + 1.001 samosas = ₹40.02: tea ₹10, samosa ₹20.
          Change ₹40.02 to ₹40: tea ₹20, samosa ₹0. Two paise did that.
        </p>
        <Callout kind="note" title="Going deeper: nearly singular matrices in regression">
          <p>
            <strong>Singular</strong> means “has no inverse”. Regression (fitting a formula to data) needs <Tex>{String.raw`X^\top X`}</Tex>, where
            X is the data table and <Tex>{String.raw`{}^\top`}</Tex> turns rows into columns. Two almost equal input columns (features) make it
            nearly singular, and the fitted weights explode.
          </p>
          <p>
            Measure this with the <strong>condition number</strong>: strongest stretch ÷ weakest stretch (largest ÷ smallest singular value). The
            fix is <strong>ridge regularization</strong>, <Tex>{String.raw`X^\top X + \lambda I`}</Tex>, with a small λ (“lambda”) above 0. Every
            eigenvalue is then at least λ, so an inverse exists.
          </p>
        </Callout>
      </Section>

      <Section id="rank" title="Rank, column space and null space" eyebrow="Core">
        <p>
          In the useless pair, the second total is always double the first. So all possible pairs of totals lie on one line.
        </p>
        <p>
          All the outputs Ax that a matrix can produce are its <strong>column space</strong>. It is everything you can build by scaling and adding
          the columns (their <strong>span</strong>). Its number of directions (its <strong>dimension</strong>) is the <strong>rank</strong>. Here
          the rank is 1.
        </p>
        <p>
          Now raise the tea price by ₹1 and lower the samosa price by ₹2. Neither bill changes: 2 × 1 − 2 = 0 and 4 × 1 − 2 × 2 = 0. All such
          unseen changes form the <strong>null space</strong>: every input that is sent to zero,{" "}
          <Tex>{String.raw`\{\mathbf x : A\mathbf x = \mathbf 0\}`}</Tex>.
        </p>
        <Formula
          label="Rank–nullity theorem"
          tex={String.raw`\operatorname{rank}(A) + \dim\operatorname{null}(A) = n \quad\text{for } A \in \mathbb R^{m\times n}`}
          where={[
            [String.raw`\operatorname{rank}(A)`, "how many directions come out"],
            [String.raw`\dim\operatorname{null}(A)`, "how many directions are squashed to zero (the nullity)"],
            [String.raw`A \in \mathbb R^{m\times n}`, "A has m rows and n columns"],
          ]}
        >
          <strong>In words:</strong> each input direction either survives or is lost. The useless pair has 2 prices: 1 direction survives and 1 is
          lost, so 1 + 1 = 2.
        </Formula>
        <p>
          Rows and columns have the same rank, so <Tex>{String.raw`\operatorname{rank}(A) \le \min(m, n)`}</Tex>: 1,000 rows and 3 columns give at
          most 3.
        </p>
        <p>In Rank 1, drag x along the dashed red line. Does Ax move?</p>
        <RankNullSpace />
        <QuickCheck
          question="To fit a formula, X has 1,000 rows and four columns: all 1s, height in cm, height in inches, weight. What goes wrong?"
          options={[
            "Nothing: 1,000 rows is plenty of data",
            "rank(X) = 3, not 4, so XᵀX has no inverse and the weights are not unique",
            "The column of 1s must be removed to get full rank",
            "rank(X) = 1000, so the model overfits",
          ]}
          answer={1}
          explanation={
            <>
              Height in inches is height in cm ÷ 2.54. One column repeats another, so the rank is 3. The null space holds (0, 1, −2.54, 0). Add any
              multiple of it to the weights and no prediction changes. Drop one height column, or use ridge.
            </>
          }
        />
      </Section>

      <Section id="elimination" title="Solving Ax = b by elimination" eyebrow="Advanced">
        <p>
          With the bills, you made one unknown disappear. A computer takes half of bill 1 from bill 2. That leaves 2.5 samosas = ₹50, so a samosa
          is ₹20. Then it finds the tea.
        </p>
        <p>
          This is <strong>Gaussian elimination</strong>: remove unknowns until the equations form a staircase, then solve from the bottom up
          (back-substitution). Each step can be undone, so the answers never change. Step through it below.
        </p>
        <GaussianElimination />
        <Callout kind="note" title="Going deeper: LU and pivoting">
          <p>
            For n unknowns the first pass costs about <Tex>{String.raw`\tfrac{2}{3}n^3`}</Tex> arithmetic steps. It really splits A into two
            triangular tables, <Tex>{String.raw`A = LU`}</Tex> (lower and upper), plus a record of any row swaps. After that, each new b costs only
            about n² steps, written <Tex>{String.raw`O(n^2)`}</Tex>.
          </p>
          <p>
            The <strong>pivot</strong> is the number you use to clear the ones below it. Real solvers use <strong>partial pivoting</strong>: they
            swap up the row with the largest pivot (ignoring the sign). Dividing by a tiny number would blow up rounding errors.
          </p>
        </Callout>
        <CodeBlock
          title="Solve, don't invert"
          code={`import numpy as np
import scipy.linalg as sla

bills = np.array([[2., 1.], [1., 3.]])
totals = np.array([40., 70.])
print(np.linalg.solve(bills, totals).round(2))   # tea, samosa
print(np.linalg.det(bills).round(2))
print(np.linalg.matrix_rank([[2, 1], [4, 2]]))   # the useless pair

A = np.array([[2., 1., -1.], [-3., -1., 2.], [-2., 1., 2.]])
b = np.array([8., -11., -3.])

x = np.linalg.solve(A, b)        # LU with partial pivoting
x_bad = np.linalg.inv(A) @ b     # same answer here, but slower and less accurate
print(x.round(2), x_bad.round(2))

print(np.linalg.det(A).round(2))
print(np.linalg.matrix_rank(A))
print(np.linalg.cond(A).round(1))  # condition number

lu, piv = sla.lu_factor(A)       # factor once ...
print(sla.lu_solve((lu, piv), b).round(2))   # ... then solve for many b cheaply`}
          output={`[10. 20.]
5.0
1
[ 2.  3. -1.] [ 2.  3. -1.]
-1.0
3
44.7
[ 2.  3. -1.]`}
          highlightLines={[13]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Determinant of [[a, b], [c, d]], and what it measures?", back: "ad − bc. How many times areas grow. A minus sign means a mirror flip." },
            { front: "Inverse of a 2×2 matrix?", back: "Swap a and d, change the signs of b and c, divide by ad − bc. No inverse if that is 0." },
            { front: "Rank–nullity rule?", back: "rank + nullity = number of columns. Directions that survive plus directions squashed to zero." },
            { front: "Why is there no inverse when det = 0?", back: "Different inputs land on the same output. Nothing can tell which one you started from." },
            { front: "Why solve Ax = b without building A⁻¹?", back: "Less work, and usually less rounding error." },
            { front: "A tiny determinant: is the matrix nearly singular?", back: "Not necessarily. 0.1 × the 10×10 identity has det 10⁻¹⁰ and is perfectly safe. Check the condition number." },
            { front: "A is 3×3 with det 2. Is det(2A) equal to 4?", back: "No. All three directions double: 2³ × 2 = 16." },
            { front: "2 teas + 1 samosa = ₹40, 1 tea + 3 samosas = ₹70. det? prices?", back: "det = 2 × 3 − 1 × 1 = 5. Tea ₹10, samosa ₹20." },
          ]}
        />
        <Connections
          items={[
            { href: "/linear-algebra/matrices-as-transformations", title: "Matrices as transformations", why: "Where the columns land, and how a matrix moves the plane." },
            { href: "/linear-algebra/eigenvalues-eigenvectors", title: "Eigenvalues and eigenvectors", why: "Their product is the determinant." },
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "Needs independent columns to give one set of weights." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Determinant", body: "Signed growth of area or volume. 2×2: ad − bc. Zero: flattened." },
            { title: "Products", body: "det(AB) = det A · det B, det(kA) = kⁿ det A, det(A⁻¹) = 1/det A." },
            { title: "Inverse", body: "Only when det ≠ 0. (AB)⁻¹ = B⁻¹A⁻¹ (undo in reverse order)." },
            { title: "Rank", body: "Independent columns = dimension of the column space = number of pivots." },
            { title: "Rank–nullity", body: "rank + nullity = number of columns." },
            { title: "In practice", body: "np.linalg.solve, not inv. Check the condition number. Ridge helps." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does it mean when a matrix has determinant 0?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the matrix flattens space, so information is lost.
                </p>
                <p>
                  The unit square or cube maps to something with zero area or volume. The columns are linearly dependent, so the rank is below n.
                  Some nonzero x has Ax = 0, so 0 is an eigenvalue. There is no inverse, and Ax = b has no answer or infinitely many.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Invert the matrix [[4, 7], [2, 6]].",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the inverse is [[0.6, −0.7], [−0.2, 0.4]].
                </p>
                <p>
                  det = 4·6 − 7·2 = 10. Swap the diagonal, change the other two signs, divide by 10:{" "}
                  <Tex>{String.raw`\frac{1}{10}\begin{bmatrix} 6 & -7 \\ -2 & 4\end{bmatrix} = \begin{bmatrix} 0.6 & -0.7 \\ -0.2 & 0.4\end{bmatrix}`}</Tex>.
                  Check one entry: 4·0.6 + 7·(−0.2) = 2.4 − 1.4 = 1.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why shouldn't you compute A⁻¹ to solve Ax = b?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is more work and usually less accurate.
                </p>
                <p>
                  Forming the inverse costs about three times an LU factorization. Then you still multiply by b, which adds rounding error.{" "}
                  <code>np.linalg.solve</code> factors A = PLU (P records row swaps) and solves two triangular systems. For a non-square or
                  rank-deficient A, use <code>lstsq</code> (least squares, the closest fit). Even “A⁻¹B” should be one solve with many right-hand
                  sides.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When is XᵀX not invertible in linear regression, and what do you do about it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when some column of X can be built from the others.
                </p>
                <p>
                  Causes: copied features (cm and inches). The dummy-variable trap (a 0/1 column for all k categories, plus 1s). More features p
                  than samples n, so rank ≤ n &lt; p. The weights are then not unique.
                </p>
                <p>
                  Fixes: drop extra columns, use k − 1 dummies, or take the pseudo-inverse (it picks the smallest weights). Or add ridge:{" "}
                  <Tex>{String.raw`X^\top X + \lambda I`}</Tex> is positive definite (all eigenvalues above 0) for any λ &gt; 0.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is the rank of a matrix, and how would you compute it numerically?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is the number of columns that really add something new.
                </p>
                <p>
                  It equals the number of independent rows. By hand, count the pivots. A computer rarely gets exact zeros. So it takes the SVD (singular value decomposition), which lists how strongly A stretches each
                  direction. It counts the singular values above a cut-off like{" "}
                  <Tex>{String.raw`\sigma_{\max}\cdot\max(m,n)\cdot\varepsilon_{\text{machine}}`}</Tex> (largest value × larger size × rounding
                  step). <code>np.linalg.matrix_rank</code> does this.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A is 3×5. What can you say about the solutions of Ax = 0 and of Ax = b?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> Ax = 0 has infinitely many, and Ax = b has none or infinitely many.
                </p>
                <p>
                  rank(A) ≤ 3, so by rank–nullity the null space has dimension at least 5 − 3 = 2. For Ax = b, suppose b is in the column space.
                  Then one solution plus anything from the null space also works. Otherwise there is none. Never exactly one.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A matrix has a tiny determinant. Is it close to singular?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> not necessarily, because the determinant depends on scale.
                </p>
                <p>
                  <Tex>{String.raw`0.1 I_{10}`}</Tex> and <Tex>{String.raw`\begin{bmatrix} 1 & 1 \\ 1 & 1+10^{-10}\end{bmatrix}`}</Tex> both have det
                  10⁻¹⁰. The first is safe, the second nearly singular.
                </p>
                <p>
                  Use the condition number <Tex>{String.raw`\kappa = \sigma_{\max}/\sigma_{\min}`}</Tex> (kappa: largest over smallest singular
                  value). Or compare <Tex>{String.raw`\sigma_{\min}`}</Tex>, the distance to the nearest singular matrix, with{" "}
                  <Tex>{String.raw`\|A\|`}</Tex>, the size of A.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
