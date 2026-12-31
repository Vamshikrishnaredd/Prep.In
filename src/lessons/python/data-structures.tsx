import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DynamicArrayGrowth, HashTableLab, ListOperations, MembershipRace } from "./widgets/data-structures";

/** Five numbered shelves. The name "Chitra" has 6 letters, and 6 divided by 5 leaves 1. */
function ShelvesPicture() {
  const names = ["Dev", "Chitra", "empty", "Ben", "Asha"];
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five shelves numbered 0 to 4. An arrow goes from the name Chitra, 6 letters, straight to shelf 1"
    >
      <text x={79} y={16} fontSize={11} textAnchor="middle" fill="#18181b">
        Chitra: 6 letters
      </text>
      <text x={79} y={32} fontSize={11} textAnchor="middle" fill="#4338ca">
        6 ÷ 5 leaves 1
      </text>
      <line x1={79} y1={40} x2={79} y2={68} stroke="#4f46e5" strokeWidth={2.5} />
      <path d="M73 64 L79 74 L85 64 Z" fill="#4f46e5" />
      {names.map((name, i) => (
        <g key={name}>
          <rect
            x={4 + i * 51}
            y={76}
            width={48}
            height={34}
            rx={4}
            fill={i === 1 ? "#e0e7ff" : "#ffffff"}
            stroke={i === 1 ? "#4f46e5" : "#a1a1aa"}
            strokeWidth={1.5}
          />
          <text x={28 + i * 51} y={97} fontSize={11} textAnchor="middle" fill={name === "empty" ? "#71717a" : "#18181b"}>
            {name}
          </text>
          <text x={28 + i * 51} y={124} fontSize={10} textAnchor="middle" fill="#52525b">
            {i}
          </text>
        </g>
      ))}
      <text x={130} y={143} fontSize={10} textAnchor="middle" fill="#52525b">
        shelf number
      </text>
    </svg>
  );
}

