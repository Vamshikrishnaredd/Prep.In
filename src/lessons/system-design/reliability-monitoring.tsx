import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CircuitFuse, ErrorBudget, OneMoreOven, RetryStorm } from "./widgets/reliability-monitoring";

function OvenPicture() {
  return (
    <svg
      viewBox="0 0 260 184"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Two ovens side by side. The second is crossed out, bread still comes from the first. Both use one plug."
    >
      <g fontSize={10} fill="#18181b">
        <text x={72} y={13} textAnchor="middle" fill="#047857">bread still comes out</text>
        <text x={130} y={178} textAnchor="middle" fill="#b91c1c">if the plug fails, both stop</text>
      </g>
      <ellipse cx={65} cy={29} rx={22} ry={9} fill="#fcd34d" stroke="#b45309" />
      <rect x={20} y={44} width={90} height={60} rx={6} fill="#ffedd5" stroke="#ea580c" />
      <rect x={150} y={44} width={90} height={60} rx={6} fill="#f4f4f5" stroke="#71717a" />
      <rect x={36} y={70} width={58} height={26} rx={3} fill="#fff" stroke="#ea580c" />
      <rect x={166} y={70} width={58} height={26} rx={3} fill="#fff" stroke="#71717a" />
      <path d="M166 70L224 96M224 70L166 96" fill="none" stroke="#dc2626" strokeWidth={3} />
      <path d="M65 104V122L125 138M195 104V122L135 138" fill="none" stroke="#52525b" />
      <rect x={100} y={138} width={60} height={22} rx={4} fill="#fee2e2" stroke="#dc2626" />
      <g fontSize={10} fill="#18181b">
        <text x={65} y={60} textAnchor="middle">oven 1: works</text>
        <text x={195} y={60} textAnchor="middle">oven 2: broken</text>
        <text x={130} y={153} textAnchor="middle">one plug</text>
      </g>
    </svg>
  );
}

const RETRY = `import random

random.seed(4)                      # same "random" numbers every run
answers = iter(["timeout", "timeout", "ok"])
waits = []                          # we note the waits, we do not sleep

def call_shop():
    if next(answers) == "timeout":
        raise TimeoutError
    return "ok"

def with_retry(call, tries=4, first=1.0, longest=8.0):
    for attempt in range(tries):
        try:
            return call()
        except TimeoutError:
            if attempt == tries - 1:
                raise               # out of tries: give up
            base = min(longest, first * 2 ** attempt)
            waits.append(base + random.uniform(0, base))

print("answer:", with_retry(call_shop))
print("waits:", [round(w, 2) for w in waits])`;

