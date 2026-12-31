import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ContainerWater, DutchFlag, PalindromeCheck, TwoSumSorted } from "./widgets/arrays-two-pointers";

/** Seven price tags, cheapest first, with one finger at each end. */
function TwoFingersPicture() {
  const prices = [10, 25, 30, 45, 60, 75, 80];
  return (
    <svg
      viewBox="0 0 260 112"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Seven price tags in order, one finger on the cheapest and one on the dearest, both moving inwards"
    >
      {prices.map((p, k) => (
        <g key={p}>
          <rect x={11 + k * 34} y={36} width={32} height={28} rx={5} fill={k === 0 ? "#dbeafe" : k === 6 ? "#ffedd5" : "#f4f4f5"} stroke="#a1a1aa" />
          <text x={27 + k * 34} y={55} fontSize={12} textAnchor="middle" fill="#18181b">
            {p}
          </text>
        </g>
      ))}
      <text x={11} y={14} fontSize={10} fill="#1d4ed8">
        too small?
      </text>
      <path d="M14 25 H70 M63 20 L70 25 L63 30" fill="none" stroke="#2563eb" strokeWidth={2} />
      <text x={249} y={14} fontSize={10} textAnchor="end" fill="#c2410c">
        too big?
      </text>
      <path d="M246 25 H190 M197 20 L190 25 L197 30" fill="none" stroke="#ea580c" strokeWidth={2} />
      <text x={27} y={79} fontSize={11} textAnchor="middle" fill="#1d4ed8">
        ▲ L
      </text>
      <text x={231} y={79} fontSize={11} textAnchor="middle" fill="#c2410c">
        ▲ R
      </text>
      <text x={130} y={102} fontSize={11} textAnchor="middle" fill="#3f3f46">
        10 + 80 = 90, want 100
      </text>
    </svg>
  );
}

