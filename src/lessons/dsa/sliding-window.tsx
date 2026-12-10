import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { FixedWindowFigure, LongestUniqueFigure, MinWindowFigure, PointerBudgetFigure } from "./widgets/sliding-window";

export default function Lesson() {
  return (
    <>
      <Lead>
        A sliding window is a contiguous range <code>a[l..r]</code> that you grow on the right and shrink on the left. Instead of
        recomputing every subarray or substring from scratch, you keep a running summary (a sum, a count map) and update it as the
        edges move. That turns many O(n^2) scans into a single O(n) pass.
      </Lead>

      <Section id="fixed" title="Fixed-size windows" eyebrow="Basics">
        <p>
          When the window length k is given, the window slides one step at a time: one element enters on the right, one leaves on
          the left. If the quantity you track is a sum, you do not re-add k numbers. You add the newcomer and subtract the leaver.
        </p>
        <FixedWindowFigure />
        <Callout kind="intuition" title="Pay once, then two operations per step">
          The first window costs O(k). Every slide after that costs O(1), so the whole pass is O(n) no matter how large k is.
          Brute force costs O(n * k).
        </Callout>
        <CodeBlock
          lang="python"
          title="Fixed window: maximum sum of k consecutive elements"
          code={`def max_window_sum(a, k):
    s = sum(a[:k])
    best = s
    for r in range(k, len(a)):
        s += a[r]          # element entering
        s -= a[r - k]      # element leaving
        best = max(best, s)
    return best`}
        />
        <QuickCheck
          question="With n = 1,000,000 and k = 500,000, roughly how many additions does the running-sum version do compared with recomputing each window?"
          options={["About the same", "About 1.5 million versus about 250 billion", "About 1 million versus 2 million", "It depends on the data values"]}
          answer={1}
          explanation="Sliding does k + 2(n - k) = 1.5 million operations. Recomputing does (n - k + 1) * k, about 2.5 * 10^11. The data values never matter for the count."
        />
      </Section>

      <Section id="variable" title="Variable windows: grow, then shrink" eyebrow="Core">
        <p>
          Often the window length is the answer. Now r always advances by one, and l advances only when the window becomes
          invalid. The recipe is: add the element at r, then while the window breaks the rule, move l. For &quot;longest substring with
          no repeated character&quot; we can even jump l straight past the previous copy using a last-seen map.
        </p>
        <LongestUniqueFigure />
        <Callout kind="pitfall" title="Stale map entries">
          The map is never cleaned when l moves. So an entry can point left of l. The check <code>last[ch] &gt;= l</code> is what
          ignores it. Try <code>abba</code>: on the final &apos;a&apos; the map still says 0, but l is already 2. Without the check, l would
          move backwards and give a wrong answer.
        </Callout>
        <CodeBlock
          lang="python"
          title="Longest substring without repeating characters"
          code={`def longest_unique(s):
    last = {}
    l = best = 0
    for r, ch in enumerate(s):
        if ch in last and last[ch] >= l:
            l = last[ch] + 1
        last[ch] = r
        best = max(best, r - l + 1)
    return best`}
        />
        <CompareTable
          caption="Two ways to shrink a window"
          head={["Style", "How l moves", "Use when"]}
          rows={[
            ["Jump", "l = last[ch] + 1 in one move", "You know exactly where validity returns (unique characters)"],
            ["While loop", "while invalid: remove s[l]; l += 1", "Validity depends on counts or sums (at most k distinct, min window, sum >= target)"],
          ]}
        />
      </Section>

      <Section id="counts" title="Windows with need and have counts" eyebrow="Advanced">
        <p>
          Minimum window substring asks for the shortest piece of s that contains every character of t, with multiplicity. Track{" "}
          <code>need</code> (from t) and <code>have</code> (in the window), plus a single integer <code>formed</code> that says how many distinct
          letters are fully satisfied. Checking validity is then O(1) instead of comparing two maps.
        </p>
        <MinWindowFigure />
        <StepsList
          items={[
            { title: "Expand", body: "Move r right, adding s[r] to have, until formed equals the number of distinct letters in t." },
            { title: "Record and shrink", body: "While the window is valid, record its length, remove s[l], and move l right." },
            { title: "Stop shrinking", body: "The moment removing s[l] makes a count drop below need, formed decreases and you go back to expanding." },
          ]}
        />
        <CodeBlock
          lang="python"
          title="Minimum window substring"
          code={`from collections import Counter

def min_window(s, t):
    need, have = Counter(t), Counter()
    formed, l = 0, 0
    best = (float("inf"), 0)
    for r, ch in enumerate(s):
        have[ch] += 1
        if ch in need and have[ch] == need[ch]:
            formed += 1
        while formed == len(need):
            if r - l + 1 < best[0]:
                best = (r - l + 1, l)
            have[s[l]] -= 1
            if s[l] in need and have[s[l]] < need[s[l]]:
                formed -= 1
            l += 1
    if best[0] == float("inf"):
        return ""
    return s[best[1]:best[1] + best[0]]`}
        />
      </Section>

      <Section id="complexity" title="Why it is O(n)" eyebrow="Analysis">
        <p>
          The inner <code>while</code> loop looks like it makes the algorithm O(n^2), but it does not. Both pointers only ever move
          right. r moves exactly n times, and l can never pass r, so l moves at most n times in total across the whole run. That is
          at most 2n pointer moves: this is an amortized argument, not a per-iteration one.
        </p>
        <PointerBudgetFigure />
        <Callout kind="note" title="Space">
          Fixed numeric windows use O(1) extra space. Character or count windows use O(min(n, alphabet size)) for the map; with
          lowercase letters that is effectively O(1).
        </Callout>
        <QuickCheck
          question="In min_window, the while loop is nested inside the for loop. What is the time complexity (n = len(s), m = len(t))?"
          options={["O(n * m)", "O(n^2)", "O(n + m)", "O(n log n)"]}
          answer={2}
          explanation="Building need costs O(m). The two pointers together move at most 2n steps, and each step is O(1) thanks to the formed counter. Total O(n + m)."
        />
      </Section>

      <Section id="recognize" title="Recognizing sliding-window problems" eyebrow="Pattern">
        <KeyIdeas
          items={[
            { title: "Contiguous only", body: "The answer is a subarray or substring. If elements can be skipped (subsequences), this is not the tool." },
            { title: "Optimize a length or a value", body: "Words like longest, shortest, maximum sum, at most k distinct, exactly k are strong hints." },
            { title: "Monotone validity", body: "Growing the window can only make a constraint more violated (or more satisfied), never flip back and forth. Non-negative numbers give this for sum targets." },
            { title: "Negative numbers break it", body: "For \"subarray sum equals k\" with negatives, shrinking does not reliably reduce the sum. Use prefix sums plus a hash map instead." },
            { title: "Window state is cheap to update", body: "A sum, a count, a distinct counter, or a deque for window max. If you can add and remove one element in O(1), you can slide." },
          ]}
        />
        <Callout kind="tip" title="Template">
          For r in range(n): add a[r] to the state. While the window is invalid: remove a[l] and l += 1. Then update the answer.
          For &quot;longest&quot; update after the shrink; for &quot;shortest&quot; update inside the while loop, while the window is still valid.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Fixed window", body: "Initialize with the first k, then add a[r] and subtract a[r - k]. O(n) time, O(1) space." },
            { title: "Variable window", body: "Expand r every step; move l only while the window is invalid. Both pointers are monotone." },
            { title: "Longest vs shortest", body: "Longest: update after shrinking. Shortest: update while valid, inside the shrink loop." },
            { title: "Last-seen map", body: "Use last[ch] >= l to ignore stale entries left of the window." },
            { title: "Need/have + formed", body: "A single counter makes validity O(1) for anagram, permutation and minimum-window problems." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Find the maximum sum of any k consecutive elements. What is the complexity?",
            a: "Compute the first window sum, then slide: add the incoming element, subtract the outgoing one, track the maximum. O(n) time, O(1) space, versus O(n * k) for recomputing.",
          },
          {
            level: "Easy",
            q: "Why is the sliding window O(n) even though there is a while loop inside the for loop?",
            a: "Amortization. r advances n times and l only moves right and never past r, so l moves at most n times overall. Total pointer moves are at most 2n, each O(1).",
          },
          {
            level: "Medium",
            q: "Longest substring without repeating characters: why compare last[ch] with l?",
            a: "The map keeps old entries even after l has moved past them. If last[ch] < l, that earlier copy is outside the window and is not a repeat. Without the check, l could move backwards and the window would include duplicates. Time O(n), space O(alphabet).",
          },
          {
            level: "Medium",
            q: "Longest substring with at most k distinct characters: outline the approach.",
            a: "Keep a count map of the window. Add s[r]. While the map has more than k keys, decrement s[l], delete it when its count hits zero, and l += 1. Update the best length after the shrink. O(n) time.",
          },
          {
            level: "Hard",
            q: "Why does sliding window fail for \"number of subarrays with sum equal to k\" when the array has negative numbers?",
            a: "With negatives, adding an element can lower the sum and removing one can raise it, so validity is not monotone and there is no rule for when to move l. Use prefix sums with a hash map of prefix counts: count of earlier prefixes equal to prefix - k. O(n) time, O(n) space.",
          },
          {
            level: "Hard",
            q: "Sliding window maximum: how do you get O(n) instead of O(n * k)?",
            a: "Keep a deque of indices whose values are in decreasing order. When a new element arrives, pop smaller values from the back, push the new index, and pop the front if it has left the window. The front is always the window maximum. Each index is pushed and popped at most once, so O(n).",
          },
        ]}
      />
    </>
  );
}
