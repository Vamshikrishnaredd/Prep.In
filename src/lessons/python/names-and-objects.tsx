import { Visualizer } from "@/components/visualizer/visualizer";
import { namesAndObjectsExamples } from "@/content/python/names-and-objects";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";

/** Two name labels, both pointing at one sheet of paper. */
function TwoLabelsPicture() {
  return (
    <svg viewBox="0 0 240 140" className="h-auto w-full max-w-sm" role="img" aria-label="Two name labels, asha and ben, with arrows to one sheet of paper that says milk and eggs">
      <g fill="#eef2ff" stroke="#4f46e5" strokeWidth={1.5}>
        <rect x={12} y={20} width={58} height={28} rx={6} />
        <rect x={12} y={74} width={58} height={28} rx={6} />
      </g>
      <rect x={150} y={16} width={74} height={90} rx={4} fill="#fffbeb" stroke="#d97706" />
      <path d="M70 34L144 52M70 88L144 70" stroke="#4f46e5" strokeWidth={2} />
      <path d="M150 54l-10 2 3-9zM150 68l-7 7-3-9z" fill="#4f46e5" />
      <text x={41} y={38} fontSize={12} textAnchor="middle" fill="#3730a3">asha</text>
      <text x={41} y={92} fontSize={12} textAnchor="middle" fill="#3730a3">ben</text>
      <text x={187} y={55} fontSize={13} textAnchor="middle" fill="#18181b">milk</text>
      <text x={187} y={78} fontSize={13} textAnchor="middle" fill="#18181b">eggs</text>
      <text x={120} y={130} fontSize={11} textAnchor="middle" fill="#52525b">two names, one paper</text>
    </svg>
  );
}

