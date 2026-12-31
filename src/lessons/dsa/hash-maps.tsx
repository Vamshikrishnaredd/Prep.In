import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AnagramCounter, CollisionLab, DedupeRace, GroupAnagrams, TwoSumHash } from "./widgets/hash-maps";

/** The tag 25 asks for 75 and goes straight to notebook page 5. */
function NotebookPicture() {
  return (
    <svg
      viewBox="0 0 240 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A price tag 25 asks: is 75 here? An arrow goes straight to page 5 of a notebook, which holds 45 and 75. Page 0 holds 80, 30 and 10."
    >
      <rect x={8} y={50} width={60} height={40} rx={8} fill="#fef3c7" stroke="#d97706" strokeWidth={2} />
      <text x={38} y={76} fontSize={18} textAnchor="middle" fill="#18181b">
        25
      </text>
      <text x={38} y={108} fontSize={11} textAnchor="middle" fill="#18181b">
        is 75 here?
      </text>
      <rect x={130} y={8} width={102} height={136} rx={8} fill="#ffffff" stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={181} y={23} fontSize={10} textAnchor="middle" fill="#52525b">
        notebook
      </text>
      <text x={140} y={45} fontSize={10} fill="#52525b">
        page 0
      </text>
      <text x={140} y={61} fontSize={12} fill="#18181b">
        80, 30, 10
      </text>
      <rect x={135} y={76} width={92} height={42} rx={6} fill="#e0e7ff" stroke="#4f46e5" strokeWidth={2} />
      <text x={140} y={92} fontSize={10} fill="#3730a3">
        page 5
      </text>
      <text x={140} y={110} fontSize={13} fill="#18181b">
        45, 75
      </text>
      <text x={140} y={136} fontSize={10} fill="#52525b">
        other pages
      </text>
      <line x1={72} y1={74} x2={126} y2={95} stroke="#4f46e5" strokeWidth={2.5} />
      <path d="M133 98 L121 98 L126 88 Z" fill="#4f46e5" />
    </svg>
  );
}

