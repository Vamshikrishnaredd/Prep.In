import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AmortizedAppend, BigOProof, ComplexityQuiz, GrowthRace } from "./widgets/big-o";

/** Each pair has its own scale: the 10-pupil bar is 20 px, the 20-pupil bar is 20 px times the growth. */
function FourJobsPicture() {
  // [centre x, steps for 10, steps for 20, height of the second bar, job, class]
  const jobs: [number, string, string, number, string, string][] = [
    [32, "1", "1", 20, "light", "O(1)"],
    [94, "4", "5", 25, "find", "O(log n)"],
    [156, "10", "20", 40, "sheets", "O(n)"],
    [218, "45", "190", 84, "shake", "O(n²)"],
  ];
  return (
    <svg
      viewBox="0 0 250 182"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Four pairs of bars for 10 and 20 pupils. Light stays 1. Finding a name goes 4 to 5. Sheets go 10 to 20. Handshakes go 45 to 190."
    >
      <rect x={30} y={6} width={9} height={9} fill="#a1a1aa" />
      <text x={43} y={14} fontSize={10} fill="#3f3f46">
        10 pupils
      </text>
      <rect x={146} y={6} width={9} height={9} fill="#4f46e5" />
      <text x={159} y={14} fontSize={10} fill="#3f3f46">
        20 pupils
      </text>
      <text x={125} y={30} fontSize={10} textAnchor="middle" fill="#71717a">
        steps (each pair has its own scale)
      </text>
      <line x1={8} y1={146} x2={242} y2={146} stroke="#a1a1aa" strokeWidth={1.5} />
      {jobs.map(([x, small, big, h, job, cls]) => (
        <g key={job}>
          <rect x={x - 18} y={126} width={16} height={20} fill="#a1a1aa" />
          <rect x={x + 2} y={146 - h} width={16} height={h} fill="#4f46e5" />
          <text x={x - 10} y={122} fontSize={10} textAnchor="middle" fill="#3f3f46">
            {small}
          </text>
          <text x={x + 10} y={142 - h} fontSize={10} textAnchor="middle" fill="#3730a3">
            {big}
          </text>
          <text x={x} y={160} fontSize={10} textAnchor="middle" fill="#3f3f46">
            {job}
          </text>
          <text x={x} y={175} fontSize={10} textAnchor="middle" fill="#18181b" fontFamily="monospace">
            {cls}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function BigO() {
  return (
    <>
      <Lead>
        <p>
          A teacher has a class of pupils and some jobs to do. If the class gets twice as big, does each job take twice as long? Some do. One
          takes no longer at all. One takes about four times as long.
        </p>
        <p>
          Big-O is a short way to write which kind of job you have. You count steps, not minutes.
        </p>
      </Lead>

      <BigIdea
        hook="Do not ask how long it takes. Ask what happens to the number of steps when you have twice as many things."
        because="Minutes change from one computer to another. The way the step count grows comes from the method itself."
      >
        <FourJobsPicture />
      </BigIdea>

      <Section id="by-hand" title="One class, four jobs" eyebrow="Start here">
        <p>Count the steps in each job.</p>
        <ul>
          <li>
            <strong>Switch on the light.</strong> One step, however many pupils there are.
          </li>
          <li>
            <strong>Find one name</strong> in a register sorted A to Z. Open it in the middle and throw away the half that cannot hold the name.
            Repeat. Each opening is one look. We count the unluckiest name.
          </li>
          <li>
            <strong>Give every pupil a sheet.</strong> One step for each pupil.
          </li>
          <li>
            <strong>Every pupil shakes hands</strong> with every other pupil once. One step for each handshake.
          </li>
        </ul>
        <QuickCheck
          kind="predict"
          question="10 pupils need 45 handshakes. The class doubles to 20 pupils. How many handshakes now?"
          options={["55", "90", "100", "190"]}
          answer={3}
          explanation="190. Twice the pupils, each shaking about twice as many hands."
        />
        <CompareTable
          head={["Job", "10 pupils", "20 pupils", "100 pupils"]}
          rows={[
            ["Light", "1", "1", "1"],
            ["Find a name", "4", "5", "7"],
            ["Sheets", "10", "20", "100"],
            ["Handshakes", "45", "190", "4,950"],
          ]}
          caption="Steps. “Find a name” is the most looks ever needed."
        />
        <p>
          Why 45? Each of the 10 pupils shakes 9 hands, which gives 90. Every handshake was counted twice, once by each pupil. So there are 10 ×
          9 ÷ 2 = 45.
        </p>
        <p>
          This code counts the same steps. <code>range(n)</code> gives the numbers 0 to n − 1. <code>{"//"}</code> divides
          and drops the remainder. <code>+=</code> adds to a count.
        </p>
        <CodeBlock
          title="Count the steps for 10, 20 and 100 pupils"
          code={`def light(n):
    return 1

def looks_for(n, wanted):            # names are positions 0 to n-1, in order
    low, high, looks = 0, n - 1, 0
    while low <= high:
        mid = (low + high) // 2      # open in the middle
        looks += 1
        if mid == wanted:
            return looks
        if mid < wanted:
            low = mid + 1            # throw away the first half
        else:
            high = mid - 1           # throw away the second half

def find_name(n):                    # the unluckiest name
    return max(looks_for(n, w) for w in range(n))

def sheets(n):
    steps = 0
    for pupil in range(n):
        steps += 1
    return steps

def handshakes(n):
    steps = 0
    for a in range(n):
        for b in range(a + 1, n):    # only pupils after a
            steps += 1
    return steps

for n in [10, 20, 100]:
    print(n, light(n), find_name(n), sheets(n), handshakes(n))`}
          output={`10 1 4 10 45
20 1 5 20 190
100 1 7 100 4950`}
        />
        <p>
          <strong>In words:</strong> for 10 pupils the four counts are 1, 4, 10 and 45, as in the table. <code>max(…)</code> tries every name
          and keeps the biggest.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The number of pupils", "input size", "n"],
            ["The number of steps", "running time", "T(n)"],
            ["Light: always 1 step", "constant time", "O(1)"],
            ["Find a name: one more look when n doubles", "logarithmic time", "O(log n)"],
            ["Sheets: twice the pupils, twice the steps", "linear time", "O(n)"],
            ["Handshakes: about four times the steps", "quadratic time", "O(n²)"],
          ]}
        />
        <p>
          Read <code>O(n)</code> as “order n”, or “big O of n”. <code>log n</code> here means: about how many times you can halve n before you
          reach 1. That is why the search needs so few looks.
        </p>
        <p>
          The handshake count is n × (n − 1) ÷ 2, but we write only O(n²). We drop the “÷ 2”, a fixed multiplier called a{" "}
          <strong>constant factor</strong>. It does not change what happens when n doubles. Without it you get 90 and 380, and 380 ÷ 90 is the
          same as 190 ÷ 45.
        </p>
        <p>
          We also drop the “− 1”, a <strong>smaller term</strong>. It matters less and less. From 10 to 20 pupils the steps grow 4.22 times.
          From 100 to 200 they grow 4.02 times (4,950 to 19,900).
        </p>
      </Section>

      <Section id="growth" title="Count steps, not seconds" eyebrow="Basics">
        <p>
          A stopwatch depends on the computer and the language. Big-O asks:{" "}
          <strong>how does the number of basic steps grow as n grows?</strong>
        </p>
        <p>
          A <strong>basic step</strong> is work that does not get bigger as n grows. Examples: adding two normal-sized numbers, comparing them,
          or reading <code>a[i]</code> (box number i of a list). Looking up a key in a <code>dict</code> (name → value) counts too, on average.
        </p>
        <p>
          The figure has its own numbers: O(log n) is log₂ n there, without the extra look. New here: O(n log n), the cost of good sorting, and O(2ⁿ), which doubles for each extra item. Drag n up.
        </p>
        <GrowthRace />
        <CompareTable
          head={["Class", "Typical source", "When n doubles, the work…"]}
          rows={[
            ["O(1)", "Read a[i], look up a dict key, add to or take from the end of a list", "stays the same"],
            ["O(log n)", "Binary search (the halving search), lookup in a balanced tree, halving loops", "grows by one step"],
            ["O(n)", "One pass over the data", "doubles"],
            ["O(n log n)", "Good sorts that compare items; split in two, solve, join", "a bit more than doubles"],
            ["O(n²)", "Every pair: a loop inside a loop, both over the data", "becomes 4 times"],
            ["O(2ⁿ)", "Every possible group of items; a function that calls itself twice on a slightly smaller input", "is squared"],
          ]}
        />
        <QuickCheck
          question="An O(n²) routine takes 2 seconds on 10,000 items. Roughly how long will it take on 100,000 items?"
          options={["20 seconds", "200 seconds", "2,000 seconds", "About 2.5 seconds"]}
          answer={1}
          explanation={
            <>
              n grew 10 times, so n² grows 10 × 10 = 100 times. That is about 200 seconds. You can predict this without knowing how fast one step
              is.
            </>
          }
        />
      </Section>

      <Section id="definition" title="What O, Ω and Θ actually say" eyebrow="The math">
        <p>
          To say “the steps grow no faster than n²”, show a ceiling: some multiple of n² that the step count stays under. It is
          enough if this holds from some size onwards. That ceiling is called an <strong>upper bound</strong>, and Big-O means exactly that.
        </p>
        <Formula
          label="Big-O"
          tex={String.raw`f(n) = O(g(n)) \iff \exists\, c > 0,\ n_0 \ \text{ such that }\ f(n) \le c\,g(n)\ \text{ for all } n \ge n_0`}
          phoneTex={String.raw`\begin{gathered} f(n) = O(g(n)) \iff \exists\, c > 0,\ n_0 : \\ f(n) \le c\,g(n)\ \text{ for all } n \ge n_0 \end{gathered}`}
          where={[
            [String.raw`\exists`, "“there is”"],
            [String.raw`f(n)`, "your step count"],
            [String.raw`g(n)`, "the simple shape you compare with, such as n²"],
            [String.raw`c`, "any fixed multiplier you like, above 0"],
            [String.raw`n_0`, "the size from which the ceiling must hold"],
            [String.raw`\iff`, "“means exactly the same as”"],
          ]}
        >
          <strong>In words:</strong> take the handshakes, f(n) = n(n − 1) ÷ 2. Pick c = 0.5 and n₀ = 1. Then f(n) is never above 0.5 × n². At n
          = 10 that is 45 under 50. So the handshakes are O(n²).
        </Formula>
        <p>
          Two other letters go with it. <strong>Ω</strong> (“omega”) is a floor: f(n) stays at least c × g(n) from some size on.{" "}
          <strong>Θ</strong> (“theta”) means both hold, with possibly different c. It is called a <strong>tight bound</strong>. The handshakes
          are at least 0.25 × n² from n = 2, so they are Θ(n²).
        </p>
        <p>
          Now try to show that <Tex>{String.raw`f(n) = 2n^2 + 30n + 200`}</Tex> is <Tex>{String.raw`O(n^2)`}</Tex>. You need one multiplier and
          one start size. The figure calls the multiplier K, because there c is the plain number in f. Raise K and find where the red area ends.
        </p>
        <BigOProof />
        <ul>
          <li>
            <strong>Drop constant factors.</strong> <code>5n</code> and <code>n/2</code> are both O(n). The multiplier goes into c.
          </li>
          <li>
            <strong>Drop smaller terms.</strong> <code>n² + 100n</code> is O(n²). From n = 100 on, 100n is not above n², so c = 2 covers it.
          </li>
          <li>
            <strong>One after another: add.</strong> Only the bigger part matters: <Tex>{String.raw`O(f) + O(g) = O(\max(f, g))`}</Tex>.
          </li>
          <li>
            <strong>One inside another: multiply.</strong> A loop of f rounds with g steps in each costs O(f × g).
          </li>
          <li>
            <strong>Two inputs keep two letters.</strong> A loop over n items and then one over m items is O(n + m). It is O(n) only if you know
            m is at most some multiple of n.
          </li>
        </ul>
        <Callout kind="note" title="Going deeper: the base of the log does not matter">
          <p>
            <Tex>{String.raw`\log_2 n = \log_{10} n / \log_{10} 2`}</Tex>. The bottom number is fixed: a constant factor. So we write O(log n).
          </p>
        </Callout>
        <Callout kind="pitfall">
          <p>
            O, Ω, Θ say what kind of bound you give. Best, average and worst case say which input you mean. These are two separate choices.
            Quicksort (a common sort) is Θ(n²) in its worst case and Θ(n log n) on average. Say which case you mean. Give the closest bound you
            can: “binary search is O(n)” is true, but it is a poor answer.
          </p>
        </Callout>
        <Trap
          title="“a better Big-O is always faster”"
          wrong="An O(n log n) method must beat an O(n²) method on every input."
          right="Big-O promises this only for large enough n. Say one costs 100 × n × log₂ n steps and the other n². At n = 16 that is 6,400 against 256."
          why="Big-O throws away the constant factors, and on small inputs those decide."
        />
      </Section>

      <Section id="reading-code" title="Reading the cost from code" eyebrow="Core">
        <p>You rarely need the formal rule. Use this routine.</p>
        <StepsList
          items={[
            { title: "A simple line is O(1)", body: "Arithmetic, comparing, reading a[i], storing a value, a dict or set lookup (on average)." },
            { title: "A loop costs rounds × cost of one round", body: "Find what stops the loop, and how fast the loop variable gets there." },
            { title: "Add blocks in a row, multiply blocks inside each other", body: "Then keep only the biggest term." },
            { title: "Doubling or halving the loop variable gives a log", body: "i *= 2 doubles i. i //= 2 halves it. Both run about log₂ n times." },
            {
              title: "A function that calls itself (recursion)",
              body: "Count the calls, then multiply by the work in each. Or write a recurrence: a formula such as T(n) = 2T(n/2) + O(n), meaning two half-size calls plus n steps.",
            },
            { title: "Open up every built-in call", body: "Many hide loops: see the table below." },
          ]}
        />
        <p>Now play. Read each snippet and pick its cost.</p>
        <ComplexityQuiz />
        <Trap
          title="“two loops in the code mean O(n²)”"
          wrong="I see two for loops, so for 100 pupils that is about 10,000 steps."
          right="One after the other they add: 100 + 100 = 200 steps, which is O(n). Only a loop inside a loop multiplies."
          why="Also check how long each loop runs. An inner loop of fixed length 100 is a constant factor."
        />
        <SubHeading>Hidden costs in Python</SubHeading>
        <p>
          One short line can do a lot of work. A <strong>set</strong> is a bag that finds an item fast. <code>lst[i:j]</code> is a{" "}
          <strong>slice</strong>: a new list with items i up to j − 1. A <code>deque</code> is a line that is open at both ends.
        </p>
        <CompareTable
          head={["Operation", "Cost", "Note"]}
          rows={[
            [<code key="a">x in lst</code>, "O(n)", "Checks items one by one. Use a set if you ask many times."],
            [<code key="b">x in st</code>, "O(1) average", "st is a set. O(n) in the worst case, when many items land on the same spot."],
            [<code key="c">lst.append(x)</code>, "O(1) amortized", "Now and then O(n), to move to a bigger block. “Amortized” is explained below."],
            [<code key="d">lst.pop(0)</code>, "O(n)", "Every other item moves one step left. deque.popleft() is O(1)."],
            [<code key="e">lst[i:j]</code>, "O(j − i)", "A slice copies. Calling yourself on slices can quietly give O(n²)."],
            [<code key="f">sorted(lst)</code>, "O(n log n)", "Python uses Timsort. It takes only O(n) if the list is already sorted."],
            [
              <span key="g">
                <code>s += ch</code> in a loop
              </span>,
              "up to O(n) per step",
              "A string cannot change, so this can copy it all. CPython (the usual Python) sometimes avoids the copy. Safe way: collect in a list, then ''.join().",
            ],
            [<code key="h">min(lst)</code>, "O(n)", "Inside a loop over n items, it makes the loop O(n²)."],
          ]}
        />
        <SubHeading>Recurrences you should know on sight</SubHeading>
        <CompareTable
          head={["Recurrence", "Solution", "Example"]}
          rows={[
            ["T(n) = T(n/2) + O(1)", "O(log n)", "Binary search"],
            ["T(n) = T(n−1) + O(1)", "O(n)", "Sum a list by recursion; walk a chain of linked items"],
            ["T(n) = 2T(n/2) + O(1)", "O(n)", "Visit every node of a tree; biggest item by recursion"],
            ["T(n) = 2T(n/2) + O(n)", "O(n log n)", "Merge sort"],
            ["T(n) = T(n−1) + O(n)", "O(n²)", "Selection sort; quicksort’s worst case"],
            ["T(n) = 2T(n−1) + O(1)", "O(2ⁿ)", "Towers of Hanoi; listing all subsets by plain recursion"],
          ]}
        />
      </Section>

      <Section id="amortized" title="Amortized cost: what does append cost?" eyebrow="Advanced">
        <p>
          A shelf has spare places, so adding a book is one step. When it is full, you move every book to a bigger shelf. Rare, but costly.
        </p>
        <p>
          A Python list works like this. It is a <strong>dynamic array</strong>: boxes in a row, with some spare ones. When they run out, it moves to a
          bigger block, which can be O(n). So we average over many appends.
        </p>
        <p>
          Say the room starts at 1 and doubles. In 8 appends there are 8 writes and 1 + 2 + 4 = 7 copies. That is 15 steps, under 3 × 8 = 24.
          In the figure, press Append. Then try “adds 4 slots”.
        </p>
        <AmortizedAppend />
        <Formula
          label="Why doubling gives O(1) per append"
          tex={String.raw`\text{total}(n) = \underbrace{n}_{\text{writes}} + \underbrace{(1 + 2 + 4 + \dots + 2^k)}_{\text{copies},\ 2^k < n} = n + (2^{k+1} - 1) < n + 2n = 3n`}
          phoneTex={String.raw`\begin{gathered} \text{total}(n) = n + (1 + 2 + 4 + \dots + 2^k) \\ = n + (2^{k+1} - 1) < 3n \end{gathered}`}
          where={[
            [String.raw`n`, "the number of appends (also the number of writes)"],
            [String.raw`2^k`, "the size of the last copy, smaller than n"],
          ]}
        >
          <strong>In words:</strong> writes plus copies. For n = 8 that is 8 + (1 + 2 + 4) = 15. The copies stay under 2n.
        </Formula>
        <Callout kind="definition">
          <p>
            <strong>Amortized cost</strong> is the worst total for any run of n operations, divided by n. No luck is involved.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: the coin picture">
          <p>
            Charge every append 3 coins. Spend 1 on its own write and save 2. When a full array of m boxes doubles, the last m/2 appends have
            saved m coins. That is exactly enough to copy m items. This is called the banker&apos;s method.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: CPython does not double">
          <p>
            CPython adds roughly 1/8 spare room plus a small fixed amount. Any growth by a fixed <em>factor</em> above 1 keeps append O(1)
            amortized. The factor only changes the constant, and how much memory is wasted. Now add a fixed number k of boxes instead. The
            copies are k + 2k + 3k + …, about n² ÷ 2k. Then each append is O(n).
          </p>
        </Callout>
        <QuickCheck
          question="A dynamic array grows by a fixed 1,000 extra slots every time it fills up. What is the total cost of n appends?"
          options={["O(n): 1,000 is a big buffer", "O(n log n)", "O(n²)", "O(n / 1000)"]}
          answer={2}
          explanation={
            <>
              It grows every 1,000 appends and copies 1,000, 2,000, 3,000, … items. That is about n² ÷ 2000 copies. The 2000 is a constant, so the
              total is Θ(n²) and each append is O(n) amortized. Growth by a fixed factor is what gives O(1).
            </>
          }
        />
      </Section>

      <Section id="space" title="Space: how much extra memory?" eyebrow="Advanced">
        <p>
          <strong>Space complexity</strong> is the extra memory a method needs as n grows. Usually the
          input is not counted, and sometimes not the output either. Say which you mean.
        </p>
        <p>
          Do not forget the <strong>call stack</strong>. It is the pile of calls still waiting for an answer. Each waiting call takes some memory,
          called a <strong>frame</strong>.
        </p>
        <p>
          The next code adds up the same five numbers in three ways. <code>a[1:]</code> is a slice: a new list without the first item.{" "}
          <code>i=0</code> means i is 0 if you do not give it. <code>not a</code> is true for an empty list.
        </p>
        <CodeBlock
          title="Same answer, three different costs"
          code={`def total_loop(a):           # O(n) time, O(1) extra space
    s = 0
    for x in a:
        s += x
    return s

def total_rec(a, i=0):       # O(n) time, O(n) space: n waiting calls
    if i == len(a):
        return 0
    return a[i] + total_rec(a, i + 1)

def total_slice(a):          # O(n²) time AND O(n²) space
    if not a:
        return 0
    return a[0] + total_slice(a[1:])   # a[1:] copies n-1 items

a = [3, 1, 4, 1, 5]
print(total_loop(a), total_rec(a), total_slice(a))`}
          highlightLines={[15]}
          output={`14 14 14`}
        />
        <p>
          <strong>In words:</strong> all three give 14. <code>total_rec</code> keeps a waiting call for each item. <code>total_slice</code> also
          copies 4, 3, 2, 1 and then 0 items.
        </p>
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
              A list slice is a copy. (A NumPy slice is a view of the same data.) At the deepest point every call is still
              waiting and holds its slice: (n−1) + (n−2) + … + 1, about n²/2 items. Pass an index instead and both time and space are fixed.
            </>
          }
        />
        <Callout kind="pitfall">
          <p>
            By default Python allows only about 1,000 waiting calls. Recursion that goes 100,000 deep, such as walking a chain of 100,000 items,
            raises <code>RecursionError</code>. Use a loop with your own list as the stack. That also shows the memory used, which grows with the
            depth.
          </p>
        </Callout>
        <p>
          Often you can buy speed with memory. A <strong>hash map</strong> (a <code>dict</code> in Python) finds things by name in O(1) on average.{" "}
          <strong>Prefix sums</strong> are running totals saved in advance.
        </p>
        <CompareTable
          head={["Problem", "Slow, little memory", "Fast, more memory"]}
          rows={[
            ["Two-sum: find two numbers with a given total", "Try all pairs: O(n²) time, O(1) space", "Hash map: O(n) average time, O(n) space"],
            ["Contains duplicate: is any item there twice?", "Sort, then compare neighbours: O(n log n) time, O(1) extra*", "Set: O(n) average time, O(n) space"],
            ["Fibonacci: each number is the sum of the two before", "Plain recursion: O(φⁿ) time (φ ≈ 1.618), O(n) stack", "A loop: O(n) time, O(1) space"],
            ["Many range sums: total from item i to item j", "Add again each time: O(n) per question", "Prefix sums: O(n) once, then O(1) per question"],
          ]}
          caption="* Sorting the list itself. Python’s list.sort() can still use up to O(n) temporary memory."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "What does Big-O measure?", back: "How the step count grows with n, ignoring constant factors, for large n." },
            { front: "n doubles. What happens with O(1), O(log n), O(n), O(n²)?", back: "Same work · one more step · twice the work · four times the work." },
            { front: "n pupils all shake hands once. How many handshakes, and what class?", back: "n × (n − 1) ÷ 2, which is O(n²). For 10 pupils: 45. For 20: 190." },
            { front: "Why may we drop the ÷ 2 in n(n − 1) ÷ 2?", back: "A constant factor cancels when you compare two sizes, so it does not change how the work grows." },
            { front: "Why is list.append O(1) amortized?", back: "The room grows by a factor, so big copies are rare. With doubling, n appends cost under 3n." },
            { front: "Are two loops always O(n²)?", back: "No. One after the other they add: O(n). Inside each other, both up to n: O(n²)." },
            { front: "Does a list slice a[1:] cost nothing?", back: "No. It copies, so it costs O(n) time and memory. Recursion on slices can become O(n²)." },
            { front: "O(n²) code takes 1 s for 1,000 items. About how long for 3,000?", back: "3 times the items means 3² = 9 times the work: about 9 s." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/binary-search", title: "Binary search", why: "The halving search in the register." },
            { href: "/dsa/hash-maps", title: "Hash maps", why: "How a lookup can take O(1) on average." },
            { href: "/dsa/sorting", title: "Sorting", why: "O(n log n) beside O(n²)." },
            { href: "/dsa/recursion-backtracking", title: "Recursion", why: "Counting calls and the call stack." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "What Big-O measures", body: "Growth of the step count, ignoring constant factors, for large n." },
            { title: "The ladder", body: "1 < log n < n < n log n < n² < 2ⁿ < n! (1 × 2 × … × n). At 10⁹ steps a second, n² takes one second near n = 31,600, and 2ⁿ near n = 30." },
            { title: "Simplify", body: "Drop constants and smaller terms. Add in a row, multiply when nested. One letter per input." },
            { title: "Logs", body: "A loop that halves or doubles its variable up to n is O(log n). The base does not matter." },
            { title: "Amortized", body: "Grow by a factor: append is O(1) amortized. Grow by a fixed number: O(n)." },
            { title: "Space", body: "Count the call stack and hidden copies too." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between O, Ω and Θ?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> O is a ceiling, Ω is a floor, and Θ is both at once.
                </p>
                <p>
                  Merge sort is Θ(n log n) in every case. Insertion sort is O(n²) and
                  Ω(n): Θ(n²) in the worst case and Θ(n) on sorted input. In interviews “Big-O” usually means the tight bound for the worst case.
                  Give the tightest one you can explain.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What's the time complexity of: for i in range(n): for j in range(i): work()",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is O(n²).
                </p>
                <p>
                  The inner loop runs 0, 1, 2, …, n−1 times, so work() runs n(n−1)/2 times. That is Θ(n²), if one work() call is O(1). The 1/2 is a
                  constant and −n/2 is a smaller term.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Resizing a list copies every element. Why is append still called O(1)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the copies are so rare that the average stays small.
                </p>
                <p>
                  The room grows by a factor. With doubling, resizes happen at sizes 1, 2, 4, …, so all the copying is 1 + 2 + … + 2ᵏ &lt; 2n, and
                  the total work is under 3n. Spread over n appends that is O(1) <em>amortized</em>. It is a promise about the total of any run, not
                  an average over luck. One single append can still cost O(n), which matters if every request must be fast.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is O(n + m) the same as O(n)? When can you simplify it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> only when you know m is at most some multiple of n.
                </p>
                <p>
                  In a graph (V points, E lines), a ring-by-ring visit (BFS) is O(V + E). E can reach V², so O(V) would be wrong. Simplify only
                  with a stated link such as “m ≤ n”.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Your O(n log n) solution is slower than a colleague's O(n²) one on the test data. How can that be?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the test data is small, and Big-O hides the constants.
                </p>
                <p>
                  For small n (say 50), a simple O(n²) loop over side-by-side memory can win. The other method may create objects, follow links
                  and jump around memory. That is why Timsort uses insertion sort for short
                  runs. Measure at the sizes you really expect.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What's the complexity of: for i in range(1, n+1): for j in range(i, n+1, i): work()",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is O(n log n), not O(n²).
                </p>
                <p>
                  <code>range(i, n+1, i)</code> steps through the multiples of i, about n/i of them. The total is about n/1 + n/2 + … + n/n =
                  n·H(n). H(n) = 1 + 1/2 + … + 1/n is about ln n (the natural log). So it is <strong>Θ(n log n)</strong>, if work() is O(1). The prime
                  sieve works like this.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Solve T(n) = 2T(n/2) + n and T(n) = T(n/2) + n.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the first is Θ(n log n) and the second is Θ(n).
                </p>
                <p>
                  For 2T(n/2) + n, draw the calls as a tree. It has about log₂ n levels, and each level does n work in total (2ᵏ pieces of size
                  n/2ᵏ). This is merge sort. For T(n/2) + n there is one piece per level, so the work is n + n/2 + n/4 + … &lt; 2n. Quickselect
                  (finding the k-th smallest item) behaves like this on average.
                </p>
                <p>
                  The <strong>master theorem</strong>, a ready-made rule, agrees. It compares n^(log_b a) with the extra work (a calls, each on size
                  n/b). With a = 2, b = 2 it gives n, equal to the work, so you get the extra log.
                  With a = 1 it gives n⁰ = 1, far smaller than n, so the work n wins.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Give the time and space complexity of naive recursive Fibonacci, then fix it.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it takes exponential time because it solves the same small cases again and again.
                </p>
                <p>
                  T(n) = T(n−1) + T(n−2) + O(1) grows like the Fibonacci numbers: Θ(φⁿ) with φ ≈ 1.618. O(2ⁿ) is a true but looser bound. Space is
                  O(n), because only one chain of calls waits at a time. Either save each answer the first time (<strong>memoize</strong>) for O(n)
                  time, or use a loop with two variables for O(n) time and O(1) space:
                </p>
                <CodeBlock
                  code={`def fib(n):
    a, b = 0, 1
    for _ in range(n):       # _ means: the number is not used
        a, b = b, a + b      # move both forward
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
