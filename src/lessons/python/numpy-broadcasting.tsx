import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AxisCollapser, BroadcastAligner, ShapeQuiz, VectorRace, ViewsVsCopies } from "./widgets/numpy-broadcasting";

export default function NumpyBroadcasting() {
  return (
    <>
      <Lead>
        <p>
          Almost every data-science screen has a NumPy question hiding in it: &quot;vectorize this loop&quot;, &quot;what shape comes out?&quot;,
          &quot;why did my original array change?&quot;. They all reduce to four ideas: why loops are slow, how broadcasting stretches shapes, what{" "}
          <code>axis=</code> collapses, and when an array shares memory with another. By the end you&apos;ll predict output shapes before running code
          and spot aliasing bugs on sight.
        </p>
      </Lead>

      <Section id="why-vectorize" title="Why Python loops are slow" eyebrow="Basics">
        <p>
          A Python list doesn&apos;t store numbers. It stores <strong>pointers to float objects</strong>, each a 24-byte heap allocation with a
          reference count and a type pointer. Adding two of them means the interpreter dispatches several bytecodes, checks both types, unboxes the
          values, adds them, and boxes the answer into a brand-new object. A NumPy array stores raw 8-byte doubles back to back, checks the dtype{" "}
          <em>once</em>, and runs a compiled C loop that the CPU can feed with SIMD instructions.
        </p>
        <VectorRace />
        <Callout kind="intuition">
          <p>
            Vectorization doesn&apos;t make arithmetic faster. It removes everything <em>around</em> the arithmetic: dispatch, type checks, boxing,
            refcounting and cache misses. The flip side is a fixed cost of about a microsecond per NumPy call, so on a handful of numbers plain
            Python can win.
          </p>
        </Callout>
        <QuickCheck
          question={
            <>
              You wrap a Python function with <code>f = np.vectorize(my_func)</code> and call <code>f(arr)</code> on a million elements. Roughly how
              fast is it?
            </>
          }
          options={[
            "As fast as a ufunc like np.sqrt: it compiles my_func to C",
            "About as slow as a Python loop: it still calls my_func once per element",
            "Faster than a ufunc, because it skips type checks",
            "It runs in parallel on all cores",
          ]}
          answer={1}
          explanation={
            <>
              <code>np.vectorize</code> is a convenience wrapper that gives you broadcasting semantics, but internally it&apos;s a loop that calls your
              Python function per element. The NumPy docs say so directly. To really vectorize, rewrite with array operations (ufuncs,{" "}
              <code>np.where</code>, boolean masks) or compile with Numba.
            </>
          }
        />
      </Section>

      <Section id="broadcasting" title="Broadcasting: how shapes stretch" eyebrow="Core">
        <p>
          Elementwise operations need operands of the same shape. Broadcasting is NumPy&apos;s rule for making them the same <em>without copying</em>
          . Compare shapes from the right:
        </p>
        <StepsList
          items={[
            { title: "Align right", body: "Write both shapes right-aligned. If one has fewer dimensions, pad it with 1s on the left." },
            { title: "Check each axis", body: "Each pair of sizes must be equal, or one of them must be 1. Otherwise: ValueError." },
            { title: "Stretch the 1s", body: "Axes of size 1 are repeated to match the other size. The result takes the larger size on every axis." },
          ]}
        />
        <BroadcastAligner />
        <p>
          The stretch is free because NumPy sets the <strong>stride</strong> of a broadcast axis to 0: stepping along it doesn&apos;t move through
          memory, so the same element is read again. You can see it directly:
        </p>
        <CodeBlock
          code={`row = np.arange(3.0)                      # shape (3,)
big = np.broadcast_to(row, (4, 3))        # looks like 4 rows...
big.strides                                # (0, 8): axis 0 never moves in memory

col = np.array([10., 20., 30.])[:, None]  # (3,) -> (3, 1): add an axis with None
col + np.arange(4.0)                       # (3, 1) + (4,) -> (3, 4) "outer sum"`}
          output={`(0, 8)
array([[10., 11., 12., 13.],
       [20., 21., 22., 23.],
       [30., 31., 32., 33.]])`}
        />
        <ShapeQuiz />
        <Callout kind="pitfall">
          <p>
            Broadcasting can <em>succeed</em> and still be wrong. For a square matrix, <code>X - X.mean(axis=1)</code> has shape (n, n) − (n,), which
            broadcasts the row means across <em>columns</em>: every element gets the wrong mean subtracted and no error tells you. Write{" "}
            <code>X - X.mean(axis=1, keepdims=True)</code> (or <code>[:, None]</code>) so the intent is encoded in the shape.
          </p>
        </Callout>
      </Section>

      <Section id="axis" title="axis= without guessing" eyebrow="Core">
        <p>
          A reduction like <code>sum</code>, <code>mean</code> or <code>max</code> with <code>axis=k</code> combines all elements that differ only in
          their index along axis <code>k</code>. So axis <code>k</code> <strong>disappears</strong> from the shape. For a table with rows as samples
          and columns as features, <code>axis=0</code> gives one number per feature, <code>axis=1</code> one per sample.
        </p>
        <AxisCollapser />
        <Formula
          label="Reduction shape rule"
          tex={String.raw`\texttt{x.shape} = (d_0, \dots, d_k, \dots, d_{n-1}) \;\xrightarrow{\;\texttt{axis}=k\;}\; (d_0, \dots, d_{k-1}, d_{k+1}, \dots, d_{n-1})`}
        >
          With <code>keepdims=True</code> the reduced axis stays as a 1 instead of vanishing, so the result broadcasts straight back against{" "}
          <Tex>{String.raw`\texttt{x}`}</Tex>. Negative axes count from the end: <code>axis=-1</code> is always the last one.
        </Formula>
        <CodeBlock
          title="The two standardizations everyone writes"
          code={`X = np.random.default_rng(0).normal(size=(100, 5))   # 100 samples, 5 features

# per feature (column): reduce over samples, axis=0 -> shape (5,) broadcasts fine
Z = (X - X.mean(axis=0)) / X.std(axis=0)

# per sample (row): reduce over features, axis=1 -> keep it as (100, 1)
R = X - X.mean(axis=1, keepdims=True)

# softmax over the last axis, numerically stable
e = np.exp(X - X.max(axis=-1, keepdims=True))
P = e / e.sum(axis=-1, keepdims=True)`}
          highlightLines={[4, 7]}
        />
        <QuickCheck
          question={
            <>
              <code>x</code> has shape <code>(2, 3, 4)</code>. What is the shape of <code>x.sum(axis=1)</code>?
            </>
          }
          options={["(3,)", "(2, 4)", "(2, 3)", "(2, 1, 4)"]}
          answer={1}
          explanation={
            <>
              Axis 1 (the one of size 3) disappears, leaving (2, 4). You get (2, 1, 4) only with <code>keepdims=True</code>. A tempting wrong answer is
              (3,), which comes from thinking &quot;axis=1 means keep axis 1&quot;.
            </>
          }
        />
      </Section>

      <Section id="views-copies" title="Views vs copies" eyebrow="Advanced">
        <p>
          An ndarray is a header (shape, strides, dtype, offset) pointing into a buffer. Any operation that can describe its result with a new header
          over the <strong>same buffer</strong> returns a <em>view</em>; anything else must <em>copy</em>. That one fact explains which operations
          alias:
        </p>
        <ViewsVsCopies />
        <CompareTable
          head={["Operation", "Returns", "Why"]}
          rows={[
            [<code key="a">a[2:8:2]</code>, "View", "Basic slicing is offset + stride arithmetic"],
            [<code key="b">a.reshape(…)</code>, "View when possible", "Copies only if the memory layout can't be expressed (e.g. after a transpose)"],
            [<code key="c">a.T</code>, "View", "Swaps strides; result is no longer C-contiguous"],
            [<code key="d">a.ravel()</code>, "View when possible", "Contiguous input → view; otherwise copy"],
            [<code key="e">a.flatten()</code>, "Always a copy", "Documented to return a copy"],
            [<code key="f">a[[0, 2, 5]]</code>, "Copy", "Fancy indexing: arbitrary order can't be a stride"],
            [<code key="g">a[a &gt; 0]</code>, "Copy", "Boolean indexing is fancy indexing"],
            [<code key="h">a[a &gt; 0] = 0</code>, "Writes into a", "Assignment calls __setitem__ on a itself"],
          ]}
        />
        <CodeBlock
          title="The same mask, two different outcomes"
          code={`a = np.arange(12.0).reshape(3, 4)

b = a[a > 5]     # boolean index on the RIGHT: a copy
b[:] = 0         # a is unchanged

a[a > 5] = 0     # boolean index on the LEFT: writes into a
np.shares_memory(a, a.ravel()), np.shares_memory(a.T, a.T.ravel())`}
          output={`(True, False)`}
        />
        <Callout kind="pitfall">
          <p>
            Views keep their whole base buffer alive. <code>small = huge[:10]</code> holds on to all of <code>huge</code> for as long as{" "}
            <code>small</code> exists. If you only need a few rows of a large array, take <code>huge[:10].copy()</code> and let the big one be freed.
          </p>
        </Callout>
      </Section>

      <Section id="in-practice" title="Vectorizing a real problem" eyebrow="In practice">
        <p>
          The classic interview task: distances between every point in <Tex>{String.raw`X \in \mathbb R^{n\times d}`}</Tex> and every point in{" "}
          <Tex>{String.raw`Y \in \mathbb R^{m\times d}`}</Tex>, no loops. Broadcasting gives a direct answer; a little algebra gives a better one.
        </p>
        <SubHeading>Direct broadcasting</SubHeading>
        <CodeBlock
          code={`diff = X[:, None, :] - Y[None, :, :]   # (n, 1, d) - (1, m, d) -> (n, m, d)
D = np.sqrt((diff ** 2).sum(axis=-1))  # reduce d -> (n, m)`}
        />
        <p>
          Correct and readable, but it materializes an (n, m, d) temporary. With n = m = 10,000 and d = 100 that&apos;s 10¹⁰ doubles, 80 GB. Expand
          the square instead:
        </p>
        <Formula
          label="Squared distance, expanded"
          tex={String.raw`\lVert x_i - y_j\rVert^2 = \lVert x_i\rVert^2 + \lVert y_j\rVert^2 - 2\,x_i^\top y_j`}
        >
          The first two terms are a column vector (n, 1) and a row vector (1, m) that broadcast to (n, m); the cross term is one matrix product{" "}
          <Tex>{String.raw`XY^\top`}</Tex>, which runs on optimized BLAS. Peak memory drops to (n, m).
        </Formula>
        <CodeBlock
          code={`sq = (X**2).sum(axis=1)[:, None] + (Y**2).sum(axis=1)[None, :] - 2 * X @ Y.T
D = np.sqrt(np.maximum(sq, 0))         # clip tiny negatives from rounding`}
          highlightLines={[2]}
        />
        <Callout kind="tip">
          <p>
            When you can&apos;t vectorize (a recurrence where step i needs step i−1, or complex branching), say so and reach for Numba{" "}
            <code>@njit</code>, Cython, or a library routine (<code>np.cumsum</code>, <code>scipy.signal.lfilter</code>) that already implements the
            loop in C. For huge temporaries, use in-place ops (<code>out=</code>, <code>+=</code>) or chunk the work.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Why vectorize", body: "Removes per-element interpreter work (dispatch, type checks, boxing). ~1 µs call overhead, so tiny arrays may not benefit." },
            { title: "Broadcasting rules", body: "Right-align shapes, pad with 1s on the left; each axis equal or 1; size-1 axes stretch via stride 0." },
            { title: "Add an axis", body: "x[:, None] turns (n,) into (n, 1) so it broadcasts down columns; x[None, :] gives (1, n)." },
            { title: "axis=k disappears", body: "x.sum(axis=k) removes axis k. keepdims=True keeps it as 1 so the result broadcasts back against x." },
            { title: "View vs copy", body: "Basic slicing, reshape, .T are views; fancy and boolean indexing copy. Check with np.shares_memory." },
            { title: "Left-hand side writes", body: "a[mask] = v and a[[i, j]] = v modify a in place, even though reading a[mask] copies." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is a NumPy operation on a million floats so much faster than a Python loop?",
            a: (
              <p>
                The loop runs the interpreter once per element: bytecode dispatch, dynamic type checks, unboxing two float objects and allocating a new
                one, refcount updates, and a pointer chase to wherever each object lives on the heap. NumPy stores raw doubles contiguously, checks the
                dtype once, and runs a compiled loop that uses SIMD and streams memory predictably. Typical speedups are 10–100×; reductions backed by
                BLAS (dot products) can be more. For a handful of elements the ~1 µs call overhead can make NumPy slower.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "State the broadcasting rules. What is the shape of np.ones((8, 1, 6, 1)) + np.ones((7, 1, 5))?",
            a: (
              <p>
                Right-align the shapes, pad the shorter with leading 1s, and require each pair to be equal or contain a 1; size-1 axes stretch. Aligned:
                (8, 1, 6, 1) with (1, 7, 1, 5) gives <strong>(8, 7, 6, 5)</strong>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you subtract each row's mean from a 2-D array, and what goes wrong with X - X.mean(axis=1)?",
            a: (
              <p>
                <code>X.mean(axis=1)</code> has shape (n,), which right-aligns with the <em>columns</em> of X. If X is (n, m) with n ≠ m you get a
                ValueError; if X is square it silently subtracts row i&apos;s mean from column i. Use <code>X - X.mean(axis=1, keepdims=True)</code> or{" "}
                <code>X - X.mean(axis=1)[:, None]</code> so the means form an (n, 1) column.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "b = a[a > 0]; b[:] = 0. Does a change? What about a[a > 0] = 0?",
            a: (
              <p>
                The first doesn&apos;t touch <code>a</code>: boolean indexing on the right-hand side returns a copy, so you zero the copy. The second
                does: on the left-hand side, <code>a[mask] = 0</code> is <code>a.__setitem__(mask, 0)</code>, which writes into a&apos;s buffer. By
                contrast, <code>b = a[1:4]; b[:] = 0</code> <em>does</em> change a, because basic slicing returns a view.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What's the difference between ravel(), flatten() and reshape(-1)?",
            a: (
              <p>
                All three return a 1-D array. <code>flatten()</code> always copies. <code>ravel()</code> and <code>reshape(-1)</code> return a view
                when the data is already contiguous in the requested order and copy otherwise (for example after a transpose). If you&apos;re going to
                write into the result, use <code>flatten()</code> or an explicit <code>.copy()</code> so you never mutate the source by accident.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What does axis=0 mean in X.sum(axis=0) for a samples-by-features matrix?",
            a: (
              <p>
                It sums <em>along</em> axis 0, over the samples, and that axis disappears: an (n, d) array becomes (d,), one total per feature. The
                mnemonic &quot;the axis you name is the axis you lose&quot; works for any number of dimensions.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Compute the pairwise Euclidean distance matrix between X (n, d) and Y (m, d) without loops. What are the memory trade-offs?",
            a: (
              <>
                <p>
                  Direct: <code>X[:, None, :] - Y[None, :, :]</code> gives an (n, m, d) difference tensor; square, sum over the last axis, take the
                  square root. Memory is O(nmd), which explodes for large inputs.
                </p>
                <p>
                  Better: expand <Tex>{String.raw`\lVert x-y\rVert^2 = \lVert x\rVert^2 + \lVert y\rVert^2 - 2x^\top y`}</Tex>. Row norms as (n, 1),
                  column norms as (1, m), and <code>X @ Y.T</code> for the cross term: O(nm) memory and a BLAS matrix multiply. Clip negatives from
                  floating-point cancellation before the square root, or use <code>scipy.spatial.distance.cdist</code>.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your vectorized pipeline is slower and uses far more memory than expected. What do you look for?",
            a: (
              <p>
                Hidden temporaries: <code>a * 2 + b * 3 - c</code> allocates a full-size array per intermediate, so a memory-bound pipeline spends its
                time writing and re-reading RAM. Use in-place operations (<code>np.multiply(a, 2, out=buf)</code>, <code>+=</code>), fuse expressions
                with numexpr or Numba, and chunk work that broadcasts to huge shapes. Also check for accidental copies (fancy indexing inside a loop,
                non-contiguous arrays forcing <code>reshape</code> to copy), dtype upcasts (int to float64, float32 to float64), and object arrays,
                which fall back to Python-speed per-element calls.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
