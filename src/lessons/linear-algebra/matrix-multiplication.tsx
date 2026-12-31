import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ColumnRecipe, CompositionOrder, RowColumnProduct, ShapeChecker } from "./widgets/matrix-multiplication";

/** Orders × prices = bill. Row 1, column 1 and the answer 40 share one colour. */
function BillPicture() {
  // [left, cell width, rows]
  const tables = [
    [4, 34, [[2, 1], [1, 3]]],
    [125, 28, [[10, 12], [20, 15]]],
    [200, 28, [[40, 39], [70, 57]]],
  ] as const;
  const lit = ["2", "1", "10", "20", "40"];
  const heads = [["tea", 21], ["samosa", 55], ["A", 139], ["B", 167], ["A", 214], ["B", 242], ["orders", 38], ["prices ₹", 153], ["bill ₹", 226]] as const;
  return (
    <svg viewBox="0 0 260 124" className="h-auto w-full max-w-sm" role="img" aria-label="Orders times prices gives the bill. Row 1 of orders and column 1 of prices make 40.">
      {tables.map(([left, w, rows]) =>
        rows.map((row, i) =>
          row.map((v, j) => (
            <g key={`${left}-${i}-${j}`}>
              <rect x={left + j * w} y={30 + i * 24} width={w} height={24} fill={lit.includes(String(v)) && !(v === 1 && i === 1) ? "#c7d2fe" : "#ffffff"} stroke="#a1a1aa" />
              <text x={left + j * w + w / 2} y={46 + i * 24} fontSize={12} textAnchor="middle" fill="#18181b">{v}</text>
            </g>
          )),
        ),
      )}
      {heads.map(([t, x], k) => (
        <text key={k} x={x} y={k < 6 ? 24 : 93} fontSize={10} textAnchor="middle" fill="#52525b">{t}</text>
      ))}
      <text x={121} y={46} fontSize={10} textAnchor="end" fill="#52525b">tea</text>
      <text x={121} y={70} fontSize={10} textAnchor="end" fill="#52525b">samosa</text>
      <text x={80} y={58} fontSize={13} textAnchor="middle">×</text>
      <text x={190} y={58} fontSize={13} textAnchor="middle">=</text>
      <text x={130} y={115} fontSize={13} textAnchor="middle">2 × 10 + 1 × 20 = 40</text>
    </svg>
  );
}

