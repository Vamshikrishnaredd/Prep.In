import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { AddressSpace, ContextSwitch, ForkCow, ProcessStates, ThreadsVsProcesses } from "./widgets/processes-threads";

/** Left: one kitchen, two cooks, one jar with 8. Right: two kitchens, one cook and one jar with 9 in each. */
function KitchensPicture() {
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="On the left, one kitchen where two cooks share one jar holding 8. On the right, two kitchens, each with one cook and its own jar holding 9"
    >
      <text x={60} y={14} fontSize={11} textAnchor="middle" fill="#3f3f46">
        1 kitchen
      </text>
      <text x={196} y={14} fontSize={11} textAnchor="middle" fill="#3f3f46">
        2 kitchens
      </text>
      <rect x={4} y={22} width={112} height={122} rx={8} fill="#eef2ff" stroke="#4f46e5" strokeWidth={1.5} />
      <rect x={45} y={40} width={30} height={38} rx={5} fill="#fff" stroke="#ea580c" strokeWidth={2} />
      <text x={60} y={65} fontSize={16} fontWeight={700} textAnchor="middle" fill="#c2410c">
        8
      </text>
      <line x1={34} y1={100} x2={50} y2={80} stroke="#71717a" strokeWidth={1.5} />
      <line x1={86} y1={100} x2={70} y2={80} stroke="#71717a" strokeWidth={1.5} />
      {[30, 90].map((x) => (
        <g key={x}>
          <circle cx={x} cy={110} r={10} fill="#18181b" />
          <text x={x} y={136} fontSize={11} textAnchor="middle" fill="#3f3f46">
            cook
          </text>
        </g>
      ))}
      {[22, 88].map((y) => (
        <g key={y}>
          <rect x={136} y={y} width={120} height={56} rx={8} fill="#eef2ff" stroke="#4f46e5" strokeWidth={1.5} />
          <circle cx={164} cy={y + 22} r={10} fill="#18181b" />
          <text x={164} y={y + 48} fontSize={11} textAnchor="middle" fill="#3f3f46">
            cook
          </text>
          <line x1={176} y1={y + 24} x2={208} y2={y + 26} stroke="#71717a" strokeWidth={1.5} />
          <rect x={210} y={y + 9} width={30} height={38} rx={5} fill="#fff" stroke="#ea580c" strokeWidth={2} />
          <text x={225} y={y + 34} fontSize={16} fontWeight={700} textAnchor="middle" fill="#c2410c">
            9
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function ProcessesThreads() {
  return (
    <>
      <Lead>
        <p>
          Two cooks work in one kitchen and share one jar of sugar. Two other cooks each have a kitchen of their own. What happens when one cook uses
          sugar? What happens when a kitchen catches fire?
        </p>
        <p>Your computer faces the same choice. This page shows what gets shared, what gets copied and what that costs.</p>
      </Lead>

      <BigIdea
        hook="A process is a kitchen of its own. A thread is a cook inside it. Cooks in one kitchen share the jar; kitchens do not."
        because="Sharing makes talking easy, but one accident reaches everybody. Separate kitchens are safe, but they must phone each other."
      >
        <KitchensPicture />
      </BigIdea>

      <Section id="by-hand" title="Two cooks, one jar of sugar" eyebrow="Start here">
        <p>A jar holds 10 spoons of sugar. Every cook takes 1 spoon. Each cook also keeps a paper slip that says “I am at step 3”.</p>
        <QuickCheck
          kind="predict"
          question="There are two kitchens with one cook each. Each kitchen has its own jar of 10. Both cooks take 1 spoon. What does the first cook find in their jar?"
          options={["8, because two spoons were taken", "9, because only one spoon left this jar", "10, because each cook gets a fresh jar every time"]}
          answer={1}
          explanation="9. The other spoon came out of the other jar. In one shared kitchen, the jar would hold 8."
        />
        <CompareTable
          head={["What happens", "1 kitchen, 2 cooks", "2 kitchens"]}
          rows={[
            ["Jars at the start", "one: 10", "two: 10, 10"],
            ["Each takes 1", "8", "9 and 9"],
            ["See the other’s sugar", "look in the jar", "must phone"],
            ["One kitchen burns", "both stop", "one stops"],
          ]}
        />
        <p>Two more kitchen events:</p>
        <ul>
          <li>
            <strong>One cook, two recipes.</strong> Before changing over, the cook writes “soup, step 3” and puts the soup tools away. Then the other
            recipe comes out. That takes time and cooks nothing.
          </li>
          <li>
            <strong>A second kitchen opens as a copy of the first.</strong> The recipe book has 100 pages. Nobody copies it: both kitchens read the
            same book. Then one cook wants to change a page. Only that page is copied: 1 page, not 100.
          </li>
        </ul>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A kitchen", "process: a program that is running"],
            ["A cook", "thread: one worker inside a process"],
            ["The shared jar", "heap and global variables"],
            ["The paper slip", "the thread’s own stack and registers"],
            ["A phone call", "IPC (inter-process communication)"],
            ["Changing recipes", "context switch"],
            ["Copy a page only on change", "copy-on-write"],
          ]}
        />
        <p>
          A <strong>global variable</strong> is defined outside every function. The <strong>heap</strong> is the memory room for things that stay
          longer. The <strong>stack</strong> holds notes about the function calls that are open now. A <strong>register</strong> is a tiny store inside
          the processor.
        </p>
        <p>
          Here is the jar in Python. First two threads take a spoon, then two processes do. <code>global jar</code> means “change the outer{" "}
          <code>jar</code>”. <code>start()</code> begins a worker and <code>join()</code> waits for it to finish.
        </p>
        <CodeBlock
          title="One jar for threads, one jar each for processes"
          code={`import multiprocessing
import threading

jar = 10

def cook():
    global jar
    jar -= 1                      # take one spoon
    print("cook sees", jar, flush=True)

def run(worker_type):
    for _ in range(2):            # two cooks, one after the other
        w = worker_type(target=cook)
        w.start()
        w.join()
    print("my jar now", jar, flush=True)

if __name__ == "__main__":        # run this only in the first process
    print("processes", flush=True)
    run(multiprocessing.Process)
    print("threads", flush=True)
    run(threading.Thread)`}
          output={`processes
cook sees 9
cook sees 9
my jar now 10
threads
cook sees 9
cook sees 8
my jar now 8`}
        />
        <p>
          <strong>In words:</strong> each new process gets its own <code>jar = 10</code>, so both see 9. The starting process keeps 10. The two threads share that jar: 10 → 9 → 8. <code>flush=True</code> prints each line at once.
        </p>
      </Section>

      <Section id="address-space" title="What a process is made of" eyebrow="Basics">
        <p>
          A <strong>program</strong> is a file of instructions on disk. A <strong>process</strong> is that program while it runs. Run one program
          twice and you get two processes. They have the same code but separate memory.
        </p>
        <p>Every process has three things:</p>
        <ul>
          <li>
            Its own <strong>virtual address space</strong>: a private set of memory addresses. The system turns them into real places in memory.
          </li>
          <li>One or more threads.</li>
          <li>
            A <strong>process control block</strong> (PCB): a record kept by the <strong>kernel</strong>, the part of the operating system in charge.
          </li>
        </ul>
        <p>
          The PCB holds the ID number (<strong>PID</strong>), the state, saved registers and the list of open files.
        </p>
        <p>
          The address space is laid out in a standard way. The figure has its own small program, written in the C language. Click a line to see where
          its data lives. Then press the buttons and watch the stack and heap grow.
        </p>
        <AddressSpace />
        <Callout kind="intuition">
          <p>
            The <strong>stack</strong> is fast and automatic. A function call gets its space by moving one pointer (an address marker). But the stack
            is small, and the space is gone when the function returns.
          </p>
          <p>
            The <strong>heap</strong> is flexible, and things there outlive the call. But somebody must hand out every byte and later free it.
          </p>
        </Callout>
        <p>
          A process is not always running. It may be ready, or waiting for something slow. The kernel keeps a <strong>state</strong> for it. In the
          figure, press the buttons to move one process through its life.
        </p>
        <ProcessStates />
        <Callout kind="note" title="Going deeper: names you may be asked about">
          <p>
            On Linux the PCB is a structure called <code>task_struct</code>. It also covers credentials (who you are) and signal handlers (code that
            runs when a notice arrives). The stack and heap grow toward each other, with unused addresses between them.
          </p>
        </Callout>
      </Section>

      <Section id="threads" title="Threads: one address space, many stacks" eyebrow="Basics">
        <p>
          A <strong>thread</strong> is one line of work inside a process. All threads of a process share the code, the global variables, the heap and
          the open files.
        </p>
        <p>Each thread keeps its own:</p>
        <ul>
          <li>
            <strong>stack</strong>: its open calls and their local variables;
          </li>
          <li>
            <strong>registers</strong>, such as the <strong>program counter</strong> (which instruction is next) and the <strong>stack pointer</strong>{" "}
            (where its stack ends);
          </li>
          <li>
            <strong>thread-local storage</strong>: variables where every thread has a private copy.
          </li>
        </ul>
        <p>
          The kernel picks which <em>thread</em> runs next, not which process. This picking is called <strong>scheduling</strong>. In the figure, run
          worker A and worker B, then switch between threads and processes. Its counter starts at 0 and counts up.
        </p>
        <ThreadsVsProcesses />
        <CompareTable
          head={["", "Process", "Thread"]}
          rows={[
            ["Memory", "Its own, walled off by the hardware", "Shared inside its process"],
            ["Private", "Everything", "Stack, registers, thread-local storage, signal mask"],
            ["Created with", "fork() / exec(), CreateProcess", "pthread_create, std::thread"],
            ["Cost to create", "Higher", "Lower"],
            ["Switching", "Change the memory map; caches go cold", "Cheaper; caches stay warm"],
            ["Talking", "IPC: pipes, sockets, shared memory", "Shared variables, with locks"],
            ["A crash", "Kills only that process", "A bad memory access kills the whole process"],
          ]}
        />
        <p>
          The hardware wall is the <strong>MMU</strong> (memory management unit). A <strong>cache</strong> is a small, fast copy of recent data. A{" "}
          <strong>lock</strong> is a single key. The <strong>signal mask</strong> lists the notices a thread holds back.
        </p>
        <QuickCheck
          question="Which of these is NOT shared between two threads of the same process?"
          options={["The heap", "Global variables", "Open file descriptors", "The stack pointer register and the call stack"]}
          answer={3}
          explanation={
            <>
              Each thread has its own registers and stack, so local variables are private to it. (A file descriptor is the number of an open file.) The
              stacks still sit in the one shared memory. So a thread <em>can</em> reach another thread’s locals through a saved address. No hardware
              stops it.
            </>
          }
        />
        <Trap
          title="“each thread has its own copy of a global”"
          wrong="Two threads each add 1 to a global counter, so each sees 1."
          right="There is one counter, and it should end at 2. Without a lock it can end at 1: one update overwrites the other."
          why="When the result depends on who comes first, it is called a race condition."
        />
        <Callout kind="note" title="Going deeper: Linux sees tasks">
          <p>
            Linux calls both processes and threads “tasks”. A thread is a task made with <code>clone()</code> flags that share the parent’s memory and
            open-file table. Creating a process needs page tables (the memory map), a PCB and a file table. A thread needs a stack, registers and an ID
            (TID).
          </p>
        </Callout>
      </Section>

      <Section id="context-switch" title="What a context switch really does" eyebrow="Core">
        <p>
          A <strong>core</strong> is the part of the processor that does work. One core runs one thread at a time
          (some chips pretend to be two cores).
        </p>
        <p>To share a core, the kernel switches between threads. A switch happens for two reasons:</p>
        <ul>
          <li>
            A <strong>timer interrupt</strong>: a clock in the hardware stops the thread and calls the kernel.
          </li>
          <li>The thread must wait, for a file, the network or a lock.</li>
        </ul>
        <p>
          The kernel saves the registers of the running thread. It picks another thread that is ready. Then it loads that thread’s saved registers. This
          is a <strong>context switch</strong>. If the new thread belongs to another process, the memory map changes too.
        </p>
        <p>Step through the switch, then tick the box and compare step 5.</p>
        <ContextSwitch />
        <p>
          The saving and loading takes about a microsecond (a millionth of a second). The hidden cost is usually larger. The new thread finds the
          caches full of another thread’s data, so it runs slowly for a while.
        </p>
        <p>
          After a process switch, the <strong>TLB</strong> is also no help. It is a short list of recent address lookups. Too many busy threads can
          spend much of their time switching. So many servers use an <strong>event loop</strong>: one thread that serves many connections in turn.
        </p>
        <Callout kind="tip">
          <p>Asked “why are threads cheaper?”, name the reasons:</p>
          <ul>
            <li>The memory map stays, so the TLB is not emptied.</li>
            <li>The caches already hold the shared data.</li>
            <li>A new thread needs a stack and registers, not a whole address space.</li>
          </ul>
          <p>Then give the price: race conditions, and one bad thread can crash all.</p>
        </Callout>
        <Callout kind="note" title="Going deeper: inside the switch">
          <p>
            The processor also keeps a <strong>branch predictor</strong>, which guesses where the code goes next. That goes cold too. Some processors
            tag TLB entries with a process number (PCID), so they need not throw them away.
          </p>
        </Callout>
      </Section>

      <Section id="fork" title="fork(), exec() and copy-on-write" eyebrow="Core">
        <p>
          On Linux and macOS, a new program usually starts in two steps. <code>fork()</code> copies the running process.
          The original is the <strong>parent</strong> and the copy is the <strong>child</strong>.
        </p>
        <p>Both continue from the same line. Only the return value of <code>fork()</code> differs:</p>
        <ul>
          <li>
            the child gets <strong>0</strong>;
          </li>
          <li>
            the parent gets the <strong>child’s PID</strong>;
          </li>
          <li>
            in C, <strong>-1</strong> means it failed (Python raises an error instead).
          </li>
        </ul>
        <p>
          The child then often calls <code>exec()</code>, which throws away its memory and loads a new program. Copying gigabytes first would be a
          waste. So the kernel uses <strong>copy-on-write</strong>: both share the memory, and a piece is copied only when somebody writes to it.
        </p>
        <p>
          Memory is cut into fixed-size pieces called <strong>pages</strong>. A <strong>frame</strong> is a real place in RAM that holds one page. In
          the figure, press fork(), then write to a page. Watch which frames get copied.
        </p>
        <ForkCow />
        <p>
          This sample forks, and the child adds 1 to a counter. It needs Linux or macOS. <code>os._exit(0)</code> ends the child at once.{" "}
          <code>os.waitpid</code> makes the parent wait for the child.
        </p>
        <CodeBlock
          title="fork() returns twice"
          code={`import os

counter = 0
pid = os.fork()              # one process calls it, two processes return from it
if pid == 0:                 # child: fork() returned 0
    counter += 1             # writes its own copy (copy-on-write)
    print("child sees", counter, flush=True)
    os._exit(0)
else:                        # parent: fork() returned the child's PID
    os.waitpid(pid, 0)       # collect the child so it doesn't stay a zombie
    print("parent sees", counter)`}
          output={`child sees 1
parent sees 0`}
          highlightLines={[4, 10]}
        />
        <p>
          <strong>In words:</strong> the child changes its copy from 0 to 1. The parent still has 0.
        </p>
        <QuickCheck
          question="A process with 2 GB of heap calls fork(). How much extra physical memory is used right after fork() returns?"
          options={["About 2 GB: the heap is copied", "About 1 GB: only half the pages are copied", "Almost none: just page tables and kernel structures", "Zero, and it stays zero forever"]}
          answer={2}
          explanation={
            <>
              fork() copies only the <strong>page tables</strong> (the lists that say which page is in which frame). It marks writable pages read-only,
              so a write can be caught. Memory grows as pages are written. If nearly all are written while both live, use can approach double.
            </>
          }
        />
        <Trap
          title="“fork() copies all the memory”"
          wrong="The recipe book has 100 pages, so opening the second kitchen copies 100 pages."
          right="It copies none of the pages. When one cook changes one page, only that 1 page is copied."
          why="Most pages are only read, and reading can be shared safely."
        />
        <Callout kind="pitfall" title="Zombies and orphans">
          <p>
            A finished child leaves a small record with its exit status. It stays until the parent calls <code>wait()</code> to read it. Until then the
            child is a <strong>zombie</strong>. A parent that never waits can use up all the PIDs.
          </p>
          <p>
            If the parent ends first, the child is an <strong>orphan</strong>. Another process adopts it: <strong>init</strong> (PID 1, the first
            process) or a chosen helper called a subreaper. The adopter does the waiting.
          </p>
        </Callout>
      </Section>

      <Section id="ipc" title="How processes talk: IPC" eyebrow="In practice">
        <p>
          Separate kitchens need a phone. For processes, <strong>IPC</strong> is a channel that the kernel provides. Pick by the kind of data, and by
          whether both sides are on one machine.
        </p>
        <CompareTable
          head={["Mechanism", "How it works", "Typical use"]}
          rows={[
            ["Pipe", "Bytes flow one way through the kernel, between related processes", "Shell commands: ls | grep foo"],
            ["Named pipe (FIFO)", "A pipe with a file name, so unrelated processes can open it", "Simple sender and receiver"],
            ["Message queue", "The kernel keeps separate messages, with priorities", "Sending records one by one"],
            ["Shared memory", "The same frames appear in both processes", "Fastest for big data; you add the locks"],
            ["Unix domain socket", "A two-way socket inside one machine; can pass open files", "Docker, PostgreSQL, X11"],
            ["TCP / UDP socket", "Goes through the network, between machines", "Anything across computers"],
            ["Signals", "A short notice, usually just a number", "SIGTERM, SIGINT (Ctrl-C), SIGCHLD"],
          ]}
        />
        <p>
          <strong>In words:</strong> a <strong>socket</strong> is one end of a two-way connection. SIGTERM asks a process to stop. SIGCHLD tells a
          parent that a child changed, for example ended.
        </p>
        <SubHeading>Choosing between threads and processes</SubHeading>
        <p>
          Use <strong>threads</strong> when tasks share lots of data and you can lock it with care. Use <strong>processes</strong> in these cases:
        </p>
        <ul>
          <li>You want a crash or an attack to stay contained. Browsers put sites in separate processes for this.</li>
          <li>
            You need several cores in standard Python (CPython). Its <strong>GIL</strong> (global interpreter lock) lets one thread run Python code at a
            time.
          </li>
          <li>The parts are written in different languages.</li>
        </ul>
        <p>Many systems mix both: several worker processes, each with several threads.</p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "What do threads of one process share, and what is private?", back: "Shared: code, globals, heap, open files.\nPrivate: stack, registers, thread-local storage." },
            { front: "What does fork() return?", back: "0 in the child, the child's PID in the parent. In C, -1 on failure." },
            { front: "The steps of a context switch?", back: "Enter the kernel → save registers → pick next → new memory map if another process → load → resume." },
            { front: "Why is a thread switch usually cheaper than a process switch?", back: "The memory map stays, so the TLB is not emptied, and the caches already hold the shared data." },
            { front: "Why is fork() cheap for a big process?", back: "Copy-on-write. It copies page tables, not the pages. A page is copied only when somebody writes to it." },
            { front: "Can a thread ever reach another thread's local variable?", back: "Yes, through its address. Stacks are separate but sit in the same shared memory." },
            { front: "Is a zombie a process that is still running?", back: "No. It has ended. Only its small record stays until the parent calls wait()." },
            { front: "Jar of 10: two cooks in one kitchen vs two kitchens. Each takes 1.", back: "One kitchen (threads): the jar holds 8.\nTwo kitchens (processes): the jars hold 9 and 9." },
          ]}
        />
        <Connections
          items={[
            { href: "/os-networking/cpu-scheduling", title: "CPU scheduling", why: "Which ready thread gets the core next." },
            { href: "/os-networking/concurrency-deadlocks", title: "Concurrency and deadlocks", why: "Cooks who share a jar need rules." },
            { href: "/os-networking/virtual-memory", title: "Virtual memory", why: "Pages, page tables and the TLB in full." },
            { href: "/python/concurrency-gil", title: "Python concurrency and the GIL", why: "When to pick threads or processes in Python." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Process", body: "A running program: its own virtual address space, at least one thread, and a PCB (PID, state, open files)." },
            { title: "Memory layout", body: "Top to bottom: kernel, stack ↓, shared libraries and mmap, heap ↑, .bss (zero globals), .data (set globals), code and constants." },
            { title: "Thread", body: "Shares code, globals, heap and files. Owns its stack, registers and thread-local storage." },
            { title: "Context switch", body: "Enter kernel → save registers → pick next → change memory map if needed → load → resume. A process switch also cools the TLB." },
            { title: "fork + exec", body: "fork() returns 0 to the child and the child's PID to the parent. Copy-on-write makes it cheap. exec() loads a new program." },
            { title: "IPC", body: "Pipes, named pipes, message queues, shared memory (fastest, needs locks), sockets, signals." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between a process and a thread?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a process has its own memory, and a thread is one worker inside it.
                </p>
                <p>
                  A process is an isolated environment with its own virtual address space, open files and PCB. A thread is the unit that gets scheduled.
                  Threads of one process share code, globals, heap and file descriptors. Each has its own stack, registers and thread-local storage. So
                  threads are cheaper and talk through memory, but need locks and crash together. Processes are isolated and need IPC.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What does fork() return, and how does it differ from exec()?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> fork() makes a second process; exec() puts a new program into the current one.
                </p>
                <p>
                  fork() returns twice: 0 in the child and the child’s PID in the parent, or -1 on failure. exec() creates no process. It replaces the
                  memory with a new program and keeps the PID. Open files stay open unless marked close-on-exec. A shell calls fork(), then exec() in
                  the child and wait() in the parent.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Walk me through a context switch. Why is switching between threads cheaper than between processes?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the kernel saves one thread’s registers and loads another’s; threads of one process keep the same memory map.
                </p>
                <p>
                  An interrupt or system call (a request to the kernel) enters the kernel. It saves the registers: program counter, stack pointer,
                  general and floating-point registers. It marks the thread ready or blocked (waiting). The scheduler picks the next one. If that is in
                  another process, the kernel changes the page-table base (the register that points to the memory map). Then it loads the registers and
                  returns to user mode, where normal programs run.
                </p>
                <p>
                  Threads of one process skip the map change, so the TLB stays valid and shared data is already cached. For a process switch, warming
                  the caches and TLB again usually costs more than saving registers.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is copy-on-write and where does it matter in practice?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> two processes share memory until one writes, and then only that page is copied.
                </p>
                <p>
                  After fork(), parent and child map the same physical frames, marked read-only. The first write traps into the kernel. It copies that
                  page, makes it writable for the writer and resumes. So fork() costs little more than the page tables.
                </p>
                <p>
                  Redis (an in-memory database) uses this in BGSAVE. A forked child writes a consistent snapshot to disk while the parent keeps serving.
                  Under heavy writes, memory use can approach double. Servers such as Gunicorn can fork workers that share code and read-only data.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What are zombie and orphan processes?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a zombie has ended but was not collected; an orphan is still alive after its parent ended.
                </p>
                <p>
                  A zombie’s parent has not yet called wait() or waitpid(), so the kernel keeps its PID and exit status. Its memory is freed, but many
                  zombies can use up the PIDs. Fix the parent: call wait, or handle SIGCHLD. An orphan is adopted by init (PID 1) or a subreaper, which
                  collects it when it ends. In containers (boxed-off apps), PID 1 must do this, so small init programs such as tini exist.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why would a Python service use multiprocessing instead of threads?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> to use several cores for heavy calculation.
                </p>
                <p>
                  In standard CPython, the GIL lets only one thread run Python bytecode (Python’s internal instructions) at a time. So threads do not
                  speed up CPU-bound work, which is limited by calculation. They do help I/O-bound work, which mostly waits, because waiting releases the
                  GIL. Each process has its own interpreter and GIL. The price is IPC and pickling (turning objects into bytes to send them).
                  Free-threaded builds of CPython remove the GIL but are not yet the default.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A server creates one thread per connection and falls over at 10,000 connections. Why, and what would you do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 10,000 threads cost too much memory and switching, while most of them only wait.
                </p>
                <p>
                  Each thread reserves a stack, by default often 8 MB of virtual addresses on Linux. Real memory is used only for pages it touches. It
                  also needs kernel records. Many runnable threads mean constant switches and cold caches.
                </p>
                <p>
                  Better: an event loop with non-blocking I/O, where a call never waits. The kernel tools epoll or kqueue say which connections are
                  ready. One thread per core can then serve many, as in nginx. Node.js uses the same idea. Other choices: a small thread pool fed by the
                  loop, or light user-space threads such as goroutines or Java virtual threads.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What's the difference between user-level (green) threads and kernel threads?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the operating system manages kernel threads; a library inside your program manages green threads.
                </p>
                <p>
                  Kernel threads can run at once on several cores, and a blocking call stops only that thread. But creating and switching them needs the
                  kernel. A runtime (the program’s own support code) switches user-level threads with something like a function call. The kernel sees only
                  the threads underneath, so one blocking call can stall many of them.
                </p>
                <p>
                  Modern runtimes use <strong>M:N scheduling</strong>: many light threads on a few kernel threads. Go and Java catch most blocking I/O and
                  turn it into non-blocking calls underneath.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
