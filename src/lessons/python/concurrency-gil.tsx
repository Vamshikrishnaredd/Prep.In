import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { EventLoopViz, GilTimeline, RaceCondition, ScalingCurves } from "./widgets/concurrency-gil";

export default function Lesson() {
  return (
    <>
      <Lead>
        CPython has a global interpreter lock (the GIL): only one thread executes Python bytecode at a time. That makes threads useless for pure
        computation but still great for waiting on networks and disks. The interview skill is matching the tool to the bottleneck: threads or
        asyncio for I/O, processes for CPU.
      </Lead>

      <Section id="gil" title="What the GIL does (and does not do)" eyebrow="Basics">
        <p>
          The GIL is a mutex around the interpreter. A thread must hold it to run Python code. It gives up the lock when it blocks on I/O (sockets, files,{" "}
          <code>time.sleep</code>) and, if other threads are waiting, after the switch interval (5 ms by default, <code>sys.getswitchinterval()</code>).
          Many C extensions, NumPy included, also release it during long computations.
        </p>
        <p>
          Two consequences drive everything else. CPU-bound Python code gets no speedup from threads, because only one runs at a time. I/O-bound code
          does, because waiting threads don&apos;t need the lock. Try both workloads below.
        </p>
        <GilTimeline />
        <Callout kind="intuition" title="One cashier, many customers">
          Threads under the GIL are customers sharing one cashier. If everyone is busy filling in forms at the counter (CPU), they queue. If most of the
          time is spent waiting for a delivery (I/O), the cashier serves others in the meantime.
        </Callout>
      </Section>

      <Section id="choose" title="Threads vs processes vs asyncio" eyebrow="Choosing">
        <p>
          <strong>multiprocessing</strong> starts separate interpreters, each with its own GIL, so CPU-bound work scales across cores. You pay for start-up
          and for pickling arguments and results between processes. <strong>asyncio</strong> runs many coroutines on one thread and switches only at{" "}
          <code>await</code>, which is cheap and lock-free but needs async-aware libraries. <strong>threading</strong> works with ordinary blocking code,
          at the price of preemptive switching and shared-state bugs.
        </p>
        <ScalingCurves />
        <CompareTable
          head={["", "threading", "multiprocessing", "asyncio"]}
          rows={[
            ["Parallel Python code?", "No (GIL)", "Yes, one GIL per process", "No, single thread"],
            ["Best for", "Blocking I/O with legacy libraries", "CPU-bound work", "Thousands of concurrent network calls"],
            ["Switching", "Preemptive (OS + GIL)", "OS scheduler", "Cooperative, only at await"],
            ["Memory / start-up", "Light", "Heavy: a process each", "Lightest: a task is a small object"],
            ["Data sharing", "Shared memory, needs locks", "Pickled copies or shared memory", "Shared, no preemption between awaits"],
          ]}
        />
        <Callout kind="tip" title="Rule of thumb">
          Is the bottleneck waiting? Use asyncio or a thread pool. Is it computing in pure Python? Use processes, or push the work into NumPy, pandas or a
          compiled library that releases the GIL.
        </Callout>
        <QuickCheck
          question="You must download 500 files and then parse each with a pure-Python parser that takes 50 ms. What is the best structure?"
          options={[
            "A thread pool for everything",
            "asyncio for everything, including parsing",
            "Threads or asyncio for the downloads, a process pool for the parsing",
            "A process pool for the downloads only",
          ]}
          answer={2}
          explanation="Downloads are I/O-bound and overlap well with threads or asyncio. Parsing in pure Python is CPU-bound, so only separate processes (or a free-threaded build) run it in parallel. Parsing inside the event loop would also freeze every other task."
        />
      </Section>

      <Section id="race" title="The GIL does not make your code thread-safe" eyebrow="Pitfalls">
        <p>
          The GIL makes single bytecodes safe, but <code>counter += 1</code> compiles to several: load the value, add one, store it back. A thread switch
          between the load and the store lets two threads read the same old value, and one increment is lost. Be the scheduler and cause it yourself, then
          fix it with a lock.
        </p>
        <RaceCondition />
        <CodeBlock
          title="The fix"
          lang="python"
          code={`import threading

counter = 0
lock = threading.Lock()

def work(n):
    global counter
    for _ in range(n):
        with lock:          # the read-modify-write is now one critical section
            counter += 1`}
        />
        <Callout kind="pitfall" title="Whether you see it depends on the version">
          Whether a given run loses updates depends on timing and on the CPython version, so a test that passes proves nothing. Treat any shared mutable
          state as unsafe unless you guard it with a lock or hand data over through <code>queue.Queue</code>. Some single operations, such as{" "}
          <code>list.append</code>, are atomic in CPython, but relying on that is fragile.
        </Callout>
      </Section>

      <Section id="asyncio" title="How the event loop really works" eyebrow="Advanced">
        <p>
          The loop keeps a queue of ready tasks and a selector (epoll/kqueue/IOCP) for I/O that is in flight. It runs one task until that task hits an{" "}
          <code>await</code> on something not yet finished. Then it moves to the next ready task. If nothing is ready, it sleeps in the selector at zero CPU
          cost. Because switching happens only at <code>await</code>, tasks need no locks between awaits, but any blocking call stalls everyone.
        </p>
        <EventLoopViz />
        <CodeBlock
          title="Concurrent I/O, and how to keep the loop free"
          lang="python"
          code={`import asyncio, time

async def fetch(name, delay):
    await asyncio.sleep(delay)          # yields to the loop (time.sleep would block it)
    return name

async def main():
    t0 = time.perf_counter()
    results = await asyncio.gather(fetch("A", 0.03), fetch("B", 0.01), fetch("C", 0.04))
    print(results, f"{time.perf_counter() - t0:.2f}s")    # about 0.04s, not 0.08s

    # Blocking or CPU-heavy work belongs in a worker, not on the loop:
    await asyncio.to_thread(time.sleep, 0.04)

asyncio.run(main())`}
        />
        <SubHeading>Free-threaded CPython</SubHeading>
        <p>
          PEP 703 added an optional build without the GIL. It shipped as experimental in CPython 3.13 (the <code>python3.13t</code> binaries) and became an
          officially supported but still optional build in 3.14 (PEP 779). On it, threads run Python code in parallel on multiple cores, with some
          single-thread overhead, and extensions must be updated to be compatible. The default build still has the GIL, so code that needs correctness
          cannot assume either way: a lock around shared state is required in both. Try the free-threaded option in the timeline above.
        </p>
        <QuickCheck
          question="A coroutine calls requests.get(url) (a blocking call) inside an async def. What happens?"
          options={[
            "Nothing special, the loop switches tasks automatically",
            "The whole event loop is frozen until the call returns, so other tasks stall",
            "Python raises an error",
            "The call runs in a new process",
          ]}
          answer={1}
          explanation="Switching happens only at await. A blocking call never yields, so no other task runs. Use an async client, or wrap the call with asyncio.to_thread."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The GIL", body: "One thread runs Python bytecode at a time. It is released on blocking I/O and handed over every 5 ms when others wait." },
            { title: "CPU-bound", body: "Threads don't help. Use multiprocessing, or native libraries (NumPy etc.) that release the GIL. Weigh start-up and pickling costs." },
            { title: "I/O-bound", body: "Threads or asyncio overlap the waiting. asyncio scales to far more concurrent tasks than threads." },
            { title: "Thread safety", body: "The GIL does not make compound operations such as x += 1 atomic. Use a Lock, or a Queue to pass data." },
            { title: "Free-threading", body: "PEP 703: optional no-GIL build, experimental in 3.13, supported in 3.14. True thread parallelism, slight single-thread cost, still needs locks." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the GIL and why does it exist?",
            a: "A mutex in CPython that lets only one thread execute Python bytecode at a time. It simplifies memory management (reference counting is not thread-safe without it) and makes single-threaded code and C extensions fast and simple, at the cost of CPU parallelism across threads.",
          },
          {
            level: "Easy",
            q: "Do threads speed up a CPU-bound Python function? An I/O-bound one?",
            a: "CPU-bound: no, they take turns on the GIL, and you pay switching overhead. I/O-bound: yes, because a thread blocked on I/O releases the GIL, so the waits overlap.",
          },
          {
            level: "Medium",
            q: "When would you pick multiprocessing over asyncio?",
            a: "For CPU-bound work, which needs several cores in parallel. asyncio runs on one thread and gains nothing from computation, and heavy computation would block the loop. Processes cost start-up time, memory and pickling for arguments and results, so the work per task must be large enough to repay that.",
          },
          {
            level: "Medium",
            q: "Is counter += 1 thread-safe under the GIL?",
            a: "No. It is a load, an add and a store, and the interpreter may switch threads between them, so two threads can read the same value and one update is lost. Guard it with threading.Lock, use queue.Queue, or give each worker its own counter and combine them at the end.",
          },
          {
            level: "Hard",
            q: "Why can one blocking call ruin an asyncio service, and how do you fix it?",
            a: "The loop is single-threaded and cooperative: tasks switch only at await. A blocking call (time.sleep, requests.get, heavy computation) never yields, so every other task, timer and connection stalls and latencies spike. Use async libraries, or offload with asyncio.to_thread or loop.run_in_executor (a process pool for CPU work).",
          },
          {
            level: "Hard",
            q: "What changes with free-threaded CPython (PEP 703), and does it remove the need for locks?",
            a: "The free-threaded build (experimental in 3.13, officially supported in 3.14, still optional) has no GIL, so threads execute Python in parallel and CPU-bound threaded code can scale with cores. Single-threaded code is somewhat slower, and C extensions must be adapted. Locks are still needed: the GIL never protected compound operations, and without it, races are easier to hit. Built-in types use internal locking so they don't corrupt, but your own invariants still need locks.",
          },
        ]}
      />
    </>
  );
}
