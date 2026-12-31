import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { MinStackDemo, MonotonicStack, ParenChecker, SlidingMaxDeque, StackQueueGame } from "./widgets/stacks-queues";

/** Left: a stack (in and out at the top). Right: a queue (in at the back, out at the front). */
function PileAndLinePicture() {
  const words: [number, number, string][] = [
    [40, 22, "in"], [70, 22, "out"], [55, 78, "green"], [55, 98, "blue"], [55, 118, "red"], [55, 144, "stack"],
    [126, 77, "out"], [240, 77, "in"], [153, 94, "A"], [183, 94, "B"], [213, 94, "C"], [153, 120, "front"], [213, 120, "back"], [183, 144, "queue"],
  ];
  return (
    <svg viewBox="0 0 260 152" className="h-auto w-full max-w-sm" role="img" aria-label="A plate pile open at the top, and a line with a front and a back">
      <path d="M108 12V140" stroke="#e4e4e7" />
      <path d="M40 30V61M35 53L40 61L45 53M70 62V31M65 39L70 31L75 39M136 90H116M123 85L115 90L123 95M250 90H230M237 85L229 90L237 95" fill="none" stroke="#4f46e5" strokeWidth={2.5} />
      {["#bbf7d0", "#bfdbfe", "#fecaca"].map((color, k) => (
        <rect key={color} x={20} y={66 + 20 * k} width={70} height={16} rx={8} fill={color} />
      ))}
      {[153, 183, 213].map((x) => (
        <circle key={x} cx={x} cy={90} r={12} fill="#f4f4f5" stroke="#71717a" />
      ))}
      {words.map(([x, y, word]) => (
        <text key={`${x}-${y}`} x={x} y={y} fontSize={11} textAnchor="middle" fill="#18181b">
          {word}
        </text>
      ))}
    </svg>
  );
}

