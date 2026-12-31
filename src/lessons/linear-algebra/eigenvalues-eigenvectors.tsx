import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CharPolyLab, EigenHunt, EigenSweep, PowerIteration } from "./widgets/eigenvalues-eigenvectors";

/** Two arrows before (grey) and after the pull: (1, 0) turns, (1, 1) stays on its line. 1 step = 40 px. */
function PullPicture() {
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Grey arrows before the pull and coloured arrows after it. The flat arrow turns upwards. The slanted arrow stays on its line and becomes three times as long"
    >
      <line x1={40} y1={150} x2={80} y2={150} stroke="#a1a1aa" strokeWidth={8} />
      <line x1={40} y1={150} x2={80} y2={110} stroke="#a1a1aa" strokeWidth={8} />
      <line x1={40} y1={150} x2={115} y2={113} stroke="#ea580c" strokeWidth={2.5} />
      <polygon points="120,110 109,111 113,120" fill="#ea580c" />
      <line x1={40} y1={150} x2={156} y2={34} stroke="#4f46e5" strokeWidth={3} />
      <polygon points="160,30 149,34 156,41" fill="#4f46e5" />
      <circle cx={40} cy={150} r={3} fill="#18181b" />
      <text x={60} y={170} fontSize={11} textAnchor="middle" fill="#52525b">
        (1, 0) before
      </text>
      <text x={126} y={112} fontSize={11} fill="#c2410c">
        after: (2, 1)
      </text>
      <text x={126} y={126} fontSize={11} fill="#c2410c">
        it turned
      </text>
      <text x={70} y={104} fontSize={11} textAnchor="end" fill="#52525b">
        (1, 1)
      </text>
      <text x={146} y={24} fontSize={11} textAnchor="end" fill="#4338ca">
        after: (3, 3)
      </text>
      <text x={140} y={62} fontSize={11} fill="#4338ca">
        same line,
      </text>
      <text x={140} y={76} fontSize={11} fill="#4338ca">
        3 times longer
      </text>
      <text x={234} y={170} fontSize={10} textAnchor="end" fill="#52525b">
        grey = before
      </text>
    </svg>
  );
}

