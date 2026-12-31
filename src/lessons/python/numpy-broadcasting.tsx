import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AxisCollapser, BroadcastAligner, ShapeQuiz, VectorRace, ViewsVsCopies } from "./widgets/numpy-broadcasting";

/** A 2 × 3 sheet of marks, plus one short row that is used a second time. */
function SheetPlusRowPicture() {
  return (
    <svg
      viewBox="0 0 260 100"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A grid of marks with 2 rows and 3 columns, plus a row 1 2 3, with a faded copy of that row under it"
    >
      <text x={55} y={15} fontSize={11} textAnchor="middle" fill="#3f3f46">
        marks
      </text>
      <text x={195} y={15} fontSize={11} textAnchor="middle" fill="#3f3f46">
        bonus row
      </text>
      {[50, 60, 70, 40, 50, 60].map((v, i) => (
        <g key={i}>
          <rect x={10 + (i % 3) * 30} y={i < 3 ? 24 : 50} width={30} height={26} fill="#dbeafe" stroke="#2563eb" />
          <text x={25 + (i % 3) * 30} y={i < 3 ? 41 : 67} fontSize={11} textAnchor="middle" fill="#18181b">
            {v}
          </text>
        </g>
      ))}
      <text x={125} y={54} fontSize={18} textAnchor="middle" fill="#52525b">
        +
      </text>
      {[1, 2, 3, 1, 2, 3].map((v, i) => (
        <g key={i} opacity={i < 3 ? 1 : 0.45}>
          <rect x={150 + (i % 3) * 30} y={i < 3 ? 24 : 50} width={30} height={26} fill="#fed7aa" stroke="#ea580c" strokeDasharray={i < 3 ? undefined : "4 3"} />
          <text x={165 + (i % 3) * 30} y={i < 3 ? 41 : 67} fontSize={11} textAnchor="middle" fill="#18181b">
            {v}
          </text>
        </g>
      ))}
      <text x={195} y={93} fontSize={10} textAnchor="middle" fill="#c2410c">
        same row, used again
      </text>
    </svg>
  );
}