export default function MatrixMultiplication() {
  return (
    <>
      <Lead>
        <p>
          Your office sends two tea orders. Two shops sell tea and samosas at different prices. What does each order cost in each shop? You can work
          out all four bills with one repeated step: multiply matching numbers, then add.
        </p>
        <p>
          Put the numbers in tables, and that step is called matrix multiplication. A neural network (a program that learns from examples) does a huge
          amount of exactly this.
        </p>
      </Lead>

      <BigIdea
        hook="Take one row from the first table and one column from the second. Multiply matching numbers and add. That gives one number of the answer."
        because="The row says how much of each thing you want. The column says what each thing is worth. Multiply and add, and you get the total."
      >
        <BillPicture />
      </BigIdea>

      <Section id="by-hand" title="Two orders, two shops" eyebrow="Start here">
        <p>Order 1 is 2 teas and 1 samosa. Order 2 is 1 tea and 3 samosas.</p>
        <CompareTable
          head={["Price in ₹", "Shop A", "Shop B"]}
          rows={[
            ["Tea", "10", "12"],
            ["Samosa", "20", "15"],
          ]}
        />
        <p>
          Order 1 in shop A costs 2 × 10 + 1 × 20 = <strong>40</strong>. In shop B it costs 2 × 12 + 1 × 15 = <strong>39</strong>. So shop B is a
          little cheaper for order 1.
        </p>
        <QuickCheck
          kind="predict"
          question="Shop B is ₹1 cheaper for order 1. What about order 2 (1 tea and 3 samosas)?"
          options={["Shop A is cheaper", "Shop B is much cheaper", "The two shops cost the same"]}
          answer={1}
          explanation="Shop B, by ₹13. Shop A: 1 × 10 + 3 × 20 = 70. Shop B: 1 × 12 + 3 × 15 = 57. Order 2 has more samosas, and samosas are where shop B saves money."
        />
        <p>Write the orders as a table, rows (2, 1) and (1, 3). Multiply it by the price table above, and you get the bills:</p>
        <CompareTable
          head={["Bill in ₹", "Shop A", "Shop B"]}
          rows={[
            ["Order 1", "40", "39"],
            ["Order 2", "70", "57"],
          ]}
        />
        <p>
          The labels “tea, samosa” run across the orders and down the prices. They match, and they vanish from the answer. “Orders” and “shops” stay.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A table of numbers", "matrix", "A, B"],
            ["One number in it", "entry", "Aᵢⱼ"],
            ["Numbers across, numbers down", "row, column", "i, j"],
            ["Multiply matching numbers, then add", "dot product", "a · b"],
            ["The bill table made from the other two", "matrix product", "AB"],
            ["Rows × columns: the bill is 2 × 2", "shape", "m × q"],
          ]}
        />
      </Section>

      <Section id="row-column" title="The rule: row times column" eyebrow="Basics">
        <p>
          To fill row i, column j of AB, take the dot product of row i of A and column j
          of B. That is the whole definition of the <strong>matrix product</strong>.
        </p>
        <Formula
          label="Matrix product"
          tex={String.raw`(AB)_{ij} = \sum_{k=1}^{n} A_{ik}\,B_{kj}, \qquad A \in \mathbb R^{m\times n},\; B \in \mathbb R^{n\times q},\; AB \in \mathbb R^{m\times q}`}
          where={[
            [String.raw`(AB)_{ij}`, "the entry of the answer in row i, column j"],
            [String.raw`i, j`, "row of A and column of B"],
            [String.raw`k`, "counts along the row and down the column; it is gone after adding"],
            [String.raw`\textstyle\sum`, "“sum”: add up, for k = 1 to n"],
            [String.raw`\mathbb R^{m\times n}`, "a table of ordinary numbers with m rows and n columns"],
          ]}
        >
          <strong>In words:</strong> for order 1 and shop A, go along the row (2, 1) and down the column (10, 20): 2 × 10 + 1 × 20 = 40.
        </Formula>
        <p>Below is a bigger pair of tables. Press Play and watch which row and column light up for each entry.</p>
        <RowColumnProduct />
      </Section>

      <Section id="shapes" title="Shapes must agree on the inside" eyebrow="Basics">
        <p>
          A price list with three items cannot price an order that lists only two. A row of A and a column of B must be equally long. Write the two
          shapes side by side: (m × <strong>n</strong>)(<strong>n</strong> × q) = m × q. The two inside numbers must match and then vanish. The two
          outside numbers give the shape of the answer.
        </p>
        <p>
          Add a third order and the orders table gets one more row: (3 × <strong>2</strong>)(<strong>2</strong> × 2) = 3 × 2. This check finds many mistakes in code.
          Try different sizes below.
        </p>
        <ShapeChecker />
        <p>
          One more idea for the question below. A network handles many examples together, called a <strong>batch</strong>. A <strong>layer</strong> is
          one step of the network, and its <strong>weights</strong> are the numbers it has learned.
        </p>
        <QuickCheck
          question="A batch X has shape (64, 128): 64 examples with 128 features (measurements) each. A layer's weights W have shape (128, 10). Which statement is right?"
          options={["XW is (128, 128) and WX is (64, 10)", "XW is (64, 10) and WX is undefined", "Both XW and WX are (64, 10)", "XW is undefined because 64 ≠ 10"]}
          answer={1}
          explanation={
            <>
              (64×<strong>128</strong>)(<strong>128</strong>×10) → 64×10: 10 output numbers for each example. WX would need W&apos;s 10 columns to
              match X&apos;s 64 rows, so it does not exist. “Undefined” means there is no answer.
            </>
          }
        />
      </Section>

      <Section id="columns" title="Matrix × vector is a weighted sum of columns" eyebrow="Core">
        <p>
          Take only shop A. Its prices are a short list, (10, 20). A list of numbers like this is a <strong>vector</strong>. Now go column by column.
        </p>
        <p>
          The tea column of the orders is (2, 1). The samosa column is (1, 3). Each tea costs 10 and each samosa costs 20. So the bills are 10 × (2,
          1) + 20 × (1, 3) = (40, 70). This is a <strong>weighted sum</strong>.
        </p>
        <Formula
          label="Column picture"
          tex={String.raw`A\mathbf x = \begin{bmatrix} | & | & | \\ \mathbf a_1 & \mathbf a_2 & \mathbf a_3 \\ | & | & | \end{bmatrix}\begin{bmatrix} x_1 \\ x_2 \\ x_3\end{bmatrix} = x_1\mathbf a_1 + x_2\mathbf a_2 + x_3\mathbf a_3`}
          where={[
            [String.raw`A, \mathbf a_i`, "the matrix and its columns (three drawn)"],
            [String.raw`\mathbf x, x_i`, "the vector, and how much of each column to take"],
          ]}
        >
          <strong>In words:</strong> with two columns, the tea column times 10 plus the samosa column times 20 gives (40, 70).
        </Formula>
        <p>
          All the answers <Tex>{String.raw`A\mathbf x`}</Tex> that you can ever get make up the <strong>column space</strong>. It is every point you
          can reach by mixing the columns (their <strong>span</strong>). Solving <Tex>{String.raw`A\mathbf x = \mathbf b`}</Tex> asks: “how much of
          each column gives me b?”
        </p>
        <p>In the figure, move the three sliders until the black dot lands on the star. Then find a second way to land there.</p>
        <ColumnRecipe />
        <p>
          Sometimes one column can be built from the others. Then the columns are called <strong>dependent</strong>. A whole line (or flat sheet) of
          inputs gets squashed to zero. Those inputs are the <strong>null space</strong>. Adding one of them to x changes the mix but not the answer.
          The lesson on <Link href="/linear-algebra/determinant-inverse-rank" className="text-indigo-700 underline">determinant, inverse and rank</Link>{" "}
          goes further.
        </p>
      </Section>

      <Section id="composition" title="Multiplication is composition" eyebrow="Core">
        <p>
          A matrix can also be a rule that moves points: it can turn, stretch or slant a picture. Now do two moves, B first and then A. One single
          matrix, AB, does both at once: <Tex>{String.raw`AB\mathbf x = A(B\mathbf x)`}</Tex>. Doing one rule after another is called{" "}
          <strong>composition</strong>.
        </p>
        <p>
          So you read AB from right to left, because B is closest to <Tex>{String.raw`\mathbf x`}</Tex>. School functions work the same way: in{" "}
          <Tex>{String.raw`f(g(x))`}</Tex>, g goes first.
        </p>
        <QuickCheck
          kind="predict"
          question="You want to rotate (turn) a point first and then stretch it. With rotation R and stretch S, which matrix does that?"
          options={["RS", "SR", "Either: they are the same", "R + S"]}
          answer={1}
          explanation={
            <>
              SR, because the matrix closest to x acts first: <Tex>{String.raw`S(R\mathbf x) = (SR)\mathbf x`}</Tex>. Turn (1, 0) by 90° to get (0,
              1), then double the sideways part: still (0, 1). The other order gives (2, 0) and then (0, 2). Try it in the figure below.
            </>
          }
        />
        <p>Choose two moves for A and B, press Play, and compare the two final letters.</p>
        <CompositionOrder />
        <Trap
          title="“I can swap the two tables and get the same answer”"
          wrong="Prices × orders is as good as orders × prices."
          right="Orders × prices gives [[40, 39], [70, 57]]. Prices × orders gives [[32, 46], [55, 65]]."
          why="The swapped product has the right shape here but means nothing: it adds up tea prices from two different shops, a total nobody pays. Usually AB and BA differ, and sometimes one of them does not even exist."
        />
        <SubHeading>The algebra rules that do hold</SubHeading>
        <p>
          Three words first. The <strong>transpose</strong> ᵀ turns rows into columns. The <strong>inverse</strong> ⁻¹ is the matrix that undoes a
          move. <strong>Commutative</strong> means you may swap the order.
        </p>
        <CompareTable
          head={["Rule", "Statement", "Why"]}
          rows={[
            ["Associative (regroup)", "(AB)C = A(BC)", "Three moves in a row. Where you put the brackets does not matter; the order does."],
            ["Distributive (expand)", "A(B + C) = AB + AC", "Multiplying and adding can be done in either order (A is linear)."],
            ["Not commutative", "AB ≠ BA usually", "Moves in another order. BA may not even exist."],
            ["Transpose reverses", "(AB)ᵀ = BᵀAᵀ", "Rows and columns swap jobs, so the order flips."],
            ["Inverse reverses", "(AB)⁻¹ = B⁻¹A⁻¹", "Socks, then shoes. To undo: shoes off first. Needs both A and B to have an inverse."],
          ]}
        />
      </Section>

      <Section id="four-views" title="Four ways to see the same product" eyebrow="Advanced">
        <p>
          The bill can be built entry by entry, column by column, row by row, or item by item. All four add up the same small products{" "}
          <Tex>{String.raw`\sum_k A_{ik}B_{kj}`}</Tex>, grouped differently.
        </p>
        <CompareTable
          head={["View", "Formula", "With the tea shops", "Useful for"]}
          rows={[
            ["Entries", "(AB)ᵢⱼ = (row i of A) · (column j of B)", "One bill: one order in one shop", "Working by hand"],
            ["Columns", "column j of AB = A × (column j of B)", "All bills in one shop", "Using one matrix on many vectors at once"],
            ["Rows", "row i of AB = (row i of A) × B", "One order in all shops", "A batch of examples (rows) through a layer"],
            ["Outer products", "AB = Σₖ (column k of A)(row k of B)", "The tea bills plus the samosa bills", "Spotting matrices with little information in them"],
          ]}
        />
        <p>
          The last view is new. A column times a row makes a whole table, called an <strong>outer product</strong>. Tea gives (2, 1) with (10, 12):
          [[20, 24], [10, 12]]. Samosas give (1, 3) with (20, 15): [[20, 15], [60, 45]]. Add the two tables and you get [[40, 39], [70, 57]].
        </p>
        <Formula
          label="Sum of outer products"
          tex={String.raw`AB = \sum_{k=1}^{n} \mathbf a_k \mathbf b_k^{\top}, \qquad \mathbf a_k = \text{column } k \text{ of } A,\; \mathbf b_k^{\top} = \text{row } k \text{ of } B`}
          where={[
            [String.raw`k, n`, "which item, and how many items"],
            [String.raw`\mathbf a_k`, "column k of A"],
            [String.raw`\mathbf b_k^{\top}`, "row k of B (ᵀ marks a row)"],
            [String.raw`\textstyle\sum`, "add the n tables"],
          ]}
        >
          <strong>In words:</strong> add one small table for each item: tea plus samosa gives the bill.
        </Formula>
        <Callout kind="note" title="Going deeper: low rank">
          <p>
            In one outer product, every row is a copy of one row, scaled. Such a matrix has <strong>rank</strong> 1 (or 0): at most one direction survives. A
            product whose inside number is r is a sum of r such tables, so its rank is at most r. So writing a layer&apos;s weights as{" "}
            <Tex>{String.raw`W = BA`}</Tex> with a small inside number forces W to have low rank. This is used in LoRA (a cheap way to adjust a
            trained model) and in narrow “bottleneck” layers. Cutting an SVD (a split into such tables) short uses the same idea.
          </p>
        </Callout>
        <SubHeading>What it costs</SubHeading>
        <p>
          The bill has 4 entries, and each needs 2 multiplications: 8 in all. In general, (m × n)(n × q) has m × q entries with n multiply-and-adds
          each. We write <Tex>{String.raw`O(mnq)`}</Tex>: the work grows like m × n × q. For square n × n tables that is{" "}
          <Tex>{String.raw`O(n^3)`}</Tex>. With three matrices you may choose which pair goes first, and the cost can change a lot.
        </p>
        <Callout kind="example" title="Which pair first?">
          <p>
            A is 10×100, B is 100×5, C is 5×50. <Tex>{String.raw`(AB)C`}</Tex> costs 10·100·5 + 10·5·50 = 7,500 multiplications.{" "}
            <Tex>{String.raw`A(BC)`}</Tex> costs 100·5·50 + 10·100·50 = 75,000: ten times more for the same answer.
          </p>
          <p>
            The same trick: for long vectors u and x, compute <Tex>{String.raw`\mathbf u(\mathbf u^\top\mathbf x)`}</Tex>. That takes about n steps,
            written O(n). Building the big n × n table <Tex>{String.raw`\mathbf u\mathbf u^\top`}</Tex> first takes about n² steps. Strassen-style methods can do about{" "}
            <Tex>{String.raw`O(n^{2.81})`}</Tex>. Libraries mostly use the n³ method, in small blocks. It suits memory and graphics chips (GPUs).
          </p>
        </Callout>
        <p>
          In Python&apos;s NumPy, <code>@</code> is matrix multiplication. The star <code>*</code> only multiplies entries in the same place, and it
          runs without an error on square tables.
        </p>
        <CodeBlock
          title="NumPy: @ is matrix multiplication, * is not"
          code={`import numpy as np

orders = np.array([[2, 1], [1, 3]])     # rows: orders; columns: tea, samosa
prices = np.array([[10, 12], [20, 15]]) # rows: tea, samosa; columns: shops A, B
print(orders @ prices)                  # the bill

A = np.array([[1, 2], [3, 4]])
B = np.array([[0, 1], [1, 0]])
print(A @ B)                            # matrix product
print(A * B)                            # element-wise (Hadamard)

X = np.random.randn(64, 128)            # batch of 64 examples
W = np.random.randn(128, 10)
print((X @ W).shape)

Q = np.random.randn(8, 16, 32)          # batch of 8: 16 queries of size 32
K = np.random.randn(8, 16, 32)          # and 16 keys of size 32
print((Q @ K.transpose(0, 2, 1)).shape) # 8 products at once
print(np.einsum("bqd,bkd->bqk", Q, K).shape)  # same, with the indices spelled out`}
          highlightLines={[9, 10]}
          output={`[[40 39]
 [70 57]]
[[2 1]
 [4 3]]
[[0 2]
 [3 0]]
(64, 10)
(8, 16, 16)
(8, 16, 16)`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How do you get row i, column j of AB?", back: "Dot product of row i of A and column j of B: multiply matching numbers, then add." },
            { front: "What shape is (m × n)(n × q)?", back: "m × q. The inside numbers must match. The outside numbers stay." },
            { front: "Orders (2, 1), shop A prices (10, 20). The bill?", back: "2 × 10 + 1 × 20 = 40" },
            { front: "What is Ax, seen column by column?", back: "x₁ times column 1, plus x₂ times column 2, and so on.\nTea shops: 10 × (2, 1) + 20 × (1, 3) = (40, 70)." },
            { front: "Why does B act first in ABx?", back: "ABx = A(Bx). B touches x first, then A works on the result." },
            { front: "Why can the brackets in ABC matter, if the answer is the same?", back: "The cost differs. For 10×100, 100×5, 5×50: (AB)C takes 7,500 multiplications, A(BC) takes 75,000." },
            { front: "Is AB the same as BA?", back: "Usually not, and BA may not exist. Orders × prices is [[40, 39], [70, 57]]. Swapped: [[32, 46], [55, 65]]." },
            { front: "Is (AB)ᵀ equal to AᵀBᵀ?", back: "No. The order flips: (AB)ᵀ = BᵀAᵀ. The same for inverses, when they exist: (AB)⁻¹ = B⁻¹A⁻¹." },
          ]}
        />
        <Connections
          items={[
            { href: "/linear-algebra/svd", title: "SVD", why: "Splits a matrix into a sum of outer products, biggest first." },
            { href: "/deep-learning/attention-transformers", title: "Attention", why: "One matrix product compares every query with every key." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The rule", body: "(AB)ᵢⱼ = Σₖ AᵢₖBₖⱼ: row i of A with column j of B. Multiply matching numbers, add." },
            { title: "Shapes", body: "(m×n)(n×q) = m×q. Inside numbers must match; outside numbers stay." },
            { title: "Column picture", body: "Ax = x₁a₁ + x₂a₂ + … Answers live in the column space. Null-space directions change x, not Ax." },
            { title: "Order", body: "ABx = A(Bx): B acts first. You may regroup and expand, but usually not swap." },
            { title: "Flip rules", body: "(AB)ᵀ = BᵀAᵀ and, when both inverses exist, (AB)⁻¹ = B⁻¹A⁻¹." },
            { title: "Cost", body: "About m × n × q multiply-and-adds. In a chain, the brackets can change the cost 10 times or more." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "An input batch has shape (32, 784) and a weight matrix has shape (784, 128). What is the output shape, and how many multiplications does it take?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the output is 32 × 128, and it takes about 3.2 million multiplications.
                </p>
                <p>
                  (32×784)(784×128) = (32, 128). Each of the 32 × 128 = 4,096 outputs is a dot product with 784 terms, so 4,096 × 784 ≈ 3.2 million
                  multiply-and-adds.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "In NumPy, what is the difference between A * B and A @ B?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> * multiplies entry by entry, and @ is matrix multiplication.
                </p>
                <p>
                  <code>A * B</code> is element-wise (Hadamard) multiplication. It needs equal shapes, or shapes NumPy can stretch to match
                  (broadcasting). <code>A @ B</code> needs the inside numbers to match, and it sums products along them. With square matrices a mix-up
                  runs without any error.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is matrix multiplication commutative? When do two matrices commute?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, swapping the order usually changes the answer.
                </p>
                <p>
                  A 90° turn and a shear (a slant) give different results in the two orders. For non-square shapes BA may not even exist. Some pairs do
                  commute: two diagonal matrices (numbers only on the main diagonal), and two flat (2-D) rotations. Any square matrix commutes with the
                  identity (which changes nothing), with its own powers and with its inverse if it has one. More generally, matrices that are
                  diagonalizable in the same eigenbasis commute: they only stretch, along the same set of directions.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Prove that (AB)ᵀ = BᵀAᵀ.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> both sides have the same number in every place.
                </p>
                <p>
                  Compare entry (i, j). On the left, <Tex>{String.raw`((AB)^\top)_{ij} = (AB)_{ji} = \sum_k A_{jk}B_{ki}`}</Tex>. On the right,{" "}
                  <Tex>{String.raw`(B^\top A^\top)_{ij} = \sum_k (B^\top)_{ik}(A^\top)_{kj} = \sum_k B_{ki}A_{jk}`}</Tex>. It is the same sum. The
                  shapes agree too: if A is m×n and B is n×q, then BᵀAᵀ is (q×n)(n×m) = q×m, the shape of (AB)ᵀ.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why are GPUs so good at matrix multiplication specifically?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is a huge number of small jobs that can run side by side and reuse the same data.
                </p>
                <p>
                  Two n×n matrices need <Tex>{String.raw`O(n^3)`}</Tex> arithmetic on only <Tex>{String.raw`O(n^2)`}</Tex> numbers. So each number
                  loaded from memory is used about n times (high arithmetic intensity). Every output entry is its own dot product, and the pattern is
                  very regular. GPUs cut the matrices into tiles held in fast on-chip memory and run thousands of multiply-and-adds at once. Special
                  units (tensor cores) do a small matrix product as one instruction.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A is 10×100, B is 100×5, C is 5×50. How would you compute ABC, and how does this generalize?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> do AB first, because it costs ten times less.
                </p>
                <p>
                  (AB)C costs 10·100·5 + 10·5·50 = 7,500 multiplications; A(BC) costs 100·5·50 + 10·100·50 = 75,000. The answer is the same because the
                  product is associative. For a chain of n matrices, dynamic programming (solve short chains first and reuse them) finds the best
                  brackets in <Tex>{String.raw`O(n^3)`}</Tex> time. NumPy offers <code>np.linalg.multi_dot</code>.{" "}
                  <code>np.einsum(..., optimize=True)</code> also looks for a cheap order in general products, though not always the best one.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "LoRA fine-tunes a 4096×4096 weight matrix by learning W + BA with B (4096×8) and A (8×4096). Why does this work, and how many parameters does it train?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it learns a small, simple change, using 65,536 numbers instead of about 16.8 million.
                </p>
                <p>
                  By the outer-product view, BA is a sum of 8 rank-1 matrices, so the change has rank at most 8. It trains 2 × 4096 × 8 = 65,536
                  numbers instead of 4096², about 0.4%. It works because, in experiments, the change that fine-tuning (further training on a new task)
                  needs can often be low rank. Afterwards BA can be added into W, so answering takes no extra time.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
