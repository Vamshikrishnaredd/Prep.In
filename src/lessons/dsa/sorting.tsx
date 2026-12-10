import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { OpsGrowth, SortRace, SortingVisualizer, StabilityDemo } from "./widgets/sorting";

export default function Sorting() {
  return (
    <>
      <Lead>
        <p>
          Interviewers rarely want you to recite quicksort. They want to hear <em>why</em> it is fast, when it degrades, which sorts are stable, and
          how the two core moves, <strong>partition</strong> and <strong>merge</strong>, reappear in quickselect, inversion counting and k-way merges.
          By the end of this page you will be able to trace all six classic sorts by hand, predict which one wins on a given input, and explain what
          Python’s <code>sorted</code> actually does.
        </p>
      </Lead>

      <Section id="quadratic" title="The O(n²) family: compare neighbours, fix one thing per pass" eyebrow="Basics">
        <p>Three simple sorts, three different invariants. Each is worth knowing because each wins somewhere:</p>
        <ul>
          <li>
            <strong>Bubble sort</strong> swaps adjacent out-of-order pairs. After pass <Tex>k</Tex> the largest <Tex>k</Tex> values are parked at the end.
            With an early exit (“no swaps this pass”), a sorted array costs one pass: <Tex>O(n)</Tex>.
          </li>
          <li>
            <strong>Insertion sort</strong> keeps a sorted prefix and slides each new key left until it fits. Its cost is{" "}
            <Tex>{String.raw`O(n + \text{inversions})`}</Tex>, so it is linear on nearly sorted data and the fastest choice for tiny arrays.
          </li>
          <li>
            <strong>Selection sort</strong> finds the minimum of the unsorted part and swaps it into place. It always does{" "}
            <Tex>{String.raw`\binom{n}{2} = n(n-1)/2`}</Tex> comparisons, but at most <Tex>n-1</Tex> swaps, useful when writes are expensive.
          </li>
        </ul>
        <p>Step through them below. The bars, the counters and the highlighted Python line all move together.</p>
        <SortingVisualizer />
        <QuickCheck
          question="You must sort 1,000,000 records that are already in order except for a handful of adjacent swaps. Which of these does the least work?"
          options={["Selection sort", "Insertion sort", "Quick sort with the last element as pivot", "Heap sort"]}
          answer={1}
          explanation={
            <>
              Insertion sort does one comparison per element plus one shift per inversion, so a few swaps cost about <Tex>n</Tex> operations. Selection
              sort still does <Tex>{String.raw`n^2/2 \approx 5\times10^{11}`}</Tex> comparisons, heap sort does <Tex>{String.raw`\sim n\log n`}</Tex>, and a
              last-element pivot on sorted data gives quick sort its <Tex>{String.raw`O(n^2)`}</Tex> worst case.
            </>
          }
        />
      </Section>

      <Section id="divide-and-conquer" title="Divide and conquer: merge sort and quick sort" eyebrow="Core">
        <p>
          The quadratic sorts fix one element per pass. The fast sorts split the problem in half and recurse, so each element only takes part in about{" "}
          <Tex>{String.raw`\log_2 n`}</Tex> rounds of work.
        </p>
        <SubHeading>Merge sort: split blindly, merge carefully</SubHeading>
        <p>
          Cut the array in the middle, sort both halves recursively, then merge two sorted runs by repeatedly taking the smaller head. Merging{" "}
          <Tex>n</Tex> items costs <Tex>{String.raw`\Theta(n)`}</Tex>, and there are <Tex>{String.raw`\log_2 n`}</Tex> levels of halving:
        </p>
        <Formula
          label="Merge sort recurrence"
          tex={String.raw`T(n) = 2\,T(n/2) + \Theta(n) \;\Longrightarrow\; T(n) = \Theta(n \log n)\ \text{(best, average and worst)}`}
        >
          The price is an <Tex>{String.raw`O(n)`}</Tex> buffer for merging. Taking the <em>left</em> head on ties (<code>&lt;=</code>) is what makes it
          stable.
        </Formula>
        <SubHeading>Quick sort: split carefully, combine for free</SubHeading>
        <p>
          Pick a pivot and <strong>partition</strong>: smaller items to its left, the rest to its right. The pivot is now in its final slot, and the
          two sides are sorted independently with nothing to merge. With balanced splits that is again <Tex>{String.raw`\Theta(n\log n)`}</Tex>, about{" "}
          <Tex>{String.raw`1.39\,n\log_2 n`}</Tex> comparisons on average, and it runs in place with tight, cache-friendly loops.
        </p>
        <Formula
          label="When the pivot is always the extreme"
          tex={String.raw`T(n) = T(n-1) + \Theta(n) \;\Longrightarrow\; T(n) = \Theta(n^2)`}
        >
          A last-element pivot on sorted or reversed input peels off one element per partition. A random pivot makes this astronomically unlikely
          regardless of input order.
        </Formula>
        <SubHeading>Heap sort: a priority queue in place</SubHeading>
        <p>
          Build a max-heap in <Tex>{String.raw`O(n)`}</Tex>, then repeatedly swap the root (the max) to the end and sift the new root down. It is
          <Tex>{String.raw`\;O(n\log n)`}</Tex> in the worst case with <Tex>{String.raw`O(1)`}</Tex> extra space, but its jumps across the array are
          cache-unfriendly, so in practice it is slower than quick sort. Pick <em>Merge</em>, <em>Quick</em> or <em>Heap</em> in the visualizer above
          and watch the three strategies.
        </p>
        <Callout kind="pitfall">
          <p>
            Two-way partitioning (Lomuto or Hoare) slows down on arrays full of duplicates, and Lomuto degrades to <Tex>{String.raw`O(n^2)`}</Tex> when
            all keys are equal: every element is “not less than” the pivot, so each split is maximally lopsided. The fix is <strong>3-way
            partitioning</strong> (less / equal / greater, the Dutch national flag), which finishes all-equal input in one pass.
          </p>
        </Callout>
      </Section>

      <Section id="race" title="Race them on the same data" eyebrow="See it">
        <p>
          Big-O hides constants and ignores the input’s shape. A race makes both visible. Before pressing start, commit to a prediction.
        </p>
        <SortRace />
        <p>
          The pattern to remember: no single algorithm wins every input. Nearly sorted data favours adaptive sorts, adversarial orders punish naive
          pivots, and the <Tex>{String.raw`O(n\log n)`}</Tex> guarantees of merge and heap sort are about the worst case, not always the fastest case.
          Here is how the counts scale as n grows:
        </p>
        <OpsGrowth />
        <Formula
          label="Why nobody beats n log n by comparing"
          tex={String.raw`\#\text{comparisons} \;\ge\; \log_2(n!) \;=\; n\log_2 n - n\log_2 e + O(\log n)`}
        >
          A comparison sort is a binary decision tree whose leaves must cover all <Tex>n!</Tex> orderings, so some path has depth at least{" "}
          <Tex>{String.raw`\log_2 n!`}</Tex>. For <Tex>n = 128</Tex> that is 717 comparisons in the worst case; merge sort lands just above it.
          Counting sort and radix sort escape the bound only because they never compare: they index by the key itself.
        </Formula>
      </Section>

      <Section id="stability" title="Stability: what happens to ties" eyebrow="Core">
        <p>
          A sort is <strong>stable</strong> if records with equal keys keep their original relative order. That sounds pedantic until you sort by two
          keys: sort by the secondary key first, then stably by the primary key, and the secondary order survives inside every group.
        </p>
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
              Stability preserves the existing order among equal keys, and the existing order was by timestamp. This is exactly how spreadsheet
              “sort by column B, then click column A” works, and why Python can do multi-key sorts as successive passes.
            </>
          }
        />
        <CodeBlock
          title="Multi-key sorting in Python (list.sort and sorted are stable)"
          code={`people.sort(key=lambda p: p.name)   # secondary key first
people.sort(key=lambda p: p.team)   # stable: names stay sorted inside each team

# Same result in one pass with a tuple key:
people.sort(key=lambda p: (p.team, p.name))

# Mixed directions: team descending, name ascending
people.sort(key=lambda p: p.name)
people.sort(key=lambda p: p.team, reverse=True)   # reverse=True keeps ties stable`}
        />
      </Section>

      <Section id="in-practice" title="Choosing a sort, and what Python really does" eyebrow="In practice">
        <CompareTable
          head={["Algorithm", "Best", "Average", "Worst", "Extra space", "Stable", "Use it when"]}
          rows={[
            ["Bubble", "O(n)", "O(n²)", "O(n²)", "O(1)", "Yes", "Teaching; detecting sortedness in one pass"],
            ["Insertion", "O(n)", "O(n²)", "O(n²)", "O(1)", "Yes", "Small (≲ 32) or nearly sorted arrays; online input"],
            ["Selection", "O(n²)", "O(n²)", "O(n²)", "O(1)", "No", "Writes are very expensive (≤ n − 1 swaps)"],
            ["Merge", "O(n log n)", "O(n log n)", "O(n log n)", "O(n)", "Yes", "Stability, linked lists, external sorting"],
            ["Quick", "O(n log n)", "O(n log n)", "O(n²)", "O(log n) stack", "No", "Fastest in-memory general sort (random pivot)"],
            ["Heap", "O(n log n)", "O(n log n)", "O(n log n)", "O(1)", "No", "Hard worst-case bound with no extra memory"],
            ["Timsort (Python)", "O(n)", "O(n log n)", "O(n log n)", "O(n)", "Yes", "Default for real data: exploits existing runs"],
          ]}
          caption="Quick sort's O(log n) stack assumes you recurse into the smaller side first; naive recursion can reach O(n) depth."
        />
        <Callout kind="note" title="Python's Timsort">
          <p>
            <code>list.sort()</code> and <code>sorted()</code> use <strong>Timsort</strong>, a hybrid of merge sort and insertion sort designed for real
            data, which is rarely random. It scans for natural <em>runs</em> (ascending, or strictly descending which it reverses), extends short runs
            to a minimum length of 32–64 with binary insertion sort, then merges runs with merge sort, switching to “galloping” (exponential search)
            when one run keeps winning. Result: <Tex>{String.raw`O(n)`}</Tex> on sorted or reversed data, <Tex>{String.raw`O(n\log n)`}</Tex> worst case,
            and always stable. Java uses it for object arrays; C++’s <code>std::sort</code> uses introsort (quick sort that falls back to heap sort
            when recursion gets too deep, plus insertion sort for small slices).
          </p>
        </Callout>
        <Callout kind="tip">
          <p>
            In an interview, sort with the built-in unless the question <em>is</em> the sort. Say “that’s <Tex>{String.raw`O(n\log n)`}</Tex> with
            Timsort, stable”, then spend your time on the real problem. When keys are small integers (ages, scores 0–100), mention counting sort for{" "}
            <Tex>{String.raw`O(n + k)`}</Tex>.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Quadratic trio", body: "Bubble and insertion are O(n) on sorted input (adaptive); selection is always n(n−1)/2 comparisons but ≤ n − 1 swaps." },
            { title: "Merge sort", body: "T(n) = 2T(n/2) + n → Θ(n log n) always. O(n) extra space. Stable if ties take the left run." },
            { title: "Quick sort", body: "Partition puts the pivot in its final slot. Average 1.39 n log₂ n comparisons, worst O(n²); random pivot + 3-way partition fix it." },
            { title: "Heap sort", body: "Build a max-heap in O(n), extract n times: O(n log n) worst case, O(1) space, not stable, cache-unfriendly." },
            { title: "Lower bound", body: "Comparison sorts need ≥ log₂(n!) ≈ n log₂ n comparisons. Counting and radix sort avoid comparisons." },
            { title: "Stability", body: "Equal keys keep their order. Enables multi-key sorts as successive passes. Python's Timsort is stable and O(n) on runs." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does it mean for a sort to be stable? Which of the classic sorts are stable?",
            a: (
              <p>
                Records with equal keys come out in the same relative order they went in. Bubble, insertion, merge and Timsort are stable; selection,
                quick and heap sort are not (long-distance swaps can jump one equal key over another). It matters for multi-key sorts: sort by the
                secondary key, then stably by the primary key.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "When would you choose insertion sort over merge sort?",
            a: (
              <p>
                For small arrays (tens of elements) and nearly sorted data. Its cost is <Tex>{String.raw`O(n + I)`}</Tex> where <Tex>I</Tex> is the number
                of inversions, it has tiny constants, no recursion and no extra memory. That is why Timsort and introsort both hand small slices to
                insertion sort.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When does quick sort hit O(n²), and how do production implementations avoid it?",
            a: (
              <p>
                When the pivot is repeatedly the smallest or largest element: first/last-element pivots on sorted or reversed input, or many equal keys
                with a 2-way partition. Fixes: random pivot or median-of-three; 3-way partitioning for duplicates; introsort, which tracks recursion
                depth and switches to heap sort beyond about <Tex>{String.raw`2\log_2 n`}</Tex>; and recursing into the smaller side first to bound
                the stack at <Tex>{String.raw`O(\log n)`}</Tex>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Find the k-th largest element of an unsorted array faster than sorting it.",
            a: (
              <>
                <p>
                  Quickselect: partition like quick sort but recurse into only the side containing the target index. Average{" "}
                  <Tex>{String.raw`O(n)`}</Tex> (n + n/2 + n/4 + …), worst <Tex>{String.raw`O(n^2)`}</Tex>, made unlikely by a random pivot. A size-k
                  min-heap gives a guaranteed <Tex>{String.raw`O(n\log k)`}</Tex> and works on streams.
                </p>
                <CodeBlock
                  code={`import random

def kth_largest(nums, k):
    target = len(nums) - k           # its index in ascending order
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
                  Dutch national flag (3-way partition). Keep <code>a[:lo]</code> = 0s, <code>a[lo:mid]</code> = 1s, <code>a[hi+1:]</code> = 2s, and
                  shrink the unknown middle. One pass, <Tex>{String.raw`O(n)`}</Tex> time, <Tex>{String.raw`O(1)`}</Tex> space.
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
            hi -= 1   # don't advance mid: the swapped-in value is unexamined`}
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
                  Brute force is <Tex>{String.raw`O(n^2)`}</Tex>. Piggyback on merge sort: when the merge takes from the right run, that element is smaller
                  than every remaining left element, so it closes <code>len(left) - i</code> inversions at once. <Tex>{String.raw`O(n\log n)`}</Tex>.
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
            cross += len(left) - i     # right[j] jumps every remaining left item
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
              <p>
                Model any comparison sort as a binary decision tree: each internal node is a comparison, each leaf an output permutation. All{" "}
                <Tex>n!</Tex> permutations must appear as leaves, and a binary tree of height <Tex>h</Tex> has at most <Tex>{String.raw`2^h`}</Tex> leaves,
                so <Tex>{String.raw`h \ge \log_2 n! = \Theta(n\log n)`}</Tex> by Stirling. Counting sort uses keys as array indices (
                <Tex>{String.raw`O(n+k)`}</Tex> for keys in <Tex>{String.raw`[0,k)`}</Tex>); radix sort applies a stable counting sort digit by digit (
                <Tex>{String.raw`O(d(n+b))`}</Tex>). Neither compares two keys, so the decision-tree argument does not apply.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "You need to sort 100 GB of records on a machine with 4 GB of RAM. How?",
            a: (
              <p>
                External merge sort. Pass 1: read ~4 GB chunks, sort each in memory (Timsort/quick sort), write 25 sorted run files. Pass 2: k-way merge
                the 25 runs with a min-heap of each run’s current head, reading and writing through large buffers so disk access stays sequential. Cost
                is about two reads and two writes of the data. With too many runs for one merge, merge in multiple passes. Merge sort wins here because
                it only ever needs sequential access.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