export default function NumpyBroadcasting() {
  return (
    <>
      <Lead>
        <p>
          A teacher has a marks sheet: two students, three subjects. Everyone gets 5 bonus marks. Do you have to write “add 5” six times, once for each
          box?
        </p>
        <p>
          No. <strong>NumPy</strong> is a Python add-on for working with grids of numbers. You give it the 5 once, and it uses it for every box. This
          lesson shows how that works, why it is fast, and where it can trick you.
        </p>
      </Lead>

      <BigIdea
        hook="When a small grid meets a big one, NumPy uses the small one again and again until it fits."
        because="This works only if the sizes can be matched, counting from the right. Two sizes match when they are equal, or when one of them is 1."
      >
        <SheetPlusRowPicture />
      </BigIdea>

      <Section id="by-hand" title="Bonus marks for two students" eyebrow="Start here">
        <p>Here is the sheet. Each row is a student and each column is a subject.</p>
        <CompareTable head={["Student", "Maths", "Science", "English"]} rows={[["Asha", "50", "60", "70"], ["Ben", "40", "50", "60"]]} />
        <p>Now add bonus marks in three ways. First on paper.</p>
        <StepsList
          items={[
            { title: "One number for everyone: 5", body: "All six boxes get 5. Asha: 55, 65, 75. Ben: 45, 55, 65." },
            { title: "One number per subject: 1, 2, 3", body: "Use this short row for Asha, then again for Ben. Asha: 51, 62, 73. Ben: 41, 52, 63." },
          ]}
        />
        <p>Third way: one number per student. Asha gets 10 and Ben gets 20.</p>
        <QuickCheck
          kind="predict"
          question="You write this bonus as a plain list, [10, 20], and add it to the sheet. What does NumPy do?"
          options={["Asha gets +10 and Ben gets +20", "It stops with an error", "It adds 10 and 20 to the first two subjects", "It adds 30 to every box"]}
          answer={1}
          explanation="It stops with an error. A plain list lies flat, like a row. NumPy puts a row under the subjects, and 2 numbers cannot match 3 subjects. The bonus must stand up as a column."
        />
        <p>A column has one number on each student&apos;s line, used for each subject. Asha: 60, 70, 80. Ben: 60, 70, 80.</p>
        <p>Last, the averages. Down each column (per subject): 45, 55, 65. Along each row (per student): 60, 50.</p>
        <p>
          The same steps in code, where <code>np</code> is short for NumPy. Square brackets, <code>[ ]</code>, make a list. <code>np.array</code> turns lists into a grid. <code>try</code> and{" "}
          <code>except</code> catch the error and print it.
        </p>
        <CodeBlock
          title="The marks sheet in NumPy"
          code={`import numpy as np

sheet = np.array([[50, 60, 70],
                  [40, 50, 60]])
print(sheet.shape)
print(sheet + 5)
print(sheet + np.array([1, 2, 3]))
print(sheet + np.array([[10], [20]]))
try:
    sheet + np.array([10, 20])
except ValueError as error:
    print(error)
print(sheet.mean(axis=0))
print(sheet.mean(axis=1))`}
          output={`(2, 3)
[[55 65 75]
 [45 55 65]]
[[51 62 73]
 [41 52 63]]
[[60 70 80]
 [60 70 80]]
operands could not be broadcast together with shapes (2,3) (2,)
[45. 55. 65.]
[60. 50.]`}
        />
        <p>
          <strong>In words:</strong> Asha&apos;s 50 becomes 55, 51, then 60.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "In code"]}
          rows={[
            ["The sheet of marks", "array", "np.array"],
            ["2 rows, 3 columns", "shape", "(2, 3)"],
            ["Using the short row again", "broadcasting", "sheet + row"],
            ["A bonus standing up", "column", "shape (2, 1)"],
            ["Which way you walk", "axis", "axis=0, 1"],
          ]}
        />
        <p>
          A <strong>shape</strong> lists the size in each direction. <code>(3,)</code> means one flat row of 3.
        </p>
      </Section>

      <Section id="why-vectorize" title="Why Python loops are slow" eyebrow="Basics">
        <p>
          Picture a shop where every price sits in its own box. To add two, you find both boxes, open and check them, then box the answer. A Python list
          works like that.
        </p>
        <p>
          A <strong>loop</strong> repeats this for each item, one at a time. A NumPy array keeps the raw numbers side by side, all of one type. It
          checks the type once, then runs a fast loop written in the C language. Doing work on the whole array at once is called{" "}
          <strong>vectorizing</strong>.
        </p>
        <p>
          Press Race. Who wins with very few numbers?
        </p>
        <VectorRace />
        <Callout kind="intuition">
          <p>
            Vectorizing removes most of the work <em>around</em> the adding. But each NumPy call has a starting cost of about a microsecond (a millionth
            of a second). On a handful of numbers, plain Python can win.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: what Python does for one addition">
          <p>
            In CPython (the usual Python), a list stores pointers (addresses) to float objects. Each float is a separate 24-byte object with a
            reference count and a type pointer. To add two, the interpreter runs several small instructions (bytecodes). It checks both types and takes
            the values out of their objects (unboxing). Then it adds and makes a brand-new object for the answer (boxing).
          </p>
          <p>
            NumPy stores raw 8-byte numbers back to back, so the processor can often handle several with one instruction (SIMD).
          </p>
        </Callout>
        <QuickCheck
          question={
            <>
              <code>np.vectorize</code> takes your own function and lets you call it on an array. You write <code>f = np.vectorize(my_func)</code> and
              run <code>f(arr)</code> on a million numbers. How fast is it?
            </>
          }
          options={[
            "As fast as NumPy's own np.sqrt: it turns my_func into C",
            "About as slow as a Python loop: it still calls my_func once per number",
            "Faster than np.sqrt, because it skips type checks",
            "It runs on all the processor's cores at once",
          ]}
          answer={1}
          explanation={
            <>
              <code>np.vectorize</code> is there for convenience. It gives your function broadcasting, but inside it is still a loop that calls your
              function for each number. The documentation says so. To really vectorize, use array operations, such as <code>np.where</code>, or a
              compiler such as Numba.
            </>
          }
        />
      </Section>

      <Section id="broadcasting" title="Broadcasting: how shapes stretch" eyebrow="Core">
        <p>
          You used the row 1, 2, 3 twice, once for each student. NumPy does the same, <em>without making real copies</em>. It compares shapes from the right.
        </p>
        <StepsList
          items={[
            { title: "Line them up on the right", body: "Write one shape under the other. If one is shorter, put 1s on its left. (3,) becomes (1, 3)." },
            { title: "Check each pair of sizes", body: "The two numbers must be equal, or one of them must be 1. If not, you get a ValueError." },
            { title: "Stretch the 1s", body: "A size of 1 is used again and again until it matches. The answer has the bigger size in each place." },
          ]}
        />
        <p>
          <strong>In words:</strong> the sheet is (2, 3) and the row is (1, 3). The 3s match, and the 1 stretches to 2.
        </p>
        <p>
          Pick shapes and step through. Faded boxes are values used again.
        </p>
        <BroadcastAligner />
        <p>
          Stretching copies nothing. In the code, <code>broadcast_to</code> shows the row as if it had 2 rows. <code>strides</code> tells
          how far NumPy moves in memory to reach the next row and the next column. Then <code>[:, None]</code> turns a flat row into a column: the{" "}
          <code>:</code> means “keep all of it”, and <code>None</code> means “add a new direction of size 1”.
        </p>
        <CodeBlock
          code={`import numpy as np

row = np.array([1.0, 2.0, 3.0])
big = np.broadcast_to(row, (2, 3))
print(big)
print(big.strides)

col = np.array([10.0, 20.0, 30.0])[:, None]   # (3, 1)
print(col + np.arange(4.0))`}
          output={`[[1. 2. 3.]
 [1. 2. 3.]]
(0, 8)
[[10. 11. 12. 13.]
 [20. 21. 22. 23.]
 [30. 31. 32. 33.]]`}
        />
        <p>
          <strong>In words:</strong> the 0 in <code>(0, 8)</code> means “do not move for the next row”. So 1, 2, 3 are read again. The 8 is one
          number&apos;s size in bytes. <code>np.arange(4.0)</code> makes 0, 1, 2, 3, so the first row is 10 + 0, 10 + 1, and so on.
        </p>
        <ShapeQuiz />
        <Trap
          title="“no error means the numbers lined up correctly”"
          wrong={
            <>
              For <code>X = [[1, 2], [3, 4]]</code>, subtract each row&apos;s average with <code>X - X.mean(axis=1)</code>. It runs, and gives [[−0.5,
              −1.5], [1.5, 0.5]].
            </>
          }
          right={
            <>
              Use <code>X - X.mean(axis=1, keepdims=True)</code>. The averages 1.5 and 3.5 then stand up as a column. The answer is [[−0.5, 0.5], [−0.5,
              0.5]].
            </>
          }
          why="In a square grid the flat averages also fit the columns, so row i, column j loses row j's average."
        />
      </Section>

      <Section id="axis" title="axis= without guessing" eyebrow="Core">
        <p>
          The direction you walk is the <strong>axis</strong>, numbered from 0. In a table, axis 0 runs down the rows and axis 1 across the columns.
        </p>
        <p>
          <code>sum</code>, <code>mean</code> and <code>max</code> squeeze many numbers into one. The axis you name <strong>disappears</strong>.
        </p>
        <p>Choose an axis and press Collapse. Boxes of one colour merge.</p>
        <AxisCollapser />
        <Formula
          label="Reduction shape rule"
          tex={String.raw`\texttt{x.shape} = (d_0, \dots, d_k, \dots, d_{n-1}) \;\xrightarrow{\;\texttt{axis}=k\;}\; (d_0, \dots, d_{k-1}, d_{k+1}, \dots, d_{n-1})`}
          phoneTex={String.raw`\begin{gathered} (d_0, \dots, d_k, \dots, d_{n-1}) \\ \downarrow\ \texttt{axis}=k \\ (d_0, \dots, d_{k-1}, d_{k+1}, \dots, d_{n-1}) \end{gathered}`}
          where={[
            [String.raw`d_0, d_1, \dots`, "the sizes in the shape"],
            [String.raw`k`, "the axis you name"],
          ]}
        >
          <strong>In words:</strong> cross out size number k. The sheet is (2, 3). With <code>axis=0</code> you cross out the 2 and get (3,): 45, 55,
          65. With <code>axis=1</code> you get (2,): 60, 50.
        </Formula>
        <p>
          With <code>keepdims=True</code> the crossed-out size stays as a 1. The answer then stretches back over <Tex>{String.raw`\texttt{x}`}</Tex>.
          Negative numbers count from the end, so <code>axis=-1</code> is the last axis.
        </p>
        <p>
          The code rescales the marks two ways, then turns each row into shares. <code>std</code> is the typical distance from the average;{" "}
          <code>np.exp</code> raises e (about 2.72) to each value.
        </p>
        <CodeBlock
          title="Three jobs that use axis"
          code={`import numpy as np

X = np.array([[50.0, 60.0, 70.0],
              [40.0, 50.0, 60.0]])

# per subject
Z = (X - X.mean(axis=0)) / X.std(axis=0)
print(Z)

# per student, averages kept as a column
R = X - X.mean(axis=1, keepdims=True)
print(R)

# softmax: shares that add up to 1
S = X / 10
e = np.exp(S - S.max(axis=-1, keepdims=True))
P = e / e.sum(axis=-1, keepdims=True)
print(P.round(2))`}
          highlightLines={[7, 11]}
          output={`[[ 1.  1.  1.]
 [-1. -1. -1.]]
[[-10.   0.  10.]
 [-10.   0.  10.]]
[[0.09 0.24 0.67]
 [0.09 0.24 0.67]]`}
        />
        <p>
          <strong>In words:</strong> for Asha&apos;s maths, (50 − 45) ÷ 5 = 1. Her row minus 60 is −10, 0, 10. Higher marks get bigger shares, and
          subtracting the maximum first stops <code>exp</code> overflowing.
        </p>
        <QuickCheck
          question={
            <>
              <code>x</code> has shape <code>(2, 3, 4)</code>: 2 blocks, each with 3 rows and 4 columns. What is the shape of <code>x.sum(axis=1)</code>
              ?
            </>
          }
          options={["(3,)", "(2, 4)", "(2, 3)", "(2, 1, 4)"]}
          answer={1}
          explanation={
            <>
              Axis 1, the one of size 3, disappears, so (2, 4) is left. You get (2, 1, 4) only with <code>keepdims=True</code>. The answer (3,) comes
              from thinking “axis=1 means keep axis 1”.
            </>
          }
        />
      </Section>

      <Section id="views-copies" title="Views vs copies" eyebrow="Advanced">
        <p>
          Think of a window into a room, and a photo of the room. A <strong>view</strong> is a new window onto the same numbers, so changing it changes
          the original. A <strong>copy</strong> is the photo: it has its own numbers.
        </p>
        <p>
          Counting from 0, <code>a[1:4]</code> takes positions 1 to 3: a <strong>slice</strong>.{" "}
          <code>a[[0, 2]]</code> picks the positions you list. <code>a &gt; 5</code> gives True or False for each number, and <code>a[a &gt; 5]</code>{" "}
          keeps the True ones; this list of True and False is a <strong>mask</strong>.
        </p>
        <p>Change b below. Does a change too?</p>
        <ViewsVsCopies />
        <CompareTable
          head={["Operation", "Returns", "Why"]}
          rows={[
            [<code key="a">a[2:8:2]</code>, "View", "A start and a step"],
            [<code key="b">a.reshape(…)</code>, "View when possible", "It copies if the order in memory forces it"],
            [<code key="c">a.T</code>, "View", "Rows become columns"],
            [<code key="d">a.ravel()</code>, "View when possible", "Copies if numbers are not side by side"],
            [<code key="e">a.flatten()</code>, "Always a copy", "Documented"],
            [<code key="f">a[[0, 2, 5]]</code>, "Copy", "Fancy indexing: no fixed step"],
            [<code key="g">a[a &gt; 0]</code>, "Copy", "A mask is a kind of fancy indexing"],
            [<code key="h">a[a &gt; 0] = 0</code>, "Writes into a", "Left side of ="],
          ]}
        />
        <p>
          The next code uses one mask on each side of <code>=</code>. <code>reshape(3, 4)</code> arranges the numbers 0 to 11 in 3 rows of 4.{" "}
          <code>np.shares_memory</code> answers: do these two use the same numbers?
        </p>
        <CodeBlock
          title="The same mask, two different outcomes"
          code={`import numpy as np

a = np.arange(12.0).reshape(3, 4)

b = a[a > 5]     # mask on the RIGHT: a copy
b[:] = 0         # a is unchanged
print(a[2])

a[a > 5] = 0     # mask on the LEFT: writes into a
print(a[2])
print(np.shares_memory(a, a.ravel()), np.shares_memory(a.T, a.T.ravel()))
`}
          output={`[ 8.  9. 10. 11.]
[0. 0. 0. 0.]
True False`}
        />
        <p>
          <strong>In words:</strong> the last row, 8 to 11, survives changing <code>b</code> but not the left-hand mask. Flattening <code>a</code>{" "}
          gives a view; flattening <code>a.T</code> needs a copy.
        </p>
        <Callout kind="pitfall">
          <p>
            A view keeps the whole original array in memory. <code>small = huge[:10]</code> holds on to all of <code>huge</code> while{" "}
            <code>small</code> exists. If you only need a few rows, take <code>huge[:10].copy()</code> so that the big one can be freed.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: why some results can be views">
          <p>
            An array is a label (shape, strides, type, start) over a block of memory. If a new label can describe the result, NumPy can skip the copy.
          </p>
        </Callout>
      </Section>

      <Section id="in-practice" title="Vectorizing a real problem" eyebrow="In practice">
        <p>
          A common interview task: how far is every point on a map from every shop, without a loop? Take 2 points and 3 shops (<Tex>{String.raw`X \in \mathbb R^{n\times d}`}</Tex>,{" "}
          <Tex>{String.raw`Y \in \mathbb R^{m\times d}`}</Tex>: n points, m shops, d = 2 numbers each).
        </p>
        <SubHeading>Direct broadcasting</SubHeading>
        <p>
          The first way subtracts every shop from every point, then uses Pythagoras. <code>**</code> means “to the power of”. <code>None</code> adds
          a size of 1.
        </p>
        <CodeBlock
          code={`import numpy as np

X = np.array([[0.0, 0.0], [3.0, 4.0]])              # 2 points
Y = np.array([[0.0, 0.0], [6.0, 8.0], [3.0, 0.0]])  # 3 shops

diff = X[:, None, :] - Y[None, :, :]   # (2, 1, 2) - (1, 3, 2) gives (2, 3, 2)
D = np.sqrt((diff ** 2).sum(axis=-1))  # the last axis disappears: (2, 3)
print(diff.shape)
print(D)`}
          output={`(2, 3, 2)
[[ 0. 10.  3.]
 [ 5.  5.  4.]]`}
        />
        <p>
          <strong>In words:</strong> from (0, 0) to shop (6, 8) is √(36 + 64) = 10: row 0, column 1.
        </p>
        <p>
          Easy to read, but with 10,000 points, 10,000 shops and 100 numbers each, the middle grid needs 80 GB (10¹⁰ numbers).
        </p>
        <p>A second way uses school algebra, (a − b)² = a² + b² − 2ab, so the big grid is never built.</p>
        <Formula
          label="Squared distance, expanded"
          tex={String.raw`\lVert x_i - y_j\rVert^2 = \lVert x_i\rVert^2 + \lVert y_j\rVert^2 - 2\,x_i^\top y_j`}
          phoneTex={String.raw`\begin{gathered} \lVert x_i - y_j\rVert^2 = \\ \lVert x_i\rVert^2 + \lVert y_j\rVert^2 - 2\,x_i^\top y_j \end{gathered}`}
          where={[
            [String.raw`x_i,\ y_j`, "point number i and shop number j"],
            [String.raw`\lVert x_i\rVert^2`, "its numbers squared and added up"],
            [String.raw`x_i^\top y_j`, "multiply matching numbers, then add"],
          ]}
        >
          <strong>In words:</strong> take the point (3, 4) and the shop (6, 8). The squares are 9 + 16 = 25 and 36 + 64 = 100. The matching products are
          18 + 32 = 50. So 25 + 100 − 2 × 50 = 25, and the distance is 5.
        </Formula>
        <p>
          In code, <code>@</code> is matrix multiplication: it does that multiply-and-add for every pair at once. <code>.T</code> turns <code>Y</code>{" "}
          so that the sizes fit.
        </p>
        <CodeBlock
          code={`import numpy as np

X = np.array([[0.0, 0.0], [3.0, 4.0]])
Y = np.array([[0.0, 0.0], [6.0, 8.0], [3.0, 0.0]])
sq = (X**2).sum(axis=1)[:, None] + (Y**2).sum(axis=1)[None, :] - 2 * X @ Y.T
print(np.sqrt(np.maximum(sq, 0)))      # no tiny negatives from rounding`}
          highlightLines={[5]}
          output={`[[ 0. 10.  3.]
 [ 5.  5.  4.]]`}
        />
        <p>
          <strong>In words:</strong> point squares (0, 25) form a column, shop squares (0, 100, 9) a row. They stretch to (2, 3).
        </p>
        <Callout kind="note" title="Going deeper: memory, and loops you cannot remove">
          <p>
            Memory: n × m for the second way, n × m × d for the first. <code>@</code> runs on a tuned maths library (BLAS).
          </p>
          <p>
            Some loops need step i − 1 first, or complex branching. Then say so. Use Numba (
            <code>@njit</code>) or Cython. Or use a ready function, such as <code>np.cumsum</code> or <code>scipy.signal.lfilter</code>. For huge middle arrays, use <code>out=</code>, <code>+=</code>, or work in pieces.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "The broadcasting rule in one line?", back: "Line up on the right. Each pair: equal, or one is 1. A missing size is 1." },
            { front: "Marks sheet (2, 3) + bonus [10, 20]. What happens?", back: "ValueError: 2 cannot match 3. Use [[10], [20]], shape (2, 1)." },
            { front: "What does axis=k do in sum or mean?", back: "Axis k disappears. keepdims=True keeps it as a 1." },
            { front: "Why is a NumPy array faster than a list in a loop?", back: "Raw numbers of one type sit side by side. The type is checked once, and the loop runs in C." },
            { front: "Why does stretching cost no memory?", back: "NumPy moves 0 bytes along the stretched axis, so it reads the same numbers again." },
            { front: "No error, so X - X.mean(axis=1) is right?", back: "No. On a square X it takes row j's average from column j. Use keepdims=True." },
            { front: "b = a[a > 0]; b[:] = 0. Does a change?", back: "No, that mask makes a copy. a[a > 0] = 0 does change a." },
            { front: "Sheet [[50,60,70],[40,50,60]]: mean(axis=0)?", back: "45, 55, 65: one average per subject. axis=1 gives 60, 50: one per student." },
          ]}
        />
        <Connections
          items={[
            { href: "/python/names-and-objects", title: "Names and objects", why: "Two names for one thing: the same surprise as a view." },
            { href: "/python/pandas-groupby", title: "pandas groupby", why: "Averages per group." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Why vectorize", body: "No Python work per number. About 1 µs per call." },
            { title: "Broadcasting rules", body: "Line up right, pad with 1s on the left. Sizes equal or 1. A 1 is read again (stride 0)." },
            { title: "Add an axis", body: "x[:, None] turns (n,) into a column (n, 1). x[None, :] gives a row (1, n)." },
            { title: "axis=k disappears", body: "x.sum(axis=k) removes axis k. keepdims=True keeps it as 1, so the result stretches back over x." },
            { title: "View vs copy", body: "Slices and .T give views, reshape usually does. Lists of positions and masks copy. Check with np.shares_memory." },
            { title: "Left side writes", body: "a[mask] = v and a[[i, j]] = v change a itself, although reading a[mask] makes a copy." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is a NumPy operation on a million floats so much faster than a Python loop?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> NumPy does the repeating in fast C code on raw numbers, not one Python object at a time.
                </p>
                <p>
                  A Python loop checks types, unboxes and makes new objects for every item. NumPy checks the dtype once and loops over raw numbers,
                  often with SIMD. Speedups of 10 to 100 times are typical, and dot products backed by BLAS can gain more. For a handful
                  of numbers, the call cost of about 1 µs can make NumPy slower.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "State the broadcasting rules. What is the shape of np.ones((8, 1, 6, 1)) + np.ones((7, 1, 5))?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the answer is (8, 7, 6, 5).
                </p>
                <p>Line up right, pad with 1s, and each pair must be equal or contain a 1: (8, 1, 6, 1) against (1, 7, 1, 5).</p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you subtract each row's mean from a 2-D array, and what goes wrong with X - X.mean(axis=1)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> keep the means as a column with <code>X - X.mean(axis=1, keepdims=True)</code>.
                </p>
                <p>
                  <code>X.mean(axis=1)</code> has shape (n,), which lines up with the <em>columns</em> of X. If X is (n, m) with n ≠ m and neither is 1,
                  you get a ValueError. If X is square, it silently subtracts row j&apos;s mean from column j. <code>X.mean(axis=1)[:, None]</code> also
                  works.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "b = a[a > 0]; b[:] = 0. Does a change? What about a[a > 0] = 0?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the first leaves <code>a</code> alone, the second changes it.
                </p>
                <p>
                  A mask on the right-hand side returns a copy, so you zero the copy. On the left-hand side, <code>a[mask] = 0</code> is{" "}
                  <code>a.__setitem__(mask, 0)</code>, which writes into a&apos;s own memory. By contrast, <code>b = a[1:4]; b[:] = 0</code>{" "}
                  <em>does</em> change <code>a</code>, because a slice is a view.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What's the difference between ravel(), flatten() and reshape(-1)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> all three give a flat array, but only <code>flatten()</code> always copies.
                </p>
                <p>
                  <code>ravel()</code> returns a view when the numbers already sit side by side in the wanted order, and usually copies otherwise.{" "}
                  <code>reshape(-1)</code> (the −1 means “work out this size”) returns a view whenever one fixed step can describe the result. So for{" "}
                  <code>a[::2]</code>, <code>reshape(-1)</code> is a view while <code>ravel()</code> is a copy. After a transpose of a table, both
                  usually copy. If you will write into the result, use <code>flatten()</code> or <code>.copy()</code>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What does axis=0 mean in X.sum(axis=0) for a samples-by-features matrix?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> add down the rows, giving one total per column.
                </p>
                <p>
                  The sum runs over the samples (rows), so (n, d) becomes (d,), one total per feature. “The axis you name is the axis you lose.”
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Compute the pairwise Euclidean distance matrix between X (n, d) and Y (m, d) without loops. What are the memory trade-offs?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> broadcasting is easy to read but uses much memory; the expanded square uses far less.
                </p>
                <p>
                  Direct: square <code>X[:, None, :] - Y[None, :, :]</code>, sum the last axis, take the root. Memory grows as n × m × d.
                </p>
                <p>
                  Better: expand <Tex>{String.raw`\lVert x-y\rVert^2 = \lVert x\rVert^2 + \lVert y\rVert^2 - 2x^\top y`}</Tex>. Use (n, 1) and (1, m) sums, and <code>X @ Y.T</code> for the last term. Memory grows as n × m, and BLAS does the multiply. Set
                  tiny negatives to 0, or use <code>scipy.spatial.distance.cdist</code>.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your vectorized pipeline is slower and uses far more memory than expected. What do you look for?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> look for hidden extra arrays and hidden copies.
                </p>
                <p>
                  <code>a * 2 + b * 3 - c</code> builds extra full-size arrays on the way. Write into existing arrays (<code>np.multiply(a, 2, out=buf)</code>, <code>+=</code>), combine steps with numexpr or Numba, and split work that
                  broadcasts to huge shapes into pieces.
                </p>
                <p>
                  Also check for hidden copies (fancy indexing in a loop, <code>reshape</code>), upcasts (to float64) and object arrays.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
