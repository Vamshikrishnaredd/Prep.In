import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ConvoyEffect, QuantumTradeoff, SchedulerLab, StarvationAging } from "./widgets/cpu-scheduling";

/** The copy shop: the same 15 minutes of work in three orders. 1 minute = 14 px. */
function CopyShopPicture() {
  const rows = [
    { title: "In the order they came", order: "AAAAAAAAAABBBBC", wait: "wait 8" },
    { title: "Shortest first", order: "CBBBBAAAAAAAAAA", wait: "wait 2" },
    { title: "One minute each, in turn", order: "ABCABABABAAAAAA", wait: "wait 4" },
  ];
  const color: Record<string, string> = { A: "#4f46e5", B: "#b45309", C: "#047857" };
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three job orders, with average waits of 8, 2 and 4 minutes"
    >
      {rows.map((row, r) => (
        <g key={row.title}>
          <text x={6} y={12 + r * 42} fontSize={11} fill="#3f3f46">
            {row.title}
          </text>
          {row.order.split("").map((job, m) => (
            <g key={m}>
              <rect x={6 + m * 14} y={17 + r * 42} width={13} height={18} fill={color[job]} />
              <text x={12 + m * 14} y={30 + r * 42} fontSize={10} textAnchor="middle" fill="#ffffff">
                {job}
              </text>
            </g>
          ))}
          <text x={256} y={30 + r * 42} fontSize={11} textAnchor="end" fill="#18181b">
            {row.wait}
          </text>
        </g>
      ))}
      <text x={6} y={144} fontSize={10} fill="#52525b">
        A needs 10 min, B 4, C 1.
      </text>
    </svg>
  );
}

