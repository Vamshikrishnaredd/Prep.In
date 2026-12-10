import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { CopyDiagram, IsExplorer, MutableDefaultCalls, PredictGame } from "./widgets/python-gotchas";

export default function Lesson() {
  return (
    <>
      <Lead>
        Interviewers love a handful of Python snippets that look obvious and are not. Every one of them comes down to the same
        model: names point at objects, and some objects can be changed in place. Predict first, then see exactly what happens.
      </Lead>

      <Section id="game" title="Predict the output" eyebrow="Warm-up">
        <p>
          Eight classic traps. Commit to an answer before the reveal, then step through the frames: the coloured chips show which
          names share an object.
        </p>
        <PredictGame />
        <Callout kind="tip" title="A habit that fixes most of these">
          Ask two questions of every line: which object does this name point at, and does this operation mutate that object or
          rebind the name to a new one?
        </Callout>
      </Section>

      <Section id="mutable-defaults" title="Defaults are evaluated once" eyebrow="Functions">
        <p>
          The expression after <code>=</code> in a parameter list runs when <code>def</code> executes, not on each call. A mutable
          default therefore becomes shared state that survives between calls.
        </p>
        <MutableDefaultCalls />
        <CodeBlock
          lang="python"
          title="The standard fix"
          code={`def add(x, bag=None):
    if bag is None:
        bag = []
    bag.append(x)
    return bag`}
        />
        <QuickCheck
          question="Which default is safe to write directly in the signature?"
          options={["bag=[]", "seen=set()", "limit=10", "cache={}"]}
          answer={2}
          explanation="Ints are immutable, so sharing one is harmless. Lists, sets and dicts are mutable and get shared across calls."
        />
      </Section>

      <Section id="copies" title="Aliases, shallow copies, deep copies" eyebrow="Objects">
        <p>
          <code>b = a</code> makes a second name for one list. <code>a.copy()</code>, <code>a[:]</code>, <code>list(a)</code> and{" "}
          <code>copy.copy(a)</code> make a new outer list holding the same inner objects. Only <code>copy.deepcopy</code> clones
          the whole tree.
        </p>
        <CopyDiagram />
        <Callout kind="pitfall" title="[[0] * 3] * 3 is the same trap">
          <code>[[0] * 3] * 3</code> repeats a reference to one inner list three times. Build grids with a comprehension:{" "}
          <code>[[0] * 3 for _ in range(3)]</code>.
        </Callout>
        <QuickCheck
          question="After b = a.copy() on a list of lists, which statement changes a?"
          options={["b.append([1])", "b[0].append(1)", "b = []", "b.sort()"]}
          answer={1}
          explanation="b[0] is the same inner list as a[0]. The other options only touch b's own outer list or rebind the name."
        />
      </Section>

      <Section id="identity" title="Identity versus equality" eyebrow="Operators">
        <p>
          <code>==</code> asks whether two objects have equal values. <code>is</code> asks whether they are the very same object.
          Small-int and string interning make <code>is</code> look like it works, until it does not.
        </p>
        <IsExplorer />
        <CompareTable
          head={["Check", "Use", "Why"]}
          rows={[
            ["Value equality", <code key="a">==</code>, "Works for any type, respects __eq__"],
            ["None, True, False", <code key="b">is</code>, "They are singletons, and == can be overloaded"],
            ["Same object?", <code key="c">is</code>, "Aliasing checks, sentinels"],
          ]}
        />
      </Section>

      <Section id="more-traps" title="Smaller traps worth knowing" eyebrow="Rapid fire">
        <p>
          Late binding, mutating while iterating, chained comparisons, banker&apos;s rounding and the tuple that both raises and
          mutates are all in the game above. Two more that come up often:
        </p>
        <CodeBlock
          lang="python"
          title="Float comparison and rounding"
          code={`import math
0.1 + 0.2 == 0.3            # False
math.isclose(0.1 + 0.2, 0.3)  # True
round(2.675, 2)              # 2.67, since 2.675 is stored slightly below`}
          output={`False
True
2.67`}
        />
        <Callout kind="note" title="Pandas rounds the same way">
          NumPy and pandas also round half to even, so <code>np.round(2.5)</code> is <code>2.0</code>.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Defaults run once", body: "A mutable default is shared by every call. Use None and build inside." },
            { title: "Closures capture variables", body: "Lookup happens at call time. Freeze the value with i=i or functools.partial." },
            { title: "Copies are shallow by default", body: "Inner objects are shared. deepcopy when you need independence." },
            { title: "is is identity", body: "Use == for values, is only for None and sentinels. Small-int caching is an implementation detail." },
            { title: "Never resize while iterating", body: "Iterate a copy or build a new list. Augmented assignment is read, mutate, store." },
          ]}
        />
      </Section>

      <Section id="interview" title="Interview questions">
        <InterviewQuestions
          items={[
            { level: "Easy", q: "Why is def f(x, acc=[]) a bug?", a: "The default list is created once at definition time and stored on the function, so every call that omits acc mutates the same list. Use acc=None and create the list inside." },
            { level: "Easy", q: "What is the difference between is and ==?", a: "== compares values through __eq__; is compares object identity. Use is for None and sentinels, == for everything else." },
            { level: "Medium", q: "What does [lambda: i for i in range(3)] give when you call each function?", a: "All three return 2. The lambdas close over the variable i, which holds 2 after the loop. lambda i=i: i binds the value at creation." },
            { level: "Medium", q: "How do you copy a nested list, and what does a.copy() miss?", a: "copy.deepcopy(a). a.copy() only copies the outer list, so inner lists are shared and mutating one shows through both." },
            { level: "Hard", q: "t = ([1], 2); t[0] += [3] raises TypeError. Is t changed?", a: "Yes, t becomes ([1, 3], 2). The in-place add mutates the list, then storing the result back into the tuple fails. t[0].extend([3]) avoids the error." },
            { level: "Hard", q: "Why does removing items from a list inside a for loop skip elements, and what do dicts do instead?", a: "The list iterator tracks an index, and removal shifts later elements left, so one is skipped. Dicts and sets detect a size change and raise RuntimeError. Iterate over a copy or build a new collection." },
          ]}
        />
      </Section>
    </>
  );
}