export default function ArraysTwoPointers() {
  return (
    <>
      <Lead>
        <p>
          You have a ₹100 voucher. You want two things that cost exactly ₹100 together. The price tags lie in a row, cheapest first. Do you have to try
          every pair?
        </p>
        <p>
          No. Put one finger on the cheapest tag and one on the dearest. Each sum tells you which finger to move. This lesson shows why you never skip
          the answer, and uses the same idea on words, water and colours.
        </p>
      </Lead>

      <BigIdea
        hook="Use two fingers on one row. Each move must throw away choices that cannot be the answer."
        because="In a sorted row, one sum tells you about many pairs at once. If even the dearest partner is not enough, that cheap tag is finished."
        mnemonic="Too small? Move the left finger. Too big? Move the right one."
      >
        <TwoFingersPicture />
      </BigIdea>

      <Section id="by-hand" title="Seven price tags, two fingers" eyebrow="Start here">
        <p>Here are the tags. The second row numbers the places, starting from 0.</p>
        <CompareTable head={["Price", "10", "25", "30", "45", "60", "75", "80"]} rows={[["Place", "0", "1", "2", "3", "4", "5", "6"]]} />
        <p>Start with one finger on 10 and one on 80. If the sum is too small, move the left finger right. If it is too big, move the right finger left.</p>
        <QuickCheck
          kind="predict"
          question="There are 21 different pairs. How many sums will the two fingers need to find 100?"
          options={["3", "10", "About half of 21", "All 21"]}
          answer={0}
          explanation="Only 3. Each sum rules out one whole tag, with all its pairs. Follow the three rows below."
        />
        <CompareTable
          head={["Sum", "Result", "Move"]}
          rows={[
            ["10 + 80 = 90", "too small", "left finger"],
            ["25 + 80 = 105", "too big", "right finger"],
            ["25 + 75 = 100", "found", "stop"],
          ]}
        />
        <p>
          Why is it safe to drop the 10? Even the dearest tag, 80, was not enough for it. So no other tag can be. Why drop the 80? Even the cheapest tag
          left, 25, was too much for it. Both reasons need the row to be in order.
        </p>
        <p>This code does the same walk and prints each sum.</p>
        <CodeBlock
          title="Two fingers on a sorted list"
          code={`prices = [10, 25, 30, 45, 60, 75, 80]

def find_pair(a, target):
    l, r = 0, len(a) - 1          # places of the two fingers
    while l < r:
        s = a[l] + a[r]
        print(a[l], "+", a[r], "=", s)
        if s == target:
            return l, r
        if s < target:
            l += 1                # too small: drop the left value
        else:
            r -= 1                # too big: drop the right value
    return None                   # no pair exists

print(find_pair(prices, 100))`}
          output={`10 + 80 = 90
25 + 80 = 105
25 + 75 = 100
(1, 5)`}
        />
        <p>
          <strong>In words:</strong> <code>a[l]</code> means “the value at place <code>l</code>”. The fingers start at places 0 and 6. They end at
          places 1 and 5, which hold 25 and 75. <code>len(a)</code> is the number of values, and <code>l += 1</code> adds one to <code>l</code>.
        </p>
        <p>Now try the slow way: every pair, one by one. This code counts the sums.</p>
        <CodeBlock
          title="Try every pair"
          code={`prices = [10, 25, 30, 45, 60, 75, 80]

def try_all(a, target):
    sums = 0
    for i in range(len(a)):
        for j in range(i + 1, len(a)):   # only places after i
            sums += 1
            if a[i] + a[j] == target:
                return a[i], a[j], sums

print(try_all(prices, 100))`}
          output="(25, 75, 10)"
        />
        <p>
          <strong>In words:</strong> it adds 10 to all six other tags and fails. Then it starts on 25. The pair 25 and 75 turns up at sum number 10.
          Two fingers needed 3.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The row of price tags", "array (a Python list)", "a"],
            ["A place number, from 0", "index", "i, l, r"],
            ["A finger on one place", "pointer", "l, r"],
            ["The number of tags, here 7", "length of the array", "n"],
            ["At most one walk along the row", "linear time: twice the tags, twice the work", "O(n)"],
            ["Trying all the pairs", "brute force; twice the tags, about four times the work", "O(n²)"],
            ["No second copy of the row, only two fingers", "in place, constant extra space", "O(1)"],
          ]}
        />
        <p>
          The method is called <strong>two pointers</strong>. The <strong>O( )</strong> signs say how work or memory grows as n grows. The{" "}
          <Link href="/dsa/big-o" className="text-indigo-700 underline">
            Big-O lesson
          </Link>{" "}
          explains them.
        </p>
      </Section>

      <Section id="arrays" title="Arrays and strings in one minute" eyebrow="Basics">
        <p>
          Picture numbered lockers standing side by side. To open locker 500 you walk straight to it. To squeeze a new locker into the middle, you must
          shift all the later ones.
        </p>
        <p>
          An <strong>array</strong> is one unbroken block of memory like that. Item i sits at <code>start + i × size</code>, where <code>size</code> is
          the room one item takes. So reading or writing any index is O(1): the same small work for any length.
        </p>
        <p>Many coding questions give you an array or a string. Here is what each action on a Python list costs.</p>
        <CompareTable
          head={["Operation", "Python list", "Why"]}
          rows={[
            ["Read / write a[i]", "O(1)", "The place is worked out by a sum"],
            ["Append / pop at the end", "O(1) amortized", "Spare room is kept ready"],
            ["Insert / delete at index i", "O(n − i)", "Everything after i shifts by one"],
            ["Search an unsorted array", "O(n)", "You may look at every item"],
            ["Search a sorted array", "O(log n)", "Binary search: halve the range each time"],
            ["Slice a[i:j]", "O(j − i)", "Copies items i up to j − 1"],
          ]}
        />
        <p>
          <strong>Amortized</strong> means averaged over many operations. Now and then the list must move to a bigger block, which is slow. This happens
          rarely, so the average stays O(1). <strong>O(log n)</strong> means that doubling n adds only about one more step.
        </p>
        <p>
          A Python string is a row of characters that cannot be changed. Reading <code>s[i]</code> is O(1), but every “change” builds a new string. To
          edit one, turn it into a list of characters, edit, and glue it back with <code>&apos;&apos;.join()</code>.
        </p>
        <Callout kind="intuition">
          <p>
            Two-pointer methods move two places along one array. Each move throws some choices away for good. Each pointer moves at most n times, so the
            walk is O(n). There are three kinds:
          </p>
          <ul>
            <li>
              <strong>Converging</strong>: start at both ends and walk towards the middle.
            </li>
            <li>
              <strong>Same direction</strong>: a fast one reads, a slow one writes.
            </li>
            <li>
              <strong>Partitioning</strong> (splitting into groups): several markers hold the group borders.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section id="two-sum-sorted" title="Converging pointers: two-sum on a sorted array" eyebrow="Core">
        <p>
          The voucher puzzle has an interview name: <strong>two-sum</strong> on a sorted array. The wanted total, such as 100, is the{" "}
          <strong>target</strong>. First, how many pairs could there be?
        </p>
        <Formula
          label="Number of different pairs"
          tex={String.raw`\binom{n}{2} = n(n-1)/2`}
          where={[
            [String.raw`n`, "how many items"],
            [String.raw`\binom{n}{2}`, "read “n choose 2”: the number of pairs"],
          ]}
        >
          <strong>In words:</strong> 7 tags, each with 6 partners, is 42. Every pair got counted twice, so halve it: 21. Two fingers drop one tag per
          miss, so they need at most 6 sums.
        </Formula>
        <p>The two rules, with a[L] for the left value and a[R] for the right one:</p>
        <ul>
          <li>
            <strong>Too small?</strong> a[R] is the largest value still in play. So a[L] cannot reach the target with anything. Move L right.
          </li>
          <li>
            <strong>Too big?</strong> a[L] is the smallest value still in play. So a[R] is too big with everything. Move R left.
          </li>
        </ul>
        <p>
          The figure uses new numbers: ten values and target 25. Press play. Watch each sum grey out a full row or column of pairs, and compare the two
          counters.
        </p>
        <TwoSumSorted />
        <p>
          In the grid, sums grow to the right and downwards. Stand in the top-right corner. One sum tells you that a whole row is too small, or a whole
          column is too big.
        </p>
        <Callout kind="note" title="Going deeper: a related problem">
          <p>The same staircase walk searches a table whose rows and columns are both sorted.</p>
        </Callout>
        <QuickCheck
          question="Why doesn't the two-pointer two-sum work on an unsorted array?"
          options={[
            "It does work; it just takes O(n log n)",
            "When the sum is too small, a[R] may not be the largest value left, so dropping a[L] might drop the answer",
            "Pointers can only move on sorted memory",
            "It works but may return the pair in the wrong order",
          ]}
          answer={1}
          explanation={
            <>
              Every move rests on “a[R] is the biggest partner left” or “a[L] is the smallest partner left”. Without order, neither is true. You can sort
              first: that costs O(n log n) and loses the old positions unless you store them. Or use a hash map, a lookup table like a Python dict, for
              O(n) on average.
            </>
          }
        />
        <Trap
          title="“two pointers finds the pair in any list”"
          wrong="List [60, 10, 40, 30, 90], target 100. 60 + 90 is too big, so 90 is dropped. The walk ends with no pair."
          right="10 + 90 = 100 was there. Sort first to get [10, 30, 40, 60, 90]. Then the first sum, 10 + 90, finds it."
          why="In a mixed-up list, the left value is not the smallest one left. So “too big” proves nothing about the right value."
        />
      </Section>

      <Section id="palindromes" title="Symmetric pointers: valid palindrome" eyebrow="Core">
        <p>
          A <strong>palindrome</strong> reads the same forwards and backwards, like “level”. So compare the first letter with the last, then the second
          with the second-last, and go on inwards.
        </p>
        <p>
          The interview version ignores capitals, and anything that is not a letter or digit. The easy way builds a cleaned copy and compares it with its
          reverse. That is O(n) time and O(n) extra memory. Pointers can skip the unwanted characters where they are, using only O(1) extra memory.
        </p>
        <p>Pick a sentence in the figure and watch l and r skip spaces and commas.</p>
        <PalindromeCheck />
        <Trap
          title="“only letters count, so digits can be skipped”"
          wrong="“0P”: skip the 0 as junk. Only P is left, so answer True."
          right="“0P”: 0 counts, and 0 is not P, so answer False. A character that counts is called alphanumeric: a letter or a digit."
          why="Python's isalnum() is True for digits as well as letters."
        />
        <Callout kind="pitfall">
          <p>
            Keep the check <code>l &lt; r</code> inside the loops that skip. Without it, a string made only of punctuation pushes a pointer off the end.
          </p>
        </Callout>
        <SubHeading>Follow-up: allowed to delete one character</SubHeading>
        <p>
          At the first pair that differs, you have two choices: drop the left one or drop the right one. Test both remaining stretches with the same
          walk. The total is still O(n). This code does that; it compares every character as it is.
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
    return True

