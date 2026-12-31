import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { KitchenOrStalls, SagaStepper, ServiceChain, ShouldYouSplit } from "./widgets/microservices";

function StallPicture() {
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="On the left one kitchen holds soup, bread and dessert. On the right three small stalls hold one dish each and are linked by lines."
    >
      <g fill="#eef2ff" stroke="#4f46e5">
        <rect x={10} y={30} width={96} height={110} rx={8} />
      </g>
      <g fill="#ecfdf5" stroke="#059669">
        <rect x={160} y={30} width={90} height={28} rx={6} />
        <rect x={160} y={71} width={90} height={28} rx={6} />
        <rect x={160} y={112} width={90} height={28} rx={6} />
      </g>
      <path d="M205 58V71M205 99V112" stroke="#71717a" strokeWidth={2} fill="none" />
      <g fontSize={12} fill="#18181b" textAnchor="middle">
        <text x={58} y={18} fontWeight="bold">one app</text>
        <text x={205} y={18} fontWeight="bold">services</text>
        <text x={58} y={58}>soup</text>
        <text x={58} y={89}>bread</text>
        <text x={58} y={120}>dessert</text>
        <text x={205} y={49}>soup</text>
        <text x={205} y={90}>bread</text>
        <text x={205} y={131}>dessert</text>
      </g>
    </svg>
  );
}

