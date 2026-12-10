import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { DeadlockLab, DiningPhilosophers, LostUpdateGame, ProducerConsumer } from "./widgets/concurrency-deadlocks";

export default function ConcurrencyDeadlocks() {
  return (
    <>
      <Lead>
        <p>
          Concurrency bugs are the ones that pass every test and then corrupt data in production. Interviewers probe them because explaining a race
          precisely (which interleaving, which shared state) separates people who have debugged one from people who have read about one. You will
          cause a lost update by hand, fix it with a mutex, build a deadlock and dismantle it four different ways, and see why semaphores and
          condition variables exist.
        </p>
      </Lead>

      <Section id="race" title="A race condition you can cause yourself" eyebrow="Basics">
        <p>
          A <strong>race condition</strong> is a bug where the result depends on the timing of threads. The classic one hides in a single line,{" "}
          <code>counter++</code>, which the CPU executes as three steps: <strong>load</strong> the value into a register, <strong>add</strong> one,{" "}
          <strong>store</strong> it back. If another thread runs between the load and the store, one increment is silently lost. The stretch of code
          that must not be interleaved is a <strong>critical section</strong>.
        </p>
        <LostUpdateGame />
        <CodeBlock
          title="The same bug in Python, made visible, and the fix"
          code={`import threading, time

counter = 0
lock = threading.Lock()

def unsafe(n):
    global counter
    for _ in range(n):
        tmp = counter          # load
        time.sleep(0)          # yield here, exactly where a preemption would hurt
        counter = tmp + 1      # store: may overwrite the other thread's update

def safe(n):
    global counter
    for _ in range(n):
        with lock:             # the read-modify-write is now one critical section
            counter += 1

threads = [threading.Thread(target=unsafe, args=(1000,)) for _ in range(2)]
for t in threads: t.start()
for t in threads: t.join()
print(counter)                 # far below 2000, different every run`}
          highlightLines={[10, 16]}
        />
        <QuickCheck
          question="In CPython, which has a global interpreter lock, is counter += 1 on a shared global safe without a lock?"
          options={[
            "Yes: the GIL means only one thread runs at a time",
            "No: it is several bytecodes, and the GIL can switch threads between the load and the store",
            "Yes, but only for integers",
            "Only on single-core machines",
          ]}
          answer={1}
          explanation={
            <>
              The GIL makes each bytecode atomic, not your statement. <code>counter += 1</code> compiles to load, add and store bytecodes, and a thread
              switch can happen between them. The race may be rare in a given CPython version, but it is not prevented; use a lock or a thread-safe
              structure.
            </>
          }
        />
      </Section>

      <Section id="locks" title="Locks and their relatives" eyebrow="Core">
        <p>
          A correct critical-section solution needs <strong>mutual exclusion</strong> (one thread inside at a time), <strong>progress</strong> (if the
          section is free, someone waiting gets in) and <strong>bounded waiting</strong> (nobody waits forever). Hardware makes this possible with
          atomic instructions such as compare-and-swap and fetch-and-add; everything else is built on them.
        </p>
        <CompareTable
          head={["Primitive", "What it does", "Use it for"]}
          rows={[
            ["Mutex", "One owner at a time; waiters sleep. Only the owner unlocks.", "Protecting shared data (most of the time)"],
            ["Spinlock", "Waiters loop on an atomic flag instead of sleeping", "Very short sections on multicore, or code that can't sleep (interrupt handlers)"],
            ["Counting semaphore", "Integer with wait (P: decrement, block at 0) and signal (V: increment, wake one)", "Counting resources: free slots, connection-pool permits"],
            ["Condition variable", "Sleep until notified, atomically releasing a mutex", "Waiting for a condition on shared state (queue not empty)"],
            ["Read-write lock", "Many readers or one writer", "Read-heavy shared data"],
            ["Atomic operations", "Single-instruction read-modify-write (fetch_add, CAS)", "Counters, flags, lock-free structures"],
          ]}
        />
        <Callout kind="tip">
          <p>
            Asked &quot;mutex or semaphore?&quot;: a mutex is about <em>ownership</em> of a critical section (whoever locks it must unlock it); a
            semaphore is a <em>counter</em> for signalling and resource counting, and any thread may signal it. A binary semaphore can act like a mutex,
            but it has no owner, so it can&apos;t support priority inheritance or catch unlocks by the wrong thread.
          </p>
        </Callout>
      </Section>

      <Section id="deadlock" title="Deadlock: four conditions, four ways out" eyebrow="Core">
        <p>
          Locks fix races and introduce a new failure: threads waiting for each other forever. Coffman and colleagues showed in 1971 that a deadlock
          can only happen when all four of these hold at once:
        </p>
        <StepsList
          items={[
            { title: "Mutual exclusion", body: "A resource can be held by only one thread." },
            { title: "Hold and wait", body: "A thread holds one resource while waiting for another." },
            { title: "No preemption", body: "A resource can't be taken away; the holder must release it." },
            { title: "Circular wait", body: "There is a cycle: T1 waits for T2, which waits for … T1." },
          ]}
        />
        <DeadlockLab />
        <p>
          That gives four strategies. <strong>Prevention</strong> breaks a condition by design: global lock ordering (by far the most common), or
          acquiring everything at once, or try-lock with back-off. <strong>Avoidance</strong> (the Banker&apos;s algorithm) grants a request only if
          the system stays in a &quot;safe state&quot;, which requires knowing each thread&apos;s maximum needs in advance, so it is rare outside
          textbooks. <strong>Detection and recovery</strong> builds the wait-for graph, finds cycles and kills or rolls back a victim: this is what
          databases do with transactions. And many systems simply <strong>ignore</strong> the problem and rely on programmers and timeouts.
        </p>
        <QuickCheck
          question="Every thread in a program acquires locks in increasing order of the lock's memory address. Which Coffman condition can no longer hold?"
          options={["Mutual exclusion", "Hold and wait", "No preemption", "Circular wait"]}
          answer={3}
          explanation={
            <>
              Threads still hold locks while waiting for more, but a cycle would need some thread to wait for a lower-ordered lock while holding a
              higher one, which the ordering forbids. Ordering by address is a standard trick when two objects of the same type must be locked together
              (for example, transferring between two bank accounts).
            </>
          }
        />
        <Callout kind="pitfall" title="Livelock and starvation">
          <p>
            Breaking &quot;no preemption&quot; with try-lock and back-off can produce <strong>livelock</strong>: both threads keep releasing and
            retrying in lockstep, busy but making no progress, like two people sidestepping in a corridor. Randomized back-off fixes it.{" "}
            <strong>Starvation</strong> is different again: the system makes progress, but one thread never gets its turn.
          </p>
        </Callout>
      </Section>

      <Section id="philosophers" title="The dining philosophers" eyebrow="Core">
        <p>
          Dijkstra&apos;s puzzle compresses deadlock into one picture: five philosophers, five forks, and each needs both neighbouring forks to eat. If
          everyone picks up the left fork first, a perfectly timed moment leaves all five holding one fork and waiting forever.
        </p>
        <DiningPhilosophers />
      </Section>

      <Section id="semaphores" title="Semaphores, condition variables and the bounded buffer" eyebrow="In practice">
        <p>
          Locks answer &quot;who may touch this?&quot;; many problems also need &quot;wait until something is true&quot;. A{" "}
          <strong>semaphore</strong> is an integer with two atomic operations: <code>wait()</code> decrements it and blocks while it is zero;{" "}
          <code>signal()</code> increments it and wakes a waiter. The producer–consumer queue, behind every thread pool and message queue, needs two
          counting semaphores and a mutex:
        </p>
        <ProducerConsumer />
        <SubHeading>The same queue with a condition variable</SubHeading>
        <p>
          A <strong>condition variable</strong> lets a thread sleep until another thread says the shared state changed. <code>wait()</code> releases
          the mutex and sleeps in one atomic step, then re-acquires the mutex before returning. This is how most real code is written:
        </p>
        <CodeBlock
          title="Bounded buffer with condition variables"
          code={`import threading
from collections import deque

class BoundedBuffer:
    def __init__(self, size):
        self.items, self.size = deque(), size
        lock = threading.Lock()
        self.not_full = threading.Condition(lock)
        self.not_empty = threading.Condition(lock)

    def put(self, item):
        with self.not_full:                       # takes the shared lock
            while len(self.items) == self.size:   # WHILE, not if
                self.not_full.wait()              # releases the lock while asleep
            self.items.append(item)
            self.not_empty.notify()

    def get(self):
        with self.not_empty:
            while not self.items:
                self.not_empty.wait()
            item = self.items.popleft()
            self.not_full.notify()
            return item`}
          highlightLines={[13, 14, 20]}
        />
        <Callout kind="pitfall" title="Always wait in a loop">
          <p>
            Between being notified and re-acquiring the lock, another thread may have taken the item; and condition variables are allowed to wake up
            spuriously. Re-check the condition in a <code>while</code> loop every time, or you will pop from an empty queue once in a blue moon.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Race condition", body: "Outcome depends on timing. counter++ = load, add, store; an interleaving between them loses updates." },
            { title: "Mutex", body: "Makes a critical section atomic with respect to other users of the same lock. Owned; waiters sleep." },
            { title: "Coffman conditions", body: "Mutual exclusion + hold and wait + no preemption + circular wait. Break any one and deadlock is impossible." },
            { title: "In practice", body: "Global lock ordering, short critical sections, timeouts/try-lock with randomized back-off, detection in databases." },
            { title: "Semaphores", body: "Counter with wait/signal. Bounded buffer: empty (free slots), full (items), plus a mutex." },
            { title: "Condition variables", body: "wait() atomically releases the lock and sleeps. Always re-check the condition in a while loop." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a race condition? Give an example.",
            a: (
              <p>
                A bug where correctness depends on the relative timing of threads accessing shared state, with at least one writer and no synchronization.
                Example: two threads run <code>counter++</code>; both load 5, both compute 6, both store 6, so one increment is lost. Other classics:
                check-then-act (<code>if not exists: create</code>) and lazy initialization of a singleton.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What's the difference between a mutex and a semaphore?",
            a: (
              <p>
                A mutex provides mutual exclusion and has an owner: the thread that locked it must unlock it, which enables recursion checks and priority
                inheritance. A semaphore is a counter: wait decrements (blocking at zero), signal increments, and any thread can signal. Use a mutex to
                protect data; use a counting semaphore to limit concurrency (N database connections) or to signal events between threads.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Name the four conditions for deadlock and how you would prevent deadlock in a real codebase.",
            a: (
              <p>
                Mutual exclusion, hold and wait, no preemption, circular wait. In practice: impose a global lock order (document it, or order by ID or
                address) to kill circular wait; avoid holding a lock while calling unknown code (callbacks, I/O); use try-lock with a timeout and
                randomized back-off where ordering is impossible; keep critical sections small. Databases instead detect cycles in the wait-for graph and
                abort a victim transaction.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Deadlock, livelock, starvation: what's the difference?",
            a: (
              <p>
                Deadlock: threads are blocked forever waiting on each other; nothing runs. Livelock: threads keep running and reacting to each other (e.g.
                repeatedly backing off and retrying together) but make no progress. Starvation: the system makes progress but some thread is perpetually
                denied the resource, e.g. a low-priority thread or an unlucky waiter on an unfair lock.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When would you use a spinlock instead of a mutex?",
            a: (
              <p>
                When the critical section is shorter than the cost of sleeping and waking (two context switches), the holder is running on another core,
                or the code cannot sleep (interrupt handlers, parts of a kernel). Never on a single core: the spinner just burns the time slice the
                holder needs. Many real mutexes are adaptive: they spin briefly, then sleep (Linux futex-based mutexes).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why must you call wait() on a condition variable inside a while loop?",
            a: (
              <p>
                Two reasons. Spurious wakeups are permitted by POSIX and most runtimes. More importantly, after notify, the woken thread must re-acquire
                the mutex, and another thread may get there first and consume the state change (a &quot;stolen&quot; wakeup), or notify_all may have
                woken several waiters for one item. Re-checking the predicate in a loop handles all of them.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A production service hangs with low CPU. How do you confirm a deadlock and find the culprit?",
            a: (
              <p>
                Take thread dumps (jstack for the JVM, which even reports deadlocks it finds; py-spy dump for Python; gdb with thread apply all bt for
                native code) a few seconds apart. Look for threads blocked on locks whose owners are themselves blocked, forming a cycle; the stack frames
                show where each lock was taken and give you the lock order violation. Prevent recurrence with a documented ordering, lock-order checking
                in tests (Linux lockdep, ThreadSanitizer) and timeouts that log the lock holders.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you implement a thread-safe counter without a lock?",
            a: (
              <p>
                Use an atomic read-modify-write: <code>fetch_add</code> (std::atomic, AtomicLong.incrementAndGet) compiles to a single locked instruction.
                For more complex updates, loop on compare-and-swap: read the old value, compute the new one, CAS(old → new), retry if another thread
                changed it. Under heavy contention, shard the counter per thread or core and sum on read (LongAdder) to avoid cache-line ping-pong. For
                pointer-based lock-free structures, watch for the ABA problem.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
