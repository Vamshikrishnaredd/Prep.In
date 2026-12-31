import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { OpsGrowth, SortRace, SortingVisualizer, StabilityDemo } from "./widgets/sorting";

/** Two sorted small piles; their front cards flow into one sorted row. */
function MergePicture() {
  // [x, y, number, is it a front card]
  const piles: [number, number, number, boolean][] = [
    [20, 22, 2, true],
    [50, 22, 5, false],
    [130, 22, 1, true],
    [160, 22, 3, false],
    [190, 22, 4, false],
  ];
  return (
    <svg
      viewBox="0 0 240 160"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A pile with 2 and 5 and a pile with 1, 3 and 4. The front cards move down, smaller first, into the row 1, 2, 3, 4, 5"
    >
      <text x={48} y={14} fontSize={10} textAnchor="middle" fill="#52525b">
        sorted pile
      </text>
      <text x={173} y={14} fontSize={10} textAnchor="middle" fill="#52525b">
        sorted pile
      </text>
      <line x1={143} y1={54} x2={54} y2={108} stroke="#ea580c" strokeWidth={2} />
      <line x1={33} y1={54} x2={86} y2={108} stroke="#ea580c" strokeWidth={2} strokeDasharray="4 3" />
      {piles.map(([x, y, v, front]) => (
        <g key={v}>
          <rect x={x} y={y} width={26} height={32} rx={4} fill={front ? "#ffedd5" : "#ffffff"} stroke={front ? "#ea580c" : "#a1a1aa"} strokeWidth={1.5} />
          <text x={x + 13} y={y + 21} fontSize={13} textAnchor="middle" fill="#18181b">
            {v}
          </text>
        </g>
      ))}
      <text x={232} y={76} fontSize={10} textAnchor="end" fill="#c2410c">
        smaller front
      </text>
      <text x={232} y={89} fontSize={10} textAnchor="end" fill="#c2410c">
        card goes first
      </text>
      {[1, 2, 3, 4, 5].map((v) => (
        <g key={v}>
          <rect x={8 + v * 32} y={108} width={28} height={32} rx={4} fill="#e0e7ff" stroke="#4f46e5" strokeWidth={1.5} />
          <text x={22 + v * 32} y={129} fontSize={13} textAnchor="middle" fill="#18181b">
            {v}
          </text>
        </g>
      ))}
      <text x={120} y={155} fontSize={10} textAnchor="middle" fill="#52525b">
        one sorted row
      </text>
    </svg>
  );
}

