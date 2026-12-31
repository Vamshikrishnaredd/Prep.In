import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { GeneratorDriver, IteratorProtocol, LazyPipeline, MemoryAtScale } from "./widgets/comprehensions-generators";

function TwoCooksPicture() {
  const left = Array.from({ length: 16 }, (_, i) => 32 + i * 6);
  return (
    <svg viewBox="0 0 260 164" className="h-auto w-full max-w-sm" role="img" aria-label="Left: 100 dosas made, 3 eaten. Right: 3 made, 3 eaten.">
      {left.map((y, i) => (
        <rect key={y} x={35} y={y} width={60} height={4} fill={i < 3 ? "#ea580c" : "#a1a1aa"} />
      ))}
      {[110, 116, 122].map((y) => (
        <rect key={y} x={165} y={y} width={60} height={4} fill="#ea580c" />
      ))}
      <g fontSize={11} textAnchor="middle" fill="#18181b">
        <text x={65} y={18} textAnchor="middle">all made first</text>
        <text x={195} y={18} textAnchor="middle">made when asked</text>
        <text x={65} y={143}>100 made</text>
        <text x={195} y={143}>3 made</text>
        <text x={65} y={158} fill="#c2410c">3 eaten</text>
        <text x={195} y={158} fill="#c2410c">3 eaten</text>
      </g>
    </svg>
  );
}

