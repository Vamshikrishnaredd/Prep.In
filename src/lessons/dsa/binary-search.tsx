import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BinarySearchTrace, GuessingGame, RotatedSearch, SearchOnAnswer } from "./widgets/binary-search";

export default function Lesson() {
  return (
    <>
      <Lead>
        Binary search throws away half of what is left with every question, so a million sorted items need at most 20 looks. The idea takes a minute to
        learn and an afternoon to get right: the bugs live in the boundaries. This lesson builds the habit that removes them, a loop invariant, and then
        stretches the same loop to first-true searches and to problems with no array at all.
      </Lead>

      <Section id="halving" title="Why halving is so powerful" eyebrow="Basics">
        <p>
          Picture the number-guessing game: I think of a number from 1 to N and answer only &quot;higher&quot; or &quot;lower&quot;. If you guess the middle,
          one answer removes half the candidates. After k answers at most <Tex>{String.raw`N / 2^k`}</Tex> remain, and you are done when that reaches one.
        </p>
        <Formula
          tex={String.raw`\text{guesses} \le \lceil \log_2 (N+1) \rceil`}
          label="Worst case for N sorted candidates"
          where={[
            [String.raw`N`, "number of candidates"],
            [String.raw`\log_2`, "how many times N can be halved"],
          ]}
        >
          N = 100 needs 7, N = 1,000 needs 10, N = 1,000,000 needs 20. A linear scan would need up to a million.
        </Formula>
        <GuessingGame />
        <Callout kind="intuition" title="Information, not cleverness">
          Each answer carries one bit. To single out one of N possibilities you need log₂ N bits, so no comparison-based strategy beats binary search. The
          only requirement is that the data lets you rule out a whole half from a single comparison, which sortedness (or any monotone property) gives you.
        </Callout>
      </Section>

      <Section id="template" title="The loop, and the invariant that keeps it honest" eyebrow="Core">
        <p>
          Decide first what the loop maintains. For an exact match on a sorted list, the invariant is: <em>if the target is present, it lies in
          a[lo..hi], both ends included</em>. Every line then follows. The loop runs while the range is non-empty (<code>lo &lt;= hi</code>), looks at the
          middle, and either returns or shrinks the range <em>past</em> mid, since mid has just been checked.
        </p>
        <CodeBlock
          title="Exact match: O(log n) time, O(1) space"
          lang="python"
          code={`def binary_search(a, target):
    lo, hi = 0, len(a) - 1            # invariant: target, if present, is in a[lo..hi]
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1              # a[0..mid] are all too small
        else:
            hi = mid - 1              # a[mid..] are all too big
    return -1`}
        />
        <Callout kind="note" title="About (lo + hi) // 2">
          In Python integers never overflow, so it is safe. In C++ or Java <code>lo + hi</code> can overflow a 32-bit int, which is why interviewers
          like <code>lo + (hi - lo) // 2</code>. Mentioning it signals you know the famous bug that sat in JDK&apos;s binary search for years.
        </Callout>
        <p>
          Step through the figure in the next section on the exact-match variant, then flip on &quot;Plant a bug&quot; and search for 29. Changing <code>lo &lt;= hi</code> to{" "}
          <code>lo &lt; hi</code> silently skips the last remaining candidate.
        </p>
        <QuickCheck
          question="In the exact-match loop, why do we set lo = mid + 1 and not lo = mid?"
          options={[
            "mid + 1 is faster to compute",
            "a[mid] was just compared and is known to be too small, so excluding it guarantees the range strictly shrinks",
            "Otherwise the array would be modified",
            "It does not matter; both are correct",
          ]}
          answer={1}
          explanation="mid has already been ruled out. Keeping it (lo = mid) can leave the range unchanged when lo and mid coincide, which is an infinite loop."
        />
      </Section>

      <Section id="boundaries" title="First-true searches: lower_bound and upper_bound" eyebrow="Core">
        <p>
          Exact match is the rare case. Most interview problems ask for a boundary: the first index with <code>a[i] &gt;= x</code>, how many elements are
          less than x, where to insert x, the first and last position of a duplicate. All of them are one idea: a predicate that reads
          F F F … F T T T … T along the array, and you want the first T.
        </p>
        <p>
          Use a half-open range <code>[lo, hi)</code> with <code>hi = len(a)</code>, so &quot;nothing satisfies it&quot; is a legal answer. The invariant
          is now: everything left of lo is False, everything from hi onward is True. When mid is False we move lo past it; when mid is True it might be
          the answer, so we keep it with <code>hi = mid</code>.
        </p>
        <BinarySearchTrace />
        <CodeBlock
          title="The template that covers 90% of problems"
          lang="python"
          code={`def first_true(lo, hi, pred):
    # pred is monotone on [lo, hi): False ... False True ... True
    # returns the first x with pred(x) True, or hi if there is none
    while lo < hi:
        mid = (lo + hi) // 2
        if pred(mid):
            hi = mid                  # mid could be the answer: keep it
        else:
            lo = mid + 1              # mid is False, and so is everything left of it
    return lo

def lower_bound(a, x):                # == bisect.bisect_left(a, x)
    return first_true(0, len(a), lambda i: a[i] >= x)

def upper_bound(a, x):                # == bisect.bisect_right(a, x)
    return first_true(0, len(a), lambda i: a[i] > x)

def count_and_range(a, x):
    left, right = lower_bound(a, x), upper_bound(a, x)
    return right - left, (left, right - 1) if right > left else None`}
        />
        <Callout kind="pitfall" title="The three classic off-by-ones">
          1) <code>lo &lt; hi</code> vs <code>lo &lt;= hi</code>: pair it with the matching range convention (closed pairs with <code>&lt;=</code>,
          half-open with <code>&lt;</code>). 2) <code>lo = mid</code> instead of <code>mid + 1</code> loops forever once hi − lo = 1. 3)
          <code> hi = mid - 1</code> in a first-true search discards a possible answer. In the figure each bug has a target that triggers it.
        </Callout>
        <QuickCheck
          question="For a = [2, 3, 5, 5, 5, 8] and x = 5, what do lower_bound and upper_bound return?"
          options={["2 and 3", "2 and 5", "4 and 5", "2 and 4"]}
          answer={1}
          explanation="lower_bound is the first index with a[i] >= 5, which is 2. upper_bound is the first index with a[i] > 5, which is 5 (the value 8). Their difference, 3, is the count of 5s."
        />
      </Section>

      <Section id="answer" title="Binary search on the answer" eyebrow="Advanced">
        <p>
          The most valuable generalisation: you do not need an array at all, only a yes/no question that flips exactly once. &quot;Can Koko finish the piles at
          speed k within h hours?&quot; and &quot;Can the ship carry everything in D days with capacity c?&quot; are both monotone, because a faster eater or a
          bigger ship can never do worse. So search the smallest feasible value instead of trying every one.
        </p>
        <SearchOnAnswer />
        <p>The recipe has three steps and works for dozens of problems (split array, minimise the largest sum, magnetic force, aggressive cows):</p>
        <ol className="ml-5 list-decimal space-y-1.5">
          <li>Define the candidate range: the smallest conceivable answer to the largest.</li>
          <li>Write <code>feasible(x)</code> as a plain O(n) check, usually a greedy pass.</li>
          <li>Convince yourself it is monotone, then run first-true (or last-true, by searching for the first false and subtracting one).</li>
        </ol>
        <CodeBlock
          title="Koko eating bananas: O(n log max(piles))"
          lang="python"
          code={`def min_eating_speed(piles, h):
    def feasible(k):
        return sum((p + k - 1) // k for p in piles) <= h   # ceil(p / k) in integers

    lo, hi = 1, max(piles)            # eating faster than the biggest pile never helps
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo

def ship_within_days(weights, days):
    def feasible(cap):
        used, load = 1, 0
        for w in weights:
            if load + w > cap:        # start a new day
                used += 1
                load = 0
            load += w
        return used <= days

    lo, hi = max(weights), sum(weights)   # must carry the heaviest; one day carries all
    while lo < hi:
        mid = (lo + hi) // 2
        if feasible(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo`}
        />
        <Callout kind="tip" title="Cost of a search on the answer">
          Time is (cost of one feasibility check) × log₂(range size). For Koko that is O(n · log max(piles)); for ship capacity O(n · log(sum(weights))).
          Say it aloud; interviewers listen for it. It also works on real numbers: loop a fixed 50–100 times, or until hi − lo is tiny, and use
          <code> mid = (lo + hi) / 2</code> with <code>lo = mid</code> and <code>hi = mid</code>.
        </Callout>
      </Section>

      <Section id="rotated" title="When the array is not fully sorted" eyebrow="Advanced">
        <p>
          Sortedness is sufficient, not necessary. In a sorted array that was rotated (<code>[19, 23, 27, 31, 36, 3, 5, 8, 12, 15]</code>) one half around any
          mid is still sorted. Identify that half with <code>a[lo] &lt;= a[mid]</code>, check whether the target falls in its range, and keep or discard that
          half accordingly. The same &quot;find the half that tells you something&quot; idea solves peak finding (compare <code>a[mid]</code> with{" "}
          <code>a[mid+1]</code>) and finding the minimum of a rotated array.
        </p>
        <RotatedSearch />
        <Callout kind="pitfall" title="Duplicates break the guarantee">
          If a[lo] == a[mid] == a[hi] you cannot tell which half is sorted. The standard fix is to shrink both ends by one, which degrades the worst case to
          O(n). Only the distinct-values version is O(log n).
        </Callout>
        <CodeBlock
          title="Search in a rotated sorted array (distinct values)"
          lang="python"
          code={`def search_rotated(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[lo] <= a[mid]:                  # left half is sorted
            if a[lo] <= target < a[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                # right half is sorted
            if a[mid] < target <= a[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1`}
        />
      </Section>

      <Section id="data-science" title="Where you will actually use it" eyebrow="Practice">
        <CompareTable
          head={["Situation", "What to reach for", "Cost"]}
          rows={[
            ["Find a value in a sorted array", "bisect_left and check a[i] == x", "O(log n)"],
            ["Insert while keeping a list sorted", "bisect.insort (the search is O(log n), the shift is O(n))", "O(n)"],
            ["Percentile or rank in sorted data", "bisect_left(sorted_x, v) / n", "O(log n) per query"],
            ["Bucketing continuous values", "bisect on bin edges (what np.searchsorted does)", "O(log b) per value"],
            ["Smallest threshold meeting a metric", "Binary search on the answer, with a monotone metric check", "O(n log range)"],
          ]}
        />
        <p className="mt-3">
          In pandas and NumPy, <code>np.searchsorted(edges, values)</code> is vectorised binary search, and it is how time-series joins like{" "}
          <code>merge_asof</code> and histogram binning avoid O(n·m) work. Sorting once (O(n log n)) pays for itself the moment you answer more than about
          log n queries.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Requirement", body: "A predicate that flips exactly once (sortedness is the usual way to get one). Each probe discards half: O(log n) time, O(1) space iteratively." },
            { title: "Pick one convention", body: "Closed [lo, hi] with while lo <= hi, hi = mid - 1 for exact match; half-open [lo, hi) with while lo < hi, hi = mid for first-true." },
            { title: "State the invariant", body: "Say aloud what is true of everything left of lo and everything from hi on; each update must preserve it and shrink the range." },
            { title: "Boundaries, not matches", body: "bisect_left is first >= x, bisect_right is first > x; their difference is the count of x. last-true = first-false minus one." },
            { title: "Search the answer", body: "Define a monotone feasible(x), a range from smallest to largest conceivable answer, and run first-true. Total cost = check cost × log(range)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the time complexity of binary search, and what must hold for it to work?",
            a: "O(log n) comparisons, O(1) extra space when iterative (O(log n) stack if recursive). It needs random access and a predicate that is monotone over the index space, typically a sorted array. On a linked list you cannot reach the middle in O(1), so it loses its advantage.",
          },
          {
            level: "Easy",
            q: "Why can an implementation loop forever, and how do you prevent it?",
            a: "If an update leaves lo and hi unchanged, for example lo = mid when mid == lo (which happens when hi − lo = 1 and mid rounds down). Always move past an index you have already ruled out (mid + 1 or mid − 1), and for first-true searches pair hi = mid with lo = mid + 1 and the condition lo < hi.",
          },
          {
            level: "Medium",
            q: "Return the first and last position of a target in a sorted array with duplicates, in O(log n).",
            a: "left = lower_bound(a, x) and right = upper_bound(a, x) - 1. If left == len(a) or a[left] != x the target is absent, so return [-1, -1]. Two O(log n) searches; do not find one match and scan outward, which is O(n) with many duplicates.",
          },
          {
            level: "Medium",
            q: "Koko has piles and h hours. How do you find the minimum eating speed, and what is the complexity?",
            a: "Binary search on k in [1, max(piles)]. feasible(k) = sum(ceil(p / k)) <= h is monotone because a faster speed never needs more hours. Take the first feasible k. Each check is O(n), and there are O(log max(piles)) of them, giving O(n log max(piles)).",
          },
          {
            level: "Medium",
            q: "Search a rotated sorted array of distinct values in O(log n). What changes if there are duplicates?",
            a: "At each mid one half is sorted (test a[lo] <= a[mid]). If the target lies in that half's range, go there; otherwise go to the other half. With duplicates, a[lo] == a[mid] == a[hi] hides which half is sorted, so you shrink the range by one on each side in that case and the worst case becomes O(n).",
          },
          {
            level: "Hard",
            q: "Find the median of two sorted arrays of sizes m and n in O(log(min(m, n))).",
            a: "Binary search on the partition of the shorter array. Choose i elements from A and j = (m + n + 1) // 2 − i from B so the left parts hold half the elements. The partition is valid when A[i−1] <= B[j] and B[j−1] <= A[i]. If A[i−1] > B[j], move i left; otherwise move it right. The median comes from the max of the left parts (and the min of the right parts for an even total). Searching the shorter array keeps indices in range and gives the log(min) bound.",
          },
        ]}
      />
    </>
  );
}
