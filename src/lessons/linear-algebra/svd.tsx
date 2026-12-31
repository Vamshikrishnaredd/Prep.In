import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { SvdGeometry, SvdImageLab, SvdOptimality, SvdSteps } from "./widgets/svd";

/** The tea stall table as a column (2, 1, 3) times a row (1, 2, 3). */
function OneLayerPicture() {
  const stalls = [2, 1, 3];
  const days = [1, 2, 3];
  return (
    <svg
      viewBox="0 0 260 160"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A column of three numbers times a row of three numbers gives a shaded three by three table: 9 numbers from 6"
    >
      <text x={21} y={30} fontSize={11} textAnchor="middle" fill="#52525b">
        stalls
      </text>
      {stalls.map((a, i) => (
        <g key={i}>
          <rect x={8} y={38 + i * 28} width={26} height={26} rx={4} fill="#fed7aa" />
          <text x={21} y={55 + i * 28} fontSize={12} textAnchor="middle" fill="#18181b">
            {a}
          </text>
        </g>
      ))}
      <text x={49} y={84} fontSize={16} textAnchor="middle" fill="#18181b">
        ×
      </text>
      <text x={106} y={58} fontSize={11} textAnchor="middle" fill="#52525b">
        days
      </text>
      {days.map((b, j) => (
        <g key={b}>
          <rect x={64 + j * 28} y={66} width={26} height={26} rx={4} fill="#a7f3d0" />
          <text x={77 + j * 28} y={83} fontSize={12} textAnchor="middle" fill="#18181b">
            {b}
          </text>
        </g>
      ))}
      <text x={159} y={84} fontSize={16} textAnchor="middle" fill="#18181b">
        =
      </text>
      <text x={213} y={30} fontSize={11} textAnchor="middle" fill="#52525b">
        the table
      </text>
      {stalls.map((a, i) =>
        days.map((b, j) => (
          <g key={`${i}-${j}`}>
            <rect x={172 + j * 28} y={38 + i * 28} width={26} height={26} rx={4} fill="#4f46e5" fillOpacity={(a * b) / 9} stroke="#a5b4fc" />
            <text x={185 + j * 28} y={55 + i * 28} fontSize={12} textAnchor="middle" fill={a * b >= 5 ? "#ffffff" : "#18181b"}>
              {a * b}
            </text>
          </g>
        )),
      )}
      <text x={130} y={148} fontSize={13} textAnchor="middle" fill="#4338ca">
        9 numbers from 6
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Three tea stalls count the cups they sell on three days. You want to send this table to a friend. Must you send every number, or is there a
          shorter way?
        </p>
        <p>
          The <strong>singular value decomposition</strong>, or SVD, splits any table of numbers into simple layers, the most important first. Keep a
          few layers and you have a shorter copy. A table of numbers is also called a <strong>matrix</strong>, and the SVD works for every matrix, of
          any shape.
        </p>
      </Lead>

      <BigIdea
        hook="Every table is a pile of simple layers, the strongest on top. Each layer is one column of numbers times one row of numbers."
        because="Each layer has a strength. If the weak layers are dropped, the table changes only a little."
      >
        <OneLayerPicture />
      </BigIdea>

      <Section id="by-hand" title="Send a table with fewer numbers" eyebrow="Start here">
        <p>Cups of tea sold:</p>
        <CompareTable
          head={["", "Day 1", "Day 2", "Day 3"]}
          rows={[
            ["Stall 1", "2", "4", "6"],
            ["Stall 2", "1", "2", "3"],
            ["Stall 3", "3", "6", "9"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="The table has 9 numbers. You send one list about the stalls and one list about the days, and your friend multiplies them. How many numbers do you send?"
          options={["9", "6", "3", "1"]}
          answer={1}
          explanation="Six. Stall sizes are (2, 1, 3) and day sizes are (1, 2, 3). Every cell is stall size × day size. For stall 3 on day 2 that is 3 × 2 = 6. (A very sharp friend could manage with 5.)"
        />
        <p>
          With 100 stalls and 100 days you would send 200 numbers instead of 10,000. This table is one <strong>layer</strong>: a column times a row.
        </p>
        <p>Now two children rate two snacks:</p>
        <CompareTable
          head={["", "Snack 1", "Snack 2"]}
          rows={[
            ["Child 1", "3", "1"],
            ["Child 2", "1", "3"],
          ]}
        />
        <p>No single column times row gives this table. But two layers added together do:</p>
        <CompareTable
          head={["Layer", "Row 1", "Row 2", "Says"]}
          rows={[
            ["First", "2, 2", "2, 2", "all alike"],
            ["Second", "1, −1", "−1, 1", "a favourite"],
            ["Sum", "3, 1", "1, 3", "the table"],
          ]}
          caption="“All alike”: everybody likes everything the same. “A favourite”: each child has one."
        />
        <p>
          Keep only the first, bigger layer and every cell is off by 1. The strength of the first layer is 4 and of the second is 2. The strength is
          the size of the whole layer: square its cells, add them, take the square root. For the first layer, √(4 + 4 + 4 + 4) = 4.
        </p>
        <p>
          Check the sizes: 4² + 2² = 20. The squares of the table also give 3² + 1² + 1² + 3² = 20. So the first layer holds 16 out of 20, or 80%.
        </p>
        <p>
          The tea table has one strength, 14. It is the length of (2, 1, 3), which is √14, times the length of (1, 2, 3), also √14. (The length of a
          list: square, add, square root.) The others are 0.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A column × a row", "rank-one matrix", "σ u vᵀ"],
            ["The strength of a layer", "singular value", "σ (“sigma”)"],
            ["The column pattern, scaled to length 1", "left singular vector", "u"],
            ["The row pattern, scaled to length 1", "right singular vector", "v"],
            ["How many layers have strength above 0", "rank", "r"],
            ["All the squares added up", "energy", "‖A‖_F²"],
          ]}
        />
        <p>
          A <strong>vector</strong> is a list of numbers, or an arrow from (0, 0) to that point. The small <Tex>{String.raw`{}^\top`}</Tex> (“transpose”)
          turns a column into a row.
        </p>
      </Section>

      <Section id="geometry" title="What a matrix does to a circle" eyebrow="Basics">
        <p>
          A matrix is also a rule that moves arrows. Take every arrow of length 1: their tips form a circle. Feed them all into a 2 × 2 matrix{" "}
          <Tex>A</Tex>. The new tips trace an <strong>ellipse</strong>, a stretched circle. (It can be squashed flat into a line.)
        </p>
        <p>
          The ellipse has a longest and a shortest radius. Their lengths are the singular values{" "}
          <Tex>{String.raw`\sigma_1 \ge \sigma_2 \ge 0`}</Tex>. The directions of these two radii are the left singular vectors{" "}
          <Tex>{String.raw`u_1, u_2`}</Tex>. The input arrows that land there are the right singular vectors <Tex>{String.raw`v_1, v_2`}</Tex>, and
          these two can be chosen at right angles.
        </p>
        <p>Drag the orange and green tips. Watch the two radii change length and direction.</p>
        <SvdGeometry />
        <Callout kind="intuition" title="The key fact">
          <p>
            <Tex>{String.raw`A v_i = \sigma_i u_i`}</Tex>. <strong>In words:</strong> feed in <Tex>{String.raw`v_i`}</Tex> and you get{" "}
            <Tex>{String.raw`u_i`}</Tex>, made <Tex>{String.raw`\sigma_i`}</Tex> times longer. For the snack table, the arrow (1, 1) becomes (4, 4): 4
            times longer.
          </p>
          <p>
            <Tex>{String.raw`v_1`}</Tex> is stretched the most and <Tex>{String.raw`v_2`}</Tex> the least. So <Tex>{String.raw`\sigma_1`}</Tex> is the
            largest possible stretch: <Tex>{String.raw`\sigma_1 = \|A\|_2`}</Tex>, called the <strong>spectral norm</strong>.
          </p>
        </Callout>
      </Section>

      <Section id="decomposition" title="A = UΣVᵀ as three simple moves" eyebrow="Core">
        <p>
          Any matrix move can be done in three steps: turn, stretch along the axes, turn again. A “turn” here may also be a mirror flip. A matrix that
          only turns or flips is called <strong>orthogonal</strong>: it keeps every length and angle.
        </p>
        <Formula
          tex={String.raw`A = U\,\Sigma\,V^\top`}
          label="Singular value decomposition"
          where={[
            [String.raw`A`, "your matrix, with m rows and n columns"],
            [String.raw`V^\top`, "orthogonal: turns (or flips) so that v₁, v₂ lie on the axes (ᵀ means transpose: rows become columns)"],
            [String.raw`\Sigma`, "capital “sigma”: zero except on the diagonal (top-left to bottom-right), which holds σ₁ ≥ σ₂ ≥ … ≥ 0; it stretches each axis"],
            [String.raw`U`, "orthogonal: turns (or flips) onto the final directions"],
          ]}
        >
          <strong>In words:</strong> turn, stretch, turn. Snack table: turn by 45°, stretch by 4 and by 2, turn back.
        </Formula>
        <p>
          A vector meets the right-hand factor first, so read from right to left. Press Play and see which step changes the circle&apos;s shape.
        </p>
        <SvdSteps />
        <p>
          Only <Tex>{String.raw`\Sigma`}</Tex> changes shape. So all the “strength” of the matrix lives in the singular values.
        </p>
        <Callout kind="note" title="Going deeper: full and thin SVD">
          <p>
            For an <Tex>{String.raw`m \times n`}</Tex> matrix, the <strong>full</strong> SVD has <Tex>U</Tex> as <Tex>{String.raw`m\times m`}</Tex>,{" "}
            <Tex>{String.raw`\Sigma`}</Tex> as <Tex>{String.raw`m\times n`}</Tex> and <Tex>V</Tex> as <Tex>{String.raw`n\times n`}</Tex>. The{" "}
            <strong>thin</strong> (economy) version keeps only the first <Tex>{String.raw`\min(m,n)`}</Tex> columns of <Tex>U</Tex> and <Tex>V</Tex>.
            That is what you want in practice.
          </p>
        </Callout>

        <SubHeading>How it connects to eigenvectors</SubHeading>
        <p>
          An <strong>eigenvector</strong> is an arrow that a square matrix only stretches or reverses, without turning it off its line. The stretch
          factor is its <strong>eigenvalue</strong> <Tex>{String.raw`\lambda`}</Tex> (“lambda”). The SVD comes from the eigenvectors of two square
          matrices built from <Tex>A</Tex>.
        </p>
        <Formula
          tex={String.raw`A^\top A = V\,\Sigma^2\,V^\top, \qquad A A^\top = U\,\Sigma^2\,U^\top`}
          label="SVD from two symmetric eigenproblems"
          where={[
            [String.raw`A^\top A`, "the transpose of A times A, an n × n matrix"],
            [String.raw`A A^\top`, "A times its transpose, an m × m matrix"],
            [String.raw`\Sigma^2`, "a square diagonal table holding the σ² (and zeros where needed)"],
            [String.raw`U, V`, "the two orthogonal matrices of the SVD"],
          ]}
        >
          <p>
            <strong>In words:</strong> the v&apos;s are the eigenvectors of <Tex>{String.raw`A^\top A`}</Tex>, the u&apos;s are those of{" "}
            <Tex>{String.raw`AA^\top`}</Tex>, and <Tex>{String.raw`\sigma_i = \sqrt{\lambda_i}`}</Tex>. For the snack table,{" "}
            <Tex>{String.raw`A^\top A`}</Tex> has rows (10, 6) and (6, 10). Its eigenvalues are 16 and 4, so the strengths are 4 and 2.
          </p>
        </Formula>
        <Callout kind="note" title="Going deeper: why the SVD always exists">
          <p>
            Both matrices are symmetric (equal to their own transpose) and <strong>positive semi-definite</strong>. So their eigenvalues are real and
            never negative, and their eigenvectors can be chosen at right angles. That is why every matrix has an SVD.
          </p>
        </Callout>
        <CompareTable
          caption="Eigen-decomposition versus SVD (for a matrix of real numbers)"
          head={["", "Eigen-decomposition", "SVD"]}
          rows={[
            ["Works for", "Square matrices that have enough eigenvectors (diagonalizable)", "Any m × n matrix"],
            ["Form", <Tex key="a">{String.raw`A = Q\Lambda Q^{-1}`}</Tex>, <Tex key="b">{String.raw`A = U\Sigma V^\top`}</Tex>],
            ["Directions", "Need not be at right angles; can be complex", "Two sets at right angles, length 1, always real"],
            ["Values", "Any sign, possibly complex", "Always 0 or more"],
            ["Same thing when", "Symmetric positive semi-definite: Λ = Σ and Q = U = V can be chosen", "The same case"],
          ]}
        />
        <p>
          Here <Tex>Q</Tex> holds the eigenvectors, <Tex>{String.raw`\Lambda`}</Tex> (capital lambda) holds the eigenvalues, and{" "}
          <Tex>{String.raw`Q^{-1}`}</Tex> is the inverse, the matrix that undoes <Tex>Q</Tex>.
        </p>
        <Trap
          title="“the eigenvalues tell me how much a matrix stretches”"
          wrong="The matrix with rows (1, 1) and (0, 1) has eigenvalues 1 and 1. So no arrow gets longer."
          right="Its singular values are about 1.62 and 0.62. Some arrow gets 1.62 times longer."
          why="Eigenvalues only describe arrows that stay on their line. Singular values describe the longest and shortest stretch over all arrows."
        />
      </Section>

      <Section id="rank-compression" title="Rank and low-rank approximation" eyebrow="Core">
        <p>Multiply the three factors out, column by column. You get the layers from “Start here”, strongest first.</p>
        <Formula
          tex={String.raw`A = \sum_{i=1}^{r} \sigma_i\, u_i v_i^\top`}
          label="Sum of rank-one layers"
          where={[
            [String.raw`\textstyle\sum`, "add up (here Σ is not the matrix)"],
            [String.raw`r`, "the rank: how many σ are above 0"],
            [String.raw`\sigma_i`, "the strength of layer i"],
            [String.raw`u_i,\ v_i^\top`, "its column pattern and its row pattern, each of length 1"],
          ]}
        >
          <strong>In words:</strong> table = layer 1 + layer 2 + … . Snacks: rows (2, 2), (2, 2) with strength 4, plus rows (1, −1), (−1, 1) with
          strength 2.
        </Formula>
        <p>
          The <strong>rank</strong> of <Tex>A</Tex> is the number of non-zero singular values. A computer often shows tiny leftovers instead of exact
          zeros. So the “effective rank” counts the values that are not tiny compared with <Tex>{String.raw`\sigma_1`}</Tex>.
        </p>
        <p>
          Keeping only the first <Tex>k</Tex> layers gives <Tex>{String.raw`A_k`}</Tex>. It needs <Tex>{String.raw`k(m+n+1)`}</Tex> numbers instead of{" "}
          <Tex>{String.raw`mn`}</Tex>: for each layer a column, a row and a strength. For the tea table that is 3 + 3 + 1 = 7. We sent 6 by folding the
          strength 14 into the two lists.
        </p>
        <p>Slide k. See how few layers it takes before the picture is recognisable.</p>
        <SvdImageLab />
        <QuickCheck
          question={
            <>
              A 100 × 100 image is approximated at rank 10 by storing <Tex>{String.raw`\sigma_i, u_i, v_i`}</Tex>. Roughly what fraction of the original
              10,000 numbers is stored?
            </>
          }
          options={["1%", "10%", "20%", "50%"]}
          answer={2}
          explanation="k(m+n+1) = 10 × 201 = 2,010 numbers, about 20% of 10,000. You only save while k(m+n+1) is below mn, here up to k = 49."
        />
        <Callout kind="tip" title="Why pictures shrink so well">
          <p>
            A photo has smooth areas and long edges, so many rows look alike. Its singular values fall fast. Pure random noise has values that fall
            slowly, so it cannot be shrunk well this way. Real image formats such as JPEG use other fixed patterns, but the idea of keeping the strong
            parts is the same.
          </p>
        </Callout>
      </Section>

      <Section id="optimal" title="Why cutting off layers is the best you can do" eyebrow="Advanced">
        <p>
          Could some other simple table of rank <Tex>k</Tex> be closer to <Tex>A</Tex>? No. Measure the miss: subtract cell by cell, square, add up.
          The first <Tex>k</Tex> layers of the SVD give the smallest total.
        </p>
        <Formula
          tex={String.raw`\min_{\operatorname{rank}(B)\le k}\|A-B\|_F^2 = \|A-A_k\|_F^2 = \sum_{i=k+1}^{r}\sigma_i^2`}
          label="Eckart–Young–Mirsky theorem"
          where={[
            [String.raw`B`, "any table of the same shape with rank at most k"],
            [String.raw`\min`, "the smallest value over all such B"],
            [String.raw`\|\cdot\|_F`, "the Frobenius norm: square every cell, add, take the square root"],
            [String.raw`A_k`, "the first k layers of the SVD"],
            [String.raw`\textstyle\sum_{i=k+1}^{r}\sigma_i^2`, "add the squares of the dropped strengths"],
          ]}
        >
          <strong>In words:</strong> your miss is made of exactly what you dropped. Keep one snack layer: the miss is √(1 + 1 + 1 + 1) = 2, the
          strength you dropped.
        </Formula>
        <p>
          The same <Tex>{String.raw`A_k`}</Tex> is also best if you measure by the spectral norm (largest stretch). That error is exactly{" "}
          <Tex>{String.raw`\sigma_{k+1}`}</Tex>, the first strength you dropped.
        </p>
        <p>Slide k. Check that the measured miss equals the number worked out from the singular values, and that the rival never does better.</p>
        <SvdOptimality />
        <p>
          All the energy is in the singular values: <Tex>{String.raw`\|A\|_F^2 = \sum_i \sigma_i^2`}</Tex>. For the snacks, 20 = 16 + 4. So “the first k
          layers keep 95% of the energy” means a part of this sum divided by the whole. You choose k the same way you choose the number of components
          in PCA (below).
        </p>
        <QuickCheck
          question={<>A matrix has singular values 5, 3, 1, 0.5. What is the Frobenius error of the best rank-2 approximation?</>}
          options={[
            <Tex key="a">{String.raw`\sqrt{1.25}\approx 1.12`}</Tex>,
            <Tex key="b">{String.raw`1.5`}</Tex>,
            <Tex key="c">{String.raw`\sqrt{34}\approx 5.83`}</Tex>,
            <Tex key="d">{String.raw`1`}</Tex>,
          ]}
          answer={0}
          explanation="You drop σ₃ and σ₄: √(1² + 0.5²) = √1.25 ≈ 1.118. The spectral-norm error would instead be σ₃ = 1."
        />
      </Section>

      <Section id="applications" title="Pseudo-inverse, PCA and friends" eyebrow="Advanced">
        <SubHeading>Pseudo-inverse and least squares</SubHeading>
        <p>
          To solve <Tex>{String.raw`Ax = b`}</Tex> you want to undo <Tex>A</Tex>. Many matrices cannot be undone, and some equations have no exact
          answer. The <strong>pseudo-inverse</strong> undoes every layer that can be undone.
        </p>
        <Formula
          tex={String.raw`A^{+} = V\,\Sigma^{+}\,U^\top, \qquad \hat x = A^{+}b`}
          label="Moore–Penrose pseudo-inverse"
          where={[
            [String.raw`A^{+}`, "the pseudo-inverse of A (say “A plus”)"],
            [String.raw`\Sigma^{+}`, "turn each non-zero σ into 1/σ, leave zeros as zeros, and swap the shape to n × m"],
            [String.raw`U, V`, "from the SVD of A"],
            [String.raw`b`, "the results you want to reach"],
            [String.raw`\hat x`, "“x-hat”, the answer it gives"],
          ]}
        >
          <strong>In words:</strong> turn back, divide by each strength, turn back again. For the snack table and b = (5, 7), you divide by 4 and by 2
          and get <Tex>{String.raw`\hat x`}</Tex> = (1, 2).
        </Formula>
        <p>
          <Tex>{String.raw`\hat x`}</Tex> is the <strong>least-squares</strong> answer: it makes the squared miss of <Tex>{String.raw`Ax - b`}</Tex> as
          small as possible. When many answers tie, it picks the shortest one.
        </p>
        <Trap
          title="“the matrix has an inverse, so solving is safe”"
          wrong="The strengths are 4 and 0.001, both above 0, so small errors in b stay small in x."
          right="An error of 0.01 in b along the weak direction becomes 0.01 ÷ 0.001 = 10 in x. Cut that layer, or damp it."
          why="Undoing a layer means dividing by its strength. Dividing by a tiny number makes a huge one."
        />
        <p>
          The <strong>condition number</strong> <Tex>{String.raw`\kappa = \sigma_1/\sigma_r`}</Tex> (“kappa”, biggest ÷ smallest non-zero strength)
          says how much a relative error can grow, at worst. <strong>In words:</strong> snacks 4 ÷ 2 = 2, which is mild.
        </p>
        <Callout kind="note" title="Going deeper: ridge and normal equations">
          <p>
            <strong>Ridge regression</strong> replaces <Tex>{String.raw`1/\sigma_i`}</Tex> by <Tex>{String.raw`\sigma_i/(\sigma_i^2+\lambda)`}</Tex>,
            where <Tex>{String.raw`\lambda > 0`}</Tex> is a damping number you choose. It shrinks the weak, shaky directions the most. With λ = 4, the
            factor for strength 2 drops from 0.5 to 0.25; for strength 4 only from 0.25 to 0.2.
          </p>
          <p>
            The other classic route, the <strong>normal equations</strong> <Tex>{String.raw`A^\top A x = A^\top b`}</Tex>, squares the condition number.
            The SVD route does not, which is why <code>np.linalg.lstsq</code> uses it.
          </p>
        </Callout>

        <SubHeading>PCA</SubHeading>
        <p>
          <strong>Principal component analysis</strong> (PCA) finds the directions in which data varies most. Take a data table <Tex>X</Tex> with n
          rows (samples) and p columns (features). First <strong>centre</strong> it: subtract each column&apos;s average. Then take{" "}
          <Tex>{String.raw`X = U\Sigma V^\top`}</Tex>.
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li>The columns of <Tex>V</Tex> are the <strong>principal directions</strong>.</li>
          <li>The <strong>scores</strong> (each row&apos;s position along them) are <Tex>{String.raw`XV = U\Sigma`}</Tex>.</li>
          <li>The variance (spread) along direction <Tex>i</Tex> is <Tex>{String.raw`\sigma_i^2/(n-1)`}</Tex>.</li>
        </ul>
        <p>
          Centred, the snack table is exactly its second layer. Its strength is 2, so the variance is 2² ÷ (2 − 1) = 4. This is the standard,
          numerically stable way to compute PCA: it never builds the covariance matrix (the table of how columns vary together).
        </p>

        <SubHeading>Where else it shows up</SubHeading>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Latent semantic analysis (LSA):</strong> take a table of words against documents, with TF-IDF scores (rare words count more).
            Keeping k layers gives k hidden “topics”. Two documents that share no word can still land close together.
          </li>
          <li>
            <strong>Recommenders:</strong> a table of ratings is approximated by <Tex>{String.raw`P Q^\top`}</Tex>, with k hidden numbers for each user
            and each item. Most real ratings are missing. So real systems fit only the known ones (by ALS or SGD), not by a plain SVD.
          </li>
          <li>
            <strong>Removing noise:</strong> keep the large singular values and drop the small ones that look like noise. The same cut helps you guess
            the true rank.
          </li>
        </ul>
        <p>Both tables in NumPy:</p>
        <CodeBlock
          lang="python"
          title="SVD in NumPy"
          code={`import numpy as np

stalls = np.array([[2, 4, 6], [1, 2, 3], [3, 6, 9]])
snacks = np.array([[3, 1], [1, 3]])

s_tea = np.linalg.svd(stalls, compute_uv=False)
print("tea strengths:", s_tea.round(6))
print("tea rank:", np.sum(s_tea > 1e-10 * s_tea[0]))

# thin SVD (for a 6x4 table: U is 6x4, s has 4 numbers, Vt is 4x4)
U, s, Vt = np.linalg.svd(snacks, full_matrices=False)
print("snack strengths:", s.round(6))

# keep k layers
k = 1
A_k = U[:, :k] @ np.diag(s[:k]) @ Vt[:k, :]
err = np.linalg.norm(snacks - A_k, "fro")    # equals sqrt(sum(s[k:]**2))
energy = np.cumsum(s**2) / np.sum(s**2)      # share of energy kept
print("one layer:", A_k.round(6).tolist())
print("error:", err.round(6), " energy:", energy.round(2))

# pseudo-inverse / least squares (safe here: no s is zero)
b = np.array([5.0, 7.0])
x = Vt.T @ ((U.T @ b) / s)                   # same as np.linalg.pinv(snacks) @ b
cond = s[0] / s[-1]
print("x:", x.round(6), " condition:", cond.round(6))`}
          output={`tea strengths: [14.  0.  0.]
tea rank: 1
snack strengths: [4. 2.]
one layer: [[2.0, 2.0], [2.0, 2.0]]
error: 2.0  energy: [0.8 1. ]
x: [1. 2.]  condition: 2.0`}
          highlightLines={[11, 16, 17, 24]}
        />
        <Callout kind="note" title="Going deeper: the signs can flip">
          <p>
            If <Tex>{String.raw`(u_i, v_i)`}</Tex> works, so does <Tex>{String.raw`(-u_i,-v_i)`}</Tex>. Different libraries can return flipped signs.
            So fix a sign rule before you compare singular vectors across runs. When two singular values are equal, their vectors can even be rotated.
            The singular values themselves are unique.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What are the three moves in A = UΣVᵀ?", back: "Read right to left: Vᵀ turns (or flips), Σ stretches along the axes, U turns (or flips) again." },
            { front: "How do singular values come from AᵀA?", back: "σ = √λ, where λ are the eigenvalues of AᵀA. The v's are its eigenvectors." },
            { front: "Error after keeping k layers?", back: "Frobenius: √(sum of the dropped σ²). Spectral: σₖ₊₁, the first dropped one." },
            { front: "Why is cutting off the SVD a good way to shrink a table?", back: "Eckart–Young: no other table of rank k or less is closer, in either of those two measures." },
            { front: "Why can a tiny singular value be dangerous?", back: "Solving divides by it, so a small error in b can become a huge error in x." },
            { front: "Are singular values the same as eigenvalues?", back: "Not in general. They match for symmetric positive semi-definite matrices. For any symmetric matrix, σ = |λ|." },
            { front: "Can you run PCA with the SVD on raw data?", back: "Centre the columns first. Then V holds the directions and σ²/(n − 1) the variances." },
            { front: "Stall sizes (2, 1, 3), day sizes (1, 2, 3). The only σ?", back: "√14 × √14 = 14. The table is one layer, so its rank is 1." },
          ]}
        />
        <Connections
          items={[
            { href: "/linear-algebra/matrices-as-transformations", title: "Matrices as transformations", why: "The turn and stretch moves, one at a time." },
            { href: "/linear-algebra/eigenvalues-eigenvectors", title: "Eigenvalues and eigenvectors", why: "The engine behind AᵀA." },
            { href: "/linear-algebra/projections-least-squares", title: "Projections and least squares", why: "The problem the pseudo-inverse solves." },
            { href: "/linear-algebra/pca", title: "PCA", why: "The SVD of centred data." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Turn, stretch, turn", body: "A = UΣVᵀ for any matrix. The singular values σᵢ ≥ 0 are the radii of the ellipse (in more dimensions, ellipsoid) that the unit sphere becomes." },
            { title: "Link to eigen", body: "V = eigenvectors of AᵀA, U = eigenvectors of AAᵀ, σᵢ = √λᵢ. Rank = number of non-zero σ; ‖A‖₂ = σ₁; ‖A‖_F² = Σσᵢ²; κ = σ₁/σᵣ." },
            { title: "Best low-rank copy", body: "Keeping k layers is optimal (Eckart–Young). Frobenius error² = Σ_{i>k} σᵢ²; spectral error = σ_{k+1}. Storage is k(m+n+1)." },
            { title: "Pseudo-inverse", body: "A⁺ = VΣ⁺Uᵀ gives the shortest least-squares answer, even when rank is missing. Small σ are the shaky directions." },
            { title: "PCA and LSA", body: "PCA = SVD of centred data (variance σᵢ²/(n−1)); LSA = first k layers of a word-document table. Use full_matrices=False in NumPy." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "State the SVD and say what each factor does geometrically.",
            a: (
              <>
                <p><strong>In short:</strong> every matrix is a turn, then a stretch, then another turn.</p>
                <p>
                  A = UΣVᵀ. Vᵀ is orthogonal (rotation or reflection) and lines up the right singular vectors with the axes. Σ is diagonal with
                  non-negative singular values that stretch each axis. U is orthogonal and turns to the output directions. It exists for every real
                  matrix, of any shape.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How are singular values related to eigenvalues?",
            a: (
              <>
                <p><strong>In short:</strong> they are the square roots of the eigenvalues of AᵀA.</p>
                <p>
                  The non-zero ones match those of AAᵀ too. The columns of V are the eigenvectors of AᵀA and the columns of U those of AAᵀ. For a
                  symmetric positive semi-definite matrix, the SVD and eigen-decomposition can be taken to be the same. For a symmetric matrix with
                  negative eigenvalues, σᵢ = |λᵢ|.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you get the rank, the condition number and the norms from the SVD?",
            a: (
              <>
                <p><strong>In short:</strong> all of them can be read from the list of singular values.</p>
                <p>
                  Rank is the count of singular values above a small tolerance. The spectral norm is σ₁, the Frobenius norm is √(Σσᵢ²), and the
                  condition number is σ₁/σ_min (over the non-zero ones). A huge condition number means the matrix is close to losing rank, and solving
                  with it is unstable.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What does the Eckart–Young theorem say, and why does it matter?",
            a: (
              <>
                <p><strong>In short:</strong> the first k layers are the closest rank-k copy you can have.</p>
                <p>
                  This holds in both the Frobenius and the spectral norm, with errors √(Σ_{"{i>k}"}σᵢ²) and σ_{"{k+1}"}. It justifies using the SVD for
                  compression, noise removal, PCA and LSA. At a given rank you cannot do better in these norms, and the error is read straight from
                  the singular values.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How is PCA computed with the SVD, and why prefer it to an eigendecomposition of the covariance?",
            a: (
              <>
                <p><strong>In short:</strong> centre the data, take its SVD, and you lose less precision.</p>
                <p>
                  With X = UΣVᵀ, the principal axes are the columns of V, the scores are UΣ, and the variances are σᵢ²/(n−1). Forming XᵀX squares
                  the condition number and loses precision for small components. The SVD works directly on X and is more stable.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How do you solve an under- or over-determined or rank-deficient least-squares problem, and what changes with noise?",
            a: (
              <>
                <p><strong>In short:</strong> use the pseudo-inverse, and cut or damp the very weak directions.</p>
                <p>
                  Take x = A⁺b = VΣ⁺Uᵀb, inverting only singular values above a tolerance. This gives the least-squares fit and, among all minimizers,
                  the one of minimum length. With noise, tiny σᵢ blow up the part of x along vᵢ (the error is multiplied by 1/σᵢ). So drop those
                  layers (truncated SVD) or use ridge, which replaces 1/σᵢ with σᵢ/(σᵢ²+λ).
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