export default function ComprehensionsGenerators() {
  return (
    <>
      <Lead>
        <p>
          A dosa cook can make 100 dosas before anyone arrives. Or the cook can make one each time somebody asks. Then it rains after three customers.
          Which cook wasted less batter?
        </p>
        <p>
          Python gives you both cooks. The second one lets an 8 GB laptop read a 50 GB file.
        </p>
      </Lead>

      <BigIdea
        hook="Square brackets make everything now. Round brackets make one item each time you ask."
        because="An item that nobody asks for is never made."
        mnemonic="[ ] is a full box. ( ) is a tap: water comes when you open it."
      >
        <TwoCooksPicture />
      </BigIdea>

      <Section id="by-hand" title="A price list and a dosa stall" eyebrow="Start here">
        <p>
          You have four prices: ₹40, ₹15, ₹60 and ₹25. Keep the ones that are ₹30 or more. Then add ₹5 for a bag. Do it on paper first.
        </p>
        <CompareTable
          head={["Price", "30 or more?", "With bag"]}
          rows={[
            ["40", "yes", "45"],
            ["15", "no", "dropped"],
            ["60", "yes", "65"],
            ["25", "no", "dropped"],
          ]}
        />
        <p>
          The result is 45 and 65. In Python, a <strong>list</strong> is things in order, inside square brackets. A{" "}
          <strong>loop</strong> does the same work for each item.
        </p>
        <CodeBlock
          title="A for loop, then one line"
          code={`prices = [40, 15, 60, 25]
result = []                  # an empty list
for p in prices:             # take each price, call it p
    if p >= 30:              # 30 or more
        result.append(p + 5) # add to the end
print(result)
print([p + 5 for p in prices if p >= 30])   # the same, in one line`}
          output={`[45, 65]
[45, 65]`}
        />
        <p>
          <strong>In words:</strong> 40 and 60 pass, 15 and 25 fail. A colon <code>:</code> opens a block of indented lines.
        </p>
        <p>
          The last line is the same loop. It says what to make (<code>p + 5</code>), from where (<code>for p in prices</code>). It also says which to keep (
          <code>if p &gt;= 30</code>).
        </p>

        <SubHeading>The two cooks</SubHeading>
        <p>
          Cook A makes all 100 dosas first, then serves. Cook B makes one dosa each time somebody asks. Three customers come, then it rains. Cook A
          made 100 dosas. Cook B made 3.
        </p>
        <p>
          To get Cook B, use round brackets. Then <code>next()</code> asks for one item.
        </p>
        <QuickCheck
          kind="predict"
          question={
            <>
              <code>g = (p + 5 for p in prices if p &gt;= 30)</code>. This line has run, and nothing else. How many prices have had 5 added?
            </>
          }
          options={["0", "1", "2", "4"]}
          answer={0}
          explanation="None. The line only hires Cook B. No dosa is made until somebody asks."
        />
        <CodeBlock
          title="Ask for one at a time"
          code={`prices = [40, 15, 60, 25]
g = (p + 5 for p in prices if p >= 30)
print(next(g))               # ask once
print(next(g))               # ask again
print(next(g, "no more"))    # nothing left: print the backup value`}
          output={`45
65
no more`}
        />
        <p>
          <strong>In words:</strong> the first ask checks 40 and gives 45. The second skips 15 and gives 65. The third skips 25 and finds the end.
          Without the backup value, Python would raise an error called <code>StopIteration</code>.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The one-line loop", "comprehension"],
            ["Make everything at once (a list)", "eager"],
            ["Make one only when asked", "lazy (a generator)"],
            ["Ask for the next one", "next()"],
            ["Hand it over and wait", "yield"],
            ["No more left", "StopIteration"],
          ]}
        />
      </Section>

      <Section id="comprehensions" title="Four comprehensions, one shape" eyebrow="Basics">
        <p>
          Every comprehension has <em>what to make</em>, one or more <code>for</code> parts, and optional <code>if</code> filters. The brackets decide
          what you get. <code>[ ]</code> makes a list. <code>{"{ }"}</code> makes a <strong>set</strong>, a bag with no repeats.{" "}
          <code>{"{key: value}"}</code> makes a <strong>dict</strong>, a lookup. <code>( )</code> makes a generator. 
        </p>
        <CodeBlock
          title="Same loop, four containers"
          code={`words = ["data", "science", "data", "ml"]

print([len(w) for w in words])       # list
kinds = {w for w in words}           # set
print(sorted(kinds))                 # sorted, so the order is fixed
print({w: len(w) for w in words})    # dict
gen = (len(w) for w in words)        # generator: nothing computed yet
print(next(gen))                     # now one item is computed`}
          output={`[4, 7, 4, 2]
['data', 'ml', 'science']
{'data': 4, 'science': 7, 'ml': 2}
4`}
          highlightLines={[7]}
        />
        <p>
          <strong>In words:</strong> <code>len(w)</code> counts letters. The set and dict keep “data” once. The generator gives 4
          only when asked.
        </p>
        <p>
          An <code>if</code> <em>after</em> the <code>for</code> drops items. An <code>a if c else b</code>{" "}
          <em>before</em> the <code>for</code> drops nothing: it picks <code>a</code> or <code>b</code> for each item.
        </p>
        <CodeBlock
          title="Filter, choose, and two loops"
          code={`# range(5) gives 0, 1, 2, 3, 4.  x % 2 is the leftover after dividing by 2.
print([x for x in range(5) if x % 2])           # filter
print([x if x % 2 else 0 for x in range(5)])    # choose
print([(i, j) for i in range(2) for j in range(3) if j != i])`}
          output={`[1, 3]
[0, 1, 0, 3, 0]
[(0, 1), (0, 2), (1, 0), (1, 2)]`}
        />
        <p>
          <strong>In words:</strong> a leftover of 1 counts as true, so only 1 and 3 pass the filter. The second line keeps five items and turns the
          even ones into 0. In the third, <code>i</code> is the outer loop and <code>j</code> the inner one. <code>!=</code> means “not equal”.{" "}
          <code>(i, j)</code> is a <strong>tuple</strong>: a list that cannot change.
        </p>
        <p>
          In Python 3, the loop name (<code>p</code>, <code>w</code>, <code>x</code>) stays inside the comprehension. It does not leak out to the code
          around it.
        </p>
        <QuickCheck
          question={
            <>
              What does <code>[c * n for n in range(1, 3) for c in &quot;ab&quot;]</code> produce? Note: <code>range(1, 3)</code> gives 1 and 2, and{" "}
              <code>&quot;a&quot; * 2</code> is <code>&quot;aa&quot;</code>.
            </>
          }
          options={["['a', 'b', 'aa', 'bb']", "['a', 'aa', 'b', 'bb']", "['ab', 'abab']", "SyntaxError: c is used before it is defined"]}
          answer={0}
          explanation={
            <>
              The <code>for</code> parts nest left to right. So <code>n</code> is the outer loop and <code>c</code> the inner one. n = 1 gives{" "}
              <code>&apos;a&apos;, &apos;b&apos;</code>. Then n = 2 gives <code>&apos;aa&apos;, &apos;bb&apos;</code>. The “what to make” part is
              written first but runs innermost.
            </>
          }
        />
      </Section>

      <Section id="iterator-protocol" title="The protocol behind every loop" eyebrow="Core">
        <p>
          How does a <code>for</code> loop get items? Think of a book and a bookmark. The bookmark remembers where you are.
        </p>
        <p>
          The book is an <strong>iterable</strong>: anything you can loop over, such as a list, string, dict, file or range. The bookmark is an{" "}
          <strong>iterator</strong>: it hands out one item at a time and remembers its place. The rules they follow are the{" "}
          <strong>iterator protocol</strong>.
        </p>
        <p>
          <code>iter(x)</code> asks for a new iterator, by calling <code>x.__iter__()</code>. <code>next(it)</code> asks for one item, by calling{" "}
          <code>it.__next__()</code>. When nothing is left, it raises <code>StopIteration</code>: it sends an error signal.
        </p>
        <p>
          <code>for</code>, <code>list()</code>, <code>sum()</code>, comprehensions and <code>a, b = x</code> all use these same rules. First, a guess.
        </p>
        <QuickCheck
          kind="predict"
          question={
            <>
              <code>sq = (x * x for x in range(4))</code>, then <code>print(sum(sq), sum(sq))</code>. <code>sum</code> adds up all the items. What is
              printed?
            </>
          }
          options={["14 14", "14 0", "0 14", "TypeError: generator can't be summed twice"]}
          answer={1}
          explanation={
            <>
              A generator is an iterator, and an iterator can be used once. The first <code>sum</code> takes everything: 0 + 1 + 4 + 9 = 14. The second
              finds nothing, so the total is 0. There is no error. For two passes, build a list. In the figure below, choose “Using an iterator twice” to see why.
            </>
          }
        />
        <p>
          Press play or step. Watch the orange marker move under the list. That marker is the bookmark.
        </p>
        <IteratorProtocol />
        <p>
          Your own objects can follow these rules. A <code>class</code> is a blank form for making objects. <code>def</code> starts a function. <code>self</code> means “this object”. Names with two underscores, like <code>__iter__</code>, are ones Python calls for
          you. This code makes a countdown and a playlist.
        </p>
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
        yield from self.songs         # hand out the songs one by one