export default function EigenvaluesEigenvectors() {
  return (
    <>
      <Lead>
        <p>
          Draw arrows on a rubber sheet, all starting at the middle. Now pull the sheet. Most arrows swing to a new direction. Is there any arrow that
          does not turn at all?
        </p>
        <p>
          Often there is. Such an arrow only gets longer, shorter or flipped. Find these special arrows and you can tell what the pull does, even after
          a hundred pulls in a row. The same idea helps to rank web pages and to shrink big data tables.
        </p>
      </Lead>

      <BigIdea
        hook="Some arrows do not turn when the sheet is pulled. They only change length. Find them, and the whole pull becomes plain multiplying."
        because="Often every other arrow can be built from these special ones. Then you stretch each part by its own number and add the parts back."
      >
        <PullPicture />
      </BigIdea>

      <Section id="by-hand" title="Pull the sheet and watch five arrows" eyebrow="Start here">
        <p>
          An arrow (x, y) goes x steps right and y steps up from the middle. Our pull moves its tip by one rule:{" "}
          <strong>new x = 2x + y</strong> and <strong>new y = x + 2y</strong>.
        </p>
        <p>
          Try the arrow (1, 0). New x = 2 and new y = 1, so it becomes (2, 1). It turned. Now try (1, 1). New x = 3 and new y = 3. It points the same
          way as before, and it is 3 times as long.
        </p>
        <QuickCheck
          kind="predict"
          question="What happens to the arrow (1, −1), which points right and down?"
          options={["It turns", "It keeps its direction and its length", "It gets 3 times longer", "It disappears"]}
          answer={1}
          explanation="New x = 2 × 1 + (−1) = 1. New y = 1 + 2 × (−1) = −1. The arrow is still (1, −1). The pull does nothing to it."
        />
        <CompareTable
          head={["Arrow", "After the pull", "What happened"]}
          rows={[
            ["(1, 0)", "(2, 1)", "it turned"],
            ["(0, 1)", "(1, 2)", "it turned"],
            ["(1, 1)", "(3, 3)", "3 times longer"],
            ["(2, 2)", "(6, 6)", "3 times longer"],
            ["(1, −1)", "(1, −1)", "no change"],
          ]}
        />
        <p>
          So two directions never turn. Along (1, 1) everything gets 3 times longer. Along (1, −1) nothing changes.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["An arrow, written as two numbers", "vector", "v"],
            ["The pulling rule, written as the table [[2, 1], [1, 2]]", "matrix", "A"],
            ["The arrow after the pull", "A times v", "Av"],
            ["An arrow that does not turn, like (1, 1)", "eigenvector", "v"],
            ["How many times longer it gets: 3, or 1", "eigenvalue (say “lambda”)", "λ"],
          ]}
        />
        <p>
          In [[2, 1], [1, 2]] each pair is one row: the first row makes new x, the second makes new y. “Eigen” is German for “own”. These are the
          matrix&apos;s own directions.
        </p>
      </Section>

      <Section id="definition" title="Directions that only stretch" eyebrow="Basics">
        <p>
          An <strong>eigenvector</strong> is an arrow that stays on its own
          line. Its <strong>eigenvalue</strong> is the number it gets multiplied by.
        </p>
        <Formula
          label="Eigenvector and eigenvalue"
          tex={String.raw`A\mathbf v = \lambda\mathbf v, \qquad \mathbf v \neq \mathbf 0`}
          where={[
            [String.raw`A`, "the matrix: the pulling rule"],
            [String.raw`\mathbf v`, "“v”, the eigenvector: A keeps it on its own line"],
            [String.raw`\lambda`, "“lambda”, the eigenvalue: the stretch number (negative = flipped)"],
            [String.raw`\mathbf 0`, "the arrow of length zero, which has no direction"],
          ]}
        >
          <strong>In words:</strong> pulling v gives the same as multiplying v by one number. A times (1, 1) is (3, 3), which is 3 × (1, 1). Any
          multiple of an eigenvector (except zero) is one too: (2, 2) becomes (6, 6). Think of a whole line, not one arrow.
        </Formula>
        <p>
          In the game, drag the black arrow v and watch the purple arrow Av. Look for places where both lie on one line. The <strong>Symmetric</strong>{" "}
          button gives our matrix.
        </p>
        <EigenHunt />
        <Callout kind="intuition">
          <p>
            Eigenvectors are the natural axes of a pull. Along them the matrix is plain multiplying by a number. Sometimes you find enough of them to
            build every other arrow (they then form a <strong>basis</strong>). Then the whole matrix reads: stretch by λ₁ along v₁, and by λ₂ along v₂.
          </p>
        </Callout>
      </Section>

      <Section id="finding" title="Finding them: the characteristic polynomial" eyebrow="Core">
        <p>
          Guessing arrows is slow, so here is a recipe. We want <Tex>{String.raw`A\mathbf v = \lambda\mathbf v`}</Tex>. Move everything to one side:{" "}
          <Tex>{String.raw`(A - \lambda I)\mathbf v = \mathbf 0`}</Tex>. Here I is the <strong>identity</strong>, the matrix that changes nothing. So{" "}
          <Tex>{String.raw`A - \lambda I`}</Tex> is A with λ taken off both diagonal numbers (top left and bottom right).
        </p>
        <p>
          This new matrix must squash a real arrow v down to zero. Only a matrix that flattens the plane can do that. The number that says how many
          times bigger an area becomes is the <strong>determinant</strong>, written det. Flattening means det = 0. Such a matrix is called{" "}
          <strong>singular</strong>.
        </p>
        <Formula
          label="Characteristic equation (2×2)"
          tex={String.raw`\det(A-\lambda I) = \lambda^2 - (\operatorname{tr}A)\,\lambda + \det A = 0, \qquad \lambda_1 + \lambda_2 = \operatorname{tr}A,\quad \lambda_1\lambda_2 = \det A`}
          where={[
            [String.raw`\det`, "determinant; for [[a, b], [c, d]] it is ad − bc"],
            [String.raw`\operatorname{tr}A`, "“trace”: the diagonal numbers added up"],
            [String.raw`\lambda`, "“lambda”, the unknown stretch number"],
            [String.raw`\lambda_1, \lambda_2`, "“lambda one, lambda two”: the two answers"],
            [String.raw`I`, "the identity matrix, [[1, 0], [0, 1]]"],
            [String.raw`A`, "your matrix"],
          ]}
        >
          <strong>In words:</strong> for our matrix the trace is 2 + 2 = 4. The determinant is 2 × 2 − 1 × 1 = 3. Now solve λ² − 4λ + 3 = 0. The
          answers are 3 and 1. Check: 3 + 1 = 4 and 3 × 1 = 3. Both checks work for n × n matrices, using all n eigenvalues.
        </Formula>
        <p>
          The left side is the <strong>characteristic polynomial</strong>. Solve it for λ. Then, for each λ, find the arrows that{" "}
          <Tex>{String.raw`A - \lambda I`}</Tex> sends to zero. That set of arrows is its <strong>null space</strong>.
        </p>
        <Callout kind="example">
          <p>
            For our A, <Tex>{String.raw`\lambda^2 - 4\lambda + 3 = (\lambda - 3)(\lambda - 1)`}</Tex>, the same as (2 − λ)² − 1 = 0. For λ = 3, <Tex>{String.raw`A - 3I = \begin{bmatrix} -1 & 1 \\ 1 & -1\end{bmatrix}`}</Tex> sends v = (1, 1) to zero. For λ = 1,{" "}
            <Tex>{String.raw`A - I = \begin{bmatrix} 1 & 1 \\ 1 & 1\end{bmatrix}`}</Tex> sends v = (1, −1) to zero.
          </p>
          <p>
            The two directions are at a right angle. That is no accident: A is <strong>symmetric</strong> (the two off-diagonal numbers are equal).
          </p>
        </Callout>
        <p>
          Below, move the four numbers a, b (top row) and c, d (bottom row). The curve is the polynomial. It crosses the flat axis exactly at the
          eigenvalues. To see our matrix, set a = 2, b = 1, c = 1, d = 2.
        </p>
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
              Trace 4 + 3 = 7. Determinant 4 · 3 − 1 · 2 = 10. So <Tex>{String.raw`\lambda^2 - 7\lambda + 10 = (\lambda-5)(\lambda-2)`}</Tex>. Check: 5 +
              2 = 7 and 5 · 2 = 10. You can read eigenvalues off the diagonal only when all numbers on one side of it are zero (a{" "}
              <strong>triangular</strong> or diagonal matrix).
            </>
          }
        />
        <Trap
          title="“The diagonal numbers are the eigenvalues”"
          wrong={<>[[2, 1], [1, 2]] has 2 and 2 on the diagonal, so its eigenvalues are 2 and 2.</>}
          right={<>Solve λ² − 4λ + 3 = 0. The eigenvalues are 3 and 1.</>}
          why="The other two numbers also move the arrows. The diagonal only gives you the sum of the eigenvalues: 2 + 2 = 3 + 1."
        />
      </Section>

      <Section id="sweep" title="Every direction at once, and when there are none" eyebrow="Core">
        <p>
          A 2×2 matrix of ordinary numbers can have:
        </p>
        <ul>
          <li>
            <strong>Two</strong> eigen-directions, like our matrix.
          </li>
          <li>
            <strong>One</strong>, like a <strong>shear</strong>, which slides the top of the sheet sideways. It is called <strong>defective</strong>.
          </li>
          <li>
            <strong>Every</strong> direction, when the matrix is a number times I, such as doubling everything.
          </li>
          <li>
            <strong>None</strong>, like a quarter turn of the sheet.
          </li>
        </ul>
        <p>
          In the figure, press <strong>▶ Sweep</strong> to send an arrow all the way round. The right chart shows how far Av is turned from v. Eigenvectors
          sit where that turn is 0° or 180°.
        </p>
        <EigenSweep />
        <Callout kind="note" title="Going deeper: complex eigenvalues">
          <p>
            “None” happens when the polynomial has no ordinary (real) roots. The eigenvalues are then a pair of <strong>complex numbers</strong>{" "}
            <Tex>{String.raw`a \pm bi`}</Tex>, where i is the number with i² = −1. The two are called complex conjugates. Such a matrix behaves like a
            turn combined with a change of size.
          </p>
        </Callout>
      </Section>

      <Section id="diagonalization" title="Diagonalization: a matrix in its own coordinates" eyebrow="Advanced">
        <p>
          The arrow (1, 0) turns. But it is half of (1, 1) plus half of (1, −1), and those two do not turn. Pull each part on its own. Half of (3, 3)
          plus half of (1, −1) is (2, 1). That matches what we found by hand.
        </p>
        <QuickCheck
          kind="predict"
          question="A new matrix has eigenvalues 2 and 0.5 with eigenvectors v₁ and v₂. You apply it k times to a typical starting arrow x. For large k, what does Aᵏx look like?"
          options={[
            "It shrinks to zero, because 2 × 0.5 = 1",
            "It lines up with v₁ and its length grows like 2ᵏ",
            "It lines up with v₂",
            "It rotates forever",
          ]}
          answer={1}
          explanation={
            <>
              Write <Tex>{String.raw`\mathbf x = c_1\mathbf v_1 + c_2\mathbf v_2`}</Tex>, where c₁ and c₂ say how much of each. Then{" "}
              <Tex>{String.raw`A^k\mathbf x = 2^k c_1\mathbf v_1 + 0.5^k c_2\mathbf v_2`}</Tex>. The first part grows and the second fades. Only if c₁
              is exactly 0 does the v₂ part stay on top.
            </>
          }
        />
        <p>
          Now write this for the whole matrix. Put the eigenvectors side by side as the columns of a matrix V. Put the eigenvalues on the diagonal of a
          matrix Λ (“capital lambda”), with zeros elsewhere. Then each column obeys{" "}
          <Tex>{String.raw`A\mathbf v_i = \lambda_i \mathbf v_i`}</Tex>. This needs n <strong>independent</strong> eigenvectors: none can be built from the others.
        </p>
        <Formula
          label="Eigendecomposition"
          tex={String.raw`A = V\Lambda V^{-1}, \qquad A^k = V\Lambda^k V^{-1}`}
          where={[
            [String.raw`V`, "the eigenvectors, one per column"],
            [String.raw`\Lambda`, "“capital lambda”: the eigenvalues on the diagonal"],
            [String.raw`V^{-1}`, "“V inverse”: the matrix that undoes V"],
            [String.raw`A^k`, "A applied k times in a row"],
          ]}
        >
          <strong>In words:</strong> split the arrow into eigen-parts (<Tex>{String.raw`V^{-1}`}</Tex>), stretch each part (Λ), put them back (V). Read
          it right to left. For (1, 0): the parts are ½ and ½, the stretches are 3 and 1, and the result is (2, 1).
        </Formula>
        <p>
          Applying A again and again is now easy: only the numbers in Λ get raised to the power k. A part with{" "}
          <Tex>{String.raw`|\lambda| > 1`}</Tex> blows up. A part with <Tex>{String.raw`|\lambda| < 1`}</Tex> dies out. Here |λ| means the size of λ,
          ignoring the minus sign.
        </p>
        <SubHeading>Symmetric matrices are the best case</SubHeading>
        <p>
          A symmetric matrix equals its own <strong>transpose</strong> <Tex>{String.raw`A^\top`}</Tex> (rows written as columns). For real numbers, the{" "}
          <strong>spectral theorem</strong> promises two things. All eigenvalues are real. You can choose eigenvectors of length 1, all at right angles
          to each other (<strong>orthonormal</strong>).
        </p>
        <p>
          Then <Tex>{String.raw`A = Q\Lambda Q^\top`}</Tex>, where Q holds those eigenvectors. Q is called <strong>orthogonal</strong>: its transpose is
          its inverse, so there is no inverse to compute. In the polynomial figure above, “Force symmetric” locks the angle at 90°.
        </p>
        <Callout kind="note" title="Going deeper: where symmetric matrices show up">
          <p>
            Covariance matrices (how features vary together) and Hessians (tables of second derivatives) are symmetric. So are kernel matrices
            (similarity between points) and graph Laplacians (who links to whom). That is why eigen-decomposition is so dependable in machine learning.
          </p>
        </Callout>
      </Section>

      <Section id="power-iteration" title="Power iteration and PageRank" eyebrow="In practice">
        <p>Pull our sheet again and again, starting at (1, 0):</p>
        <CompareTable
          head={["Pulls", "0", "1", "2", "3", "4"]}
          rows={[["Arrow", "(1, 0)", "(2, 1)", "(5, 4)", "(14, 13)", "(41, 40)"]]}
        />
        <p>
          The arrow swings closer and closer to the direction (1, 1), and each pull makes it about 3 times longer. The biggest eigenvalue has taken
          over. You found an eigenvector without solving any equation.
        </p>
        <p>
          This is called <strong>power iteration</strong>: multiply by A, shrink the arrow back to length 1 (<strong>normalize</strong>), and repeat.
          The <strong>dominant</strong> eigenvector (largest |λ|) wins, if it is the only one that large and your start has some of it. The leftover
          error is multiplied by about <Tex>{String.raw`|\lambda_2/\lambda_1|`}</Tex> per step, the second biggest size over the biggest. For us that is 1/3.
        </p>
        <p>
          It only needs “matrix times arrow”, so it works even for matrices with billions of rows. Google&apos;s <strong>PageRank</strong> is this: the
          page scores are the eigenvector with eigenvalue 1 of a matrix of links. A setting called the damping factor, 0.85, keeps{" "}
          <Tex>{String.raw`|\lambda_2| \le 0.85`}</Tex>, so the steps settle quickly.
        </p>
        <p>
          In the figure, press <strong>▶ Iterate</strong>. Watch the blue arrows close in on the green line. Then try the <strong>Small gap</strong>{" "}
          button.
        </p>
        <PowerIteration />
        <p>The same idea appears in many places:</p>
        <CompareTable
          head={["Where", "Which eigenvectors", "What they mean"]}
          rows={[
            ["PCA (squeezing data into fewer columns)", "Top ones of the covariance matrix", "Directions where the data spreads most; eigenvalue = spread (variance) along it"],
            ["PageRank / Markov chains (random jumps between states)", "The one with λ = 1 of the transition (jump chance) matrix", "The long-run share of time in each state, if every state can be reached"],
            ["Spectral clustering (grouping a network)", "Smallest ones of the graph Laplacian", "Groups with few links between them; number of zero eigenvalues = number of separate pieces"],
            ["Optimization (finding the lowest point)", "Eigenvalues of the Hessian", "How sharply it curves; at a flat spot, all > 0 means a minimum"],
            ["RNNs (networks that loop over time)", "Eigenvalues of the looping matrix", "|λ| > 1 tends to explode, |λ| < 1 fades over time steps"],
          ]}
        />
        <CodeBlock
          title="Eigen-decomposition in NumPy"
          code={`import numpy as np

A = np.array([[2., 1.], [1., 2.]])
vals, vecs = np.linalg.eigh(A)     # for symmetric matrices: smallest first
print("eigenvalues:", vals)
print("eigenvector for 3:", np.abs(vecs[:, 1]).round(3))  # abs hides a sign flip

B = np.array([[0., -1.], [1., 0.]])              # quarter turn
print("quarter turn:", np.linalg.eig(B)[0])      # general matrices: may be complex

x = np.array([1., 0.])
for k in range(4):                               # pull four times
    x = A @ x
    print("pull", k + 1, x)

def power_iteration(A, iters=100):
    x = np.random.randn(A.shape[0])
    for _ in range(iters):
        x = A @ x
        x /= np.linalg.norm(x)     # back to length 1
    return x @ A @ x, x            # x @ A @ x reads off the stretch

np.random.seed(0)
lam, v = power_iteration(A)
print("largest:", round(float(lam), 4), np.abs(v).round(3))`}
          output={`eigenvalues: [1. 3.]
eigenvector for 3: [0.707 0.707]
quarter turn: [0.+1.j 0.-1.j]
pull 1 [2. 1.]
pull 2 [5. 4.]
pull 3 [14. 13.]
pull 4 [41. 40.]
largest: 3.0 [0.707 0.707]`}
          highlightLines={[4]}
        />
        <p>
          The number 0.707 is 1 ÷ √2: the arrow (1, 1) shrunk to length 1. The number <Tex>{String.raw`\mathbf x^\top A\mathbf x`}</Tex>, for an x of
          length 1, is called the <strong>Rayleigh quotient</strong>.
        </p>
        <Callout kind="tip">
          <p>
            Use <code>eigh</code> for symmetric matrices. It is faster, gives real eigenvalues from smallest to largest, and gives orthonormal
            eigenvectors. Plain <code>eig</code> makes no promise about the order, and rounding can leave tiny imaginary parts.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card in your head before you flip it.</p>
        <RecallCards
          cards={[
            { front: "What does Av = λv say?", back: "The matrix A does not turn v off its line. It only multiplies it by λ. v is not the zero arrow." },
            { front: "Equation for the eigenvalues of a 2×2 matrix?", back: "λ² − (trace)λ + det = 0. Trace = sum of the diagonal. For [[a, b], [c, d]], det = ad − bc." },
            { front: "What is Aᵏ, using eigenvalues?", back: "Aᵏ = VΛᵏV⁻¹: only the eigenvalues get the power k. This needs enough independent eigenvectors." },
            { front: "Why must det(A − λI) be 0?", back: "A − λI has to send a non-zero arrow v to zero. Only a matrix that flattens space can do that, and its determinant is 0." },
            { front: "Why does power iteration find the biggest eigenvalue's arrow?", back: "Each step multiplies every eigen-part by its own λ. The largest |λ| grows fastest, so its part takes over." },
            { front: "Are the diagonal numbers always the eigenvalues?", back: "No. Only for triangular or diagonal matrices. [[2, 1], [1, 2]] has eigenvalues 3 and 1, not 2 and 2." },
            { front: "Does every 2×2 matrix have a real eigenvector?", back: "No. A quarter turn moves every arrow off its line. Its eigenvalues are complex: ±i." },
            { front: "[[2, 1], [1, 2]]: eigenvectors and eigenvalues?", back: "(1, 1) with λ = 3, and (1, −1) with λ = 1. Check: 3 + 1 = 4 (trace), 3 × 1 = 3 (det)." },
          ]}
        />
        <Connections
          items={[
            { href: "/linear-algebra/pca", title: "PCA", why: "The top eigenvectors of the covariance matrix are the main directions of the data." },
            { href: "/linear-algebra/svd", title: "SVD", why: "The same split into simple stretches, for any matrix, even a non-square one." },
            { href: "/probability/markov-chains", title: "Markov chains", why: "The long-run shares are an eigenvector with eigenvalue 1." },
            { href: "/calculus/convexity-hessian", title: "Convexity and the Hessian", why: "Eigenvalues tell you how sharply a bowl curves in each direction." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Definition", body: "Av = λv, v ≠ 0: a direction A only stretches (λ < 0 flips it). Eigenvectors come as whole lines." },
            { title: "Computing (2×2)", body: "λ² − (tr A)λ + det A = 0, then solve (A − λI)v = 0. Sum of λ = trace, product = det." },
            { title: "Special cases", body: "Triangular: the diagonal numbers. Rotation (not 0° or 180°): complex pair. Shear: one direction only." },
            { title: "Diagonalization", body: "A = VΛV⁻¹ and Aᵏ = VΛᵏV⁻¹, given enough eigenvectors. The largest |λ| rules the long run." },
            { title: "Symmetric matrices", body: "Real eigenvalues, right-angle eigenvectors: A = QΛQᵀ." },
            { title: "Power iteration", body: "x ← Ax/‖Ax‖ closes in on the line of v₁ at rate |λ₂/λ₁|, if |λ₁| > |λ₂|. ‖ ‖ means length." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is an eigenvector, intuitively?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is an arrow that a matrix does not turn off its line.
                </p>
                <p>
                  It is a non-zero v with <Tex>{String.raw`A\mathbf v = \lambda\mathbf v`}</Tex>. The matrix only scales it by λ, and flips it if λ &lt;
                  0. Along these axes the matrix acts like plain multiplying. For a covariance matrix they are the main directions of the data.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What are the eigenvalues of a triangular matrix? And how do trace and determinant relate to eigenvalues?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> for a triangular matrix they are the diagonal numbers; the trace is their sum and the determinant their
                  product.
                </p>
                <p>
                  For a triangular (or diagonal) matrix, <Tex>{String.raw`\det(A-\lambda I)`}</Tex> is the product of the terms{" "}
                  <Tex>{String.raw`(a_{ii}-\lambda)`}</Tex>, where a<sub>ii</sub> is a diagonal number. The sum and product rules hold for every square
                  matrix, if you count repeated and complex eigenvalues. So a zero eigenvalue means det = 0, which means singular, and the reverse.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why do symmetric matrices have real eigenvalues and orthogonal eigenvectors? Why does PCA care?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> symmetry lets you move A from one side of a dot product to the other, and both facts follow.
                </p>
                <p>
                  Right angles: let <Tex>{String.raw`A\mathbf v = \lambda\mathbf v`}</Tex> and <Tex>{String.raw`A\mathbf w = \mu\mathbf w`}</Tex> with λ
                  ≠ μ (“mu”). Then{" "}
                  <Tex>{String.raw`\lambda\,\mathbf v^\top\mathbf w = (A\mathbf v)^\top\mathbf w = \mathbf v^\top A\mathbf w = \mu\,\mathbf v^\top\mathbf w`}</Tex>,
                  so <Tex>{String.raw`\mathbf v^\top\mathbf w = 0`}</Tex>. Here <Tex>{String.raw`\mathbf v^\top\mathbf w`}</Tex> is the dot product:
                  multiply matching entries and add.
                </p>
                <p>
                  Real values: for a complex eigenvector, <Tex>{String.raw`\lambda\|\mathbf v\|^2 = \bar{\mathbf v}^\top A\mathbf v`}</Tex>. The bar
                  flips the sign of every i. For real symmetric A the right side equals its own flipped version, so it is real, and so is λ.
                </p>
                <p>
                  PCA splits the symmetric covariance matrix this way. So the main directions are real and at right angles, the new columns are
                  uncorrelated, and their variances (the eigenvalues) are never negative.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A real 2×2 matrix has complex eigenvalues. What does it do geometrically?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it turns things, and may grow or shrink them as it turns.
                </p>
                <p>
                  No real direction stays on its own line. With eigenvalues <Tex>{String.raw`a \pm bi`}</Tex>, in a suitable basis (your choice of axes)
                  it is a rotation by <Tex>{String.raw`\arg(a+bi)`}</Tex>, the angle of that number, times a scaling by{" "}
                  <Tex>{String.raw`\sqrt{a^2+b^2} = \sqrt{\det A}`}</Tex>. Repeating <Tex>{String.raw`\mathbf x_{t+1} = A\mathbf x_t`}</Tex> (t counts
                  steps) spirals inward if that size is below 1, outward if above, and circles round an oval if it is exactly 1.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is every square matrix diagonalizable?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no; an n × n matrix needs n independent eigenvectors.
                </p>
                <p>
                  The shear <Tex>{String.raw`\begin{bmatrix}1&1\\0&1\end{bmatrix}`}</Tex> has eigenvalue 1 twice but only one eigen-direction, so it is
                  defective. The closest you can get is its Jordan form (almost diagonal). All-different eigenvalues guarantee diagonalizability. Real
                  symmetric matrices are always diagonalizable with an orthogonal Q. Most rotations are not diagonalizable with real numbers, but they
                  are with complex ones.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Explain power iteration. How fast does it converge, and when does it fail?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> multiply and rescale until the biggest direction takes over; it is slow when the top two sizes are close.
                </p>
                <p>
                  Repeat <Tex>{String.raw`\mathbf x \leftarrow A\mathbf x/\|A\mathbf x\|`}</Tex>. Split x into eigenvectors: after k steps each part is
                  weighted by <Tex>{String.raw`\lambda_i^k`}</Tex> (i numbers the eigenvalues, largest size first). So the error against v₁ shrinks like{" "}
                  <Tex>{String.raw`|\lambda_2/\lambda_1|^k`}</Tex>. The Rayleigh quotient <Tex>{String.raw`\mathbf x^\top A\mathbf x`}</Tex> estimates
                  λ₁. For symmetric A its error shrinks twice as fast, like <Tex>{String.raw`|\lambda_2/\lambda_1|^{2k}`}</Tex>.
                </p>
                <p>
                  It crawls when <Tex>{String.raw`|\lambda_2| \approx |\lambda_1|`}</Tex> (close in size). It can fail when they are equal
                  in size (for example λ and −λ), or when the start has no v₁ part.
                </p>
                <p>
                  Remedies: shifts (iterate on <Tex>{String.raw`A - \sigma I`}</Tex>, where σ “sigma” is a number you pick), inverse iteration for the
                  eigenvalue nearest σ, deflation (remove the found one) for the next ones, or Krylov methods (Lanczos, Arnoldi) for many eigenpairs.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How do eigenvalues explain exploding and vanishing gradients in RNNs?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> training multiplies by the same matrix once per time step, so each part grows or fades like λ to a power.
                </p>
                <p>
                  An RNN is a network that loops over a sequence with one weight matrix W. The gradient is the learning signal sent back. Treating the
                  network as linear, T steps back multiply it by roughly <Tex>{String.raw`(W^\top)^T`}</Tex> (times the slopes of the activation
                  functions). Eigen-parts scale by <Tex>{String.raw`\lambda^T`}</Tex>.
                </p>
                <p>
                  If the largest |λ| (the <strong>spectral radius</strong>) is above 1, the signal can explode. If it is below 1, it vanishes
                  exponentially, and links between far-apart words are lost. Remedies: gradient clipping (for explosion), orthogonal or identity
                  starting weights (|λ| = 1), and gated networks (LSTM/GRU), whose added memory path avoids repeated multiplying.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Gradient descent on a quadratic loss with Hessian H: what learning rates work, and what sets the speed?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the step size must be below 2 ÷ (largest eigenvalue), and uneven eigenvalues make it slow.
                </p>
                <p>
                  Take a bowl-shaped loss, so all eigenvalues of H are positive. The learning rate η (“eta”) is the step size. Along eigenvector i the
                  error is multiplied by <Tex>{String.raw`(1 - \eta\lambda_i)`}</Tex> each step. Stability needs{" "}
                  <Tex>{String.raw`|1-\eta\lambda_i| < 1`}</Tex> for all i, so <Tex>{String.raw`\eta < 2/\lambda_{\max}`}</Tex>.
                </p>
                <p>
                  With the best fixed η the error in the slowest direction is multiplied by about <Tex>{String.raw`(\kappa-1)/(\kappa+1)`}</Tex> per step, where{" "}
                  <Tex>{String.raw`\kappa = \lambda_{\max}/\lambda_{\min}`}</Tex> (“kappa”, the conditioning). A large κ is a long narrow valley, which
                  is slow. Feature standardization, preconditioning (rescaling the problem), momentum and Adam all fight this.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
