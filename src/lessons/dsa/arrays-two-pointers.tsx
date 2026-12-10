import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ContainerWater, DutchFlag, PalindromeCheck, TwoSumSorted } from "./widgets/arrays-two-pointers";

export default function ArraysTwoPointers() {
  return (
    <>
      <Lead>
        <p>
          Arrays and strings are the input to most coding questions, and a large share of them have the same shape: a brute force that checks all
          pairs in O(n²), and a two-pointer pass that does it in O(n) by exploiting order or symmetry. Interviewers want the fast version{" "}
          <em>and</em> the one-sentence argument for why it never misses an answer. Here you&apos;ll watch both pointers move and see exactly what each
          move rules out.
        </p>
      </Lead>

      <Section id="arrays" title="Arrays and strings in one minute" eyebrow="Basics">
        <p>
          An array is one contiguous block of memory. Element i lives at <code>start + i × size</code>, so reading or writing any index is O(1). The
          price is paid when the shape changes: inserting or deleting in the middle shifts everything after it.
        </p>
        <CompareTable
          head={["Operation", "Python list", "Why"]}
          rows={[
            ["Read / write a[i]", "O(1)", "Address arithmetic"],
            ["Append / pop at the end", "O(1) amortized", "Spare capacity; geometric resizing"],
            ["Insert / delete at index i", "O(n − i)", "Everything after i shifts by one"],
            ["Search an unsorted array", "O(n)", "Must look at every element"],
            ["Search a sorted array", "O(log n)", "Binary search"],
            ["Slice a[i:j]", "O(j − i)", "Copies the elements"],
          ]}
        />
        <p>
          Python strings are immutable arrays of characters: <code>s[i]</code> is O(1), but every &quot;modification&quot; builds a new string. To
          edit a string in place, convert it to a list of characters and <code>&apos;&apos;.join()</code> it at the end.
        </p>
        <Callout kind="intuition">
          <p>
            The two-pointer patterns all use two indices into the same array and move them so that every step permanently discards some candidates.
            Each pointer moves at most n times, so the whole scan is O(n). There are three flavors: <strong>converging</strong> (from both ends
            toward the middle), <strong>same-direction</strong> (a fast reader and a slow writer), and <strong>partitioning</strong> (several
            boundaries that sweep regions of the array).
          </p>
        </Callout>
      </Section>

      <Section id="two-sum-sorted" title="Converging pointers: two-sum on a sorted array" eyebrow="Core">
        <p>
          Given a sorted array and a target, find two entries that add up to the target. Brute force checks all{" "}
          <Tex>{String.raw`\binom{n}{2} = n(n-1)/2`}</Tex> pairs. Two pointers start at the two ends and look at one pair per step:
        </p>
        <ul>
          <li>
            Sum too small? The right pointer already holds the largest value still in play, so the left value can&apos;t reach the target with{" "}
            <em>anything</em>. Move left inward.
          </li>
          <li>Sum too big? The left pointer holds the smallest value in play, so the right value is too big with everything. Move right inward.</li>
        </ul>
        <TwoSumSorted />
        <p>
          The grid makes the argument visual: sums increase to the right and downward, so from the top-right corner a single comparison tells you
          that an entire row is too small or an entire column is too big. That is the same staircase walk used to search a matrix whose rows and
          columns are both sorted.
        </p>
        <QuickCheck
          question="Why doesn't the two-pointer two-sum work on an unsorted array?"
          options={[
            "It does work; it just takes O(n log n)",
            "When the sum is too small, a[R] is no longer guaranteed to be the largest remaining value, so discarding a[L] might discard the answer",
            "Pointers can only move on sorted memory",
            "It works but may return the pair in the wrong order",
          ]}
          answer={1}
          explanation={
            <>
              Every move is justified by &quot;a[R] is the biggest partner left&quot; or &quot;a[L] is the smallest partner left&quot;. Without order,
              neither is true. Either sort first (O(n log n), losing the original indices unless you carry them) or use a hash map for O(n) (see the
              hash-maps lesson).
            </>
          }
        />
      </Section>

      <Section id="palindromes" title="Symmetric pointers: valid palindrome" eyebrow="Core">
        <p>
          A palindrome reads the same in both directions, so compare the first character with the last, the second with the second-last, and so
          on. The interview version ignores case and anything that isn&apos;t a letter or digit. The naive solution builds a cleaned copy and
          compares it with its reverse: O(n) time, O(n) extra space. Skipping junk with the pointers themselves keeps it at O(1) space.
        </p>
        <PalindromeCheck />
        <Callout kind="pitfall">
          <p>
            Two classic bugs: forgetting the <code>l &lt; r</code> guard inside the skip loops (a string of only punctuation runs a pointer off the
            end), and treating digits as junk. <code>&quot;0P&quot;</code> is <em>not</em> a palindrome, because <code>&apos;0&apos;</code> is
            alphanumeric.
          </p>
        </Callout>
        <SubHeading>Follow-up: allowed to delete one character</SubHeading>
        <p>
          At the first mismatch you have exactly two choices: drop the left character or drop the right one. Check both remaining ranges with the
          same scan, still O(n) overall.
        </p>
        <CodeBlock
          title="Valid palindrome II"
          code={`def valid_palindrome(s):
    def is_pal(l, r):
        while l < r:
            if s[l] != s[r]:
                return False
            l, r = l + 1, r - 1
        return True

    l, r = 0, len(s) - 1
    while l < r:
        if s[l] != s[r]:
            return is_pal(l + 1, r) or is_pal(l, r - 1)
        l, r = l + 1, r - 1
    return True`}
          highlightLines={[12]}
        />
      </Section>

      <Section id="container" title="Container with most water: a greedy you can prove" eyebrow="Core">
        <p>
          Pick two vertical walls; the water they hold is limited by the shorter one. The goal is the largest area over all pairs:
        </p>
        <Formula
          label="Area between walls l and r"
          tex={String.raw`\text{area}(l, r) = \min(h_l, h_r)\cdot (r - l)`}
          where={[
            [String.raw`h_l, h_r`, "wall heights"],
            [String.raw`r - l`, "width"],
          ]}
        >
          Start with the widest pair. Width can only shrink from here, so the only hope of a larger area is a taller limiting wall, and the limiting
          wall is the shorter one. Moving the taller wall keeps the same (or a smaller) limit with less width: it can never help.
        </Formula>
        <ContainerWater />
        <p>
          The proof in one line: if <Tex>{String.raw`h_l \le h_r`}</Tex>, every pair <Tex>{String.raw`(l, k)`}</Tex> with{" "}
          <Tex>{String.raw`l < k < r`}</Tex> has height <Tex>{String.raw`\le h_l`}</Tex> and width <Tex>{String.raw`< r - l`}</Tex>, so its area is
          below the area we just measured. Discarding <Tex>l</Tex> loses nothing. Each step discards one wall, so the scan takes n − 1 steps.
        </p>
        <QuickCheck
          question="Walls h[l] = 3 and h[r] = 9 stand 10 apart (area 30). Why is it safe to discard l?"
          options={[
            "Because a wall of height 3 can never be part of the best container",
            "Every container that keeps l and a nearer right wall is at most 3 tall and narrower than 10, so its area is below 30",
            "Because the optimal container always uses the tallest wall",
            "It isn't safe; we have to try moving both",
          ]}
          answer={1}
          explanation={
            <>
              The argument is about the <em>remaining</em> partners of l, not about l in general. Pairs of l with walls to the right of r were
              already ruled out by earlier moves, and pairs with walls between l and r are dominated by the container we just measured.
            </>
          }
        />
      </Section>

      <Section id="same-direction" title="Same-direction pointers: read and write" eyebrow="Core">
        <p>
          When you must modify an array in place, run a fast <strong>read</strong> pointer over every element and a slow <strong>write</strong>{" "}
          pointer that marks the end of the part you have kept. The invariant <code>a[:w]</code> = &quot;the answer so far&quot; makes these easy to
          get right.
        </p>
        <CodeBlock
          title="Remove duplicates from a sorted array, in place"
          code={`def remove_duplicates(a):
    if not a:
        return 0
    w = 1                         # a[:w] holds the unique values so far
    for r in range(1, len(a)):    # r reads every element once
        if a[r] != a[w - 1]:
            a[w] = a[r]
            w += 1
    return w

a = [1, 1, 2, 3, 3, 3, 4]
k = remove_duplicates(a)
print(k, a[:k])`}
          output="4 [1, 2, 3, 4]"
        />
        <p>
          The same skeleton solves &quot;move zeroes to the end&quot; (keep non-zeros, then fill the tail with zeros), &quot;remove element&quot;
          and &quot;compress string&quot;. The fast/slow idea reappears in linked lists for cycle detection.
        </p>
      </Section>

      <Section id="dutch-flag" title="Partitioning: the Dutch national flag" eyebrow="Advanced">
        <p>
          Sort an array of 0s, 1s and 2s in one pass and O(1) space. Counting and rewriting takes two passes; Dijkstra&apos;s three-pointer
          partition does it in one by maintaining four regions at all times.
        </p>
        <DutchFlag />
        <QuickCheck
          question="After swapping a[mid] with a[high], why does mid stay where it is?"
          options={[
            "To keep the loop running at least n times",
            "The value that arrived from position high has never been examined, so it still needs a decision",
            "Because a[high] is always 2",
            "It doesn't matter; advancing mid there is equally correct",
          ]}
          answer={1}
          explanation={
            <>
              Everything right of high was unknown until now, so the incoming value could be 0, 1 or 2. In contrast, the value swapped in from low is
              always a 1 (or mid itself, when low = mid), already classified, which is why mid advances in the 0 case.
            </>
          }
        />
        <Callout kind="tip">
          <p>
            This is exactly the 3-way partition that makes quicksort robust to many duplicate keys: elements &lt; pivot, = pivot and &gt; pivot.
            Mention it when the interviewer asks how to handle arrays full of equal values.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Converging pointers", body: "Sorted input + pair condition: start at both ends; each step discards a value that can't be in any answer. O(n)." },
            { title: "State the elimination", body: "Too small → the left value fails even with the largest partner. Too big → the right value fails even with the smallest." },
            { title: "Greedy proof pattern", body: "Container: move the shorter wall; every skipped container is narrower and no taller than the one just measured." },
            { title: "Read/write pointers", body: "Fast r reads everything, slow w marks the kept prefix a[:w]. In-place filtering in O(n) time, O(1) space." },
            { title: "Three-way partition", body: "low/mid/high keep [0s | 1s | unknown | 2s]. Don't advance mid after a swap with high." },
            { title: "Complexities", body: "All of these are O(n) time and O(1) extra space; sorting first adds O(n log n)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Given a sorted array, return a new array of the squares, also sorted. Can you beat O(n log n)?",
            a: (
              <>
                <p>
                  Yes. The largest square comes from one of the two ends (the most negative or the most positive value). Compare the ends, write the
                  bigger square at the back of the output, move that pointer inward: O(n) time.
                </p>
                <CodeBlock
                  code={`def sorted_squares(a):
    out = [0] * len(a)
    l, r = 0, len(a) - 1
    for k in range(len(a) - 1, -1, -1):
        if abs(a[l]) > abs(a[r]):
            out[k] = a[l] * a[l]; l += 1
        else:
            out[k] = a[r] * a[r]; r -= 1
    return out`}
                />
              </>
            ),
          },
          {
            level: "Easy",
            q: "Move all zeroes to the end while keeping the order of the other elements, in place.",
            a: (
              <>
                <p>Read/write pointers: copy every non-zero forward to the write position, then zero-fill the tail. O(n) time, O(1) space.</p>
                <CodeBlock
                  code={`def move_zeroes(a):
    w = 0
    for r in range(len(a)):
        if a[r] != 0:
            a[w], a[r] = a[r], a[w]   # swap keeps it one pass
            w += 1`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "3Sum: find all unique triplets that sum to zero.",
            a: (
              <>
                <p>
                  Sort, then for each anchor i run two-sum with converging pointers on the suffix. Skip duplicate anchors and duplicate second values to
                  avoid repeated triplets. O(n²) time, O(1) extra space besides sorting and the output; better than O(n³) brute force.
                </p>
                <CodeBlock
                  code={`def three_sum(nums):
    nums.sort()
    res = []
    for i in range(len(nums) - 2):
        if nums[i] > 0:
            break                          # smallest value positive: done
        if i > 0 and nums[i] == nums[i - 1]:
            continue                       # skip duplicate anchors
        l, r = i + 1, len(nums) - 1
        while l < r:
            s = nums[i] + nums[l] + nums[r]
            if s < 0:
                l += 1
            elif s > 0:
                r -= 1
            else:
                res.append([nums[i], nums[l], nums[r]])
                l, r = l + 1, r - 1
                while l < r and nums[l] == nums[l - 1]:
                    l += 1                 # skip duplicate second values
    return res`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Merge sorted array b (length n) into sorted array a, which has m values followed by n empty slots.",
            a: (
              <>
                <p>
                  Fill from the back: the largest remaining value goes into the last free slot. Writing from the back never overwrites an unread value
                  of a, so no extra array is needed. O(m + n) time, O(1) space. Stop when b is exhausted; leftovers of a are already in place.
                </p>
                <CodeBlock
                  code={`def merge(a, m, b, n):
    i, j, k = m - 1, n - 1, m + n - 1
    while j >= 0:
        if i >= 0 and a[i] > b[j]:
            a[k] = a[i]; i -= 1
        else:
            a[k] = b[j]; j -= 1
        k -= 1`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why is the container-with-most-water greedy correct, and what is its complexity?",
            a: (
              <p>
                With walls l &lt; r and h[l] ≤ h[r], any container (l, k) for l &lt; k &lt; r has width less than r − l and height min(h[l], h[k]) ≤
                h[l], so its area is at most the current one. So l can be discarded without losing the optimum. Each step discards one index, giving
                n − 1 steps: O(n) time and O(1) space, versus O(n²) for all pairs.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Trapping rain water: how much water do the bars hold, in O(n) time and O(1) space?",
            a: (
              <>
                <p>
                  Water above bar i is min(max left of i, max right of i) − h[i]. Two pointers avoid storing both prefix arrays: if h[l] &lt; h[r], the
                  right side has a wall at least as tall as h[l], so the water at l is decided by left_max alone. Process the side with the smaller bar
                  and update its running max.
                </p>
                <CodeBlock
                  code={`def trap(h):
    l, r = 0, len(h) - 1
    left_max = right_max = water = 0
    while l < r:
        if h[l] < h[r]:
            left_max = max(left_max, h[l])
            water += left_max - h[l]
            l += 1
        else:
            right_max = max(right_max, h[r])
            water += right_max - h[r]
            r -= 1
    return water

print(trap([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]))`}
                  output="6"
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Sort colors (0/1/2) in one pass. What are the invariants, and how many swaps can it do?",
            a: (
              <p>
                Maintain a[:low] = 0s, a[low:mid] = 1s, a[mid:high+1] unknown, a[high+1:] = 2s. Each iteration shrinks the unknown region by exactly
                one (mid advances or high retreats), so there are exactly n iterations and at most n swaps. O(n) time, O(1) space. The same partition
                generalizes to quicksort&apos;s 3-way partition around a pivot, which keeps it O(n log n) on arrays with many duplicates.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