c = Countdown(3)
print(list(c))
print(list(c))                        # the same object again

p = Playlist(["Roja", "Jai Ho"])
print(list(p))
print(list(p))`}
          output={`[3, 2, 1]
[]
['Roja', 'Jai Ho']
['Roja', 'Jai Ho']`}
          highlightLines={[16]}
        />
        <p>
          <strong>In words:</strong> <code>c</code> counts 3, 2, 1 and is then used up. <code>n -= 1</code> means “take 1 away from n”. The playlist
          gives a <em>new</em> generator on every loop. So it works twice, even one loop inside another. In practice, prefer this form.
        </p>
      </Section>

      <Section id="lazy-pipelines" title="Lazy pipelines" eyebrow="Core">
        <p>
          People pass bricks hand to hand, with no pile in the middle. Generators can feed each other the same way, in a <strong>pipeline</strong>.
        </p>
        <p>
          The end of the chain asks, and one value travels down. Each step keeps only its paused spot, not a list. So memory does not grow with the
          data. Step through both versions and watch “values held now”.
        </p>
        <LazyPipeline />
        <p>
          The list version held up to 12 values, the generator version 1. Move the slider to see millions.
        </p>
        <MemoryAtScale />

        <SubHeading>The streaming pattern</SubHeading>
        <p>
          Reading data bit by bit like this is called <strong>streaming</strong>. This code counts the error lines in each hour of a log. A{" "}
          <strong>log</strong> is a file where a program writes what happened. Here <code>io.StringIO</code> is a pretend file made from text, so you can
          run it.
        </p>
        <CodeBlock
          title="Count errors per hour, one line at a time"
          code={`import io
