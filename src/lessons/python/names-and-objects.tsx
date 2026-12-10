import { Visualizer } from "@/components/visualizer/visualizer";
import { namesAndObjectsExamples } from "@/content/python/names-and-objects";
import { Callout, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";

export default function NamesAndObjects() {
  return (
    <>
      <Lead>
        <p>
          In Python, a variable doesn&apos;t hold a value. It&apos;s a <strong>name pointing at an object</strong>. Most &quot;why did my list
          change?&quot; bugs, and plenty of interview questions, come down to this one idea. Step through each example below and watch the
          arrows move.
        </p>
      </Lead>

      <Section id="visualizer" title="Step through the code" eyebrow="See it">
        <p>
          Pick an example, then press <strong>Next</strong> (or use the ← → keys). The left column is the code, the right column is memory:
          names on the left, objects on the right, arrows for references. Orange means &quot;just changed&quot;.
        </p>
        <div className="my-6">
          <Visualizer examples={namesAndObjectsExamples} />
        </div>
      </Section>

      <Section id="mutation-vs-rebinding" title="Mutation vs rebinding" eyebrow="The one rule">
        <p>
          Every line of Python that &quot;changes a variable&quot; does one of two very different things. <strong>Rebinding</strong> (<code>x = ...</code>)
          moves one name to a different object and affects nothing else. <strong>Mutation</strong> (<code>lst.append</code>, <code>lst[i] = v</code>,{" "}
          <code>d[k] = v</code>, <code>lst += [...]</code>) changes the object itself, so every name pointing at it sees the change.
        </p>
        <CodeBlock
          title="Same-looking code, different results"
          code={`a = [1, 2]
b = a
b = b + [3]   # builds a NEW list, rebinds b only
print(a)      # [1, 2]

a = [1, 2]
b = a
b += [3]      # list.__iadd__ mutates in place
print(a)      # [1, 2, 3]`}
          highlightLines={[3, 9]}
        />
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
              The tuple can&apos;t change which objects it holds, but the list inside it is still mutable. The tuple&apos;s slot points at the same list,
              and that list grew. (Doing <code>t[1] += [4]</code> mutates the list <em>and then</em> raises TypeError on the tuple assignment.)
            </>
          }
        />
      </Section>

      <Section id="identity" title="is vs ==, and why small ints surprise you" eyebrow="Identity">
        <p>
          <code>a == b</code> asks whether two objects have equal <em>values</em> (it calls <code>__eq__</code>). <code>a is b</code> asks whether they are the{" "}
          <em>same object</em> (same <code>id</code>). Two separate lists <code>[1]</code> and <code>[1]</code> are equal but not identical.
        </p>
        <CodeBlock
          code={`x = 256; y = 256
x is y          # True  - CPython caches small ints (-5..256)
x = 1000; y = int("1000")
x is y          # False - two different int objects
x == y          # True  - same value
None is None    # True  - use 'is' only for singletons like None`}
        />
        <Callout kind="pitfall">
          <p>
            Never use <code>is</code> to compare numbers or strings. Small-int caching and string interning are implementation details, so{" "}
            <code>is</code> can appear to work in tests and then fail in production. Use <code>is</code> only for <code>None</code>, <code>True</code>/
            <code>False</code> and sentinel objects.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Variables are names, not boxes", body: "Assignment points a name at an object. It never copies." },
            { title: "Mutation vs rebinding", body: "Mutating changes the object for every name sharing it; = moves just one name." },
            { title: "Immutable types can't change", body: "int, float, str, tuple, frozenset: every 'change' builds a new object." },
            { title: "Copy on purpose", body: "lst.copy(), list(lst), lst[:] give a shallow copy; copy.deepcopy copies nested objects too." },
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
                It binds <code>b</code> to the same list object. No copy is made, so mutating through <code>b</code> (e.g. <code>b.append(4)</code>) is
                visible through <code>a</code>. For an independent copy use <code>a.copy()</code>, <code>list(a)</code> or <code>a[:]</code>.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why does x stay 10 after y = x; y += 1?",
            a: <p>ints are immutable. <code>y += 1</code> can&apos;t change 10 in place, so Python creates 11 and rebinds y. x still points at 10.</p>,
          },
          {
            level: "Medium",
            q: "Is Python pass-by-value or pass-by-reference?",
            a: (
              <p>
                Neither exactly: it&apos;s <strong>pass-by-object-reference</strong> (call by sharing). The parameter is a new name bound to the caller&apos;s
                object. Mutating that object is visible to the caller; rebinding the parameter inside the function is not.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What's wrong with grid = [[0] * 3] * 3?",
            a: (
              <p>
                The outer <code>* 3</code> repeats a reference to one inner list, so all rows are the same object and setting one cell changes every
                row. Use <code>[[0] * 3 for _ in range(3)]</code> to build a fresh row each time.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When is a += b different from a = a + b?",
            a: (
              <p>
                For mutable types like list, <code>+=</code> calls <code>__iadd__</code> and mutates in place, so other names sharing the list see the
                change. <code>a = a + b</code> builds a new list and rebinds only <code>a</code>. For immutable types both create a new object.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What's the difference between a shallow copy and a deep copy?",
            a: (
              <p>
                A shallow copy (<code>copy.copy</code>, <code>list(x)</code>) makes a new outer container whose slots point at the <em>same</em> inner
                objects. A deep copy (<code>copy.deepcopy</code>) recursively copies the inner objects too (and handles cycles with a memo dict). With
                nested lists, mutating an inner list through a shallow copy still affects the original.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
