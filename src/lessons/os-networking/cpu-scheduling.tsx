import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ConvoyEffect, QuantumTradeoff, SchedulerLab, StarvationAging } from "./widgets/cpu-scheduling";

export default function CpuScheduling() {
  return (
    <>
      <Lead>
        <p>
          Scheduling questions test whether you can reason about trade-offs with numbers: given four jobs, draw the Gantt chart, compute waiting times,
          and explain why the answer changes under a different policy. They also lead into real-world topics such as starvation, priority inversion and
          how Linux picks the next task. Here you will build every schedule yourself and see each policy&apos;s weakness happen.
        </p>
      </Lead>

      <Section id="vocabulary" title="The vocabulary and the metrics" eyebrow="Basics">
        <p>
          The <strong>scheduler</strong> decides which ready thread gets the CPU next. A <strong>non-preemptive</strong> scheduler only decides when the
          running job finishes or blocks; a <strong>preemptive</strong> one can take the CPU away (on a timer interrupt or when a more important job
          arrives). Every job has an <strong>arrival time</strong> and a <strong>burst</strong> (how much CPU it needs). From the schedule we measure:
        </p>
        <Formula
          label="Per-job metrics"
          tex={String.raw`\text{turnaround} = C - A,\qquad \text{waiting} = (C - A) - B,\qquad \text{response} = S_{\text{first}} - A`}
          where={[
            [String.raw`A`, "arrival time"],
            [String.raw`B`, "CPU burst"],
            [String.raw`C`, "completion time"],
            [String.raw`S_{\text{first}}`, "first time the job gets the CPU"],
          ]}
        >
          Waiting time is everything a job spends in the ready queue, however many pieces it is split into. Response time matters for interactive jobs:
          how long until the user sees <em>something</em>.
        </Formula>
        <p>
          Systems care about other goals too: <strong>throughput</strong> (jobs finished per unit time), <strong>CPU utilization</strong> and{" "}
          <strong>fairness</strong>. No policy wins on all of them, which is exactly what the lab below lets you see.
        </p>
      </Section>

      <Section id="lab" title="Five classic policies, one Gantt chart" eyebrow="Core">
        <p>
          The default jobs are the textbook example (arrivals 0, 1, 2, 3; bursts 8, 4, 9, 5). Before pressing anything, predict the average waiting time
          under FCFS, then check. Then try SRTF and see the arriving P2 kick P1 off the CPU at t = 1.
        </p>
        <SchedulerLab />
        <CompareTable
          head={["Policy", "Preemptive?", "Strength", "Weakness"]}
          rows={[
            ["FCFS", "No", "Trivial, no starvation", "Convoy effect: short jobs wait behind long ones"],
            ["SJF", "No", "Optimal average waiting time among non-preemptive schedules", "Needs burst lengths; long jobs can starve"],
            ["SRTF", "Yes", "Optimal average waiting time overall", "Needs burst lengths; more preemptions; long jobs starve"],
            ["Round robin", "Yes (quantum)", "Good response time, fair, no starvation", "Higher average turnaround; overhead if quantum too small"],
            ["Priority", "Either", "Expresses importance (interactive > batch)", "Starvation of low priorities; priority inversion"],
          ]}
        />
        <QuickCheck
          question="All jobs arrive at t = 0. Which policy minimizes the average waiting time?"
          options={["FCFS", "Round robin with a small quantum", "Shortest job first", "Priority scheduling"]}
          answer={2}
          explanation={
            <>
              Running a shorter job before a longer one moves the short job&apos;s wait down by the long burst and the long job&apos;s wait up only by
              the short burst. Swapping any out-of-order pair therefore never hurts, so sorting by burst is optimal (an exchange argument). Round robin
              is usually <em>worse</em> on average waiting time: every job is interleaved with every other.
            </>
          }
        />
        <SubHeading>But nobody knows the burst length</SubHeading>
        <p>
          SJF and SRTF are optimal only if you know the future. Real schedulers predict the next CPU burst from past ones with an{" "}
          <strong>exponential moving average</strong>:
        </p>
        <Formula
          label="Predicting the next burst"
          tex={String.raw`\tau_{n+1} = \alpha\, t_n + (1-\alpha)\,\tau_n,\qquad 0 \le \alpha \le 1`}
          where={[
            [String.raw`t_n`, "length of the burst that just ended"],
            [String.raw`\tau_n`, "previous prediction"],
            [String.raw`\alpha`, "how much to trust recent history (often 1/2)"],
          ]}
        >
          Expanding the recursion, older bursts get weights <Tex>{String.raw`\alpha(1-\alpha)^k`}</Tex>: they fade geometrically. I/O-bound jobs have
          short bursts, so a predictor-based scheduler naturally favors them, which is what makes desktops feel responsive.
        </Formula>
      </Section>

      <Section id="convoy" title="The convoy effect" eyebrow="Core">
        <p>
          FCFS looks fair, but one CPU-hungry job at the head of the queue makes every short job behind it wait its whole burst. In a real OS the
          short jobs are usually I/O-bound: they would run for a millisecond and go back to the disk or network, so while they queue, the devices sit
          idle too. Throughput drops for everyone.
        </p>
        <ConvoyEffect />
        <Callout kind="pitfall">
          <p>
            &quot;Use SJF&quot; is not a complete fix. If the long job is already running when the short ones arrive, non-preemptive SJF cannot take
            the CPU back. You need preemption: SRTF, or round robin, which bounds how long any job holds the CPU.
          </p>
        </Callout>
      </Section>

      <Section id="starvation" title="Priorities, starvation and aging" eyebrow="Core">
        <p>
          Priority scheduling runs the most important ready job first (here a lower number means more important, as in Unix nice values). If
          high-priority work keeps arriving, a low-priority job may <strong>never</strong> run: <strong>starvation</strong>. The classic fix is{" "}
          <strong>aging</strong>: the longer a job waits, the higher its effective priority, so eventually it must win.
        </p>
        <StarvationAging />
        <Callout kind="example" title="Priority inversion (Mars Pathfinder, 1997)">
          <p>
            A low-priority task held a mutex that a high-priority task needed. Medium-priority tasks, which needed no lock, kept preempting the low task,
            so it never released the mutex and the high task missed its deadline; a watchdog kept resetting the rover. The fix was{" "}
            <strong>priority inheritance</strong>: while a low task holds a lock a high task wants, it temporarily runs at the high priority.
          </p>
        </Callout>
      </Section>

      <Section id="quantum" title="Round robin and the quantum" eyebrow="Advanced">
        <p>
          Round robin&apos;s single knob is the quantum. As the quantum grows past the longest burst, RR becomes FCFS. As it shrinks, response time
          improves but more of the CPU goes to switching. A common rule of thumb is that about 80% of CPU bursts should finish within one quantum.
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
              Three jobs of 10 units: with a huge quantum they finish at 10, 20, 30 (average 20). With quantum 1 they finish at 28, 29, 30 (average 29),
              even with free switches. Small quanta improve <em>response</em> time, not turnaround. Try it in the lab with three equal bursts.
            </>
          }
        />
        <SubHeading>What real kernels do</SubHeading>
        <p>
          General-purpose OSes combine these ideas. A <strong>multilevel feedback queue</strong> (classic Unix, Windows, macOS) keeps several RR
          queues with different priorities and quanta: new jobs start high, jobs that burn a full quantum sink, jobs that block early stay high, and
          everything is periodically boosted to prevent starvation. Linux&apos;s CFS gave each task a share of CPU time tracked as virtual runtime in a
          red-black tree, always running the task with the least; since Linux 6.6 the EEVDF scheduler refines that with per-task deadlines for better
          latency. Real-time tasks (<code>SCHED_FIFO</code>, <code>SCHED_RR</code>) bypass all of this with strict priorities.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Metrics", body: "Turnaround = C − A; waiting = turnaround − burst; response = first run − A." },
            { title: "FCFS", body: "Non-preemptive, simple, suffers the convoy effect." },
            { title: "SJF / SRTF", body: "Optimal average waiting time (non-preemptive / preemptive) but need burst predictions; can starve long jobs." },
            { title: "Round robin", body: "Quantum q bounds wait to (n − 1)(q + s). Small q: responsive but overhead; huge q: FCFS." },
            { title: "Priority", body: "Starvation is fixed by aging; priority inversion is fixed by priority inheritance." },
            { title: "Real kernels", body: "MLFQ in many OSes; Linux CFS (vruntime, red-black tree), EEVDF since 6.6." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between preemptive and non-preemptive scheduling?",
            a: (
              <p>
                Non-preemptive: once a job has the CPU it keeps it until it finishes or blocks (FCFS, SJF). Preemptive: the OS can take the CPU away on a
                timer interrupt or when a higher-priority job becomes ready (RR, SRTF, preemptive priority). Preemption gives responsiveness and protects
                against runaway jobs, at the cost of context switches and the need to protect shared data from being interrupted mid-update.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Jobs arrive at t = 0 with bursts 6, 2, 8, 3. Compute the average waiting time under FCFS and SJF.",
            a: (
              <p>
                FCFS runs them in order: waits are 0, 6, 8, 16 → average 30 / 4 = 7.5. SJF runs 2, 3, 6, 8: waits are 0, 2, 5, 11 → average 18 / 4 = 4.5.
                The long jobs barely suffer while the short ones gain a lot. You can check both in the lab above.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why is SJF optimal for average waiting time, and why isn't it used directly?",
            a: (
              <p>
                Exchange argument: if a longer job runs immediately before a shorter one, swapping them lowers the shorter job&apos;s wait by the longer
                burst and raises the longer job&apos;s wait by the shorter burst, a net improvement. Repeating swaps sorts by burst. In practice burst
                lengths aren&apos;t known, so schedulers estimate them (exponential averaging of past bursts), and pure SJF can starve long jobs, so it
                needs aging.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you choose the time quantum for round robin?",
            a: (
              <p>
                Big enough that context-switch overhead is negligible (switches take microseconds, quanta are milliseconds) and that most interactive
                bursts finish within one quantum, so they don&apos;t get preempted needlessly; small enough that with n runnable jobs the wait for a
                turn, about (n − 1)·q, stays below what users notice (~100 ms). Too large and RR degenerates to FCFS. Modern kernels make it dynamic
                (Linux targets a scheduling latency and divides it among runnable tasks).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is a multilevel feedback queue?",
            a: (
              <p>
                Several ready queues with decreasing priority and increasing quantum. New jobs enter the top queue. A job that uses its whole quantum is
                demoted (it looks CPU-bound); one that blocks before the quantum ends stays (it looks interactive). The scheduler always serves the
                highest non-empty queue. To prevent starvation and adapt to phase changes, all jobs are periodically boosted to the top. It approximates
                SJF without knowing burst lengths.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Explain priority inversion and how to fix it.",
            a: (
              <p>
                A high-priority task H blocks on a lock held by low-priority L; medium-priority tasks M preempt L, so L can&apos;t finish and release the
                lock, and H effectively waits for M, an unbounded inversion. Fixes: priority inheritance (L temporarily runs at H&apos;s priority while
                holding the lock), the priority ceiling protocol (a lock carries the priority of its highest possible user), or disabling preemption in
                short critical sections. Mars Pathfinder&apos;s resets were fixed by enabling inheritance on a VxWorks mutex.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How does Linux's CFS decide what runs next?",
            a: (
              <p>
                Each task accumulates virtual runtime: real CPU time scaled by its weight (lower nice = higher weight = slower-growing vruntime). Runnable
                tasks sit in a red-black tree keyed by vruntime and the scheduler picks the leftmost, the task that has received the least weighted CPU.
                Timeslices come from a target latency divided among runnable tasks, with a minimum granularity. A task that sleeps comes back with a
                vruntime near the current minimum, so I/O-bound tasks get the CPU quickly without being able to bank unlimited credit. Since Linux 6.6,
                EEVDF replaces CFS&apos;s pick rule with &quot;earliest eligible virtual deadline first&quot; for better latency control.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
