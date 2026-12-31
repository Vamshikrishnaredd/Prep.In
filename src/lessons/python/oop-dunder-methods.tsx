import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { AttributeLookup, HashContract, MroLab, OperatorDispatch } from "./widgets/oop-dunder-methods";

/** The rule book (price 11), stall X asking it, and stall Y with its own sign (12). */
function TwoStallsPicture() {
  return (
    <svg
      viewBox="0 0 240 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A rule book with price 11. Stall X has no sign, so a dashed arrow goes up to the book and X says 11. Stall Y has its own sign, 12."
    >
      <rect x={74} y={6} width={100} height={42} rx={6} fill="#eef2ff" stroke="#4f46e5" strokeWidth={2} />
      <text x={124} y={23} fontSize={11} textAnchor="middle" fill="#3730a3">
        rule book
      </text>
      <text x={124} y={40} fontSize={12} textAnchor="middle" fill="#18181b" fontFamily="monospace">
        price = 11
      </text>
      <line x1={66} y1={102} x2={95} y2={55} stroke="#ea580c" strokeWidth={2} strokeDasharray="5 4" />
      <polygon points="100,48 99,60 90,54" fill="#ea580c" />
      <text x={74} y={74} fontSize={10} textAnchor="end" fill="#c2410c">
        asks the book
      </text>
      <rect x={14} y={102} width={96} height={62} rx={6} fill="#ffffff" stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={62} y={118} fontSize={11} textAnchor="middle" fill="#18181b">
        stall X
      </text>
      <text x={62} y={135} fontSize={10} textAnchor="middle" fill="#52525b">
        no sign
      </text>
      <text x={62} y={155} fontSize={13} textAnchor="middle" fill="#c2410c">
        says 11
      </text>
      <rect x={130} y={102} width={96} height={62} rx={6} fill="#ffffff" stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={178} y={118} fontSize={11} textAnchor="middle" fill="#18181b">
        stall Y
      </text>
      <text x={178} y={135} fontSize={10} textAnchor="middle" fill="#047857">
        own sign: 12
      </text>
      <text x={178} y={155} fontSize={13} textAnchor="middle" fill="#047857">
        says 12
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A chain of tea stalls has one rule book, and it says that tea costs ₹10. One stall puts up its own sign: ₹12. Then the chain changes the book
          to ₹11. What does each stall charge now?
        </p>
        <p>
          Python objects work the same way: own things first, then the shared rule book. You will also teach Python what <code>+</code> and{" "}
          <code>==</code> mean for your own things.
        </p>
      </Lead>

      <BigIdea
        hook="An object usually looks at its own things first, then at its class."
        because="The class holds what all its objects share. A value written on one object usually stays on that object only."
      >
        <TwoStallsPicture />
      </BigIdea>

      <Section id="by-hand" title="Two tea stalls and two purses" eyebrow="Start here">
        <p>
          The rule book says that tea costs 10. Stall X has no sign of its own, so it asks the book. Stall Y puts up its own sign: 12. So X says 10 and
          Y says 12.
        </p>
        <QuickCheck
          kind="predict"
          question="Now the chain changes the rule book to 11. What do stall X and stall Y say?"
          options={["X says 11, Y says 11", "X says 11, Y says 12", "X says 10, Y says 12", "X says 10, Y says 11"]}
          answer={1}
          explanation="X still asks the book, so it says 11. Y’s own sign wins, so it says 12."
        />
        <CompareTable
          head={["Moment", "Book", "X says", "Y says"]}
          rows={[
            ["Before", "10", "10", "12"],
            ["After", "11", "11", "12"],
          ]}
        />
        <p>
          Here is the same story in Python. <code>class Stall:</code> starts the rule book. The colon says that the indented lines below belong to it.{" "}
          <code>Stall()</code> opens one new stall, and the dot in <code>x.price</code> means “the price of x”.
        </p>
        <CodeBlock
          title="The two stalls"
          code={`class Stall:          # the rule book
    price = 10

x = Stall()           # two stalls
y = Stall()
y.price = 12          # Y puts up its own sign
print(x.price, y.price)

Stall.price = 11      # the chain changes the book
print(x.price, y.price)`}
          output={`10 12
11 12`}
        />
        <p>
          <strong>In words:</strong> x has no price of its own, so Python reads the book: 10, and later 11. y has its own 12, so Python never reaches
          the book for y.
        </p>

        <SubHeading>Now a purse</SubHeading>
        <p>
          A purse of ₹50 plus a purse of ₹20 should make ₹70. Python does not know how to add purses until you write it down. Two purses with ₹50
          each are equal in amount, but they are not the same purse.
        </p>
        <CompareTable
          head={["Question", "Answer"]}
          rows={[
            ["₹50 + ₹20", "₹70"],
            ["₹50 = ₹50?", "equal"],
            ["Same purse?", "no"],
          ]}
        />
        <p>
          The next code teaches Python to add and compare purses. <code>def</code> starts a recipe. <code>self</code> means “this purse”, and{" "}
          <code>other</code> means the second one. <code>__init__</code> runs when a new purse is made, and it puts the money in.
        </p>
        <CodeBlock
          title="Two purses"
          code={`class Purse:
    def __init__(self, rupees):
        self.rupees = rupees

    def __add__(self, other):      # runs for  a + b
        return Purse(self.rupees + other.rupees)

    def __eq__(self, other):       # runs for  a == b
        return self.rupees == other.rupees

a = Purse(50)
b = Purse(20)
c = Purse(50)
print((a + b).rupees)
print(a == c)
print(a is c)`}
          output={`70
True
False`}
        />
        <p>
          <strong>In words:</strong> <code>a + b</code> makes a new purse with 50 + 20 = 70. <code>a == c</code> compares 50 with 50.{" "}
          <code>a is c</code> asks “the very same purse?”: no.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The rule book, or the blank plan of a purse", "class"],
            ["One stall, one purse", "object, or instance"],
            ["Y's own sign (y.price = 12)", "instance attribute"],
            ["The price in the rule book", "class attribute"],
            ["Look at yourself first, then at the class", "attribute lookup"],
            ["__init__, __add__, __eq__: two underscores on each side", "dunder methods (double underscore)"],
          ]}
        />
        <p>
          An <strong>attribute</strong> is a value you reach with a dot. A <strong>method</strong> is a class&apos;s recipe.
        </p>
      </Section>

      <Section id="lookup" title="Where Python looks for a name" eyebrow="Basics">
        <p>
          Each stall keeps a notebook of its own things, and so does the class. In Python such a notebook is a{" "}
          <strong>dict</strong>: a lookup table from a name to a value. You can see it as <code>obj.__dict__</code>.
        </p>
        <p>
          When you read <code>obj.name</code>, Python usually looks in <code>obj.__dict__</code> first. Next comes the class,{" "}
          <code>type(obj).__dict__</code>. A class can be built on top of another class, called its <strong>base</strong> or parent. So Python then
          tries each base, and stops at the first hit. The order of this search is stored in <code>type(obj).__mro__</code> (
          <strong>method resolution order</strong>, MRO).
        </p>
        <p>
          Writing is different. <code>obj.name = v</code> usually puts the value in the object&apos;s own dict, not in the class.
        </p>
        <p>Below, pick a name and watch which box answers. Then change something and look again.</p>
        <AttributeLookup />
        <p>
          That difference causes a famous bug. The next code puts one list (things in order, in square brackets) in the class. Then two dogs use it.
        </p>
        <CodeBlock
          title="One list for every dog"
          code={`class Dog:
    tricks = []                 # ONE list, in the class

rex = Dog()
fido = Dog()
rex.tricks.append("sit")        # changes the shared list
print(fido.tricks)

rex.tricks = ["roll"]           # gives rex a list of its own
print(rex.tricks, fido.tricks)`}
          output={`['sit']
['roll'] ['sit']`}
        />
        <p>
          <strong>In words:</strong> <code>append</code> finds the class list and adds “sit”, so fido sees it too. The <code>=</code> line writes on
          rex only.
        </p>
        <Trap
          title="“each object gets its own copy of a list written in the class”"
          wrong="Write tricks = [] under class Dog. Rex learns “sit”, so only rex knows it."
          right="Create the list inside __init__ with self.tricks = []. Then every dog gets its own list."
          why="The class lines run once."
        />
        <p>
          Next, a small puzzle. <code>a, b = A(), A()</code> makes two objects and names them a and b. <code>a.n += 1</code> means “add 1 to a.n”.
        </p>
        <QuickCheck
          question={
            <>
              <code>class A: n = 0</code>, then <code>a, b = A(), A()</code>, then <code>a.n += 1</code>. What are <code>a.n</code>, <code>b.n</code> and{" "}
              <code>A.n</code>?
            </>
          }
          options={[<span key="0">1, 1, 1</span>, <span key="1">1, 0, 0</span>, <span key="2">1, 0, 1</span>, <span key="3">AttributeError</span>]}
          answer={1}
          explanation="Here a.n += 1 works like a.n = a.n + 1: read 0 from the class, write 1 on a only. (With a list, += changes the shared list, and also writes the name on a.)"
        />
        <Callout kind="note" title="Going deeper: why a method knows its object">
          <p>
            A function stored in a class has a hidden helper called <code>__get__</code>. So <code>obj.method</code> hands you the function with{" "}
            <code>self</code> filled in (a <strong>bound method</strong>). A class attribute with such a helper is a <strong>descriptor</strong>.
          </p>
          <p>
            A <code>property</code> is a method that you read like a plain value. It also has <code>__set__</code>, which makes it a{" "}
            <strong>data descriptor</strong>. So it wins over the object&apos;s own dict. The full priority is:
          </p>
          <ol>
            <li>Data descriptors on the class or its bases.</li>
            <li>The object&apos;s own dict.</li>
            <li>Everything else on the class or its bases.</li>
          </ol>
        </Callout>
      </Section>

      <Section id="mro" title="Parents, super() and the search order" eyebrow="Intermediate">
        <p>
          A stall follows a city rule book and a festival book, both built on the main book. Which do you open first? Python fixes one queue, once,
          when the class is created: <code>Cls.__mro__</code>.
        </p>
        <p>The queue follows three rules:</p>
        <ul>
          <li>A child comes before its parents.</li>
          <li>Parents stay in the order you wrote them.</li>
          <li>Each class appears only once.</li>
        </ul>
        <p>
          Press play to watch the queue being built. Then try “Impossible”. “C3” is the name of the method Python uses.
        </p>
        <MroLab />
        <p>
          <code>super()</code> does <em>not</em> mean “my parent”. Inside class <code>K</code>, <code>super().f()</code> means “run <code>f</code> from
          the next class after <code>K</code> in the queue”. The queue is the one of the object you started with, <code>type(self).__mro__</code>.
        </p>
        <p>
          The next code builds a <strong>diamond</strong>: B and C share the parent A, and D has both B and C. Each <code>hi</code> prints its letter
          and passes the call on.
        </p>
        <CodeBlock
          title="super() in a diamond"
          code={`class A:
    def hi(self): print('A')
class B(A):
    def hi(self): print('B'); super().hi()
class C(A):
    def hi(self): print('C'); super().hi()
class D(B, C):
    def hi(self): print('D'); super().hi()

D().hi()`}
          output={`D
B
C
A`}
        />
        <p>
          <strong>In words:</strong> <code>class B(A)</code> means “B is built on A”. D&apos;s queue is D, B, C, A, <code>object</code>. Each{" "}
          <code>super()</code> moves one step, so all four run once.
        </p>
        <QuickCheck
          question={
            <>
              In the diamond above, <code>B.hi</code> calls <code>super().hi()</code>. Which method runs next when the object is a <code>D</code>?
            </>
          }
          options={[<span key="0">A.hi, because A is B&apos;s parent</span>, <span key="1">C.hi, the next class in D.__mro__</span>, <span key="2">Nothing; B has no super</span>]}
          answer={1}
          explanation="super() follows type(self).__mro__ = (D, B, C, A, object). The class after B is C, even though C is not a parent of B. On a plain B() object, the next one would be A."
        />
        <Callout kind="note" title="Going deeper: C3 linearization">
          <p>
            The method is called <strong>C3 linearization</strong>. It merges the queues of the parents with the list of parents. It takes the first
            front item that is not waiting further back in any list. If no front item qualifies, Python raises <code>TypeError</code>. Passing calls
            along with <code>super()</code> in every class is called <strong>cooperative multiple inheritance</strong>.
          </p>
        </Callout>
      </Section>

      <Section id="dunders" title="Operators call dunder methods" eyebrow="Intermediate">
        <p>
          A sign like <code>+</code> is a request: “who knows how to add these two?” Python first asks the left object, by running{" "}
          <code>a.__add__(b)</code>. The left one may answer <code>NotImplemented</code>, a special value that means “I cannot do this”.
        </p>
        <p>
          Then Python asks the right object, with <code>b.__radd__(a)</code> (the <strong>r</strong> is for “reflected”, the other way round). For <code>+</code>, if
          both decline, you get <code>TypeError</code>.
        </p>
        <p>
          The next code gives the purse both methods. <code>isinstance(other, Purse)</code> asks “is other a purse?”. <code>sum</code> starts from 0, so
          its first step is <code>0 + Purse(50)</code>. The <code>try</code> / <code>except</code> lines catch the error and print its message.
        </p>
        <CodeBlock
          title="A polite purse"
          code={`class Purse:
    def __init__(self, rupees):
        self.rupees = rupees

    def __add__(self, other):
        if isinstance(other, Purse):
            return Purse(self.rupees + other.rupees)
        return NotImplemented

    def __radd__(self, other):
        if other == 0:             # sum() starts from 0
            return self
        return NotImplemented

print(sum([Purse(50), Purse(20)]).rupees)
try:
    Purse(50) + 5
except TypeError as error:
    print(error)`}
          output={`70
unsupported operand type(s) for +: 'Purse' and 'int'`}
        />
        <p>
          <strong>In words:</strong> 0 cannot add a purse, so <code>__radd__</code> returns the ₹50 purse. Then ₹20 is added: 70. For{" "}
          <code>Purse(50) + 5</code> both sides decline.
        </p>
        <p>
          Pick two values and a sign below, and watch who gets asked. <code>Vec</code> is a small class for a pair of numbers.
        </p>
        <OperatorDispatch />
        <Trap
          title="“if my __add__ cannot handle a value, it should raise an error”"
          wrong="Inside __add__: raise TypeError when other is not a Purse."
          right="Inside __add__: return NotImplemented. It is a value you return, not the error NotImplementedError."
          why="Raising stops everything at once, so the right-hand object never gets its turn."
        />
        <p>
          For <code>==</code>, if both sides return <code>NotImplemented</code>, Python asks “is it the very same object?”. So you
          get <code>False</code> for two different objects, and no error.
        </p>
        <Callout kind="note" title="Going deeper: the fine print of the hand-over">
          <p>
            Python looks up these methods on the class, not on the single object. For <code>+</code> and <code>*</code>, two values of the same type get
            no second try. A right value whose class is a child of the left one&apos;s class, with its own reflected method, goes first.
          </p>
        </Callout>
        <SubHeading>Which dunder for which job</SubHeading>
        <p>
          <code>len(x)</code> counts items. <code>with x:</code> opens something and closes it for you.
        </p>
        <CompareTable
          head={["You want", "Define", "Notes"]}
          rows={[
            [<code key="0">repr(x)</code>, <code key="1">__repr__</code>, "Text for programmers. print and f-strings use __str__, and use __repr__ if there is no __str__."],
            [<code key="2">x == y, x != y</code>, <code key="3">__eq__</code>, "By default, != gives the opposite answer of ==."],
            [<code key="4">x &lt; y, sorted()</code>, <code key="5">__lt__</code>, "sorted and min/max only need __lt__. functools.total_ordering adds the other comparisons, given __eq__ too."],
            [<code key="6">len(x), bool(x)</code>, <code key="7">__len__</code>, "Without __bool__, a length of 0 counts as False."],
            [<code key="8">for v in x, x[i]</code>, <><code>__iter__</code>, <code>__getitem__</code></>, "__iter__ returns a helper whose __next__ gives one item at a time. x[i] calls __getitem__."],
            [<code key="9">with x:</code>, <><code>__enter__</code>, <code>__exit__</code></>, "__exit__ is told about any error. Returning True hides the error."],
            [<code key="10">d[x], set members</code>, <code key="11">__hash__</code>, "Must agree with __eq__. See the next section."],
          ]}
        />
      </Section>

      <Section id="eq-hash" title="Equal objects: __eq__, __hash__ and dataclasses" eyebrow="Advanced">
        <p>
          A <strong>set</strong> is a bag with no repeats. To find things fast, it files each one in a numbered box. The box number comes from a{" "}
          <strong>hash</strong>, a number worked out from the object. The keys of a dict are filed the same way.
        </p>
        <p>This gives two rules:</p>
        <ul>
          <li>
            <strong>If a == b, then hash(a) == hash(b).</strong> Otherwise the set looks in the wrong box.
          </li>
          <li>The hash must not change while the object is in a set or is a dict key.</li>
        </ul>
        <p>
          If you write <code>__eq__</code> in a class but no <code>__hash__</code>, Python sets <code>__hash__</code> to <code>None</code>. Such objects
          cannot go into a set, which protects you. So the first <code>Purse</code> cannot.
        </p>
        <p>Below, add the same point twice. Then change p1 and search again.</p>
        <HashContract />
        <p>
          A <strong>dataclass</strong> writes these methods for you. The <code>@</code> line above a class hands it to a helper that adds them. <code>x: int</code> means “x is meant to be a whole number”.
        </p>
        <CodeBlock
          title="What @dataclass writes for you"
          code={`from dataclasses import dataclass, field

@dataclass(frozen=True, order=True)
class Point:
    x: int
    y: int
    tags: list = field(default_factory=list, compare=False, hash=False)

p = Point(1, 2)
print(p)                       # __repr__ was written for you
print(p == Point(1, 2))        # __eq__ compares the fields
print(p < Point(1, 3))         # order=True adds < and friends
print(len({p, Point(1, 2)}))   # curly braces make a set`}
          output={`Point(x=1, y=2, tags=[])
True
True
1`}
        />
        <p>
          <strong>In words:</strong> (1, 2) equals (1, 2) and comes before (1, 3), and the set keeps one copy. <code>frozen=True</code> forbids changing
          fields. <code>tags</code> is left out of comparing and hashing.
        </p>
        <Callout kind="tip" title="Dataclass rules interviewers love">
          <p>
            <code>@dataclass</code> writes <code>__init__</code>, <code>__repr__</code> and <code>__eq__</code>. Writing <code>tags: list = []</code>{" "}
            raises <code>ValueError</code>. Use <code>field(default_factory=list)</code>, which makes a new list each time.
          </p>
          <p>
            By default <code>eq=True</code> and the class is not frozen, so <code>__hash__</code> is <code>None</code>. With <code>frozen=True</code> you
            get a hash built from the fields.
          </p>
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
          explanation="Writing __eq__ in a class sets __hash__ to None, so hashing raises TypeError. “Identity-based” means a hash that depends only on which object it is. Add a matching __hash__, or use @dataclass(frozen=True)."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Book says 10, stall Y has its own 12. The book changes to 11. X and Y say?", back: "X says 11 (it asks the class). Y says 12 (its own attribute wins)." },
            { front: "Where does Python usually look for obj.name?", back: "Own dict, then the class, then parents in MRO order. A data descriptor such as a property comes before all of these." },
            { front: "What does a + b try, in order?", back: "a.__add__(b). On NotImplemented, b.__radd__(a) (not for two values of one type). If that declines too: TypeError." },
            { front: "What does super() mean?", back: "The next class after this one in type(self).__mro__. It is not always the parent." },
            { front: "Why must equal objects have equal hashes?", back: "A set or dict uses the hash to pick where to look. Different hashes would send it to the wrong place." },
            { front: "Why return NotImplemented instead of raising in __add__?", back: "It lets the other object try. If nobody can, Python raises TypeError itself." },
            { front: "Does rex.tricks.append(...) give rex its own list?", back: "No. If the list is in the class, append changes that one shared list. Create it in __init__." },
            { front: "You wrote __eq__ only. Can the object go in a set?", back: "No. __hash__ is None, so you get TypeError. Add a matching __hash__, or use @dataclass(frozen=True)." },
          ]}
        />
        <Connections
          items={[
            { href: "/python/names-and-objects", title: "Names and objects", why: "What “is” asks." },
            { href: "/python/data-structures", title: "Lists, dicts and sets", why: "How a set uses a hash." },
            { href: "/python/functions-closures-decorators", title: "Functions and decorators", why: "What the @ line does." },
            { href: "/python/python-gotchas", title: "Python gotchas", why: "The shared list, again." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Lookup order", body: "obj.attr: data descriptors on the class, then the object's own dict, then the class and its parents in MRO order. Writing usually goes to the object." },
            { title: "Shared class state", body: "A list in the class is shared. Change it through any object and all see it. Make per-object things in __init__." },
            { title: "MRO and super()", body: "Children come before parents, in the order you wrote them. super() means the next class in type(self).__mro__." },
            { title: "Operator hand-over", body: "a.__op__(b), then b.__rop__(a). Return NotImplemented to decline. TypeError if both do. == falls back to “same object?”." },
            { title: "Equality and hashing", body: "Equal objects need equal hashes, and a stored hash must not change. __eq__ alone removes the hash. A frozen dataclass gives both." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between __str__ and __repr__?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> <code>__str__</code> is for people, <code>__repr__</code> is for programmers.
                </p>
                <p>
                  <code>__repr__</code> should be exact, ideally like the code that makes the object, such as <code>Point(x=1, y=2)</code>.{" "}
                  <code>print()</code> and <code>format()</code> use <code>__str__</code>. If only <code>__repr__</code> exists, <code>str()</code> uses
                  it, but not the other way round. Built-in containers such as lists use repr for their items.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why is a list defined at class level a bug magnet?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> there is only one list, and every object shares it.
                </p>
                <p>
                  The class lines run once, so one list is stored on the class. Every object finds it by lookup, so <code>append</code> from any object
                  changes it for all. <code>self.items = []</code> in <code>__init__</code> gives each object its own. A function default of{" "}
                  <code>[]</code> is shared between calls for a similar reason.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Explain how Python resolves obj.x, including inheritance.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a property-like thing on the class wins, then the object&apos;s own value, then the class&apos;s.
                </p>
                <p>
                  Python looks for <code>x</code> on <code>type(obj)</code> along the MRO. If it finds a data descriptor (a property or a slot), it uses
                  that. Otherwise it checks <code>obj.__dict__</code>, then falls back to what the class search found. If nothing is found, it calls{" "}
                  <code>__getattr__</code> if you defined it, else raises <code>AttributeError</code>. The method that does all this, on every access, is{" "}
                  <code>__getattribute__</code>. A “slot” is a fixed space for a value, declared with <code>__slots__</code>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What does super() actually do in multiple inheritance?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it passes the call to the next class in the queue.
                </p>
                <p>
                  It returns a stand-in object (a proxy) that hands the call to the class after the current one in <code>type(self).__mro__</code>. In{" "}
                  <code>class D(B, C)</code> with a shared parent A, the order is D, B, C, A, so B&apos;s <code>super()</code> reaches C. Each class runs
                  once if all of them call <code>super()</code> and their arguments fit together. Often <code>**kwargs</code> is used, which passes on
                  any extra named arguments.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why return NotImplemented rather than raise TypeError in __add__?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> so that the other object gets a turn.
                </p>
                <p>
                  <code>NotImplemented</code> tells Python “I cannot handle this type”. Python then tries <code>__radd__</code> on the right object.
                  Raising would stop that. If both decline, Python raises the <code>TypeError</code> itself. Write <code>__radd__</code> too, so that{" "}
                  <code>3 + v</code> can work, and <code>sum()</code>, which starts from 0, works on your type.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Two objects are equal but have different hashes. What breaks, and how does @dataclass avoid it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> sets and dicts can keep duplicates and fail to find things.
                </p>
                <p>
                  They pick a box by the hash, so equal keys can land in different boxes. Changing a field that is part of the hash leaves the object in
                  the wrong box. With <code>eq=True</code> and not frozen, a dataclass sets <code>__hash__</code> to <code>None</code>, so you cannot
                  hash it by accident. <code>frozen=True</code> makes it unchangeable and builds the hash from the fields.{" "}
                  <code>unsafe_hash=True</code> builds a hash for a changeable class, at your own risk.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