export default function Sorting() {
  return (
    <>
      <Lead>
        <p>
          Five number cards lie on a table: 5, 2, 4, 1, 3. You want them in order. With five cards, almost any method works. With 1,000 cards, one
          method can cost 50 times more work than another.
        </p>
        <p>
          Sorting means putting things in order. You will see why some recipes are fast, and what Python&apos;s <code>sorted</code> does.
        </p>
      </Lead>

      <BigIdea
        hook="Two sorted piles are easy to join: compare only the two front cards, and take the smaller one."
        because="Each pile is in order, so its front card is its smallest. The smallest card of all must be one of those two."
      >
        <MergePicture />
      </BigIdea>

      <Section id="by-hand" title="Five cards, two ways" eyebrow="Start here">
        <p>
          <strong>Way 1: look at neighbours.</strong> Walk from left to right. Look at two cards side by side. If the left one is bigger, swap them.
          Then walk again. Each look is one <strong>comparison</strong>.
        </p>
        <CompareTable
          head={["Walk", "Cards after", "Looks", "Swaps"]}
          rows={[
            ["start", "5 2 4 1 3", "", ""],
            ["1", "2 4 1 3 5", "4", "4"],
            ["2", "2 1 3 4 5", "3", "2"],
            ["3", "1 2 3 4 5", "2", "1"],
            ["4", "1 2 3 4 5", "1", "0"],
          ]}
          caption="10 comparisons and 7 swaps in all. After walk 1, the biggest card is at the end."
        />
        <p>
          <strong>Way 2: split and join.</strong> Split the cards into two small piles. Sort each pile. Then join them: look only at the two front
          cards, and move the smaller one to a new row.
        </p>
        <CompareTable
          head={["Step", "What you get", "Looks"]}
          rows={[
            ["split", "5 2 | 4 1 3", "0"],
            ["sort 5 2", "2 5", "1"],
            ["sort 4 1 3", "1 3 4", "3"],
            ["join", "1 2 3 4 5", "4"],
          ]}
          caption="8 comparisons in all. When the pile 1 3 4 is used up, the 5 is left over. It needs no look."
        />
        <QuickCheck
          kind="predict"
          question="Now take 1,000 mixed cards. How does way 1 (all its walks) compare with way 2?"
          options={["About the same work", "About 1.25 times more, as with five cards", "About 5 times more", "About 50 times more"]}
          answer={3}
          explanation="Way 1 needs 999 + 998 + … + 1 = 499,500 looks. Way 2 needs at most about 10,000."
        />
        <p>This code does both ways, prints the cards after each walk, then tries 1,000 mixed cards.</p>
        <CodeBlock
          title="The two ways in Python"
          code={`import random

def neighbour_sort(cards, show=False):
    a = cards.copy()
    looks = swaps = 0
    for end in range(len(a) - 1, 0, -1):    # 4, 3, 2, 1
        for i in range(end):
            looks += 1
            if a[i] > a[i + 1]:             # a[i] is the card at place i
                a[i], a[i + 1] = a[i + 1], a[i]   # swap the two
                swaps += 1
        if show:
            print(a)
    return looks, swaps

def split_sort(a):
    if len(a) <= 1:
        return a, 0
    mid = len(a) // 2                        # // divides and drops the rest
    left, x = split_sort(a[:mid])            # a[:mid] = the cards before mid
    right, y = split_sort(a[mid:])           # a[mid:] = the cards from mid on
    row, i, j, looks = [], 0, 0, 0
    while i < len(left) and j < len(right):
        looks += 1
        if left[i] <= right[j]:
            row.append(left[i]); i += 1
        else:
            row.append(right[j]); j += 1
    row += left[i:] + right[j:]              # the left-over cards
    return row, x + y + looks

cards = [5, 2, 4, 1, 3]
print("neighbours:", neighbour_sort(cards, show=True))
print("split     :", split_sort(cards))

big = list(range(1000))
random.seed(1)
random.shuffle(big)
print("1,000 cards:", neighbour_sort(big)[0], "against", split_sort(big)[1])`}
          output={`[2, 4, 1, 3, 5]
[2, 1, 3, 4, 5]
[1, 2, 3, 4, 5]
[1, 2, 3, 4, 5]
neighbours: (10, 7)
split     : ([1, 2, 3, 4, 5], 8)
1,000 cards: 499500 against 8705`}
        />
        <p>
          <strong>In words:</strong> for 5 2 4 1 3, neighbours cost (10 looks, 7 swaps) and splitting costs 8 looks. For 1,000 cards it is 499,500
          against 8,705. <code>split_sort</code> calls itself on each half. A function that calls itself is using{" "}
          <strong>recursion</strong>.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Way 1: swap neighbours, walk again", "bubble sort"],
            ["Way 2: split, sort, join", "merge sort"],
            ["Joining two sorted piles", "merge"],
            ["Split, solve the parts, combine", "divide and conquer"],
            ["Work about n × n for n cards", "O(n²)"],
            ["Work about n × log₂ n", "O(n log n)"],
            ["Equal cards keep their old order", "a stable sort"],
          ]}
        />
        <p>
          <Link href="/dsa/big-o" className="text-indigo-700 underline">Big-O</Link>, the O( ), says how work grows as n grows. <Tex>n</Tex> is the
          number of items. <Tex>{String.raw`\log_2 n`}</Tex> is how many times you can halve n until 1 is left. For 1,000 it is about 10.
        </p>
      </Section>

      <Section id="quadratic" title="Three slow and simple sorts" eyebrow="Basics">
        <p>
          All three cost about n² work on mixed cards. Each keeps one promise that stays true after every round. Such a promise is called an{" "}
          <strong>invariant</strong>. One round is called a <strong>pass</strong>.
        </p>
        <ul>
          <li>
            <strong>Bubble sort</strong> swaps neighbours that are in the wrong order. After pass <Tex>k</Tex>, the largest <Tex>k</Tex> values sit at
            the end. It can stop early after a pass with no swaps. Then a sorted list costs one pass: <Tex>O(n)</Tex>.
          </li>
          <li>
            <strong>Insertion sort</strong> works like sorting cards in your hand. The left part stays sorted. You slide the next card left until it
            fits. On our five cards it needs 9 comparisons.
          </li>
          <li>
            <strong>Selection sort</strong> finds the smallest card that is not placed yet, and swaps it into place. On our five cards it needs 10
            comparisons but only 3 swaps.
          </li>
        </ul>
        <p>
          A pair in the wrong order is an <strong>inversion</strong>, like 5 before 2. Our cards have 7 of them. That is why bubble sort made exactly 7
          swaps. Insertion sort costs <Tex>{String.raw`O(n + \text{inversions})`}</Tex>. So it is fast on nearly sorted data, and on tiny lists.
        </p>
        <p>
          Selection sort always makes <Tex>{String.raw`n(n-1)/2`}</Tex> comparisons, but at most <Tex>n-1</Tex> swaps. That helps when writing to
          memory is costly.
        </p>
        <p>
          The figure has its own numbers. Press play and watch the bars, counters and code.
        </p>
        <SortingVisualizer />
        <QuickCheck
          question="You must sort 1,000,000 records that are already in order except for a handful of adjacent swaps. Which of these does the least work?"
          options={["Selection sort", "Insertion sort", "Quick sort with the last element as pivot", "Heap sort"]}
          answer={1}
          explanation={
            <>
              Insertion sort does about one comparison per record, plus one shift per inversion. A few swaps cost about <Tex>n</Tex> steps. Selection
              sort still does about <Tex>{String.raw`n^2/2 = 5\times10^{11}`}</Tex> comparisons. Heap sort does about <Tex>{String.raw`n\log n`}</Tex>.
              This quick sort nears its <Tex>{String.raw`O(n^2)`}</Tex> worst on almost sorted data. Both are explained below.
            </>
          }
        />
      </Section>

      <Section id="divide-and-conquer" title="Fast sorts: merge, quick and heap" eyebrow="Core">
        <SubHeading>Merge sort: split without looking, join with care</SubHeading>
        <p>
          This is way 2, a fast sort. Cut the list in the middle, sort both halves the same way, then merge them. Merging <Tex>n</Tex> cards costs about n steps.
          There are about <Tex>{String.raw`\log_2 n`}</Tex> levels of halving.
        </p>
        <Formula
          label="Merge sort work"
          tex={String.raw`T(n) = 2\,T(n/2) + \Theta(n) \;\Longrightarrow\; T(n) = \Theta(n \log n)`}
          phoneTex={String.raw`\begin{gathered} T(n) = 2\,T(n/2) + \Theta(n) \\ T(n) = \Theta(n \log n) \end{gathered}`}
        >
          <strong>In words:</strong> the work for n cards is two half-size jobs plus about n steps to join them. Our 5 cards became jobs of 2 and 3,
          then a join. <Tex>{String.raw`\Theta`}</Tex> means “grows at this rate”. This holds in the best, average and worst case.
        </Formula>
        <p>
          The price is extra memory: merge needs a second row, <Tex>O(n)</Tex> big. On a tie, take the card from the <em>left</em> pile (
          <code>&lt;=</code>). That keeps merge sort stable.
        </p>

        <SubHeading>Quick sort: split with care, join for free</SubHeading>
        <p>
          Pick one card, the <strong>pivot</strong>. Move smaller cards to its left and the rest to its right. This step is called{" "}
          <strong>partition</strong>. The pivot is now in its final place. Sort the two sides the same way. There is nothing to join.
        </p>
        <p>This code takes the last card, 3, as the pivot, partitions once, then finishes the sort.</p>
        <CodeBlock
          title="Partition and quick sort"
          code={`def partition(a, lo, hi):
    pivot = a[hi]                  # the last card
    i = lo                         # next free place for a small card
    for j in range(lo, hi):
        if a[j] < pivot:
            a[i], a[j] = a[j], a[i]
            i += 1
    a[i], a[hi] = a[hi], a[i]      # put the pivot between the groups
    return i

def quick_sort(a, lo, hi):
    if lo < hi:
        p = partition(a, lo, hi)
        quick_sort(a, lo, p - 1)
        quick_sort(a, p + 1, hi)

cards = [5, 2, 4, 1, 3]
p = partition(cards, 0, 4)
print(cards, "pivot is at place", p)
quick_sort(cards, 0, 4)
print(cards)`}
          output={`[2, 1, 3, 5, 4] pivot is at place 2
[1, 2, 3, 4, 5]`}
        />
        <p>
          <strong>In words:</strong> 2 and 1 are smaller than 3, so they move to the front. Then 3 swaps into place 2 (places start at 0). You get 2 1
          3 5 4.
        </p>
        <p>
          When the two sides are about equal, the cost is <Tex>{String.raw`O(n\log n)`}</Tex>. On average, with a random pivot and different values, it
          is about <Tex>{String.raw`1.39\,n\log_2 n`}</Tex> comparisons. It works <strong>in place</strong> (no second row). It also reads neighbouring
          memory, which the processor does quickly.
        </p>
        <Formula
          label="When the pivot is always the smallest or largest"
          tex={String.raw`T(n) = T(n-1) + \Theta(n) \;\Longrightarrow\; T(n) = \Theta(n^2)`}
          phoneTex={String.raw`\begin{gathered} T(n) = T(n-1) + \Theta(n) \\ T(n) = \Theta(n^2) \end{gathered}`}
        >
          <strong>In words:</strong> each partition removes only the pivot. So 5 cards cost 4 + 3 + 2 + 1 = 10 looks, as bubble sort did. A
          last-element pivot does this on sorted or reversed input. With different values, a random pivot makes it extremely unlikely.
        </Formula>
        <Trap
          title="“a random pivot protects quick sort from every input”"
          wrong="All 1,000 values are equal. The pivot is random, so the split will be fine."
          right="With the partition above, no value is smaller than the pivot. Every split is 0 against the rest: O(n²). Use 3 groups: smaller, equal, larger."
          why="Every choice has the same value. With 3 groups, one pass finishes."
        />
        <Callout kind="note" title="Going deeper: other ways to partition">
          <p>
            The code above is the <strong>Lomuto</strong> partition. <strong>Hoare</strong>&apos;s partition walks in from both ends. It splits equal
            values evenly, but still does needless swaps on them. The 3-group version is called the <strong>Dutch national flag</strong> method.
          </p>
        </Callout>

        <SubHeading>Heap sort: always take the biggest</SubHeading>
        <p>
          A <Link href="/dsa/heaps" className="text-indigo-700 underline">max-heap</Link> is a list arranged as a family tree, where no parent is
          smaller than its children. So the biggest value is at the front. Our cards become 5 3 4 1 2. Swap the front with the last card, and 5 is
          done. Then repair the heap and repeat.
        </p>
        <p>
          Building the heap costs <Tex>O(n)</Tex>. The whole sort is <Tex>{String.raw`O(n\log n)`}</Tex> even in the worst case, with{" "}
          <Tex>O(1)</Tex> (a fixed amount of) extra memory. It jumps around the list, so it is usually slower than quick sort. In the figure above,
          pick Merge, Quick or Heap and compare.
        </p>
      </Section>

      <Section id="race" title="Race them on the same data" eyebrow="See it">
        <p>Big-O hides fixed factors and the shape of the input. A race shows both. Tap the sort you think will win, then press start.</p>
        <SortRace />
        <p>
          No sort wins on every input. The chart below shows how the counts grow with n.
        </p>
        <OpsGrowth />
        <Formula label="Why comparing cannot beat n log n" tex={String.raw`\text{worst-case comparisons} \;\ge\; \log_2(n!)`}>
          <strong>In words:</strong> n! (“n factorial”) counts the possible orders. For 5 cards it is 120. Each yes/no look can at best cut the orders
          left in half. 2⁶ = 64 is too few and 2⁷ = 128 is enough, so some input needs 7 looks or more.
        </Formula>
        <p>
          For n = 128 the limit is 717 comparisons, and merge sort needs at most 769. <strong>Counting sort</strong> and <strong>radix sort</strong>{" "}
          escape the limit because they never compare two items. They use the value itself to choose its place.
        </p>
        <Callout kind="note" title="Going deeper: the size of the limit">
          <p>
            <Tex>{String.raw`\log_2(n!) = n\log_2 n - n\log_2 e + O(\log n)`}</Tex>, where e is about 2.718. So it grows like n log n.
          </p>
        </Callout>
      </Section>

      <Section id="stability" title="Stability: what happens to ties" eyebrow="Core">
        <p>
          A <strong>key</strong> is the value you sort by. A sort is <strong>stable</strong> if items with equal keys keep their old order. This lets
          you sort by two keys. Sort by the second key first. Then use a stable sort on the main key. The second order survives inside each group.
        </p>
        <p>In the figure, names start in A to Z order. Press “Sort by team” and see which side keeps that order.</p>
        <StabilityDemo />
        <QuickCheck
          question="A list of orders is already sorted by timestamp. You stable-sort it by customer_id. What do you get?"
          options={[
            "Grouped by customer, but timestamps inside a group are in arbitrary order",
            "Grouped by customer, and each customer's orders are still in timestamp order",
            "Sorted by timestamp, with customer_id only breaking ties",
            "It depends on whether the sort is in place",
          ]}
          answer={1}
          explanation={
            <>
              A stable sort keeps the old order among equal keys, and the old order was by time. So you can sort by several columns, one pass at a time.
            </>
          }
        />
        <p>
          Python&apos;s <code>sorted</code> is stable. This code sorts four people by team, with names in order inside each team. <code>lambda p: …</code>{" "}
          is a tiny function that picks the key.
        </p>
        <CodeBlock
          title="Sorting by two keys"
          code={`people = [("Cal", "B"), ("Ava", "B"), ("Dee", "A"), ("Ben", "A")]   # (name, team)

step1 = sorted(people, key=lambda p: p[0])        # second key: name
step2 = sorted(step1, key=lambda p: p[1])         # main key: team
print(step2)

# the same in one go, with a pair as the key
print(sorted(people, key=lambda p: (p[1], p[0])))

# teams from Z to A, names still A to Z
print(sorted(step1, key=lambda p: p[1], reverse=True))`}
          output={`[('Ben', 'A'), ('Dee', 'A'), ('Ava', 'B'), ('Cal', 'B')]
[('Ben', 'A'), ('Dee', 'A'), ('Ava', 'B'), ('Cal', 'B')]
[('Ava', 'B'), ('Cal', 'B'), ('Ben', 'A'), ('Dee', 'A')]`}
        />
        <p>
          <strong>In words:</strong> step 1 gives Ava, Ben, Cal, Dee. Step 2 puts team A (Ben, Dee) before team B (Ava, Cal). Even with{" "}
          <code>reverse=True</code>, tied people keep their old order.
        </p>
      </Section>

      <Section id="in-practice" title="Choosing a sort, and what Python really does" eyebrow="In practice">
        <CompareTable
          head={["Algorithm", "Best", "Average", "Worst", "Extra space", "Stable", "Use it when"]}
          rows={[
            ["Bubble", "O(n)", "O(n²)", "O(n²)", "O(1)", "Yes", "Learning; checking in one pass that data is sorted"],
            ["Insertion", "O(n)", "O(n²)", "O(n²)", "O(1)", "Yes", "Small (up to about 32) or nearly sorted lists; items arriving one by one"],
            ["Selection", "O(n²)", "O(n²)", "O(n²)", "O(1)", "No", "Writing is very costly (at most n − 1 swaps)"],
            ["Merge", "O(n log n)", "O(n log n)", "O(n log n)", "O(n)", "Yes", "You need stability; linked lists; data too big for memory"],
            ["Quick", "O(n log n)", "O(n log n)", "O(n²)", "O(log n) stack", "No", "Usually the fastest general sort in memory (random pivot)"],
            ["Heap", "O(n log n)", "O(n log n)", "O(n log n)", "O(1)", "No", "You need a worst-case limit and no extra memory"],
            ["Timsort (Python)", "O(n)", "O(n log n)", "O(n log n)", "O(n)", "Yes", "The default for real data: it reuses sorted stretches"],
          ]}
          caption="Extra space for quick sort is the memory of unfinished calls (the stack). It stays O(log n) if you recurse on the smaller side and loop on the larger."
        />
        <Trap
          title="“O(n log n) always beats O(n²)”"
          wrong="The list is almost sorted, so merge sort must beat insertion sort."
          right="Insertion sort does about n steps there. Merge sort still splits and merges everything."
          why="The average case is not your input."
        />
        <Callout kind="note" title="Going deeper: Python's Timsort">
          <p>
            <code>list.sort()</code> and <code>sorted()</code> use <strong>Timsort</strong>, a mix of merge sort and insertion sort. Real data often
            has stretches that are already in order, called <strong>runs</strong>. Timsort finds rising runs, and strictly falling runs, which it
            reverses. It grows short runs to 32–64 items with binary insertion sort (it finds the spot by halving). Then it merges the runs. When one
            run keeps winning, it jumps ahead in big steps (“galloping”).
          </p>
          <p>
            The result is <Tex>O(n)</Tex> on sorted or reversed data, <Tex>{String.raw`O(n\log n)`}</Tex> in the worst case, and always stable. Java
            uses it for arrays of objects. C++&apos;s <code>std::sort</code> usually uses <strong>introsort</strong>: quick sort that switches to heap
            sort if the recursion gets too deep, with insertion sort for small pieces.
          </p>
        </Callout>
        <Callout kind="tip">
          <p>
            In an interview, use the built-in sort unless the question <em>is</em> about sorting. Say “that is <Tex>{String.raw`O(n\log n)`}</Tex> with
            Timsort, and stable”. When keys are small whole numbers (ages, marks 0–100), mention counting
            sort: <Tex>{String.raw`O(n + k)`}</Tex> for k possible values.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "How much work is merge sort, and why?", back: "O(n log n): about log₂ n levels of halving, and each level costs about n steps to merge." },
            { front: "Comparisons of selection sort on n items?", back: "n(n − 1) ÷ 2, whatever the input. At most n − 1 swaps." },
            { front: "What does insertion sort's cost depend on?", back: "O(n + inversions). An inversion is a pair in the wrong order. Few of them means fast." },
            { front: "Why does merging only look at the two front cards?", back: "Both piles are sorted, so the smallest card left is at the front of one of them." },
            { front: "Why can a comparison sort not beat n log n in the worst case?", back: "There are n! possible orders, and each yes/no look at best halves them. It needs log₂(n!) looks." },
            { front: "Is quick sort always O(n log n)?", back: "No. Bad pivots give O(n²): a last-element pivot on sorted data, or all-equal keys with a 2-group partition." },
            { front: "Does a random pivot fix many equal keys?", back: "No. Every pivot has the same value. Split into 3 groups: smaller, equal, larger." },
            { front: "Bubble sort on 5, 2, 4, 1, 3: how many swaps?", back: "7, one for each inversion. It makes 10 comparisons. Merge sort needs 8." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/big-o", title: "Big-O", why: "How to read O(n²)." },
            { href: "/dsa/binary-search", title: "Binary search", why: "Halving, on sorted data." },
            { href: "/dsa/heaps", title: "Heaps", why: "The tree inside heap sort." },
            { href: "/dsa/arrays-two-pointers", title: "Two pointers", why: "Merge and partition use two fingers." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The three slow ones", body: "Bubble (with early stop) and insertion are O(n) on sorted input. Selection always makes n(n−1)/2 comparisons, but at most n − 1 swaps." },
            { title: "Merge sort", body: "Two halves plus a merge: O(n log n) in every case. O(n) extra space. Stable if ties take the left pile." },
            { title: "Quick sort", body: "Partition puts the pivot in its final place. About 1.39 n log₂ n comparisons on average, O(n²) at worst. Random pivot, 3 groups." },
            { title: "Heap sort", body: "Build a max-heap in O(n), take the biggest n times. O(n log n) worst case, O(1) space, not stable, jumps around memory." },
            { title: "The limit", body: "Sorting by comparing needs at least log₂(n!), about n log₂ n, looks in the worst case. Counting and radix sort do not compare." },
            { title: "Stability", body: "Equal keys keep their order, so you can sort by several keys in passes. Python's Timsort is stable, and O(n) on sorted data." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does it mean for a sort to be stable? Which of the classic sorts are stable?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> items with equal keys come out in the order they went in.
                </p>
                <p>
                  Bubble, insertion, merge and Timsort are stable. Selection, quick and heap sort, in their usual forms, are not: a long swap can jump
                  one item over an equal one. Stability matters for two keys: sort by the second key, then stably by the main key.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "When would you choose insertion sort over merge sort?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when the list is tiny or nearly sorted.
                </p>
                <p>
                  Its cost is <Tex>{String.raw`O(n + I)`}</Tex>, where <Tex>I</Tex> is the number of inversions. It has little overhead, no recursion
                  and no extra memory. That is why Timsort and introsort both use it for small pieces.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When does quick sort hit O(n²), and how do production implementations avoid it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when the pivot keeps splitting the list very unevenly.
                </p>
                <p>
                  Examples: a first or last-element pivot on sorted or reversed input, or many equal keys with the Lomuto partition. Fixes: a random
                  pivot, or the middle value of three picks (median-of-three). Use 3 groups for duplicates. Introsort switches to heap sort when the
                  recursion goes deeper than about <Tex>{String.raw`2\log_2 n`}</Tex>. Recursing into the smaller side and looping on the larger keeps
                  the stack at <Tex>{String.raw`O(\log n)`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Find the k-th largest element of an unsorted array faster than sorting it.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> partition like quick sort, but follow only the side that holds the answer. This is{" "}
                  <strong>quickselect</strong>.
                </p>
                <p>
                  With random pivots and mostly different values, the average is <Tex>O(n)</Tex>: roughly n + n/2 + n/4 + … steps. The worst case is{" "}
                  <Tex>{String.raw`O(n^2)`}</Tex>. A min-heap of size k (smallest on top) is always <Tex>{String.raw`O(n\log k)`}</Tex>. It also works
                  on a stream, where items keep arriving.
                </p>
                <CodeBlock
                  code={`import random

def kth_largest(nums, k):
    target = len(nums) - k           # its place in small-to-big order
    lo, hi = 0, len(nums) - 1
    while True:
        p = random.randint(lo, hi)
        nums[p], nums[hi] = nums[hi], nums[p]
        pivot, i = nums[hi], lo
        for j in range(lo, hi):
            if nums[j] < pivot:
                nums[i], nums[j] = nums[j], nums[i]
                i += 1
        nums[i], nums[hi] = nums[hi], nums[i]   # pivot is now final at i
        if i == target:
            return nums[i]
        if i < target:
            lo = i + 1
        else:
            hi = i - 1`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Sort an array containing only 0s, 1s and 2s in one pass and O(1) space.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> keep 0s at the front, 2s at the back, and 1s between them.
                </p>
                <p>
                  This is the Dutch national flag method. <code>a[:lo]</code> holds 0s, <code>a[lo:mid]</code> holds 1s, and <code>a[hi+1:]</code> (from
                  hi+1 to the end) holds 2s. The unknown middle shrinks each step. One pass, <Tex>O(n)</Tex> time, <Tex>O(1)</Tex> space.
                </p>
                <CodeBlock
                  code={`def sort_colors(a):
    lo, mid, hi = 0, 0, len(a) - 1
    while mid <= hi:
        if a[mid] == 0:
            a[lo], a[mid] = a[mid], a[lo]
            lo += 1
            mid += 1
        elif a[mid] == 1:
            mid += 1
        else:
            a[mid], a[hi] = a[hi], a[mid]
            hi -= 1   # keep mid: the card that came in is not checked yet`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Count the inversions in an array (pairs i < j with a[i] > a[j]).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> count them while merge sort merges.
                </p>
                <p>
                  Checking every pair is <Tex>{String.raw`O(n^2)`}</Tex>. In a merge, a card taken from the right pile is smaller than every card still
                  in the left pile. So it adds <code>len(left) - i</code> inversions at once. Total: <Tex>{String.raw`O(n\log n)`}</Tex>. For 5 2 4 1 3
                  it finds 7.
                </p>
                <CodeBlock
                  code={`def count_inversions(a):
    if len(a) <= 1:
        return a, 0
    mid = len(a) // 2
    left, x = count_inversions(a[:mid])
    right, y = count_inversions(a[mid:])
    merged, i, j, cross = [], 0, 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i]); i += 1
        else:
            merged.append(right[j]); j += 1
            cross += len(left) - i     # it jumps every card left in the pile
    merged += left[i:] + right[j:]
    return merged, x + y + cross`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Prove that comparison sorting needs Ω(n log n) comparisons. How do counting and radix sort get around it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> yes/no answers must tell apart all n! orders, and that takes about n log n of them. (Ω means “at least this
                  rate”.)
                </p>
                <p>
                  Draw the sort as a <strong>decision tree</strong>. Each fork is a comparison and each end is one output order. All <Tex>n!</Tex>{" "}
                  orders need their own end. A tree with <Tex>h</Tex> levels of forks has at most <Tex>{String.raw`2^h`}</Tex> ends. So{" "}
                  <Tex>{String.raw`h \ge \log_2 n!`}</Tex>. Stirling&apos;s estimate of n! shows this is <Tex>{String.raw`\Theta(n\log n)`}</Tex>.
                </p>
                <p>
                  Counting sort counts how often each key appears, using the key as a list index: <Tex>{String.raw`O(n+k)`}</Tex> for keys from 0 to
                  k − 1. Radix sort runs a stable counting sort digit by digit: <Tex>{String.raw`O(d(n+b))`}</Tex> for d digits in base b. Neither
                  compares two keys, so the limit does not apply.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "You need to sort 100 GB of records on a machine with 4 GB of RAM. How?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> sort pieces that fit in memory, then merge the sorted pieces.
                </p>
                <p>
                  This is <strong>external merge sort</strong>. Pass 1: read chunks of about 4 GB (a little less in practice), sort each, and write
                  about 25 sorted files. Pass 2: merge all the files at once. A min-heap holds the front record of each file and gives the smallest.
                </p>
                <p>
                  Use large blocks. The data is read and written about twice. Too many files need several passes. Merge sort fits because it reads each
                  file in order.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