const PERCENTILES = `import numpy as np

def report(slow):
    times = np.array([100] * (100 - slow) + [5000] * slow)   # milliseconds
    line = f"{slow:2} slow | mean {times.mean():.0f}"
    for p in [50, 95, 99]:
        value = np.percentile(times, p, method="nearest")
        line += f" | p{p} {value}"
    print(line)

for slow in [1, 6]:
    report(slow)

one = np.array([100] * 99 + [5000])
print("p99.9:", np.percentile(one, 99.9, method="nearest"))
print("p99, default method:", round(float(np.percentile(one, 99))))`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A bakery has one oven. One day it breaks, and there is no bread. Machines, networks and programs break too.
        </p>
        <p>
          Here you learn to keep a service working when parts fail, and to notice quickly when it does not.
        </p>
      </Lead>

      <BigIdea
        hook="Expect every part to fail: keep a spare, stop waiting in time, and watch what your users feel."
        because="With many parts, something is often broken. A spare covers it, a time limit stops it spreading, and measuring tells you."
      >
        <OvenPicture />
      </BigIdea>

      <Section id="by-hand" title="The bakery with one oven" eyebrow="Start here">
        <p>
          The oven works 99 of 100 days. On the other day there is no bread. In a year that is 365 × 1/100 = 3.65, so 3 to 4 days.
        </p>
        <p>
          You buy a second oven of the same kind. Now there is no bread only when both are broken on the same day.
        </p>
        <QuickCheck
          kind="predict"
          question="Each oven is broken 1 day in 100, and they break independently. How often are both broken?"
          options={["1 day in 50", "1 day in 200", "1 day in 10,000", "Never"]}
          answer={2}
          explanation="1/100 × 1/100 = 1/10,000. Of 10,000 days, oven 1 is broken on about 100. Oven 2 is also broken on about 1 of those 100."
        />
        <CompareTable
          head={["Ovens", "No bread", "About"]}
          rows={[
            ["1", "1 in 100", "3.65 a year"],
            ["2", "1 in 10,000", "1 in 27 years"],
          ]}
          caption="The last column counts days without bread. 10,000 days ÷ 365 is about 27 years."
        />
        <p>
          That sum is right only if the ovens break <strong>independently</strong>: one breaking says nothing about the other. One power cut stops both.
        </p>
        <p>
          The bakery also makes a promise: “open 999 of every 1,000 minutes”. A month of 30 days has 30 × 24 × 60 = 43,200 minutes. So it may be closed for 43.2 of them.
        </p>
        <p>
          On the 5th, the shop closes for 30 minutes. You have 43.2 − 30 = 13.2 minutes left this month.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A second oven", "redundancy"],
            ["One thing that stops it all, like the plug", "single point of failure"],
            ["Share of time you are open", "availability"],
            ["The promise: 999 of 1,000", "SLO (service level objective)"],
            ["The closed minutes you may spend", "error budget"],
          ]}
        />
        <p>
          Three letters are easy to mix up. An <strong>SLI</strong> (indicator) is what you measure, such as the share of minutes open. An <strong>SLO</strong> is the target for it. An <strong>SLA</strong> (agreement) is a contract: miss it, and you usually pay money back.
        </p>
      </Section>

      <Section id="nines" title="Counting the nines" eyebrow="Basics">
        <p>
          Availability is often said in “nines”. Each extra nine leaves one tenth as much closed time.
        </p>
        <CompareTable
          head={["Promise", "Name", "Down in 30 days"]}
          rows={[
            ["99%", "two nines", "7.2 hours"],
            ["99.9%", "three nines", "43.2 minutes"],
            ["99.99%", "four nines", "4.3 minutes"],
          ]}
        />
        <p>
          A real service has many parts. Often a request needs all of them, one after another: parts <strong>in series</strong>. Then you multiply the shares of time they work.
        </p>
        <p>
          Spare copies are parts <strong>in parallel</strong>: any one is enough. Then you multiply the shares of time they are broken.
        </p>
        <Formula
          tex={String.raw`A_{\text{series}} = a_1 \times a_2 \times a_3, \qquad A_{\text{copies}} = 1 - (1 - a)^n`}
          label="Chains multiply up-time, copies multiply down-time"
          where={[
            [String.raw`A`, "availability of the whole"],
            [String.raw`a`, "availability of one part, from 0 to 1"],
            [String.raw`n`, "number of copies"],
          ]}
        >
          <strong>In words:</strong> an app, a database and a payment service, each at 0.999, give 0.999 × 0.999 × 0.999 ≈ 0.997. That is 99.7%, about 129 minutes down in 30 days. Two ovens at 0.99 give 1 − 0.01 × 0.01 = 0.9999.
        </Formula>
        <p>
          So more parts in a row make you weaker, and copies make you stronger. Add copies of the oven below. Then give all of them one plug.
        </p>
        <OneMoreOven />
        <p>
          A spare helps only if work moves to it. A <Link href="/system-design/load-balancing" className="text-indigo-700 underline">load balancer</Link> (the part that shares out requests) asks each server “are you still there?”. This is a <strong>health check</strong>. A server that stops answering gets no more requests. Switching to a spare is called <strong>failover</strong>.
        </p>
        <Trap
          title="“Two copies, so it cannot go down”"
          wrong="Two servers at 99% each, so 99.99%. Both sit in one rack on one power line."
          right="The shared power line is in series with the pair. At 99.9% for the line: 0.999 × 0.9999 ≈ 99.89%."
          why="Copies that share a cause of failure break together. A bad update sent to both does the same."
        />
        <Callout kind="note" title="Going deeper: where to put the copies">
          Clouds offer <strong>availability zones</strong>: separate buildings or groups of buildings with their own power and network. Copies in two zones share fewer causes of failure. A far second <strong>region</strong> (another part of the world) protects more, but data takes longer to reach it.
        </Callout>
      </Section>

      <Section id="waiting" title="Waiting well: timeouts and retries" eyebrow="When a call fails">
        <p>
          Your shop app calls a payment service, and no answer comes. Without a limit, it waits and waits. Each waiting request holds memory and a worker. Soon no worker is free, and your shop is down too.
        </p>
        <p>
          A <strong>timeout</strong> is the longest you will wait. Set it a little above how long nearly all good answers take.
        </p>
        <p>
          Then you may <strong>retry</strong>: try again. But a timeout does not say whether the work was done. The money may already be taken. Retry only what is safe to repeat. An <strong>idempotent</strong> action gives the same result done once or twice. A payment can be made safe with an idempotency key, explained in <Link href="/system-design/api-design" className="text-indigo-700 underline">API design</Link>.
        </p>
        <p>
          Retries need manners. Wait longer each time: 1, 2, 4, 8 seconds. This is <strong>exponential backoff</strong>. Add a random extra, so callers do not all return together. This is <strong>jitter</strong>. And set a limit on the number of tries.
        </p>
        <p>
          This code calls a shop that fails twice, and notes each wait instead of sleeping.
        </p>
        <CodeBlock
          lang="python"
          title="retry.py"
          code={RETRY}
          output={`answer: ok
waits: [1.24, 2.21]`}
        />
        <p>
          <strong>In words:</strong> try 1 fails, so the base wait is 1 second, plus a random 0.24. Try 2 fails, so the base doubles to 2, plus 0.21. Try 3 answers “ok”. A fourth try was allowed but not needed.
        </p>
        <p>
          What happens when all callers retry? The figure leaves the shop for a bigger example. A server has room for 100 calls a second, gets 80 new ones a second, and goes down for 5 seconds. Try each retry style.
        </p>
        <RetryStorm />
        <p>
          A crowd of retries that keeps a server down is called a <strong>retry storm</strong>. In this model, fast and fixed retries keep it down for all 90 seconds shown. With longer waits it recovers, and the random extra gets it there sooner.
        </p>
        <QuickCheck
          question="A calls B, B calls C, C calls the database. A, B and C each make up to 3 tries. The database is down. How many calls can reach it for one user click?"
          options={["3", "9", "27", "81"]}
          answer={2}
          explanation="Tries multiply: A makes 3, each of those makes 3 at B, and each of those makes 3 at C. 3 × 3 × 3 = 27. So retry at one layer, not at all of them."
        />
      </Section>

      <Section id="protect" title="Stop asking a broken service" eyebrow="Protect yourself">
        <p>
          A fuse cuts the power before the wires burn. A <strong>circuit breaker</strong> does that for calls. It counts failures and then stops calling for a while. It has three states.
        </p>
        <CompareTable
          head={["State", "What happens to a call", "What changes the state"]}
          rows={[
            ["Closed (normal)", "It goes through", "Too many failures open it"],
            ["Open", "It is not sent. You answer at once some other way", "After a set time it becomes half-open"],
            ["Half-open", "A test call goes through", "Success closes it, failure opens it again"],
          ]}
        />
        <p>
          The figure opens after 3 failures in a row and stays open for 30 seconds. Real breakers often count the share of failures instead. Break the payment service and send calls.
        </p>
        <CircuitFuse />
        <p>
          The “pay later” answer is a <strong>fallback</strong>: something useful to say when the real thing is missing. Doing less instead of nothing is <strong>graceful degradation</strong>. A video app whose suggestions fail can still play videos. A shop can show a fixed list of popular items.
        </p>
        <p>Two more habits keep one problem from taking everything:</p>
        <ul className="my-3 list-disc space-y-1 pl-5 text-[15px] text-zinc-700">
          <li>
            <b>Load shedding:</b> when you are full, turn some requests away early. A quick “try later” is better than everyone waiting. Drop the least important first. <Link href="/system-design/rate-limiting" className="text-indigo-700 underline">Rate limiting</Link> caps each caller.
          </li>
          <li>
            <b>Bulkhead:</b> give each job its own pool of workers or connections. A ship has walls, so one leak floods one room. Then a slow payment service cannot use up the search workers.
          </li>
        </ul>
        <p>
          Work that can wait can also go into a <Link href="/system-design/message-queues" className="text-indigo-700 underline">message queue</Link> (a line of jobs). It is done when the broken part is back.
        </p>
      </Section>

      <Section id="seeing" title="Seeing what happens" eyebrow="Monitoring">
        <p>
          You cannot fix what you do not see. <strong>Monitoring</strong> means collecting signs of health all the time. Three kinds are common.
        </p>
        <CompareTable
          head={["Kind", "What it is", "Answers"]}
          rows={[
            ["Metrics", "Numbers over time, such as requests per second", "Is something wrong, and since when?"],
            ["Logs", "Lines that record single events", "What happened in this case?"],
            ["Traces", "The path of one request through the services, with the time in each", "Where did the time go?"],
          ]}
        />
        <p>
          Which metrics? A well-known short list is the <strong>four golden signals</strong>:
        </p>
        <CompareTable
          head={["Signal", "In the bakery"]}
          rows={[
            ["Latency: how long one answer takes", "Minutes you wait for bread"],
            ["Traffic: how much is asked", "Customers per hour"],
            ["Errors: the share that fails", "Orders you could not fill"],
            ["Saturation: how full you are", "How much of the oven is in use"],
          ]}
        />
        <p>
          Now latency. Of 100 requests, 99 take 100 ms (milliseconds, thousandths of a second) and 1 takes 5 seconds. The average is (99 × 100 + 5,000) ÷ 100 = 149 ms. No request took 149 ms. It looks fine, and one user waited 5 seconds.
        </p>
        <p>
          So use <strong>percentiles</strong>. Sort the times. <strong>p99</strong> is a time that 99 of 100 requests do not go over. <strong>p50</strong> is the middle one, also called the median. This code shows p50, p95 and p99 with 1 slow request, then with 6.
        </p>
        <CodeBlock
          lang="python"
          title="percentiles.py"
          code={PERCENTILES}
          output={` 1 slow | mean 149 | p50 100 | p95 100 | p99 100
 6 slow | mean 394 | p50 100 | p95 5000 | p99 5000
p99.9: 5000
p99, default method: 149`}
        />
        <p>
          <strong>In words:</strong> with 1 slow request in 100, even p99 is 100, because 99 of 100 are that fast. p99.9 finds the slow one. With 6 slow, p95 jumps to 5,000. <code>method=&quot;nearest&quot;</code> picks a real measured value. NumPy’s default draws a line between the two values around the spot, giving 149 here.
        </p>
        <p>
          So watch several: p50 for the usual user, p95 and p99 for the unlucky ones. One percentile alone can hide pain too.
        </p>
        <QuickCheck
          question="The average response time is steady at 149 ms. What can you say about the slowest users?"
          options={["They wait about 150 ms", "They wait at most 300 ms", "Nothing: the average can hide very long waits", "They all get errors"]}
          answer={2}
          explanation="One 5-second wait among 99 quick ones still averages 149 ms. Look at high percentiles, and at how many requests are slow."
        />
        <Callout kind="note" title="Going deeper: do not average percentiles">
          Ten servers each report their own p99. The average of those ten numbers is not the p99 of all requests. Keep counts of requests in time ranges (a <strong>histogram</strong>), add the counts, then read the percentile. It is then a close estimate.
        </Callout>
      </Section>

      <Section id="alerts" title="When to wake someone up" eyebrow="Alerts">
        <p>
          An <strong>alert</strong> is a message saying “look now”. To <strong>page</strong> someone is to call them at once, even at night.
        </p>
        <p>
          Alert on what users feel: failing requests and slow answers. One busy machine out of 20 may hurt nobody. Show it on a chart instead. Too many alarms teach people to ignore them.
        </p>
        <p>
          The error budget says how urgent it is. Your promise is 99.9%, so 0.1% of requests may fail. Right now 1% fail. You spend the budget 10 times too fast. This speed is the <strong>burn rate</strong>.
        </p>
        <Formula
          tex={String.raw`\text{burn} = \frac{\text{share failing}}{\text{share allowed}}, \qquad \text{days left} = \frac{30}{\text{burn}}`}
          label="For a full budget and a 30-day month"
          where={[
            [String.raw`\text{share failing}`, "requests failing right now"],
            [String.raw`\text{share allowed}`, "100% minus the promise"],
          ]}
        >
          <strong>In words:</strong> 1% ÷ 0.1% = 10, and 30 ÷ 10 = 3. A full month’s budget is gone in 3 days. That is worth a page.
        </Formula>
        <p>Choose a promise and a share of failing requests. See when this figure would page.</p>
        <ErrorBudget />
        <p>
          The budget also guides work. Plenty left means you can ship new features. Nearly gone means slow down and fix reliability first. A stricter promise gives a smaller budget, and costs more to keep.
        </p>
        <Callout kind="note" title="Going deeper: two time windows">
          Teams often check the burn over a long window and a short one together. The long window shows it matters. The short one shows it is still happening.
        </Callout>
      </Section>

      <Section id="after" title="After something broke" eyebrow="Recovery">
        <p>
          The shop’s site is failing, and you released new code 10 minutes ago. <strong>Roll back</strong> first: put the old version back. Find the cause later, when users are safe.
        </p>
        <p>
          Afterwards, write a <strong>blameless review</strong>: what happened, why it was possible, and what will change. It asks how the system let a mistake through, not who to punish. Then people tell the truth.
        </p>
        <p>
          Data needs its own plan. A <strong>backup</strong> is a saved copy from an earlier moment. Restore one now and then. A backup you never restored is only a hope.
        </p>
        <CompareTable
          head={["Name", "Question it answers", "Example"]}
          rows={[
            ["RPO (recovery point objective)", "How much recent data may you lose?", "1 hour: save at least every hour"],
            ["RTO (recovery time objective)", "How long until you are back?", "30 minutes: restoring must fit in that"],
          ]}
        />
        <p>
          With one backup each night, you can lose nearly 24 hours of data. That cannot meet an RPO of 1 hour.
        </p>
        <Trap
          title="“We have replicas, so we do not need backups”"
          wrong="Someone deletes a table by mistake. Every replica (live copy) repeats the delete."
          right="Restore from a backup taken before the delete."
          why="Replicas protect you from a dead machine. Backups protect you from a wrong change."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Two ovens, each broken 1 day in 100. Both broken?", back: "1 day in 10,000, about once in 27 years. Only if they break independently." },
            { front: "99.9% of 30 days: how much may be down?", back: "43,200 minutes × 0.001 = 43.2 minutes. After a 30-minute stop, 13.2 are left." },
            { front: "Parts in a row, and copies side by side: how to combine?", back: "In a row: multiply up-times. Copies: multiply down-times, then take 1 minus that." },
            { front: "Why add randomness to retry waits?", back: "So that callers who failed together do not all come back together." },
            { front: "Why can the average latency mislead?", back: "99 answers in 100 ms and 1 in 5 s average 149 ms. The slow one disappears." },
            { front: "Is it safe to retry any call that timed out?", back: "No. It may have worked already. Retry only idempotent actions, or use an idempotency key." },
            { front: "Do replicas replace backups?", back: "No. A wrong delete is copied to every replica. Restore from a backup." },
            { front: "1% errors, promise 99.9%: how long does a full 30-day budget last?", back: "Burn = 1 ÷ 0.1 = 10. 30 ÷ 10 = 3 days." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/api-design", title: "API design", why: "Idempotency keys make a retry safe." },
            { href: "/system-design/load-balancing", title: "Load balancing", why: "Health checks send work to the copies that live." },
            { href: "/system-design/rate-limiting", title: "Rate limiting", why: "Turning extra calls away before they hurt." },
            { href: "/system-design/replication-sharding", title: "Replication and sharding", why: "How spare copies of data are kept." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "No single point of failure", body: "Keep a spare for each needed part, and check that the spares do not share a cause of failure." },
            { title: "Count the nines", body: "99% = 7.2 h, 99.9% = 43.2 min, 99.99% = 4.3 min of downtime in 30 days." },
            { title: "Wait with limits", body: "Timeout on every call. Retry only safe actions, a few times, with growing random waits, at one layer." },
            { title: "Fail small", body: "Circuit breaker, fallback, load shedding, bulkheads." },
            { title: "See it", body: "Metrics, logs, traces. Latency, traffic, errors, saturation. Percentiles, not only averages." },
            { title: "Act and recover", body: "Page on user pain and burn rate. Roll back first. Test your backups. Set RPO and RTO." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does 99.9% availability allow in a month, and how do SLI, SLO and SLA differ?",
            a: (
              <p>
                <strong>In short:</strong> about 43 minutes of downtime in 30 days. The SLI is what you measure, such as the share of good requests. The SLO is your target for it. The SLA is a promise to customers, usually with money back if you miss it. Teams often set the SLO stricter than the SLA.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is the difference between metrics, logs and traces?",
            a: (
              <p>
                <strong>In short:</strong> metrics tell you something is wrong, traces show where, and logs show what happened. Metrics are numbers over time and cheap to keep. A trace follows one request across services with timings. A log is a record of one event. A shared request ID links them.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why watch p99 latency and not the average?",
            a: (
              <p>
                <strong>In short:</strong> the average hides the slow requests. With 99 at 100 ms and 1 at 5 s, the mean is 149 ms. Percentiles show what share of users wait how long. One page load may need many calls, so many users can meet a slow one. Watch p50, p95 and p99 together.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How can retries hurt, and how do you retry safely?",
            a: (
              <p>
                <strong>In short:</strong> retries add load just when a server is struggling. Layers multiply: three layers of 3 tries make 27 calls. Use a timeout, a small limit, exponential backoff with jitter, and retry at one layer. Repeat only idempotent actions, or send an idempotency key.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Explain the circuit breaker pattern.",
            a: (
              <p>
                <strong>In short:</strong> stop calling a service that keeps failing, and answer at once some other way. Closed lets calls through and counts failures. Past a limit it opens and rejects calls. After a wait it becomes half-open and tries a few. Success closes it, failure opens it again. It saves your workers and gives the other service room.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "The site is slow. What do you do first?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> find how bad it is, then undo any recent change before hunting for the cause.
                </p>
                <p>
                  Check the user-facing numbers: which pages, since when, p99 and error rate. Tell the team. If a release or setting changed just before, roll it back. Otherwise check the golden signals, and follow a slow trace to the service or query that takes the time. Relieve it: add capacity, shed load, or switch off a heavy feature. Write the review later.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How would you design a checkout service to survive a payment provider outage?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> do not let the broken provider take your shop down, and never charge twice.
                </p>
                <p>
                  Use a timeout and a circuit breaker on the provider, with its own worker pool. Send each payment with an idempotency key. If the breaker is open, offer another provider, or save the order as “payment pending”, if the business accepts that. After a timeout, ask the provider what happened before charging again. Alert on the checkout success rate.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
