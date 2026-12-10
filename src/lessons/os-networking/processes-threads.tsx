import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { AddressSpace, ContextSwitch, ForkCow, ProcessStates, ThreadsVsProcesses } from "./widgets/processes-threads";

export default function ProcessesThreads() {
  return (
    <>
      <Lead>
        <p>
          &quot;What&apos;s the difference between a process and a thread?&quot; is the most common OS question in interviews, and the shallow answer
          (&quot;threads are lighter&quot;) is not enough. Interviewers want to hear <em>what</em> is shared, what a context switch actually costs, and
          how <code>fork()</code> manages to be cheap. By the end of this page you can draw a process&apos;s memory, narrate a context switch register by
          register and explain copy-on-write.
        </p>
      </Lead>

      <Section id="address-space" title="What a process is made of" eyebrow="Basics">
        <p>
          A <strong>program</strong> is a file on disk. A <strong>process</strong> is a running instance of it: a private virtual address space, one or
          more threads of execution, and kernel bookkeeping (PID, open files, credentials, signal handlers) kept in a{" "}
          <strong>process control block</strong> (PCB; <code>task_struct</code> on Linux). Run the same program twice and you get two processes with
          the same code and completely separate memory.
        </p>
        <p>The address space has a fixed shape. Learn it once and half of all &quot;where does this variable live?&quot; questions answer themselves.</p>
        <AddressSpace />
        <Callout kind="intuition">
          <p>
            Stack and heap grow toward each other on purpose: the gap between them is unmapped, so either can use it. The stack is fast and automatic
            (moving one pointer allocates a whole frame) but small and tied to the call; the heap is flexible and outlives calls, but every byte must be
            managed by an allocator and eventually freed.
          </p>
        </Callout>
        <p>
          A process isn&apos;t always running. The kernel tracks a <strong>state</strong> for each one, and moves it between states on interrupts,
          system calls and scheduler decisions:
        </p>
        <ProcessStates />
      </Section>

      <Section id="threads" title="Threads: one address space, many stacks" eyebrow="Basics">
        <p>
          A <strong>thread</strong> is an independent flow of execution inside a process. All threads of a process share its code, globals, heap and
          open files; each thread has its own <strong>stack</strong>, its own <strong>registers</strong> (program counter, stack pointer) and its own
          thread-local storage. The kernel schedules threads, not processes: on Linux both are &quot;tasks&quot;, and a thread is just a task created
          with <code>clone()</code> flags that share the parent&apos;s memory and file table.
        </p>
        <ThreadsVsProcesses />
        <CompareTable
          head={["", "Process", "Thread"]}
          rows={[
            ["Address space", "Its own, isolated by the MMU", "Shared with the other threads of its process"],
            ["Private state", "Everything", "Stack, registers (PC, SP), thread-local storage, signal mask"],
            ["Created with", "fork() / exec(), CreateProcess", "pthread_create, std::thread (clone() on Linux)"],
            ["Creation cost", "Higher: page tables, PCB, fd table (COW keeps it tolerable)", "Lower: a stack, a register set and a TID"],
            ["Context switch", "Page-table switch, TLB and caches go cold", "Same address space: cheaper, caches stay warm"],
            ["Communication", "IPC: pipes, sockets, shared memory", "Just read and write shared variables (with locks)"],
            ["Failure isolation", "A crash kills only that process", "A segfault in any thread kills the whole process"],
          ]}
        />
        <QuickCheck
          question="Which of these is NOT shared between two threads of the same process?"
          options={["The heap", "Global variables", "Open file descriptors", "The stack pointer register and the call stack"]}
          answer={3}
          explanation={
            <>
              Each thread has its own registers and its own stack, so local variables are per-thread. Subtle point: the stacks still live in the one shared
              address space, so a thread <em>can</em> reach another thread&apos;s locals through a pointer. Nothing in hardware stops it, which is exactly
              why returning a pointer to a local is such a nasty bug.
            </>
          }
        />
      </Section>

      <Section id="context-switch" title="What a context switch really does" eyebrow="Core">
        <p>
          A single core runs one thread at a time. To share it, the kernel periodically (timer interrupt) or voluntarily (the thread blocks on I/O or a
          lock) <strong>switches context</strong>: it saves the running thread&apos;s registers into its PCB, picks another runnable thread, and restores
          that thread&apos;s registers. If the new thread belongs to a different process, it also switches page tables.
        </p>
        <ContextSwitch />
        <p>
          The direct cost (trap, save, schedule, restore) is on the order of a microsecond on modern hardware. The indirect cost is usually larger: the
          incoming thread finds caches, branch predictors and, for a process switch, the TLB full of someone else&apos;s data, so it runs slowly for a
          while. That is why systems with thousands of busy threads spend real time just switching, and why event loops (one thread, many connections)
          became popular for servers.
        </p>
        <Callout kind="tip">
          <p>
            When asked &quot;why are threads cheaper?&quot;, be specific: no page-table switch, so no TLB flush; caches hold the shared data; and creating
            one needs only a stack and a register set instead of a whole address space. Then add the trade-off: shared memory means races, and one bad
            thread can crash everyone.
          </p>
        </Callout>
      </Section>

      <Section id="fork" title="fork(), exec() and copy-on-write" eyebrow="Core">
        <p>
          On Unix, new processes are made in two steps. <code>fork()</code> clones the calling process: the child is identical, down to the program
          counter, so both return from the same call. The only difference is the return value: <strong>0 in the child</strong>, the{" "}
          <strong>child&apos;s PID in the parent</strong> (and -1 on failure). The child then usually calls <code>exec()</code>, which replaces its
          memory with a new program. Copying gigabytes only to throw them away would be absurd, so the kernel copies lazily:
        </p>
        <ForkCow />
        <CodeBlock
          title="fork() returns twice"
          code={`import os

counter = 0
pid = os.fork()              # one process calls it, two processes return from it
if pid == 0:                 # child: fork() returned 0
    counter += 1             # writes its own copy (copy-on-write)
    print("child sees", counter)
    os._exit(0)
else:                        # parent: fork() returned the child's PID
    os.waitpid(pid, 0)       # reap the child so it doesn't stay a zombie
    print("parent sees", counter)`}
          output={`child sees 1
parent sees 0`}
          highlightLines={[4, 10]}
        />
        <QuickCheck
          question="A process with 2 GB of heap calls fork(). How much extra physical memory is used right after fork() returns?"
          options={["About 2 GB: the heap is copied", "About 1 GB: only half the pages are copied", "Almost none: just page tables and kernel structures", "Zero, and it stays zero forever"]}
          answer={2}
          explanation={
            <>
              With copy-on-write, fork() copies the page tables and marks pages read-only; frames are shared. Memory grows only as pages are written.
              That is also the catch: Redis snapshots by forking, and under a heavy write load the child&apos;s and parent&apos;s pages diverge until
              memory use can approach double.
            </>
          }
        />
        <Callout kind="pitfall" title="Zombies and orphans">
          <p>
            When a child exits, its PCB stays around holding the exit status until the parent calls <code>wait()</code>: until then it is a{" "}
            <strong>zombie</strong>. A parent that never waits leaks PIDs. If the parent dies first, the child is an <strong>orphan</strong> and is
            re-parented to init (PID 1) or a subreaper, which reaps it.
          </p>
        </Callout>
      </Section>

      <Section id="ipc" title="How processes talk: IPC" eyebrow="In practice">
        <p>
          Isolation is the point of processes, so sharing anything takes an explicit channel provided by the kernel. Pick by the shape of the data and
          by whether the processes are on the same machine:
        </p>
        <CompareTable
          head={["Mechanism", "How it works", "Typical use"]}
          rows={[
            ["Pipe", "One-way byte stream through a kernel buffer, between related processes", "Shell pipelines: ls | grep foo"],
            ["Named pipe (FIFO)", "A pipe with a name in the filesystem, so unrelated processes can open it", "Simple local producer/consumer"],
            ["Message queue", "Kernel-managed queue of discrete messages with priorities", "Passing records without framing them yourself"],
            ["Shared memory", "The same physical pages mapped into both address spaces", "Fastest option for big data; you must add your own locking"],
            ["Unix domain socket", "Socket API, but local: no network stack; can pass file descriptors", "Local services: Docker daemon, PostgreSQL, X11"],
            ["TCP / UDP socket", "Through the network stack, across machines", "Anything distributed"],
            ["Signals", "Asynchronous notification carrying only a number", "SIGTERM, SIGINT (Ctrl-C), SIGCHLD"],
          ]}
        />
        <SubHeading>Choosing between threads and processes</SubHeading>
        <p>
          Use <strong>threads</strong> when tasks share lots of state and you can afford careful locking. Use <strong>processes</strong> for isolation
          (browsers put each site in its own process so a crash or exploit stays contained), for using several cores from a language whose runtime
          serializes threads (CPython&apos;s GIL), or when components are written in different languages. Many systems mix them: a pool of worker
          processes, each with several threads.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Process", body: "A running program: private virtual address space + ≥1 thread + PCB (PID, state, registers, open files)." },
            { title: "Memory layout", body: "Top to bottom: kernel, stack ↓, mmap/shared libs, heap ↑, .bss, .data, .text/.rodata." },
            { title: "Thread", body: "Shares code, globals, heap and files; owns its stack, registers and thread-local storage." },
            { title: "Context switch", body: "Trap → save registers to PCB → pick next → (switch page tables) → restore → resume. Process switches also cool the TLB." },
            { title: "fork + exec", body: "fork() returns 0 to the child and the child's PID to the parent; COW makes it cheap; exec() replaces the image." },
            { title: "IPC", body: "Pipes, FIFOs, message queues, shared memory (fastest, needs locks), sockets, signals." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between a process and a thread?",
            a: (
              <p>
                A process is an isolated execution environment: its own virtual address space, open files and PCB. A thread is a unit of scheduling inside a
                process. Threads of one process share the address space (code, globals, heap) and file descriptors, but each has its own stack, registers
                and thread-local storage. Consequences: threads are cheaper to create and switch and communicate through memory, but need synchronization
                and share fate; processes are isolated and need IPC.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What does fork() return, and how does it differ from exec()?",
            a: (
              <p>
                fork() creates a near-identical child and returns twice: 0 in the child, the child&apos;s PID in the parent, -1 on failure. exec() does not
                create a process; it replaces the current process&apos;s memory image with a new program while keeping the PID and (non close-on-exec)
                file descriptors. A shell runs a command with fork() + exec() in the child + wait() in the parent.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Walk me through a context switch. Why is switching between threads cheaper than between processes?",
            a: (
              <p>
                An interrupt or system call enters the kernel; the kernel saves the current thread&apos;s registers (PC, SP, general and FP registers) into
                its PCB, marks it ready or blocked, the scheduler picks the next thread, the kernel switches the page-table base if the next thread is in
                another process, restores the next thread&apos;s registers and returns to user mode. Threads of the same process skip the page-table switch,
                so no TLB invalidation, and the shared working set is already in cache. The biggest cost of a process switch is usually that indirect
                cache/TLB warm-up, not the register save itself.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is copy-on-write and where does it matter in practice?",
            a: (
              <p>
                After fork(), parent and child map the same physical frames, marked read-only. The first write to a page by either side traps; the kernel
                copies just that page, maps the copy writable for the writer and resumes. So fork() costs only the page tables, and fork + exec copies
                almost nothing. In practice: Redis forks a child (BGSAVE) to write a consistent snapshot to disk while the parent keeps
                serving; under heavy writes memory use can approach double. Pre-fork servers (Gunicorn) share read-only code and data across workers.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What are zombie and orphan processes?",
            a: (
              <p>
                A zombie has exited but its parent hasn&apos;t called wait()/waitpid() yet, so the kernel keeps its PID and exit status. It uses no memory
                beyond that entry, but a parent that never reaps can exhaust PIDs. Fix the parent (wait, or handle SIGCHLD). An orphan&apos;s parent died
                first; it is adopted by init (PID 1) or a designated subreaper, which reaps it when it exits. In containers, PID 1 must reap zombies,
                which is why tiny init processes like tini exist.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why would a Python service use multiprocessing instead of threads?",
            a: (
              <p>
                In standard CPython, the Global Interpreter Lock lets only one thread execute Python bytecode at a time, so CPU-bound work does not speed up
                with threads (I/O-bound work does, because the GIL is released while waiting). Separate processes each have their own interpreter and
                GIL, so they use multiple cores, at the cost of IPC and pickling for communication. Free-threaded CPython builds remove the GIL but are not
                yet the default.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A server creates one thread per connection and falls over at 10,000 connections. Why, and what would you do?",
            a: (
              <p>
                Each thread reserves a stack (8 MB of virtual address space by default on Linux, with physical memory for every page touched), plus kernel
                structures, and thousands of runnable threads mean constant context switches and cold caches. Most of those threads are just waiting on
                sockets. Better: an event loop with non-blocking I/O and epoll/kqueue (one thread per core handling many connections, like nginx or
                Node), or a small thread pool fed by such a loop, or lightweight user-space threads (goroutines, virtual threads) that the runtime
                multiplexes onto a few OS threads.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What's the difference between user-level (green) threads and kernel threads?",
            a: (
              <p>
                Kernel threads are scheduled by the OS: they can run in parallel on multiple cores and a blocking system call blocks only that thread, but
                creating and switching them costs a trap into the kernel. User-level threads are scheduled by a runtime inside one process: creating and
                switching them is a function call, but the kernel sees only the underlying OS threads, so a blocking syscall can stall all of them unless
                the runtime intercepts it. Modern runtimes use M:N scheduling (many goroutines or Java virtual threads on a few kernel threads) and turn
                blocking I/O into non-blocking calls underneath.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
