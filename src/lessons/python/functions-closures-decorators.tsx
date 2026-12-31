import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ArgsBinder, ClosureCounters, DecoratorLayers, LateBinding, LegbLookup } from "./widgets/functions-closures-decorators";

/** Tea (20) inside the bag wrapper (+5) inside the half-price wrapper (÷ 2). */
function WrappedTeaPicture() {
  return (
    <svg
      viewBox="0 0 240 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A tea price of 20 inside a box that adds 5 for a bag, inside a box that halves the price. The result is 12.5"
    >
      <rect x={10} y={6} width={220} height={130} rx={12} fill="#eef2ff" stroke="#4f46e5" strokeWidth={2} />
      <text x={22} y={26} fontSize={12} fill="#3730a3">
        half price: ÷ 2
      </text>
      <rect x={38} y={36} width={164} height={88} rx={10} fill="#fff7ed" stroke="#ea580c" strokeWidth={2} />
      <text x={50} y={56} fontSize={12} fill="#9a3412">
        with a bag: + 5
      </text>
      <rect x={70} y={68} width={100} height={42} rx={8} fill="#ffffff" stroke="#18181b" strokeWidth={2} />
      <text x={120} y={94} fontSize={13} textAnchor="middle" fill="#18181b">
        tea: 20
      </text>
      <text x={120} y={160} fontSize={12} textAnchor="middle" fill="#18181b">
        (20 + 5) ÷ 2 = 12.5
      </text>
    </svg>
  );
}

