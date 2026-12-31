import Link from "next/link";
import { CompareTable, Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { HeapPlayground, HeapifyVsPushes, KWayMerge, RunningMedian, TopKStream } from "./widgets/heaps";

/** Six job slips as a pyramid, and the same six numbers in one row. One colour for each level. */
function PyramidAndRow() {
  // [number, x in the pyramid, y in the pyramid, colour of its level]
  const slips: [number, number, number, string][] = [
    [2, 116, 22, "#c7d2fe"],
    [5, 66, 70, "#fed7aa"],
    [3, 166, 70, "#fed7aa"],
    [9, 36, 118, "#a7f3d0"],
    [6, 96, 118, "#a7f3d0"],
    [8, 146, 118, "#a7f3d0"],
  ];
  return (
    <svg
      viewBox="0 0 240 196"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A pyramid with 2 on top, then 5 and 3, then 9, 6 and 8. Below it the same numbers in one row: 2, 5, 3, 9, 6, 8."
    >
      <path d="M116 22 L66 70 L36 118 M66 70 L96 118 M116 22 L166 70 L146 118" fill="none" stroke="#a1a1aa" />
      {slips.map(([v, x, y, fill], i) => (
        <g key={v}>
          <circle cx={x} cy={y} r={16} fill={fill} stroke="#52525b" />
          <text x={x} y={y + 5} fontSize={13} textAnchor="middle" fill="#18181b">
            {v}
          </text>
          <rect x={32 + i * 29} y={146} width={27} height={24} rx={4} fill={fill} stroke="#52525b" />
          <text x={45 + i * 29} y={163} fontSize={13} textAnchor="middle" fill="#18181b">
            {v}
          </text>
        </g>
      ))}
      <text x={140} y={20} fontSize={10} fill="#4338ca">
        most urgent
      </text>
      <text x={119} y={188} fontSize={10} textAnchor="middle" fill="#52525b">
        same slips, row by row
      </text>
    </svg>
  );
}

export default function Heaps() {
  return (
    <>
      <Lead>
        <p>
          A repair shop keeps job slips, each with the days left. The most urgent job is done first, and new slips keep coming. How do you find the next job without reading them all?
        </p>
        <p>
          You stack the slips in a loose pyramid that is cheap to keep in order. This is a heap, and Python’s <code>heapq</code> module has it ready.
        </p>
      </Lead>

      <BigIdea
        hook="Keep the slips in a pyramid where no slip is more urgent than the one above it. The most urgent one is then always on top."
        because="Each slip is only compared with the one above and the ones below. So a change moves a slip along one short path, not through the whole pile."
      >
        <PyramidAndRow />
      </BigIdea>

      <Section id="by-hand" title="Six job slips" eyebrow="Start here">
        <p>
          The number on a slip is the days left, so small means urgent. 2 is on top. Under it are 5 and 3. Under the 5 are 9 and 6. Under the 3 is 8. The only rule: no slip is more urgent than the one above it.
        </p>
        <p>
          The most urgent job takes one look. The rest is not fully sorted (5 stands before 3), and that is fine.
        </p>
        <QuickCheck
          kind="predict"
          question="The shop now has 1,000,000 slips in the pyramid. A new, very urgent slip arrives. At most how many places must it move up?"
          options={["About 500,000", "About 1,000", "19", "1,000,000"]}
          answer={2}
          explanation="19. Each row holds twice as many slips as the row above: 1, 2, 4, 8 and so on. A million slips fill only 20 rows, so one slip moves at most 19 times."
        />
        <p>
          Back to six slips. A new slip with 1 day arrives. Put it in the next free place, under the 3. Then swap it upward while it beats the slip
          above.
        </p>
        <CompareTable
          head={["Step", "Row by row"]}
          rows={[
            ["Start", "2 5 3 9 6 8"],
            ["Add 1", "2 5 3 9 6 8 1"],
            ["1 < 3: swap", "2 5 1 9 6 8 3"],
            ["1 < 2: swap", "1 5 2 9 6 8 3"],
            ["Take out 1", "3 5 2 9 6 8"],
            ["3 > 2: swap", "2 5 3 9 6 8"],
          ]}
          caption="Each row lists the pyramid from the top, left to right."
        />
        <p>
          The 1 needed 2 swaps. To take it out, move the <em>last</em> slip (3) to the top. Swap it down with the more urgent one below (2). After 1 swap, you are back at the start.
        </p>
        <p>
          The code below does the same.
        </p>
        <CodeBlock
          title="The six slips with heapq"
          code={`import heapq

slips = [2, 5, 3, 9, 6, 8]       # days left, row by row
print("top:", slips[0])          # [0] is the first box

heapq.heappush(slips, 1)         # add a slip
print(slips)

print("taken:", heapq.heappop(slips))  # remove the smallest
print(slips)`}
          output={`top: 2
[1, 5, 2, 9, 6, 8, 3]
taken: 1
[2, 5, 3, 9, 6, 8]`}
        />
        <p>
          <strong>In words:</strong> <code>slips[0]</code> reads the 2. <code>heappush</code> adds the 1. <code>heappop</code> hands it back.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Cost"]}
          rows={[
            ["The pyramid, smallest on top", "min-heap (biggest on top: max-heap)", "—"],
            ["The slips row by row in a list", "array layout", "—"],
            ["Looking at the top slip", "peek", "O(1)"],
            ["Swapping a slip up", "sift up", "O(log n)"],
            ["Swapping a slip down", "sift down", "O(log n)"],
          ]}
        />
        <p>
          <code>n</code> is how many slips there are. <strong>O(1)</strong> means the same work however many. <strong>O(log n)</strong> means one more
          step when n doubles. A queue served by urgency, not arrival, is a <strong>priority queue</strong>. A heap usually builds it.
        </p>
      </Section>

      <Section id="heap" title="A pyramid that lives in a list" eyebrow="Basics">
        <p>
          The pyramid is a <strong>tree</strong>, and each slip is a <strong>node</strong>. The top is the <strong>root</strong>. A node has a <strong>parent</strong> above and <strong>children</strong> below. No children: a <strong>leaf</strong>.
        </p>
        <p>
          In a <strong>binary min-heap</strong>, a node has at most two children, and every parent is ≤ its children. The tree is <strong>complete</strong>: rows fill left to right, with no gaps. So it fits in a plain list.
        </p>
        <Formula
          label="Index arithmetic (boxes numbered from 0)"
          tex={String.raw`\text{parent}(i) = \left\lfloor \tfrac{i-1}{2} \right\rfloor,\qquad \text{left}(i) = 2i+1,\qquad \text{right}(i) = 2i+2`}
          where={[
            [String.raw`i`, "the box number (index) of a node"],
            [String.raw`\lfloor\ \rfloor`, "round down"],
          ]}
        >
          <strong>In words:</strong> in <code>[2, 5, 3, 9, 6, 8]</code> the 5 sits in box 1. Its children are in boxes 3 and 4: the 9 and the 6. The 8
          sits in box 5. Its parent is in box (5−1)//2 = 2, the 3. (<code>{"//"}</code> divides and rounds down.)
        </Formula>
        <p>
          The smallest value is always in box 0. The <strong>height</strong> is the number of steps from the root to the lowest row:{" "}
          <Tex>{String.raw`\lfloor \log_2 n \rfloor`}</Tex>. Here <Tex>{String.raw`\log_2 n`}</Tex> asks how many times you can halve n. For a million
          items that is 19 steps, or 20 rows.
        </p>
        <p>
          This heap has its own numbers. Press <strong>Push</strong> to add the 4, then <strong>Pop min</strong>.
        </p>
        <HeapPlayground />
        <QuickCheck
          question="Is the array [1, 3, 2, 7, 4, 5] a valid min-heap?"
          options={[
            "Yes",
            "No: the siblings 3 and 2 are out of order",
            "No: a heap must be sorted",
            "No: 7 > 4, so the bottom level is out of order",
          ]}
          answer={0}
          explanation={
            <>
              Check only parent and child pairs: 1 ≤ 3 and 1 ≤ 2; 3 ≤ 7 and 3 ≤ 4; 2 ≤ 5. All hold. Children of the same parent (siblings) can be
              in any order. A list sorted from small to large is always a min-heap, but most heaps are not sorted.
            </>
          }
        />
        <CompareTable
          head={["Operation", "Cost", "How"]}
          rows={[
            ["Peek min", "O(1)", "Read h[0]"],
            ["Push", "O(log n)", "Add as a new leaf, sift up"],
            ["Pop min", "O(log n)", "Swap the root with the last leaf, remove it, sift down"],
            ["Build from n items", "O(n)", "Heapify from the bottom up"],
            ["Find or delete any value", "O(n)", "The rule does not say where it is, so look at each one; then O(log n) to repair"],
          ]}
          caption="O(n) means twice as many items, twice the work."
        />
      </Section>

      <Section id="heapify" title="Heapify: build a heap in O(n)" eyebrow="Core">
        <p>
          Someone hands you a messy pile of n slips. You could push them one by one. That costs up to{" "}
          <Tex>{String.raw`O(n\log n)`}</Tex>: n pushes, each climbing up to log n rows.
        </p>
        <p>
          There is a cheaper way. Start at the last node that has a child, and sift it <em>down</em>. Then do the
          same for each node before it, back to the root. This is <strong>heapify</strong>, and it costs only O(n).
        </p>
        <p>
          Why is it cheaper? A node can only sink as far as the rows below it. Most nodes are near the bottom, so most barely move. Below, compare the
          two methods on 15 numbers. Start with “Descending” (big to small) and read the two totals.
        </p>
        <HeapifyVsPushes />
        <Formula
          label="Why bottom-up heapify is linear"
          tex={String.raw`\sum_{h=0}^{\lfloor \log_2 n\rfloor} \underbrace{\left\lceil \frac{n}{2^{h+1}} \right\rceil}_{\text{nodes of height } h} \cdot O(h) \;=\; O\!\left(n \sum_{h \ge 0} \frac{h}{2^{h}}\right) \;=\; O(2n) \;=\; O(n)`}
          where={[
            [String.raw`h`, "height of a node: rows below it"],
            [String.raw`\textstyle\sum`, "add up over all heights"],
            [String.raw`\lceil\ \rceil`, "round up"],
          ]}
        >
          <strong>In words:</strong> count the nodes at each height, times how far each can sink. With 15 nodes: 8 leaves sink 0, 4 nodes sink 1, 2
          sink 2 and 1 sinks 3. That is at most 4 + 4 + 3 = 11 swaps.
        </Formula>
        <p>
          Pushing works the other way: the many nodes near the bottom may climb the whole tree, so the sum is about{" "}
          <Tex>{String.raw`\tfrac{n}{2}\log_2n`}</Tex>. With the same 15 numbers, big to small, pushes need 34 swaps.
        </p>
      </Section>

      <Section id="heapq" title="heapq in five minutes" eyebrow="Core">
        <p>
          Python&apos;s <code>heapq</code> functions work on an ordinary list that you own. They compare items with <code>&lt;</code>. In Python 3.13
          and older, the public functions only make a min-heap. (3.14 added max-heap ones.) The code below tries each tool on tiny lists.
        </p>
        <CodeBlock
          title="The whole API you need"
          code={`import heapq, itertools

h = [5, 1, 8, 3]
heapq.heapify(h)                  # O(n), reorders h itself
print(h)
heapq.heappush(h, 2)              # O(log n)
print(heapq.heappop(h), h)        # O(log n)
print(h[0])                       # peek, O(1)
print(heapq.heapreplace(h, 7), h) # pop first, then push
print(heapq.heappushpop(h, 0), h) # push first, then pop

data = [4, 9, 1, 7]
print(heapq.nlargest(3, data))

# Max-heap: put a minus sign on the way in and out
mx = []
for x in data:
    heapq.heappush(mx, -x)
print(-heapq.heappop(mx))

# (priority, tie-breaker, task)
counter = itertools.count()       # gives 0, 1, 2, ...
pq = []
for priority, task in [(2, "fan"), (1, "tv"), (2, "iron")]:
    heapq.heappush(pq, (priority, next(counter), {"job": task}))
while pq:
    print(heapq.heappop(pq))`}
          output={`[1, 3, 8, 5]
1 [2, 3, 8, 5]
2
2 [3, 5, 8, 7]
0 [3, 5, 8, 7]
[9, 7, 4]
9
(1, 1, {'job': 'tv'})
(2, 0, {'job': 'fan'})
(2, 2, {'job': 'iron'})`}
        />
        <p>
          <strong>In words:</strong> <code>heapreplace</code> returned the old smallest, 2, and put 7 in. It does that even when the new value is
          smaller. <code>heappushpop</code> gave the 0 straight back, because 0 was not above the smallest. <code>nlargest</code> (and{" "}
          <code>nsmallest</code>) costs O(n log k) and takes <code>key=</code>, a function that says what to compare.
        </p>
        <Trap
          title="“(priority, task) is enough”"
          wrong={
            <p>
              Push <code>(2, task_a)</code> and <code>(2, task_b)</code>. The priorities tie, so Python compares the tasks. Two dicts cannot be
              compared: <code>TypeError</code>.
            </p>
          }
          right={
            <p>
              Push <code>(2, 0, task_a)</code> and <code>(2, 2, task_b)</code>. The second number is different every time, so the tasks are never
              compared.
            </p>
          }
          why="Python compares tuples one field at a time and moves on only at a tie. A counter or a list index makes a good tie-breaker."
        />
        <p>
          <code>heapq</code> has no lock. To share one queue between threads, use <code>queue.PriorityQueue</code>.
        </p>
      </Section>

      <Section id="top-k" title="Top-k: keep a small heap, not a big sort" eyebrow="In practice">
        <p>
          A game shows only the best few scores. “The best k” is called <strong>top-k</strong>. Sorting every score costs <Tex>{String.raw`O(n\log n)`}</Tex> and keeps them all. A heap that never grows past k does better.
        </p>
        <QuickCheck
          kind="predict"
          question="You must keep the 100 highest scores from a stream of a billion. Which structure, and what sits at its root?"
          options={[
            "A max-heap of all scores; the root is the highest score",
            "A min-heap of size 100; the root is the 100th-highest score seen so far",
            "A max-heap of size 100; the root is the highest score",
            "A sorted list of size 100; binary-insert each score",
          ]}
          answer={1}
          explanation={
            <>
              For each new score you ask: “does it beat the weakest of my top 100?” A min-heap keeps that weakest one at its root, so the check is
              O(1). A max-heap would show you the <em>best</em> score, which does not help you choose whom to drop. A sorted list works, but each
              insert costs O(k).
            </>
          }
        />
        <p>
          So the k <em>largest</em> need a <em>min</em>-heap of size k. Its root is the bar to beat. A new score that beats it replaces it, at cost
          O(log k). The total is <Tex>{String.raw`O(n\log k)`}</Tex> time and <Tex>{String.raw`O(k)`}</Tex> memory, even for an endless stream. Step
          through the stream below and count how often the heap changes.
        </p>
        <TopKStream />
        <CompareTable
          head={["Approach", "Time", "Extra memory", "Best when"]}
          rows={[
            ["Sort everything", "O(n log n)", "O(n)", "You need everything sorted anyway"],
            ["Size-k min-heap", "O(n log k)", "O(k)", "Streams; k much smaller than n; data too big for memory"],
            ["heapify + k pops", "O(n + k log n)", "O(n)", "All data in memory, k fairly large"],
            ["Quickselect", "O(n) average, O(n²) worst", "O(1)", "One question, order inside the top k not needed"],
          ]}
        />
        <Callout kind="note" title="Going deeper: quickselect">
          <p>
            Pick one value, called the pivot. Move bigger values to one side and smaller ones to the other. Then repeat only on the side that holds
            your answer. The O(1) memory is for the version that loops and reorders the list itself.
          </p>
        </Callout>
      </Section>

      <Section id="k-way-merge" title="Merging k sorted lists" eyebrow="Advanced">
        <p>
          Three counters each have a sorted pile of slips. The next slip for one big pile is on top of one of them. So keep only those three tops in a heap.
        </p>
        <p>
          This is a <strong>k-way merge</strong>. Each of the N items passes through a heap of size k once: <Tex>{String.raw`O(N\log k)`}</Tex>. Checking all k tops each time costs <Tex>{String.raw`O(Nk)`}</Tex>. The figure has its own lists.
        </p>
        <KWayMerge />
        <p>
          The code below merges three <strong>linked lists</strong> (chains of nodes, each pointing to the next).
        </p>
        <CodeBlock
          title="Merge k sorted linked lists"
          code={`import heapq

class ListNode:
    def __init__(self, val, next=None):
        self.val, self.next = val, next

def build(values):                    # list -> linked list
    node = None
    for v in reversed(values):
        node = ListNode(v, node)
    return node

def merge_k_lists(lists):
    heap = [(node.val, i, node) for i, node in enumerate(lists) if node]
    heapq.heapify(heap)
    dummy = tail = ListNode(0)
    while heap:
        _, i, node = heapq.heappop(heap)
        tail.next = node
        tail = node
        if node.next:
            heapq.heappush(heap, (node.next.val, i, node.next))
    return dummy.next

node = merge_k_lists([build([1, 4]), build([2, 6]), build([3, 5])])
while node:
    print(node.val, end=" ")
    node = node.next`}
          highlightLines={[14]}
          output={`1 2 3 4 5 6`}
        />
        <p>
          <strong>In words:</strong> the heap starts with 1, 2 and 3. Out comes 1, and the 4 behind it goes in. <code>enumerate</code> numbers each list, so <code>(val, i)</code> never ties.
        </p>
        <p>
          For sorted Python lists, <code>heapq.merge(*lists)</code> does this, one item at a time.
        </p>
      </Section>

      <Section id="median" title="The middle value of a stream, with two heaps" eyebrow="Advanced">
        <p>
          The <strong>median</strong> is the middle value when everything is sorted. A heap shows you one end, not the middle. So cut the values into
          two halves.
        </p>
        <p>
          The smaller half goes in a max-heap, so its biggest is on top. The larger half goes in a min-heap, so its smallest is on top. The two tops
          are the middle of the data. In the figure, add a huge value and see how little the median moves.
        </p>
        <RunningMedian />
        <Callout kind="note" title="Going deeper: two follow-up questions">
          <p>
            If every value is a whole number from 0 to 100, keep 101 counters. Adding costs O(1), and finding the median means walking at most 101
            counters.
          </p>
          <p>
            For the median of only the latest values (a <strong>sliding window</strong>), use <strong>lazy deletion</strong>: note which values have
            left, and throw each away only when it reaches a top. Keep separate counts of the live values to balance the halves.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is the one rule of a min-heap?", back: "Every parent ≤ its children. The smallest is on top. Siblings can be in any order." },
            { front: "Children and parent of box i?", back: "Children: 2i+1 and 2i+2.\nParent: (i−1)//2." },
            { front: "Costs: peek, push, pop, heapify?", back: "Peek O(1). Push and pop O(log n). Heapify O(n)." },
            { front: "Why is heapify O(n), not O(n log n)?", back: "Most nodes are near the bottom and can sink only a row or two. Only a few nodes can sink far." },
            { front: "Why a min-heap for the k largest?", back: "Its root is the weakest of your best k. One look tells you whether a new item gets in." },
            { front: "Is a heap a sorted list?", back: "No. [2, 5, 3, 9, 6, 8] is a valid min-heap. Only parents and children are ordered." },
            { front: "Is (priority, task) always safe to push?", back: "No. On a tie Python compares the tasks, which can raise TypeError. Use (priority, counter, task)." },
            { front: "Push 1 into [2, 5, 3, 9, 6, 8]. Result?", back: "1 goes under 3, swaps with 3, then with 2.\n[1, 5, 2, 9, 6, 8, 3]" },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/shortest-paths", title: "Shortest paths", why: "A heap picks the closest unfinished place next." },
            { href: "/dsa/sorting", title: "Sorting", why: "Popping a heap again and again gives the values in order." },
            { href: "/dsa/big-o", title: "Big-O", why: "Where O(1), O(log n) and O(n) come from." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Shape + order", body: "Complete tree in a list; parent ≤ children. Children of i: 2i+1, 2i+2. Parent: (i−1)//2." },
            { title: "Costs", body: "Peek O(1); push and pop O(log n); heapify O(n); finding any value O(n)." },
            { title: "Direction", body: "k largest → min-heap of size k (root = bar to beat). k smallest → max-heap (minus sign in heapq)." },
            { title: "heapq tools", body: "heapify, heappush, heappop, heapreplace, heappushpop, nlargest. Tuples (priority, counter, item)." },
            { title: "K-way merge", body: "Heap of one head per list: O(N log k). Used to merge k lists and to sort data too big for memory." },
            { title: "Running median", body: "Max-heap low + min-heap high, sizes differ by at most 1: O(log n) to add, O(1) to read." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Return the k-th largest element of an array.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> keep a min-heap of the k largest so far; its top is the answer.
                </p>
                <p>
                  <Tex>{String.raw`O(n\log k)`}</Tex> time, <Tex>{String.raw`O(k)`}</Tex> space. Mention quickselect for <Tex>{String.raw`O(n)`}</Tex>{" "}
                  on average. <code>nums[:k]</code> is a slice: a copy of the first k items.
                </p>
                <CodeBlock
                  code={`import heapq

def kth_largest(nums, k):
    heap = nums[:k]
    heapq.heapify(heap)
    for x in nums[k:]:
        if x > heap[0]:
            heapq.heapreplace(heap, x)
    return heap[0]`}
                />
              </>
            ),
          },
          {
            level: "Easy",
            q: "Return the k points closest to the origin.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> keep the k nearest points, with the farthest of them on top.
                </p>
                <p>
                  This is top-k in a mirror: the k <em>smallest</em> distances in a <em>max</em>-heap, made with a minus sign. Compare squared
                  distances, so you need no square root. <Tex>{String.raw`O(n\log k)`}</Tex>.
                </p>
                <CodeBlock
                  code={`import heapq

def k_closest(points, k):
    heap = []                                   # (-dist², x, y): farthest on top
    for x, y in points:
        d = x * x + y * y
        if len(heap) < k:
            heapq.heappush(heap, (-d, x, y))
        elif d < -heap[0][0]:                   # closer than the farthest kept
            heapq.heapreplace(heap, (-d, x, y))
    return [(x, y) for _, x, y in heap]`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Return the k most frequent elements.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> count each item, then take the k biggest counts.
                </p>
                <p>
                  <code>Counter</code> is a ready-made hash map (a lookup table) of counts. With a heap this is{" "}
                  <Tex>{String.raw`O(n\log k)`}</Tex>. A follow-up: make one bucket per possible count, 1 to n, and read from the biggest. That is{" "}
                  <Tex>{String.raw`O(n)`}</Tex>.
                </p>
                <CodeBlock
                  code={`from collections import Counter
import heapq

def top_k_frequent(nums, k):
    counts = Counter(nums)
    return heapq.nlargest(k, counts, key=counts.get)`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Given meeting intervals, how many rooms do you need?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> go through meetings by start time and reuse the room that frees first.
                </p>
                <p>
                  Keep a min-heap of the end times of the rooms. If the earliest end is at or before the next start, reuse that room. If not, open a
                  new one. The final heap size is the most meetings running at once. <Tex>{String.raw`O(n\log n)`}</Tex>.
                </p>
                <CodeBlock
                  code={`import heapq

def min_meeting_rooms(intervals):
    ends = []                                   # end time of each room
    for start, end in sorted(intervals):
        if ends and ends[0] <= start:
            heapq.heapreplace(ends, end)        # reuse the room that frees first
        else:
            heapq.heappush(ends, end)
    return len(ends)`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why is heapify O(n) when each sift-down is O(log n)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> only the root can sink log n rows; most nodes can sink very little.
                </p>
                <p>
                  A node at height h moves down at most h rows. Only about <Tex>{String.raw`n/2^{h+1}`}</Tex> nodes have height h. Half are leaves (no
                  work), a quarter have height 1, and so on. The sum <Tex>{String.raw`\sum_h n h / 2^{h+1}`}</Tex> comes to at most about n. Pushing
                  one at a time is <Tex>{String.raw`O(n\log n)`}</Tex> in the worst case, because the many bottom nodes may climb the whole tree.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Design a structure that returns the median of a stream at any time.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> two heaps, one for each half, with the middle values on top.
                </p>
                <p>
                  A max-heap holds the smaller half and a min-heap the larger half. Their sizes are equal, or the max-heap has one more. To add a
                  value, push it into the max-heap. Move that heap&apos;s top to the min-heap. Move one back if the min-heap got bigger. These are at
                  most three moves, each <Tex>{String.raw`O(\log n)`}</Tex>. The median is the max-heap&apos;s top, or the average of both tops.
                </p>
                <p>
                  Variations: a small range of whole numbers can use counters. A sliding window needs lazy deletion or an always-sorted structure (a
                  balanced search tree, or <code>SortedList</code> from the extra library <code>sortedcontainers</code>).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "heapq has no decrease-key or remove. How do you change an item's priority (e.g. in Dijkstra or a task scheduler)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> push a new entry, and ignore the old one when it comes out.
                </p>
                <p>
                  This is lazy deletion. Store each item&apos;s current priority (or a “removed” mark) in a dict. When you pop an entry that no longer
                  matches, skip it. Old entries stay inside, so the heap can grow with the number of updates. A push or pop costs{" "}
                  <Tex>{String.raw`O(\log m)`}</Tex> for m entries, and each old entry is skipped once.
                </p>
                <p>
                  The other way is an <strong>indexed heap</strong>. A dict remembers each item&apos;s box. After changing a priority, you sift that
                  item up or down. That is a true <Tex>{String.raw`O(\log n)`}</Tex> “decrease-key” (lowering a priority), with no old entries. Dijkstra
                  is a recipe for <Link href="/dsa/shortest-paths" className="text-indigo-700 underline">shortest paths</Link>.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
