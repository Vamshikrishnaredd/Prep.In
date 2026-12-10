import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { ArgsBinder, ClosureCounters, DecoratorLayers, LateBinding, LegbLookup } from "./widgets/functions-closures-decorators";

export default function FunctionsClosuresDecorators() {
  return (
    <>
      <Lead>
        <p>
          Decorators show up in every Python codebase (<code>@app.route</code>, <code>@pytest.fixture</code>, <code>@lru_cache</code>), and
          interviewers use them to check whether you understand what sits underneath: functions as objects, scope rules, and closures. By the end
          you&apos;ll be able to predict any scoping puzzle, explain the late-binding trap, and write a correct decorator (with arguments) from scratch.
        </p>
      </Lead>

      <Section id="functions-are-objects" title="Functions are objects" eyebrow="Basics">
        <p>
          <code>def</code> builds a function object and binds it to a name, exactly like <code>=</code> binds any other object. So functions can be
          stored, passed and returned, and they carry attributes you can inspect.
        </p>
        <CodeBlock
          title="First-class functions"
          code={`def shout(s):
    return s.upper() + "!"

yell = shout                 # another name for the same object
yell("hi")                   # 'HI!'
list(map(shout, ["a", "b"])) # pass it as an argument -> ['A!', 'B!']

shout.__name__               # 'shout'
shout.__defaults__           # None (no default arguments)
shout.__code__.co_varnames   # ('s',)`}
        />
        <p>
          Every call creates a new <strong>frame</strong> holding that call&apos;s local variables. The interesting questions are which frame a name
          is looked up in, and what happens to a frame&apos;s variables after the call returns.
        </p>
      </Section>

      <Section id="legb" title="LEGB: how Python finds a name" eyebrow="Core">
        <p>
          Reading a name searches four scopes from the inside out: the <strong>L</strong>ocal function, any <strong>E</strong>nclosing functions,
          the module&apos;s <strong>G</strong>lobals, then <strong>B</strong>uilt-ins. The first hit wins. The catch is that the compiler decides, per
          function, which names are local: <em>any</em> assignment to a name anywhere in a function (<code>=</code>, <code>+=</code>,{" "}
          <code>for x in</code>, <code>import x</code>, <code>def x</code>) makes it local for the whole function.
        </p>
        <LegbLookup />
        <Callout kind="pitfall" title="UnboundLocalError">
          <p>
            <code>count = 0</code> at module level and <code>def bump(): count += 1</code> fails even though <code>count</code> exists globally.
            <code> +=</code> is an assignment, so <code>count</code> is local to <code>bump</code>, and reading it before it has a value raises{" "}
            <code>UnboundLocalError</code>. Declare <code>global count</code> (module variable) or <code>nonlocal count</code> (enclosing function
            variable), or better, pass the value in and return the new one.
          </p>
        </Callout>
        <QuickCheck
          question={
            <>
              <code>x = 10</code> at module level, then <code>def f(): print(x); x = 5</code>. What does <code>f()</code> do?
            </>
          }
          options={["Prints 10, then sets a local x = 5", "Prints 5", "Raises UnboundLocalError", "Raises NameError"]}
          answer={2}
          explanation={
            <>
              Scope is decided before the function runs: the assignment <code>x = 5</code> makes <code>x</code> local to <code>f</code> on every line,
              including the <code>print</code> above it. At that point the local has no value yet, so Python raises <code>UnboundLocalError</code>. It
              never falls back to the global.
            </>
          }
        />
      </Section>

      <Section id="closures" title="Closures: functions that remember" eyebrow="Core">
        <p>
          A <strong>closure</strong> is an inner function that uses variables from an enclosing function. Those variables can&apos;t live in the
          enclosing frame (it disappears when the call returns), so Python moves them into <strong>cell</strong> objects that both functions share.
          The inner function keeps its cells in <code>__closure__</code>.
        </p>
        <ClosureCounters />
        <p>
          Cells hold <em>variables</em>, not snapshots of values. The function looks inside the cell when it is called, not when it is defined.
          That is the most famous closure bug in Python:
        </p>
        <LateBinding />
        <QuickCheck
          question={
            <>
              <code>fs = [lambda x: x * i for i in range(1, 4)]</code>. What is <code>[f(10) for f in fs]</code>?
            </>
          }
          options={["[10, 20, 30]", "[30, 30, 30]", "[10, 10, 10]", "NameError: i is not defined"]}
          answer={1}
          explanation={
            <>
              All three lambdas close over the same <code>i</code>, which ends at 3 when the comprehension finishes. Each call computes{" "}
              <code>10 * 3</code>. Bind the value at definition time with <code>lambda x, i=i: x * i</code>, or use{" "}
              <code>functools.partial(operator.mul, i)</code>.
            </>
          }
        />
      </Section>

      <Section id="decorators" title="Decorators: functions that wrap functions" eyebrow="Core">
        <p>
          A decorator is a function that takes a function and returns a replacement, usually a closure that calls the original. The <code>@</code>{" "}
          syntax is just shorthand applied once, at definition time:
        </p>
        <CodeBlock
          title="What @ means"
          code={`@timer
@lru_cache(maxsize=None)
def fib(n): ...

# is exactly
def fib(n): ...
fib = timer(lru_cache(maxsize=None)(fib))
# applied bottom-up (lru_cache first), but on a call the TOP wrapper runs first`}
          highlightLines={[7]}
        />
        <DecoratorLayers />
        <SubHeading>Writing one properly</SubHeading>
        <CodeBlock
          title="A decorator with arguments: three nested functions"
          code={`import functools, time

def retry(times=3, delay=0.1):          # 1. takes the options...
    def decorate(fn):                   # 2. ...returns the real decorator
        @functools.wraps(fn)            #    copy __name__, __doc__, __wrapped__
        def wrapper(*args, **kwargs):   # 3. the replacement: forwards anything
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except Exception:
                    if attempt == times:
                        raise
                    time.sleep(delay)
        return wrapper
    return decorate

@retry(times=5)        # retry(times=5) runs first and returns decorate
def fetch(url): ...`}
          highlightLines={[5, 6]}
        />
        <Callout kind="tip">
          <p>
            Always use <code>functools.wraps</code>. Without it the decorated function reports its name as <code>wrapper</code>, loses its docstring
            and signature in <code>help()</code>, and tools like pytest, Flask routing and <code>inspect</code> can&apos;t see the original (wraps
            also sets <code>__wrapped__</code>).
          </p>
        </Callout>
        <Callout kind="pitfall" title="lru_cache gotchas">
          <p>
            Arguments become a dict key, so they must be hashable (<code>fib([1, 2])</code> raises TypeError). <code>f(a=1, b=2)</code> and{" "}
            <code>f(b=2, a=1)</code> are cached separately. <code>maxsize=None</code> grows without bound. On methods the key includes{" "}
            <code>self</code>, which keeps every instance alive as long as the cache does.
          </p>
        </Callout>
      </Section>

      <Section id="args-kwargs" title="*args and **kwargs" eyebrow="Core">
        <p>
          In a <strong>definition</strong>, <code>*args</code> packs extra positional arguments into a tuple and <code>**kwargs</code> packs extra
          keyword arguments into a dict. In a <strong>call</strong>, <code>*</code> and <code>**</code> do the opposite: they unpack an iterable or a
          mapping into separate arguments. Decorators use both to forward any call unchanged.
        </p>
        <ArgsBinder />
        <CompareTable
          head={["Signature piece", "Meaning", "Example"]}
          rows={[
            [<code key="a">a, b=10</code>, "Positional-or-keyword, b has a default", "f(1), f(1, 2), f(a=1, b=2)"],
            [<code key="b">*args</code>, "Collects extra positionals as a tuple", "f(1, 2, 3, 4) → args = (3, 4)"],
            [
              <span key="c">
                <code>*, key</code> or after <code>*args</code>
              </span>,
              "Keyword-only: must be passed by name",
              "f(1, key=5)",
            ],
            [<code key="d">**kwargs</code>, "Collects unknown keywords as a dict", "f(1, key=5, x=6) → {'x': 6}"],
            [<code key="e">a, b, /</code>, "Positional-only (3.8+): can't be passed by name", "len(obj), not len(obj=...)"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "LEGB", body: "Reads search Local → Enclosing → Global → Built-in. Any assignment in a function makes that name local everywhere in it." },
            { title: "global / nonlocal", body: "Needed to rebind (not just read) a module or enclosing variable. nonlocal must find a binding at compile time." },
            { title: "Closures", body: "Inner functions keep captured variables in cells (__closure__); cells outlive the enclosing call." },
            { title: "Late binding", body: "Closures read the variable when called. Lambdas in a loop all see the last value; fix with i=i or a factory." },
            { title: "Decorators", body: "@d def f is f = d(f). Stacked: applied bottom-up, executed top-down. Use functools.wraps; recursion goes through all layers." },
            { title: "*args / **kwargs", body: "Pack extras into a tuple / dict in definitions; unpack iterables / mappings in calls." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a closure in Python?",
            a: (
              <p>
                A function that references variables from an enclosing function&apos;s scope and keeps them alive after that function has returned. Python
                stores each captured variable in a cell object shared by the outer and inner functions; the inner function holds its cells in{" "}
                <code>__closure__</code>. Classic uses: counters and accumulators, factories that configure a function, and decorators.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What does the @decorator syntax actually do?",
            a: (
              <p>
                <code>@deco</code> above <code>def f</code> runs <code>f = deco(f)</code> once, right after the function is defined. With arguments,{" "}
                <code>@deco(x)</code> means <code>f = deco(x)(f)</code>: <code>deco(x)</code> must return the real decorator. Stacked decorators apply from
                the bottom up, so the top one is the outermost wrapper and runs first on each call.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why does this raise UnboundLocalError: total = 0; def add(x): total += x?",
            a: (
              <p>
                <code>total += x</code> is an assignment, so the compiler marks <code>total</code> as local to <code>add</code>. When it runs, it tries
                to read the local <code>total</code> before it has a value. The global is never consulted. Use <code>global total</code>, or better,
                avoid hidden state: <code>def add(total, x): return total + x</code>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "[lambda: i for i in range(3)]: what do the functions return, and how do you fix it?",
            a: (
              <p>
                All return 2. The lambdas close over the variable <code>i</code> (one shared cell), not its value at creation, and they read it only when
                called, after the loop has finished. Fix by binding the value at definition time with a default argument (<code>lambda i=i: i</code>),
                with <code>functools.partial</code>, or with a factory function so each lambda gets its own scope.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Write a decorator that logs how long a function takes. What details matter?",
            a: (
              <>
                <p>
                  Accept and forward <code>*args, **kwargs</code>, return the wrapped function&apos;s result, use <code>time.perf_counter()</code> (monotonic,
                  high resolution), use <code>try/finally</code> if you also want timing on exceptions, and decorate the wrapper with{" "}
                  <code>@functools.wraps(fn)</code> so name, docstring and <code>__wrapped__</code> are preserved.
                </p>
                <p>
                  Bonus point: on a recursive function, every recursive call goes through the module-level name and therefore through the wrapper, so you
                  get one log line per call. Time a non-recursive entry point instead.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When are default argument values evaluated, and why does that matter?",
            a: (
              <p>
                Once, when the <code>def</code> (or <code>lambda</code>) statement runs. They are stored in <code>__defaults__</code> and shared by every
                call. That is why <code>def f(x, acc=[])</code> accumulates across calls (use <code>acc=None</code> and create the list inside), and also
                why <code>lambda i=i: i</code> fixes late binding: it snapshots the current value.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How does functools.lru_cache work, and what are its pitfalls?",
            a: (
              <p>
                It builds a key from the positional and keyword arguments and looks it up in a dict. With a bounded <code>maxsize</code>, each entry is
                also a node in a circular doubly linked list ordered by recency: a hit moves the node to the front, and a miss on a full cache evicts the
                least recently used node, all O(1). With <code>maxsize=None</code> it is a plain dict. Pitfalls: arguments must be hashable, keyword order
                creates distinct keys, unbounded caches leak memory, and caching methods stores <code>self</code> in the key, keeping instances alive.
                Inspect with <code>cache_info()</code>, reset with <code>cache_clear()</code>.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Explain the difference between nonlocal and global, and when nonlocal fails.",
            a: (
              <p>
                <code>global x</code> binds <code>x</code> in the module namespace (creating it on first assignment if needed). <code>nonlocal x</code>{" "}
                binds the nearest enclosing <em>function</em> scope&apos;s <code>x</code>, skipping the local scope and never reaching the module. It is
                resolved at compile time, so if no enclosing function assigns <code>x</code>, the code fails with{" "}
                <code>SyntaxError: no binding for nonlocal &apos;x&apos; found</code> before anything runs. Neither is needed just to <em>read</em> an outer
                variable or to mutate an outer object (<code>items.append(1)</code>); they are only needed to rebind the name.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
