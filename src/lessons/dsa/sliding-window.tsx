import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { FixedWindowFigure, LongestUniqueFigure, MinWindowFigure, PointerBudgetFigure } from "./widgets/sliding-window";

/** Seven days of sales. The frame has slid to days 4 to 6: day 3 (10) went out, day 6 (30) came in. */
function SlidingFramePicture() {
  const sales = [20, 50, 10, 40, 60, 30, 10];
  return (
    <svg
      viewBox="0 0 260 100"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Seven boxes of daily sales with a frame around days four to six. Day three, 10, has gone out and day six, 30, has come in. The frame total is 130."
    >
      {sales.map((v, i) => (
        <g key={i}>
          <rect x={9 + i * 35} y={40} width={32} height={30} rx={4} fill={i >= 3 && i <= 5 ? "#e0e7ff" : "#f4f4f5"} stroke="#a1a1aa" />
          <text x={25 + i * 35} y={60} fontSize={12} textAnchor="middle" fill="#18181b">
            {v}
          </text>
        </g>
      ))}
      <rect x={112} y={36} width={106} height={38} rx={6} fill="none" stroke="#4f46e5" strokeWidth={2.5} />
      <text x={95} y={13} fontSize={11} textAnchor="middle" fill="#b91c1c">
        out −10
      </text>
      <path d="M95 36 L95 20 M90 26 L95 19 L100 26" fill="none" stroke="#dc2626" strokeWidth={2} />
      <text x={200} y={13} fontSize={11} textAnchor="middle" fill="#15803d">
        in +30
      </text>
      <path d="M200 17 L200 33 M195 27 L200 34 L205 27" fill="none" stroke="#16a34a" strokeWidth={2} />
      <text x={165} y={91} fontSize={11} textAnchor="middle" fill="#4338ca">
        total 130
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A tea stall writes down its sales every day. The owner asks: which 3 days in a row sold the most? You could add up every group of 3
          days from the start. With a year of sales, that repeats a lot of adding.
        </p>
        <p>
          There is a shortcut. Put a frame over 3 days and slide it one day at a time. You only take away the day that leaves and add the day
          that enters. This is called a <strong>sliding window</strong>.
        </p>
      </Lead>

      <BigIdea
        hook="Keep a frame over neighbouring items. When it moves, update the total for what came in and what went out."
        because="Two frames next to each other share almost all their items. The shared part is already added, so you do not add it again."
        mnemonic="One in, check the rule, old ones out."
      >
        <SlidingFramePicture />
      </BigIdea>

      <Section id="by-hand" title="Seven days at a tea stall" eyebrow="Start here">
        <p>Here are the sales for 7 days, in rupees:</p>
        <CompareTable head={["Day", "1", "2", "3", "4", "5", "6", "7"]} rows={[["Sales", "20", "50", "10", "40", "60", "30", "10"]]} />

        <p>
          <strong>Part 1: the best 3 days in a row.</strong> Add the first three: 20 + 50 + 10 = 80. Then slide by one day each time.
        </p>
        <CompareTable
          head={["Days", "Sum", "Best"]}
          rows={[
            ["1–3", "80", "80"],
            ["2–4", "80−20+40=100", "100"],
            ["3–5", "100−50+60=110", "110"],
            ["4–6", "110−10+30=130", "130"],
            ["5–7", "130−40+10=100", "130"],
          ]}
        />
        <p>The best is ₹130, from days 4 to 6 (40, 60, 30).</p>
        <p>
          With 7 days this saves very little. Now picture 365 days, and the best 30 days in a row. Adding every stretch from the start takes
          9,744 additions.
        </p>
        <QuickCheck
          kind="predict"
          question="Same year of sales, 30 days in a row. About how many additions and subtractions does sliding need?"
          options={["About 9,000", "About 5,000", "699", "30"]}
          answer={2}
          explanation="The first 30 days take 29 additions. There are 335 slides after that, with one subtraction and one addition each. 29 + 670 = 699, against 9,744."
        />

        <p>
          <strong>Part 2: a frame that stretches and shrinks.</strong> Now ask: what is the longest run of days with a total of at most ₹100?
          Let one more day in. While the total is over 100, let the oldest day out.
        </p>
        <CompareTable
          head={["In", "Out", "Frame", "Total"]}
          rows={[
            ["20", "none", "20", "20"],
            ["50", "none", "20 50", "70"],
            ["10", "none", "20 50 10", "80"],
            ["40", "20", "50 10 40", "100"],
            ["60", "50, 10", "40 60", "100"],
            ["30", "40", "60 30", "90"],
            ["10", "none", "60 30 10", "100"],
          ]}
          caption="“Total” is after the old days have left."
        />
        <p>
          The longest run is <strong>3 days</strong>. This works because sales are never negative. Letting a day in can only raise the total (or
          keep it the same). Letting a day out can only lower it (or keep it).
        </p>

        <p>Here is part 1 as code. It adds the first k days, then slides.</p>
        <CodeBlock
          lang="python"
          title="Fixed window: maximum sum of k consecutive elements"
          code={`def max_window_sum(a, k):
    s = sum(a[:k])         # a[:k] means the first k items
    best = s
    for r in range(k, len(a)):   # r = k, k+1, ... to the end
        s += a[r]          # element entering
        s -= a[r - k]      # element leaving
        best = max(best, s)
    return best

sales = [20, 50, 10, 40, 60, 30, 10]
print(max_window_sum(sales, 3))`}
          output={`130`}
        />
        <p>
          <strong>In words:</strong> <code>a[r]</code> is the item in box number <code>r</code>, counting from 0. <code>s</code> starts at 80. The
          first slide adds 40 and takes away 20, giving 100. The largest <code>s</code> ever seen is 130.
        </p>

        <p>Here is part 2 as code. It lets a day in, then drops old days while the total is too big.</p>
        <CodeBlock
          lang="python"
          title="Variable window: longest run with total at most 100"
          code={`def longest_run(a, limit):
    total = l = best = 0
    for r in range(len(a)):
        total += a[r]              # let day r in
        while total > limit:
            total -= a[l]          # let the oldest day out
            l += 1
        best = max(best, r - l + 1)    # days in the frame
    return best

sales = [20, 50, 10, 40, 60, 30, 10]
print(longest_run(sales, 100))`}
          output={`3`}
        />
        <p>
          <strong>In words:</strong> when 60 enters, the total is 160. Dropping 50 gives 110, and dropping 10 gives 100. The frame is now 40,
          60, so it holds 2 days. The best stays 3.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "In code"]}
          rows={[
            ["The frame over days in a row", "window", "a[l..r]"],
            ["First day in the frame", "left pointer", "l"],
            ["Last day in the frame", "right pointer", "r"],
            ["The total you keep updating", "running summary", "s, total"],
            ["“At most 100”", "the condition (a window that obeys it is valid)", "total <= limit"],
            ["Each day enters once, leaves at most once", "O(n): twice the days, at most twice the work", "n = len(a)"],
          ]}
        />
        <p>
          A <strong>pointer</strong> here is a box number, like a finger on one box. <code>a[l..r]</code> means the items from box{" "}
          <code>l</code> to box <code>r</code>, both included.
        </p>
      </Section>

      <Section id="fixed" title="Fixed-size windows" eyebrow="Basics">
        <p>
          Part 1 was a <strong>fixed window</strong>: the size <code>k</code> is given. One item enters on the right and one leaves on the left.
          For a sum, you never re-add <code>k</code> numbers.
        </p>
        <p>The figure uses its own numbers, not the tea stall. Step through and watch one box enter and one box leave.</p>
        <FixedWindowFigure />
        <Callout kind="intuition" title="Pay once, then two operations per step">
          <p>
            The first window costs about <code>k</code> steps. Every slide after that costs 2, however big <code>k</code> is. So the whole pass
            is <strong>O(n)</strong>. <strong>Brute force</strong> (re-adding every window) is <strong>O(n × k)</strong>: about <code>k</code>{" "}
            steps for each of about <code>n</code> windows, when <code>k</code> is much smaller than <code>n</code>.
          </p>
        </Callout>
        <QuickCheck
          question="With n = 1,000,000 and k = 500,000, roughly how many additions does the running-sum version do compared with recomputing each window?"
          options={["About the same", "About 1.5 million versus about 250 billion", "About 1 million versus 2 million", "It depends on the data values"]}
          answer={1}
          explanation="Sliding does k + 2(n − k) = 1.5 million operations (subtractions counted too). Recomputing does (n − k + 1) × k, about 250 billion. The data values do not change the count."
        />
      </Section>

      <Section id="variable" title="Variable windows: grow, then shrink" eyebrow="Core">
        <p>
          Part 2 was a <strong>variable window</strong>: often the length is the answer. <code>r</code> moves one step each time.{" "}
          <code>l</code> moves only when the window breaks the rule.
        </p>
        <p>
          Now switch from sales to letters. A <strong>substring</strong> is a run of letters side by side. Which is the longest substring with
          no repeated letter?
        </p>
        <p>
          When a letter repeats, you can jump <code>l</code> past its earlier copy. For that, keep a <strong>map</strong>: a notebook that gives,
          for each letter, the last box where you saw it. In Python it is a <code>dict</code>.
        </p>
        <p>Step through the figure. Watch for the red box, then watch l jump.</p>
        <LongestUniqueFigure />

        <Trap
          title="“if the letter is in the map, it is a repeat”"
          wrong={'In "abba", the last a is in the map at box 0. So move l to box 1. The window "bba" has two b\'s.'}
          right="l is already at box 2, so box 0 is outside the window. Keep l where it is. The window is “ba”, length 2."
          why="The map is never cleaned when l moves. An old entry can point left of l (a “stale” entry). The check last[ch] >= l ignores it, so l never moves backwards."
        />
        <p>This code finds that longest length, using the jump.</p>
        <CodeBlock
          lang="python"
          title="Longest substring without repeating characters"
          code={`def longest_unique(s):
    last = {}                # letter -> last box seen
    l = best = 0
    for r, ch in enumerate(s):   # box number and letter
        if ch in last and last[ch] >= l:
            l = last[ch] + 1     # jump past the old copy
        last[ch] = r
        best = max(best, r - l + 1)
    return best

print(longest_unique("abcabcbb"))
print(longest_unique("abba"))`}
          output={`3
2`}
        />
        <p>
          <strong>In words:</strong> in <code>&quot;abcabcbb&quot;</code>, the second <code>a</code> (box 3) moves <code>l</code> to box 1. The
          window never grows past 3 letters. For <code>&quot;abba&quot;</code> the answer is 2.
        </p>
        <CompareTable
          caption="Two ways to shrink a window"
          head={["Style", "How l moves", "Use when"]}
          rows={[
            ["Jump", "l = last[ch] + 1 in one move", "You know exactly where the window is fine again (no repeated letters)"],
            [
              "While loop",
              "while the rule is broken: remove s[l]; l += 1",
              "The rule depends on counts or sums (at most k different letters, smallest window with everything, sum >= target)",
            ],
          ]}
        />
      </Section>

      <Section id="counts" title="Windows with need and have counts" eyebrow="Advanced">
        <p>
          New question: what is the shortest substring of <code>s</code> that holds every letter of <code>t</code>? If <code>t</code> has two
          B&apos;s, the window needs two B&apos;s too. This is called <strong>minimum window substring</strong>.
        </p>
        <p>
          Keep two tallies. <code>need</code> counts the letters of <code>t</code>. <code>have</code> counts the letters in the window. One number,{" "}
          <code>formed</code>, says how many different letters have enough copies. Then one comparison tells you if the window is good. You do
          not compare the two tallies each time.
        </p>
        <p>In the figure, step through. See the window grow until it is good, then shrink.</p>
        <MinWindowFigure />
        <StepsList
          items={[
            { title: "Expand", body: "Move r right and count s[r] in have, until formed equals the number of different letters in t." },
            { title: "Record and shrink", body: "While the window is valid, note its length, remove s[l], and move l right." },
            { title: "Stop shrinking", body: "When removing s[l] drops a count below need, formed goes down. Go back to expanding." },
          ]}
        />
        <p>
          The code does these three steps. A <code>Counter</code> is a dict that counts things, and <code>float(&quot;inf&quot;)</code> means
          “bigger than any number”. It expects <code>t</code> to be non-empty.
        </p>
        <CodeBlock
          lang="python"
          title="Minimum window substring"
          code={`from collections import Counter

def min_window(s, t):
    need, have = Counter(t), Counter()
    formed, l = 0, 0
    best = (float("inf"), 0)         # (length, start)
    for r, ch in enumerate(s):
        have[ch] += 1
        if ch in need and have[ch] == need[ch]:
            formed += 1
        while formed == len(need):   # window has everything
            if r - l + 1 < best[0]:
                best = (r - l + 1, l)
            have[s[l]] -= 1
            if s[l] in need and have[s[l]] < need[s[l]]:
                formed -= 1
            l += 1
    if best[0] == float("inf"):
        return ""
    return s[best[1]:best[1] + best[0]]  # cut out that piece

print(min_window("ADOBECODEBANC", "ABC"))`}
          output={`BANC`}
        />
        <p>
          <strong>In words:</strong> the first good window is <code>ADOBEC</code>, 6 letters. Later windows are compared with it. The shortest
          one is <code>BANC</code>, 4 letters.
        </p>
      </Section>

      <Section id="complexity" title="Why it is O(n)" eyebrow="Analysis">
        <p>
          A <code>while</code> loop sits inside a <code>for</code> loop. That looks like <strong>O(n²)</strong> (twice the items, four times the
          work). It is not, because <code>l</code> and <code>r</code> only move right.
        </p>
        <p>
          <code>r</code> moves exactly <code>n</code> times. <code>l</code> can never pass <code>r + 1</code>, so it moves at most <code>n</code>{" "}
          times in the whole run. That is at most <code>2n</code> pointer moves. At the tea stall, <code>r</code> took 7 steps and <code>l</code>{" "}
          took 4.
        </p>
        <p>
          One round of the loop may drop two days, and another none. You count the total, not one round. This is called an{" "}
          <strong>amortized</strong> argument.
        </p>
        <p>The figure counts this work. Move the sliders and check that the l line only goes right and up.</p>
        <PointerBudgetFigure />
        <Callout kind="note" title="Space">
          <p>
            <strong>Space</strong> means extra memory. A window of numbers needs only a few variables: <strong>O(1)</strong>, the same however many
            items. A letter map holds at most one entry per different letter. With only lowercase letters that is at most 26, so it is
            effectively O(1). In general it is O(min(n, alphabet size)).
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: the slice a[:k]">
          <p>
            In Python, <code>a[:k]</code> makes a copy of <code>k</code> items. So <code>sum(a[:k])</code> briefly uses O(k) memory. Add the first{" "}
            <code>k</code> items with a loop if you need strict O(1).
          </p>
        </Callout>
        <QuickCheck
          question="In min_window, the while loop is nested inside the for loop. What is the time complexity (n = len(s), m = len(t))?"
          options={["O(n * m)", "O(n^2)", "O(n + m)", "O(n log n)"]}
          answer={2}
          explanation="Counting the letters of t costs O(m). The two pointers together move at most 2n steps, and each step is O(1) thanks to formed. Total O(n + m)."
        />
      </Section>

      <Section id="recognize" title="Recognizing sliding-window problems" eyebrow="Pattern">
        <p>Check these five signs before you use a window.</p>
        <KeyIdeas
          items={[
            {
              title: "Contiguous only",
              body: "The answer is a run of neighbours: a subarray (of a list) or substring (of text). If you may skip items (a subsequence), this is not the tool.",
            },
            {
              title: "A length or a value to optimise",
              body: "Strong hints: longest, shortest, maximum sum, at most k different, exactly k. (“Exactly k” often means: at most k minus at most k − 1.)",
            },
            {
              title: "The rule flips only one way",
              body: "Growing the window can only push it towards breaking the rule (or towards meeting it), never back and forth. This is called monotone. Sums of numbers that are never negative behave like this.",
            },
            {
              title: "Negative numbers break it",
              body: "To find a subarray with sum k when some numbers are negative, shrinking may not lower the sum. Use running totals plus a map instead (see the last-but-one interview question).",
            },
            {
              title: "Cheap updates",
              body: "A sum, a tally, a count of different letters, or a deque (a line open at both ends) for the window maximum. If adding and removing one item is cheap, you can slide.",
            },
          ]}
        />
        <Callout kind="tip" title="Template">
          <p>
            For each <code>r</code>: add <code>a[r]</code>. While the window breaks the rule: remove <code>a[l]</code> and do <code>l += 1</code>.
            Then update the answer. That order suits “longest”. For “shortest”, update inside the while loop, while the window is still valid.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Fixed window: how do you get the next sum?", back: "New sum = old sum − the item that leaves + the item that enters.\ns += a[r] − a[r − k]" },
            { front: "How many items are in the window a[l..r]?", back: "r − l + 1. Both ends are included." },
            { front: "Longest vs shortest: when do you update the answer?", back: "Longest: after shrinking, when the window is valid.\nShortest: inside the shrink loop, while it is still valid." },
            { front: "Why is it O(n) with a while loop inside a for loop?", back: "l and r only move right. Each moves at most n times in total, so at most 2n moves." },
            { front: "Why does “total at most 100” work on the tea stall's sales?", back: "Sales are never negative. Adding a day cannot lower the total, and dropping one cannot raise it. So you know when to move l." },
            { front: "Can you always slide a window to find sum = k?", back: "No. With negative numbers the sum can go either way. Use running totals (prefix sums) with a hash map." },
            { front: "A letter is in the last-seen map. Is it a repeat?", back: "Only if last[ch] >= l. A smaller box is outside the window: a stale entry." },
            { front: "Sales 20, 50, 10, 40, 60, 30, 10. Best 3 days in a row?", back: "80, 100, 110, 130, 100. The best is ₹130: days 4 to 6 (40, 60, 30)." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/arrays-two-pointers", title: "Arrays and two pointers", why: "A window is two pointers that move the same way." },
            { href: "/dsa/hash-maps", title: "Hash maps", why: "The last-seen map and the letter tallies live there." },
            { href: "/dsa/stacks-queues", title: "Stacks and queues", why: "The deque that finds the maximum of each window." },
            { href: "/dsa/big-o", title: "Big-O", why: "The amortized counting behind “at most 2n moves”." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Fixed window", body: "Add the first k. Then add a[r] and subtract a[r − k]. O(n) time, O(1) space (without the slice copy)." },
            { title: "Variable window", body: "Move r every step. Move l only while the window breaks the rule. Neither goes back." },
            { title: "Longest vs shortest", body: "Longest: update after shrinking. Shortest: update inside the shrink loop, while valid." },
            { title: "Last-seen map", body: "Check last[ch] >= l to ignore old entries left of the window." },
            { title: "need, have and formed", body: "One counter tells you in one step if the window is good. Use it for anagram, permutation and minimum-window problems." },
          ]}
        />
        <p className="mt-3">
          An anagram or permutation is the same letters in another order. For more on two moving fingers, see{" "}
          <Link href="/dsa/arrays-two-pointers" className="text-indigo-700 underline">
            arrays and two pointers
          </Link>
          .
        </p>
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Find the maximum sum of any k consecutive elements. What is the complexity?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> slide a window of size k and update the sum instead of re-adding it.
                </p>
                <p>
                  Add up the first window. Then add the item coming in, subtract the item going out, and keep the maximum. It takes O(n) time and
                  O(1) space. Re-adding each window takes O(n × k).
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why is the sliding window O(n) even though there is a while loop inside the for loop?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the inner loop can run only n times in total, not n times per round.
                </p>
                <p>
                  <code>r</code> moves n times. <code>l</code> only moves right and never goes past <code>r + 1</code>, so it moves at most n times
                  overall. That is at most 2n moves, each O(1) with a cheap update. This is an amortized argument.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Longest substring without repeating characters: why compare last[ch] with l?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a copy left of l is no longer in the window.
                </p>
                <p>
                  The map keeps old entries after <code>l</code> has passed them. If <code>last[ch] &lt; l</code>, it is not a repeat. Without the
                  check, <code>l</code> could move backwards and let duplicates into the window. Time O(n). Space O(min(n, alphabet size)).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Longest substring with at most k distinct characters: outline the approach.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> count the letters in the window and shrink while there are more than k kinds.
                </p>
                <p>
                  Add <code>s[r]</code> to a count map. While the map has more than k keys, lower the count of <code>s[l]</code>, delete it when it
                  reaches zero, and do <code>l += 1</code>. Update the best length after shrinking. O(n) time.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why does sliding window fail for \"number of subarrays with sum equal to k\" when the array has negative numbers?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> with negatives, you cannot tell which way the sum will move, so you do not know when to move l.
                </p>
                <p>
                  Adding an item can lower the sum, and removing one can raise it. Use <strong>prefix sums</strong> (the running total from the
                  start) with a hash map that counts earlier totals. At each step, add how many earlier totals equal <code>total - k</code>. Start
                  the map with the total 0 seen once. O(n) time on average, O(n) space.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Sliding window maximum: how do you get O(n) instead of O(n * k)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> keep only the items that can still become the maximum.
                </p>
                <p>
                  Keep a <code>deque</code> of box numbers whose values go down from front to back. When a new item arrives, remove smaller values
                  from the back and add the new box number. Remove the front if it has left the window. Once the window is full, the front is its
                  maximum. Each box number goes in and out at most once, so it is O(n).
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