export default function HashMaps() {
  return (
    <>
      <Lead>
        <p>
          You have a ₹100 voucher. You must buy two things that cost exactly ₹100 together. The price tags come out of a basket one by one, in no
          order. How do you spot the pair without comparing every tag with every other tag?
        </p>
        <p>
          Keep a notebook of the prices you have seen. Arrange it so that the price itself tells you which page to open. This page shows that idea,
          what it is good for, and when it gets slow.
        </p>
      </Lead>

      <BigIdea
        hook="Write down what you have seen, in a notebook where the item itself tells you the page."
        because="You open one page and skip all the others. Each question stays quick as long as the pages stay short."
        mnemonic="The item picks the page."
      >
        <NotebookPicture />
      </BigIdea>

      <Section id="by-hand" title="Two prices that make ₹100" eyebrow="Start here">
        <p>The tags come out in this order: 45, 80, 30, 75, 10, 25, 60.</p>
        <p>
          One way is to try pairs one by one. Add 45 to each of the other six tags, then 80 to each later tag, and so on. You reach 75 + 25 = 100 at
          your 17th sum.
        </p>
        <p>
          The other way is the notebook. For each new tag, work out the missing part: 100 minus the price. Ask one question: is that part already in
          the notebook? If not, write the new price down.
        </p>
        <QuickCheck
          kind="predict"
          question="With the notebook, at which tag do you find the pair?"
          options={["At the 2nd tag", "At the 6th tag", "At the 7th, the last one", "At the 17th step, the same as before"]}
          answer={1}
          explanation="At the 6th tag, 25. It needs 75, and 75 is already written. You asked one question per tag, so six questions in all. The table shows each one."
        />
        <CompareTable
          head={["Tag", "Needs", "Written?", "Then"]}
          rows={[
            ["45", "55", "no", "write 45"],
            ["80", "20", "no", "write 80"],
            ["30", "70", "no", "write 30"],
            ["75", "25", "no", "write 75"],
            ["10", "90", "no", "write 10"],
            ["25", "75", "yes!", "pair found"],
          ]}
        />
        <p>
          This code does the same. <code>{"{}"}</code> is an empty notebook, and <code>enumerate</code> hands out each price with its box number,
          counted from 0.
        </p>
        <CodeBlock
          title="The notebook way"
          code={`prices = [45, 80, 30, 75, 10, 25, 60]
voucher = 100
seen = {}                           # price -> box number
for i, price in enumerate(prices):
    need = voucher - price
    if need in seen:
        print("pair:", need, "+", price, "boxes", seen[need], "and", i)
        break                       # stop the loop
    print(price, "needs", need, "- not seen")
    seen[price] = i                 # write it down`}
          output={`45 needs 55 - not seen
80 needs 20 - not seen
30 needs 70 - not seen
75 needs 25 - not seen
10 needs 90 - not seen
pair: 75 + 25 boxes 3 and 5`}
        />
        <p>
          <strong>In words:</strong> five tags find nothing and get written down. Then 25 needs 75, which sits in box 3. The tag 25 is in box 5.
        </p>

        <SubHeading>Why is looking in the notebook quick?</SubHeading>
        <p>
          You do not read it from page 1. You work out the page from the number itself. Take 10 pages, numbered 0 to 9, and use the last digit. So 45
          goes to page 5 and 80 goes to page 0.
        </p>
        <CompareTable
          head={["Page", "Prices on it"]}
          rows={[
            ["0", "80, 30, 10"],
            ["5", "45, 75"],
            ["other 8", "empty"],
          ]}
          caption="The notebook just before the tag 25 arrives."
        />
        <p>
          When 25 asks for 75, you open page 5 only. You check two prices, 45 and 75. In code, <code>price % 10</code> is the remainder after dividing
          by 10, which is the last digit.
        </p>
        <CodeBlock
          title="Ten pages, chosen by the last digit"
          code={`pages = [[] for _ in range(10)]     # ten empty lists
for price in [45, 80, 30, 75, 10]:
    pages[price % 10].append(price)  # add to its page
print("page 0:", pages[0])
print("page 5:", pages[5])
print(75 in pages[75 % 10])          # look on one page only`}
          output={`page 0: [80, 30, 10]
page 5: [45, 75]
True`}
        />
        <p>
          <strong>In words:</strong> <code>pages[5]</code> means list number 5. To find 75, the last line opens list 5 and never touches the other
          nine.
        </p>
        <p>
          Be honest about two things. First, you bought speed with memory: the notebook takes paper. Second, this last-digit rule is weak here,
          because shop prices often end in 0 or 5. Python has its own, cleverer way to choose the page.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Notebook of price → box number", "hash map (in Python, a dict)"],
            ["Notebook that only says seen or not", "set"],
            ["The rule that picks the page", "hash function"],
            ["One page", "bucket"],
            ["Two prices on the same page", "collision"],
            ["100 minus the price", "complement"],
            ["One quick question, however many prices", "O(1) on average"],
            ["Paper that grows with the number of prices", "O(n) extra space"],
          ]}
        />
        <p>
          <strong>n</strong> is how many items there are. <strong>O(1)</strong> means about the same work however many there are.{" "}
          <strong>O(n)</strong> means twice as many items, twice as much. <strong>O(n²)</strong>, the pair-by-pair way, means twice as many items,
          about four times the work.
        </p>
      </Section>

      <Section id="two-sum" title="Trade memory for speed: two-sum" eyebrow="Basics">
        <p>
          The voucher puzzle is famous under the name <strong>two-sum</strong>. You get a row of numbers, in no order, and a target. Find the two box
          numbers whose values add up to the target.
        </p>
        <p>
          <strong>Brute force</strong> means trying every pair. The hash map way walks the row once. For each value x it asks whether{" "}
          <code>target − x</code> has already appeared. Interviewers often ask, “Can you do better than O(n²)?” This trade is very often the answer.
        </p>
        <p>
          With sorted prices, two fingers, one at each end, need no notebook: see{" "}
          <Link href="/dsa/arrays-two-pointers" className="text-indigo-700 underline">
            arrays and two pointers
          </Link>
          .
        </p>
        <p>The figure has its own numbers, with target 13. Press play, and watch the table grow until one value finds its partner.</p>
        <TwoSumHash />
        <QuickCheck
          question={
            <>
              nums = [3, 5], target = 6. What goes wrong if the loop stores <code>seen[x] = i</code> <em>before</em> checking for the complement?
            </>
          }
          options={["Nothing; the order doesn't matter", "It returns (0, 0): the 3 pairs with itself", "It raises KeyError", "It returns (0, 1)"]}
          answer={1}
          explanation={
            <>
              The 3 is written first. Then you ask for 6 − 3 = 3 and find box 0, which is the same box. So you get (0, 0): one item used twice. If you
              ask before you write, the partner always comes from an earlier box. A real pair like [3, 3] still works. The first 3 is written before
              the second one asks.
            </>
          }
        />
      </Section>

      <Section id="counting" title="Counting and grouping" eyebrow="Core">
        <p>
          Think of tally marks: each letter gets a line, and you add a stroke every time you meet it. The second big use of a hash map is this: store a{" "}
          <strong>count</strong> or a list for each item.
        </p>
        <p>
          One walk through the data then answers many questions. Are two words <strong>anagrams</strong> (the same letters, mixed up)? Which letter
          appears only once? Which items appear most often? Does one item fill more than half the row?
        </p>
        <p>Below, type two words. Look for a letter whose two bars differ.</p>
        <AnagramCounter />
        <p>
          <strong>Grouping</strong> is counting with lists in place of numbers. You need a label that is the same exactly for items that belong
          together. It is called a <strong>canonical key</strong>. For anagrams, “eat” and “tea” both get the label “aet”.
        </p>
        <p>Press play below, and watch each word drop into the group that has its label.</p>
        <GroupAnagrams />
        <p>
          This code uses two ready-made notebooks from Python. <code>Counter</code> counts items for you. <code>defaultdict(list)</code> starts an
          empty list for any new key.
        </p>
        <CodeBlock
          title="The Python toolbox: Counter and defaultdict"
          code={`from collections import Counter, defaultdict

def is_anagram(s, t):
    return Counter(s) == Counter(t)          # same letter counts?

def group_anagrams(words):
    groups = defaultdict(list)               # new key -> empty list
    for w in words:
        key = [0] * 26                       # one count per letter a-z
        for ch in w:
            key[ord(ch) - ord('a')] += 1     # ord: letter -> number
        groups[tuple(key)].append(w)         # a list cannot be a key
    return list(groups.values())

print(is_anagram("listen", "silent"))
print(group_anagrams(["eat", "tea", "tan"]))
counts = Counter("mississippi")
print(counts.most_common(2))                 # the two biggest counts
print(counts["z"])                           # a missing key counts as 0`}
          highlightLines={[12]}
          output={`True
[['eat', 'tea'], ['tan']]
[('i', 4), ('s', 4)]
0`}
        />
        <p>
          <strong>In words:</strong> “eat” and “tea” have the same 26 counts, so they share one list. “tan” gets its own. In “mississippi”, i and s
          appear 4 times each. <code>tuple(key)</code> makes a locked copy of the list. Comparing two words takes O(n) time and O(k) space, where k is the number
          of different letters.
        </p>
        <Trap
          title="“anything can be a key”"
          wrong={<>Use the list of 26 counts as the key. Python stops with <code>TypeError: unhashable type: &apos;list&apos;</code>.</>}
          right={<>Turn it into a tuple first: <code>groups[tuple(key)]</code>. Numbers, strings, tuples of these and frozensets (locked sets) work as keys.</>}
          why={
            <>
              A key must be <strong>hashable</strong>: Python must be able to work out a page number that never changes. In practice, use things that
              cannot change. If you change a key after storing it, its page number can change too. Then you cannot find the entry.
            </>
          }
        />
      </Section>

      <Section id="internals" title="Why lookups are O(1), and when they aren't" eyebrow="Advanced">
        <p>
          Inside, a <strong>hash table</strong> (the machine behind a hash map) is a row of m buckets, your notebook pages. The hash function turns
          each key into a big whole number. The remainder after dividing by m picks the bucket.
        </p>
        <p>
          Two different keys can land in the same bucket. That is a collision. There are far more possible keys than buckets, so no rule can avoid it
          for all keys. One fix is <strong>chaining</strong>: each bucket holds a small list.
        </p>
        <p>
          How full is the notebook? Count the keys per bucket, on average. This is the <strong>load factor</strong>, written α (“alpha”).
        </p>
        <Formula
          label="Bucket number and load factor"
          tex={String.raw`\text{bucket}(k) = h(k) \bmod m, \qquad \alpha = \frac{n}{m}, \qquad \mathbb{E}[\text{chain length}] = \alpha`}
          where={[
            [String.raw`k`, "the key"],
            [String.raw`h(k)`, "the big number the hash function gives for k"],
            [String.raw`\bmod`, "the remainder after dividing"],
            [String.raw`m`, "number of buckets"],
            [String.raw`n`, "number of stored keys"],
            [String.raw`\alpha`, "load factor: average keys per bucket"],
            [String.raw`\mathbb{E}[\cdot]`, "the expected value: the long-run average"],
          ]}
        >
          <strong>In words:</strong> in your notebook, h(75) = 75 and m = 10, so 75 goes to bucket 5. Five prices in 10 buckets give α = 5 ÷ 10 =
          0.5.
        </Formula>
        <p>
          Suppose the hash function spreads keys evenly. Then a list (a chain) has α keys on average. Finding a stored key takes about{" "}
          <Tex>{String.raw`1 + \alpha/2`}</Tex> comparisons.
        </p>
        <p>
          <strong>In words:</strong> for α = 0.5 that is 1.25. Your last-digit notebook needs 1.8 on average, because it spreads badly.
        </p>
        <p>
          So the table keeps α small. When it gets too full, it makes a bigger row, often twice as long, and moves every key. This is{" "}
          <strong>resizing</strong>. One resize costs O(n), but it happens rarely. Shared over all the inserts, each one still costs O(1) on average.
          This sharing is called <strong>amortized</strong> cost, and Python&apos;s <code>list.append</code> works the same way.
        </p>
        <p>
          The figure starts with 8 buckets and its own keys. Click a key to count the comparisons. Then switch resizing off and press{" "}
          <strong>Adversarial key</strong> (a key picked to cause trouble) a few times.
        </p>
        <CollisionLab />
        <CompareTable
          head={["Action", "Average case", "Worst case", "Why the worst happens"]}
          rows={[
            ["Find, add or delete", "O(1)", "O(n)", "All keys sit in one bucket: a bad hash, or keys chosen by an attacker"],
            ["One add", "O(1) amortized", "O(n)", "This add triggers a resize, which moves every key"],
            ["Visit all keys", "O(n + m)", "O(n + m)", "Every bucket must be checked, even the empty ones"],
          ]}
        />
        <Callout kind="note" title="Going deeper: how CPython does it">
          <p>
            CPython, the usual Python, does not use chains in its <code>dict</code>. It uses <strong>open addressing</strong>: every entry gets its own
            slot in one table. If the slot is taken, it tries other slots in a fixed, jumpy order. It resizes when the table is about 2/3 full. The big
            picture is the same: O(1) on average, O(n) when many keys collide.
          </p>
          <p>
            By default, string hashes are scrambled differently in each run of Python. The setting <code>PYTHONHASHSEED</code> controls this. It makes
            it hard for an attacker to build colliding keys (<strong>hash flooding</strong>). Small integers hash to themselves, so colliding integer
            keys are easy to build.
          </p>
        </Callout>
        <QuickCheck
          question="An interviewer asks: 'Is dictionary lookup O(1)?' What's the best answer?"
          options={[
            "Yes, always",
            "O(1) on average with a good hash and bounded load factor; O(n) worst case when keys collide; and the hash itself costs O(length of the key)",
            "O(log n), because it's a balanced tree internally",
            "O(n), because it may need to scan all keys",
          ]}
          answer={1}
          explanation={
            <>
              Say “O(1) on average”, then add the two limits. The worst case is O(n). Hashing a string of length L costs O(L), because every letter is
              read. CPython saves a string&apos;s hash after the first time. Java&apos;s <code>HashMap</code> (Java 8 and later) turns a long chain into
              a balanced tree, a sorted structure. For keys that can be put in order, its worst case is then O(log n): one more step when n doubles.
            </>
          }
        />
      </Section>

      <Section id="sets" title="Sets: membership and dedupe" eyebrow="Core">
        <p>
          A guard with a guest list only needs to know “are you on it?”. A <strong>set</strong> is a hash table with keys and no values. Use it for
          “have I seen this?” or “is this allowed?”.
        </p>
        <p>
          <strong>Dedupe</strong> means removing repeats. Swapping a list for a set here is a very common fix for code that is O(n²) by accident.
        </p>
        <p>Step through the figure and watch the two counts. Then press “Scale up” to see long inputs.</p>
        <DedupeRace />
        <p>
          This code combines two sets and finds the first repeated value. <code>&amp;</code> keeps what both have, and <code>|</code> keeps what either
          has. <code>-</code> keeps what only the first has, and <code>^</code> what exactly one has.
        </p>
        <CodeBlock
          title="Set operations"
          code={`a, b = {1, 2, 3, 4}, {3, 4, 5}
print(a & b, a | b, a - b, a ^ b)
print(3 in a, 9 in a)                  # one bucket each, on average

def first_duplicate(xs):
    seen = set()                       # an empty set
    for x in xs:
        if x in seen:                  # no scan through a list
            return x
        seen.add(x)
    return None

print(first_duplicate([4, 1, 7, 1, 4]))`}
          output={`{3, 4} {1, 2, 3, 4, 5} {1, 2} {1, 2, 5}
True False
1`}
        />
        <p>
          <strong>In words:</strong> a and b share 3 and 4. In the list, 4, 1 and 7 are new. Then 1 comes again, before 4 does, so the answer is 1.
          Building a result from two sets costs time in line with their sizes.
        </p>
        <Trap
          title="“x in a list is as cheap as x in a set”"
          wrong={<>Keep the seen values in a list and ask <code>x in seen</code>. Python may read the whole list: O(n) each time.</>}
          right={<>Keep them in a set. The same question is O(1) on average.</>}
          why="With 1,000 different values, the list version makes 499,500 comparisons. The set version asks 1,000 times."
        />
        <SubHeading>Which container?</SubHeading>
        <p>
          A <strong>container</strong> is anything that holds items. “Membership” is the cost of asking “is it there?”. “Order” is the order you get
          when you loop over it.
        </p>
        <CompareTable
          head={["Need", "Use", "Membership", "Keeps order?"]}
          rows={[
            ["Is x present?", "set", "O(1) avg", "No"],
            ["A value for each key", "dict", "O(1) avg", "Order added (Python 3.7+)"],
            ["Counts", "Counter", "O(1) avg", "Order added"],
            ["Key → list of items", "defaultdict(list)", "O(1) avg", "Order added"],
            ["Sorted keys, “all between a and b”", "sorted list + bisect, or a balanced BST", "O(log n)", "Sorted"],
            ["Position matters, repeats allowed", "list", "O(n)", "Yes"],
          ]}
          caption="bisect is Python's tool for halving a sorted list. A balanced BST is a tree that stays sorted."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Two-sum: what do you ask the hash map for each value x?", back: "Is target − x already there? If not, store x with its box number." },
            { front: "Which bucket does key k go to, with m buckets?", back: "h(k) mod m: the remainder of the hash after dividing by m." },
            { front: "What is the load factor?", back: "α = n ÷ m: stored keys divided by buckets. The table resizes to keep it small." },
            { front: "Why is a lookup O(1) on average?", back: "You go to one bucket, and it stays short if the hash spreads keys well and α is kept small." },
            { front: "Why must a dict key not change?", back: "The bucket is worked out from the key. If the key's hash changed, you would look in the wrong place." },
            { front: "Is dictionary lookup always O(1)?", back: "No. Average O(1). If many keys collide it is O(n). Hashing a string of length L also costs O(L)." },
            { front: "Is it fine to store x before looking for target − x?", back: "No. With [3, 5] and target 6, the 3 would pair with itself." },
            { front: "Prices 45, 80, 30, 75, 10, 25 and a ₹100 target: when is the pair found?", back: "At the 6th tag: 25 needs 75, which is already stored. Trying pairs one by one takes 17 sums." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/arrays-two-pointers", title: "Arrays and two pointers", why: "The same price tags, sorted, solved without a notebook." },
            { href: "/dsa/big-o", title: "Big O", why: "What O(1), O(n), O(n²) and amortized mean." },
            { href: "/python/data-structures", title: "Python data structures", why: "More about dict, set and list." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Complement lookup", body: "For pair problems, walk once and ask the map for target − x. Look up before you store." },
            { title: "Count, then decide", body: "Counter or a dict of counts solves anagram, majority, first unique in O(n). For top k, count first." },
            { title: "Canonical keys", body: "Group with defaultdict(list). The key is equal exactly for items that belong together (sorted word, tuple of counts)." },
            { title: "Prefix sum + map", body: "Subarrays that add to k: count the running sums seen so far and look up sum − k. Works with negatives." },
            { title: "Cost, honestly", body: "O(1) average, O(n) worst case. Adding is amortized O(1). Hashing a key costs O(its length)." },
            { title: "Hashable keys", body: "Use things that cannot change: tuple, str, int, frozenset. Never change an object used as a key." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Return the index of the first non-repeating character in a string, or −1.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> count every letter, then take the first letter whose count is 1.
                </p>
                <p>Two walks through the string. O(n) time, O(k) space, where k is the number of different characters.</p>
                <CodeBlock
                  code={`from collections import Counter

def first_uniq_char(s):
    counts = Counter(s)
    for i, ch in enumerate(s):
        if counts[ch] == 1:
            return i
    return -1`}
                />
              </>
            ),
          },
          {
            level: "Easy",
            q: "Contains duplicate II: are there i ≠ j with nums[i] == nums[j] and |i − j| ≤ k?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> remember where you last saw each value, and check how far back that was.
                </p>
                <p>
                  <code>|i − j|</code> is the distance between two box numbers. O(n) average time, O(n) space.
                </p>
                <CodeBlock
                  code={`def contains_nearby_duplicate(nums, k):
    last = {}                    # value -> last box number
    for i, x in enumerate(nums):
        if x in last and i - last[x] <= k:
            return True
        last[x] = i
    return False`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Count the subarrays whose sum equals k (values may be negative).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> keep a running total, and count how often “total − k” was an earlier total.
                </p>
                <p>
                  A <strong>subarray</strong> is a run of neighbouring boxes. A <strong>prefix sum</strong> is the total from the start up to a point.
                  The run after point i up to point j adds to k exactly when prefix[j] − prefix[i] = k. O(n) average time and O(n) space.
                </p>
                <p>
                  A sliding window (a stretch you grow and shrink) does <em>not</em> work here. With negative numbers, a longer window can have a
                  smaller sum.
                </p>
                <CodeBlock
                  code={`from collections import defaultdict

def subarray_sum(nums, k):
    seen = defaultdict(int)      # a missing total counts 0
    seen[0] = 1                  # the empty prefix
    prefix = total = 0
    for x in nums:
        prefix += x
        total += seen[prefix - k]
        seen[prefix] += 1
    return total`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Longest consecutive sequence in an unsorted array, in O(n).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> put all numbers in a set, and count upwards only from the start of a run.
                </p>
                <p>
                  A number x starts a run if x − 1 is not in the set. From there, check x + 1, x + 2 and so on. There is a loop inside a loop, yet each
                  number is visited at most twice. So the total is O(n) on average. Sorting would cost O(n log n).
                </p>
                <CodeBlock
                  code={`def longest_consecutive(nums):
    s = set(nums)
    best = 0
    for x in s:
        if x - 1 not in s:           # x starts a run
            y = x
            while y + 1 in s:
                y += 1
            best = max(best, y - x + 1)
    return best`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Top k frequent elements. Can you beat O(n log n)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> yes: count, then file each value under its count and read from the highest count down.
                </p>
                <p>
                  Box number c of a list holds the values seen exactly c times. No count is larger than n, so n + 1 boxes are enough. This takes O(n) on
                  average.
                </p>
                <p>
                  Another way keeps a <strong>min-heap</strong> of size k, a structure that always gives its smallest item first. It takes O(n log k).
                </p>
                <CodeBlock
                  code={`from collections import Counter

def top_k_frequent(nums, k):
    buckets = [[] for _ in range(len(nums) + 1)]
    for x, c in Counter(nums).items():
        buckets[c].append(x)
    out = []
    for c in range(len(buckets) - 1, 0, -1):   # count downwards
        for x in buckets[c]:
            out.append(x)
            if len(out) == k:
                return out
    return out`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Design an LRU cache with O(1) get and put.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a dict finds any item fast, and a linked chain remembers which item was used longest ago.
                </p>
                <p>
                  An <strong>LRU cache</strong> is a small store that drops the “least recently used” item when full. The chain is a{" "}
                  <strong>doubly linked list</strong>: each entry knows its neighbour on both sides. So it can move an entry to the end, or remove the
                  oldest, in O(1). The dict maps each key to its entry in the chain. Python&apos;s <code>OrderedDict</code> gives you both:
                </p>
                <CodeBlock
                  code={`from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity):
        self.cap = capacity
        self.d = OrderedDict()

    def get(self, key):
        if key not in self.d:
            return -1
        self.d.move_to_end(key)          # mark as just used
        return self.d[key]

    def put(self, key, value):
        self.d[key] = value
        self.d.move_to_end(key)
        if len(self.d) > self.cap:
            self.d.popitem(last=False)   # drop the oldest`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your service keys a dict by user-supplied strings and suddenly slows to a crawl under attack. What happened?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the attacker sent many keys that all collide, which is called hash flooding.
                </p>
                <p>
                  Each add and lookup then walks a long line of taken slots. That is O(n) per action and O(n²) in all. Defences: a randomized hash with
                  a secret key, so the attacker cannot predict buckets. Python does this for strings by default, using SipHash. Also limit the size of
                  input. Or use a structure with a guarantee: Java 8+ <code>HashMap</code> turns long chains into balanced trees (red-black trees),
                  giving O(log n) for keys that can be ordered.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