export default function DataStructures() {
  return (
    <>
      <Lead>
        <p>
          You run a small parcel counter. A customer says, “I am Chitra. Where is my parcel?” You could check every parcel, one by one. Or you could
          know where to look before you move. Which would you pick with 1,000 parcels?
        </p>
        <p>
          Python gives you both. A <strong>list</strong> keeps things in a row. A <strong>dict</strong> or a <strong>set</strong> works like
          numbered shelves.
        </p>
      </Lead>

      <BigIdea
        hook="A list makes you check one item after another. A dict or a set works out from the item itself where to look."
        because="A rule turns the name into a shelf number. You go to that shelf first, so you usually skip almost everything else."
      >
        <ShelvesPicture />
      </BigIdea>

      <Section id="by-hand" title="Five shelves, four parcels" eyebrow="Start here">
        <p>
          First, the <strong>pile</strong>. The parcels lie in a row, and you check them from the start. With 1,000 parcels, the worst search checks
          all 1,000.
        </p>
        <p>
          Now take 5 <strong>shelves</strong>, numbered 0 to 4. The name on a parcel picks its shelf. Count the letters, divide by 5, and keep the
          remainder. The <strong>remainder</strong> is what is left over. 6 ÷ 5 is 1, with 1 left over.
        </p>
        <p>
          If that shelf is taken, try the next number. After shelf 4 comes shelf 0 again. Parcels arrive in this order: Asha, Ben, Chitra, Dev.
        </p>
        <CompareTable
          head={["Name", "Letters", "Remainder", "Goes to"]}
          rows={[
            ["Asha", "4", "4", "shelf 4"],
            ["Ben", "3", "3", "shelf 3"],
            ["Chitra", "6", "1", "shelf 1"],
            ["Dev", "3", "3", "shelf 0"],
          ]}
          caption="Dev wants shelf 3, but Ben is there. Shelf 4 has Asha. Shelf 0 is free."
        />
        <p>The shelves end up like this:</p>
        <CompareTable head={["Shelf", "0", "1", "2", "3", "4"]} rows={[["Parcel", "Dev", "Chitra", "empty", "Ben", "Asha"]]} />
        <p>
          To find Chitra, work out the number again: shelf 1. That is <strong>one look</strong>. To find Dev, you look at shelf 3, then 4, then 0.
          That is <strong>three looks</strong>. You still did not check everything.
        </p>
        <QuickCheck
          kind="predict"
          question="Now you have 1,000 parcels and 2,000 shelves. Your rule spreads the names evenly. How many looks does a search usually take?"
          options={["About 500", "About 1,000", "About 1 or 2", "About 2,000"]}
          answer={2}
          explanation="About 1 or 2. You go to the shelf the name points to, and many shelves are empty. The work does not grow with the number of parcels. This needs a good rule and empty shelves."
        />
        <p>
          Counting letters is a toy rule. Many names have the same length, so with 1,000 names it would crowd a few shelves. Python&apos;s real rule
          mixes things up far better. Its next-shelf rule is cleverer too.
        </p>
        <p>This code builds the same five shelves and counts the looks.</p>
        <CodeBlock
          title="The parcel shelves in Python"
          code={`shelves = [None] * 5              # five empty shelves

def first_shelf(name):
    return len(name) % 5          # % gives the remainder

def place(name):
    i = first_shelf(name)
    while shelves[i] is not None:  # taken? try the next one
        i = (i + 1) % 5
    shelves[i] = name

def looks(name):                  # only for names that are stored
    i = first_shelf(name)
    count = 1
    while shelves[i] != name:
        i = (i + 1) % 5
        count += 1
    return count

for name in ["Asha", "Ben", "Chitra", "Dev"]:
    place(name)

print(shelves)
print(looks("Chitra"), looks("Dev"))`}
          output={`['Dev', 'Chitra', None, 'Ben', 'Asha']
1 3`}
        />
        <p>
          <strong>In words:</strong> <code>[None] * 5</code> makes a list of 5 empty slots. <code>def</code> names a recipe, and the indented lines
          under the colon belong to it. <code>len(name)</code> counts the letters. <code>shelves[i]</code>, with square brackets, is slot number i.
          For Dev, i goes 3, then 4, then 0.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The pile", "list"],
            ["The shelves", "dict or set (a hash table)"],
            ["Counting letters", "hash function (a toy one)"],
            ["Divide by 5, keep the remainder", "modulo, written %"],
            ["Shelf already taken", "collision"],
            ["Checking everything", "O(n): work grows with n"],
            ["Going almost straight there", "O(1) on average: work stays flat"],
          ]}
          caption="n means how many items you have. “O” is read “order of”."
        />
        <p>Python does the shelf work for you. This code looks up parcels in a dict and a set.</p>
        <CodeBlock
          title="A dict and a set"
          code={`parcels = {"Asha": "P1", "Ben": "P2", "Chitra": "P3", "Dev": "P4"}
names = {"Asha", "Ben", "Chitra", "Dev"}

print(parcels["Chitra"])
print("Dev" in names)
print("Eve" in parcels)`}
          output={`P3
True
False`}
        />
        <p>
          <strong>In words:</strong> curly braces with <code>key: value</code> pairs make a dict, so Chitra gives P3. Single items make a set.{" "}
          <code>in</code> asks “is it there?”.
        </p>
      </Section>

      <Section id="dynamic-array" title="A list is a row of addresses that can grow" eyebrow="Basics">
        <p>
          Picture a row of numbered lockers. Each locker holds a slip that says where the real thing is. A Python list is like that. It is one
          unbroken block of slots. Each slot holds the address of an <strong>object</strong> (the thing itself, kept in memory). Such an address is
          called a <strong>pointer</strong>.
        </p>
        <p>
          On a 64-bit computer each pointer takes 8 bytes (a byte is a small unit of memory). So Python can jump to <code>lst[i]</code> at once. The
          address is <code>start + 8·i</code>, one multiplication away. That is O(1). One list can mix numbers and text, since every slot holds an
          address.
        </p>
        <p>
          The block usually has some empty slots at the end, called <strong>spare capacity</strong>. <code>lst.append(x)</code> adds x at the end.
          The dot means “do this to the list”. It writes into the next spare slot. When no slot is left, Python gets a bigger block and copies all
          the pointers into it.
        </p>
        <p>Press append often below. Orange copy bars are rare.</p>
        <DynamicArrayGrowth />
        <p>
          A big copy is slow, but it happens rarely. Spread its cost over all the appends, and each one pays only a small, fixed share. This is called{" "}
          <strong>amortized O(1)</strong>. It works because the block grows by a <em>factor</em> (a multiple of its size), not by a fixed amount.
        </p>
        <p>This formula adds up the copies.</p>
        <Formula
          label="Amortized cost of append"
          tex={String.raw`\text{copies} \;\le\; n\left(1+\tfrac{1}{g}+\tfrac{1}{g^2}+\dots\right) = \frac{ng}{g-1} \quad\Rightarrow\quad \frac{\text{total cost}}{n} \;\le\; 1 + \frac{g}{g-1} = O(1)`}
          where={[
            [String.raw`g`, "growth factor: how many times bigger the new block is (2 for doubling, about 1.125 in CPython)"],
            [String.raw`n`, "number of appends"],
            [String.raw`\le`, "is at most"],
            [String.raw`\Rightarrow`, "so"],
          ]}
        >
          <strong>In words:</strong> with doubling (g = 2), all copies together are at most 2n. So 1,000 appends copy at most 2,000 pointers. That is
          at most 2 copies plus 1 write for each append.
        </Formula>
        <p>
          <strong>CPython</strong> is the usual Python program, the one most people run. It adds only about 12.5% extra room. That wastes less
          memory, but it copies more: about 8 or 9 copies per append for very long lists. The number is still fixed.
        </p>
        <p>
          Now grow by a fixed 4 slots each time. Total copies are about <Tex>{String.raw`n^2/8`}</Tex>, so each append costs O(n) on average.
        </p>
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
              One append that fills the block copies all n pointers, so it is O(n). Those copies are rare, so each append is{" "}
              <strong>amortized</strong> O(1).
            </>
          }
        />
      </Section>

      <Section id="hidden-shifts" title="Where a list is slow" eyebrow="Core">
        <p>
          Think of people on a bench with no gaps. One more at the end disturbs nobody. One more at the front makes everyone slide. A list is the
          same. To add or remove at the front or middle, every later pointer must move one slot. That is O(n).
        </p>
        <p>
          Searching by value is also slow. <code>x in lst</code> has no shortcut, so Python checks the items one by one. Press the buttons below and
          count the orange boxes.
        </p>
        <ListOperations />
        <p>
          A <strong>queue</strong> is a line: first in, first out. For a queue, use a <code>deque</code> (say “deck”). It is quick at both ends. This
          code adds two jobs, removes the first and puts an urgent one in front.
        </p>
        <CodeBlock
          title="Queues: use deque, not list.pop(0)"
          code={`from collections import deque

q = deque()
q.append("job1")        # add at the right: O(1)
q.append("job2")
print(q.popleft())      # remove at the left: O(1)
q.appendleft("urgent")  # add at the left: O(1)
print(list(q))`}
          highlightLines={[6]}
          output={`job1
['urgent', 'job2']`}
        />
        <p>
          <strong>In words:</strong> <code>from … import</code> fetches deque from Python&apos;s toolbox. <code>popleft()</code> hands back job1.
          Then urgent goes in front of job2.
        </p>
        <Trap
          title="“taking from the front is as cheap as taking from the end”"
          wrong="Empty a list of 1,000,000 jobs with lst.pop(0), one job at a time."
          right="Use a deque and popleft(). Every removal is O(1), so the whole job is O(n)."
          why="Each pop(0) slides all the pointers that are left. A million of them is about 5×10¹¹ moves, which is O(n²): 10 times the jobs, 100 times the work."
        />
        <Callout kind="note" title="Going deeper: inside a deque">
          <p>
            A deque is a chain of small fixed-size blocks, each linked to the one before and after. So both ends are O(1), but <code>q[i]</code> in the
            middle is O(n).
          </p>
        </Callout>
      </Section>

      <Section id="hash-tables" title="Dicts and sets are hash tables" eyebrow="Core">
        <p>
          These are your numbered shelves. Python turns the key into a number with <code>hash(key)</code>. From that number it picks a{" "}
          <strong>slot</strong> (a shelf). The table always has 8, 16, 32 … slots. So Python keeps the last few binary digits (the ones and zeros a
          computer counts in).
        </p>
        <p>
          In code this is <code>slot = hash &amp; (size − 1)</code>. The <code>&amp;</code> sign keeps those last digits. With 8 slots it gives the
          same answer as “remainder after dividing by 8”. So key 12 goes to slot 4.
        </p>
        <p>
          Two keys that want the same slot make a <strong>collision</strong>. Python then tries other slots in a set order, until it finds the key or
          an empty slot. This is called <strong>open addressing</strong>. The order of tries is the <strong>probe sequence</strong>.
        </p>
        <p>Below, add the keys 3, 11 and 19. All three want slot 3. Watch where they end up.</p>
        <HashTableLab />
        <SubHeading>Three details interviewers love</SubHeading>
        <ul>
          <li>
            <strong>Load factor</strong> (the share of slots in use). A dict keeps its table at most 2/3 full. Before it would pass that, it builds a
            bigger table and places every key again. Rebuilds are rare, so adding stays amortized O(1).
          </li>
          <li>
            <strong>Empty slots matter.</strong> In your 5 shelves, 4 were taken. A search for the unknown name Eve would check all 5 before it gave
            up.
          </li>
          <li>
            <strong>Order.</strong> Keys stay in the order you added them (since Python 3.7).
          </li>
        </ul>
        <Callout kind="definition" title="Hashable">
          <p>
            A key must be <strong>hashable</strong>: its hash never changes while it is in the dict. Equal keys must also give equal hashes. Numbers,
            text and <code>frozenset</code> (a set that cannot change) qualify. So does a <strong>tuple</strong> (a list that cannot change, in round
            brackets) of hashable things.
          </p>
          <p>A list does not qualify, because you can change it.</p>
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
              To hash a tuple, Python hashes each thing inside it. The list inside cannot be hashed, so you get{" "}
              <code>TypeError: unhashable type: &apos;list&apos;</code>. A tuple is hashable only if everything inside it is.
            </>
          }
        />
        <Trap
          title="“a tuple can always be a dict key”"
          wrong="d[(1, [2])] = 'x', because a tuple cannot change."
          right="Use (1, (2,)). The comma makes (2,) a tuple with one item, so everything inside is hashable."
          why="The list inside can still change."
        />
        <p>
          A <strong>set</strong> is the same shelf system with keys only, no values. So <code>x in s</code> and <code>s.add(x)</code> are O(1) on
          average. Removing repeats costs O(1) per item.
        </p>
        <Callout kind="note" title="Going deeper: how CPython probes and stores">
          <p>
            The next slot is <code>i = (5·i + perturb + 1) &amp; mask</code>. Here <code>mask</code> is size − 1. <code>perturb</code> starts as the
            hash and drops five binary digits before each step. So the higher digits get a say, and colliding keys scatter. Trying the very next slot
            each time (<em>linear probing</em>) tends to build long crowded runs.
          </p>
          <p>
            Since CPython 3.6, the slot table holds only small numbers. They point into a second, tightly packed list of (hash, key, value) rows. New
            rows go at the end. That keeps insertion order.
          </p>
        </Callout>
      </Section>

      <Section id="membership" title="The one-line speedup: membership" eyebrow="In practice">
        <p>
          <strong>Membership</strong> means asking “is x in here?”. The most common speed fix is to turn a list into a set for this question. Run the
          race below, then drag n.
        </p>
        <MembershipRace />
        <p>This code removes the events of banned users, first the slow way and then the fast way.</p>
        <CodeBlock
          title="O(n·m) → O(n + m)"
          code={`from collections import namedtuple

Event = namedtuple("Event", "user_id action")
events = [Event(1, "like"), Event(2, "post"),
          Event(3, "like"), Event(4, "post")]
banned = [2, 4]

# slow: each "not in" walks through the list
slow = [e.user_id for e in events if e.user_id not in banned]

# fast: build the set once, then each check is O(1) on average
banned_set = set(banned)
fast = [e.user_id for e in events if e.user_id not in banned_set]

print(slow)
print(fast)`}
          highlightLines={[9, 12, 13]}
          output={`[1, 3]
[1, 3]`}
        />
        <p>
          <strong>In words:</strong> <code>namedtuple</code> makes a small record, so <code>e.user_id</code> reads its user number. The square
          brackets with <code>for</code> build a new list. It keeps users 1 and 3.
        </p>
        <Callout kind="tip">
          <p>Building the set costs O(n) time and extra memory. It pays off after a few lookups. For one lookup, scan the list.</p>
        </Callout>
      </Section>

      <Section id="big-o" title="Big-O of everyday operations" eyebrow="Reference">
        <p>
          <strong>Big-O</strong> says how the work grows as the container grows. These are usual (average) costs in CPython. If every key collides,
          dicts and sets slow down to O(n).
        </p>
        <CompareTable
          head={["Operation", "list", "dict", "set"]}
          rows={[
            ["Get by position or key", "lst[i]: O(1)", "d[k]: O(1)", "—"],
            ["Membership", "x in lst: O(n)", "k in d: O(1)", "x in s: O(1)"],
            ["Add", "append: O(1) amortized", "d[k] = v: O(1) amortized", "add: O(1) amortized"],
            ["Insert or delete at front or middle", "insert(i, x), del lst[i], pop(i): O(n − i)", "del d[k]: O(1)", "remove / discard: O(1)"],
            ["Remove one from the end", "pop(): O(1)", "popitem(): O(1)", "pop() (any item): O(1)"],
            ["Loop over all", "O(n)", "O(n)", "O(n)"],
            ["Copy", "O(n)", "O(n)", "O(n)"],
            ["Sort / min / max", "sort: O(n log n); min/max: O(n)", "sorted(d): O(n log n)", "sorted(s): O(n log n)"],
            ["Combine", "lst + other: O(n + k); extend: O(k)", "d | other: O(n + k)", "s | t: O(len s + len t); s & t: O(smaller)"],
          ]}
          caption="n = size, k = size of the other one. O(n log n) is a bit more than O(n). d | other needs Python 3.9+. deque: either end O(1), d[i] in the middle O(n)."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            {
              front: "5 shelves, rule = letters % 5. Asha 4, Ben 3, Chitra 6, Dev 3. Where is Dev?",
              back: "Shelf 0. Shelf 3 has Ben and shelf 4 has Asha, so Dev wraps round to 0. Finding Dev takes 3 looks.",
            },
            { front: "Which slot does a small whole number n get in a table of 8?", back: "n & 7, the remainder after dividing by 8. So 11 wants slot 3." },
            { front: "What does a list cost: lst[i], x in lst, insert(0, x)?", back: "lst[i]: O(1)\nx in lst: O(n)\ninsert(0, x): O(n)" },
            {
              front: "Why is append O(1) on average, although some appends copy everything?",
              back: "The block grows by a multiple of its size, so copies get rarer as they get bigger. Each append pays a fixed share.",
            },
            { front: "Why can't a list be a dict key?", back: "It can change. Its hash would change too, and the dict would look in the wrong slot." },
            { front: "Is a tuple always hashable?", back: "No. Only if everything inside it is hashable. (1, [2]) fails." },
            { front: "Is a dict lookup always O(1)?", back: "No. O(1) on average. If all keys collide, it is O(n)." },
            { front: "How full may a CPython dict get before it grows?", back: "About 2/3 of its slots. A table of 8 holds 5 keys, and the 6th makes it rebuild." },
          ]}
        />
        <Connections
          items={[
            { href: "/python/names-and-objects", title: "Names and objects", why: "What a pointer in a list slot really points at, and why copies can surprise you." },
            { href: "/python/python-gotchas", title: "Python gotchas", why: "More surprises that come from lists being changeable." },
            { href: "/sql/indexes-query-plans", title: "SQL indexes", why: "The same idea in a database: do not check every row." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "List = row of pointers", body: "lst[i] is O(1). Every slot is an 8-byte address." },
            { title: "Amortized append", body: "Growth by a factor (CPython ≈ ×1.125 + 6) makes append O(1) on average." },
            { title: "Front and middle are O(n)", body: "insert(0, x), pop(0), del lst[i] slide pointers. Use deque." },
            { title: "Dict/set = hash table", body: "slot = hash & (size − 1). On a collision, try other slots. Grow at 2/3 full." },
            { title: "Ordered dicts", body: "Keys stay in the order you added them (3.7+)." },
            { title: "Hashable keys", body: "The hash never changes. Lists, dicts and sets cannot be keys." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is `x in some_list` slow but `x in some_set` fast?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a list checks items one by one, but a set works out where to look.
                </p>
                <p>
                  The list compares until a match: O(n). The set computes <code>hash(x)</code>, goes to that slot and checks only a few keys:
                  O(1) on average. The price is more memory, and the items must be hashable.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What does 'amortized O(1)' mean for list.append?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a few appends are slow, but the average over many is constant.
                </p>
                <p>
                  Most appends fill a spare slot. When none is left, the list gets a bigger block and copies all n pointers, an O(n) step. The block
                  grows by a constant factor, so these copies get rarer and rarer. n appends cost O(n) in total. A single append can still be slow,
                  which matters when each step has a time limit.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does a Python dict handle hash collisions?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it tries other slots in the same table until it finds the key or an empty one.
                </p>
                <p>
                  This is open addressing. The first slot is <code>hash &amp; mask</code>. If another key is there, CPython does{" "}
                  <code>perturb &gt;&gt;= 5; i = (5·i + perturb + 1) &amp; mask</code>, which scatters colliding keys. It compares stored hashes first
                  (cheap) and calls <code>__eq__</code> (the equality test) only when they match. The table stays at most 2/3 full. A deleted slot gets
                  a “dummy” mark, so later searches still pass through it.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why can't a list be a dictionary key, but a tuple can?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a list can change, and a tuple cannot.
                </p>
                <p>
                  A dict files a key by its hash. If a list changed after that, its hash would change and the dict would look in the wrong slot. So
                  Python makes lists unhashable (<code>__hash__ = None</code>). A tuple&apos;s hash stays the same, as long as everything inside is
                  hashable: <code>(1, [2])</code> is not.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why do dicts preserve insertion order?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the entries are kept in a list, in the order you added them.
                </p>
                <p>
                  Since CPython 3.6 a dict has two parts: a mostly empty index table of small integers, and a packed array of (hash, key, value) rows.
                  Looping walks the packed array. It began as a way to save memory (the index can use 1-byte entries for small dicts). It became a
                  language guarantee in Python 3.7.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "You process a stream with a list and call pop(0) on every item. What's the problem and the fix?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> every <code>pop(0)</code> slides the whole list, so use a deque.
                </p>
                <p>
                  Emptying n items this way costs O(n²). <code>collections.deque</code> has O(1) <code>popleft()</code> and <code>append()</code>. You
                  could also keep a moving position in the list, or reverse it once and <code>pop()</code> from the end.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What's the worst-case complexity of a dict lookup, and why do Python string hashes change between runs?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> O(n) at worst, and the random hashes stop attackers from forcing that.
                </p>
                <p>
                  If every key lands on the same probe sequence, a lookup compares against all of them. Attackers once sent web servers thousands of
                  colliding keys (“hash flooding”), so reading a request took O(n²). Since Python 3.3, hashes of text (<code>str</code>) and raw bytes
                  change with a secret seed in each run. Since 3.4 the method is SipHash. Set <code>PYTHONHASHSEED</code> to fix the seed. Whole
                  numbers are not randomized: for small ones, <code>hash(n) == n</code> (except −1).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "CPython over-allocates lists by only ~12.5%. Why not double, and is append still amortized O(1)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> doubling wastes memory, and yes, append is still amortized O(1).
                </p>
                <p>
                  Doubling can leave about half of a big list empty. CPython uses <code>new = n + n/8 + 6</code> (rounded down to a multiple of 4), so
                  at most about 11% of a big list is spare. Growth is still by a factor of about 1.125, so the copies add up to about 8n or 9n. Also,{" "}
                  <code>realloc</code> (the memory call that resizes a block) can often stretch it where it is, and then nothing is copied.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
