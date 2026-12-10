import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AmortizedAppend, BigOProof, ComplexityQuiz, GrowthRace } from "./widgets/big-o";

export default function BigO() {
  return (
    <>
      <Lead>
        <p>
          Every coding interview answer ends the same way: &quot;this runs in O(n log n) time and O(n) space.&quot; Interviewers don&apos;t want the
          label recited, they want to see you <em>derive</em> it from the code and know what it means for a million inputs. By the end of this page
          you&apos;ll read complexity straight off loops and recursion, explain why constants don&apos;t matter, and defend an amortized bound.
        </p>
      </Lead>

      <Section id="growth" title="Count steps, not seconds" eyebrow="Basics">
        <p>
          Wall-clock time depends on the machine, the language and the weather. Big-O ignores all of that and asks one question:{" "}
          <strong>how does the number of basic steps grow as the input size n grows?</strong> A basic step is anything that takes constant time:
          an addition, a comparison, an array index, a dictionary lookup.
        </p>
        <p>
          The classes below cover almost every interview answer. At small n they are indistinguishable. Push n up and watch them separate by
          orders of magnitude.
        </p>
        <GrowthRace />
        <CompareTable
          head={["Class", "Typical source", "When n doubles, the work…"]}
          rows={[
            ["O(1)", "Index an array, hash lookup, push/pop a stack", "stays the same"],
            ["O(log n)", "Binary search, balanced-tree lookup, halving loops", "grows by one step"],
            ["O(n)", "One pass over the input", "doubles"],
            ["O(n log n)", "Good comparison sorts, divide and conquer", "slightly more than doubles"],
            ["O(n²)", "All pairs, nested loops over the input", "quadruples"],
            ["O(2ⁿ)", "All subsets, naive recursion that branches twice", "is squared"],
          ]}
        />
        <QuickCheck
          question="An O(n²) routine takes 2 seconds on 10,000 items. Roughly how long will it take on 100,000 items?"
          options={["20 seconds", "200 seconds", "2,000 seconds", "About 2.5 seconds"]}
          answer={1}
          explanation={
            <>
              n grew 10×, so n² grows 10² = 100×: about 200 seconds. This &quot;ratio trick&quot; is the most useful thing Big-O gives you in practice:
              predict the effect of scaling without knowing the constant.
            </>
          }
        />
      </Section>

      <Section id="definition" title="What O, Ω and Θ actually say" eyebrow="The math">
        <p>
          Big-O is an <strong>upper bound that holds eventually</strong>, up to a constant factor. Formally:
        </p>
        <Formula
          label="Big-O, Big-Omega, Big-Theta"
          tex={String.raw`f(n) = O(g(n)) \iff \exists\, c > 0,\ n_0 \ \text{ such that }\ f(n) \le c\,g(n)\ \text{ for all } n \ge n_0`}
          where={[
            [String.raw`f = \Omega(g)`, "lower bound: f(n) ≥ c·g(n) eventually"],
            [String.raw`f = \Theta(g)`, "tight: both O(g) and Ω(g)"],
            [String.raw`c`, "any constant multiplier you like"],
            [String.raw`n_0`, "the point after which the bound must always hold"],
          ]}
        >
          Two freedoms make this definition useful: you may scale g by any constant c, and you may ignore everything before n₀. Those two
          freedoms are exactly why constants and lower-order terms disappear.
        </Formula>
        <p>
          To show <Tex>{String.raw`f(n) = 2n^2 + 30n + 200`}</Tex> is <Tex>{String.raw`O(n^2)`}</Tex>, you only need one pair (c, n₀). Find one
          yourself:
        </p>
        <BigOProof />
        <p>That experiment is the whole justification for the simplification rules you use every day:</p>
        <ul>
          <li>
            <strong>Drop constant factors.</strong> <Tex>{String.raw`5n`}</Tex> and <Tex>{String.raw`n/2`}</Tex> are both <Tex>{String.raw`O(n)`}</Tex>:
            absorb the constant into c.
          </li>
          <li>
            <strong>Drop lower-order terms.</strong> <Tex>{String.raw`n^2 + 100n`}</Tex> is <Tex>{String.raw`O(n^2)`}</Tex>: past some n₀ the extra
            term is smaller than n² itself, so c = 2 covers it.
          </li>
          <li>
            <strong>Sequential code adds, nested code multiplies.</strong> <Tex>{String.raw`O(f) + O(g) = O(\max(f, g))`}</Tex> and a loop of f
            iterations doing O(g) work is <Tex>{String.raw`O(f \cdot g)`}</Tex>.
          </li>
          <li>
            <strong>The log base doesn&apos;t matter.</strong> <Tex>{String.raw`\log_2 n = \log_{10} n / \log_{10} 2`}</Tex>, a constant factor, so
            we just write <Tex>{String.raw`O(\log n)`}</Tex>.
          </li>
          <li>
            <strong>Different inputs keep different letters.</strong> Looping over a list of n and a list of m is <Tex>{String.raw`O(n + m)`}</Tex>,
            not O(n), unless you know m ≤ n.
          </li>
        </ul>
        <Callout kind="pitfall">
          <p>
            O/Ω/Θ (bound type) and best/average/worst case (which input) are two separate axes. &quot;Quicksort is O(n²)&quot; is a true statement
            about its worst case; its average case is Θ(n log n). In interviews, say which case you mean, and give the tightest bound you can: calling
            binary search &quot;O(n)&quot; is technically true and still a wrong answer.
          </p>
        </Callout>
      </Section>

      <Section id="reading-code" title="Reading complexity off code" eyebrow="Core">
        <p>You almost never need the formal definition during an interview. You need a reliable procedure:</p>
        <StepsList
          items={[
            { title: "Simple statements are O(1)", body: "Arithmetic, comparisons, indexing, assignments, dict/set lookups (on average)." },
            { title: "A loop costs (number of iterations) × (cost of the body)", body: "Find what makes the loop stop and how fast the loop variable approaches it." },
            { title: "Add sequential blocks, multiply nested ones", body: "Then keep only the dominant term." },
            { title: "Multiplying or dividing the loop variable gives a log", body: "i *= 2 or i //= 2 runs about log₂ n times." },
            { title: "Recursion: count the calls, times the work per call", body: "Or write a recurrence like T(n) = 2T(n/2) + O(n) and solve it." },
            { title: "Expand every library call", body: "x in list, list.pop(0), slicing, sorted() and str concatenation all hide loops." },
          ]}
        />
        <ComplexityQuiz />
        <SubHeading>Hidden costs in Python</SubHeading>
        <CompareTable
          head={["Operation", "Cost", "Note"]}
          rows={[
            [<code key="a">x in lst</code>, "O(n)", "Linear scan. Use a set for repeated membership tests."],
            [<code key="b">x in st</code>, "O(1) average", "Hash lookup; O(n) worst case with pathological collisions."],
            [<code key="c">lst.append(x)</code>, "O(1) amortized", "Occasional O(n) resize, paid for in advance (see below)."],
            [<code key="d">lst.pop(0)</code>, "O(n)", "Shifts every element. deque.popleft() is O(1)."],
            [<code key="e">lst[i:j]</code>, "O(j − i)", "Slicing copies. Recursion on slices is a classic hidden O(n²)."],
            [<code key="f">sorted(lst)</code>, "O(n log n)", "Timsort; O(n) on already-sorted runs."],
            [
              <span key="g">
                <code>s += ch</code> in a loop
              </span>,
              "O(n) per step", "Strings are immutable; build a list and ''.join() it."],
            [<code key="h">min(lst)</code>, "O(n)", "Calling it inside a loop makes the loop quadratic."],
          ]}
        />
        <SubHeading>Recurrences you should recognize on sight</SubHeading>
        <CompareTable
          head={["Recurrence", "Solution", "Example"]}
          rows={[
            ["T(n) = T(n/2) + O(1)", "O(log n)", "Binary search"],
            ["T(n) = T(n−1) + O(1)", "O(n)", "Recursive sum, linked-list traversal"],
            ["T(n) = 2T(n/2) + O(1)", "O(n)", "Tree traversal, recursive max"],
            ["T(n) = 2T(n/2) + O(n)", "O(n log n)", "Merge sort"],
            ["T(n) = T(n−1) + O(n)", "O(n²)", "Selection sort, quicksort's worst case"],
            ["T(n) = 2T(n−1) + O(1)", "O(2ⁿ)", "Towers of Hanoi, naive subset recursion"],
          ]}
        />
      </Section>

      <Section id="amortized" title="Amortized analysis: the cost of append" eyebrow="Advanced">
        <p>
          A Python list is a dynamic array: a block of memory with some spare room. Appending into spare room is one write. When the room runs out,
          the list allocates a bigger block and copies everything over, an O(n) operation. So is <code>append</code> O(n)? Watch what the
          resizes cost when you average them over every append.
        </p>
        <AmortizedAppend />
        <Formula
          label="Why doubling gives O(1) per append"
          tex={String.raw`\text{total}(n) = \underbrace{n}_{\text{writes}} + \underbrace{(1 + 2 + 4 + \dots + 2^k)}_{\text{copies},\ 2^k < n} = n + (2^{k+1} - 1) < n + 2n = 3n`}
        >
          The copies form a geometric series dominated by its last term, which is smaller than n. So n appends cost less than 3n steps in total, an
          amortized cost below 3 per append. With fixed-size growth (+k slots) the copies are k + 2k + 3k + …, an arithmetic series of about n²/2k:
          O(n) amortized per append.
        </Formula>
        <Callout kind="definition">
          <p>
            <strong>Amortized cost</strong> is the worst-case total cost of any sequence of n operations, divided by n. No randomness is involved, unlike
            average-case analysis. A handy picture (the banker&apos;s method): charge every append 3 coins, spend 1 on its own write and save 2. When
            the array of size m doubles, the m/2 appends since the last resize have saved m coins, exactly enough to pay for copying m items.
          </p>
        </Callout>
        <Callout kind="note">
          <p>
            CPython over-allocates by roughly 1/8 plus a small constant rather than doubling. Any growth by a constant <em>factor</em> greater than 1
            keeps append amortized O(1); the factor only changes the constant (and the memory wasted).
          </p>
        </Callout>
        <QuickCheck
          question="A dynamic array grows by a fixed 1,000 extra slots every time it fills up. What is the total cost of n appends?"
          options={["O(n): 1,000 is a big buffer", "O(n log n)", "O(n²)", "O(n / 1000)"]}
          answer={2}
          explanation={
            <>
              Resizes happen every 1,000 appends and copy 1,000, 2,000, 3,000, … items: about n²/2000 copies in total. The 1/2000 is just a constant,
              so the total is Θ(n²) and each append is O(n) amortized. Only geometric growth gives amortized O(1).
            </>
          }
        />
      </Section>

      <Section id="space" title="Space complexity" eyebrow="Advanced">
        <p>
          Space complexity counts the <strong>extra</strong> memory an algorithm needs as n grows (auxiliary space), usually excluding the input and
          sometimes the output; say which convention you use. The item people forget is the <strong>call stack</strong>: every pending recursive
          call holds a frame.
        </p>
        <CodeBlock
          title="Same answer, three different costs"
          code={`def total_loop(a):           # O(n) time, O(1) extra space
    s = 0
    for x in a:
        s += x
    return s

def total_rec(a, i=0):       # O(n) time, O(n) space: n stack frames
    if i == len(a):
        return 0
    return a[i] + total_rec(a, i + 1)

def total_slice(a):          # O(n²) time AND O(n²) space
    if not a:
        return 0
    return a[0] + total_slice(a[1:])   # a[1:] copies n-1 items`}
          highlightLines={[15]}
        />
        <QuickCheck
          question={
            <>
              Why is <code>total_slice</code> O(n²) in <em>space</em>, not just time?
            </>
          }
          options={[
            "Python integers grow without bound",
            "Each pending frame still holds its own slice, and the slices have sizes n−1, n−2, …, 1",
            "Recursion always uses O(n²) memory",
            "It isn't: slices are views, so space is O(n)",
          ]}
          answer={1}
          explanation={
            <>
              List slices in Python are copies, not views (NumPy slices are views). At the deepest point all n frames are alive, each holding a
              slice: (n−1) + (n−2) + … + 1 ≈ n²/2 elements. Passing an index instead fixes both time and space.
            </>
          }
        />
        <Callout kind="pitfall">
          <p>
            Python&apos;s default recursion limit is about 1,000 frames. A recursive DFS over a 100,000-node path graph or linked list raises{" "}
            <code>RecursionError</code>. Convert deep recursion to a loop with an explicit stack, which also makes the O(depth) space visible.
          </p>
        </Callout>
        <p>Most interview optimizations are a trade between the two resources:</p>
        <CompareTable
          head={["Problem", "Slow, lean", "Fast, uses memory"]}
          rows={[
            ["Two-sum", "All pairs: O(n²) time, O(1) space", "Hash map: O(n) time, O(n) space"],
            ["Fibonacci", "Naive recursion: O(φⁿ) time, O(n) stack", "Iterative: O(n) time, O(1) space"],
            ["Contains duplicate", "Sort then scan: O(n log n), O(1) extra*", "Set: O(n) time, O(n) space"],
            ["Range-sum queries", "Re-sum each query: O(n) per query", "Prefix sums: O(n) build, O(1) per query"],
          ]}
          caption="* In-place sort; Python's list.sort() itself uses up to O(n) temporary memory."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "What Big-O measures", body: "Growth of the step count as n grows, up to a constant factor and for large enough n." },
            { title: "The ladder", body: "1 < log n < n < n log n < n² < 2ⁿ < n!. At 10⁹ ops/s, n² hits one second near n ≈ 31,600; 2ⁿ near n = 30." },
            { title: "Simplify", body: "Drop constants and lower-order terms; add sequential parts, multiply nested parts; keep separate letters for separate inputs." },
            { title: "Logs", body: "Any loop that halves or doubles its variable is O(log n). Base doesn't matter." },
            { title: "Amortized", body: "Geometric resizing makes append O(1) amortized: total < 3n for n appends. Additive growth makes it O(n)." },
            { title: "Space", body: "Count auxiliary memory, including recursion depth and hidden copies (slices, sorted(), string concatenation)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between O, Ω and Θ?",
            a: (
              <p>
                O is an asymptotic upper bound (f grows no faster than g, up to a constant, past some n₀), Ω is a lower bound, and Θ means both, a tight
                bound. Merge sort is Θ(n log n) in every case. Insertion sort is O(n²) and Ω(n): Θ(n²) in the worst case, Θ(n) on sorted input. In
                interviews &quot;Big-O&quot; usually means &quot;tight bound for the worst case,&quot; so give the tightest one you can justify.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What's the time complexity of: for i in range(n): for j in range(i): work()",
            a: (
              <p>
                The inner loop runs 0, 1, 2, …, n−1 times, so work() runs n(n−1)/2 times. That is Θ(n²): the 1/2 is a constant and −n/2 is a
                lower-order term. Triangular loops are still quadratic.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Resizing a list copies every element. Why is append still called O(1)?",
            a: (
              <p>
                Because the capacity grows geometrically. Resizes happen at sizes 1, 2, 4, …, so the total copying for n appends is 1 + 2 + … + 2ᵏ &lt;
                2n, and the total work is under 3n. Spread over n appends that is O(1) <em>amortized</em>: a guarantee on the total of any sequence,
                not a probabilistic average. A single append can still cost O(n), which matters for latency-sensitive code.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is O(n + m) the same as O(n)? When can you simplify it?",
            a: (
              <p>
                Only if you know m = O(n). For a graph, BFS is O(V + E), and E can be as large as V², so writing O(V) would be wrong for dense graphs.
                Keep a separate letter for every independent input size; simplify only with a stated relationship (e.g. &quot;m ≤ n, so O(n)&quot;).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your O(n log n) solution is slower than a colleague's O(n²) one on the test data. How can that be?",
            a: (
              <p>
                Big-O hides constants and only describes large n. For small n (say 50) a tight O(n²) loop over a contiguous array can beat an O(n log n)
                algorithm with heavy constant factors, allocations, pointer chasing or poor cache behavior. That is why production sorts like Timsort
                switch to insertion sort for small runs. Measure at the input sizes you actually expect.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What's the complexity of: for i in range(1, n+1): for j in range(i, n+1, i): work()",
            a: (
              <>
                <p>
                  For each i the inner loop visits multiples of i: about n/i iterations. Total ≈ n/1 + n/2 + … + n/n = n·H(n), where H(n) ≈ ln n is
                  the harmonic number, so the answer is <strong>Θ(n log n)</strong>. This is exactly the cost of the sieve-style &quot;loop over
                  multiples&quot; pattern.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Solve T(n) = 2T(n/2) + n and T(n) = T(n/2) + n.",
            a: (
              <p>
                For 2T(n/2) + n, the recursion tree has log₂ n levels and each level does n total work (2ᵏ subproblems of size n/2ᵏ), so T(n) = Θ(n log
                n), merge sort. For T(n/2) + n there is one subproblem per level and the work forms a geometric series n + n/2 + n/4 + … &lt; 2n, so
                T(n) = Θ(n), the average case of quickselect. (Master theorem: a = 2, b = 2 gives n^(log_b a) = n, equal to f(n), hence the extra log;
                a = 1 gives n⁰ = 1, smaller than f(n) = n, so f dominates.)
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Give the time and space complexity of naive recursive Fibonacci, then fix it.",
            a: (
              <>
                <p>
                  T(n) = T(n−1) + T(n−2) + O(1) grows like the Fibonacci numbers themselves: Θ(φⁿ) with φ ≈ 1.618 (O(2ⁿ) is a valid looser bound).
                  Space is O(n): only one root-to-leaf path of calls is on the stack at a time. Memoize to get O(n) time, or iterate with two variables
                  for O(n) time and O(1) space:
                </p>
                <CodeBlock
                  code={`def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a`}
                />
              </>
            ),
          },
        ]}
      />
    </>
  );
}