from collections import Counter

log = io.StringIO("""2024-05-01T13:02 ERROR disk full
2024-05-01T13:10 INFO ok
2024-05-01T13:45 ERROR timeout
2024-05-01T14:05 ERROR timeout
""")

def read_lines(f):
    yield from f                    # a file already gives one line at a time

lines = read_lines(log)
errors = (ln for ln in lines if " ERROR " in ln)
hours = (ln[:13] for ln in errors)  # the first 13 characters: date and hour
per_hour = Counter(hours)           # counts each value
print(per_hour)`}
          output={`Counter({'2024-05-01T13': 2, '2024-05-01T14': 1})`}
          highlightLines={[11, 15]}
        />
        <p>
          <strong>In words:</strong> the INFO line is dropped. Two errors fall in hour 13 and one in hour 14. Nothing is read until{" "}
          <code>Counter</code> starts asking.
        </p>
        <p>
          For a real file, write <code>with open(path) as f:</code> and loop over <code>f</code>. The pipeline holds one line at a time. Only the
          counts grow, one entry for each hour that has an error. So a 50 GB log does not need 50 GB of memory.
        </p>
        <p>
          The <code>itertools</code> module has tools for pipelines: <code>islice</code> (take the first k), <code>takewhile</code>,{" "}
          <code>chain</code>, <code>groupby</code> and <code>count</code> (counts forever). So even an endless source works:{" "}
          <code>list(islice((n * n for n in count(1) if n % 2), 5))</code> is <code>[1, 9, 25, 49, 81]</code>. With square brackets inside, it would
          run until memory ran out.
        </p>
        <CompareTable
          head={["", "List comprehension [ ]", "Generator expression ( )"]}
          rows={[
            ["When it works", "Eager: all at once", "Lazy: one value per next()"],
            ["Memory", "O(n): grows with the items", "O(1): does not grow"],
            ["Reusable", "Yes, loop many times", "No, one pass"],
            ["len(), x[0], slices", "Yes", "No"],
            ["Stopping early (any, next, islice)", "Already paid for everything", "Stops computing early"],
            ["Best for", "Small data, many passes, jumping to any item", "Big or streaming data, pipelines, one pass"],
          ]}
        />
        <Trap
          title="“a generator takes a copy of my list when I create it”"
          wrong={
            <p>
              <code>x = [1, 2, 3]</code>, <code>g = (i for i in x)</code>, <code>x.append(4)</code>. You expect <code>list(g)</code> to be{" "}
              <code>[1, 2, 3]</code>.
            </p>
          }
          right={
            <p>
              <code>list(g)</code> is <code>[1, 2, 3, 4]</code>. The first <code>in</code> part runs at once, the rest waits. So <code>x = [9]</code> would not
              change <code>g</code>, but <code>append</code> does.
            </p>
          }
          why="g reads the same list later. For a fixed copy, write (i for i in list(x))."
        />
      </Section>

      <Section id="yield" title="yield: a function that can pause" eyebrow="Advanced">
        <p>
          A normal function is a cook who makes the order, hands it over and goes home. With <code>yield</code>, the cook hands over one dosa, waits,
          and carries on from there.
        </p>
        <p>
          A function with <code>yield</code> inside is a <strong>generator function</strong>. Calling it runs none of its lines. You get back a
          generator object. The lines run when you call <code>next()</code>, and stop at the next <code>yield</code>.
        </p>
        <p>
          While it waits, Python keeps its place and variables, called a <strong>frame</strong>. This is the easiest way to write an iterator.
        </p>
        <p>
          You can also send a value back in. <code>g.send(v)</code> wakes the generator, and the paused <code>yield</code> becomes <code>v</code>{" "}
          inside it. Such a two-way generator is called a <strong>coroutine</strong>. In the figure, press <code>next(g)</code> first. Then try the
          other buttons and other programs.
        </p>
        <GeneratorDriver />
        <SubHeading>What yield from adds</SubHeading>
        <p>
          <code>yield from sub</code> means “hand out everything from <code>sub</code>, one by one”. The inner one is called the{" "}
          <strong>sub-generator</strong>. This code flattens lists inside lists.
        </p>
        <CodeBlock
          title="Flatten nested lists with yield from"
          code={`def flatten(items):
    for x in items:
        if isinstance(x, list):      # is x a list?
            yield from flatten(x)    # hand the job to a sub-generator
        else:
            yield x

