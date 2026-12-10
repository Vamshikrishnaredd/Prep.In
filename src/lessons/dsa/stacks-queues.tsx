import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { MinStackDemo, MonotonicStack, ParenChecker, SlidingMaxDeque, StackQueueGame } from "./widgets/stacks-queues";

export default function StacksQueues() {
  return (
    <>
      <Lead>
        <p>
          Stacks and queues are the simplest data structures there are, and they power an outsized number of interview questions: bracket matching,
          expression evaluation, undo, BFS, and the &quot;next greater element&quot; family that turns an O(n²) scan into O(n). The skill being tested
          is recognizing <em>which order</em> a problem needs things back in. Play with each one below until that choice feels obvious.
        </p>
      </Lead>

      <Section id="lifo-fifo" title="Two disciplines: last in first out, first in first out" eyebrow="Basics">
        <p>
          A <strong>stack</strong> only touches one end: push onto the top, pop from the top. The newest item leaves first (LIFO), like a pile of
          plates. A <strong>queue</strong> adds at the back and removes from the front. The oldest item leaves first (FIFO), like a line at a
          counter. Both make every operation O(1).
        </p>
        <StackQueueGame />
        <CompareTable
          head={["", "Stack", "Queue", "Deque"]}
          rows={[
            ["Add", "push to top", "enqueue at back", "either end"],
            ["Remove", "pop from top (newest)", "dequeue from front (oldest)", "either end"],
            ["Python", "list: append / pop()", "collections.deque: append / popleft()", "deque: append(left) / pop(left)"],
            ["Typical uses", "matching, undo, DFS, parsing, monotonic stack", "BFS, scheduling, buffering, level order", "sliding windows, 0-1 BFS, palindromes"],
          ]}
        />
        <CodeBlock
          title="Use the right Python container"
          code={`from collections import deque

stack = []
stack.append(1); stack.append(2)
stack.pop()            # 2, O(1)

queue = deque()
queue.append(1); queue.append(2)
queue.popleft()        # 1, O(1)

bad_queue = [1, 2]
bad_queue.pop(0)       # 1, but O(n): every remaining element shifts left`}
          highlightLines={[12]}
        />
      </Section>

      <Section id="brackets" title="Matching brackets" eyebrow="Core">
        <p>
          Nested structure is the stack&apos;s home turf. The most recently opened bracket must be the first one closed, so the stack always holds
          exactly the openers that are still waiting, innermost on top.
        </p>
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
              With one type, any closer matches any opener, so only the count matters and the stack collapses to a counter (O(1) space). With
              several types, the closer must match the <em>most recent</em> unmatched opener, which is information only a stack keeps.
            </>
          }
        />
      </Section>

      <Section id="monotonic" title="Monotonic stacks: the next greater element" eyebrow="Core">
        <p>
          &quot;For each day, how many days until a warmer one?&quot; Brute force looks ahead from every day: O(n²). Flip it around: keep the days
          that are still <em>waiting</em> for an answer on a stack. When a warm day arrives, it answers every colder day on top of the stack at once.
          The stack&apos;s values stay sorted, hence the name.
        </p>
        <MonotonicStack />
        <p>
          The while loop inside the for loop looks quadratic, but count per element instead of per iteration: each index is pushed once and popped at
          most once. That&apos;s at most 2n stack operations in total: <strong>amortized O(1) per element, O(n) overall</strong>.
        </p>
        <CompareTable
          head={["Question", "Stack holds values that are…", "Pop when the new value is…"]}
          rows={[
            ["Next greater element", "decreasing", "greater than the top"],
            ["Next smaller element", "increasing", "smaller than the top"],
            ["Previous greater element", "decreasing", "≥ the top (then the top that remains is the answer)"],
            ["Largest rectangle in a histogram", "increasing heights", "smaller than the top (the popped bar's rectangle ends here)"],
          ]}
        />
        <QuickCheck
          question="A monotonic-stack solution has a while loop nested inside a for loop over n elements. What is its time complexity?"
          options={["O(n²): nested loops multiply", "O(n log n)", "O(n): every element is pushed once and popped at most once", "O(n·k) where k is the stack size"]}
          answer={2}
          explanation={
            <>
              Nested loops multiply only when the inner loop restarts its work each time. Here the inner loop consumes stack entries that never come
              back, so across the whole run it executes at most n times. Aggregate (amortized) counting is the right tool.
            </>
          }
        />
      </Section>

      <Section id="deque" title="Deques: sliding window maximum" eyebrow="Advanced">
        <p>
          A deque (double-ended queue) supports O(1) adds and removals at both ends. That is exactly what a sliding window needs: values enter at the
          back and expire from the front. Keep the deque <em>decreasing</em> and its front is always the window maximum.
        </p>
        <SlidingMaxDeque />
        <Callout kind="intuition">
          <p>
            When a new value x arrives, any older value ≤ x in the window is dominated forever: x is both larger and will stay in the window longer.
            Throwing dominated values away is what keeps the deque short and sorted. A heap also works, in O(n log n), but needs lazy deletion of
            expired entries.
          </p>
        </Callout>
        <SubHeading>Queues drive breadth-first search</SubHeading>
        <p>
          BFS explores a graph level by level because the FIFO queue hands back nodes in the order they were discovered: all nodes at distance d
          before any at distance d + 1. Swap the queue for a stack and you get a depth-first traversal instead.
        </p>
        <CodeBlock
          title="BFS shortest path on an unweighted grid"
          code={`from collections import deque

def shortest_path(grid, start, goal):
    rows, cols = len(grid), len(grid[0])
    q = deque([(start, 0)])
    seen = {start}
    while q:
        (r, c), d = q.popleft()              # FIFO: closest first
        if (r, c) == goal:
            return d
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 0 and (nr, nc) not in seen:
                seen.add((nr, nc))           # mark when enqueued, not when popped
                q.append(((nr, nc), d + 1))
    return -1`}
          highlightLines={[8, 14]}
        />
      </Section>

      <Section id="min-stack" title="Design question: a stack with O(1) getMin" eyebrow="Advanced">
        <p>
          A classic design warm-up: support push, pop, top and getMin, all in O(1). The trap is a single <code>min</code> variable: after popping the
          minimum, you no longer know the previous one. Store the history instead.
        </p>
        <MinStackDemo />
        <CodeBlock
          title="Min stack with (value, running min) pairs"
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
        return self.st[-1][1]`}
        />
        <Callout kind="tip">
          <p>
            A space-saving variant keeps a second stack that only receives x when x ≤ the current minimum (note the ≤, so duplicates of the minimum
            are tracked), and pops it when the popped value equals its top. Same O(1) operations, less memory when the minimum rarely changes.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Pick by order", body: "Need the most recent item back? Stack. Need the oldest? Queue. Both ends? Deque." },
            { title: "Python containers", body: "list for stacks; collections.deque for queues. list.pop(0) is O(n)." },
            { title: "Brackets and nesting", body: "Push openers; a closer must match the top. Valid iff no mismatch and the stack ends empty." },
            { title: "Monotonic stack", body: "Keep unanswered indices with sorted values; a new value answers everything it beats. O(n) amortized." },
            { title: "Monotonic deque", body: "Sliding window max/min in O(n): evict dominated values at the back, expired indices at the front." },
            { title: "Design tricks", body: "Min stack stores running minima; a queue from two stacks moves items lazily for amortized O(1)." },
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
                  Push numbers; an operator pops two operands (the second pop is the left operand), applies itself and pushes the result. O(n) time,
                  O(n) space. Division truncates toward zero in the usual statement, so use <code>int(a / b)</code>, not <code>a // b</code> (which
                  floors negatives).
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
              <p>
                A list is a dynamic array: removing from the front with <code>pop(0)</code> shifts every remaining element, O(n), so a BFS over n
                nodes becomes O(n²). A deque is a doubly linked list of fixed-size blocks with O(1) appends and pops at both ends. (Its trade-off:
                indexing into the middle is O(n).)
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Implement a FIFO queue using only two stacks. What is the cost per operation?",
            a: (
              <>
                <p>
                  Push onto an inbox stack. To pop, if the outbox is empty, move everything from inbox to outbox (reversing the order), then pop the
                  outbox. A single pop can cost O(n), but each element is moved at most once, so any sequence of n operations costs O(n): amortized
                  O(1) per operation.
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
                  Nesting means a stack. On &apos;[&apos;, push the string built so far and the repeat count, then start fresh. On &apos;]&apos;, pop
                  and combine: prefix + current × count. Multi-digit counts accumulate digit by digit. Time is proportional to the output length.
                </p>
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
                  Run the monotonic stack over the array twice (indices 0 … 2n−1, using i mod n), but only push during the first pass. The second pass
                  lets elements near the end find greater elements near the start. Still O(n).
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
                  Keep a stack of bars with increasing heights, each with the leftmost index it can extend back to. When a shorter bar arrives, every
                  taller bar on the stack can&apos;t extend further right: pop it and score height × (i − start). The new bar inherits the start of the
                  last popped bar. A sentinel 0 at the end flushes the stack. Each bar is pushed and popped once: O(n).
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
              <p>
                Each index is appended to the deque once and removed at most once (from the back when dominated, or from the front when it expires), so
                total work is O(n) and the deque never exceeds k entries. A max-heap of (value, index) pairs also works: push each element, and before
                reading the top, pop entries whose index left the window (lazy deletion). That costs O(n log n) time and up to O(n) space, since expired
                entries can linger.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
