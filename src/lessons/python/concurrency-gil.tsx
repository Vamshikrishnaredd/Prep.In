import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { EventLoopViz, GilTimeline, RaceCondition, ScalingCurves } from "./widgets/concurrency-gil";

// [x, width, colour, label, y]
const BARS: [number, number, string, string, number][] = [
  [10, 100, "#99f6e4", "rice 20", 20],
  [110, 75, "#fde68a", "dal 15", 20],
  [185, 50, "#c7d2fe", "chop 10", 20],
  [10, 100, "#99f6e4", "rice 20", 68],
  [10, 75, "#fde68a", "dal 15", 90],
  [10, 50, "#c7d2fe", "chop 10", 112],
];

/** Dinner, one job after the other (45 min) and overlapping (20 min). 1 minute = 5 px. */
function DinnerPicture() {
  return (
    <svg
      viewBox="0 0 250 140"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Rice, dal and chopping: 45 minutes in a row, 20 minutes at the same time."
    >
      <text x={10} y={13} fontSize={11} fill="#18181b">
        one after the other: 45 min
      </text>
      {BARS.map(([x, w, fill, label, row]) => (
        <g key={`${x}-${row}`}>
          <rect x={x} y={row} width={w} height={18} fill={fill} stroke="#52525b" />
          <text x={x + w / 2} y={row + 13} fontSize={10} textAnchor="middle" fill="#18181b">
            {label}
          </text>
        </g>
      ))}
      <text x={10} y={61} fontSize={11} fill="#18181b">
        at the same time: 20 min
      </text>
      <line x1={112} y1={66} x2={112} y2={133} stroke="#52525b" strokeDasharray="4 3" />
      <text x={118} y={103} fontSize={10} fill="#52525b">
        dinner ready
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You are cooking dinner. The rice and the dal sit on the stove while you chop vegetables. Three jobs move forward at once, with one pair of hands.
          But if two jobs both need your hands and the only knife, can a second cook help?
        </p>
        <p>Python programs have the same problem.</p>
      </Lead>

      <BigIdea
        hook="Waiting jobs can overlap on one knife. Chopping jobs need more knives, not more cooks."
        because="While a pot is on the stove, nobody needs the knife. While you chop, you do. The usual Python has one knife for all the cooks in one kitchen."
      >
        <DinnerPicture />
      </BigIdea>

      <Section id="by-hand" title="Cook one dinner" eyebrow="Start here">
        <p>
          Rice needs 20 minutes on the stove, and you only wait. Dal needs 15 minutes on the stove, and you only wait. Chopping needs 10 minutes of your
          hands. You have two burners, and starting a pot takes no time.
        </p>
        <CompareTable
          head={["Plan", "Minutes"]}
          rows={[
            ["One after the other", "20 + 15 + 10 = 45"],
            ["Start rice, start dal, chop meanwhile", "20"],
          ]}
        />
        <p>Now the menu changes. There are two chopping jobs of 10 minutes each, and only one knife.</p>
        <QuickCheck
          kind="predict"
          question="You call a friend to help. You still have one knife. How long do the two chopping jobs take?"
          options={["About 10 minutes", "About 20 minutes", "About 5 minutes", "No time at all, because you work together"]}
          answer={1}
          explanation="About 20 minutes. Only the person holding the knife can chop. You pass it back and forth, and the other one stands waiting."
        />
        <CompareTable
          head={["Two chopping jobs", "Minutes"]}
          rows={[
            ["1 cook, 1 knife", "20"],
            ["2 cooks, 1 knife", "about 20"],
            ["2 kitchens, each with a knife", "10"],
          ]}
        />
        <p>
          Here is the first dinner as a program. It uses 0.1 seconds for each minute. <code>time.sleep</code> means “wait this long”. It stands for all three
          jobs here, because there is only one chopping job.
        </p>
        <CodeBlock
          title="Dinner, both ways"
          lang="python"
          code={`import threading
import time

def job(minutes):                     # a recipe called job
    time.sleep(minutes * 0.1)         # 0.1 seconds = 1 minute

def clock(start):                     # minutes so far, to the nearest 5
    return 5 * round((time.perf_counter() - start) / 0.5)

start = time.perf_counter()
job(20)                               # rice
job(15)                               # dal
job(10)                               # chop
print("one after the other:", clock(start))

start = time.perf_counter()
rice = threading.Thread(target=job, args=(20,))
dal = threading.Thread(target=job, args=(15,))
rice.start()
dal.start()
job(10)                               # chop while they cook
rice.join()                           # wait until the rice is done
dal.join()
print("overlapping:", clock(start))`}
          output={`one after the other: 45
overlapping: 20`}
        />
        <p>
          <strong>In words:</strong> the first part waits 20, 15, then 10. The second starts rice and dal as helpers, chops, then waits for both.{" "}
          <code>def</code> makes a recipe (a <strong>function</strong>), and the indented lines after the colon are its steps. <code>args=(20,)</code> is
          what to hand it.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A cook", "thread: one worker inside a program"],
            ["The kitchen", "process: a running program with its own memory"],
            ["The one knife", "GIL: one lock per process"],
            ["Waiting on the stove", "I/O: waiting for a network or a disk"],
            ["Chopping", "CPU work: the computer itself is busy"],
            ["One cook who never stands idle", "asyncio, run by an event loop"],
          ]}
        />
        <p>
          <strong>GIL</strong> is short for <strong>global interpreter lock</strong>. A <strong>lock</strong> is a token only one thread can hold. The GIL
          belongs to <strong>CPython</strong>, the usual Python program that most people install.
        </p>
        <p>
          Some more words. Jobs are <strong>concurrent</strong> when they overlap in time. They are <strong>parallel</strong> when they run at the very same
          moment, on separate <strong>cores</strong> (the chip&apos;s workers). A job limited by waiting is <strong>I/O-bound</strong>. A job limited by
          computing is <strong>CPU-bound</strong>.
        </p>
      </Section>

      <Section id="gil" title="What the GIL does (and does not do)" eyebrow="Basics">
        <p>
          Python turns your code into small steps called <strong>bytecode</strong>. A thread must hold the GIL to run these steps. So in CPython with the
          GIL, only one thread per process runs Python code at any moment.
        </p>
        <p>A thread puts the knife down in two cases:</p>
        <ul>
          <li>
            It starts waiting on I/O: the network, a file, or <code>time.sleep</code>.
          </li>
          <li>
            Another thread has waited for the <strong>switch interval</strong>. That is 5 ms (thousandths of a second) by default, shown by{" "}
            <code>sys.getswitchinterval()</code>.
          </li>
        </ul>
        <p>
          So threads give pure Python computing no speed-up. They do help waiting jobs, because a waiting thread does not need the GIL. The next program
          measures both. It runs two jobs one after the other, then on two threads.
        </p>
        <CodeBlock
          title="Threads: waiting against computing"
          lang="python"
          code={`import threading
import time

def wait():
    time.sleep(0.5)                   # like waiting for a website

def compute():
    total = 0
    for i in range(1_000_000):        # i = 0, 1, 2, ... (pure Python work)
        total += i

def one_by_one(job):
    job()
    job()

def on_two_threads(job):
    pair = [threading.Thread(target=job), threading.Thread(target=job)]
    for t in pair:
        t.start()
    for t in pair:
        t.join()

def seconds(run, job):
    start = time.perf_counter()
    run(job)
    return time.perf_counter() - start

def threads_help(job):                # clearly faster with threads?
    alone, together = [], []
    for _ in range(5):                # take turns, keep the fastest tries
        alone.append(seconds(one_by_one, job))
        together.append(seconds(on_two_threads, job))
    return min(together) < 0.7 * min(alone)

print("waiting jobs faster with threads:", threads_help(wait))
print("computing jobs faster with threads:", threads_help(compute))`}
          output={`waiting jobs faster with threads: True
computing jobs faster with threads: False`}
        />
        <p>
          <strong>In words:</strong> two waits of 0.5 s take about 1 s in a row, 0.5 s together. Computing takes about as long either way. Square brackets
          make a <strong>list</strong>, here of two threads.
        </p>
        <QuickCheck
          kind="predict"
          question="8 jobs, each 40 ms of pure Python computing. One thread needs 320 ms. About how long do 4 threads need (with the GIL)?"
          options={["About 80 ms", "About 160 ms", "About 320 ms", "About 40 ms"]}
          answer={2}
          explanation="About 320 ms. The four threads share one GIL, so the 8 × 40 ms of work still runs one piece at a time. The figure below shows why."
        />
        <p>Pick a tool. Do blue bars ever overlap?</p>
        <GilTimeline />
        <Callout kind="note" title="Going deeper: C code can let go of the knife">
          Many add-on libraries are written in the C language, NumPy among them. Many of them release the GIL during long computations. Then other threads
          can run at the same time.
        </Callout>
      </Section>

      <Section id="choose" title="Threads vs processes vs asyncio" eyebrow="Choosing">
        <p>You have three tools:</p>
        <ul>
          <li>
            <strong>threading</strong>: several cooks, one knife. It works with ordinary code that stops and waits (<strong>blocking</strong> code). The
            computer may switch cooks at any moment, so shared things can get muddled.
          </li>
          <li>
            <strong>multiprocessing</strong>: several kitchens. Each process has its own GIL, so CPU work can use many cores. Starting a kitchen takes
            time and memory. Data going in and out must be packed up to travel, called <strong>pickling</strong>.
          </li>
          <li>
            <strong>asyncio</strong>: one cook who never stands idle. It runs many tasks on one thread and switches only where the code says{" "}
            <code>await</code>. That is cheap and needs no GIL hand-over. It does need libraries built for it.
          </li>
        </ul>
        <p>The next program sends two computing jobs to two other processes.</p>
        <CodeBlock
          title="Two kitchens"
          lang="python"
          code={`import os
from concurrent.futures import ProcessPoolExecutor

def compute(n):
    return sum(range(n)), os.getpid()      # the answer, and which process did it

if __name__ == "__main__":                 # needed on Windows
    with ProcessPoolExecutor(max_workers=2) as pool:    # closes itself at the end
        results = list(pool.map(compute, [10, 100]))
    for total, pid in results:
        print(total, "done in another process:", pid != os.getpid())`}
          output={`45 done in another process: True
4950 done in another process: True`}
        />
        <p>
          <strong>In words:</strong> <code>pool.map</code> sends 10 and 100 to other processes, which send back 45 and 4950. The <code>if __name__</code>{" "}
          line stops a new process from starting the pool again.
        </p>
        <p>
          Slide the waiting share up from 0% and watch the threading line.
        </p>
        <ScalingCurves />
        <CompareTable
          head={["", "threading", "multiprocessing", "asyncio"]}
          rows={[
            ["Python code in parallel?", "No (GIL)", "Yes, one GIL per process", "No, single thread"],
            ["Best for", "Blocking I/O with older libraries", "CPU-bound work", "Thousands of network calls at once"],
            ["Who switches", "The computer and the GIL, at any moment", "The computer", "Your tasks, only at await"],
            ["Memory and start-up", "Light", "Heavy: a process each", "Lightest: a task is a small object"],
            ["Sharing data", "Shared memory, needs locks", "Pickled copies or shared memory", "Shared, no switch between awaits"],
          ]}
        />
        <Callout kind="tip" title="Rule of thumb">
          Is your program mostly waiting? Use asyncio or a group of threads (a <strong>thread pool</strong>). Is it computing in plain Python? Use
          processes, or hand the work to NumPy, pandas or another library that releases the GIL.
        </Callout>
        <QuickCheck
          question="You must download 500 files and then parse each with a pure-Python parser that takes 50 ms. (To parse is to read and pick apart.) What is the best structure?"
          options={[
            "A thread pool for everything",
            "asyncio for everything, including parsing",
            "Threads or asyncio for the downloads, a process pool for the parsing",
            "A process pool for the downloads only",
          ]}
          answer={2}
          explanation="Downloads are I/O-bound and overlap well with threads or asyncio. Parsing in pure Python is CPU-bound, so it runs in parallel only in separate processes (or a free-threaded Python, explained below). Parsing inside the event loop would also freeze every other task."
        />
      </Section>

      <Section id="race" title="The GIL does not make your code thread-safe" eyebrow="Pitfalls">
        <p>
          A money tin holds ₹100. Two people look, and both read 100. One adds 10 and writes 110. The other adds 20 to the 100 they read and writes 120.
          The tin should say 130. One update is lost.
        </p>
        <p>
          This is a <strong>race condition</strong>: the result depends on who gets there first. The next program makes it happen on purpose. A{" "}
          <strong>barrier</strong> holds each thread until both have read.
        </p>
        <CodeBlock
          title="The money tin loses ₹10"
          lang="python"
          code={`import threading
import time

tin = 100
both_have_read = threading.Barrier(2)

def add(amount, pause):
    global tin                  # change the shared tin, not a private copy
    seen = tin                  # read
    both_have_read.wait()       # wait for the other person
    time.sleep(pause)           # decides who writes last
    tin = seen + amount         # write

a = threading.Thread(target=add, args=(10, 0.0))
b = threading.Thread(target=add, args=(20, 0.1))
a.start()
b.start()
a.join()
b.join()
print(tin)`}
          output={`120`}
        />
        <p>
          <strong>In words:</strong> both read 100. One writes 110, then the other writes 120 over it.
        </p>
        <p>
          The GIL does not stop this. Even <code>counter += 1</code> (add 1) is several steps: read, add, write. A thread switch in between lets two
          threads read the same old value. Below, you choose who moves. Lose an update, then turn on the lock.
        </p>
        <RaceCondition />
        <p>The fix: a lock. Two threads each add 1 to a counter 100,000 times.</p>
        <CodeBlock
          title="The fix"
          lang="python"
          code={`import threading

counter = 0
lock = threading.Lock()

def work(n):
    global counter
    for _ in range(n):
        with lock:          # read, add, write: one thread at a time
            counter += 1

a = threading.Thread(target=work, args=(100_000,))
b = threading.Thread(target=work, args=(100_000,))
a.start()
b.start()
a.join()
b.join()
print(counter)`}
          output={`200000`}
        />
        <p>
          <strong>In words:</strong> <code>with lock:</code> takes the lock, runs the indented line and gives it back. The total is 100,000 + 100,000.
        </p>
        <Trap
          title="“my test gave the right total, so no lock is needed”"
          wrong="Run the unlocked counter once, see 200000, and ship it."
          right="Guard shared data that threads change with a lock, or pass it between threads through a queue.Queue (a safe waiting line)."
          why="Whether updates get lost depends on timing and on the CPython version. A test that passes proves nothing."
        />
        <Callout kind="note" title="Going deeper: single steps that are safe today">
          Some single operations, such as <code>list.append</code> (add an item to a list), cannot be interrupted halfway in CPython. They are called{" "}
          <strong>atomic</strong>. Relying on that is fragile.
        </Callout>
      </Section>

      <Section id="asyncio" title="How the event loop really works" eyebrow="Advanced">
        <p>
          Your one cook works on a job until it must wait, then takes the next. The <strong>event loop</strong> is that cook.
        </p>
        <p>
          <code>async def</code> makes a function that can pause (a <strong>coroutine</strong>). A <strong>task</strong> is a coroutine that the loop has
          taken on. <code>await</code> means “pause here until this is ready, and let others run”. If nothing is ready, the loop sleeps and uses no computing
          power.
        </p>
        <p>
          Tasks switch only at an <code>await</code>. So code between two awaits needs no lock. But a call that blocks without <code>await</code> stops
          everyone. Step through the figure, then switch on the blocking call.
        </p>
        <EventLoopViz />
        <p>This program runs three fake downloads at once, then moves a blocking wait to a helper thread.</p>
        <CodeBlock
          title="Concurrent I/O, and how to keep the loop free"
          lang="python"
          code={`import asyncio, time

async def fetch(name, delay):
    await asyncio.sleep(delay)          # lets others run (time.sleep would block)
    return name

async def main():
    t0 = time.perf_counter()
    results = await asyncio.gather(fetch("A", 0.3), fetch("B", 0.1), fetch("C", 0.4))
    print(results, "overlapped:", time.perf_counter() - t0 < 0.7)

    # Blocking work belongs in a worker thread, not on the loop:
    await asyncio.to_thread(time.sleep, 0.1)
    print("blocking wait finished")

asyncio.run(main())`}
          output={`['A', 'B', 'C'] overlapped: True
blocking wait finished`}
        />
        <p>
          <strong>In words:</strong> <code>gather</code> runs the three together and returns their answers as a list, in the order
          you gave them. The waits are 0.3, 0.1 and 0.4 s. Together they take about 0.4 s, not 0.8 s. <code>asyncio.run</code> starts the loop.
        </p>
        <Callout kind="note" title="Going deeper: how the loop waits">
          The loop keeps a queue of ready tasks and a <strong>selector</strong> for I/O still in progress. The selector asks the operating system to report
          replies (using epoll, kqueue or IOCP, depending on the system). To keep CPU-heavy work off the loop, use <code>loop.run_in_executor</code> with a
          process pool.
        </Callout>

        <SubHeading>Free-threaded CPython</SubHeading>
        <p>
          Newer Python can be built without the GIL. This is called <strong>free-threaded</strong> CPython. Threads then run Python code in parallel on
          several cores. It is a separate build that you choose, and the default still has the GIL.
        </p>
        <p>Both builds need locks. Try “free-threaded” in the timeline above.</p>
        <Callout kind="note" title="Going deeper: versions and costs">
          The plan for this is called PEP 703 (a PEP is a Python change proposal). It shipped as experimental in CPython 3.13 (the{" "}
          <code>python3.13t</code> program). In 3.14 it became officially supported but still optional (PEP 779). A single thread runs somewhat slower on it,
          and C add-on libraries must be updated to work with it.
        </Callout>
        <QuickCheck
          question="A coroutine calls requests.get(url) (a blocking call that downloads a page) inside an async def. What happens?"
          options={[
            "Nothing special, the loop switches tasks automatically",
            "The whole event loop is frozen until the call returns, so other tasks stall",
            "Python raises an error",
            "The call runs in a new process",
          ]}
          answer={1}
          explanation="Switching happens only at await. A blocking call never hands control back, so no other task runs. Use a library made for asyncio, or wrap the call with asyncio.to_thread."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <RecallCards
          cards={[
            { front: "What does the GIL allow?", back: "In CPython with the GIL, only one thread per process runs Python bytecode at a time." },
            { front: "Which tool for waiting, and which for computing?", back: "Waiting (I/O): threads or asyncio.\nComputing in plain Python: processes." },
            { front: "Dinner: rice 20, dal 15, chopping 10 minutes. Overlapped?", back: "20 minutes, not 45. The two pots wait by themselves while you chop, so the longest job sets the time." },
            { front: "Why do threads help with downloads despite the GIL?", back: "A thread releases the GIL while it waits on the network, so the waits overlap." },
            { front: "Why can counter += 1 lose an update?", back: "It is read, add, write. Another thread can read the old value between your read and your write." },
            { front: "“The GIL makes my code thread-safe.” True?", back: "No. It does not cover a group of steps such as x += 1. Use a lock or a queue.Queue." },
            { front: "“Inside async def, a slow call pauses only that task.” True?", back: "Only if the task awaits it. A blocking call such as time.sleep freezes the whole loop." },
            { front: "Tin has ₹100. Two threads read it, then add 10 and 20. Possible end?", back: "110 or 120 instead of 130: the later write covers the earlier one." },
          ]}
        />
        <Connections
          items={[
            { href: "/python/comprehensions-generators", title: "Generators", why: "A generator also pauses and carries on." },
            { href: "/python/names-and-objects", title: "Names and objects", why: "Two workers can reach the same object." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The GIL", body: "One thread runs Python bytecode at a time. It is let go on blocking I/O and handed over after 5 ms when others wait." },
            { title: "CPU-bound", body: "Threads don't help. Use multiprocessing, or libraries such as NumPy that release the GIL. Count the cost of start-up and pickling." },
            { title: "I/O-bound", body: "Threads or asyncio overlap the waiting. asyncio handles far more waiting tasks than threads can." },
            { title: "Thread safety", body: "The GIL does not make x += 1 atomic. Use a Lock, or a Queue to pass data." },
            { title: "Free-threading", body: "Optional no-GIL build (PEP 703): experimental in 3.13, supported in 3.14. Still needs locks." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the GIL and why does it exist?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is one lock that lets only one thread run Python code at a time.
                </p>
                <p>
                  Precisely, it is a mutex (a lock) in CPython around the execution of bytecode. It simplifies memory management: Python counts how many
                  labels point at each object (reference counting), and that counting is not thread-safe without it. It also keeps single-threaded code and
                  C extensions fast and simple. The price is that threads cannot use several cores for Python code.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Do threads speed up a CPU-bound Python function? An I/O-bound one?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no for computing, yes for waiting.
                </p>
                <p>
                  CPU-bound threads take turns on the GIL, and you also pay for switching. An I/O-bound thread releases the GIL while it is blocked, so the
                  waits overlap. (CPython with the GIL.)
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When would you pick multiprocessing over asyncio?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when the work is computing, not waiting.
                </p>
                <p>
                  CPU-bound work needs several cores in parallel. asyncio runs on one thread, so it gains nothing there, and heavy computing would block the
                  loop. Processes cost start-up time, memory and pickling of arguments and results. Each job must be big enough to repay that.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is counter += 1 thread-safe under the GIL?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, two threads can lose an update.
                </p>
                <p>
                  It is a load, an add and a store, and Python may switch threads between them. Then two threads read the same value. Guard it with{" "}
                  <code>threading.Lock</code>, pass work through <code>queue.Queue</code>, or give each worker its own counter and add them up at the end.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why can one blocking call ruin an asyncio service, and how do you fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> there is only one worker, and the blocking call keeps it busy.
                </p>
                <p>
                  The loop is single-threaded and cooperative: tasks switch only at <code>await</code>. A blocking call (<code>time.sleep</code>,{" "}
                  <code>requests.get</code>, heavy computing) never hands control back. Every other task, timer and connection stalls, and response times
                  jump. Use asyncio libraries, or move the call out with <code>asyncio.to_thread</code> or <code>loop.run_in_executor</code> (a process pool
                  for CPU work).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What changes with free-threaded CPython (PEP 703), and does it remove the need for locks?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> threads can then compute in parallel, but you still need locks.
                </p>
                <p>
                  The free-threaded build has no GIL. It was experimental in 3.13 and is officially supported, though optional, in 3.14. CPU-bound threaded
                  code can then scale with cores. Single-threaded code is somewhat slower, and C extensions must be adapted.
                </p>
                <p>
                  The GIL never protected a group of steps, and without it races are easier to hit. Built-in types use internal locks so that they don&apos;t
                  get corrupted. Rules about your own data still need your own locks.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
