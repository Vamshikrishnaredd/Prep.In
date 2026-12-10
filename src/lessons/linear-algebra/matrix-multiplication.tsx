import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ColumnRecipe, CompositionOrder, RowColumnProduct, ShapeChecker } from "./widgets/matrix-multiplication";

export default function MatrixMultiplication() {
  return (
    <>
      <Lead>
        <p>
          Almost every number a neural network computes comes out of a matrix multiplication: a batch through a layer, queries against keys, gradients
          flowing back. Interviewers probe it from several angles: can you get the shapes right, do you know why AB ≠ BA, can you see a product as
          combining columns, and do you know what it costs. Each of those has a picture below.
        </p>
      </Lead>

      <Section id="row-column" title="The rule: row times column" eyebrow="Basics">
        <p>
          Entry (i, j) of AB is the dot product of row i of A with column j of B. That&apos;s the whole definition:
        </p>
        <Formula
          label="Matrix product"
          tex={String.raw`(AB)_{ij} = \sum_{k=1}^{n} A_{ik}\,B_{kj}, \qquad A \in \mathbb R^{m\times n},\; B \in \mathbb R^{n\times q},\; AB \in \mathbb R^{m\times q}`}
          where={[
            [String.raw`i`, "row of A (and of the result)"],
            [String.raw`j`, "column of B (and of the result)"],
            [String.raw`k`, "the shared index that gets summed away"],
          ]}
        />
        <RowColumnProduct />
      </Section>

      <Section id="shapes" title="Shapes must agree on the inside" eyebrow="Basics">
        <p>
          For the dot products to exist, a row of A and a column of B must have the same length. The inner dimensions cancel and the outer ones survive:
          (m×<strong>n</strong>)(<strong>n</strong>×q) = m×q. Checking this in your head is the fastest bug detector in deep learning code.
        </p>
        <ShapeChecker />
        <QuickCheck
          question="A batch X has shape (64, 128): 64 examples with 128 features each. A layer's weights W have shape (128, 10). Which statement is right?"
          options={["XW is (128, 128) and WX is (64, 10)", "XW is (64, 10) and WX is undefined", "Both XW and WX are (64, 10)", "XW is undefined because 64 ≠ 10"]}
          answer={1}
          explanation={
            <>
              (64×<strong>128</strong>)(<strong>128</strong>×10) → 64×10: one 10-dimensional output per example. WX would need W&apos;s 10 columns to
              match X&apos;s 64 rows, so it doesn&apos;t exist. Same two matrices, one order works, the other is meaningless.
            </>
          }
        />
      </Section>

      <Section id="columns" title="Matrix × vector is a weighted sum of columns" eyebrow="Core">
        <p>
          Read <Tex>{String.raw`A\mathbf x`}</Tex> column by column instead of row by row and it becomes a recipe: take <Tex>{String.raw`x_1`}</Tex> of
          the first column, <Tex>{String.raw`x_2`}</Tex> of the second, and so on.
        </p>
        <Formula
          label="Column picture"
          tex={String.raw`A\mathbf x = \begin{bmatrix} | & | & | \\ \mathbf a_1 & \mathbf a_2 & \mathbf a_3 \\ | & | & | \end{bmatrix}\begin{bmatrix} x_1 \\ x_2 \\ x_3\end{bmatrix} = x_1\mathbf a_1 + x_2\mathbf a_2 + x_3\mathbf a_3`}
        >
          So the set of all possible outputs <Tex>{String.raw`A\mathbf x`}</Tex> is the span of the columns: the <strong>column space</strong>. And{" "}
          <Tex>{String.raw`A\mathbf x = \mathbf b`}</Tex> asks “which recipe of columns produces b?”
        </Formula>
        <ColumnRecipe />
        <p>
          That last experiment is a preview of the next lesson. When the columns are dependent, a whole line (or plane) of inputs is crushed to zero. That
          set is the <strong>null space</strong>, and it is exactly the freedom you have in choosing a recipe.
        </p>
      </Section>

      <Section id="composition" title="Multiplication is composition" eyebrow="Core">
        <p>
          If B is a transformation and A is another, then <Tex>{String.raw`AB\mathbf x = A(B\mathbf x)`}</Tex>: apply B first, then A. The product matrix
          is the single transformation that does both. Reading right to left feels backwards at first; it&apos;s the same convention as function
          composition, <Tex>{String.raw`f(g(x))`}</Tex>.
        </p>
        <CompositionOrder />
        <QuickCheck
          question="You want to rotate a point first and then stretch it. With rotation R and stretch S, which matrix does that?"
          options={["RS", "SR", "Either: they are the same", "R + S"]}
          answer={1}
          explanation={
            <>
              The matrix closest to x acts first: <Tex>{String.raw`S(R\mathbf x) = (SR)\mathbf x`}</Tex>. RS would stretch first and rotate second, which
              gives a different shape whenever the stretch isn&apos;t uniform.
            </>
          }
        />
        <SubHeading>The algebra rules that do hold</SubHeading>
        <CompareTable
          head={["Rule", "Statement", "Why"]}
          rows={[
            ["Associative", "(AB)C = A(BC)", "Composing three maps doesn't depend on grouping; only the order matters"],
            ["Distributive", "A(B + C) = AB + AC", "Linearity of A"],
            ["Not commutative", "AB ≠ BA in general", "Different order of transformations (and BA may not even exist)"],
            ["Transpose reverses", "(AB)ᵀ = BᵀAᵀ", "Rows and columns swap roles, so the order flips"],
            ["Inverse reverses", "(AB)⁻¹ = B⁻¹A⁻¹", "Socks then shoes; to undo, shoes off first"],
          ]}
        />
      </Section>

      <Section id="four-views" title="Four ways to see the same product" eyebrow="Advanced">
        <p>
          Strong candidates switch between these views depending on the question. They are all the same sum{" "}
          <Tex>{String.raw`\sum_k A_{ik}B_{kj}`}</Tex>, grouped differently.
        </p>
        <CompareTable
          head={["View", "Formula", "Useful for"]}
          rows={[
            ["Entries", "(AB)ᵢⱼ = (row i of A) · (column j of B)", "Computing by hand; attention scores QKᵀ are all pairwise dot products"],
            ["Columns", "column j of AB = A × (column j of B)", "Applying one map to many vectors at once; column space of AB ⊆ column space of A"],
            ["Rows", "row i of AB = (row i of A) × B", "A batch of examples (rows) through a layer"],
            ["Outer products", "AB = Σₖ (column k of A)(row k of B)", "Low-rank structure, rank bounds, LoRA, SVD truncation"],
          ]}
        />
        <Formula
          label="Sum of outer products"
          tex={String.raw`AB = \sum_{k=1}^{n} \mathbf a_k \mathbf b_k^{\top}, \qquad \mathbf a_k = \text{column } k \text{ of } A,\; \mathbf b_k^{\top} = \text{row } k \text{ of } B`}
        >
          Each term is a rank-1 matrix, so a product through an inner dimension of r has rank at most r. That is why factoring a weight matrix as{" "}
          <Tex>{String.raw`W = BA`}</Tex> with a small inner dimension (LoRA, bottleneck layers) forces it to be low-rank.
        </Formula>
        <SubHeading>What it costs</SubHeading>
        <p>
          An (m×n)(n×q) product needs m·q entries of n multiply-adds each: <Tex>{String.raw`O(mnq)`}</Tex>, or <Tex>{String.raw`O(n^3)`}</Tex> for
          square matrices. (Strassen-style algorithms get to about <Tex>{String.raw`O(n^{2.81})`}</Tex>, but libraries mostly use the blocked cubic
          algorithm because it is cache- and GPU-friendly.) Because multiplication is associative, the grouping is yours to choose, and it can change the
          cost by orders of magnitude:
        </p>
        <Callout kind="example" title="Matrix-chain order">
          <p>
            A is 10×100, B is 100×5, C is 5×50. <Tex>{String.raw`(AB)C`}</Tex> costs 10·100·5 + 10·5·50 = 7,500 multiplications.{" "}
            <Tex>{String.raw`A(BC)`}</Tex> costs 100·5·50 + 10·100·50 = 75,000: ten times more for the same answer. The same trick explains why you compute{" "}
            <Tex>{String.raw`\mathbf u(\mathbf u^\top\mathbf x)`}</Tex> in O(n) instead of forming the n×n matrix <Tex>{String.raw`\mathbf u\mathbf u^\top`}</Tex>{" "}
            first.
          </p>
        </Callout>
        <CodeBlock
          title="NumPy: @ is matrix multiplication, * is not"
          code={`import numpy as np

A = np.array([[1, 2], [3, 4]])
B = np.array([[0, 1], [1, 0]])

A @ B          # matrix product      -> [[2, 1], [4, 3]]
A * B          # element-wise (Hadamard) -> [[0, 2], [3, 0]]

X = np.random.randn(64, 128)       # batch of 64 examples
W = np.random.randn(128, 10)
(X @ W).shape                      # (64, 10)

Q = np.random.randn(8, 16, 32)     # batch of 8: 16 queries of size 32
K = np.random.randn(8, 16, 32)
(Q @ K.transpose(0, 2, 1)).shape   # (8, 16, 16): batched matmul
np.einsum("bqd,bkd->bqk", Q, K)    # same thing, indices spelled out`}
          highlightLines={[6, 7]}
          output={`[[2 1]
 [4 3]]
[[0 2]
 [3 0]]`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Definition", body: "(AB)ᵢⱼ = Σₖ AᵢₖBₖⱼ: row i of A dotted with column j of B." },
            { title: "Shapes", body: "(m×n)(n×q) = m×q. Inner dimensions must match; the outer ones survive." },
            { title: "Column picture", body: "Ax = Σ xⱼaⱼ. Outputs live in the column space; null-space directions are free." },
            { title: "Composition", body: "ABx = A(Bx): B acts first. Associative, distributive, not commutative." },
            { title: "Reversal rules", body: "(AB)ᵀ = BᵀAᵀ and (AB)⁻¹ = B⁻¹A⁻¹." },
            { title: "Cost", body: "O(mnq) multiply-adds; grouping in a chain can change cost by 10× or more." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "An input batch has shape (32, 784) and a weight matrix has shape (784, 128). What is the output shape, and how many multiplications does it take?",
            a: (
              <p>
                (32×784)(784×128) = <strong>(32, 128)</strong>. Each of the 32 × 128 = 4,096 outputs is a 784-term dot product, so 4,096 × 784 ≈ 3.2
                million multiply-adds.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "In NumPy, what is the difference between A * B and A @ B?",
            a: (
              <p>
                <code>A * B</code> is element-wise (Hadamard) multiplication: it needs equal (or broadcastable) shapes and multiplies matching entries.{" "}
                <code>A @ B</code> is matrix multiplication: it needs the inner dimensions to match and sums products over them. Mixing them up is a common
                bug that often runs without error when the matrices are square.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is matrix multiplication commutative? When do two matrices commute?",
            a: (
              <p>
                No. For example rotate-90° and a shear give different results in the two orders, and for non-square shapes BA may not even exist. They do
                commute in special cases: diagonal matrices with each other, any matrix with the identity or with its own powers or inverse, 2-D rotations
                with each other, and more generally matrices that are diagonalizable in the same eigenbasis.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Prove that (AB)ᵀ = BᵀAᵀ.",
            a: (
              <p>
                Compare entry (i, j). On the left, <Tex>{String.raw`((AB)^\top)_{ij} = (AB)_{ji} = \sum_k A_{jk}B_{ki}`}</Tex>. On the right,{" "}
                <Tex>{String.raw`(B^\top A^\top)_{ij} = \sum_k (B^\top)_{ik}(A^\top)_{kj} = \sum_k B_{ki}A_{jk}`}</Tex>. Same sum, so the matrices are
                equal. Shapes confirm it: if A is m×n and B is n×q, then BᵀAᵀ is (q×n)(n×m) = q×m, the shape of (AB)ᵀ.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why are GPUs so good at matrix multiplication specifically?",
            a: (
              <p>
                Multiplying two n×n matrices does <Tex>{String.raw`O(n^3)`}</Tex> arithmetic on only <Tex>{String.raw`O(n^2)`}</Tex> data, so each
                number loaded from memory is reused about n times (high arithmetic intensity). The work is also perfectly regular and parallel: every
                output entry is an independent dot product. GPUs tile the matrices into fast on-chip memory and run thousands of multiply-adds at once;
                tensor cores do small matrix products as a single instruction.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A is 10×100, B is 100×5, C is 5×50. How would you compute ABC, and how does this generalize?",
            a: (
              <p>
                (AB)C costs 10·100·5 + 10·5·50 = 7,500 multiplications; A(BC) costs 100·5·50 + 10·100·50 = 75,000. Associativity guarantees the same
                answer, so pick the cheap order. For a chain of n matrices the optimal parenthesization is a classic dynamic program over intervals,{" "}
                <Tex>{String.raw`O(n^3)`}</Tex> time. NumPy exposes it as <code>np.linalg.multi_dot</code>, and <code>np.einsum(..., optimize=True)</code>{" "}
                does the same for general contractions.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "LoRA fine-tunes a 4096×4096 weight matrix by learning W + BA with B (4096×8) and A (8×4096). Why does this work, and how many parameters does it train?",
            a: (
              <p>
                By the outer-product view, BA is a sum of 8 rank-1 matrices, so the update has rank at most 8. It trains 2 × 4096 × 8 = 65,536 numbers
                instead of 4096² ≈ 16.8 million, about 0.4%. It works because fine-tuning updates empirically have low intrinsic rank. At inference BA can
                be merged into W, so there is no extra latency.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
