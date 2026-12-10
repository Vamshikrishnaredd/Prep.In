import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { HeapPlayground, HeapifyVsPushes, KWayMerge, RunningMedian, TopKStream } from "./widgets/heaps";

export default function Heaps() {
  return (
    <>
      <Lead>
        <p>
          Whenever a problem says “the k largest”, “the closest”, “the next event”, “merge sorted streams” or “the running median”, the answer is a
          priority queue, and in Python that means <code>heapq</code>. Interviewers check three things: that you know why push and pop are{" "}
          <Tex>{String.raw`O(\log n)`}</Tex>, that you pick the right heap direction (a <em>min</em>-heap for the k <em>largest</em>), and that you can
          wire tuples and negation correctly. Every figure below runs the same code you would write.
        </p>
      </Lead>

      <Section id="heap" title="A tree that lives in an array" eyebrow="Basics">
        <p>
          A <strong>binary min-heap</strong> is a complete binary tree where every parent is ≤ its children. That is the whole rule: siblings and
          cousins are unordered, so a heap is much weaker than a sorted array, and therefore much cheaper to maintain. Because the tree is complete,
          it packs into an array level by level with no pointers:
        </p>
        <Formula
          label="Index arithmetic (0-based)"
          tex={String.raw`\text{parent}(i) = \left\lfloor \tfrac{i-1}{2} \right\rfloor,\qquad \text{left}(i) = 2i+1,\qquad \text{right}(i) = 2i+2`}
        >
          The minimum is always at index 0. The height is <Tex>{String.raw`\lfloor \log_2 n \rfloor`}</Tex>, so a path from root to leaf is short:
          20 levels for a million items.
        </Formula>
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
              Check only parent-child pairs: 1 ≤ 3 and 1 ≤ 2; 3 ≤ 7 and 3 ≤ 4; 2 ≤ 5. All hold. Siblings (3 and 2, or 7 and 4) can be in any order.
              Every sorted array is a heap, but most heaps are not sorted.
            </>
          }
        />
        <CompareTable
          head={["Operation", "Cost", "How"]}
          rows={[
            ["Peek min", "O(1)", "h[0]"],
            ["Push", "O(log n)", "Append as a leaf, sift up"],
            ["Pop min", "O(log n)", "Swap root with last leaf, pop, sift down"],
            ["Build from n items", "O(n)", "Bottom-up heapify"],
            ["Search / delete arbitrary", "O(n)", "No ordering to steer by: scan (then O(log n) to fix)"],
          ]}
        />
      </Section>

      <Section id="heapify" title="Heapify in O(n): the counterintuitive one" eyebrow="Core">
        <p>
          Building a heap by pushing n items costs <Tex>{String.raw`O(n\log n)`}</Tex>. Building it bottom-up is linear, and interviewers love asking
          why. The trick: sift <em>down</em> from the last internal node to the root. A node’s cost is its <em>height</em>, and most nodes have tiny
          height.
        </p>
        <HeapifyVsPushes />
        <Formula
          label="Why bottom-up heapify is linear"
          tex={String.raw`\sum_{h=0}^{\lfloor \log_2 n\rfloor} \underbrace{\left\lceil \frac{n}{2^{h+1}} \right\rceil}_{\text{nodes of height } h} \cdot O(h) \;=\; O\!\left(n \sum_{h \ge 0} \frac{h}{2^{h}}\right) \;=\; O(2n) \;=\; O(n)`}
        >
          Pushing does the opposite: the many nodes near the bottom are the ones that may travel the full height, so the sum is dominated by{" "}
          <Tex>{String.raw`\tfrac{n}{2}\log_2 n`}</Tex>. Same heap, different direction of travel.
        </Formula>
      </Section>

      <Section id="heapq" title="heapq in five minutes" eyebrow="Core">
        <p>
          Python’s <code>heapq</code> functions operate on a plain list that you own. It is a min-heap only, compares items with <code>&lt;</code>, and
          is not thread-safe (use <code>queue.PriorityQueue</code> for that).
        </p>
        <CodeBlock
          title="The whole API you need"
          code={`import heapq, itertools

h = [5, 1, 8, 3]
heapq.heapify(h)               # O(n), in place; h[0] is now 1
heapq.heappush(h, 2)           # O(log n)
smallest = heapq.heappop(h)    # O(log n) -> 1
peek = h[0]                    # O(1)
heapq.heapreplace(h, 7)        # pop, then push: returns the old min even if 7 is smaller
heapq.heappushpop(h, 0)        # push, then pop: 0 comes straight back if it is <= the min
heapq.nlargest(3, data)        # O(n log k); also nsmallest; both accept key=

# Max-heap: negate on the way in and out
mx = []
heapq.heappush(mx, -x)
biggest = -heapq.heappop(mx)

# (priority, tie-breaker, payload): the counter means payloads are never compared
counter = itertools.count()
heapq.heappush(pq, (priority, next(counter), task))`}
        />
        <Callout kind="pitfall">
          <p>
            Pushing <code>(priority, obj)</code> works until two priorities tie and Python tries <code>obj_a &lt; obj_b</code>, raising{" "}
            <code>TypeError</code> for dicts or custom nodes. Always insert a unique tie-breaker (a counter or the list index) as the second field.
          </p>
        </Callout>
      </Section>

      <Section id="top-k" title="Top-k: keep a small heap, not a big sort" eyebrow="In practice">
        <p>
          For the k largest of n items, sorting costs <Tex>{String.raw`O(n\log n)`}</Tex> and needs all the data. A min-heap capped at k costs{" "}
          <Tex>{String.raw`O(n\log k)`}</Tex> time and <Tex>{String.raw`O(k)`}</Tex> memory, and works on an endless stream.
        </p>
        <TopKStream />
        <QuickCheck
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
              The question for every newcomer is “does it beat the weakest of my top 100?”, and a min-heap answers that in O(1) at its root. A max-heap of
              size 100 would put the <em>best</em> score at the root, which is useless for eviction. A sorted list works but costs O(k) per insert.
            </>
          }
        />
        <CompareTable
          head={["Approach", "Time", "Extra memory", "Best when"]}
          rows={[
            ["Sort everything", "O(n log n)", "O(n)", "You need everything sorted anyway"],
            ["Size-k min-heap", "O(n log k)", "O(k)", "Streams; k ≪ n; data does not fit in memory"],
            ["heapify + k pops", "O(n + k log n)", "O(n)", "All data in memory, k moderately large"],
            ["Quickselect", "O(n) average, O(n²) worst", "O(1)", "One-off query, order within the top k not needed"],
          ]}
        />
      </Section>

      <Section id="k-way-merge" title="Merging k sorted sequences" eyebrow="Advanced">
        <p>
          The smallest remaining item overall must be the head of one of the k lists, so a heap of k heads always knows what comes next. Each of the N
          items enters and leaves a size-k heap once: <Tex>{String.raw`O(N\log k)`}</Tex>, versus <Tex>{String.raw`O(Nk)`}</Tex> for scanning all
          heads every time.
        </p>
        <KWayMerge />
        <CodeBlock
          title="Merge k sorted linked lists"
          code={`import heapq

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
    return dummy.next`}
          highlightLines={[4]}
        />
        <p>
          The list index <code>i</code> is the tie-breaker: only one node per list is ever in the heap, so <code>(val, i)</code> is unique and the{" "}
          <code>ListNode</code> objects are never compared. For plain iterables, <code>heapq.merge(*lists)</code> does this lazily.
        </p>
      </Section>

      <Section id="median" title="Median of a stream with two heaps" eyebrow="Advanced">
        <p>
          A single heap gives you an extreme, not the middle. Two heaps that face each other, a max-heap for the smaller half and a min-heap for the
          larger half, expose the two middle values at their roots.
        </p>
        <RunningMedian />
        <Callout kind="tip">
          <p>
            Follow-ups you should expect: “values are integers in 0–100” (keep 101 counters and walk them: O(100) per query, O(1) per insert), and
            “median of a sliding window” (the same two heaps plus <em>lazy deletion</em>: remember which values left the window and discard them only
            when they surface at a root).
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Shape + order", body: "Complete tree in an array; parent ≤ children. Children of i: 2i+1, 2i+2. Parent: (i−1)//2." },
            { title: "Costs", body: "Peek O(1); push and pop O(log n); heapify O(n); arbitrary search O(n)." },
            { title: "Direction", body: "k largest → min-heap of size k (root = bar to beat). k smallest → max-heap (negate in heapq)." },
            { title: "heapq idioms", body: "heapify, heappush, heappop, heapreplace, heappushpop, nlargest. Tuples (priority, counter, item)." },
            { title: "K-way merge", body: "Heap of one head per list: O(N log k). Basis of external sort and merge-k-lists." },
            { title: "Running median", body: "Max-heap low + min-heap high, sizes differ by ≤ 1: O(log n) insert, O(1) median." },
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
                  Keep a min-heap of the k largest seen so far; its root is the answer. <Tex>{String.raw`O(n\log k)`}</Tex> time,{" "}
                  <Tex>{String.raw`O(k)`}</Tex> space. Mention quickselect for <Tex>{String.raw`O(n)`}</Tex> average.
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
                  The mirror image of top-k: keep the k <em>smallest</em> distances in a <em>max</em>-heap (negated), evicting the farthest. Compare
                  squared distances to skip the square root. <Tex>{String.raw`O(n\log k)`}</Tex>.
                </p>
                <CodeBlock
                  code={`import heapq

def k_closest(points, k):
    heap = []                                   # (-dist², x, y): max-heap by distance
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
                  Count with a hash map, then take the k largest counts with a heap: <Tex>{String.raw`O(n\log k)`}</Tex>. A bucket sort by frequency (index
                  = count, at most n) gets <Tex>{String.raw`O(n)`}</Tex>, a good follow-up answer.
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
                  Sort by start time and keep a min-heap of end times of rooms in use. If the earliest-ending room is free by the next start, reuse it
                  (heapreplace); otherwise open a new room. The heap’s final size is the peak overlap. <Tex>{String.raw`O(n\log n)`}</Tex>.
                </p>
                <CodeBlock
                  code={`import heapq

def min_meeting_rooms(intervals):
    ends = []                                   # end times of busy rooms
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
              <p>
                Because the log n bound is for the root only. A node at height h sifts down at most h levels, and only about{" "}
                <Tex>{String.raw`n/2^{h+1}`}</Tex> nodes have height h: half are leaves (0 work), a quarter have height 1, and so on. Summing{" "}
                <Tex>{String.raw`\sum_h n h / 2^{h+1}`}</Tex> gives at most n. Pushing one at a time is <Tex>{String.raw`O(n\log n)`}</Tex> because the
                many bottom nodes are the ones that may climb the full height.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Design a structure that returns the median of a stream at any time.",
            a: (
              <p>
                Two heaps: a max-heap with the smaller half and a min-heap with the larger half, sizes equal or the max-heap one bigger. Insert by pushing
                into the max-heap, moving its max to the min-heap, and moving back if the min-heap grew larger: three <Tex>{String.raw`O(\log n)`}</Tex>{" "}
                operations. The median is the max-heap root, or the mean of both roots. Variants: bounded integer values use counting; sliding windows
                need lazy deletion or a balanced BST/<code>SortedList</code>.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "heapq has no decrease-key or remove. How do you change an item's priority (e.g. in Dijkstra or a task scheduler)?",
            a: (
              <p>
                Lazy deletion: push a new entry with the new priority and record the item’s current priority (or a “removed” flag) in a dict; when an
                entry is popped, skip it if it is stale. The heap may hold duplicates, so it can grow to O(number of updates), but each operation stays{" "}
                <Tex>{String.raw`O(\log n)`}</Tex>. The alternative is an indexed heap that keeps a position map item → index and sifts the item up or
                down in place after changing its key: true <Tex>{String.raw`O(\log n)`}</Tex> decrease-key with no stale entries.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