const SAGA = `wallet, cakes, log = [500], [5], []

def pay():      wallet[0] -= 200; log.append("paid 200")
def refund():   wallet[0] += 200; log.append("refunded 200")
def reserve():  cakes[0] -= 1;    log.append("reserved 1 cake")
def release():  cakes[0] += 1;    log.append("freed 1 cake")
def deliver():  raise RuntimeError("no rider free")

def run_saga(steps):
    done = []                       # undo steps we may need
    for do, undo in steps:
        try:
            do()
        except RuntimeError as error:
            log.append(f"failed: {error}")
            for old_undo in reversed(done):
                old_undo()          # newest first
            return "cancelled"
        done.append(undo)
    return "confirmed"

print(run_saga([(pay, refund), (reserve, release), (deliver, None)]))
for line in log:
    print(line)
print("wallet", wallet[0], "cakes", cakes[0])`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A food shop can cook everything in one kitchen, or in three small stalls. Which is better? A software team faces the same choice.
        </p>
        <p>
          Here you learn what each choice gives you, what it costs, and when to pick it.
        </p>
      </Lead>

      <BigIdea
        hook="Splitting one app into services buys freedom to change and grow parts alone, and you pay for it with network calls."
        because="Separate programs can be released and copied alone, but they can only talk over a network, which can be slow or fail."
      >
        <StallPicture />
      </BigIdea>

      <Section id="by-hand" title="One kitchen or three stalls" eyebrow="Start here">
        <p>
          A restaurant makes soup, bread and dessert. <strong>Plan A:</strong> one kitchen makes all three. <strong>Plan B:</strong> three stalls, one dish each.
        </p>
        <p>
          A new dessert oven takes 10 minutes to fit. Plan A closes the whole kitchen, so 3 dishes stop. Plan B closes one stall, so 1 dish stops.
        </p>
        <p>
          Soup becomes popular. Plan A opens a whole second kitchen. Plan B opens one more soup stall.
        </p>
        <p>
          One order needs 4 questions between cooks, such as “is the bread ready?”. In one kitchen a question takes 1 second. That is 4 seconds in all. Between stalls somebody walks for 30 seconds each time. That is 120 seconds.
        </p>
        <QuickCheck
          kind="predict"
          question="Each stall is open 99 of 100 days, on its own luck. A menu needs all three dishes. On about how many days of 100 can you serve the menu?"
          options={["99", "100", "97", "33"]}
          answer={2}
          explanation="All three must be open on the same day. Multiply: 0.99 × 0.99 × 0.99 = 0.970299, so about 97 days. More needed stalls means fewer good days."
        />
        <CompareTable
          head={["What happens", "Plan A", "Plan B"]}
          rows={[
            ["New dessert oven", "3 stop", "1 stops"],
            ["Soup is popular", "2nd kitchen", "1 more stall"],
            ["4 questions", "4 s", "120 s"],
            ["Full menu days", "99 of 100", "about 97"],
          ]}
          caption="For Plan A we assume the one kitchen is also open 99 of 100 days."
        />
        <p>
          Plan B wins on the first two rows and loses on the last two. Also, when the dessert stall is closed, soup still sells. In Plan A, a closed kitchen sells nothing.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["One kitchen for all dishes", "monolith (one program)"],
            ["A stall with one job", "service"],
            ["A question between stalls", "network call"],
            ["Opening again after a change", "deploy (release new code)"],
            ["A second soup stall", "scaling one service alone"],
            ["All three must be open", "a chain of dependencies"],
          ]}
        />
      </Section>

      <Section id="service" title="What makes something a service" eyebrow="Basics">
        <p>
          A <strong>monolith</strong> is one program that holds all the features. It is built and released as one unit. You can still run several copies of it.
        </p>
        <p>
          A <strong>service</strong> is a smaller program that does one business job, such as payments. <strong>Microservices</strong> means an app made of many such services. Three rules make a service real:
        </p>
        <StepsList
          items={[
            { title: "Its own code", body: "One team owns it and can change it without editing the others." },
            { title: "Its own data", body: "Only this service reads and writes its database. Others must ask it." },
            { title: "Its own deploy", body: "You can release it alone, without releasing the rest." },
          ]}
        />
        <p>Services talk in two main ways.</p>
        <CompareTable
          head={["Way", "Meaning"]}
          rows={[
            ["API call", "Ask and wait. An API is the list of requests a program accepts."],
            ["Event", "Announce “order created” and move on. Others react when they can."],
          ]}
        />
        <p>
          An event usually travels through a <Link href="/system-design/message-queues" className="text-indigo-700 underline">message queue</Link>, a waiting line for messages.
        </p>
        <p>
          Why own data? Suppose two services share a table. One renames a column, and the other breaks. Then neither can change alone. So the payments service keeps the money tables. The orders service asks it “was order 7 paid?”.
        </p>
        <p>
          That has a price. You cannot join tables across services (a <strong>join</strong> combines rows of two tables, see <Link href="/sql/joins" className="text-indigo-700 underline">joins</Link>). Instead you call the other service. Or you keep your own copy of what you need, updated by events. That copy can be a little behind.
        </p>
      </Section>

      <Section id="trade" title="What you win and what you pay" eyebrow="The trade">
        <CompareTable
          head={["You win", "You pay"]}
          rows={[
            ["Release one part without the others", "Calls go over a network: slower, and they can fail"],
            ["Each team works at its own pace", "Teams must agree on how services talk"],
            ["Copy only the busy part", "More machines and tools to run"],
            ["One crash can stay small", "Half-done jobs when one call fails in the middle"],
            ["Each part can use the tool that fits it", "Harder to test and to find bugs"],
          ]}
        />
        <p>
          The words “can stay small” matter. A crash stays small only if the callers cope with it. If orders cannot work without search, orders fail too.
        </p>
        <p>
          Now try it. The figure has three parts: search, orders and payments. It assumes each copy of a part uses 1 unit of memory. It also keeps one copy of each, to stay small. Real systems run several, so one restart often goes unnoticed.
        </p>
        <KitchenOrStalls />
        <p>
          Press “Search gets 10× load” in both designs. The monolith needs 30 units, the services need 12. But a small app may not care, since machines are cheaper than extra engineers.
        </p>
        <Trap
          title="“Microservices make a system faster”"
          wrong="Split the app, and every request gets quicker."
          right="A request that crosses services adds network trips. In the kitchen case, 4 s of questions became 120 s."
          why="Splitting helps when one part needs more copies. It does not make a single call shorter."
        />
      </Section>

      <Section id="chains" title="Chains: uptime multiplies, times add" eyebrow="The big cost">
        <p>
          <strong>Uptime</strong> is the share of time something works. If a request needs several services, all of them must work at once. Then the chances multiply, as with the stalls.
        </p>
        <Formula
          tex={String.raw`A = a^{n}`}
          label="Uptime of a chain"
          where={[
            ["A", "uptime of the whole request"],
            ["a", "uptime of each service"],
            ["n", "number of services the request needs"],
          ]}
        >
          <strong>In words:</strong> with a = 0.99 and n = 3, you get 0.99 × 0.99 × 0.99 = 0.970. With n = 10 it is 0.904, so 90.4%. With n = 30 it is 0.740, so 74.0%.
        </Formula>
        <p>
          This rule holds when failures are independent (one does not cause another) and every service is needed. Real failures often come together, so treat it as a rough guide.
        </p>
        <p>
          Time behaves differently. Calls that wait for each other <strong>add</strong>: five calls of 20 ms take 100 ms. Calls that run at the same time (<strong>in parallel</strong>) finish when the <strong>slowest</strong> one does. Parallel calls save time but do not save uptime.
        </p>
        <p>
          The figure starts with 10 services, not the 3 stalls. Set it to 3 services at 99% to get the kitchen answer. Then push the count to 30.
        </p>
        <ServiceChain />
        <p>
          How do you fight this? Ask for fewer services per request. Set a <strong>timeout</strong> (a limit on waiting) on every call. Give a simple fallback, such as a page without suggestions. Move slow extras, such as sending an email, to a queue. More in <Link href="/system-design/reliability-monitoring" className="text-indigo-700 underline">reliability and monitoring</Link>.
        </p>
        <Trap
          title="“Three stalls are safer than one kitchen, so services are more reliable”"
          wrong="Three services at 99% each give a 99% system."
          right="If all three are needed, you get about 97%. It is down about 43 minutes a day, against about 14 for one kitchen."
          why="Separate parts help when some can fail while others keep being useful, or when a part has spare copies."
        />
        <Callout kind="note" title="Going deeper: spare copies and slow tails">
          Two copies of a service, failing independently, are both down with chance 0.01 × 0.01 = 0.0001. So the pair is up 99.99% of the time. Slowness also spreads. Say each call is slow 1 time in 100, independently. A request with 10 parallel calls then meets a slow one about 9.6 times in 100.
        </Callout>
      </Section>

      <Section id="saga" title="One job over several services" eyebrow="Hard part">
        <p>
          Placing an order needs four steps: create the order, take money, reserve stock and book delivery. In a monolith with one database, one <strong>transaction</strong> can cover the saved changes. A transaction means all changes happen, or none do.
        </p>
        <p>
          With four services, each has its own database. Usually one transaction cannot span them. So teams often use a <strong>saga</strong>: a list of small transactions, each with an undo step.
        </p>
        <CompareTable
          head={["Step", "Undo step"]}
          rows={[
            ["Create order (pending)", "Cancel order"],
            ["Take ₹200", "Refund ₹200"],
            ["Reserve 1 cake", "Free the cake"],
            ["Book delivery", "Cancel delivery"],
          ]}
          caption="The proper name of an undo step is a compensating action."
        />
        <p>
          If delivery fails, run the undos backwards: free the cake, refund the money, cancel the order. An undo is a <strong>new action</strong>, not a rewind. Your bank statement shows the payment and the refund.
        </p>
        <QuickCheck
          question="Money was taken and a cake reserved. Then delivery booking fails. What should the saga do next?"
          options={[
            "Delete the payment record, as if it never happened",
            "Free the cake, then refund the money, then cancel the order",
            "Refund the money and leave the cake reserved",
            "Wait for the database to roll everything back by itself",
          ]}
          answer={1}
          explanation="The saga runs a new undo action for each finished step, newest first. No single database can roll back four services. The history stays."
        />
        <p>Choose a failing step in the figure and follow the undos.</p>
        <SagaStepper />
        <p>
          This code runs three steps of the same saga, where delivery fails.
        </p>
        <CodeBlock lang="python" title="saga.py" code={SAGA} output={`cancelled
paid 200
reserved 1 cake
failed: no rider free
freed 1 cake
refunded 200
wallet 500 cakes 5`} />
        <p>
          <strong>In words:</strong> <code>pay</code> moves the wallet from 500 to 300. <code>reserve</code> moves cakes from 5 to 4. <code>deliver</code> fails, so the list runs backwards: <code>release</code> gives 5 cakes, <code>refund</code> gives ₹500.
        </p>
        <p>
          Calls can time out, so you may not know if a step worked. You then ask again. So every step and undo must be <strong>idempotent</strong>: doing it twice gives the same result as once. Give each order an id, and let the payments service refuse a second charge for that id.
        </p>
        <p>
          A real saga also writes down its progress in a database. After a crash, it reads that note and carries on. If an undo fails, it is retried, and then a person is alerted.
        </p>
        <Callout kind="note" title="Going deeper: who runs the saga, and what others can see">
          In <strong>orchestration</strong>, one coordinator tells each service what to do. In <strong>choreography</strong>, each service reacts to the previous one’s event. A saga does not hide half-done work. Another request can see money taken while the order is still “pending”. Saving a change and sending its event can also split apart. The usual fix is an <strong>outbox</strong>: save both in one local transaction, then send the event later.
        </Callout>
      </Section>

      <Section id="start" title="How to start and when to split" eyebrow="Decide">
        <p>
          For a new or small product, a single app is usually the right start. You do not yet know where the borders are. Moving a border inside one program is cheap. Moving it between services is costly.
        </p>
        <p>
          A <strong>modular monolith</strong> is one app with clear parts. Each part has its own folder and its own tables. Other parts use it only through a few public functions. This keeps a later split easy.
        </p>
        <p>Split a part out when it has one of these:</p>
        <ul className="my-3 list-disc space-y-1 pl-5 text-[15px] text-zinc-700">
          <li><b>Its own team</b> that is blocked by sharing releases.</li>
          <li><b>Its own load</b>, such as search needing many more machines.</li>
          <li><b>Its own pace</b>, such as a part that ships daily.</li>
        </ul>
        <p>Answer the questions for your own app in the figure.</p>
        <ShouldYouSplit />
        <p>
          To split an old app, do not rewrite it all at once. Put a <strong>gateway</strong> (a front door that forwards each request) in front. Move one part into a new service. Send only that traffic to it. Check, then move the next. This is the <strong>strangler fig</strong> pattern, named after a plant that slowly grows around a tree.
        </p>
        <p>
          The worst mix is a <strong>distributed monolith</strong>: many services that must be changed or released together, often because they share one database. You pay all the network costs and get little freedom back.
        </p>
      </Section>

      <Section id="around" title="What you need around services" eyebrow="Running them">
        <p>Many small programs need some helpers. You do not need all of them on day one.</p>
        <CompareTable
          head={["Helper", "What it does"]}
          rows={[
            ["API gateway", "One front door: checks who you are, limits traffic, and sends each request to the right service."],
            ["Service discovery", "A live address book: which copies of a service are running, and where."],
            ["Tracing", "Each request gets one id, passed to every call. You can see the path and the time of each step."],
            ["Timeouts and retries", "Stop waiting, and try again only when repeating is safe."],
            ["Message queue", "Holds work so a busy or stopped service can catch up later."],
            ["Logs and alerts", "Tell you which service is failing, before users do."],
          ]}
        />
        <p>
          A <Link href="/system-design/load-balancing" className="text-indigo-700 underline">load balancer</Link> then shares calls among the copies of one service.
        </p>
        <p>
          Retries need care. If a service is already overloaded, many retries make it worse. Wait longer between tries, and stop after a few.
        </p>
        <p>
          In an interview, give the choice and the price together. For example: “I would start with a modular monolith. I would split search first, if its load grows far beyond the rest.”
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Three stalls, each open 99 of 100 days. Full menu days?", back: "0.99 × 0.99 × 0.99 = 0.97, so about 97 of 100." },
            { front: "Uptime of 10 needed services at 99% each?", back: "0.99¹⁰ = 90.4%. At 30 services it is 74.0%." },
            { front: "Calls in a row versus calls at the same time: the total time?", back: "In a row the times add. At the same time, the slowest one decides." },
            { front: "Why does each service own its data?", back: "So it can change its tables without breaking others, and release alone." },
            { front: "Can a saga rewind a payment?", back: "No. It makes a new action, a refund. The statement shows both." },
            { front: "Does splitting make each request faster?", back: "No. It adds network calls. It helps copy only the busy part." },
            { front: "Why must saga steps be safe to repeat?", back: "A timeout hides whether a step worked, so you try again." },
            { front: "What is a distributed monolith?", back: "Many services that must change or release together, often with one shared database." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/message-queues", title: "Message queues", why: "How events travel between services." },
            { href: "/system-design/reliability-monitoring", title: "Reliability and monitoring", why: "Timeouts, retries and finding failures." },
            { href: "/system-design/load-balancing", title: "Load balancing", why: "Sharing calls among copies of a service." },
            { href: "/system-design/design-payments", title: "Design payments", why: "Safe repeats and refunds matter most there." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "A service", body: "Own code, own data, own deploy. Talks by API or events." },
            { title: "The trade", body: "Free releases and scaling, paid with network calls, partial failures and more running work." },
            { title: "Chains", body: "Needed services multiply uptime: A = aⁿ (if independent). Sequential times add." },
            { title: "Saga", body: "Local transactions with undo steps, run backwards on failure. Make each safe to repeat." },
            { title: "Start", body: "Modular monolith first. Split for a team, a load or a pace. Move one part at a time." },
            { title: "Around them", body: "Gateway, discovery, tracing, timeouts, queues, alerts." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "When would you not use microservices?",
            a: (
              <p>
                <strong>In short:</strong> when the team and the product are small, or the borders are unclear. You would pay for network calls, releases and monitoring with no problem solved. Start with a modular monolith, and split a part when it has its own team, load or pace.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do services share data?",
            a: (
              <p>
                <strong>In short:</strong> they ask each other, they do not open each other’s database. Use an API call when you need the latest answer. Publish events when others can keep their own copy, and accept that the copy can be a little behind.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why should each service own its data?",
            a: (
              <p>
                <strong>In short:</strong> so it can change and release alone. With a shared table, a column change can break other services, and nobody knows who depends on it. The price is no joins across services and no easy single transaction.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A request is slow. How do you find the slow service in a chain?",
            a: (
              <p>
                <strong>In short:</strong> follow one request by its id. Pass a <strong>trace id</strong> with every call and record start and end times. The trace shows which step took longest, and whether calls ran in a row that could run together. Then look at that service’s logs, database queries and load.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is a distributed monolith, and how do you spot it?",
            a: (
              <p>
                <strong>In short:</strong> services that are separate programs but cannot change separately. Signs: they must be released together, they share a database, or one small feature edits many of them. Fix the borders: merge services that always change together, and give each its own data.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Compare a saga with two-phase commit.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> two-phase commit makes all services save together or not at all; a saga lets each save on its own and undoes later.
                </p>
                <p>
                  In two-phase commit, a coordinator asks all to prepare, then tells them to commit. They usually hold locks while waiting, and if the coordinator fails they can stay stuck. All must support it. A saga holds no locks across steps, but others can see half-done work, and you must write the undo actions.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How would you split an old monolith?",
            a: (
              <p>
                <strong>In short:</strong> move one part at a time, keeping the app working. First tidy the code into modules. Put a gateway in front. Choose a part with clear borders and a real reason, move its code and data, and shift its traffic bit by bit. Keep a way back. Watch errors and latency before the next part. This is the strangler fig pattern.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
