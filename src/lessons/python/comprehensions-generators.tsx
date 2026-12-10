import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { GeneratorDriver, IteratorProtocol, LazyPipeline, MemoryAtScale } from "./widgets/comprehensions-generators";

export default function ComprehensionsGenerators() {
  return (
    <>
      <Lead>
        <p>
          &quot;What&apos;s the difference between <code>[x for x in data]</code> and <code>(x for x in data)</code>?&quot; sounds like trivia, but the
          answer (eager vs lazy evaluation) is how you process a 50 GB file on an 8 GB laptop. This lesson takes you from comprehension syntax to the
          iterator protocol, lazy pipelines, and generators you drive by hand with <code>send</code> and <code>yield from</code>.
        </p>
      </Lead>

      <Section id="comprehensions" title="Four comprehensions, one shape" eyebrow="Basics">
        <p>
          A comprehension is a loop that builds a collection in one expression: <em>output expression</em>, then one or more <code>for</code> clauses,
          then optional <code>if</code> filters. The brackets decide what gets built.
        </p>
        <CodeBlock
          title="Same loop, four containers"
          code={`words = ["data", "science", "data", "ml"]

[len(w) for w in words]            # list:  [4, 7, 4, 2]
{w for w in words}                 # set:   {'data', 'science', 'ml'}
{w: len(w) for w in words}         # dict:  {'data': 4, 'science': 7, 'ml': 2}
(len(w) for w in words)            # generator: nothing computed yet!

[x for x in range(5) if x % 2]           # filter:    [1, 3]
[x if x % 2 else 0 for x in range(5)]    # transform: [0, 1, 0, 3, 0]
[(i, j) for i in range(2) for j in range(3) if j != i]
# for-clauses nest left to right, like the loops you'd write:
# [(0, 1), (0, 2), (1, 0), (1, 2)]`}
          highlightLines={[6]}
        />
        <p>
          Two rules people mix up: an <code>if</code> <em>after</em> the <code>for</code> filters items out; an <code>a if c else b</code>{" "}
          <em>before</em> the <code>for</code> transforms every item. And in Python 3 the loop variable stays inside the comprehension: it doesn&apos;t
          leak into the surrounding scope.
        </p>
        <QuickCheck
          question={
            <>
              What does <code>[c * n for n in range(1, 3) for c in &quot;ab&quot;]</code> produce?
            </>
          }
          options={["['a', 'b', 'aa', 'bb']", "['a', 'aa', 'b', 'bb']", "['ab', 'abab']", "SyntaxError: c is used before it is defined"]}
          answer={0}
          explanation={
            <>
              The <code>for</code> clauses nest left to right, so <code>n</code> is the outer loop and <code>c</code> the inner one: n = 1 gives{" "}
              <code>&apos;a&apos;, &apos;b&apos;</code>, then n = 2 gives <code>&apos;aa&apos;, &apos;bb&apos;</code>. The output expression comes first in the
              text but runs innermost.
            </>
          }
        />
      </Section>

      <Section id="iterator-protocol" title="The protocol behind every loop" eyebrow="Core">
        <p>
          <code>for</code>, <code>list()</code>, <code>sum()</code>, unpacking and comprehensions all speak one tiny protocol. An{" "}
          <strong>iterable</strong> (list, str, dict, file, range) can produce an iterator via <code>__iter__</code>. An <strong>iterator</strong>{" "}
          produces values via <code>__next__</code> and signals the end by raising <code>StopIteration</code>.
        </p>
        <IteratorProtocol />
        <CodeBlock
          title="Two ways to make your own class iterable"
          code={`class Countdown:                      # an iterator: keeps its own position
    def __init__(self, start):
        self.n = start
    def __iter__(self):
        return self
    def __next__(self):
        if self.n <= 0:
            raise StopIteration
        self.n -= 1
        return self.n + 1

class Playlist:                       # an iterable: hands out fresh iterators
    def __init__(self, songs):
        self.songs = songs
    def __iter__(self):
        yield from self.songs         # a generator is an iterator, for free

list(Countdown(3))                    # [3, 2, 1]`}
          highlightLines={[16]}
        />
        <Callout kind="tip">
          <p>
            The second form is what you want in practice: because <code>__iter__</code> returns a <em>new</em> generator each time,{" "}
            <code>Playlist</code> can be looped over many times (even in nested loops), while a <code>Countdown</code> object is used up after one
            pass.
          </p>
        </Callout>
        <QuickCheck
          question={
            <>
              <code>sq = (x * x for x in range(4))</code>, then <code>print(sum(sq), sum(sq))</code>. Output?
            </>
          }
          options={["14 14", "14 0", "0 14", "TypeError: generator can't be summed twice"]}
          answer={1}
          explanation={
            <>
              A generator is an iterator, and iterators are one-shot. The first <code>sum</code> drains it (0 + 1 + 4 + 9 = 14); the second gets{" "}
              <code>StopIteration</code> immediately and returns the empty sum, 0. No error: an exhausted iterator just looks empty. If you need two passes,
              build a list or recreate the generator.
            </>
          }
        />
      </Section>

      <Section id="lazy-pipelines" title="Lazy pipelines" eyebrow="Core">
        <p>
          Chaining generators builds a pipeline where the <strong>consumer pulls</strong> values one at a time. Each stage holds a single paused frame,
          not a list, so memory stays constant however much data flows through. Step through both versions:
        </p>
        <LazyPipeline />
        <p>The difference that was 12 values versus 1 above becomes gigabytes at real scale:</p>
        <MemoryAtScale />
        <SubHeading>The streaming pattern</SubHeading>
        <CodeBlock
          title="Count errors per hour in a log far bigger than RAM"
          code={`from collections import Counter

def read_lines(path):
    with open(path) as f:
        yield from f                    # a file object is already a lazy iterator of lines

lines  = read_lines("app.log")                          # 50 GB, never fully loaded
errors = (ln for ln in lines if " ERROR " in ln)
hours  = (ln[:13] for ln in errors)                     # '2024-05-01T13'
per_hour = Counter(hours)                               # the only thing that grows: one key per hour`}
          highlightLines={[5, 9]}
        />
        <p>
          <code>itertools</code> is the toolbox for these pipelines: <code>islice</code> (take the first k), <code>takewhile</code>,{" "}
          <code>chain</code>, <code>groupby</code>, <code>count</code> (an infinite counter). Laziness even makes infinite sources usable:{" "}
          <code>list(islice((n * n for n in count(1) if n % 2), 5))</code> is <code>[1, 9, 25, 49, 81]</code>, while the list-comprehension version
          would run forever.
        </p>
        <CompareTable
          head={["", "List comprehension [ ]", "Generator expression ( )"]}
          rows={[
            ["Evaluation", "Eager: all at once", "Lazy: one value per next()"],
            ["Memory", "O(n)", "O(1)"],
            ["Reusable", "Yes, iterate many times", "No, single pass"],
            ["len(), indexing, slicing", "Yes", "No"],
            ["Short-circuits (any, next, islice)", "Already paid for everything", "Stops computing early"],
            ["Best for", "Small data, multiple passes, random access", "Big or streaming data, pipelines, one pass"],
          ]}
        />
        <Callout kind="pitfall">
          <p>
            A generator expression evaluates its <em>first</em> iterable immediately and everything else lazily. In{" "}
            <code>g = (i for i in x)</code>, rebinding <code>x = [9]</code> afterwards doesn&apos;t affect <code>g</code>, but mutating the original list
            (<code>x.append(4)</code>) does, because <code>g</code> iterates that same list object later.
          </p>
        </Callout>
      </Section>

      <Section id="yield" title="yield: a function that can pause" eyebrow="Advanced">
        <p>
          A function containing <code>yield</code> is a <strong>generator function</strong>. Calling it runs none of the body: it returns a generator
          object wrapping a frame. Each <code>next()</code> resumes the frame where it left off, locals intact, until the next <code>yield</code>.
          That makes generators the simplest way to write an iterator, and with <code>send()</code> they become coroutines that receive values too.
        </p>
        <GeneratorDriver />
        <SubHeading>What yield from adds</SubHeading>
        <p>
          <code>yield from sub</code> looks like <code>for v in sub: yield v</code>, but it is a full two-way pipe: values you <code>send()</code> and
          exceptions you <code>throw()</code> go straight to the sub-generator, <code>close()</code> is forwarded to it, and when the sub-generator
          returns, its return value becomes the value of the <code>yield from</code> expression. That plumbing is exactly what <code>await</code> was
          built on before <code>async def</code> got its own syntax.
        </p>
        <CodeBlock
          title="Recursive flatten with yield from"
          code={`def flatten(items):
    for x in items:
        if isinstance(x, list):
            yield from flatten(x)    # delegate to a sub-generator
        else:
            yield x

list(flatten([1, [2, [3, 4]], 5]))`}
          output="[1, 2, 3, 4, 5]"
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Brackets decide", body: "[ ] list, { } set or dict (with k: v), ( ) lazy generator. for-clauses nest left to right." },
            { title: "Iterator protocol", body: "iter(x) → iterator; next(it) → value or StopIteration. for loops catch StopIteration for you." },
            { title: "Iterators are one-shot", body: "An iterator's __iter__ returns itself, so a second pass over a generator yields nothing." },
            { title: "Lazy = pull-based", body: "Generator pipelines process one item at a time: O(1) memory, early exit with next/any/islice." },
            { title: "Generator functions", body: "Calling one runs nothing. next() resumes the frame to the next yield; return raises StopIteration(value)." },
            { title: "send / yield from", body: "send(v) makes the paused yield evaluate to v (prime with next first). yield from delegates both ways and returns the sub-result." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What's the difference between a list comprehension and a generator expression?",
            a: (
              <p>
                A list comprehension runs immediately and stores every result: O(n) memory, reusable, supports <code>len</code> and indexing. A generator
                expression returns a lazy iterator that computes one value per <code>next()</code>: O(1) memory, single pass, and it can stop early. Use a
                generator when you iterate once over large or streaming data (<code>sum(x * x for x in big)</code>), a list when you need the results
                more than once or need random access.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What does yield do, compared with return?",
            a: (
              <p>
                <code>return</code> ends the function and discards its frame. <code>yield</code> hands a value to the caller and <em>suspends</em> the
                frame, keeping all locals and the position, so the next <code>next()</code> continues from that line. A generator function can yield many
                times; when it finally returns (or falls off the end), the generator raises <code>StopIteration</code>, carrying the return value.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What's the difference between an iterable and an iterator?",
            a: (
              <p>
                An iterable has <code>__iter__</code> and can produce iterators (lists, dicts, strings, files, ranges). An iterator has{" "}
                <code>__next__</code>, remembers a position, and its <code>__iter__</code> returns itself. A list can be looped over any number of times
                because each loop asks it for a fresh iterator; an iterator (including a generator or a file object) is consumed by one pass.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you count error lines per hour in a 50 GB log on a machine with 8 GB of RAM?",
            a: (
              <p>
                Stream it. A file object yields one line at a time, so chain generators: filter error lines, map each to its hour prefix, and feed that into
                a <code>collections.Counter</code>. Memory is one line plus one counter entry per hour, independent of file size. Never call{" "}
                <code>f.readlines()</code> or <code>f.read()</code>, which materialize the whole file. For more speed, process chunks in parallel processes
                and merge the counters.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "My second loop over the same generator prints nothing. Why, and how do I fix it?",
            a: (
              <p>
                Generators are iterators, and iterators are exhausted after one pass: the second loop immediately gets <code>StopIteration</code>. Fixes:
                materialize once with <code>list(gen)</code> if it fits in memory, recreate the generator for each pass, write a class whose{" "}
                <code>__iter__</code> is a generator function (a fresh iterator per loop), or use <code>itertools.tee</code> for two lockstep consumers.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What does yield from do that a for loop with yield doesn't?",
            a: (
              <p>
                It delegates fully. <code>send()</code> values and <code>throw()</code>n exceptions are forwarded to the sub-generator instead of being
                swallowed, <code>close()</code> is propagated, and the sub-generator&apos;s <code>return</code> value becomes the value of the{" "}
                <code>yield from</code> expression (<code>r = yield from inner()</code>). A plain <code>for v in sub: yield v</code> passes values out
                but ignores everything sent in and loses the return value.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why must you call next() before send() on a new generator, and how does this relate to async/await?",
            a: (
              <p>
                <code>send(v)</code> delivers <code>v</code> as the value of the <em>currently paused</em> <code>yield</code> expression. A new generator
                hasn&apos;t reached any yield, so sending a non-None value raises{" "}
                <code>TypeError: can&apos;t send non-None value to a just-started generator</code>; <code>next(g)</code> (or <code>send(None)</code>) primes
                it. Coroutines built on this send/yield-from machinery were the basis of asyncio: an event loop resumes each paused coroutine with the result
                it was waiting for. <code>async def</code>/<code>await</code> (PEP 492) formalized the same idea with dedicated syntax.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