export default function CpuScheduling() {
  return (
    <>
      <Lead>
        <p>
          A copy shop has one machine. Three people arrive at the same moment with their papers. One job needs 10 minutes, one needs 4, and one needs
          only 1. Who should go first?
        </p>
        <p>A computer has this problem many times every second. This lesson shows the usual ways to choose, and what each costs.</p>
      </Lead>

      <BigIdea
        hook="The work stays the same, but the order decides who waits."
        because="While one job runs, every other job that is ready waits. A long job at the front makes many minutes of waiting. A short job at the front makes few."
      >
        <CopyShopPicture />
      </BigIdea>

      <Section id="by-hand" title="The copy shop, three ways" eyebrow="Start here">
        <p>
          Job A needs 10 minutes, job B needs 4 and job C needs 1. They came in the order A, B, C. A job&apos;s <strong>wait</strong> is the time until
          it is finished, minus its own copying time.
        </p>
        <QuickCheck
          kind="predict"
          question="Every order has the same 15 minutes of work. How much can the order change the average wait?"
          options={["Not at all: the work is the same", "Only by a minute or so", "A lot: one order can give 4 times the wait of another"]}
          answer={2}
          explanation="A lot. In the order they came, the average wait is 8 minutes. With the shortest job first it is 2."
        />
        <p>Try three orders:</p>
        <ul>
          <li>
            <strong>As they came</strong>: all of A, then all of B, then C.
          </li>
          <li>
            <strong>Shortest first</strong>: C, then B, then A.
          </li>
          <li>
            <strong>In turn</strong>: one minute each. A B C A B A B A B, and then A alone. C is done at minute 3, B at 9 and A at 15.
          </li>
        </ul>
        <CompareTable
          head={["Wait of", "A", "B", "C", "Average"]}
          rows={[
            ["As they came", "0", "10", "14", "8"],
            ["Shortest", "5", "1", "0", "2"],
            ["In turn", "5", "5", "2", "4"],
          ]}
          caption="Minutes. Changing from one job to another is free in this sum. In a real computer it is not."
        />
        <p>
          Now ask how long it takes until each person <em>first</em> gets the machine. For A, B and C that is 0, 10 and 14 minutes as they came. It
          is 5, 1 and 0 with shortest first. In turn it is 0, 1 and 2: everybody starts within 2 minutes.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The copy machine", "CPU core: the part that does the work"],
            ["One person's papers", "process: a program that is running"],
            ["Minutes of copying needed", "burst"],
            ["Time done minus time arrived", "turnaround time"],
            ["Turnaround minus burst", "waiting time"],
            ["Minutes until the first turn", "response time"],
            ["As they came", "FCFS: first come, first served"],
            ["Shortest first", "SJF: shortest job first"],
            ["In turn", "round robin"],
            ["The longest turn (1 minute)", "quantum"],
            ["Stopping a job in the middle", "preemption"],
          ]}
        />
      </Section>

      <Section id="vocabulary" title="The scheduler and its scores" eyebrow="Basics">
        <p>
          The shop needs someone who says who is next. In a computer this is the <strong>scheduler</strong>. It is a part of the operating system. It
          picks a ready <strong>thread</strong>, which is one worker inside a process. In this lesson each job is one thread.
        </p>
        <p>
          A <strong>non-preemptive</strong> scheduler chooses again only when the running job finishes or blocks. To <strong>block</strong> means to stop
          and wait for something, such as the disk. A <strong>preemptive</strong> scheduler can also take the core away. It does this when a timer
          fires, or when a more important job arrives.
        </p>
        <p>
          Every job has an <strong>arrival time</strong> and a burst. From the finished plan you can work out three scores.
        </p>
        <Formula
          label="Scores for one job"
          tex={String.raw`\text{turnaround} = C - A,\qquad \text{waiting} = (C - A) - B,\qquad \text{response} = S_{\text{first}} - A`}
          where={[
            [String.raw`A`, "arrival time"],
            [String.raw`B`, "burst: the time on the core that the job needs"],
            [String.raw`C`, "completion time: when the job is done"],
            [String.raw`S_{\text{first}}`, "the first time the job gets the core"],
          ]}
        >
          <strong>In words:</strong> job B in the “in turn” order arrived at 0, needed 4, started at 1 and was done at 9. Turnaround is 9 − 0 = 9.
          Waiting is 9 − 4 = 5. Response is 1 − 0 = 1.
        </Formula>
        <p>
          Waiting counts all the time the job was ready but not running, even in small pieces (it never blocks here). Response matters when a person
          is watching.
        </p>
        <p>
          Other goals: <strong>throughput</strong> (jobs finished per unit of time), <strong>CPU utilization</strong> (how busy the core is) and{" "}
          <strong>fairness</strong>. No rule wins on all of them.
        </p>
      </Section>

      <Section id="lab" title="Five common rules, one time chart" eyebrow="Core">
        <p>
          A rule for choosing the next job is called a <strong>policy</strong>. A <strong>Gantt chart</strong> is a bar that shows which job had the
          core at each moment. The lab has two policies you have not met:
        </p>
        <ul>
          <li>
            <strong>SRTF</strong> (shortest remaining time first): shortest first, with preemption. A new job takes the core if it needs less than what
            is left of the running one.
          </li>
          <li>
            <strong>Priority</strong>: each job has an importance number. The most important ready job runs.
          </li>
        </ul>
        <p>
          The lab has its own jobs, not the copy shop ones. P1 to P4 arrive at times 0, 1, 2, 3 and need 8, 4, 9, 5 units. First guess the average
          waiting time under FCFS, then check. Next choose SRTF and watch P2 push P1 off the core at t = 1.
        </p>
        <SchedulerLab />
        <CompareTable
          head={["Policy", "Can it interrupt?", "Good at", "Weak at"]}
          rows={[
            ["FCFS", "No", "Very simple. No job is passed over", "Short jobs wait behind long ones"],
            ["SJF", "No", "Lowest average wait if all jobs arrive together", "Must know the bursts. Long jobs can wait for ever"],
            ["SRTF", "Yes", "Lowest average wait, if switching is free", "Must know the bursts. More interruptions. Long jobs can wait for ever"],
            ["Round robin", "Yes, after each quantum", "Quick first turn. Fair. Every job gets a turn", "Often a later finish. Wasted time if the quantum is tiny"],
            ["Priority", "Either way", "Important work first", "Others can wait for ever"],
          ]}
        />
        <QuickCheck
          question="All jobs arrive at t = 0. Which policy minimizes the average waiting time?"
          options={["FCFS", "Round robin with a small quantum", "Shortest job first", "Priority scheduling"]}
          answer={2}
          explanation={
            <>
              Take a long job that runs right before a shorter one, and swap them. The short job now waits less, by the long burst. The long job waits
              more, by the short burst. You gain more than you lose. Keep swapping until the jobs are sorted, shortest first. This is called an{" "}
              <strong>exchange argument</strong>. Round robin is usually <em>worse</em> on average waiting time, because the jobs keep interrupting each
              other.
            </>
          }
        />
        <SubHeading>But nobody knows the burst in advance</SubHeading>
        <p>
          A computer cannot see how long a job will run. So it guesses from earlier bursts. The usual guess mixes the last real burst with the last guess. It is called an <strong>exponential moving average</strong>.
        </p>
        <Formula
          label="Guessing the next burst"
          tex={String.raw`\tau_{n+1} = \alpha\, t_n + (1-\alpha)\,\tau_n,\qquad 0 \le \alpha \le 1`}
          where={[
            [String.raw`t_n`, "length of the burst that just ended"],
            [String.raw`\tau_n`, "the guess made before it (τ is the Greek letter tau)"],
            [String.raw`\tau_{n+1}`, "the new guess"],
            [String.raw`\alpha`, "how much to trust the latest burst, often 1/2 (alpha)"],
          ]}
        >
          <strong>In words:</strong> with α = 1/2, take the middle of the last burst and the last guess. Old guess 10, real burst 6: new guess 8. Next
          real burst 4: new guess 6.
        </Formula>
        <p>
          Old bursts count less and less. Many jobs spend most of their time waiting for the disk, the network or you. They are called{" "}
          <strong>I/O-bound</strong> (I/O means input and output). Their bursts are short, so this guess moves them forward. That helps a desktop feel
          quick.
        </p>
        <Callout kind="note" title="Going deeper: how fast old bursts fade">
          <p>
            If you unfold the formula, the burst from k steps back has weight <Tex>{String.raw`\alpha(1-\alpha)^k`}</Tex>. With α = 1/2 the weights
            are 1/2, 1/4, 1/8 and so on. They shrink by the same factor each step, which is called fading geometrically.
          </p>
        </Callout>
      </Section>

      <Section id="convoy" title="The convoy effect" eyebrow="Core">
        <p>
          Think of a slow truck with fast cars stuck behind it. Under FCFS, every short job behind a long one waits for its whole burst. This is the <strong>convoy effect</strong>.
        </p>
        <p>
          In a real system the short jobs are often I/O-bound. Each would run for about a millisecond and then go back to the disk or network. While
          they stand in line, those devices have nothing to do. So fewer jobs get finished.
        </p>
        <p>Make the long job longer and watch the average wait. Then switch on the late arrival and try SJF and SRTF.</p>
        <ConvoyEffect />
        <Trap
          title="“Shortest job first cures the convoy”"
          wrong="A job of 24 starts at t = 0. Three jobs of 3 arrive at t = 1. Plain SJF cannot stop the long one: average wait 19.5."
          right="SRTF stops the long job at t = 1: average wait 4.5. Round robin also limits how long one job holds the core."
          why="Non-preemptive SJF chooses only when the core is free."
        />
      </Section>

      <Section id="starvation" title="Priorities, starvation and aging" eyebrow="Core">
        <p>
          A hospital sees the most urgent patient first. <strong>Priority scheduling</strong> does the same with jobs. Here a <em>lower</em> number
          means more important. (Unix “nice” numbers point the same way.)
        </p>
        <p>
          Now suppose urgent jobs never stop coming. An unimportant job may <strong>never</strong> run. This is <strong>starvation</strong>. The usual
          cure is <strong>aging</strong>: the longer a job waits, the more important it becomes. In the end it must win.
        </p>
        <p>
          In the figure, one job of priority 5 competes with a steady stream of priority 1 jobs. Watch how long it waits. Then switch aging on.
        </p>
        <StarvationAging />
        <Callout kind="example" title="Priority inversion (Mars Pathfinder, 1997)">
          <p>
            A <strong>lock</strong> (also called a mutex) is one key: only its holder may use the shared thing. On the Mars Pathfinder lander, a
            low-priority task held a lock. A high-priority task needed it, so it waited. Medium-priority tasks needed no lock. They kept interrupting
            the low task, so it could not finish and give the key back.
          </p>
          <p>
            The high task missed its deadline, and a safety timer kept restarting the computer. The fix was <strong>priority inheritance</strong>:
            while a low task holds a lock that a high task wants, it runs at the high priority.
          </p>
        </Callout>
      </Section>

      <Section id="quantum" title="Round robin and the quantum" eyebrow="Advanced">
        <p>
          Round robin has one setting: the quantum, the longest turn a job may take. A <strong>context switch</strong> means putting one job away and
          taking out the next. It takes a little time and does no useful work.
        </p>
        <p>
          If the quantum is at least as long as every burst, round robin becomes FCFS. A short quantum gives each job a turn sooner, but more time
          goes into switching.
        </p>
        <p>A common rule of thumb: about 80% of bursts should finish within one quantum.</p>
        <p>
          In the figure, move the quantum from 1 to 50 ms (thousandths of a second). Watch two things: the share of useful work, and the wait for the
          next turn.
        </p>
        <QuantumTradeoff />
        <QuickCheck
          question="Does shrinking the round-robin quantum always reduce the average turnaround time?"
          options={[
            "Yes: jobs get the CPU sooner",
            "No: with jobs of similar length, a small quantum interleaves them so they all finish near the end",
            "Yes, as long as context switches are free",
            "It has no effect on turnaround, only on response",
          ]}
          answer={1}
          explanation={
            <>
              Take three jobs of 10 units. With a huge quantum they finish at 10, 20 and 30 (average 20). With quantum 1 they take turns and finish at
              28, 29 and 30 (average 29), even with free switches. A small quantum improves <em>response</em> time, not turnaround. Try three equal
              bursts in the lab.
            </>
          }
        />
        <SubHeading>What real systems do</SubHeading>
        <p>
          Real operating systems mix these ideas. A <strong>multilevel feedback queue</strong> keeps several round robin lines, from high to low
          priority. In the textbook version:
        </p>
        <ul>
          <li>A new job starts in the top line.</li>
          <li>A job that uses its whole quantum moves down.</li>
          <li>A job that blocks early stays up.</li>
          <li>From time to time, everybody moves back to the top, so nobody starves.</li>
        </ul>
        <p>Classic Unix, Windows and macOS use forms of this idea.</p>
        <Callout kind="note" title="Going deeper: what Linux does">
          <p>
            Linux used <strong>CFS</strong> (Completely Fair Scheduler). It tracks how much core time each task has had, adjusted by its importance.
            This number is the <strong>virtual runtime</strong>. The task with the smallest number runs next. The tasks are kept sorted in a
            red-black tree, a tree that keeps itself balanced.
          </p>
          <p>
            Since Linux 6.6 the <strong>EEVDF</strong> scheduler refines this. It gives each task a deadline, for shorter delays. Real-time tasks (
            <code>SCHED_FIFO</code>, <code>SCHED_RR</code>) come before all normal tasks and follow strict priorities.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How do you compute turnaround, waiting and response?", back: "Turnaround = done − arrival.\nWaiting = turnaround − burst.\nResponse = first run − arrival." },
            { front: "How is the next burst guessed?", back: "α × last burst + (1 − α) × old guess. α = 1/2, old 10, burst 6: new guess 8." },
            { front: "Round robin: how long until my next turn?", back: "At most (n − 1) × q + n × s: n jobs, quantum q, switch cost s, no newcomers." },
            { front: "Why does shortest first lower the average wait?", back: "With all jobs present, putting the short one first gains more minutes than the long one loses." },
            { front: "Why can round robin give a later average finish?", back: "Similar jobs cut into turns all finish near the end." },
            { front: "Does non-preemptive SJF cure the convoy effect?", back: "Not if the long job is already running. You need preemption: SRTF or round robin." },
            { front: "Is a tiny quantum always good?", back: "No. More time goes into context switches." },
            { front: "Jobs of 10, 4, 1 minutes. Average wait in order, and shortest first?", back: "(0 + 10 + 14) ÷ 3 = 8.\n(0 + 1 + 5) ÷ 3 = 2." },
          ]}
        />
        <Connections
          items={[
            { href: "/os-networking/processes-threads", title: "Processes and threads", why: "What the scheduler picks, and what a context switch has to save." },
            { href: "/os-networking/concurrency-deadlocks", title: "Concurrency and deadlocks", why: "Locks again: the thing behind priority inversion." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Scores", body: "Turnaround = C − A. Waiting = turnaround − burst. Response = first run − A." },
            { title: "FCFS", body: "Arrival order. Convoy effect." },
            { title: "SJF / SRTF", body: "Low average wait. Bursts must be guessed. Long jobs can starve." },
            { title: "Round robin", body: "Small q: quick but wasteful. Huge q: FCFS." },
            { title: "Priority", body: "Aging cures starvation. Priority inheritance cures inversion." },
            { title: "Real systems", body: "Multilevel feedback queues. Linux: CFS, then EEVDF since 6.6." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between preemptive and non-preemptive scheduling?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a preemptive scheduler can stop a running job, and a non-preemptive one waits for it.
                </p>
                <p>
                  Non-preemptive (FCFS, SJF): a job keeps the core until it finishes or blocks. Preemptive (round robin, SRTF): a timer or a better job
                  can take it away. That gives quick response, but costs context switches. Shared data needs protection from half-done changes.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Jobs arrive at t = 0 with bursts 6, 2, 8, 3. Compute the average waiting time under FCFS and SJF.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> FCFS gives 7.5 and SJF gives 4.5.
                </p>
                <p>
                  FCFS runs them as listed. The waits are 0, 6, 8 and 16, so the average is 30 / 4 = 7.5. SJF runs 2, 3, 6, 8. The waits are 0, 2, 5
                  and 11, so the average is 18 / 4 = 4.5. The long jobs wait somewhat longer, and the short ones gain a lot.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why is SJF optimal for average waiting time, and why isn't it used directly?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> short jobs first means less total waiting, but the lengths are not known.
                </p>
                <p>
                  Exchange argument, all jobs present: swap a longer job with the shorter one right behind it. The gain (the longer burst) beats the
                  loss (the shorter one). So sorting by burst is best. Real bursts are estimated by exponential averaging. Pure SJF can starve long
                  jobs, so it needs aging.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How would you choose the time quantum for round robin?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> much longer than a switch, but short enough that nobody notices the wait.
                </p>
                <p>
                  Switches take microseconds (millionths of a second) and quanta are milliseconds, so the waste stays small. Most interactive bursts
                  should finish within one quantum. With n ready jobs, the wait for a turn is about (n − 1)·q. Keep it below what people notice, about
                  100 ms. A very large quantum turns round robin into FCFS. Real systems may adjust it. Linux CFS shared a target delay among the ready
                  tasks. Since 6.6, EEVDF uses a basic slice length instead.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is a multilevel feedback queue?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> several lines of different priority, and a job&apos;s past behaviour decides its line.
                </p>
                <p>
                  Lower lines have lower priority and longer quanta. New jobs enter the top. A job that uses its whole quantum moves down (it looks
                  CPU-bound: it mostly calculates). One that blocks early stays. The highest non-empty line runs. Periodic boosts to the top prevent
                  starvation. It acts much like SJF, without knowing bursts.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Explain priority inversion and how to fix it.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> an important task ends up waiting for less important ones.
                </p>
                <p>
                  High-priority H waits for a lock held by low-priority L. Medium tasks preempt L, so H waits for them too, with no time limit. Fixes:
                  priority inheritance (L runs at H&apos;s priority while holding the lock), priority ceiling (a lock carries its most important
                  user&apos;s priority), or no preemption in short critical sections (lines only one may run at a time). Mars Pathfinder was fixed by
                  turning inheritance on in its operating system, VxWorks.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How does Linux's CFS decide what runs next?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it runs the task that has had the smallest fair share of the core so far.
                </p>
                <p>
                  Each task collects virtual runtime: real core time, scaled by its weight. A lower nice number means a higher weight, so the number
                  grows more slowly. Ready tasks sit in a red-black tree ordered by this number. The scheduler picks the leftmost, which is the
                  smallest. Turn lengths came from a target delay divided among the ready tasks, with a minimum. A task that wakes from sleep restarts
                  near the current minimum. So I/O-bound tasks run soon, but cannot save up unlimited credit. Since Linux 6.6, EEVDF replaces the pick
                  rule with “earliest eligible virtual deadline first”. A task is eligible if it has not had more than its share.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
