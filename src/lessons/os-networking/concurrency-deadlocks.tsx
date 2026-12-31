import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DeadlockLab, DiningPhilosophers, LostUpdateGame, ProducerConsumer } from "./widgets/concurrency-deadlocks";

/** The board shows 100. Both sellers see 100, both write 110. */
function LostSalePicture() {
  return (
    <svg
      viewBox="0 0 240 174"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A board shows 100. Asha and Ben both see 100 and both write 110. The board ends at 110 but should be 120."
    >
      <line x1={95} y1={28} x2={45} y2={66} stroke="#71717a" strokeWidth={1.5} />
      <line x1={145} y1={28} x2={195} y2={66} stroke="#71717a" strokeWidth={1.5} />
      <line x1={45} y1={94} x2={95} y2={138} stroke="#ea580c" strokeWidth={2.5} />
      <line x1={195} y1={94} x2={145} y2={138} stroke="#ea580c" strokeWidth={2.5} />
      <rect x={95} y={8} width={50} height={28} rx={5} fill="#fff" stroke="#18181b" strokeWidth={1.5} />
      <rect x={95} y={124} width={50} height={28} rx={5} fill="#fee2e2" stroke="#dc2626" strokeWidth={1.5} />
      <rect x={15} y={68} width={60} height={24} rx={12} fill="#e0f2fe" stroke="#0284c7" />
      <rect x={165} y={68} width={60} height={24} rx={12} fill="#ffedd5" stroke="#ea580c" />
      <text x={120} y={27} fontSize={14} textAnchor="middle" fill="#18181b">
        100
      </text>
      <text x={120} y={143} fontSize={14} textAnchor="middle" fill="#b91c1c">
        110
      </text>
      <text x={45} y={84} fontSize={11} textAnchor="middle" fill="#075985">
        Asha
      </text>
      <text x={195} y={84} fontSize={11} textAnchor="middle" fill="#9a3412">
        Ben
      </text>
      <text x={70} y={42} fontSize={10} textAnchor="end" fill="#52525b">
        sees 100
      </text>
      <text x={170} y={42} fontSize={10} fill="#52525b">
        sees 100
      </text>
      <text x={62} y={130} fontSize={10} textAnchor="end" fill="#c2410c">
        writes 110
      </text>
      <text x={178} y={130} fontSize={10} fill="#c2410c">
        writes 110
      </text>
      <text x={120} y={168} fontSize={11} textAnchor="middle" fill="#b91c1c">
        should be 120
      </text>
    </svg>
  );
}