print(list(flatten([1, [2, [3, 4]], 5])))`}
          output={`[1, 2, 3, 4, 5]`}
        />
        <p>
          <strong>In words:</strong> 1 and 5 are handed out directly. For <code>[2, [3, 4]]</code> the function opens a new copy of itself, which opens
          another for <code>[3, 4]</code>.
        </p>
        <Callout kind="note" title="Going deeper: a full two-way pipe">
          <p>
            It looks like <code>for v in sub: yield v</code>, but does more. Values you <code>send()</code> and errors you <code>throw()</code> in go
            straight to the sub-generator. <code>close()</code>, which stops a generator, is passed on too. When the sub-generator returns a value,
            that value becomes the result of <code>yield from</code>. <code>await</code> was built on this before <code>async def</code> got its own
            spelling.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What are the three parts of [p + 5 for p in prices if p >= 30]?", back: "What to make, from where, which to keep." },
            { front: "[ ] and ( ) around the same loop: what is the difference?", back: "[ ] builds the whole list now. ( ) makes one item per next()." },
            { front: "What do iter() and next() do?", back: "iter(x) gives an iterator. next(it) gives one item, or raises StopIteration when none are left." },
            { front: "Why does a generator use so little memory?", back: "It stores no results, only its place and variables." },
            { front: "Why can a list be looped twice but a generator only once?", back: "Each loop asks the list for a new iterator. A generator is its own iterator, so its place stays at the end." },
            { front: "Is (x for x in a) a tuple?", back: "No. It is a generator. Use tuple(x for x in a) for a tuple." },
            { front: "Does calling a function that has yield run its first line?", back: "No. The first next() runs it up to the first yield." },
            { front: "Prices 40, 15, 60, 25. Keep 30 or more, add 5. Result?", back: "[45, 65]. 15 and 25 are dropped." },
          ]}
        />
        <Connections
          items={[
            { href: "/python/functions-closures-decorators", title: "Functions, closures and decorators", why: "Functions also keep values alive between calls." },
            { href: "/python/data-structures", title: "Data structures", why: "The list, set and dict that comprehensions build." },
            { href: "/python/names-and-objects", title: "Names and objects", why: "Why x.append(4) changes what g sees." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Brackets decide", body: "[ ] list, { } set or dict (with k: v), ( ) lazy generator. for parts nest left to right." },
            { title: "Iterator protocol", body: "iter(x) gives an iterator. next(it) gives a value or raises StopIteration. for loops catch it for you." },
            { title: "Iterators are one-shot", body: "An iterator's __iter__ returns itself, so a second pass over a generator gives nothing." },
            { title: "Lazy means pulled", body: "One item at a time: O(1) memory, and you can stop early." },
            { title: "Generator functions", body: "Calling one runs nothing. next() runs up to the next yield. return raises StopIteration with the value." },
            { title: "send and yield from", body: "send(v) makes the paused yield equal v. yield from passes things both ways." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What's the difference between a list comprehension and a generator expression?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a list makes everything now, and a generator makes one item when asked.
                </p>
                <p>
                  A list stores every result: O(n) memory, reusable, with <code>len</code> and positions. A generator expression is a lazy iterator: O(1)
                  memory, one pass, and it can stop early.
                </p>
                <p>
                  Use a generator for one pass over big data, such as <code>sum(x * x for x in big)</code>. Use a list to read results again or by position.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What does yield do, compared with return?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> <code>return</code> ends the function, and <code>yield</code> pauses it.
                </p>
                <p>
                  <code>return</code> throws the frame away. <code>yield</code> keeps it, with its variables and position. It can yield many times. When the function returns or
                  ends, it raises <code>StopIteration</code>, which carries the return value.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What's the difference between an iterable and an iterator?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> an iterable can be looped over, and an iterator is the bookmark that does the looping.
                </p>
                <p>
                  An iterable usually has <code>__iter__</code> and can produce iterators: lists, dicts, strings, files, ranges. An iterator has{" "}
                  <code>__next__</code>, remembers a position, and its <code>__iter__</code> returns itself. A list gives a new iterator to each loop. An iterator, such as a generator or a file, is used up by one pass.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How would you count error lines per hour in a 50 GB log on a machine with 8 GB of RAM?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> read it one line at a time and keep only the counts.
                </p>
                <p>
                  A file object gives one line at a time. So chain generators: keep the error lines, cut each one down to its hour, and feed that into{" "}
                  <code>collections.Counter</code>. Memory holds about one line plus one counter entry per hour. It does not grow with the number of
                  lines. Do not call <code>f.readlines()</code> or <code>f.read()</code>, which load the whole file. For speed, count chunks in parallel processes and merge.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "My second loop over the same generator prints nothing. Why, and how do I fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the first loop used it up.
                </p>
                <p>
                  A generator is an iterator, so after one pass the next loop gets <code>StopIteration</code> at once. Fixes: keep{" "}
                  <code>list(gen)</code> if it fits in memory, or make a new generator for each pass. Or write a class whose{" "}
                  <code>__iter__</code> is a generator function. <code>itertools.tee</code> helps when two readers
                  move nearly in step.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What does yield from do that a for loop with yield doesn't?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it passes messages both ways and gives you the inner return value.
                </p>
                <p>
                  <code>send()</code> values and <code>throw()</code> errors go on to the sub-generator. <code>close()</code> is passed
                  on. The sub-generator&apos;s <code>return</code> value becomes the value of the expression: <code>r = yield from inner()</code>. A
                  plain <code>for v in sub: yield v</code> passes values out, but does not forward what you send in, and loses the return value.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why must you call next() before send() on a new generator, and how does this relate to async/await?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a new generator is not waiting at any <code>yield</code> yet, so there is nowhere to put the value.
                </p>
                <p>
                  <code>send(v)</code> delivers <code>v</code> as the value of the <em>currently paused</em> <code>yield</code>. Sending anything except{" "}
                  <code>None</code> (Python&apos;s “nothing”) to a new generator raises{" "}
                  <code>TypeError: can&apos;t send non-None value to a just-started generator</code>. So call <code>next(g)</code> or{" "}
                  <code>send(None)</code> first. This is priming.
                </p>
                <p>
                  asyncio, for waiting on many things at once, was first built on send and <code>yield from</code>. Its event loop resumes each paused coroutine with the result it waited for. <code>async def</code> and <code>await</code> (PEP
                  492) later gave the same idea its own words.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
