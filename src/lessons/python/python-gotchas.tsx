import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CopyDiagram, IsExplorer, MutableDefaultCalls, PredictGame } from "./widgets/python-gotchas";

/** One canteen box on the counter, shared by Asha and Ben. */
function OneBoxPicture() {
  return (
    <svg
      viewBox="0 0 240 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Asha and Ben both point at the same single box on the counter. It holds an apple and a bun."
    >
      <text x={45} y={18} fontSize={12} textAnchor="middle" fill="#18181b">
        Asha
      </text>
      <text x={195} y={18} fontSize={12} textAnchor="middle" fill="#18181b">
        Ben
      </text>
      <line x1={50} y1={26} x2={88} y2={66} stroke="#4f46e5" strokeWidth={2} />
      <polygon points="92,70 82,66 88,60" fill="#4f46e5" />
      <line x1={190} y1={26} x2={152} y2={66} stroke="#4f46e5" strokeWidth={2} />
      <polygon points="148,70 152,60 158,66" fill="#4f46e5" />
      <rect x={66} y={74} width={108} height={40} rx={6} fill="#ffedd5" stroke="#ea580c" strokeWidth={2} />
      <text x={120} y={98} fontSize={12} textAnchor="middle" fill="#18181b">
        apple, bun
      </text>
      <line x1={20} y1={116} x2={220} y2={116} stroke="#a1a1aa" strokeWidth={3} />
      <text x={120} y={138} fontSize={11} textAnchor="middle" fill="#52525b">
        one box for everybody
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A canteen says: “Bring your own box, or use ours.” But it has only one box of its own. Asha puts an apple in it. Later Ben puts in a bun and
          expects only a bun. What does Ben find?
        </p>
        <p>Python can surprise you the same way.</p>
      </Lead>

      <BigIdea
        hook="A name is a label stuck on a thing. If two labels sit on one thing that can change, a change through one shows through the other."
        because="Python does not copy a thing when you give it another name or keep it as a ready-made value. It hands over the same thing."
      >
        <OneBoxPicture />
      </BigIdea>

      <Section id="by-hand" title="The canteen box" eyebrow="Start here">
        <p>The box was put out once, on opening day. Asha and Ben brought no box.</p>
        <QuickCheck
          kind="predict"
          question="Ben puts in his bun. What is in the box now?"
          options={["Only the bun", "The apple and the bun", "Nothing", "Python stops with an error"]}
          answer={1}
          explanation="Both. Nobody brought a new box or emptied the old one."
        />
        <CompareTable
          head={["Step", "Adds", "Box holds"]}
          rows={[
            ["Opening day", "nothing", "empty"],
            ["Asha", "apple", "apple"],
            ["Ben", "bun", "apple, bun"],
          ]}
        />
        <p>
          Now the same story in code. <code>def</code> makes a <strong>function</strong>: a recipe with a name. The words in the round brackets are
          what you hand to it. Square brackets <code>[]</code> make a <strong>list</strong>: things kept in order. In <code>box=[]</code>, the{" "}
          <code>=</code> says “if you bring no box, use this one”.
        </p>
        <p>This code adds an apple, then a bun, and shows the box that Python has kept.</p>
        <CodeBlock
          lang="python"
          title="The one canteen box"
          code={`def add(item, box=[]):
    box.append(item)        # put the item in the box
    return box              # hand the box back

print(add("apple"))
print(add("bun"))
print(add.__defaults__)`}
          output={`['apple']
['apple', 'bun']
(['apple', 'bun'],)`}
        />
        <p>
          <strong>In words:</strong> the first call puts <code>&apos;apple&apos;</code> in the kept list. The second adds <code>&apos;bun&apos;</code> to
          that same list. <code>add.__defaults__</code> is the shelf where the function keeps its ready-made values. The brackets and comma mean a shelf with one thing on it.
        </p>
        <p>
          The fix is “no box? Take a <em>new</em> one each time”.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The canteen box", "mutable default argument"],
            ["Opening day", "the moment def runs"],
            ["A new box each time", "the None pattern"],
          ]}
        />
        <p>
          A <strong>default</strong> is the value used when you hand in nothing. An <strong>argument</strong> is a thing you hand in.{" "}
          <strong>Mutable</strong> means it can be changed where it is, as a list can.
        </p>
      </Section>

      <Section id="game" title="Predict the output" eyebrow="Warm-up">
        <p>
          Here are eight classic traps. You have met the first one. Pick an answer, then press through the steps. A <strong>tuple</strong> is a list that cannot change.
        </p>
        <PredictGame />
        <Callout kind="tip" title="A habit that fixes most of these">
          Ask two questions of every line. Which thing does this name point at? Does this line change that thing, or move the name to a new one?
          (Changing is called <strong>mutating</strong>. Moving the name is called <strong>rebinding</strong>.)
        </Callout>
      </Section>

      <Section id="mutable-defaults" title="Defaults are evaluated once" eyebrow="Functions">
        <p>
          Python builds a default when <code>def</code> runs, not at each call. So a list used as a default is shared.
        </p>
        <p>Call it a few times. Then try the fix.</p>
        <MutableDefaultCalls />
        <p>
          Here is the fix. <code>None</code> is Python&apos;s word for “nothing here”. <code>is None</code> asks “is this that nothing?”.
        </p>
        <CodeBlock
          lang="python"
          title="The standard fix"
          code={`def add(x, bag=None):
    if bag is None:          # no bag handed in?
        bag = []             # make a new one now
    bag.append(x)
    return bag

print(add("apple"))
print(add("bun"))
print(add("tea", ["cup"]))`}
          output={`['apple']
['bun']
['cup', 'tea']`}
        />
        <p>
          <strong>In words:</strong> apple and bun each get a new list. The third call brings <code>[&apos;cup&apos;]</code>, so tea goes there.
        </p>
        <QuickCheck
          question="Which default is safe to write directly in the def line?"
          options={["bag=[]", "seen=set()", "limit=10", "cache={}"]}
          answer={2}
          explanation="A whole number cannot be changed, so sharing it does no harm. A list, a set (a bag with no repeats) and a dict (a lookup, key to value) can all be changed. So they would be shared across calls."
        />
      </Section>

      <Section id="copies" title="Aliases, shallow copies, deep copies" eyebrow="Objects">
        <p>
          Think of a folder of envelopes. You can stick a second name on it, copy only the folder, or copy the envelopes too.
        </p>
        <CompareTable
          head={["You write", "What you get", "Its name"]}
          rows={[
            [
              <code key="1">b = a</code>,
              <span key="w0">A second name for one list</span>,
              <strong key="n1">alias</strong>,
            ],
            [
              <code key="2">b = a.copy()</code>,
              <span key="w1">A new outer list, same inner lists</span>,
              <strong key="n2">shallow copy</strong>,
            ],
            [
              <code key="3">b = copy.deepcopy(a)</code>,
              <span key="w2">New outer and new inner lists</span>,
              <strong key="n3">deep copy</strong>,
            ],
          ]}
        />
        <p>
          <code>a[:]</code> (a slice from start to end), <code>list(a)</code> and <code>copy.copy(a)</code> are shallow copies too.
        </p>
        <p>
          In the picture below, pick how <code>b</code> was made. Then press the buttons and watch <code>a</code>.
        </p>
        <CopyDiagram />
        <Trap
          title="[[0] * 3] * 3 makes three separate rows"
          wrong={
            <>
              <code>grid = [[0] * 3] * 3</code>
              <br />
              Set <code>grid[0][0] = 1</code> and all three rows show the 1. It is one row, listed three times.
            </>
          }
          right={
            <>
              <code>grid = [[0] * 3 for _ in range(3)]</code>
              <br />
              This builds a row three times over, so only the first row changes.
            </>
          }
          why={
            <>
              <code>*</code> does not copy the inner list. The second form is a <strong>comprehension</strong>: a loop
              written inside brackets. <code>_</code> is a name for a value you will not use.
            </>
          }
        />
        <QuickCheck
          question="After b = a.copy() on a list of lists, which statement changes a?"
          options={["b.append([1])", "b[0].append(1)", "b = []", "b.sort()"]}
          answer={1}
          explanation="b[0] is the same inner list as a[0]. The other choices only touch b's own outer list, or move the name b to something new."
        />
      </Section>

      <Section id="identity" title="Identity versus equality" eyebrow="Operators">
        <p>
          Two ₹10 notes are worth the same, but they are two notes. Python can ask both questions. <code>==</code> asks “do they hold the same value?”.{" "}
          <code>is</code> asks “are they the very same <strong>object</strong> (thing in memory)?”.
        </p>
        <p>
          Python sometimes reuses one object for small numbers or short text (<strong>interning</strong>). So <code>is</code> can seem to work. Do not
          rely on it.
        </p>
        <p>Move the slider past 256 and watch the second answer.</p>
        <IsExplorer />
        <CompareTable
          head={["Check", "Use", "Why"]}
          rows={[
            [
              "Same value?",
              <code key="a">==</code>,
              <span key="w3">Works for any type. A class can set its rule with __eq__</span>,
            ],
            [
              <span key="w4">None, True, False</span>,
              <code key="b">is</code>,
              "Only one of each exists, and a class can change what == says",
            ],
            [
              "Same object?",
              <code key="c">is</code>,
              "To test for an alias, or for a special marker object",
            ],
          ]}
        />
      </Section>

      <Section id="more-traps" title="Smaller traps worth knowing" eyebrow="Rapid fire">
        <p>Late binding, removing while looping, chained comparisons, banker&apos;s rounding and the tuple error are all in the game. Now decimals.</p>
        <p>
          Computers store most decimals only nearly. Compare:
        </p>
        <CodeBlock
          lang="python"
          title="Float comparison and rounding"
          code={`import math

print(0.1 + 0.2)
print(0.1 + 0.2 == 0.3)
print(math.isclose(0.1 + 0.2, 0.3))
print(round(2.675, 2))`}
          output={`0.30000000000000004
False
True
2.67`}
        />
        <p>
          <strong>In words:</strong> the sum is a tiny bit above 0.3, so <code>==</code> says no. <code>math.isclose</code> asks “near enough?” and says
          yes. 2.675 is stored a little low, so it rounds to 2.67. A <strong>float</strong> is a number with a point.
        </p>
        <Callout kind="note" title="Going deeper: NumPy and pandas">
          NumPy and pandas, two add-on tools for numbers and tables, also round halves to even. So <code>np.round(2.5)</code> is <code>2.0</code>.
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "When is a default value built?", back: "Once, when def runs." },
            { front: "The safe way to default to an empty list?", back: "bag=None, then: if bag is None: bag = []" },
            { front: "Canteen: box=[]. add('apple'), then add('bun') gives?", back: "['apple', 'bun']. One kept list." },
            { front: "Why does b[0].append(9) show in a after b = a.copy()?", back: "copy() makes a new outer list only. a[0] and b[0] are the same inner list." },
            { front: "Why do all lambdas from a for loop give the last value?", back: "They read the loop name when called, not when made. Use lambda i=i: i to freeze it." },
            { front: "True or false: use is to compare two numbers?", back: "False. Use ==." },
            { front: "True or false: a tuple's contents can never change?", back: "False. A list inside it can change." },
            { front: "What does print(round(0.5), round(1.5), round(2.5)) show?", back: "0 2 2. An exact half goes to the even neighbour." },
          ]}
        />
        <Connections
          items={[
            { href: "/python/names-and-objects", title: "Names and objects", why: "The labels and things behind every trap here." },
            { href: "/python/functions-closures-decorators", title: "Functions and closures", why: "Why a function reads a name late." },
            { href: "/python/data-structures", title: "Data structures", why: "Which types can change." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Defaults run once", body: "Use None and build inside." },
            { title: "Closures capture variables", body: "A closure (a function that uses an outside name) looks it up when called. Freeze it with i=i or functools.partial." },
            { title: "Copies are shallow by default", body: "Use deepcopy when you need your own." },
            { title: "is is identity", body: "Use == for values, is for None and special markers. Small-number reuse is an inner detail." },
            { title: "Never resize while looping", body: "Loop over a copy or build a new list. += reads, changes, then stores." },
          ]}
        />
      </Section>

      <Section id="interview" title="Interview questions">
        <InterviewQuestions
          items={[
            {
              level: "Easy",
              q: "Why is def f(x, acc=[]) a bug?",
              a: (
                <>
                  <strong>In short:</strong> all calls share one list. It is built once, when <code>def</code> runs, and kept on the function. So every
                  call that leaves out <code>acc</code> changes the same list. Use <code>acc=None</code> and make the list inside.
                </>
              ),
            },
            {
              level: "Easy",
              q: "What is the difference between is and ==?",
              a: (
                <>
                  <strong>In short:</strong> one asks about value, the other about sameness. <code>==</code> compares values, using the class&apos;s{" "}
                  <code>__eq__</code> method. <code>is</code> checks that both are one object. Use <code>is</code> for <code>None</code> and special
                  markers, and <code>==</code> for the rest.
                </>
              ),
            },
            {
              level: "Medium",
              q: "What does [lambda: i for i in range(3)] give when you call each function?",
              a: (
                <>
                  <strong>In short:</strong> all three give 2. A <code>lambda</code> is a small function without a name. These read the name{" "}
                  <code>i</code> when called, and it holds 2 after the loop. <code>lambda i=i: i</code> saves the value when the function is made.
                </>
              ),
            },
            {
              level: "Medium",
              q: "How do you copy a nested list, and what does a.copy() miss?",
              a: (
                <>
                  <strong>In short:</strong> use <code>copy.deepcopy(a)</code>. <code>a.copy()</code> copies only the outer list. The inner lists stay
                  shared, so changing one shows through both.
                </>
              ),
            },
            {
              level: "Hard",
              q: "t = ([1], 2); t[0] += [3] raises TypeError. Is t changed?",
              a: (
                <>
                  <strong>In short:</strong> yes, <code>t</code> becomes <code>([1, 3], 2)</code>. First <code>+=</code> changes the list where it is.
                  Then it tries to store the list back into the tuple, which fails. <code>t[0].extend([3])</code> adds the items without that error.
                </>
              ),
            },
            {
              level: "Hard",
              q: "Why does removing items from a list inside a for loop skip elements, and what do dicts do instead?",
              a: (
                <>
                  <strong>In short:</strong> the list moves under the loop&apos;s feet. The loop counts positions, and removing shifts later items left.
                  So one gets skipped. Dicts and sets notice a change of size and raise <code>RuntimeError</code>. Loop over a copy, or build a new
                  collection.
                </>
              ),
            },
          ]}
        />
      </Section>
    </>
  );
}