export default function ConcurrencyDeadlocks() {
  return (
    <>
      <Lead>
        <p>
          Two people in a shop keep the day&apos;s money on one board. Both make a sale at the same moment. Both update the board with care. Yet one
          sale can vanish. How?
        </p>
        <p>Programs do this too. You will stop it with a lock, then see how two locks can freeze a program for ever.</p>
      </Lead>

      <BigIdea
        hook="When two workers share one thing, make them take turns. When they need two locks, make everybody take them in the same order."
        because="Without turns, one worker can act on an old value. Without one order, each can hold the lock that the other needs."
      >
        <LostSalePicture />
      </BigIdea>

      <Section id="by-hand" title="One board, two sellers" eyebrow="Start here">
        <p>
          A shop writes its money on a board: <strong>100</strong>. Asha and Ben each sell something for 10. Each of them does two things. First, look
          at the board. Second, write “what I saw + 10”.
        </p>
        <QuickCheck
          kind="predict"
          question="Asha and Ben both follow the two steps perfectly. What can the board show at the end?"
          options={["Always 120", "110 or 120", "100, 110 or 120", "Always 110"]}
          answer={1}
          explanation="110 or 120. It depends on who does which step first. The tables below show how."
        />
        <p>Here is one unlucky order:</p>
        <CompareTable
          head={["What happens", "Board"]}
          rows={[
            ["Asha looks and sees 100", "100"],
            ["Ben looks and sees 100", "100"],
            ["Asha writes 100 + 10", "110"],
            ["Ben writes 100 + 10", "110"],
          ]}
        />
        <p>
          Now list every order. Read “A B A B” as: Asha takes her next step, then Ben, then Asha, then Ben. Each person looks first and writes second.
        </p>
        <CompareTable
          head={["Order", "Board"]}
          rows={[
            ["A A B B", "120"],
            ["A B A B", "110"],
            ["A B B A", "110"],
            ["B A A B", "110"],
            ["B A B A", "110"],
            ["B B A A", "120"],
          ]}
          caption="6 orders. Only 2 give the right answer: one person finishes before the other starts."
        />
        <p>
          <strong>The cure:</strong> one pen on a string. Only the person holding the pen may look and write. The other one waits. Now only the two good
          orders are left.
        </p>
        <p>
          <strong>A second trouble:</strong> now a sale needs the pen <em>and</em> the receipt book. Asha holds the pen and waits for the book. Ben holds
          the book and waits for the pen. Both wait for ever. One cure is a rule: everybody takes the pen first, then the book.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Asha or Ben, working at the same time", "thread: one worker inside a running program"],
            ["The board that both read and write", "shared variable"],
            ["The result depends on who goes first", "race condition"],
            ["A sale that vanishes", "lost update"],
            ["“Look, then write”, which needs turns", "critical section"],
            ["The pen", "lock, or mutex"],
            ["Both wait for each other for ever", "deadlock"],
            ["“Pen first, then book”", "lock ordering"],
          ]}
        />
      </Section>

      <Section id="race" title="A race condition you can cause yourself" eyebrow="Basics">
        <p>
          A <strong>race condition</strong> is a bug where the result depends on the timing of threads. One famous example is a single line,{" "}
          <code>counter++</code>, which means “add 1 to counter”. The processor usually does it in three steps. It <strong>loads</strong> the value into
          a <strong>register</strong> (a tiny store inside the processor). It <strong>adds</strong> 1. It <strong>stores</strong> the result back.
        </p>
        <p>
          Another thread can run between the load and the store. Then one of the two additions is lost, and nothing warns you. The lines that only one
          thread may run at a time are the <strong>critical section</strong>.
        </p>
        <p>
          In the figure you decide who moves next. Here the counter starts at 0 and each thread adds 1. Try to end at 1.
        </p>
        <LostUpdateGame />
        <p>
          The code is the shop again, without the pen and then with it. A <code>Barrier(2)</code> holds each thread until 2 arrive, which forces the
          unlucky order.
        </p>
        <CodeBlock
          title="The lost sale in Python, and the fix"
          code={`import threading

board = 100                          # the shop's money
lock = threading.Lock()              # the pen
both_looked = threading.Barrier(2)   # a meeting point for 2 threads

def unsafe():
    global board                     # use the board defined above
    seen = board                     # look
    both_looked.wait()               # nobody writes until both have looked
    board = seen + 10                # write

def safe():
    global board
    with lock:                       # take the pen; give it back after the block
        board = board + 10           # look and write, one thread at a time

def run(sale):
    global board
    board = 100
    threads = [threading.Thread(target=sale) for _ in range(2)]  # Asha and Ben
    for t in threads: t.start()      # start both
    for t in threads: t.join()       # wait until both finish
    return board

print(run(unsafe))
print(run(safe))`}
          highlightLines={[10, 15]}
          output={`110
120`}
        />
        <p>
          <strong>In words:</strong> without the lock, both see 100 and write 110. With it, the second one sees 110 and writes 120.
        </p>
        <p>
          Real programs have no barrier, so the bad order shows up only sometimes. A bug like this can pass many test runs.
        </p>
        <p>
          CPython, the usual Python, has a <strong>global interpreter lock</strong> (GIL). It lets only one thread run Python at a time. Python first
          turns your code into small instructions called <strong>bytecodes</strong>.
        </p>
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
              <code>counter += 1</code> becomes separate bytecodes that load, add and store, and another thread can get a turn between them. It may be
              rare in some Python versions, but nothing forbids it. Use a lock.
            </>
          }
        />
        <Trap
          title="“my code uses a lock, so it is safe”"
          wrong="Asha locks her own pen and Ben locks his own pen. Both still look at 100 and write 110."
          right="There is one pen for the one board. Every thread that touches the same data must take the same lock."
          why="A lock stops only those who ask for it."
        />
      </Section>

      <Section id="locks" title="Locks and their relatives" eyebrow="Core">
        <p>A good way of taking turns gives three promises:</p>
        <ul>
          <li>
            <strong>Mutual exclusion:</strong> only one thread is inside at a time.
          </li>
          <li>
            <strong>Progress:</strong> if nobody is inside, one of those who want in gets in.
          </li>
          <li>
            <strong>Bounded waiting:</strong> nobody waits for ever while others keep going in.
          </li>
        </ul>
        <p>
          A lock is one such tool. To <strong>sleep</strong> means to stop using the processor until woken.
        </p>
        <CompareTable
          head={["Tool", "What it does", "Use it for"]}
          rows={[
            ["Mutex", "One owner at a time; others sleep. Only the owner unlocks.", "Protecting shared data (most of the time)"],
            ["Spinlock", "Waiting threads keep checking a flag instead of sleeping", "Very short sections on several cores, or code that can’t sleep"],
            ["Counting semaphore", "A number of free keys. Take one (wait when 0), give one back.", "Counting things: free slots, database connections"],
            ["Condition variable", "Sleep until another thread calls you, letting go of the mutex meanwhile", "Waiting until something is true (queue not empty)"],
            ["Read-write lock", "Many readers, or one writer", "Data that is read far more than changed"],
            ["Atomic operations", "Read, change and write as one step that cannot be split", "Counters, flags, structures without locks"],
          ]}
        />
        <Callout kind="note" title="Going deeper: Python and hardware">
          <ul>
            <li>
              In Python, <code>threading.Lock</code> has no owner: any thread may release it. <code>threading.RLock</code> does have one.
            </li>
            <li>
              Locks are built on special processor instructions. <strong>Compare-and-swap</strong> changes a value only if it is still what you saw.{" "}
              <strong>Fetch-and-add</strong> adds and returns the old value in one step.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section id="deadlock" title="Deadlock: four conditions, four ways out" eyebrow="Core">
        <p>
          Locks cure races but bring a new problem: threads that wait for each other for ever. In 1971, Coffman and others listed four conditions. A
          deadlock can happen only when all four are true at once.
        </p>
        <StepsList
          items={[
            { title: "Mutual exclusion", body: "Only one thread can hold a lock." },
            { title: "Hold and wait", body: "A thread keeps one thing while waiting for another." },
            { title: "No preemption", body: "Nobody can take it away by force. The holder must let go." },
            { title: "Circular wait", body: "The waiting goes in a circle: Asha waits for Ben, who waits for Asha." },
          ]}
        />
        <p>
          In the figure, lock A is the pen and lock B is the book. T1 and T2 are the two threads. Press “Play the deadly schedule”. Then switch one
          condition off and play again.
        </p>
        <DeadlockLab />
        <p>That gives these ways out:</p>
        <ul>
          <li>
            <strong>Prevention:</strong> write the code so that one condition can never be true. A fixed lock order is very common. You can also take all
            locks at once. Or use <strong>try-lock</strong> (ask without waiting), let go if it fails, and retry later.
          </li>
          <li>
            <strong>Avoidance:</strong> give out a lock only if everyone can still finish afterwards. The <strong>Banker&apos;s algorithm</strong> does
            this. It must know each thread&apos;s largest need in advance, so it is rarely used.
          </li>
          <li>
            <strong>Detection and recovery:</strong> draw who waits for whom (the <strong>wait-for graph</strong>) and look for a circle. Then stop one
            member, the victim, and undo its work. Databases do this.
          </li>
          <li>
            <strong>Ignoring it:</strong> many systems leave it to programmers and time limits.
          </li>
        </ul>
        <p>Each lock has a memory address, a number you can sort by.</p>
        <QuickCheck
          question="Every thread in a program acquires locks in increasing order of the lock's memory address. Which Coffman condition can no longer hold?"
          options={["Mutual exclusion", "Hold and wait", "No preemption", "Circular wait"]}
          answer={3}
          explanation={
            <>
              A circle needs someone to hold a higher lock and wait for a lower one, which the rule forbids. It helps with two things of the same kind, such
              as two bank accounts in a transfer.
            </>
          }
        />
        <Callout kind="pitfall" title="Livelock and starvation">
          <p>
            Try-lock and retry can cause <strong>livelock</strong>: both threads keep letting go and retrying in step. They are busy but get nowhere,
            like two people stepping aside the same way in a corridor. Waiting a random time before retrying usually ends it.{" "}
            <strong>Starvation</strong> is different: others make progress, but one thread never gets its turn.
          </p>
        </Callout>
      </Section>

      <Section id="philosophers" title="The dining philosophers" eyebrow="Core">
        <p>
          In this puzzle by Dijkstra, five thinkers sit at a round table with five forks, one between each pair.
          Each needs both forks beside them to eat. Suppose everyone picks up the left fork at the same moment. Then each holds one fork and waits for
          ever.
        </p>
        <p>Press “Everyone gets hungry at once” under each strategy. Do the meals keep coming?</p>
        <DiningPhilosophers />
      </Section>

      <Section id="semaphores" title="Semaphores, condition variables and the bounded buffer" eyebrow="In practice">
        <p>
          A lock answers “who may touch this?”. Often you also need “wait until something is true”. A <strong>semaphore</strong> is a number with two
          actions, each done as one step:
        </p>
        <ul>
          <li>
            <code>wait()</code>: if the number is 0, sleep until it is not. Then take 1 away.
          </li>
          <li>
            <code>signal()</code>: add 1, and wake one sleeping thread.
          </li>
        </ul>
        <p>
          Picture a shelf for a few cups of chai. The <strong>producer</strong> puts cups on it, and the <strong>consumer</strong> takes them off. A shelf with a size limit is a <strong>bounded buffer</strong>, and it sits behind many task
          queues. It needs a mutex and two semaphores: <code>empty</code> counts free places and <code>full</code> counts cups.
        </p>
        <p>In the figure, press Run. Then make one side faster than the other and see who has to sleep.</p>
        <ProducerConsumer />
        <SubHeading>The same queue with a condition variable</SubHeading>
        <p>
          A <strong>condition variable</strong> is like a bell. A thread sleeps until another thread rings to say something changed. <code>wait()</code>{" "}
          lets go of the mutex and falls asleep in one step. Before it returns, it takes the mutex again.
        </p>
        <p>
          This code passes three sales through a buffer with room for one. A <code>deque</code> is a list that is quick to take from at the front.
        </p>
        <CodeBlock
          title="Bounded buffer with condition variables"
          code={`import threading
from collections import deque

class BoundedBuffer:
    def __init__(self, size):                     # runs when you create one
        self.items, self.size = deque(), size
        lock = threading.Lock()
        self.not_full = threading.Condition(lock)     # two bells, one lock
        self.not_empty = threading.Condition(lock)

    def put(self, item):
        with self.not_full:                       # takes the shared lock
            while len(self.items) == self.size:   # WHILE, not if
                self.not_full.wait()              # lets go of the lock and sleeps
            self.items.append(item)
            self.not_empty.notify()               # ring: there is an item

    def get(self):
        with self.not_empty:
            while not self.items:                 # while it is empty
                self.not_empty.wait()
            item = self.items.popleft()           # take the oldest one
            self.not_full.notify()                # ring: there is room
            return item

buffer = BoundedBuffer(1)

def seller():
    for sale in [10, 20, 30]:
        buffer.put(sale)

t = threading.Thread(target=seller)
t.start()
print([buffer.get() for _ in range(3)])           # take 3 items
t.join()`}
          highlightLines={[13, 14, 21]}
          output={`[10, 20, 30]`}
        />
        <p>
          <strong>In words:</strong> there is room for one, so 20 waits until 10 is taken, and 30 waits for 20.
        </p>
        <Trap
          title="“if I was woken, the thing I waited for is there”"
          wrong="Use if: check once, sleep, then take an item when woken."
          right="Use while: check again after every wake-up, and sleep again if there is still nothing."
          why="Another thread may take the item before you get the lock back. A thread may also wake for no reason."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            {
              front: "Board shows 100. Two sellers add 10, both look first. What is left?",
              back: "110. Both saw 100 and both wrote 110. One sale is lost: a lost update.",
            },
            { front: "What are the three steps inside counter++?", back: "Load the value, add 1, store it back. Another thread can run in between." },
            {
              front: "Name the four conditions for deadlock.",
              back: "Mutual exclusion, hold and wait, no preemption, circular wait. All four must be true at once.",
            },
            {
              front: "Why does one lock order prevent deadlock?",
              back: "A circle would need someone holding a later lock while waiting for an earlier one. The rule forbids that.",
            },
            {
              front: "Why call wait() inside a while loop?",
              back: "Another thread may take the item first, or the thread may wake for no reason. So check again.",
            },
            {
              front: "Does CPython’s GIL make counter += 1 safe?",
              back: "No. It is several bytecodes, and a thread switch can happen between them. Use a lock.",
            },
            { front: "Is a mutex the same as a semaphore with one key?", back: "No. A mutex has an owner who must unlock it. Any thread may signal a semaphore." },
            {
              front: "Buffer of size 4 holds 3 items, all idle. empty and full?",
              back: "empty = 1 (free places), full = 3 (items). They add up to 4.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/os-networking/processes-threads", title: "Processes and threads", why: "Why threads share one memory, which is what makes races possible." },
            { href: "/python/concurrency-gil", title: "Python concurrency and the GIL", why: "What the GIL does and does not protect." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Race condition", body: "The result depends on timing. counter++ = load, add, store; another thread in between can lose an update." },
            { title: "Mutex", body: "One thread at a time, among those using the same lock. It has an owner; waiting threads sleep." },
            { title: "Coffman conditions", body: "Mutual exclusion + hold and wait + no preemption + circular wait. Break any one and there is no deadlock." },
            { title: "In practice", body: "One lock order, short critical sections, try-lock with random waits, deadlock detection in databases." },
            { title: "Semaphores", body: "A counter with wait and signal. Bounded buffer: empty (free places), full (items), plus a mutex." },
            { title: "Condition variables", body: "wait() lets go of the lock and sleeps in one step. Check again in a while loop." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a race condition? Give an example.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the result depends on which thread happens to go first, and some orders are wrong.
                </p>
                <p>
                  Usually, threads use shared data, at least one changes it, and nothing makes them take turns. Example: two threads run{" "}
                  <code>counter++</code>. Both load 5, both compute 6, both store 6, so one addition is lost. Other examples: check-then-act (
                  <code>if not exists: create</code>), and creating an “only one of these” object on first use (lazy initialization of a singleton).
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What's the difference between a mutex and a semaphore?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a mutex is one key with an owner, while a semaphore is a count that anyone can change.
                </p>
                <p>
                  The thread that locks a mutex must unlock it. The owner makes it possible to check for locking twice and to do priority inheritance
                  (hurrying a low-priority owner along). A semaphore&apos;s wait takes 1 away (sleeping at 0) and signal adds 1, from any thread. So a one-key semaphore can act like a mutex, but it can&apos;t catch an unlock by the wrong thread. Use a
                  mutex to protect data. Use a counting semaphore to limit how many run at once (N database connections), or to signal between threads.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Name the four conditions for deadlock and how you would prevent deadlock in a real codebase.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> mutual exclusion, hold and wait, no preemption and circular wait, and I would mainly stop the circle with one
                  lock order.
                </p>
                <p>
                  Write the order down, or order locks by ID or address. Don&apos;t hold a lock while calling code you don&apos;t know (callbacks) or
                  waiting for a disk or network. Where no order is possible, use try-lock with a time limit and a random wait before retrying. Keep
                  critical sections small. Databases instead find circles in the wait-for graph and cancel one transaction.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Deadlock, livelock, starvation: what's the difference?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> frozen, busy but getting nowhere, and one left out.
                </p>
                <p>
                  Deadlock: threads sleep for ever, each waiting for another in the group. Livelock: threads keep running and reacting to each other, such
                  as letting go and retrying together, but make no progress. Starvation: the system makes progress, but one thread keeps being refused,
                  such as a low-priority thread or an unlucky one at an unfair lock.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When would you use a spinlock instead of a mutex?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when the wait is so short that sleeping would cost more than checking again and again.
                </p>
                <p>
                  Sleeping and waking cost two context switches (the processor swapping one thread for another). Spinning pays off when the critical
                  section is shorter than that and the holder is running on another core. It is also used where code cannot sleep, such as interrupt
                  handlers (code that answers a hardware signal). On a single core, spinning while waiting is almost always waste, because the holder
                  cannot run meanwhile. Some mutexes are adaptive: they spin briefly, then sleep (the Linux kernel&apos;s mutex does).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why must you call wait() on a condition variable inside a while loop?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> waking up does not prove that what you waited for is still true.
                </p>
                <p>
                  The woken thread must take the mutex again, and another thread may get there first and use up the change (a “stolen” wake-up).{" "}
                  <code>notify_all</code> may also wake several threads for one item. And POSIX (the Unix standard) and most runtimes allow spurious
                  wake-ups, with no notify at all. Checking again in a loop handles all of these.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A production service hangs with low CPU. How do you confirm a deadlock and find the culprit?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> look at what every thread is waiting for, and find a circle.
                </p>
                <p>
                  Take two thread dumps (what each thread is doing) seconds apart: <code>jstack</code> for Java, which also reports
                  deadlocks it finds; <code>py-spy dump</code> for Python; <code>gdb</code> with <code>thread apply all bt</code> for native code. Look
                  for threads blocked on locks whose owners are blocked too. The stack frames (the chain of open function calls) show where each thread
                  is stuck and help you find the broken lock order. Prevent a repeat with a written order, a lock-order checker in tests
                  (ThreadSanitizer, or lockdep in the Linux kernel) and time limits that log who holds the lock.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How would you implement a thread-safe counter without a lock?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> use an atomic add, which the processor does as one step that cannot be split.
                </p>
                <p>
                  That is <code>fetch_add</code> (<code>std::atomic</code> in C++, <code>AtomicLong.incrementAndGet</code> in Java). On x86 it can be a
                  single locked instruction. For harder updates, loop on compare-and-swap (CAS): read the old value, compute the new one, write it only
                  if the old one is unchanged, else retry. If many threads fight over it, split it into parts and add them up when reading (<code>LongAdder</code>). In structures built from pointers, watch for
                  the ABA problem: a value changes from A to B and back to A, so CAS thinks nothing happened.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
