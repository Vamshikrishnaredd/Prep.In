import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BinarySearchTrace, GuessingGame, RotatedSearch, SearchOnAnswer } from "./widgets/binary-search";

/** The 15 tickets three times: what is left (white), thrown away (grey) and the middle (indigo). */
function HalvingPicture() {
  const tickets = [3, 7, 12, 18, 21, 26, 30, 35, 41, 47, 52, 58, 63, 70, 88];
  // [label, first box still possible, last box still possible, middle box]
  const rows: [string, number, number, number][] = [
    ["Look 1: 35. We want 47: go right", 0, 14, 7],
    ["Look 2: 58. Too big: go left", 8, 14, 11],
    ["Look 3: 47. Found!", 8, 10, 9],
  ];
  return (
    <svg
      viewBox="0 0 260 132"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A row of 15 sorted numbers drawn three times. Each look at the middle greys out half of what was left, until 47 is found on the third look."
    >
      {rows.map(([label, from, to, mid], r) => (
        <g key={label}>
          <text x={3} y={12 + r * 44} fontSize={11} fill="#3f3f46">
            {label}
          </text>
          {tickets.map((v, k) => (
            <g key={v}>
              <rect
                x={3 + k * 17}
                y={17 + r * 44}
                width={16}
                height={20}
                rx={3}
                fill={k === mid ? "#4f46e5" : k >= from && k <= to ? "#ffffff" : "#d4d4d8"}
                stroke="#a1a1aa"
              />
              <text x={11 + k * 17} y={31 + r * 44} fontSize={10} textAnchor="middle" fill={k === mid ? "#ffffff" : "#27272a"}>
                {v}
              </text>
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          15 numbered tickets lie face down in a row. They are sorted from small to large. You want ticket 47. You could turn them over one by one from
          the left. Can you do much better?
        </p>
        <p>
          Yes. Turn over the middle one. It tells you which half can still hold 47. Throw the other half away and repeat. This is{" "}
          <strong>binary search</strong>.
        </p>
      </Lead>

      <BigIdea
        hook="Look in the middle, throw away the half that cannot hold your answer, and repeat."
        because="The row is sorted. So one middle number tells you something about every number on one side of it."
      >
        <HalvingPicture />
      </BigIdea>

      <Section id="by-hand" title="Find ticket 47 by hand" eyebrow="Start here">
        <p>Turned over, the tickets read like this. Places are counted from 1.</p>
        <CodeBlock lang="text" code={`3, 7, 12, 18, 21, 26, 30, 35, 41, 47, 52, 58, 63, 70, 88`} />
        <CompareTable
          head={["Look", "Place", "Number", "What we do"]}
          rows={[
            ["1", "8", "35", "go right"],
            ["2", "12", "58", "go left"],
            ["3", "10", "47", "found"],
          ]}
          caption="Left after look 1: places 9 to 15. After look 2: places 9 to 11."
        />
        <p>That is 3 looks. Going from left to right would have taken 10 looks.</p>
        <p>
          Now try ticket 50, which is not there. You look at places 8 (35), 12 (58), 10 (47) and 11 (52). That is 4 looks, and then nothing is left. So
          50 is not in the row. You also learned where it would go: between 47 and 52, at place 11.
        </p>
        <QuickCheck
          kind="predict"
          question="15 tickets never need more than 4 looks. Now you have 1,000,000 sorted tickets. How many looks can the unluckiest search need?"
          options={["About 500,000", "About 1,000", "20", "50,000"]}
          answer={2}
          explanation="Only 20, because every look throws away half. 1,000 tickets need at most 10 looks. Going left to right could need a million."
        />
        <p>This code prints every look, for 47 and then for 50.</p>
        <CodeBlock
          title="The tickets in Python"
          code={`def find_ticket(tickets, target):
    lo, hi = 0, len(tickets) - 1       # first and last box still possible
    looks = 0
    while lo <= hi:                    # repeat while a box is left
        mid = (lo + hi) // 2           # the middle box
        looks += 1
        print("look", looks, ": place", mid + 1, "holds", tickets[mid])
        if tickets[mid] == target:
            print("found", target, "in", looks, "looks")
            return
        if tickets[mid] < target:
            lo = mid + 1               # throw away the left part
        else:
            hi = mid - 1               # throw away the right part
    print(target, "is not there; it would go at place", lo + 1)

tickets = [3, 7, 12, 18, 21, 26, 30, 35, 41, 47, 52, 58, 63, 70, 88]
find_ticket(tickets, 47)
find_ticket(tickets, 50)`}
          output={`look 1 : place 8 holds 35
look 2 : place 12 holds 58
look 3 : place 10 holds 47
found 47 in 3 looks
look 1 : place 8 holds 35
look 2 : place 12 holds 58
look 3 : place 10 holds 47
look 4 : place 11 holds 52
50 is not there; it would go at place 11`}
        />
        <p>
          <strong>In words:</strong> Python counts boxes from 0, so place 10 is box 9. <code>len(tickets)</code> is how many there are, 15.{" "}
          <code>tickets[mid]</code> is the number in box <code>mid</code>. <code>{"//"}</code> divides and drops the fraction: the first middle is (0 + 14){" "}
          <code>{"//"}</code> 2 = 7, which is place 8.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The boxes that can still hold 47", "the range, from lo to hi"],
            ["The box you turn over", "mid (the middle)"],
            ["A box number, counted from 0", "index"],
            ["“If 47 is here, it is between lo and hi”", "the invariant: stays true at every step"],
            ["Where 50 would go", "insertion point"],
            ["One more look when the row doubles", "O(log n), where n is how many there are"],
          ]}
        />
      </Section>

      <Section id="halving" title="Why halving is so powerful" eyebrow="Basics">
        <p>
          Think of a guessing game. I pick a number from 1 to N and only say “higher” or “lower”. If you guess the middle, one answer removes half of
          what is possible. After k answers, at most <Tex>{String.raw`N / 2^k`}</Tex> numbers remain. You stop when only one is possible.
        </p>
        <Formula
          tex={String.raw`\text{guesses} \le \lceil \log_2 (N+1) \rceil`}
          label="Most guesses needed for N sorted choices"
          where={[
            [String.raw`N`, "how many choices there are"],
            [String.raw`\log_2`, "how many times you can halve a number"],
            [String.raw`\lceil\ \rceil`, "round up to a whole number"],
          ]}
        >
          <strong>In words:</strong> for our 15 tickets, 15 + 1 = 16. You can halve 16 four times (8, 4, 2, 1), so 4 looks. N = 100 needs 7, N = 1,000
          needs 10 and N = 1,000,000 needs 20. Looking one by one could need a million.
        </Formula>
        <p>Play it below. Type a guess or click the bar, then let binary search play the same number.</p>
        <GuessingGame />
        <Callout kind="note" title="Going deeper: why nothing does better">
          A yes or no answer is one <strong>bit</strong>. Picking one of N choices needs about log₂ N bits. So no method that only compares does better
          in the unluckiest case. You only need one comparison to rule out half. Sorted order gives that. So does any <strong>monotone</strong>{" "}
          property: it changes from no to yes only once.
        </Callout>
        <Trap
          title="“binary search works on any list”"
          wrong="The list is [41, 7, 88, 3, 47]. The middle is 88, more than 47, so look only on the left."
          right="The list is not sorted, so 88 tells you nothing about the other boxes. 47 is on the right. Sort first, or check every box."
          why="Throwing a half away is safe only when the order proves that the answer cannot be in it."
        />
      </Section>

      <Section id="template" title="The loop, and the promise that keeps it right" eyebrow="Core">
        <p>
          Before you write the loop, decide what stays true. For an exact search in a sorted list: <em>if the target is there, it is in boxes lo to
          hi</em>, both ends counted. The <strong>target</strong> is the value you want. This promise is the <strong>invariant</strong>.
        </p>
        <p>
          So loop while a box is left (<code>lo &lt;= hi</code>). Return the middle, or move an end <em>past</em> it, because it has been checked.
        </p>
        <p>This function returns the index of the target, or −1 if it is missing.</p>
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
    return -1

tickets = [3, 7, 12, 18, 21, 26, 30, 35, 41, 47, 52, 58, 63, 70, 88]
print(binary_search(tickets, 47), binary_search(tickets, 50))`}
          output={`9 -1`}
        />
        <p>
          <strong>In words:</strong> 47 sits at index 9, which is place 10. 50 is missing, so the answer is −1. <code>a[lo..hi]</code> means boxes lo to hi. <strong>O(1) space</strong> means the same small extra memory for any list.
        </p>
        <Callout kind="note" title="Going deeper: (lo + hi) // 2 in other languages">
          Python whole numbers never overflow (grow too big to store). In C++ or Java, <code>lo + hi</code> can overflow a 32-bit
          number. So interviewers like <code>lo + (hi - lo) // 2</code>. This famous bug sat in Java&apos;s own binary search for years.
        </Callout>
        <QuickCheck
          question="In the exact-match loop, why do we set lo = mid + 1 and not lo = mid?"
          options={[
            "mid + 1 is faster to compute",
            "a[mid] is known to be too small, so leaving it out makes sure the range gets smaller",
            "Otherwise the list would be changed",
            "It does not matter; both are correct",
          ]}
          answer={1}
          explanation="mid is already ruled out. If you keep it (lo = mid), the range can stay the same when lo and mid are equal. Then the loop never ends."
        />
      </Section>

      <Section id="boundaries" title="Finding the first yes: lower_bound and upper_bound" eyebrow="Core">
        <p>
          Often you do not want one exact value. You want an edge. Where is the first number that is 50 or more? How many numbers are below x? Where
          would x go? Where do equal values start and end?
        </p>
        <p>
          All of these are one idea. Ask each box the same yes or no question, such as “are you 50 or more?”. In a sorted list the answers read F F … F
          T T … T. F is False, T is True. You want the first T. Such a question is called a <strong>predicate</strong>.
        </p>
        <p>
          Here the range is written <code>[lo, hi)</code>: lo counts, hi does not. This is called <strong>half-open</strong>. It starts with{" "}
          <code>hi = len(a)</code>, so “no box says yes” is a possible answer.
        </p>
        <p>
          The invariant: everything left of lo is False, and everything from hi on is True. If mid says False, move lo past it. If mid says True, it
          might be the answer, so keep it with <code>hi = mid</code>.
        </p>
        <p>The figure has its own list of 12 numbers. Step through it, then choose “Plant a bug”.</p>
        <BinarySearchTrace />
        <p>This code finds where x starts and ends.</p>
        <CodeBlock
          title="One template for most edge problems"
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
    return right - left, (left, right - 1) if right > left else None

tickets = [3, 7, 12, 18, 21, 26, 30, 35, 41, 47, 52, 58, 63, 70, 88]
print(lower_bound(tickets, 50))
print(count_and_range([1, 4, 4, 9], 4))
print(count_and_range(tickets, 50))`}
          output={`10
(2, (1, 2))
(0, None)`}
        />
        <p>
          <strong>In words:</strong> for 50 the first yes is index 10, place 11, as we found by hand. In [1, 4, 4, 9] there are two 4s, at indexes 1 to
          2. <code>lambda i: a[i] &gt;= x</code> is a tiny unnamed function. Python&apos;s
          built-in <code>bisect</code> module does these searches.
        </p>
        <Trap
          title="“lo = mid is the same as lo = mid + 1”"
          wrong="lo = 0, hi = 1 and box 0 says False. mid = 0, so lo = mid leaves lo at 0. The loop runs forever."
          right="lo = mid + 1 gives lo = 1. Now lo equals hi, the loop ends and the answer is 1."
          why="// rounds down, so with two boxes left, mid equals lo. An update must always move an end."
        />
        <Callout kind="pitfall" title="The other two classic off-by-one bugs">
          An off-by-one bug is a mistake of one box. Match the loop test to the range: both ends counted goes with <code>lo &lt;= hi</code>, half-open
          goes with <code>lo &lt; hi</code>. With the wrong test, the last box is never checked. And in a first-yes search,{" "}
          <code>hi = mid - 1</code> throws away a possible answer. The figure has a target that triggers each bug.
        </Callout>
        <QuickCheck
          question="For a = [2, 3, 5, 5, 5, 8] and x = 5, what do lower_bound and upper_bound return?"
          options={["2 and 3", "2 and 5", "4 and 5", "2 and 4"]}
          answer={1}
          explanation="lower_bound is the first index with a[i] >= 5, which is 2. upper_bound is the first index with a[i] > 5, which is 5 (the value 8). The difference, 3, is the number of 5s."
        />
      </Section>

      <Section id="answer" title="Binary search on the answer" eyebrow="Advanced">
        <p>
          You do not even need a list. You only need a yes or no question that flips once. Koko the gorilla has piles of bananas and h hours. Each hour
          Koko picks one pile and eats up to k bananas from it. What is the smallest speed k that finishes in time?
        </p>
        <p>
          A faster speed never needs more hours. So the answers read no, no, …, yes, yes. That is monotone, so you can search for the first yes. A ship
          works the same way: what is the smallest capacity that moves all packages, in order, within D days?
        </p>
        <p>Move the explore slider to test speeds, then step the search.</p>
        <SearchOnAnswer />
        <p>The recipe has three steps. It also solves “split array”, “magnetic force” and “aggressive cows”.</p>
        <ol className="ml-5 list-decimal space-y-1.5">
          <li>Set the range: from the smallest possible answer to the largest.</li>
          <li>
            Write <code>feasible(x)</code>: “does x work?”. It is often one greedy pass (take what fits, in order), which is O(n): work grows with the
            number of items.
          </li>
          <li>Check that it is monotone. Then find the first yes. For the last yes, find the first no and subtract one.</li>
        </ol>
        <p>This code solves both, with the figure&apos;s piles and packages.</p>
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
    return lo

print(min_eating_speed([30, 11, 23, 4, 20], 6))
print(ship_within_days([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))`}
          output={`23
15`}
        />
        <p>
          <strong>In words:</strong> at speed 23 the piles take 2 + 1 + 1 + 1 + 1 = 6 hours. At 22 they take 7, so 23 is the smallest. A pile takes{" "}
          <code>ceil(p / k)</code> hours, which means divide and round up. The ship needs capacity 15 to finish in 5 days.
        </p>
        <Callout kind="tip" title="Say the cost aloud">
          Cost = one check × the number of halvings. Koko: O(n · log max(piles)). Ship: O(n · log(sum(weights))).
        </Callout>
        <Callout kind="note" title="Going deeper: answers with decimals">
          The same idea works on real numbers. Use <code>mid = (lo + hi) / 2</code>, with <code>lo = mid</code> and <code>hi = mid</code>. Loop a fixed
          50 to 100 times, or until hi − lo is tiny.
        </Callout>
      </Section>

      <Section id="rotated" title="When the list is not fully sorted" eyebrow="Advanced">
        <p>
          Take a sorted list, cut it, and swap the two pieces: <code>[19, 23, 27, 31, 36, 3, 5, 8, 12, 15]</code>. This is a{" "}
          <strong>rotated</strong> sorted list. Full order is not required. Around any middle, one half is still sorted.
        </p>
        <p>
          If <code>a[lo] &lt;= a[mid]</code>, the left half is the sorted one. Otherwise the right half is. Check whether the target lies between the
          sorted half&apos;s ends. If yes, keep that half. If no, keep the other.
        </p>
        <p>
          The same habit finds a peak (compare <code>a[mid]</code> with <code>a[mid+1]</code>). It also finds the
          smallest value of a rotated list.
        </p>
        <p>Change the rotation and the target, then watch the sorted half.</p>
        <RotatedSearch />
        <Callout kind="pitfall" title="Repeated values break the promise">
          If <code>a[lo] == a[mid] == a[hi]</code>, you cannot tell which half is sorted. The usual fix is to move both ends in by one. Then the
          unluckiest case is O(n). O(log n) is promised only when all values differ.
        </Callout>
        <p>This code searches the rotated list above for 8.</p>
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
    return -1

print(search_rotated([19, 23, 27, 31, 36, 3, 5, 8, 12, 15], 8))`}
          output={`7`}
        />
        <p>
          <strong>In words:</strong> the first middle is 36. The left half, 19 to 36, is sorted and 8 is not in it, so go right. The next middle is 8,
          at index 7.
        </p>
      </Section>

      <Section id="data-science" title="Where you will actually use it" eyebrow="Practice">
        <p>
          In data work you rarely write the loop. You call <code>bisect</code> or <code>np.searchsorted</code> (NumPy, many values at once).
        </p>
        <CompareTable
          head={["Your task", "What to use", "Cost"]}
          rows={[
            ["Find a value in a sorted list", "bisect_left, then check a[i] == x", "O(log n)"],
            ["Add to a list and keep it sorted", "bisect.insort (finding is O(log n), shifting is O(n))", "O(n)"],
            ["Share of sorted values below v (percentile)", "bisect_left(sorted_x, v) / n", "O(log n) per question"],
            ["Put numbers into groups (bins)", "bisect on the bin edges, as np.searchsorted does", "O(log b) per value, b = bins"],
            ["Smallest cut-off that meets a goal", "binary search on the answer; the goal check must be monotone", "one check × log(range)"],
          ]}
        />
        <p className="mt-3">
          <code>pd.merge_asof</code> matches each row to the nearest earlier time in another table. It needs sorted times, so it avoids comparing every
          pair. Sorting once costs O(n log n). It usually pays off once you ask more than about log n questions.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Most looks to search n sorted items?", back: "⌈log₂(n + 1)⌉: 4 for 15, 10 for 1,000, 20 for 1,000,000." },
            { front: "Exact match: loop test and the two updates?", back: "while lo <= hi\nToo small: lo = mid + 1\nToo big: hi = mid − 1" },
            { front: "First-yes search: range, loop test and updates?", back: "[lo, hi) with hi = len(a), while lo < hi\nYes: hi = mid\nNo: lo = mid + 1" },
            { front: "Why must the list be sorted?", back: "Only the order lets one look rule out a whole half. In an unsorted list a look tells you nothing about the other boxes." },
            { front: "Why can you binary search Koko's speed with no sorted list?", back: "A faster speed never needs more hours. The answers go no … no, yes … yes, so you find the first yes." },
            { front: "Is lo = mid a safe update when mid rounds down?", back: "No. With hi = lo + 1, mid equals lo, so nothing moves and the loop can run forever." },
            { front: "Does a rotated list with repeats still give O(log n)?", back: "Not always. If a[lo] == a[mid] == a[hi] you shrink both ends by one, so the worst case is O(n)." },
            { front: "Tickets 3 … 88 (15 of them). Search for 50: what happens?", back: "Looks at 35, 58, 47, 52. Not found. It would go between 47 and 52: place 11, index 10." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/big-o", title: "Big-O", why: "Why O(log n) barely grows while the data grows a lot." },
            { href: "/dsa/trees-bst", title: "Trees and BSTs", why: "A balanced search tree makes the same halving choice at every card." },
            { href: "/dsa/sorting", title: "Sorting", why: "The order that binary search needs has to come from somewhere." },
            { href: "/sql/indexes-query-plans", title: "SQL indexes", why: "A database keeps sorted keys so it can skip most rows." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "What you need", body: "A yes or no question that flips only once (sorted order is the usual way). Each look drops half: O(log n) time, O(1) space with a loop." },
            { title: "Pick one style", body: "Exact match: [lo, hi], while lo <= hi, hi = mid - 1. First yes: [lo, hi), while lo < hi, hi = mid." },
            { title: "Say the invariant", body: "What is true left of lo and from hi on? Every update must keep it true and make the range smaller." },
            { title: "Edges, not matches", body: "bisect_left is the first >= x. bisect_right is the first > x. Their difference counts x. Last yes = first no − 1." },
            { title: "Search the answer", body: "Write a monotone feasible(x), set the range of answers, find the first yes. Cost = one check × log(range)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the time complexity of binary search, and what must hold for it to work?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it takes O(log n) looks, and the data must let one look rule out half.
                </p>
                <p>
                  Extra space is O(1) with a loop, and O(log n) if it calls itself (recursion). You need to jump to any index at once, and a monotone
                  predicate over the indexes, usually a sorted array. In a linked list (items chained one to the next) you cannot jump to the middle, so
                  the gain is lost.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why can an implementation loop forever, and how do you prevent it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> an update leaves lo and hi unchanged, so make every update move.
                </p>
                <p>
                  Example: <code>lo = mid</code> when mid equals lo, which happens when hi − lo = 1 and mid rounds down. Move past an index you have
                  ruled out (mid + 1 or mid − 1). For first-yes searches, pair <code>hi = mid</code> with <code>lo = mid + 1</code> and{" "}
                  <code>lo &lt; hi</code>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Return the first and last position of a target in a sorted array with duplicates, in O(log n).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> run two edge searches, one for each end.
                </p>
                <p>
                  left = lower_bound(a, x) and right = upper_bound(a, x) − 1. If left == len(a) or a[left] != x, the target is missing, so return [−1,
                  −1]. Do not find one match and walk outward: with many repeats that is O(n).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Koko has piles and h hours. How do you find the minimum eating speed, and what is the complexity?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> binary search the speed, not a list.
                </p>
                <p>
                  Search k from 1 to max(piles). feasible(k) means sum(ceil(p / k)) &lt;= h. It is monotone, because a faster speed never needs more
                  hours. Take the first feasible k. Each check is O(n) and there are O(log max(piles)) checks, so O(n log max(piles)).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Search a rotated sorted array of distinct values in O(log n). What changes if there are duplicates?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> one half is always sorted, so test whether the target is in it.
                </p>
                <p>
                  At each mid, <code>a[lo] &lt;= a[mid]</code> tells you the left half is sorted. If the target is in the sorted half&apos;s range, go
                  there; otherwise go to the other half. With duplicates, a[lo] == a[mid] == a[hi] hides which half is sorted. Then shrink one step on
                  each side, and the worst case becomes O(n).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Find the median of two sorted arrays of sizes m and n in O(log(min(m, n))).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> binary search where to cut the shorter array.
                </p>
                <p>
                  The median is the middle value of all numbers together. Take i items from A, the shorter array, and j = (m + n + 1) // 2 − i from B,
                  so the left parts hold half. The cut is right when A[i−1] &lt;= B[j] and B[j−1] &lt;= A[i]. A missing neighbour at an end counts as
                  −∞ or +∞.
                </p>
                <p>
                  If A[i−1] &gt; B[j], move i left; otherwise move it right. The median is the largest of the left parts. For an even total, average it
                  with the smallest of the right parts. Searching the shorter array keeps j in range and gives the log(min) bound.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