export default function FunctionsClosuresDecorators() {
  return (
    <>
      <Lead>
        <p>
          A guard counts people at a gate with a hand clicker. Gate B has its own clicker. How does each one remember its own number? And how can a
          tea stall add “bag” or “half price” to an order without changing the tea recipe?
        </p>
        <p>
          Python does both with <strong>functions</strong>. A function is a recipe with a name. A function can remember values, and it can wrap
          another function. You will work both ideas out by hand, then learn their names.
        </p>
      </Lead>

      <BigIdea
        hook="A function is a thing you can pass around, so one function can remember a value or wrap another function."
        because="A function made inside another function can keep using the outer one's values. It can also call a function that was handed in, and add a step before or after."
      >
        <WrappedTeaPicture />
      </BigIdea>

      <Section id="by-hand" title="A clicker and a cup of tea" eyebrow="Start here">
        <p>
          <strong>Part 1: the clickers.</strong> Gate A and gate B start at 0. Click A three times, then B once.
        </p>
        <CompareTable
          head={["Click", "A shows", "B shows"]}
          rows={[
            ["start", "0", "0"],
            ["click A", "1", "0"],
            ["click A", "2", "0"],
            ["click A", "3", "0"],
            ["click B", "3", "1"],
          ]}
        />
        <p>
          Here is the same thing in code. <code>def</code> starts a recipe, and the indented lines below it belong to that recipe.{" "}
          <code>return</code> hands a value back. <code>gate_a()</code>, with brackets, runs the recipe.
        </p>
        <CodeBlock
          title="Two clickers"
          code={`def make_clicker():
    n = 0                 # the remembered number
    def click():          # a recipe inside a recipe
        nonlocal n        # "change the n outside me"
        n += 1            # add 1 to n
        return n
    return click          # hand back the recipe itself

gate_a = make_clicker()
gate_b = make_clicker()
print(gate_a(), gate_a(), gate_a())
print(gate_b())`}
          output={`1 2 3
1`}
        />
        <p>
          <strong>In words:</strong> each run of <code>make_clicker()</code> makes a new <code>n</code> and a new <code>click</code>. So{" "}
          <code>gate_a</code> counts 1, 2, 3, while <code>gate_b</code> shows 1. Without <code>nonlocal</code>, <code>n += 1</code> would fail.
        </p>
        <p>
          <strong>Part 2: the wrapping.</strong> Tea costs 20. “With a bag” adds 5. “Half price” divides by 2. Each one goes around the tea, like
          wrapping paper.
        </p>
        <QuickCheck
          kind="predict"
          question="You use both wrappers on the same tea. Does it matter which goes on first?"
          options={["No: both orders give 12.5", "Yes: one order gives 12.5, the other 15", "No: both orders give 15", "No: adding and halving can swap places"]}
          answer={1}
          explanation="It matters. Bag first, then half: the bag's 5 is halved too. Half first, then bag: the bag costs the full 5. See the table below."
        />
        <CompareTable
          head={["Order", "Sum", "Price"]}
          rows={[
            ["bag, then half", "(20 + 5) ÷ 2", "12.5"],
            ["half, then bag", "20 ÷ 2 + 5", "15"],
          ]}
        />
        <p>
          In code, a line like <code>@half</code> above a recipe means “wrap the next function in <code>half</code>”. Each wrapper takes a recipe
          (here called <code>make</code>) and hands back a new one.
        </p>
        <CodeBlock
          title="The same tea, wrapped in two orders"
          code={`def bag(make):
    def wrapper():
        return make() + 5      # old price, plus 5
    return wrapper

def half(make):
    def wrapper():
        return make() / 2      # old price, halved
    return wrapper

@half
@bag                           # nearest to tea: goes on first
def tea():
    return 20

@bag
@half                          # nearest: goes on first
def tea_again():
    return 20

print(tea())
print(tea_again())`}
          output={`12.5
15.0`}
        />
        <p>
          <strong>In words:</strong> <code>tea</code> gets 20 + 5 = 25, then 12.5. <code>tea_again</code> gets 10.0, then 15.0.{" "}
          <code>return 20</code> never changed.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A recipe with a name", "function"],
            ["The hand clicker", "closure"],
            ["The remembered number n", "enclosing variable"],
            ["The wrapping paper", "decorator"],
            ["The @ line", "“wrap the next function in this”"],
          ]}
        />
      </Section>

      <Section id="functions-are-objects" title="Functions are objects" eyebrow="Basics">
        <p>
          A recipe card is a thing you can hold, copy the name of, or give to a friend. A Python function is the same. It is an{" "}
          <strong>object</strong>: a thing kept in the computer&apos;s memory. <code>def</code> builds that object and sticks a name on it, as{" "}
          <code>=</code> does for a number.
        </p>
        <p>
          The next sample gives one function a second name, hands it to another tool, and reads facts stored on it. <code>s.upper()</code> makes the
          text capital. <code>map</code> runs a function on every item of a <strong>list</strong> (items in order, in square brackets).
        </p>
        <CodeBlock
          title="A function is a value"
          code={`def shout(s):
    return s.upper() + "!"

yell = shout                        # second name, same function
print(yell("hi"))
print(list(map(shout, ["a", "b"])))  # hand it to map
print(shout.__name__)               # its name
print(shout.__defaults__)           # ready-made values: none
print(shout.__code__.co_varnames)   # names used inside it`}
          output={`HI!
['A!', 'B!']
shout
None
('s',)`}
        />
        <p>
          <strong>In words:</strong> <code>yell(&quot;hi&quot;)</code> gives HI!. <code>shout</code> without brackets passes the recipe along. A dot
          reads a fact stored on it.
        </p>
        <p>
          Each time you run a function (you <strong>call</strong> it), Python makes a fresh work area for that run. It holds the names made inside,
          and is called a <strong>frame</strong>.
        </p>
      </Section>

      <Section id="legb" title="LEGB: how Python finds a name" eyebrow="Core">
        <p>
          Looking for your keys, you check your pocket, then the room, then the house. Python looks for a name from near to far, in four places. A
          place where names live is called a <strong>scope</strong>.
        </p>
        <CompareTable
          head={["Letter", "Scope", "Where"]}
          rows={[
            ["L", "Local", "this function"],
            ["E", "Enclosing", "outer function"],
            ["G", "Global", "top of file"],
            ["B", "Built-in", "Python's own"],
          ]}
        />
        <p>
          The first place that has the name wins. One catch: before the function runs, Python decides which names are local. If a function{" "}
          <em>gives a value to</em> a name anywhere inside it, that name is local in the whole function. <code>=</code>, <code>+=</code>,{" "}
          <code>for x in</code>, <code>import x</code> and <code>def x</code> all count. The exception is a name you declare with{" "}
          <code>global</code> or <code>nonlocal</code>.
        </p>
        <p>In the figure, switch the values on and off. Guess what gets printed before the search ends.</p>
        <LegbLookup />
        <Trap
          title="“count exists at the top of the file, so count += 1 works inside a function”"
          wrong={
            <p>
              Write <code>count = 0</code> at the top, then <code>def bump(): count += 1</code>, and call <code>bump()</code>.
            </p>
          }
          right={
            <p>
              Add <code>global count</code> inside <code>bump</code>. Better: pass the number in and return the new one.
            </p>
          }
          why={
            <>
              <code>+=</code> gives a value to <code>count</code>, so <code>count</code> is local. Python must read it first, and it has no value
              yet. You get <code>UnboundLocalError</code>. For a name in an outer function, the word is <code>nonlocal</code>.
            </>
          }
        />
        <QuickCheck
          question={
            <>
              <code>x = 10</code> at the top of the file, then <code>def f(): print(x); x = 5</code>. What does <code>f()</code> do?
            </>
          }
          options={["Prints 10, then sets a local x = 5", "Prints 5", "Raises UnboundLocalError", "Raises NameError"]}
          answer={2}
          explanation={
            <>
              The line <code>x = 5</code> makes <code>x</code> local on every line of <code>f</code>, the <code>print</code> too. At that moment the
              local <code>x</code> has no value, so Python stops with <code>UnboundLocalError</code>. It does not fall back to the global.
            </>
          }
        />
      </Section>

      <Section id="closures" title="Closures: functions that remember" eyebrow="Core">
        <p>
          Your gate clicker keeps its number after the shop that made it has closed. A <strong>closure</strong> is an inner function that uses names
          from the function around it. It keeps them after that outer function has finished.
        </p>
        <p>
          The outer call&apos;s frame is gone by then. So Python puts each shared name in a box called a <strong>cell</strong>, which both functions
          use. In the figure, click the counters in any order. It is your clicker again, named <code>make_counter</code>. Watch which box changes.
        </p>
        <ClosureCounters />
        <Callout kind="note" title="Going deeper: looking inside the box">
          <p>
            The inner function keeps its cells in <code>__closure__</code>. For your clicker, <code>gate_a.__closure__[0].cell_contents</code> is 3
            after three clicks. <code>[0]</code> means “the first one”.
          </p>
        </Callout>
        <SubHeading>The box is read late</SubHeading>
        <p>
          A cell holds the <em>variable</em>, not a photo of its value. The function looks in the box when you run it, not when you make it. This
          causes a famous bug.
        </p>
        <p>
          <code>lambda: i</code> is a tiny function with no name that returns <code>i</code>. The figure makes three of them in a loop. A loop
          repeats steps, and <code>range(3)</code> gives 0, 1, 2. Guess the printed list, then step through.
        </p>
        <LateBinding />
        <p>
          The square brackets build a list in one line. All three functions share one <code>i</code> and read it after the loop ends. This is{" "}
          <strong>late binding</strong>. The fix <code>lambda i=i: i</code> saves a ready-made value (a <strong>default</strong>) when each function
          is made.
        </p>
        <QuickCheck
          question={
            <>
              <code>fs = [lambda x: x * i for i in range(1, 4)]</code>. What is <code>[f(10) for f in fs]</code>? (<code>range(1, 4)</code> gives 1,
              2, 3.)
            </>
          }
          options={["[10, 20, 30]", "[30, 30, 30]", "[10, 10, 10]", "NameError: i is not defined"]}
          answer={1}
          explanation={
            <>
              All three share one <code>i</code>, which ends at 3. So each gives <code>10 * 3</code> (<code>*</code> means times). Save the value
              with <code>lambda x, i=i: x * i</code>, or use <code>functools.partial(operator.mul, i)</code>, which fixes <code>i</code> in advance.
            </>
          }
        />
      </Section>

      <Section id="decorators" title="Decorators: functions that wrap functions" eyebrow="Core">
        <p>
          Wrapping paper goes around a gift and leaves the gift as it is. A <strong>decorator</strong> is a function that takes a function and hands
          back a new one. The new one is usually a closure that runs the old one inside.
        </p>
        <p>
          The <code>@</code> line is a short way to write one step. Python does that step once, when the function is made. The sample writes it both
          ways. <code>timer</code> times each call. <code>lru_cache</code> remembers past answers. <code>fib(n)</code> adds the two numbers before
          it.
        </p>
        <CodeBlock
          title="What @ means"
          code={`import time
from functools import lru_cache, wraps

def timer(fn):
    @wraps(fn)                    # keep fn's name
    def wrapper(n):
        start = time.perf_counter()
        result = fn(n)
        seconds = time.perf_counter() - start
        print("timed fib", n)     # seconds differ each run
        return result
    return wrapper

@timer
@lru_cache(maxsize=None)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

# the same thing without @
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

fib = timer(lru_cache(maxsize=None)(fib))
print("answer", fib(2))`}
          highlightLines={[23]}
          output={`timed fib 1
timed fib 0
timed fib 2
answer 1`}
        />
        <p>
          <strong>In words:</strong> <code>lru_cache</code> wraps first, as it is nearest. On a call, <code>timer</code> on top runs first.{" "}
          <code>fib(1)</code> and <code>fib(0)</code> go through both layers too.
        </p>
        <p>
          In the figure, press Play. Then switch the cache off and count the calls. A <strong>cache hit</strong> means the answer was already saved. A miss means it was not.
        </p>
        <DecoratorLayers />
        <SubHeading>Writing one properly</SubHeading>
        <p>
          This decorator tries a failing function again. To give it settings, you need three functions, one inside the next. New syntax:{" "}
          <code>*args, **kwargs</code> means “take any arguments” (the next section explains it). <code>try</code> / <code>except</code> catches an
          error, and <code>raise</code> throws it again. Here <code>fetch</code> pretends the network fails twice.
        </p>
        <CodeBlock
          title="A decorator with settings"
          code={`import functools, time

def retry(times=3, delay=0.1):          # 1. takes the settings
    def decorate(fn):                   # 2. the real decorator
        @functools.wraps(fn)            #    keep fn's name and notes
        def wrapper(*args, **kwargs):   # 3. the new function
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except Exception:
                    print("try", attempt, "failed")
                    if attempt == times:
                        raise
                    time.sleep(delay)
        return wrapper
    return decorate

calls = []

@retry(times=5, delay=0.01)
def fetch(item):
    """Get the price of one item."""
    calls.append(item)
    if len(calls) < 3:
        raise ConnectionError("network is down")
    return 20

print(fetch("tea"))
print(fetch.__name__)
print(fetch.__doc__)`}
          highlightLines={[5, 6]}
          output={`try 1 failed
try 2 failed
20
fetch
Get the price of one item.`}
        />
        <p>
          <strong>In words:</strong> <code>retry(times=5, delay=0.01)</code> hands back <code>decorate</code>, which turns <code>fetch</code> into{" "}
          <code>wrapper</code>. The call fails twice and returns 20 on try 3.
        </p>
        <Callout kind="tip">
          <p>
            Use <code>functools.wraps</code> in your decorators. Without it the new function calls itself <code>wrapper</code> and loses the help
            text and input list that <code>help()</code> shows. Tools such as pytest, Flask and <code>inspect</code> then cannot see the original.{" "}
            <code>wraps</code> also saves the original as <code>__wrapped__</code>.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: lru_cache surprises">
          <p>
            The inputs become the lookup key, so they must be <strong>hashable</strong> (usable as a key). <code>fib([1, 2])</code> raises{" "}
            <code>TypeError</code>, because a list is not. In CPython (the usual Python), <code>f(a=1, b=2)</code> and <code>f(b=2, a=1)</code> are
            saved separately. <code>maxsize=None</code> grows without limit. On a method (a function inside a class), the key includes{" "}
            <code>self</code>, the object itself. That keeps the object in memory while the cache holds it.
          </p>
        </Callout>
      </Section>

      <Section id="args-kwargs" title="*args and **kwargs" eyebrow="Core">
        <p>
          A tea stall takes any order, short or long. A function can do that too. An <strong>argument</strong> is a value you hand to a function.
          You can give it by position, <code>f(1)</code>, or by name, <code>f(a=1)</code> (a <strong>keyword</strong> argument).
        </p>
        <p>
          In the <code>def</code> line, <code>*args</code> gathers extra position values into a <strong>tuple</strong> (a list that cannot change).{" "}
          <code>**kwargs</code> gathers extra named values into a <strong>dict</strong> (a lookup from name to value). In a call, <code>*</code> and{" "}
          <code>**</code> do the reverse: they spread a list or a dict out. Decorators use both to pass any call through unchanged.
        </p>
        <CompareTable
          head={["In the def line", "Meaning", "Example"]}
          rows={[
            [<code key="a">a, b=10</code>, "By position or name. b is 10 if left out", "f(1), f(1, 2), f(a=1, b=2)"],
            [<code key="b">*args</code>, "Gathers extra position values", "f(1, 2, 3, 4) → args = (3, 4)"],
            [
              <span key="c">
                <code>*, key</code> or after <code>*args</code>
              </span>,
              "Must be given by name",
              "f(1, key=5)",
            ],
            [<code key="d">**kwargs</code>, "Gathers unknown names", "f(1, key=5, x=6) → {'x': 6}"],
            [<code key="e">a, b, /</code>, "Before the /: by position only (Python 3.8+)", "len(obj), not len(obj=...)"],
          ]}
        />
        <p>Build a call in the figure and watch where each value lands.</p>
        <ArgsBinder />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is @d above def f short for?", back: "f = d(f), done once, right after f is made." },
            { front: "In what order does Python look up a name?", back: "Local, Enclosing, Global, Built-in (LEGB). The first hit wins." },
            { front: "@a sits above @b on f. What is f now?", back: "a(b(f)). b goes on first. On a call, a's wrapper runs first." },
            { front: "Why do two clickers not share a count?", back: "Each call to make_clicker() makes a new n in a new cell. Each click function keeps its own cell." },
            { front: "Why can count += 1 fail inside a function?", back: "Giving a value makes count local in the whole function, so it is read before it has one. Declare global or nonlocal." },
            { front: "Do lambdas made in a loop keep each value of i?", back: "No. They share one i and read it when called. They see the last value. Fix: lambda i=i: i." },
            { front: "Does @ wrap the function again on every call?", back: "No. It wraps once, when the def runs. Calls then go to the wrapper." },
            { front: "Tea 20, @half above @bag (+5). What is the price?", back: "(20 + 5) ÷ 2 = 12.5. With @bag above @half: 20 ÷ 2 + 5 = 15." },
          ]}
        />
        <Connections
          items={[
            { href: "/python/python-gotchas", title: "Python gotchas", why: "How a shared default list surprises people." },
            { href: "/python/names-and-objects", title: "Names and objects", why: "Why a second name such as yell points at the same function." },
            { href: "/python/comprehensions-generators", title: "Comprehensions and generators", why: "The one-line list builder from the lambda bug, explained fully." },
            { href: "/python/oop-dunder-methods", title: "Classes and dunder methods", why: "Another way to keep a number between calls, on an object." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "LEGB", body: "Look in Local → Enclosing → Global → Built-in. Giving a name a value in a function makes it local there, unless declared otherwise." },
            { title: "global / nonlocal", body: "Needed to point an outer name at a new value, not to read it. nonlocal needs that name in an outer function." },
            { title: "Closures", body: "An inner function keeps outer names in cells (__closure__). They live on after the outer call ends." },
            { title: "Late binding", body: "Closures read the variable when called. Loop lambdas see the last value. Fix with i=i or a helper function." },
            { title: "Decorators", body: "@d means f = d(f). Stacked: wrapped bottom-up, run top-down. Use functools.wraps. Self-calls go through every layer." },
            { title: "*args / **kwargs", body: "In def: gather extras into a tuple / dict. In a call: spread a list or dict out." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a closure in Python?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a function that remembers values from the function around it.
                </p>
                <p>
                  It uses names from an enclosing function and keeps them alive after that function has returned. Python stores each one in a cell
                  shared by both functions. The inner function holds its cells in <code>__closure__</code>. Common uses: counters and running totals,
                  functions that set up other functions, and decorators.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What does the @decorator syntax actually do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it wraps the next function and gives the result the same name.
                </p>
                <p>
                  <code>@deco</code> above <code>def f</code> runs <code>f = deco(f)</code> once, right after <code>f</code> is made. With settings,{" "}
                  <code>@deco(x)</code> means <code>f = deco(x)(f)</code>, so <code>deco(x)</code> must return the real decorator. Stacked decorators
                  apply from the bottom up. The top one is the outer wrapper and runs first on each call.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does this raise UnboundLocalError: total = 0; def add(x): total += x?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> Python treats <code>total</code> as a local name that has no value yet.
                </p>
                <p>
                  <code>total += x</code> gives <code>total</code> a value, so Python marks it local to <code>add</code> before running anything. The
                  line then reads the local <code>total</code> first, and the global is not checked. Use <code>global total</code>, or better, keep
                  no hidden state: <code>def add(total, x): return total + x</code>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "[lambda: i for i in range(3)]: what do the functions return, and how do you fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> all return 2, because they read <code>i</code> late.
                </p>
                <p>
                  They share the variable <code>i</code> (one cell), not its value at the time each was made. They read it when called, after the
                  loop ended. Fix: save the value with a default (<code>lambda i=i: i</code>), use <code>functools.partial</code>, or use a helper
                  function so each lambda gets its own scope.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Write a decorator that logs how long a function takes. What details matter?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> read a clock before and after the call, and pass everything else through.
                </p>
                <p>
                  Pass <code>*args, **kwargs</code> on and return the result. <code>time.perf_counter()</code> is a precise clock that does not go
                  backwards. To time failed calls too, stop the clock in a <code>finally</code> block, which runs even after an error. <code>wraps</code>{" "}
                  keeps the name, help text and <code>__wrapped__</code>.
                </p>
                <p>
                  Bonus: a function that calls itself does so through its top-level name, which is now the wrapper. You get one log line per call, so
                  time an outer function that does not call itself.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When are default argument values evaluated, and why does that matter?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> once, when the function is made, not on each call.
                </p>
                <p>
                  They are worked out when <code>def</code> or <code>lambda</code> runs, stored in <code>__defaults__</code> and shared by every
                  call. So <code>def f(x, acc=[])</code> keeps growing one list across calls. Use <code>acc=None</code> and make the list inside. It
                  is also why <code>lambda i=i: i</code> fixes late binding: it saves the current value.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How does functools.lru_cache work, and what are its pitfalls?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it saves each answer under its inputs and hands it back next time.
                </p>
                <p>
                  It builds a key from the position and keyword arguments and looks it up in a dict. With a size limit (<code>maxsize</code>, 128 by
                  default), each entry also sits in a ring of links ordered by last use (a circular doubly linked list). A hit moves the entry to the
                  front. A miss on a full cache drops the least recently used one. Each step is O(1): the same work at any size. With{" "}
                  <code>maxsize=None</code> it is a plain dict.
                </p>
                <p>
                  Pitfalls: inputs must be hashable, a different keyword order makes a different key (in CPython), and a cache with no limit keeps
                  growing. Caching methods puts <code>self</code> in the key, so objects stay in memory. <code>cache_info()</code> shows hits and
                  misses, and <code>cache_clear()</code> empties it.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Explain the difference between nonlocal and global, and when nonlocal fails.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> <code>global</code> means the name at the top of the file; <code>nonlocal</code> means the name in an
                  outer function.
                </p>
                <p>
                  <code>global x</code> makes <code>x</code> refer to the file-level name, and creates it on first use of <code>=</code> if needed.{" "}
                  <code>nonlocal x</code> refers to the nearest outer <em>function</em> that has <code>x</code>, and does not reach the file level.
                  Python checks this before running: if no outer function gives <code>x</code> a value, you get{" "}
                  <code>SyntaxError: no binding for nonlocal &apos;x&apos; found</code>.
                </p>
                <p>
                  Neither is needed to <em>read</em> an outer name, or to change the object it holds (<code>items.append(1)</code>). You need them
                  only to point the name at a new value.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