print(valid_palindrome("abca"))
print(valid_palindrome("abc"))`}
          output={`True
False`}
          highlightLines={[12]}
        />
        <p>
          <strong>In words:</strong> in “abca” the two a&apos;s match. Then b and c differ. Dropping b leaves “c”, which is a palindrome, so the answer
          is True. In “abc”, a and c differ at once. Neither “bc” nor “ab” works. <code>l, r = l + 1, r - 1</code> moves both pointers in one line.
        </p>
      </Section>

      <Section id="container" title="Container with most water: a greedy you can prove" eyebrow="Core">
        <p>
          Picture upright walls on a line. Pick two; water fills the space between them, up to the top of the shorter one. Walls in between do not block
          it. You want the pair that holds the most.
        </p>
        <p>
          A <strong>greedy</strong> method takes the choice that looks best now and never goes back. Here: start with the two end walls, then keep
          replacing the shorter one.
        </p>
        <Formula
          label="Area between walls l and r"
          tex={String.raw`\text{area}(l, r) = \min(h_l, h_r)\cdot (r - l)`}
          where={[
            [String.raw`h_l, h_r`, "heights of the left and right wall"],
            [String.raw`\min`, "the smaller of the two"],
            [String.raw`r - l`, "width between them"],
          ]}
        >
          <strong>In words:</strong> shorter height × width. Walls of height 8 and 7 that are 7 places apart hold 7 × 7 = 49.
        </Formula>
        <p>
          Start with the widest pair. From here the width can only shrink, so you need a taller limit. The limit is the shorter wall. Moving the taller
          wall keeps the same limit or a lower one, with less width. It can never help.
        </p>
        <p>In the figure, step through the moves. Then switch to the wrong rule and look for the red outlines.</p>
        <ContainerWater />
        <p>
          The proof: say <Tex>{String.raw`h_l \le h_r`}</Tex>. Take any wall k between them. The pair <Tex>{String.raw`(l, k)`}</Tex> is at most{" "}
          <Tex>{String.raw`h_l`}</Tex> tall and narrower than <Tex>{String.raw`r - l`}</Tex>. So it holds less than the pair you measured, or nothing.
          Throwing away wall l loses nothing. One wall goes per step, so n walls need n − 1 steps.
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
          explanation="The claim is only about partners that l still has. Walls to the right of r were settled by earlier moves. Walls between l and r give less than the 30 measured now."
        />
      </Section>

      <Section id="same-direction" title="Same-direction pointers: read and write" eyebrow="Core">
        <p>
          Picture copying a list onto its own top lines, leaving out repeats. One finger reads every line. A second finger marks where the next kept
          item goes.
        </p>
        <p>
          That is a fast <strong>read</strong> pointer and a slow <strong>write</strong> pointer. They change the array in place. One thing stays true at
          every step: <code>a[:w]</code>, the first w items, is the answer so far. Such a promise is called an <strong>invariant</strong>. Note that the
          slice <code>a[:w]</code> copies those items when you write it.
        </p>
        <p>This code removes repeats from a sorted list.</p>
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
          <strong>In words:</strong> the first 1 is kept. The second 1 equals the last kept value, so it is skipped. Then 2, 3 and 4 are each written at
          place w. Four unique values remain at the front; the rest of the list is leftovers.
        </p>
        <p>
          The same shape solves “move zeroes to the end”, “remove element” and “compress string”. The fast and slow idea returns in{" "}
          <Link href="/dsa/linked-lists" className="text-indigo-700 underline">
            linked lists
          </Link>
          , to detect a loop.
        </p>
      </Section>

      <Section id="dutch-flag" title="Partitioning: the Dutch national flag" eyebrow="Advanced">
        <p>
          You have a row of red, white and blue balls, written as 0, 1 and 2. Sort them in one walk, using only swaps. A swap trades the places of two
          items.
        </p>
        <p>
          Counting each colour and then rewriting takes two walks. The method of Dijkstra, a computer scientist, takes one. It uses three pointers,
          called <code>low</code>, <code>mid</code> and <code>high</code>. They keep four zones: 0s, 1s, not yet looked at, and 2s. This takes O(1)
          extra memory.
        </p>
        <p>Step through the figure. Watch the unknown zone, between mid and high, shrink by one each step.</p>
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
          explanation="Everything up to high was unknown, so the value that arrives could be 0, 1 or 2. In contrast, a value arriving from low is a 1 already seen (or it is mid itself, when low = mid). So mid does move on in the 0 case."
        />
        <Callout kind="tip" title="Going deeper: the same split inside quicksort">
          <p>
            Quicksort picks one value, the <strong>pivot</strong>, and splits the rest around it. A three-way split (&lt; pivot, = pivot, &gt; pivot)
            is this same method. It keeps quicksort fast when many values are equal. Mention it if the interviewer asks about repeated values.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How many different pairs do n items make?", back: "n(n − 1) ÷ 2. For 7 price tags that is 21." },
            { front: "Area between two walls?", back: "Smaller height × distance between them: min(h[l], h[r]) × (r − l)." },
            { front: "Read/write pointers: what stays true about a[:w]?", back: "It holds the answer so far: the items kept, in order." },
            { front: "Why can you drop the left value when the sum is too small?", back: "In a sorted row, it already has the largest partner left. Every other partner gives a smaller sum." },
            { front: "Why move the shorter wall, not the taller?", back: "Any nearer pair that keeps the shorter wall is narrower and no taller than it, so it cannot win." },
            { front: "Does sorted two-sum work on an unsorted list?", back: "Not reliably. It can throw away the right pair. Sort first, or use a hash map." },
            { front: "Is “0P” a palindrome if only letters and digits count?", back: "No. The digit 0 counts, and 0 is not P." },
            { front: "Tags 10, 25, 30, 45, 60, 75, 80. Target 100. The sums tried?", back: "90 (move left), 105 (move right), 100 (found). That is 3 sums." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/big-o", title: "Big-O", why: "What O(n) and O(n²) mean, and how to count steps." },
            { href: "/dsa/sliding-window", title: "Sliding window", why: "Two pointers moving the same way, with a stretch of the array between them." },
            { href: "/dsa/hash-maps", title: "Hash maps", why: "Two-sum on an unsorted list, by remembering what you have seen." },
            { href: "/dsa/linked-lists", title: "Linked lists", why: "A fast and a slow pointer find a loop." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Converging pointers", body: "Sorted input and a pair to find: start at both ends. Each miss drops a value that cannot be in any answer. O(n)." },
            { title: "Say why you drop it", body: "Too small: the left value fails even with the largest partner. Too big: the right value fails even with the smallest." },
            { title: "Container proof", body: "Move the shorter wall. Every skipped pair is narrower and no taller than the one measured before the move." },
            { title: "Read/write pointers", body: "Fast r reads everything, slow w marks the kept part a[:w]. Filters in place in O(n) time, O(1) space." },
            { title: "Three-way split", body: "low, mid, high keep [0s | 1s | unknown | 2s]. Don't advance mid after a swap with high." },
            { title: "Costs", body: "These walks are usually O(n) time and O(1) extra space, not counting an output list. Sorting first adds O(n log n)." },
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
                  <strong>In short:</strong> yes, one walk from both ends does it.
                </p>
                <p>
                  The largest square comes from one of the two ends (the most negative or the most positive value). Compare the ends, write the bigger
                  square at the back of the output, and move that pointer inward. O(n) time. <code>abs(x)</code> is x without its minus sign.
                </p>
                <CodeBlock
                  code={`def sorted_squares(a):
    out = [0] * len(a)
    l, r = 0, len(a) - 1
    for k in range(len(a) - 1, -1, -1):   # fill from the back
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
                <p>
                  <strong>In short:</strong> pull each non-zero forward to the next free place.
                </p>
                <p>
                  Use read and write pointers. Swapping each non-zero into the write place leaves the zeroes behind. O(n) time, O(1) space. Copying
                  forward and then filling the tail with zeroes also works.
                </p>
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
                  <strong>In short:</strong> sort, fix one number, and use two pointers for the other two.
                </p>
                <p>
                  For each fixed number at i, run the converging walk on the part after it. Skip repeated values, so no triplet appears twice. O(n²)
                  time; brute force is O(n³). Extra space is O(1), not counting what sorting uses and the output.
                </p>
                <CodeBlock
                  code={`def three_sum(nums):
    nums.sort()
    res = []
    for i in range(len(nums) - 2):
        if nums[i] > 0:
            break                          # smallest value positive: done
        if i > 0 and nums[i] == nums[i - 1]:
            continue                       # skip a repeated fixed number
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
                    l += 1                 # skip repeated second values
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
                  <strong>In short:</strong> fill a from the back, largest value first.
                </p>
                <p>
                  The largest remaining value goes into the last free slot. This never overwrites a value of a that you have not read, so no extra array
                  is needed. O(m + n) time, O(1) space. Stop when b is used up: the rest of a is already in place.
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
              <>
                <p>
                  <strong>In short:</strong> the shorter wall can never do better than it just did.
                </p>
                <p>
                  Take walls l &lt; r with h[l] ≤ h[r]. Any pair (l, k) with l &lt; k &lt; r is narrower than r − l. Its height min(h[l], h[k]) is at
                  most h[l]. So it cannot beat the current area, and l can be dropped. That is n − 1 steps: O(n) time and O(1) space, against O(n²) for
                  all pairs.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Trapping rain water: how much water do the bars hold, in O(n) time and O(1) space?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> walk in from both ends, and always settle the side with the lower bar.
                </p>
                <p>
                  Water above bar i is min(tallest up to i from the left, tallest up to i from the right) − h[i]. You need not store those two lists.
                  Keep one running tallest per side. If h[l] &lt; h[r], the right side has a wall at least as tall as left_max, so left_max decides the
                  water at l. Otherwise do the same on the right.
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
              <>
                <p>
                  <strong>In short:</strong> keep four zones, and shrink the unknown one by one item each step.
                </p>
                <p>
                  The invariants: a[:low] is all 0s, a[low:mid] all 1s, a[mid:high+1] unknown, and a[high+1:] all 2s. Each step moves mid forward or
                  high back. So there are exactly n steps and at most n swaps. O(n) time, O(1) space. The same split gives quicksort&apos;s three-way
                  partition, which saves it from slowing down when many values are equal.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