export default function StacksQueues() {
  return (
    <>
      <Lead>
        <p>
          You wash a red, a blue and a green plate, and pile them up. Which one do you pick up first? At a ticket counter, Asha, Ben and Chitra line
          up. Who gets a ticket first?
        </p>
        <p>
          The pile gives back the newest thing, the line the oldest. Many coding problems get short once you see which order they need.
        </p>
      </Lead>

      <BigIdea
        hook="A stack gives you back the newest thing first. A queue gives you back the oldest thing first."
        because="A pile is open only at the top. A line lets people in at one end and out at the other."
      >
        <PileAndLinePicture />
      </BigIdea>

      <Section id="by-hand" title="Plates, a ticket line and boxes" eyebrow="Start here">
        <p>
          <strong>Plates.</strong> You put on red, blue, green. They come off as green, blue, red: last in, first out.
        </p>
        <QuickCheck
          kind="predict"
          question="You put on red, then blue. You take one plate off. Then you put on green, and take off everything. In what order do all three plates leave?"
          options={["green, blue, red", "blue, green, red", "red, blue, green", "blue, red, green"]}
          answer={1}
          explanation="Blue leaves at once: it is on top then. Green lands on red. “Newest first” means newest of the things still in the pile."
        />
        <p>
          <strong>The ticket counter.</strong> Asha, Ben, Chitra come in this order and are served in this order: first in, first out.
        </p>
        <p>
          <strong>Boxes inside boxes.</strong> You open a big round box <code>(</code>. Inside it you open a small square box <code>[</code>. You must
          close the small one first. So <code>( [ ] )</code> is fine, and <code>( [ ) ]</code> is not.
        </p>
        <p>
          Check it with a pile of notes. Open a box: add a note. Close a box: the top note must be the same kind, so take it off. At the end the pile
          must be empty. Here is <code>( [ ) ]</code>:
        </p>
        <CompareTable
          head={["Sign", "What you do", "Pile (bottom first)"]}
          rows={[
            ["1: (", "add a note", "("],
            ["2: [", "add a note", "( ["],
            ["3: )", "top is [", "wrong: stop"],
          ]}
        />
        <p>Wrong after 3 signs.</p>
        <p>
          Now in Python. A list&apos;s <code>append</code> adds at the end and <code>pop()</code> removes the last item. A{" "}
          <code>deque</code> (say “deck”) is open at both ends: <code>popleft()</code> removes the first item.
        </p>
        <CodeBlock
          title="Plates and the ticket line"
          code={`from collections import deque

pile = []
for plate in ["red", "blue", "green"]:
    pile.append(plate)
print("plates:", pile.pop(), pile.pop(), pile.pop())

line = deque()
for name in ["Asha", "Ben", "Chitra"]:
    line.append(name)
print("served:", line.popleft(), line.popleft(), line.popleft())`}
          output={`plates: green blue red
served: Asha Ben Chitra`}
        />
        <p>
          <strong>In words:</strong> <code>pop()</code> takes green first; <code>popleft()</code> takes Asha first.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The pile of plates or notes", "stack"],
            ["Put something on the pile", "push"],
            ["Take the top thing off", "pop"],
            ["Look at the top, without taking it", "peek"],
            ["The line at the counter", "queue"],
            ["Join at the back", "enqueue (append)"],
            ["Leave at the front", "dequeue (popleft)"],
            ["A line open at both ends", "deque"],
          ]}
        />
        <p>
          Stacks and queues are <strong>data structures</strong>: ways to keep things so some steps are cheap.
        </p>
      </Section>

      <Section id="lifo-fifo" title="Two orders: last in first out, first in first out" eyebrow="Basics">
        <p>
          The stack&apos;s rule is called <strong>LIFO</strong> (last in, first out). The queue&apos;s is <strong>FIFO</strong> (first in, first out).
        </p>
        <p>
          In both, one add or remove costs the same however many items there are: <strong>O(1)</strong>. In the game, guess which letter comes out,
          then switch kinds.
        </p>
        <StackQueueGame />
        <CompareTable
          head={["", "Stack", "Queue", "Deque"]}
          rows={[
            ["Add", "push to top", "enqueue at back", "either end"],
            ["Remove", "pop from top (newest)", "dequeue from front (oldest)", "either end"],
            ["Python", "list: append / pop()", "collections.deque: append / popleft()", "deque: append / appendleft, pop / popleft"],
            ["Typical uses", "matching, undo, DFS, parsing, monotonic stack", "BFS, scheduling, buffering, level order", "sliding windows, 0-1 BFS, palindromes"],
          ]}
        />
        <Callout kind="note" title="Going deeper: the words in the last row">
          <p>
            <strong>DFS</strong> follows one path to its end. <strong>BFS</strong> looks nearby first, ring by ring; level order is BFS on a tree.
            Parsing means reading text by its structure. 0-1 BFS is for steps that cost 0 or 1. A palindrome reads the same both ways.
          </p>
        </Callout>
        <p>This code shows one slow choice.</p>
        <CodeBlock
          title="Use the right Python container"
          code={`from collections import deque

stack = []
stack.append(1); stack.append(2)
print(stack.pop())

queue = deque()
queue.append(1); queue.append(2)
print(queue.popleft())

bad_queue = [1, 2]
print(bad_queue.pop(0))`}
          highlightLines={[12]}
          output={`2
1
1`}
        />
        <p>
          <strong>In words:</strong> the stack gives 2, the newest; the queue gives 1, the oldest. <code>pop(0)</code> also gives 1, but every other
          item moves one place left.
        </p>
        <p>
          With n items that is about n moves, written <strong>O(n)</strong>: twice the items, twice the work.
        </p>
      </Section>

      <Section id="brackets" title="Matching brackets" eyebrow="Core">
        <p>
          Brackets sit inside each other like the boxes. An <strong>opener</strong> is <code>(</code>, <code>[</code> or <code>{"{"}</code>; a{" "}
          <strong>closer</strong> is its partner. The stack holds the openers still waiting, newest on top.
        </p>
        <p>This code is the pile of notes.</p>
        <CodeBlock
          title="The pile of notes in code"
          code={`def check(s):
    match = {")": "(", "]": "[", "}": "{"}
    notes = []
    for step, ch in enumerate(s, 1):
        if ch in match:
            if not notes or notes[-1] != match[ch]:
                return f"wrong after {step} signs"
            notes.pop()
        else:
            notes.append(ch)
    return "not closed" if notes else "fine"

for s in ["([])", "([)]", "(("]:
    print(s, check(s))`}
          output={`([]) fine
([)] wrong after 3 signs
(( not closed`}
        />
        <p>
          <strong>In words:</strong> for <code>([)]</code>, <code>)</code> needs <code>(</code> on top but finds <code>[</code>. For <code>((</code>,
          two notes are left. <code>enumerate(s, 1)</code> gives each sign with its position, from 1. <code>notes[-1]</code> is the top.{" "}
          <code>match[ch]</code> is the opener for that closer. <code>f&quot;…&quot;</code> puts values into text.
        </p>
        <p>In the figure, pick or type brackets, press play, and watch the top.</p>
        <ParenChecker />
        <QuickCheck
          question="For a string of only '(' and ')', a counter (+1 for open, −1 for close, never negative, zero at the end) is enough. Why does that fail with three bracket types?"
          options={[
            "It doesn't fail; use three counters",
            "Counts can't see order: '([)]' has balanced counts of each type but the pairs cross",
            "Counters overflow on long strings",
            "Because ']' has a different ASCII code",
          ]}
          answer={1}
          explanation={
            <>
              With one type, any closer matches any opener. Only the count matters, so the stack shrinks to one number (O(1) extra space). With
              several types, the closer must match the <em>newest</em> open bracket. A count forgets which one is newest. A stack remembers.
            </>
          }
        />
      </Section>

      <Section id="monotonic" title="Monotonic stacks: the next greater element" eyebrow="Core">
        <p>
          “For each day, how many days until a warmer one?” The plain way looks ahead from every day. With twice as many days, that can be four times
          the work: <strong>O(n²)</strong>.
        </p>
        <p>
          Instead, keep the days that still <em>wait</em> on a stack. Say the days are 30°, 28°, 32°. The 32° day answers both: 28° waited 1 day, 30°
          waited 2. From bottom to top the waiting temperatures never go up, so it is a <strong>monotonic stack</strong> (kept in one order). Such
          problems ask for the “next greater element”.
        </p>
        <p>The figure has eight new days. Watch who leaves.</p>
        <MonotonicStack />
        <p>
          A <code>while</code> inside a <code>for</code> looks like O(n²). But each day is pushed once and popped at most once: at most 2n steps. So
          the total is <strong>O(n)</strong>, or <strong>amortized</strong> (averaged) O(1) per day.
        </p>
        <p>Other questions change only the order and pop rule.</p>
        <CompareTable
          head={["Question", "Stack holds values that are…", "Pop when the new value is…"]}
          rows={[
            ["Next greater element", "decreasing (equal ones may stay)", "greater than the top"],
            ["Next smaller element", "increasing (equal ones may stay)", "smaller than the top"],
            ["Previous greater element", "decreasing", "≥ the top (then the top that remains is the answer)"],
            ["Largest rectangle in a histogram", "increasing heights", "smaller than the top (the popped bar's rectangle ends here)"],
          ]}
        />
        <p>A histogram is a row of bars.</p>
        <QuickCheck
          question="A monotonic-stack solution has a while loop nested inside a for loop over n elements. What is its time complexity?"
          options={["O(n²): nested loops multiply", "O(n log n)", "O(n): every element is pushed once and popped at most once", "O(n·k) where k is the stack size"]}
          answer={2}
          explanation={
            <>
              Nested loops multiply when the inner loop starts its work again each time. Here it eats items that never come back, so it runs at most n
              times in the whole run.
            </>
          }
        />
      </Section>

      <Section id="deque" title="Deques: sliding window maximum" eyebrow="Advanced">
        <p>
          A window, say 3 numbers wide, slides along a row. What is the biggest number in each window?
        </p>
        <p>
          A <strong>deque</strong> (double-ended queue) adds and removes at both ends in O(1). New numbers join at the back; old ones drop off the
          front. Keep it going down from front to back, so the front is the biggest. It stores each number&apos;s <strong>index</strong> (position,
          from 0).
        </p>
        <SlidingMaxDeque />
        <Callout kind="intuition">
          <p>
            A new value x arrives. An older value that is x or smaller can never be the biggest again, because x stays longer. So you throw it away.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: a heap also works">
          <p>
            A <strong>heap</strong> hands you its biggest item quickly. It solves this in O(n log n), but old entries must be removed later, when they
            reach the top (lazy deletion).
          </p>
        </Callout>
        <SubHeading>Queues drive breadth-first search</SubHeading>
        <p>
          A <strong>graph</strong> is places joined by roads. In <strong>breadth-first search</strong> (BFS), the queue returns places in the order
          found. So places 1 step away come before places 2 steps away. A stack instead gives a depth-first walk.
        </p>
        <p>This code finds the fewest steps across a grid (0 is floor, 1 is wall).</p>
        <CodeBlock
          title="BFS shortest path on a grid where every step costs 1"
          code={`from collections import deque

def shortest_path(grid, start, goal):
    rows, cols = len(grid), len(grid[0])
    q = deque([(start, 0)])
    seen = {start}
    while q:
        (r, c), d = q.popleft()              # oldest first = closest first
        if (r, c) == goal:
            return d
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 0 and (nr, nc) not in seen:
                seen.add((nr, nc))           # mark when it joins, not when it leaves
                q.append(((nr, nc), d + 1))
    return -1

grid = [[0, 0, 0],
        [1, 1, 0],
        [0, 0, 0]]
print(shortest_path(grid, (0, 0), (2, 0)))`}
          highlightLines={[8, 14]}
          output={`6`}
        />
        <p>
          <strong>In words:</strong> a wall is in the way, so you go right 2, down 2, left 2: 6 steps. <code>seen</code> stops a cell from joining
          twice.
        </p>
      </Section>

      <Section id="min-stack" title="Design question: a stack with O(1) getMin" eyebrow="Advanced">
        <p>
          Build a stack with push, pop, top and a smallest-item call, each O(1). The last is called{" "}
          <code>getMin</code> (<code>get_min</code> in Python).
        </p>
        <Trap
          title="“one variable for the minimum is enough”"
          wrong="Push 5, 8, 3, so min = 3. Pop the 3. The variable still says 3."
          right="Save the minimum with every item: (5,5), (8,5), (3,3). Pop, and the new top says 5."
          why="After removing the smallest item, one variable cannot tell you the one before."
        />
        <p>Push and pop, and watch both piles.</p>
        <MinStackDemo />
        <p>This class keeps (value, smallest so far) in every box.</p>
        <CodeBlock
          title="Min stack with (value, smallest so far) pairs"
          code={`class MinStack:
    def __init__(self):
        self.st = []                       # (value, min of this and everything below)

    def push(self, x):
        m = min(x, self.st[-1][1]) if self.st else x
        self.st.append((x, m))

    def pop(self):
        self.st.pop()

    def top(self):
        return self.st[-1][0]

    def get_min(self):
        return self.st[-1][1]

s = MinStack()
for x in [5, 8, 3]:
    s.push(x)
print(s.top(), s.get_min())
s.pop()
print(s.top(), s.get_min())`}
          output={`3 3
8 5`}
        />
        <p>
          <strong>In words:</strong> after 5, 8, 3 the top and minimum are 3. After one pop they are 8 and 5. <code>self.st[-1][1]</code> is the top
          pair&apos;s second part.
        </p>
        <Callout kind="tip">
          <p>
            To save space, keep a second stack of minimums. Push x there when x ≤ the current minimum, so repeats are saved. Pop it when the popped
            value equals its top. Still O(1), with less memory if the minimum rarely changes.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Plates red, blue, green go on a pile. In what order do they come off?", back: "Green, blue, red. A stack is last in, first out (LIFO)." },
            { front: "Which Python tools for a stack and for a queue?", back: "Stack: a list with append and pop().\nQueue: collections.deque with append and popleft()." },
            { front: "How do you check brackets with a stack?", back: "Push each opener. Each closer must match the top, then pop it. At the end the stack must be empty." },
            { front: "Why is list.pop(0) a slow way to run a queue?", back: "All the other items move one place left, so one removal costs O(n). deque.popleft() is O(1)." },
            { front: "Why is a while loop inside a for loop still O(n) in a monotonic stack?", back: "Each item is pushed once and popped at most once: at most 2n stack steps in total." },
            { front: "Is one “smallest so far” variable enough for a min stack?", back: "No. After you pop the smallest item, it cannot tell the previous one. Save the minimum with every item." },
            { front: "( [ ) ] has one pair of each kind. Is it fine?", back: "No. At the third sign, ) needs ( on top, but the top is [. The pairs cross." },
            { front: "Push 5, 8, 3 on a min stack, pop once. Top and minimum?", back: "8 and 5." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/graphs-bfs-dfs", title: "Graphs: BFS and DFS", why: "Queue for rings, stack for deep paths." },
            { href: "/dsa/recursion-backtracking", title: "Recursion", why: "Unfinished calls wait on a stack." },
            { href: "/dsa/sliding-window", title: "Sliding window", why: "More uses of the window." },
            { href: "/dsa/heaps", title: "Heaps", why: "For the smallest item, not the oldest." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Pick by order", body: "Need the newest item back? Stack. The oldest? Queue. Both ends? Deque." },
            { title: "Python containers", body: "list for stacks; collections.deque for queues. list.pop(0) is O(n)." },
            { title: "Brackets and nesting", body: "Push openers; a closer must match the top. Valid only if nothing mismatches and the stack ends empty." },
            { title: "Monotonic stack", body: "Keep the waiting positions, with values in order. A new value answers all it beats. O(n) in total." },
            { title: "Monotonic deque", body: "Biggest (or smallest) in each window in O(n): drop beaten values at the back, old positions at the front." },
            { title: "Design tricks", body: "Min stack: save the minimum at each level. Two-stack queue: move items only when needed, amortized O(1)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Evaluate an expression in Reverse Polish Notation, e.g. ['2', '1', '+', '3', '*'] → 9.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> push the numbers, and let each operator use the top two.
                </p>
                <p>
                  The sign comes after its two numbers: <code>2 1 + 3 *</code> means (2 + 1) × 3. <code>b, a = …</code> names two pops; the first is the right-hand
                  number. Push the result. O(n) time and space.
                </p>
                <p>
                  Division usually drops the fraction toward zero, so use <code>int(a / b)</code>. <code>{"//"}</code> rounds down: <code>-7 // 2</code> is
                  −4, not −3. (Huge numbers lose exactness with <code>/</code>.)
                </p>
                <CodeBlock
                  code={`def eval_rpn(tokens):
    stack = []
    for t in tokens:
        if t in {"+", "-", "*", "/"}:
            b, a = stack.pop(), stack.pop()
            if t == "+": stack.append(a + b)
            elif t == "-": stack.append(a - b)
            elif t == "*": stack.append(a * b)
            else: stack.append(int(a / b))
        else:
            stack.append(int(t))
    return stack[0]`}
                />
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why should a Python queue be a collections.deque rather than a list?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> removing from the front is cheap in a deque and slow in a list.
                </p>
                <p>
                  A list is one row of boxes that can grow. <code>pop(0)</code> moves every other item, which is O(n). A BFS over n places can then
                  grow to O(n²). In CPython (the usual Python), a deque is a chain of small fixed-size blocks, linked both ways. Adding and removing at
                  both ends is O(1). The price: reading an item in the middle is O(n).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Implement a FIFO queue using only two stacks. What is the cost per operation?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> pouring one pile into another turns it upside down, so the oldest comes on top.
                </p>
                <p>
                  Push onto an “inbox” stack. To pop, use the “outbox” stack. If it is empty, first move everything from inbox to outbox. One pop can
                  cost O(n). But each item is moved across only once. So n operations cost O(n) in total: amortized O(1) each.
                </p>
                <CodeBlock
                  code={`class MyQueue:
    def __init__(self):
        self.inbox, self.outbox = [], []

    def push(self, x):
        self.inbox.append(x)

    def peek(self):
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())
        return self.outbox[-1]

    def pop(self):
        self.peek()
        return self.outbox.pop()`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Decode strings like '3[a2[c]]' → 'accaccacc'.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> boxes inside boxes again, so use a stack.
                </p>
                <p>
                  <code>3[a2[c]]</code> means: write <code>acc</code> 3 times. At <code>[</code>, push the text so far and the repeat count, then
                  start fresh. At <code>]</code>, pop and combine: old text + new text × count. Counts with several digits are built digit by digit.
                </p>
                <p>Work grows with the answer&apos;s length, but deep nesting copies text again.</p>
                <CodeBlock
                  code={`def decode_string(s):
    stack, cur, k = [], "", 0
    for ch in s:
        if ch.isdigit():
            k = k * 10 + int(ch)
        elif ch == "[":
            stack.append((cur, k))
            cur, k = "", 0
        elif ch == "]":
            prev, rep = stack.pop()
            cur = prev + cur * rep
        else:
            cur += ch
    return cur`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Next greater element in a circular array.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> walk the row twice with a monotonic stack.
                </p>
                <p>
                  Circular means that after the last item comes the first again. Go through steps 0 … 2n−1. <code>i % n</code> is the remainder, so it
                  wraps back to 0. Push only in the first round. The second round lets items near the end find bigger items near the start. It is still
                  O(n).
                </p>
                <CodeBlock
                  code={`def next_greater_circular(nums):
    n = len(nums)
    ans, stack = [-1] * n, []
    for i in range(2 * n):
        x = nums[i % n]
        while stack and nums[stack[-1]] < x:
            ans[stack.pop()] = x
        if i < n:
            stack.append(i)
    return ans`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Largest rectangle in a histogram, in O(n).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a bar&apos;s rectangle ends when a shorter bar arrives, so score it then.
                </p>
                <p>
                  Keep a stack of bars with increasing heights. Each has the leftmost position it can stretch back to. A new bar arrives. Every bar on
                  the stack that is as tall or taller stops here: pop it and score height × (i − start). The new bar takes over the start of the last
                  popped bar.
                </p>
                <p>
                  A final bar of height 0 (a <strong>sentinel</strong>, a fake end marker) empties the stack. Each bar is pushed and popped once, so
                  O(n).
                </p>
                <CodeBlock
                  code={`def largest_rectangle(heights):
    stack, best = [], 0            # (start index, height), heights increasing
    for i, h in enumerate(heights + [0]):
        start = i
        while stack and stack[-1][1] >= h:
            j, hj = stack.pop()
            best = max(best, hj * (i - j))
            start = j              # the new bar extends back to j
        stack.append((start, h))
    return best

print(largest_rectangle([2, 1, 5, 6, 2, 3]))`}
                  output="10"
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Sliding window maximum: why is the deque solution O(n), and how would a heap compare?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> each position joins the deque once and leaves at most once.
                </p>
                <p>
                  It leaves from the back when a bigger value beats it, or from the front when it falls out of the window. So the total work is O(n).
                  After each step the deque holds at most k positions, where k is the window width.
                </p>
                <p>
                  A max-heap of (value, position) pairs also works. Push each item. Before you read the top, pop entries that have left the window
                  (lazy deletion). That costs O(n log n) time and up to O(n) space, since old entries can linger.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
