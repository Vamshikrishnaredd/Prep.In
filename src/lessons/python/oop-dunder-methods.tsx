import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { AttributeLookup, HashContract, MroLab, OperatorDispatch } from "./widgets/oop-dunder-methods";

export default function Lesson() {
  return (
    <>
      <Lead>
        Python classes are less magical than they look: an object is a dict, a class is another dict, and <code>obj.attr</code> is a search through a
        chain of dicts. Operators are the same trick: <code>a + b</code> is just a polite request to <code>a.__add__(b)</code>. Know those two
        mechanisms and most &quot;why did Python do that?&quot; interview questions answer themselves.
      </Lead>

      <Section id="lookup" title="Attribute lookup is a dict search" eyebrow="Basics">
        <p>
          Reading <code>obj.name</code> looks in <code>obj.__dict__</code> first, then in <code>type(obj).__dict__</code>, then in each base class in{" "}
          <code>type(obj).__mro__</code> order, stopping at the first hit. Writing <code>obj.name = v</code> always lands in the instance dict. That
          asymmetry (read walks up, write stays local) is behind the classic shared-list bug.
        </p>
        <AttributeLookup />
        <Callout kind="pitfall" title="A class-level list is shared by every instance">
          <code>tricks = []</code> in the class body creates one list. <code>rex.tricks.append(...)</code> reads the attribute (finds the class list)
          and mutates it, so <code>fido.tricks</code> changes too. <code>rex.tricks = [...]</code> is an assignment, so it creates an instance
          attribute instead. Put mutable defaults in <code>__init__</code>.
        </Callout>
        <QuickCheck
          question={
            <>
              <code>class A: n = 0</code>, then <code>a, b = A(), A()</code>, then <code>a.n += 1</code>. What are <code>a.n</code>, <code>b.n</code> and{" "}
              <code>A.n</code>?
            </>
          }
          options={[<span key="0">1, 1, 1</span>, <span key="1">1, 0, 0</span>, <span key="2">1, 0, 1</span>, <span key="3">AttributeError</span>]}
          answer={1}
          explanation="a.n += 1 is a.n = a.n + 1: it reads the class value 0, then assigns 1 to the instance dict of a. b and the class still see 0. (For a mutable class attribute, += on a list would instead mutate in place, then also rebind on the instance.)"
        />
        <Callout kind="note" title="Functions are descriptors">
          A function in a class dict has a <code>__get__</code> method, so <code>obj.method</code> returns a bound method with <code>self</code>{" "}
          pre-filled. <code>property</code> goes further and defines <code>__set__</code> too (a data descriptor), which is why it beats the
          instance dict. Priority: data descriptors on the type, then instance dict, then non-data descriptors and plain class attributes.
        </Callout>
      </Section>

      <Section id="mro" title="Inheritance, MRO and super()" eyebrow="Intermediate">
        <p>
          With multiple inheritance the &quot;chain&quot; is a single list, <code>Cls.__mro__</code>, computed at class creation by the{" "}
          <strong>C3 linearization</strong>. The rules: children before parents, the base order you wrote is preserved, and each class appears
          exactly once. Step through the merge, and try the impossible hierarchy.
        </p>
        <MroLab />
        <p>
          <code>super()</code> does <em>not</em> mean &quot;my parent&quot;. <code>super().f()</code> inside class <code>K</code> means &quot;the next
          class after <code>K</code> in <code>type(self).__mro__</code>&quot;. That is why cooperative multiple inheritance works when every class calls{" "}
          <code>super()</code>.
        </p>
        <CodeBlock
          title="cooperative super() in a diamond"
          code={[
            "class A:",
            "    def hi(self): print('A')",
            "class B(A):",
            "    def hi(self): print('B'); super().hi()",
            "class C(A):",
            "    def hi(self): print('C'); super().hi()",
            "class D(B, C):",
            "    def hi(self): print('D'); super().hi()",
            "",
            "D().hi()",
          ].join("\n")}
          output={"D\nB\nC\nA"}
        />
        <QuickCheck
          question={
            <>
              In the diamond above, <code>B.hi</code> calls <code>super().hi()</code>. Which method runs next when the object is a <code>D</code>?
            </>
          }
          options={[<span key="0">A.hi, because A is B&apos;s parent</span>, <span key="1">C.hi, the next class in D.__mro__</span>, <span key="2">Nothing; B has no super</span>]}
          answer={1}
          explanation="super() consults type(self).__mro__ = (D, B, C, A, object). The class after B is C, even though C is not a base of B. If B were called on a plain B() instance, the next would be A."
        />
      </Section>

      <Section id="dunders" title="Operators are dunder calls" eyebrow="Intermediate">
        <p>
          Operators, <code>len()</code>, <code>print()</code>, indexing and <code>with</code> all dispatch to special methods looked up on the{" "}
          <em>type</em>, not the instance. For binary operators there is a protocol: try <code>a.__op__(b)</code>; if it returns{" "}
          <code>NotImplemented</code>, try <code>b.__rop__(a)</code>; if that also declines, raise <code>TypeError</code>. Experiment with real
          combinations, including a custom <code>Vec</code>.
        </p>
        <OperatorDispatch />
        <Callout kind="pitfall" title="return NotImplemented, do not raise">
          Raising <code>TypeError</code> inside <code>__add__</code> kills the protocol: the other operand never gets its turn. Return the singleton{" "}
          <code>NotImplemented</code> (not the exception, and not <code>NotImplementedError</code>). Also, <code>__eq__</code> returning{" "}
          <code>NotImplemented</code> on both sides quietly degrades to identity, giving <code>False</code> rather than an error.
        </Callout>
        <SubHeading>Which dunder for which job</SubHeading>
        <CompareTable
          head={["You want", "Define", "Notes"]}
          rows={[
            [<code key="0">repr(x)</code>, <code key="1">__repr__</code>, "Unambiguous, for developers. print and f-strings use __str__, which falls back to __repr__."],
            [<code key="2">x == y, x != y</code>, <code key="3">__eq__</code>, "__ne__ defaults to the inverse of __eq__."],
            [<code key="4">x &lt; y, sorted()</code>, <code key="5">__lt__</code>, "sorted and min/max only need __lt__; functools.total_ordering fills in the rest."],
            [<code key="6">len(x), bool(x)</code>, <code key="7">__len__</code>, "bool falls back to __len__ != 0 when __bool__ is absent."],
            [<code key="8">for v in x, x[i]</code>, <><code>__iter__</code>, <code>__getitem__</code></>, "Iteration protocol: __iter__ returns an iterator with __next__."],
            [<code key="9">with x:</code>, <><code>__enter__</code>, <code>__exit__</code></>, "__exit__ gets exception info; returning True swallows it."],
            [<code key="10">d[x], set members</code>, <code key="11">__hash__</code>, "Must agree with __eq__; see below."],
          ]}
        />
      </Section>

      <Section id="eq-hash" title="__eq__, __hash__ and dataclasses" eyebrow="Advanced">
        <p>
          The contract: <strong>if <code>a == b</code> then <code>hash(a) == hash(b)</code></strong>, and an object&apos;s hash must not change while
          it lives in a set or a dict key. Defining <code>__eq__</code> without <code>__hash__</code> makes the class unhashable (<code>__hash__</code>{" "}
          is set to <code>None</code>), which is Python protecting you.
        </p>
        <HashContract />
        <CodeBlock
          title="what @dataclass writes for you"
          code={[
            "from dataclasses import dataclass, field",
            "",
            "@dataclass(frozen=True, order=True)",
            "class Point:",
            "    x: int",
            "    y: int",
            "    tags: list = field(default_factory=list, compare=False, hash=False)",
            "",
            "p = Point(1, 2)",
            "print(p)                       # __repr__ generated",
            "print(p == Point(1, 2))        # __eq__ compares fields as tuples",
            "print(p < Point(1, 3))         # order=True adds __lt__ and friends",
            "print(len({p, Point(1, 2)}))   # frozen + eq => __hash__ generated",
          ].join("\n")}
          output={"Point(x=1, y=2, tags=[])\nTrue\nTrue\n1"}
        />
        <Callout kind="tip" title="Dataclass rules interviewers love">
          <code>@dataclass</code> generates <code>__init__</code>, <code>__repr__</code> and <code>__eq__</code>. A mutable default like{" "}
          <code>tags: list = []</code> raises <code>ValueError</code>; use <code>field(default_factory=list)</code>. With <code>eq=True</code> and not
          frozen, <code>__hash__</code> is set to <code>None</code>; <code>frozen=True</code> restores a field-based hash.
        </Callout>
        <QuickCheck
          question="A class defines __eq__ comparing two fields but no __hash__. What happens on hash(obj) or set([obj])?"
          options={[
            "It falls back to the identity-based hash",
            "TypeError: unhashable type",
            "It hashes the two fields automatically",
            "The two objects compare as unequal always",
          ]}
          answer={1}
          explanation="Defining __eq__ in a class body implicitly sets __hash__ = None. Hashing then raises TypeError. Add a matching __hash__, or use @dataclass(frozen=True)."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Lookup order", body: "obj.attr: data descriptors on the type, then instance __dict__, then the class and its bases in MRO order. Assignment writes to the instance." },
            { title: "Shared class state", body: "Mutable class attributes are shared; mutate through any instance and everyone sees it. Create per-instance state in __init__." },
            { title: "MRO and super()", body: "C3 gives children-before-parents with your base order preserved. super() means the next class in type(self).__mro__, not the parent." },
            { title: "Binary operator protocol", body: "a.__op__(b), then b.__rop__(a), return NotImplemented to decline, TypeError if both do. == falls back to identity." },
            { title: "Equality and hashing", body: "Equal objects need equal hashes; hash must stay stable while stored. __eq__ alone makes a class unhashable; frozen dataclasses give both." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between __str__ and __repr__?",
            a: "__repr__ is the unambiguous developer representation (ideally eval-able, like Point(x=1, y=2)); __str__ is the readable one used by print() and format(). If only __repr__ is defined, str() falls back to it, but not the other way around. Containers always use repr for their elements.",
          },
          {
            level: "Easy",
            q: "Why is a list defined at class level a bug magnet?",
            a: "The class body runs once, creating one list stored on the class. Every instance reads it through the lookup chain, so append from any instance mutates the shared object. Assigning self.items = [] in __init__ creates a separate list per instance. Same reason a function default of [] is shared across calls.",
          },
          {
            level: "Medium",
            q: "Explain how Python resolves obj.x, including inheritance.",
            a: "It looks for x on type(obj) via the MRO; if it finds a data descriptor (property, slot) it uses it. Otherwise it checks obj.__dict__, then falls back to a non-data descriptor or plain attribute found on the class chain. If nothing is found it calls __getattr__ if defined, else AttributeError. __getattribute__ implements this and intercepts every access.",
          },
          {
            level: "Medium",
            q: "What does super() actually do in multiple inheritance?",
            a: "It returns a proxy that delegates to the next class after the current one in type(self).__mro__. In class D(B, C) with a shared base A, the MRO is D, B, C, A, so B's super() reaches C. This lets each class in a diamond run exactly once, provided everyone calls super() and the method signatures are compatible (often via **kwargs).",
          },
          {
            level: "Medium",
            q: "Why return NotImplemented rather than raise TypeError in __add__?",
            a: "NotImplemented tells the interpreter 'I cannot handle this operand type', so it tries the reflected method on the right operand (__radd__). Raising would abort that handshake. If both sides decline, Python itself raises the TypeError. Also implement __radd__ so that 3 + v works, and sum() (which starts from 0) works on your type.",
          },
          {
            level: "Hard",
            q: "Two objects are equal but have different hashes. What breaks, and how does @dataclass avoid it?",
            a: "Sets and dicts jump to a slot by hash, so equal keys land in different slots and duplicates or lookup failures appear. Likewise mutating a field that feeds the hash strands the object in the wrong slot. @dataclass with eq=True and not frozen sets __hash__ to None so you cannot hash it by accident; frozen=True makes it immutable and generates hash((fields)); unsafe_hash=True generates it for a mutable class, at your own risk.",
          },
        ]}
      />
    </>
  );
}
