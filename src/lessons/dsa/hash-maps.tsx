import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AnagramCounter, CollisionLab, DedupeRace, GroupAnagrams, TwoSumHash } from "./widgets/hash-maps";

export default function HashMaps() {
  return (
    <>
      <Lead>
        <p>
          When an interviewer says &quot;can you do better than O(n²)?&quot;, the answer is very often a hash map: spend O(n) memory to turn every
          &quot;have I seen this?&quot; question into an O(1) lookup. You&apos;ll use one in a third of all array and string problems. This page
          shows the core patterns (complement lookup, counting, grouping, dedupe) and what actually happens inside the table, including why
          &quot;O(1)&quot; comes with an asterisk.
        </p>
      </Lead>

      <Section id="two-sum" title="Trade memory for speed: two-sum" eyebrow="Basics">
        <p>
          Find two indices whose values add up to a target, in an <em>unsorted</em> array. Brute force tries every pair. The hash-map version walks
          the array once and, for each x, asks whether its complement <code>target − x</code> has already appeared.
        </p>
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
              With 3 stored first, the lookup for 6 − 3 = 3 finds index 0 and returns (0, 0), using one element twice. Looking up before storing
              guarantees the partner comes from an earlier index. A genuine pair like [3, 3] still works, because the first 3 is stored before the
              second one looks it up.
            </>
          }
        />
      </Section>

      <Section id="counting" title="Counting and grouping" eyebrow="Core">
        <p>
          The second big pattern: map each item to a count or to a list. Frequency tables answer &quot;anagram?&quot;, &quot;first unique
          character?&quot;, &quot;most common k?&quot;, &quot;majority element?&quot; in a single pass.
        </p>
        <AnagramCounter />
        <p>
          Grouping is counting with lists instead of integers. The trick is choosing a <strong>canonical key</strong> that is equal for exactly the
          items that belong together.
        </p>
        <GroupAnagrams />
        <CodeBlock
          title="The Python toolbox: Counter and defaultdict"
          code={`from collections import Counter, defaultdict

def is_anagram(s, t):
    return Counter(s) == Counter(t)          # O(n) time, O(k) space

def group_anagrams(words):
    groups = defaultdict(list)               # missing key -> new []
    for w in words:
        key = [0] * 26
        for ch in w:
            key[ord(ch) - ord('a')] += 1
        groups[tuple(key)].append(w)         # lists aren't hashable; tuples are
    return list(groups.values())

counts = Counter("mississippi")
print(counts.most_common(2))                 # [('i', 4), ('s', 4)]
print(counts["z"])                           # 0: missing keys count as zero`}
          highlightLines={[12]}
          output={`[('i', 4), ('s', 4)]
0`}
        />
        <Callout kind="pitfall">
          <p>
            Dictionary keys must be <strong>hashable</strong>, which in practice means immutable: ints, strings, tuples of hashables, frozensets. A
            list key raises <code>TypeError: unhashable type: &apos;list&apos;</code>. Convert to a tuple. And never mutate an object after using it
            as a key: its hash would change and the entry becomes unreachable.
          </p>
        </Callout>
      </Section>

      <Section id="internals" title="Why lookups are O(1), and when they aren't" eyebrow="Advanced">
        <p>
          A hash table is an array of m buckets. A hash function scrambles the key into a large integer, and the bucket is that integer modulo m.
          Two different keys can land in the same bucket: a <strong>collision</strong>. Collisions are unavoidable (there are more possible keys
          than buckets), so the table must handle them, here by chaining keys in a small list per bucket.
        </p>
        <Formula
          label="Bucket index and load factor"
          tex={String.raw`\text{bucket}(k) = h(k) \bmod m, \qquad \alpha = \frac{n}{m}, \qquad \mathbb{E}[\text{chain length}] = \alpha`}
          where={[
            [String.raw`h(k)`, "hash of the key (spreads keys uniformly)"],
            [String.raw`m`, "number of buckets"],
            [String.raw`n`, "number of stored keys"],
            [String.raw`\alpha`, "load factor: average keys per bucket"],
          ]}
        >
          With a well-spread hash, a successful lookup compares about <Tex>{String.raw`1 + \alpha/2`}</Tex> keys. Keep α below a constant by
          doubling m when the table fills up, and every operation is O(1) on average; the resize is O(n) but amortized away, exactly like list
          append.
        </Formula>
        <CollisionLab />
        <CompareTable
          head={["", "Average case", "Worst case", "What causes the worst case"]}
          rows={[
            ["Lookup / insert / delete", "O(1)", "O(n)", "All keys collide into one bucket (bad hash or adversarial input)"],
            ["Single insert", "O(1) amortized", "O(n)", "The insert that triggers a resize rehashes everything"],
            ["Iterate all keys", "O(n + m)", "O(n + m)", "Must visit every bucket"],
          ]}
        />
        <Callout kind="note">
          <p>
            CPython&apos;s dict uses <strong>open addressing</strong> rather than chains: on a collision it probes other slots of the same array in
            a pseudo-random sequence, and it resizes at a load factor of 2/3. The analysis is the same: O(1) average with a bounded load factor, O(n)
            when many keys collide. String hashes are randomized per process (PYTHONHASHSEED) precisely so attackers can&apos;t craft colliding keys
            and force the O(n) case (&quot;hash flooding&quot;). Integers hash to themselves, which is why the adversarial keys above are so easy to
            construct.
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
              Average O(1) is the standard claim, but the worst case is O(n) and hashing a string of length L costs O(L) (CPython caches a string&apos;s
              hash after the first time). Java&apos;s HashMap turns long chains into balanced trees, bounding its worst case at O(log n). Mentioning
              these caveats unprompted is a strong signal.
            </>
          }
        />
      </Section>

      <Section id="sets" title="Sets: membership and dedupe" eyebrow="Core">
        <p>
          A set is a hash table with keys and no values. Use one whenever the question is &quot;have I seen this?&quot; or &quot;is this
          allowed?&quot;. Swapping a list for a set in a membership test is the single most common fix for an accidentally quadratic solution.
        </p>
        <DedupeRace />
        <CodeBlock
          title="Set algebra in O(len) time"
          code={`a, b = {1, 2, 3, 4}, {3, 4, 5}
print(a & b, a | b, a - b, a ^ b)      # intersection, union, difference, symmetric difference
print(3 in a, 9 in a)                  # O(1) average membership

def first_duplicate(xs):
    seen = set()
    for x in xs:
        if x in seen:                  # O(1) instead of scanning a list
            return x
        seen.add(x)
    return None

print(first_duplicate([4, 1, 7, 1, 4]))`}
          output={`{3, 4} {1, 2, 3, 4, 5} {1, 2} {1, 2, 5}
True False
1`}
        />
        <SubHeading>Which container?</SubHeading>
        <CompareTable
          head={["Need", "Use", "Membership", "Keeps order?"]}
          rows={[
            ["Is x present?", "set", "O(1) avg", "No"],
            ["Value attached to each key", "dict", "O(1) avg", "Insertion order (Python 3.7+)"],
            ["Counts", "Counter", "O(1) avg", "Insertion order"],
            ["Key → list of items", "defaultdict(list)", "O(1) avg", "Insertion order"],
            ["Ordered by key, range queries", "sorted list + bisect, or a balanced BST", "O(log n)", "Sorted"],
            ["Position matters, duplicates allowed", "list", "O(n)", "Yes"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Complement lookup", body: "For pair problems, scan once and ask the map for target − x. Look up before storing." },
            { title: "Count, then decide", body: "Counter / dict of counts answers anagram, majority, first-unique and top-k questions in O(n)." },
            { title: "Canonical keys", body: "Group with defaultdict(list) under a key that is equal exactly for items that belong together (sorted word, count tuple)." },
            { title: "Prefix sum + map", body: "Subarray sums equal to k: store counts of prefix sums seen so far, look up prefix − k. Works with negatives." },
            { title: "Complexity, honestly", body: "O(1) average, O(n) worst case; resizing makes inserts amortized O(1); hashing a key costs O(key length)." },
            { title: "Hashable keys", body: "Immutable only: tuple, str, int, frozenset. Never mutate an object used as a key." },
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
                <p>Two passes: count every character, then return the first index whose count is 1. O(n) time, O(k) space (k = alphabet size).</p>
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
                <p>Remember the last index of each value; at each position check the distance to the previous occurrence. O(n) time, O(n) space.</p>
                <CodeBlock
                  code={`def contains_nearby_duplicate(nums, k):
    last = {}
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
                  A subarray (i, j] sums to k exactly when prefix[j] − prefix[i] = k. Scan once, keeping a count of every prefix sum seen; at each
                  position add the number of earlier prefixes equal to current − k. O(n) time and space. A sliding window does <em>not</em> work here,
                  because negative numbers break the &quot;growing the window increases the sum&quot; assumption.
                </p>
                <CodeBlock
                  code={`from collections import defaultdict

def subarray_sum(nums, k):
    seen = defaultdict(int)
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
                  Put everything in a set. Only start counting from numbers that begin a run (x − 1 not in the set), then walk x + 1, x + 2, … Each
                  number is visited at most twice, so the total is O(n) even though there is a nested while loop. Sorting would cost O(n log n).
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
                  Count with a Counter, then either keep a size-k min-heap (O(n log k)) or bucket by frequency: index i of a list holds the values seen
                  exactly i times, and frequencies are at most n. Reading buckets from high to low gives O(n).
                </p>
                <CodeBlock
                  code={`from collections import Counter

def top_k_frequent(nums, k):
    buckets = [[] for _ in range(len(nums) + 1)]
    for x, c in Counter(nums).items():
        buckets[c].append(x)
    out = []
    for c in range(len(buckets) - 1, 0, -1):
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
                  A dict gives O(1) lookup by key; a doubly linked list gives O(1) &quot;move to front&quot; and &quot;remove the oldest&quot;. The dict
                  maps keys to list nodes. In Python, <code>OrderedDict</code> is exactly that combination:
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
        self.d.move_to_end(key)          # mark as most recently used
        return self.d[key]

    def put(self, key, value):
        self.d[key] = value
        self.d.move_to_end(key)
        if len(self.d) > self.cap:
            self.d.popitem(last=False)   # evict least recently used`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your service keys a dict by user-supplied strings and suddenly slows to a crawl under attack. What happened?",
            a: (
              <p>
                Hash flooding: the attacker sends many keys that collide, so every insert and lookup scans a long probe sequence, O(n) per operation and
                O(n²) overall. Defenses: randomized, keyed hash functions (Python randomizes string hashing per process; SipHash is the standard), caps
                on input sizes, or structures with guaranteed bounds (Java 8+ HashMap converts long chains to red-black trees, giving O(log n)).
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