export default function NamesAndObjects() {
  return (
    <>
      <Lead>
        <p>
          Asha writes a shopping list and sticks it on the fridge. Ben says, “I use the same list,” and adds eggs. When Asha looks, will she see the
          eggs?
        </p>
        <p>
          Yes, there is only one paper. In Python, a <strong>variable</strong> is a label stuck on a thing, not a box. This explains most “why did my
          list change?” bugs.
        </p>
      </Lead>

      <BigIdea
        hook="A name is a label on a thing. Two labels can be on the same thing."
        because="The line b = a does not copy anything. It sticks a second label on the thing that a already labels."
      >
        <TwoLabelsPicture />
      </BigIdea>

      <Section id="by-hand" title="One shopping list, two people" eyebrow="Start here">
        <QuickCheck
          kind="predict"
          question="Asha writes “milk”. Ben shares her paper and adds “eggs”. Then Ben takes a new paper and writes “bread”. What does Asha's paper say now?"
          options={["milk", "milk, eggs", "bread", "milk, eggs, bread"]}
          answer={1}
          explanation="milk, eggs. The eggs went onto the shared paper. The bread went onto a new paper that only Ben uses."
        />
        <CompareTable
          head={["What happens", "Asha sees", "Ben sees"]}
          rows={[
            ["Ben shares it", "milk", "milk"],
            ["Ben adds eggs", "milk, eggs", "milk, eggs"],
            ["Ben: new paper", "milk, eggs", "bread"],
          ]}
        />
        <p>Now change the story. Ben first copies the “milk, eggs” paper and adds rice to the copy. Asha&apos;s still says milk, eggs.</p>
        <p>
          In Python, the name <code>a</code> is Asha&apos;s label and <code>b</code> is Ben&apos;s. Square brackets make a{" "}
          <strong>list</strong>: things kept in order. <code>b.append(&quot;eggs&quot;)</code> means “add eggs to the end of b&apos;s list”.
        </p>
        <CodeBlock
          title="One paper, then a new paper"
          code={`a = ["milk"]
b = a                 # a second label, no copy
b.append("eggs")      # write on the paper
print(a)
print(a is b)         # the same paper?

b = ["bread"]         # move Ben's label
print(a)
print(b)`}
          output={`['milk', 'eggs']
True
['milk', 'eggs']
['bread']`}
        />
        <p>
          <strong>In words:</strong> one list, <code>[&quot;milk&quot;]</code>, gets the labels <code>a</code> and <code>b</code>. It gains eggs, so{" "}
          <code>a</code> shows them too. Then <code>b</code> moves to a new list with bread. <code>a</code> stays where it was.
        </p>
        <p>
          The next code is the copy story. <code>a.copy()</code> makes a new list with the same items.
        </p>
        <CodeBlock
          title="Copy first, then write"
          code={`a = ["milk", "eggs"]
b = a.copy()          # a new paper, same words
print(a == b)         # same words?
print(a is b)         # same paper?

b.append("rice")
print(a)
print(b)`}
          output={`True
False
['milk', 'eggs']
['milk', 'eggs', 'rice']`}
        />
        <p>
          <strong>In words:</strong> the two lists are equal (<code>==</code>) but separate, so rice goes only into <code>b</code>.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A label such as a or b", "variable, or name"],
            ["The paper", "object: the thing itself, in memory"],
            ["The label pointing at the paper", "reference"],
            ["Writing on the paper", "mutation: changing the object"],
            ["Moving a label to another paper", "rebinding"],
            ["Two labels on one paper", "alias"],
            ["Same paper?", <code key="is">is</code>],
            ["Same words?", <code key="eq">==</code>],
          ]}
        />
        <p>
          <code>a.copy()</code>, <code>list(a)</code> and <code>a[:]</code> all make a new list. But only the outer list is new. If it holds other
          lists, both copies still share those inner lists. This is a <strong>shallow copy</strong>. A <strong>deep copy</strong>, <code>copy.deepcopy(a)</code>, copies the inner objects too.
          (First write <code>import copy</code>.)
        </p>
      </Section>

      <Section id="visualizer" title="Step through the code" eyebrow="See it">
        <p>
          Pick an example, guess the output, then press <strong>Next</strong> (or ← →). Watch the arrows. Orange marks what changed.
        </p>
        <div className="my-6">
          <Visualizer examples={namesAndObjectsExamples} />
        </div>
      </Section>

      <Section id="mutation-vs-rebinding" title="Change the thing, or move the label?" eyebrow="The one rule">
        <p>“Changing a variable” can mean two things.</p>
        <ul>
          <li>
            <strong>Rebinding</strong> moves one name to another object. <code>x = ...</code> does this. Other names are not affected.
          </li>
          <li>
            <strong>Mutation</strong> changes the object itself. Every name on that object sees the change.
          </li>
        </ul>
        <p>
          Here are common mutations of a list <code>lst</code>. <code>lst.append(v)</code> adds <code>v</code> at the end. <code>lst[i] = v</code>{" "}
          replaces the item at position <code>i</code>, counting from 0. <code>lst += [v]</code> also adds to the end. For a <strong>dict</strong> (a
          lookup table) called <code>d</code>, <code>d[k] = v</code> stores <code>v</code> under the key <code>k</code>.
        </p>
        <p>
          The next code compares two lookalikes: <code>b + [3]</code> makes a new list, and <code>b += [3]</code> grows the old one.
        </p>
        <CodeBlock
          title="Same-looking code, different results"
          code={`a = [1, 2]
b = a
b = b + [3]    # builds a NEW list, moves b only
print(a, b)

a = [1, 2]
b = a
b += [3]       # changes the shared list
print(a, b)`}
          highlightLines={[3, 8]}
          output={`[1, 2] [1, 2, 3]
[1, 2, 3] [1, 2, 3]`}
        />
        <p>
          <strong>In words:</strong> first, only <code>b</code> gets the 3, on a new list. Second, the 3 goes into the shared list.
        </p>
        <p>
          Some objects can be changed, like lists, dicts and sets (bags with no repeats). They are <strong>mutable</strong>. Others can never be
          changed: <code>int</code> (whole number), <code>float</code> (decimal number), <code>str</code> (text), <code>tuple</code> and{" "}
          <code>frozenset</code> (a set that is locked). They are <strong>immutable</strong>. For them, <code>y += 1</code> makes a new object and
          moves <code>y</code> to it.
        </p>
        <p>
          A <strong>tuple</strong> is a list that cannot change, written with round brackets. In <code>t = (1, [2, 3])</code>, the item{" "}
          <code>t[1]</code> is the inner list.
        </p>
        <QuickCheck
          question={
            <>
              After <code>t = (1, [2, 3])</code> and <code>t[1].append(4)</code>, what is <code>t</code>?
            </>
          }
          options={["TypeError: tuples are immutable", "(1, [2, 3, 4])", "(1, [2, 3])", "(1, [2, 3], 4)"]}
          answer={1}
          explanation={
            <>
              The tuple cannot swap its items, but the list inside can still grow. <code>t[1] += [4]</code> grows it too, and then raises{" "}
              <code>TypeError</code> (an error).
            </>
          }
        />
      </Section>

      <Section id="identity" title="is and ==: same thing, or same value?" eyebrow="Identity">
        <p>
          <code>a == b</code> asks whether two objects have equal values. <code>a is b</code> asks whether they are one and the same object. Two
          separate lists <code>[1]</code> and <code>[1]</code> are equal, but they are not the same object.
        </p>
        <p>
          Numbers can surprise you here. <strong>CPython</strong>, the usual Python program, keeps one ready-made object for each whole number from −5
          to 256. The next code makes numbers from text with <code>int(&quot;...&quot;)</code> and then compares them.
        </p>
        <CodeBlock
          title="Equal value, maybe not the same object"
          code={`x = 256
y = int("256")
print(x is y)        # CPython reuses small ints

x = 1000
y = int("1000")
print(x is y)        # two separate int objects
print(x == y)        # same value

print(None is None)  # there is only one None`}
          output={`True
False
True
True`}
        />
        <p>
          <strong>In words:</strong> the 256s are one object. The 1000s are equal but separate. <code>None</code> means “no value”.
        </p>
        <Trap
          title="“is works for comparing numbers and text”"
          wrong={
            <p>
              <code>if total is 1000:</code>
            </p>
          }
          right={
            <p>
              <code>if total == 1000:</code>
            </p>
          }
          why="Whether two equal numbers or strings share one object is an inner choice of Python. So is can seem to work in tests and then fail in real use."
        />
        <p>
          Keep <code>is</code> for <code>None</code>, <code>True</code>, <code>False</code> and <strong>sentinel</strong> objects: one-of-a-kind markers
          you make yourself.
        </p>
        <Callout kind="note" title="Going deeper: the names of these tricks">
          <p>
            Reusing small numbers is <strong>small-int caching</strong>. Reusing some strings is <strong>string interning</strong>. <code>==</code>{" "}
            runs a method called <code>__eq__</code>. <code>id(a)</code> gives an object&apos;s identity number.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "What does b = a do?", back: "It puts a second name on the same object. Nothing is copied." },
            { front: "How do you make a separate copy of a list a?", back: "a.copy(), list(a) or a[:]\nThese are shallow: inner lists are still shared." },
            { front: "is or ==: which asks what?", back: "== asks: equal values?\nis asks: one and the same object?" },
            { front: "Why does a show eggs after b = a; b.append(\"eggs\")?", back: "There is only one list with two names on it. append changes that list." },
            { front: "Why does x stay 10 after y = x; y += 1?", back: "An int cannot change. Python makes 11 and moves only y to it." },
            { front: "Does b += [3] always leave a alone after b = a?", back: "No. For a list it changes the shared list. b = b + [3] is the one that leaves a alone." },
            { front: "A tuple holds a list. Can that list still grow?", back: "Yes. The tuple cannot swap its items, but a list inside it is still mutable." },
            { front: "a = [\"milk\"]; b = a; b.append(\"eggs\"); b = [\"bread\"]. What is a?", back: "['milk', 'eggs']\nThe eggs went into the shared list. The bread list belongs to b only." },
          ]}
        />
        <Connections
          items={[
            { href: "/python/python-gotchas", title: "Python gotchas", why: "Shared objects come back as surprising bugs." },
            { href: "/python/data-structures", title: "Data structures", why: "Lists, tuples, sets and dicts: which can change, and what each is good at." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Variables are names, not boxes", body: "The = sign points a name at an object. It never copies." },
            { title: "Mutation vs rebinding", body: "Changing the object shows through all its names. x = ... moves only one name." },
            { title: "Immutable types cannot change", body: "int, float, str, tuple, frozenset: a “change” gives you a new object." },
            { title: "Copy on purpose", body: "lst.copy(), list(lst) and lst[:] copy the outer list only. copy.deepcopy copies the inner objects too." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does b = a do when a is a list?",
            a: (
              <p>
                <strong>In short:</strong> both names now point at one list. No copy is made. So <code>b.append(4)</code> is visible through{" "}
                <code>a</code>. For a separate copy, use <code>a.copy()</code>, <code>list(a)</code> or <code>a[:]</code>.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why does x stay 10 after y = x; y += 1?",
            a: (
              <p>
                <strong>In short:</strong> a number cannot be changed. An int is immutable, so <code>y += 1</code> gets the object 11 and rebinds{" "}
                <code>y</code>. <code>x</code> still points at 10.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is Python pass-by-value or pass-by-reference?",
            a: (
              <p>
                <strong>In short:</strong> neither exactly. The function gets one more name for your object. This is called{" "}
                <strong>pass-by-object-reference</strong>, or call by sharing. If the function mutates the object, you see it. If it rebinds its own
                name, you do not.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What's wrong with grid = [[0] * 3] * 3?",
            a: (
              <p>
                <strong>In short:</strong> all three rows are one list. The outer <code>* 3</code> repeats a reference to one inner list, so setting
                one cell changes every row. Use <code>[[0] * 3 for _ in range(3)]</code>. It builds a new row each of the 3 times.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When is a += b different from a = a + b?",
            a: (
              <p>
                <strong>In short:</strong> when <code>a</code> can be changed, like a list. There, <code>+=</code> calls <code>__iadd__</code> and
                changes the list in place, so other names see it. <code>a = a + b</code> builds a new list and rebinds only <code>a</code>. For
                immutable types, neither one changes the old object.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What's the difference between a shallow copy and a deep copy?",
            a: (
              <p>
                <strong>In short:</strong> shallow copies one level, deep copies all levels. A shallow copy (<code>copy.copy</code>,{" "}
                <code>list(x)</code>) makes a new outer container that points at the same inner objects. So changing an inner list through the copy also
                changes the original. <code>copy.deepcopy</code> copies the inner mutable objects too. It remembers what it has copied, so a list that
                contains itself does not loop forever.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
