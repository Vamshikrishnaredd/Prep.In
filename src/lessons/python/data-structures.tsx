import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DynamicArrayGrowth, HashTableLab, ListOperations, MembershipRace } from "./widgets/data-structures";

export default function DataStructures() {
  return (
    <>
      <Lead>
        <p>
          &quot;Why is this loop slow?&quot; is usually answered by knowing what a list, dict and set really are in memory. Interviewers probe it
          with questions like <em>why is append O(1)</em>, <em>why can&apos;t a list be a dict key</em> and <em>how do dicts handle collisions</em>.
          By the end you&apos;ll be able to draw both structures from memory and predict the cost of every everyday operation.
        </p>
      </Lead>

      <Section id="dynamic-array" title="A list is a growable array of pointers" eyebrow="Basics">
        <p>
          A Python list is one contiguous block of <strong>pointers</strong> (8 bytes each on 64-bit builds), each pointing at an object living
          elsewhere. That is why <code>lst[i]</code> is O(1): the address is <code>start + 8·i</code>, one multiplication away. It is also why a list
          can hold mixed types: every slot is the same size because it only stores an address.
        </p>
        <p>
          The block usually has <strong>spare capacity</strong>. Appending writes into the next spare slot. When none is left, Python allocates a larger
          block and copies all the pointers over. Play with it:
        </p>
        <DynamicArrayGrowth />
        <p>
          Why is the average flat? If capacity grows by a factor <Tex>g</Tex> each time, the copies over <Tex>n</Tex> appends form a geometric series:
        </p>
        <Formula
          label="Amortized cost of append"
          tex={String.raw`\text{copies} \;\le\; n\left(\tfrac{1}{g}+\tfrac{1}{g^2}+\dots\right) = \frac{n}{g-1} \quad\Rightarrow\quad \frac{\text{total cost}}{n} \;\le\; 1 + \frac{1}{g-1} = O(1)`}
          where={[
            [String.raw`g`, "growth factor (2 for doubling, about 1.125 for CPython)"],
            [String.raw`n`, "number of appends"],
          ]}
        >
          Doubling gives at most 2 copies per append on average. CPython&apos;s gentler ~12.5% over-allocation wastes less memory and pays about 8
          copies per append on average for very long lists, still a constant. Growing by a fixed amount (+4) breaks the series: total copies are about{" "}
          <Tex>{String.raw`n^2/8`}</Tex>, so each append costs O(n) on average.
        </Formula>
        <QuickCheck
          question="An interviewer says: “list.append is O(1)”. What's the precise statement?"
          options={[
            "Every single append takes constant time",
            "Appends are O(1) amortized: an occasional append is O(n), but the average over many appends is constant",
            "Appends are O(log n) because the list doubles",
            "Appends are O(1) only if you preallocate with [None] * n",
          ]}
          answer={1}
          explanation={
            <>
              The append that triggers a resize copies all n pointers, so a single append is O(n) in the worst case. Because capacity grows
              geometrically, those copies are rare enough that n appends cost O(n) in total: <strong>amortized</strong> O(1). If you need guaranteed
              constant time per operation (say, in a latency-critical loop), that distinction matters.
            </>
          }
        />
      </Section>

      <Section id="hidden-shifts" title="Where O(n) hides in a list" eyebrow="Core">
        <p>
          The end of a list is cheap. The front and middle are not: inserting or deleting there has to shift every later pointer to keep the block
          contiguous. Same story for <code>x in lst</code>: a list has no index on <em>values</em>, so membership is a scan.
        </p>
        <ListOperations />
        <CodeBlock
          title="Queues: use deque, not list.pop(0)"
          code={`from collections import deque

q = deque()
q.append("job1")      # O(1) at the right
q.append("job2")
q.popleft()           # O(1) at the left   (list.pop(0) is O(n))
q.appendleft("urgent")

# deque is a doubly linked list of fixed-size blocks:
# O(1) at both ends, but q[i] in the middle is O(n).`}
          highlightLines={[6]}
        />
        <Callout kind="pitfall">
          <p>
            A loop that calls <code>lst.pop(0)</code> or <code>lst.insert(0, x)</code> n times is O(n²). On a million elements that is roughly 5×10¹¹
            pointer moves. Switching to <code>collections.deque</code> makes the same loop O(n).
          </p>
        </Callout>
      </Section>

      <Section id="hash-tables" title="Dicts and sets are hash tables" eyebrow="Core">
        <p>
          A dict finds a key without scanning by turning the key into a number, <code>hash(key)</code>, and using its low bits to pick a slot:{" "}
          <code>slot = hash &amp; (size − 1)</code> (the table size is a power of two). Two keys that land on the same slot are a{" "}
          <strong>collision</strong>. CPython resolves it with <strong>open addressing</strong>: it walks a probe sequence to other slots until it
          finds the key or an empty slot.
        </p>
        <HashTableLab />
        <SubHeading>Three details interviewers love</SubHeading>
        <ul>
          <li>
            <strong>Load factor.</strong> A dict keeps its table at most 2/3 full. When the next insert would exceed that, it allocates a table of
            about 3× the number of entries (rounded up to a power of two) and re-inserts every key. Each resize is O(n), but like list growth it is
            geometric, so inserts stay amortized O(1).
          </li>
          <li>
            <strong>Perturbation.</strong> CPython&apos;s probe <code>i = (5·i + perturb + 1) &amp; mask</code>, with <code>perturb</code> mixing in the
            higher bits of the hash, spreads colliding keys around the table instead of forming one long cluster, which is linear probing&apos;s
            weakness.
          </li>
          <li>
            <strong>Compact layout.</strong> Since CPython 3.6 the sparse table stores only small indices into a dense <em>entries</em> array of
            (hash, key, value) rows appended in insertion order. That saves memory and is why dicts iterate in insertion order (a language guarantee
            since Python 3.7).
          </li>
        </ul>
        <Callout kind="definition" title="Hashable">
          <p>
            A key must have a <code>__hash__</code> that never changes while it is in the dict, and <code>a == b</code> must imply{" "}
            <code>hash(a) == hash(b)</code>. Immutable built-ins (int, str, tuple of hashables, frozenset) qualify. A list doesn&apos;t: if you mutated it
            after inserting, its hash would change and the dict would look in the wrong slot.
          </p>
        </Callout>
        <QuickCheck
          question={
            <>
              <code>d = {"{}"}; d[(1, [2])] = &quot;x&quot;</code>. What happens?
            </>
          }
          options={[
            "It works: tuples are immutable, so they are hashable",
            "TypeError: unhashable type: 'list'",
            "The key is stored by identity instead of by value",
            "It works, but lookups with an equal tuple fail",
          ]}
          answer={1}
          explanation={
            <>
              Hashing a tuple hashes each element. The list inside is unhashable, so <code>hash((1, [2]))</code> raises{" "}
              <code>TypeError: unhashable type: &apos;list&apos;</code>. A tuple is only hashable if everything inside it is.
            </>
          }
        />
        <p>
          A <strong>set</strong> is the same machinery without values: a hash table of keys. That is what makes <code>x in s</code>,{" "}
          <code>s.add(x)</code> and de-duplication O(1) on average.
        </p>
      </Section>

      <Section id="membership" title="The one-line speedup: membership" eyebrow="In practice">
        <p>
          The most common performance fix in Python interviews is replacing a list with a set (or dict) for lookups. Feel the difference:
        </p>
        <MembershipRace />
        <CodeBlock
          title="O(n·m) → O(n + m)"
          code={`banned = load_banned_ids()            # list with 100k ids

# slow: each 'in' scans the list -> O(len(events) * len(banned))
clean = [e for e in events if e.user_id not in banned]

# fast: build a set once (O(n)), then each lookup is O(1) on average
banned_set = set(banned)
clean = [e for e in events if e.user_id not in banned_set]`}
          highlightLines={[4, 7, 8]}
        />
        <Callout kind="tip">
          <p>
            Say the trade-off out loud: building the set costs O(n) time and extra memory (a hash table is several times larger than a list of the
            same items), so it pays off when you do more than a few lookups. For a single lookup, the list scan is fine.
          </p>
        </Callout>
      </Section>

      <Section id="big-o" title="Big-O of everyday operations" eyebrow="Reference">
        <p>Average case, CPython. Hash-table worst cases (every key colliding) degrade to O(n), but with real hash functions you won&apos;t see them.</p>
        <CompareTable
          head={["Operation", "list", "dict", "set"]}
          rows={[
            ["Index / get by key", "lst[i]: O(1)", "d[k]: O(1)", "—"],
            ["Membership", "x in lst: O(n)", "k in d: O(1)", "x in s: O(1)"],
            ["Add", "append: O(1) amortized", "d[k] = v: O(1) amortized", "add: O(1) amortized"],
            ["Insert / delete at front or middle", "insert(i, x), del lst[i], pop(i): O(n − i)", "del d[k]: O(1)", "remove / discard: O(1)"],
            ["Remove from end", "pop(): O(1)", "popitem(): O(1)", "pop(): O(1)"],
            ["Iterate", "O(n)", "O(n)", "O(n)"],
            ["Copy", "O(n)", "O(n)", "O(n)"],
            ["Sort / min / max", "sort: O(n log n); min/max: O(n)", "sorted(d): O(n log n)", "sorted(s): O(n log n)"],
            ["Combine", "lst + other: O(n + k); extend: O(k)", "d | other: O(n + k)", "s | t: O(len s + len t); s & t: O(min)"],
          ]}
          caption="n = size of the container, k = size of the other operand. deque: append/pop at either end O(1), d[i] in the middle O(n)."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "List = array of pointers", body: "O(1) indexing via address arithmetic; mixed types are fine because every slot is an 8-byte pointer." },
            { title: "Amortized append", body: "Capacity grows geometrically (CPython ≈ ×1.125 + 6), so the rare O(n) copy averages out to O(1)." },
            { title: "Front and middle are O(n)", body: "insert(0, x), pop(0) and del lst[i] shift every later pointer. Use deque for queues." },
            { title: "Dict/set = hash table", body: "slot = hash & mask, open addressing with perturbed probing, resize at 2/3 full." },
            { title: "Ordered dicts", body: "Compact layout: sparse index table + dense entries array in insertion order (guaranteed since 3.7)." },
            { title: "Hashable keys", body: "Hash must not change and equal keys must hash equal. Lists, dicts and sets can't be keys." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is `x in some_list` slow but `x in some_set` fast?",
            a: (
              <p>
                A list stores elements by position, so finding a value means comparing against each element until a match: O(n). A set is a hash table:
                it computes <code>hash(x)</code>, jumps to the slot given by its low bits and compares only with the one or two keys found there: O(1) on
                average. The price is memory and the requirement that elements be hashable.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What does 'amortized O(1)' mean for list.append?",
            a: (
              <p>
                Most appends write into spare capacity in O(1). When capacity runs out, the list allocates a bigger block and copies all n pointers, an
                O(n) step. Because capacity grows by a constant factor, those copies happen geometrically less often, so the total for n appends is O(n)
                and the average per append is O(1). Individual appends can still be slow, which matters for strict latency bounds.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does a Python dict handle hash collisions?",
            a: (
              <p>
                Open addressing. The first slot is <code>hash &amp; mask</code>; if it holds a different key, CPython probes again with{" "}
                <code>perturb &gt;&gt;= 5; i = (5·i + perturb + 1) &amp; mask</code>, which mixes in higher hash bits so colliding keys scatter. Lookups
                compare stored hashes first (cheap) and only call <code>__eq__</code> when hashes match. The table is kept at most 2/3 full, and deleted
                slots get a &quot;dummy&quot; marker so probe chains passing through them stay intact.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why can't a list be a dictionary key, but a tuple can?",
            a: (
              <p>
                A dict files a key under the slot derived from its hash at insertion time. A list is mutable, so its value-based hash would change when
                you mutated it and the dict would look in the wrong slot; Python avoids this by making lists unhashable (<code>__hash__ = None</code>).
                Tuples are immutable, so their hash is stable, as long as every element is hashable too: <code>(1, [2])</code> is not.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why do dicts preserve insertion order?",
            a: (
              <p>
                Since CPython 3.6 a dict has two parts: a sparse index table (the hash table) holding small integers, and a dense entries array of
                (hash, key, value) rows appended in insertion order. Iteration walks the dense array, so it follows insertion order. It started as a
                memory optimization (the index table can use 1-byte entries for small dicts) and became a language guarantee in Python 3.7.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "You process a stream with a list and call pop(0) on every item. What's the problem and the fix?",
            a: (
              <p>
                <code>pop(0)</code> shifts all remaining pointers left, so draining n items costs O(n²). Use <code>collections.deque</code>, whose{" "}
                <code>popleft()</code> and <code>append()</code> are O(1). Alternatively keep a moving index into the list, or reverse it once and{" "}
                <code>pop()</code> from the end.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What's the worst-case complexity of a dict lookup, and why do Python string hashes change between runs?",
            a: (
              <p>
                O(n): if every key lands on the same probe sequence, a lookup compares against all of them. Attackers once exploited this (&quot;hash
                flooding&quot;) by posting thousands of colliding keys to web servers, turning request parsing quadratic. Since Python 3.3, str and bytes
                hashes are randomized per process with a secret seed (SipHash; set <code>PYTHONHASHSEED</code> to fix it), so collisions can&apos;t be
                precomputed. Ints are not randomized: <code>hash(n) == n</code> for small n.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "CPython over-allocates lists by only ~12.5%. Why not double, and is append still amortized O(1)?",
            a: (
              <p>
                Doubling wastes up to half the memory of every large list. CPython uses <code>new = n + n/8 + 6</code> (rounded to a multiple of 4), so
                at most ~11% of a big list is slack. Growth is still geometric (factor ≈ 1.125), so the copies sum to about 8n and append stays amortized
                O(1), just with a larger constant. In practice <code>realloc</code> can often extend the block in place, so many resizes copy nothing.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
