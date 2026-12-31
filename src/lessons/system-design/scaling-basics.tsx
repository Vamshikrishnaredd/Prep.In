import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BottleneckGame, HockeyStick, ScaleOutSimulator, StatelessDemo } from "./widgets/scaling-basics";

/** Five customers at a tea stall: waiting (hatched) and making (solid). 1 minute = 11 px. */
function TeaStallPicture() {
  // [arrives, tea starts]
  const one = [
    [0, 0],
    [1, 4],
    [2, 8],
    [12, 12],
    [13, 16],
  ];
  const two = [
    [0, 0],
    [1, 1],
    [2, 4],
    [12, 12],
    [13, 13],
  ];
  const rows = (data: number[][], top: number) =>
    data.map(([came, start], i) => (
      <g key={i}>
        {start > came && (
          <rect x={30 + came * 11} y={top + i * 9} width={(start - came) * 11} height={7} fill="url(#tea-wait)" stroke="#ea580c" strokeWidth={1} />
        )}
        <rect x={30 + start * 11} y={top + i * 9} width={43} height={7} fill="#4f46e5" />
      </g>
    ));
  return (
    <svg
      viewBox="0 0 260 184"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five tea customers on a time line. With one person there is a lot of waiting. With two people there is very little."
    >
      <defs>
        <pattern id="tea-wait" width={4} height={4} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={4} stroke="#ea580c" strokeWidth={2} />
        </pattern>
      </defs>
      <text x={30} y={14} fontSize={11} fontWeight={600} fill="#18181b">
        1 person: average wait 2.4 min
      </text>
      {rows(one, 20)}
      <text x={30} y={82} fontSize={11} fontWeight={600} fill="#18181b">
        2 people: average wait 0.4 min
      </text>
      {rows(two, 88)}
      <line x1={30} y1={138} x2={250} y2={138} stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={30} y={151} fontSize={10} fill="#52525b">
        0
      </text>
      <text x={140} y={151} fontSize={10} textAnchor="middle" fill="#52525b">
        10
      </text>
      <text x={250} y={151} fontSize={10} textAnchor="end" fill="#52525b">
        20 min
      </text>
      <rect x={30} y={166} width={22} height={9} fill="url(#tea-wait)" stroke="#ea580c" strokeWidth={1} />
      <text x={57} y={175} fontSize={10} fill="#52525b">
        waiting
      </text>
      <rect x={130} y={166} width={22} height={9} fill="#4f46e5" />
      <text x={157} y={175} fontSize={10} fill="#52525b">
        making the tea
      </text>
    </svg>
  );
}

export default function ScalingBasics() {
  return (
    <>
      <Lead>
        <p>
          A tea stall has one person making tea. Customers start to line up. Should the owner find a faster person, or hire a second one? A website has
          the same problem when ten times more people arrive.
        </p>
        <p>
          We will work out the tea stall by hand. Then you will see why lines grow fast on a nearly full computer. You will also learn to add power and
          find the slowest part.
        </p>
      </Lead>

      <BigIdea
        hook="A line grows very fast when the helper has almost no free time. You add power with a faster helper or with more helpers."
        because="Customers come in bunches. A helper with free time can catch up after a bunch. A helper with none cannot."
      >
        <TeaStallPicture />
      </BigIdea>

      <Section id="by-hand" title="One tea stall, three ways" eyebrow="Start here">
        <p>
          One cup takes 4 minutes. Five customers arrive at minute 0, 1, 2, 12 and 13. Each waits until the person is free, then waits while the tea
          is made.
        </p>
        <CompareTable
          head={["Customer", "1", "2", "3", "4", "5"]}
          rows={[
            ["Arrives", "0", "1", "2", "12", "13"],
            ["Tea starts", "0", "4", "8", "12", "16"],
            ["Waits", "0", "3", "6", "0", "3"],
          ]}
          caption="One person, 4 minutes a cup. The average wait is (0 + 3 + 6 + 0 + 3) ÷ 5 = 2.4 minutes."
        />
        <p>
          Nobody comes between minute 2 and minute 12. People still waited, because they came in bunches. Now the owner can add a second person (4
          minutes a cup). Or they can swap in one quicker person (2 minutes a cup).
        </p>
        <QuickCheck
          kind="predict"
          question="Same five customers. With which choice do they get their tea sooner on average, counting from the moment they arrive?"
          options={["Two people, 4 minutes a cup each", "One quicker person, 2 minutes a cup", "Both give the same average"]}
          answer={1}
          explanation="The quicker person, for these arrival times. Two people make customers wait less before their tea starts. But each cup still takes 4 minutes. The table below adds it up."
        />
        <CompareTable
          head={["Average, min", "1 person", "Quicker", "2 people"]}
          rows={[
            ["Waiting", "2.4", "0.8", "0.4"],
            ["Making", "4", "2", "4"],
            ["Total", "6.4", "2.8", "4.4"],
          ]}
          caption="Waits of the five customers. Quicker: 0, 1, 2, 0, 1. Two people: 0, 0, 2, 0, 0."
        />
        <p>
          Two people win on waiting. The quicker person wins on the total. Which one wins depends on the arrivals and the orders. If one order is very
          big, two people can win, because the second one keeps serving.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A customer asking for a cup", "a request"],
            ["The person making tea", "a server (a computer that answers)"],
            ["4 minutes of making", "service time"],
            ["Waiting plus making, such as 6.4 minutes", "latency"],
            ["The share of time the person is making", "utilization (busy share)"],
            ["Most cups possible: 15 an hour for one person", "capacity"],
            ["Using a quicker person", "scale up (vertical scaling)"],
            ["Adding a second person", "scale out (horizontal scaling)"],
            ["Someone at the door who sends customers", "load balancer"],
          ]}
        />
        <p>
          The quicker person and the two people can both make 30 cups an hour: same capacity, different latency. And the quicker person was busy for
          only 10 of the first 16 minutes, yet some customers waited.
        </p>
      </Section>

      <Section id="one-server" title="One server, one line" eyebrow="Basics">
        <p>Three words carry most of the talk:</p>
        <ul>
          <li>
            <strong>Latency</strong>: how long one request takes, from start to end. An average hides the slow ones, so people also report{" "}
            <strong>percentiles</strong>. <strong>p50</strong> means half are faster than this. <strong>p99</strong> means 99 of 100 are faster.
          </li>
          <li>
            <strong>Throughput</strong>: how many requests per second get finished. The most it can reach is the <strong>capacity</strong>.
          </li>
          <li>
            <strong>Utilization</strong> ρ (say “rho”): the share of time a part is busy. A part may be the <strong>CPU</strong> (the chip that does
            the work), the disk or a database link. It is the work arriving ÷ capacity.
          </li>
        </ul>
        <p>
          In the figure each <strong>vCPU</strong> (one processor slot you rent in the cloud) is one tea maker. Raise the traffic slider and watch what
          breaks first.
        </p>
        <ScaleOutSimulator />
        <p>
          Two ways out. <strong>Scaling up</strong> means a bigger machine. Your code stays the same. But it usually needs a restart, bigger
          machines cost more, and there is a largest size. It is also a <strong>single point of failure</strong>: if it dies, everything stops.
        </p>
        <p>
          <strong>Scaling out</strong> means more machines behind a load balancer. You can keep adding, and losing one machine is not the end. But any
          server must be able to handle any request.
        </p>
        <QuickCheck
          question="A single server runs at 95% CPU and its latency is terrible. You move to a machine with twice the vCPUs, same traffic. What happens?"
          options={[
            "Utilization halves and latency roughly halves",
            "Utilization halves and latency drops by far more than 2×",
            "Latency is unchanged: the bottleneck is the network",
            "Utilization stays at 95% because traffic expands to fill capacity",
          ]}
          answer={1}
          explanation={
            <>
              The busy share drops to about 48%. Most of the latency was time in line, which grows like 1 ÷ (1 − ρ). That number is 20 at 95% and about
              2 at 48%, so latency falls about tenfold. This uses the one-worker formula below. With a few vCPUs the gain is still well over 2×. With
              dozens of vCPUs it is much smaller.
            </>
          }
        />
      </Section>

      <Section id="hockey-stick" title="Why the line explodes near 100%" eyebrow="The math">
        <p>
          Count the people at the stall, in line or being served. Over the 20 minutes above, 5 customers came and each stayed 6.4 minutes on average.
          So on average 1.6 people were there. This rule is <strong>Little&apos;s Law</strong>.
        </p>
        <Formula
          label="Little's Law"
          tex={String.raw`L = \lambda\, W`}
          where={[
            [String.raw`L`, "average number of requests inside the system (in flight)"],
            [String.raw`\lambda`, "say “lambda”: how many requests arrive per unit of time"],
            [String.raw`W`, "average time one request spends inside"],
          ]}
        >
          <strong>In words:</strong> people inside = arrivals per minute × minutes each stays = (5 ÷ 20) × 6.4 = 1.6. It holds whatever the
          pattern of arrivals, if the line does not keep growing. A service with 2,000 requests a second, each taking 0.15 s, has 300 in flight.
        </Formula>
        <p>
          Those 300 need somewhere to live: 300 threads, connections or coroutines across all your servers (each is a slot that holds one request),
          before any spare.
        </p>
        <p>
          The next rule is for one server where both the arrival times and the work times are random. It is called the <strong>M/M/1 queue</strong> (a
          queue is a line). <Tex>S</Tex> is the average service time, and <Tex>{String.raw`\rho = \lambda S`}</Tex> is the busy share.
        </p>
        <Formula
          label="M/M/1 response time"
          tex={String.raw`W = \frac{S}{1-\rho}, \qquad L = \frac{\rho}{1-\rho}, \qquad P(T > t) = e^{-(1-\rho)\,t/S}`}
          phoneTex={String.raw`\begin{gathered} W = \frac{S}{1-\rho} \\ L = \frac{\rho}{1-\rho} \\ P(T > t) = e^{-(1-\rho)\,t/S} \end{gathered}`}
          where={[
            [String.raw`W`, "average time inside (waiting plus work)"],
            [String.raw`L`, "average number inside"],
            [String.raw`P(T > t)`, "the chance one request takes longer than t"],
            [String.raw`e`, "a fixed number, about 2.72"],
          ]}
        >
          <strong>In words:</strong> divide the work time by the free share. Say a cup takes 4 minutes on average, all at random. At 50% busy a
          customer spends 8 minutes. At 90% it is 40. At 99% it is 400. The p99 is ln(100), about 4.6, times the average.
        </Formula>
        <p>
          Drag the orange dot right: the curve shoots up like a hockey stick. Press Simulate to check it.
        </p>
        <HockeyStick />
        <Callout kind="intuition">
          <p>
            Lines form because of <em>uneven</em> arrivals and work, even below 100%. Three requests can land in the same millisecond, so two must
            wait. The closer you are to full, the less free time there is to clear them. As ρ gets close to 100%, the line grows without limit.
          </p>
        </Callout>
        <Callout kind="tip">
          <p>
            So teams plan for about 60 to 70% busy at the busiest time, not 100%. You can say: “I&apos;d size for peak traffic at about 70%, so latency
            stays flat and we survive losing a server.”
          </p>
        </Callout>
        <p>
          In the figure, turn on “4 servers, one shared queue”. One line feeding four workers waits far less than four separate lines. So a good load
          balancer sends work to a free server.
        </p>
        <QuickCheck
          question="A service runs at 50% utilization with 20 ms mean latency. Traffic grows 80%, so utilization reaches 90%. Using M/M/1, what is the new mean latency?"
          options={["36 ms (80% more traffic, 80% more latency)", "40 ms", "100 ms", "It stays at 20 ms until utilization hits 100%"]}
          answer={2}
          explanation={
            <>
              W = S ÷ (1 − ρ). At ρ = 0.5, 20 ms = 2 S, so S = 10 ms. At ρ = 0.9, W = 10 ÷ 0.1 = 100 ms. That is five times slower for 80% more
              traffic. “ms” means thousandths of a second.
            </>
          }
        />
      </Section>

      <Section id="up-vs-out" title="Bigger machine or more machines" eyebrow="Core">
        <p>
          Here is “quicker person or second person” for computers. <strong>Stateless</strong> (next section) means any server can serve anyone.
        </p>
        <CompareTable
          head={["", "Scale up (vertical)", "Scale out (horizontal)"]}
          rows={[
            ["What you do", "Move to a bigger machine (more CPU, more memory (RAM), faster disk)", "Add more machines behind a load balancer"],
            ["Code changes", "None", "Servers must be stateless; data must be shared or split into parts"],
            ["Ceiling", "Hard: the largest machine you can get", "Practically none for stateless servers"],
            ["Changing size", "Usually a restart (downtime unless a spare takes over)", "Add or remove machines while running, even automatically (autoscaling)"],
            ["Failure", "Single point of failure", "Survives losing machines if you keep a spare (called N+1)"],
            ["Cost", "Roughly in step with vCPUs in the cloud, until the rare huge sizes", "In step with machines, plus a load balancer and more work to run it"],
            ["Best for", "Databases and other parts that hold data, early products", "Stateless web servers, background workers, caches"],
          ]}
        />
        <p>
          Real systems use both. Often many stateless app servers sit in front of one big main <strong>database</strong> (the program that stores your
          data). The database is the hardest part to scale out. So you first use a bigger machine, a <strong>cache</strong> (a small fast store of
          copies) and <strong>read replicas</strong> (copies that answer reads). Only then do you <strong>shard</strong> it (split the data over several
          machines).
        </p>
        <Trap
          title="“more servers always means more work done”"
          wrong="Requests are slow, so add ten app servers."
          right="First check what they share. It may be one lock, one database row or one service that works one at a time. More servers only make a longer line there."
          why="A lock lets one request at a time through. The extra servers then fight for it."
        />
        <Callout kind="note" title="Going deeper: throughput can even fall">
          <p>
            Waiting for shared things is called contention. Keeping servers in agreement is called coordination. Together they can make throughput fall
            as you add machines. The Universal Scalability Law describes both.
          </p>
        </Callout>
      </Section>

      <Section id="stateless" title="Stateless servers make scaling out easy" eyebrow="Core">
        <p>
          Suppose your half-paid stamp card stays with one tea maker. You must go back to that person every time. That card is <strong>state</strong>:
          something a server remembers about you.
        </p>
        <p>
          A server is <strong>stateless</strong> when it keeps nothing between requests that another server would need. No logins, carts or uploaded
          files stay in its own memory or disk. Then the load balancer can send any request anywhere. You can add or remove servers freely.
        </p>
        <p>Pick a mode, crash Server 2 and watch the carts.</p>
        <StatelessDemo />
        <p>So where does the state go?</p>
        <ul>
          <li>
            <strong>A shared session store</strong> (a session is one visit by a logged-in user): Redis or Memcached, which are fast stores in memory,
            keyed by session id. Every server now depends on it, so it must not go down.
          </li>
          <li>
            <strong>The database</strong>: for anything that must last, like carts and orders.
          </li>
          <li>
            <strong>The user&apos;s own browser or app</strong>: a signed token (such as a JWT) holds the user id and a few facts. The server checks the
            signature and looks nothing up. But it is hard to cancel before it expires.
          </li>
          <li>
            <strong>Object storage</strong> (a file store such as S3 or GCS) for uploaded files, never the server&apos;s own disk.
          </li>
        </ul>
        <p>
          This small program adds three items for one user. First two servers keep their own carts. Then they share one. A dict is Python&apos;s table
          of key → value.
        </p>
        <CodeBlock
          title="Own memory vs shared store, in plain Python"
          code={`def add(carts, user, item):
    carts.setdefault(user, []).append(item)  # make an empty list the first time
    return len(carts[user])                  # size of the cart this server sees

server_a, server_b = {}, {}
print("own memory:", add(server_a, "asha", "tea"), add(server_b, "asha", "bun"), add(server_a, "asha", "jam"))

shared = {}
print("shared store:", add(shared, "asha", "tea"), add(shared, "asha", "bun"), add(shared, "asha", "jam"))`}
          output={`own memory: 1 1 2
shared store: 1 2 3`}
        />
        <p>
          <strong>In words:</strong> with own memory, “bun” goes to server B, which has never seen “tea”, so it says 1. With one shared dict the cart
          grows 1, 2, 3.
        </p>
        <p>
          The same idea in a web service looks like this. It needs the FastAPI library (<code>@app.post</code> links a web address to a function) and a
          running Redis, so no output is shown.
        </p>
        <CodeBlock
          title="The same endpoint, stateful vs stateless"
          code={`# Stateful: breaks as soon as there are two servers
carts = {}                                   # lives in this process's memory

@app.post("/cart/add")
def add(user_id: str, item: str):
    carts.setdefault(user_id, []).append(item)
    return {"size": len(carts[user_id])}

# Stateless: any server can handle any request
r = redis.Redis(host="sessions.internal")

@app.post("/cart/add")
def add(user_id: str, item: str):
    size = r.rpush(f"cart:{user_id}", item)  # add at the end, returns new length
    r.expire(f"cart:{user_id}", 7 * 24 * 3600)
    return {"size": size}`}
          highlightLines={[2, 10]}
        />
        <p>
          <strong>In words:</strong> the first version keeps Asha&apos;s cart inside one server. The second asks Redis to add the item to the list
          named <code>cart:asha</code>. <code>rpush</code> does that in one step and returns the new length. <code>expire</code> deletes the list after 7
          days with no new item (7 × 24 × 3600 seconds).
        </p>
      </Section>

      <Section id="bottlenecks" title="Find the slowest part, then fix it" eyebrow="In practice">
        <p>
          Suppose the tea maker can make 30 cups an hour, but the stove boils water for only 20. The stall sells 20. The part that limits everything is
          the <strong>bottleneck</strong>.
        </p>
        <p>
          A web request passes through a load balancer, an app server, a cache and a database. Each can do only so much, and each request asks some
          work from it.
        </p>
        <Formula
          label="Bottleneck law"
          tex={String.raw`X_{\max} = \min_i \frac{c_i}{D_i}, \qquad U_i = X \cdot \frac{D_i}{c_i}`}
          phoneTex={String.raw`\begin{gathered} X_{\max} = \min_i \frac{c_i}{D_i} \\ U_i = X \cdot \frac{D_i}{c_i} \end{gathered}`}
          where={[
            [String.raw`c_i`, "capacity of part i (such as database queries per second)"],
            [String.raw`D_i`, "work one request puts on part i (such as 3 queries)"],
            [String.raw`X`, "requests finished per second"],
            [String.raw`U_i`, "busy share of part i"],
            [String.raw`\min_i`, "take the smallest over all parts"],
          ]}
        >
          <strong>In words:</strong> for each part, capacity ÷ work per request says how many requests it can carry. The smallest one is the limit. A
          database doing 6,000 queries a second, at 3 per request, carries 2,000 requests a second.
        </Formula>
        <p>
          Adding power elsewhere changes nothing. Once fixed, the limit moves to another part. Try it in this game.
        </p>
        <BottleneckGame />
        <SubHeading>The usual scaling journey</SubHeading>
        <StepsList
          items={[
            { title: "One box", body: "App and database on one machine. Fine for a first version; make it bigger while you can." },
            { title: "Split the database out", body: "App and database stop fighting over CPU and memory. Size each for its job." },
            { title: "Load balancer + stateless app servers", body: "Add more app servers. One failing is no longer a disaster." },
            { title: "Cache and CDN", body: "Answer repeated reads from memory. A CDN is a set of servers near users that hands out fixed files. Usually the biggest single win." },
            { title: "Read replicas", body: "Spread reads over copies of the database. Writes still go to one main copy, the primary." },
            { title: "Queues for slow work", body: "Emails, small pictures and notices to many people go in a line and are done later. This smooths spikes." },
            { title: "Shard the database", body: "Split data over several primaries when writes or data size are too big for one machine." },
          ]}
        />
        <Callout kind="tip">
          <p>
            In an interview, name the bottleneck first. Say: “At 50,000 reads a second, the one Postgres database is the limit.” Then: “I&apos;d add a
            cache.” With a 90% hit rate (9 of 10 reads found there), the database sees 5,000 reads a second. One machine can do that. Measure before
            you guess: send fake traffic (a load test) and watch each part&apos;s busy share, queue and errors.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Little's Law?", back: "L = λ × W: number inside = arrivals per second × seconds each one stays." },
            { front: "M/M/1: average time inside at busy share ρ?", back: "W = S ÷ (1 − ρ), with S the service time. 50% gives 2 S, 90% gives 10 S." },
            { front: "Most requests a system can finish per second?", back: "The smallest of capacity ÷ work per request over all its parts. That part is the bottleneck." },
            { front: "Why does latency shoot up near 100% busy?", back: "Arrivals and work times are uneven. With little free time, the line from one bunch is not cleared before the next comes." },
            { front: "Why must app servers be stateless to scale out?", back: "If one server holds your cart or login, only it can serve you. If it dies, that data is lost." },
            { front: "Added app servers, so throughput must rise?", back: "Not if the bottleneck is elsewhere, such as the database. It can even get worse, with more connections fighting." },
            { front: "Is 50% average CPU proof there is no problem?", back: "No. An average hides short bursts at 100% and one busy server among idle ones." },
            { front: "Tea: 4 min a cup, arrivals at 0, 1, 2, 12, 13. Average wait, 1 person vs 2?", back: "2.4 minutes with one person, 0.4 minutes with two. Each cup still takes 4 minutes." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/load-balancing", title: "Load balancing", why: "How the person at the door picks which server gets you." },
            { href: "/system-design/caching", title: "Caching", why: "The easiest way to take work off a bottleneck that only reads." },
            { href: "/system-design/capacity-estimation", title: "Capacity estimation", why: "Turning users into requests per second and number of servers." },
            { href: "/system-design/replication-sharding", title: "Replication and sharding", why: "Scaling out the hardest part, the database." },
            { href: "/system-design/microservices", title: "One big app or microservices", why: "Scaling only the busy part, and what that costs." },
            { href: "/system-design/reliability-monitoring", title: "Handling failures and monitoring", why: "Spares, circuit breakers and load shedding in detail." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Latency vs throughput", body: "Time for one request vs requests finished per second. Report percentiles; p99 shows the slow tail." },
            { title: "Little's Law", body: "L = λW. Requests in flight = arrival rate × time each takes. Use it to size pools of threads and database links." },
            { title: "The hockey stick", body: "M/M/1: W = S/(1−ρ). 50% → 2 S, 90% → 10 S. Plan for about 60–70% busy at the peak." },
            { title: "Up vs out", body: "Up: simple, but a largest size, restarts and one point of failure. Out: grows far and survives failures, but needs stateless servers." },
            { title: "Stateless servers", body: "Keep sessions in Redis, a database or signed tokens, and files in object storage, so any server can serve anyone." },
            { title: "Bottleneck", body: "Throughput limit = the smallest capacity ÷ demand over all parts. Fix it, and the limit moves elsewhere." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between latency and throughput? Can you improve one and hurt the other?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> latency is the time for one request, throughput is how many finish each second, and yes, you can trade one
                  for the other.
                </p>
                <p>
                  Batching (saving several writes and doing them together) raises throughput, but each item waits for its batch. Running servers busier
                  gives more work per rupee, but lines get longer. With a fixed number of workers L, Little&apos;s Law gives throughput = L ÷ latency.
                  So lower latency also raises what that fixed group can handle.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Vertical or horizontal scaling: which would you choose and when?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> start with a bigger machine while that is cheap and simple, then add more machines when you need safety or
                  more power.
                </p>
                <p>
                  A single big database avoids the hard problems of many machines. Scale out stateless parts (web servers, API servers, workers) as
                  soon as you need a spare or more than one machine can give. That removes the single point of failure. It also allows updating one
                  server at a time (rolling deploys) and autoscaling. There is no fixed largest size, though shared parts still limit you. The database
                  usually goes horizontal last: replicas first, then shards.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A service handles 5,000 req/s with 200 ms average latency across 20 servers. How many concurrent requests does each server handle? What happens if a dependency slows to 1 s?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 50 requests at once on each server, and 250 if the slowdown pushes latency to 1 s.
                </p>
                <p>
                  Little&apos;s Law: L = 5,000 × 0.2 = 1,000 in flight, so 50 per server. With one thread per request you need at least 50 threads per
                  server, plus spare.
                </p>
                <p>
                  A dependency is another service you call. If it makes latency 1 s, in flight becomes 5,000 (250 per server). Threads and database
                  links run out, requests line up, and the slowness spreads to the callers. Defences: timeouts shorter than the caller&apos;s, limits on
                  pools and queues, circuit breakers (stop calling a failing service for a while) and load shedding (refuse some requests on purpose).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Average CPU is only 50%, yet p99 latency spikes every afternoon. What could be going on?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the average is hiding short bursts, or one busy server, or another part that is full.
                </p>
                <p>
                  A 5-minute average of 50% can contain seconds at 100%, and lines are caused by those peaks. Look at each server, second by second.
                  One may be hot because load is uneven or one key is very popular. Check other full parts: database links, locks, disk, a service you
                  call, or memory clean-up pauses (GC). Check whether the traffic mix changed, such as a batch job or a few costly pages.
                </p>
                <p>
                  A handy checklist is the USE method: for every part look at utilization, saturation (how long its queue is) and errors.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why do app servers need to be stateless to scale out? Where does the state go?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> so that any server can take any request, the data must live outside the servers.
                </p>
                <p>
                  If a server keeps session data in memory, your next request must reach that same server. That breaks round robin (giving servers turns
                  one by one). Adding servers and updates lose sessions, and each server is a single point of failure for its users. Move state to a
                  shared store (Redis for sessions, the database for lasting data, object storage for files) or to the client as a signed token. Sticky
                  sessions (always send a user to the same server) are a stopgap. They fail when a server dies, and they make load uneven.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "We added 50% more app servers but throughput did not increase. Why, and what do you do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the app servers were not the bottleneck, so find the part that is.
                </p>
                <p>
                  Often it is the database (CPU, disk reads and writes per second called IOPS, connections, locks on popular rows). It can also be a
                  shared service, an outside API with a call limit, or one lock for everyone. More app servers can even make it worse: they open more
                  database connections and fight more. The Universal Scalability Law models throughput that peaks and then falls.
                </p>
                <p>
                  Measure how busy and how backed up every part is. Then apply the matching fix: cache or read replicas for heavy reads, batching or
                  sharding for heavy writes, a connection pool such as PgBouncer (shared, reused links) for connection limits, or a new design for the
                  popular row.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Marketing expects 10× traffic for a launch next month. Walk me through how you prepare.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> ask what 10× means, work out the load, test it, fix the limits and plan what to switch off.
                </p>
                <p>
                  <strong>Clarify:</strong> 10× of what (page views, sign-ups, writes)? Average or peak? For how long? Which pages or API calls?
                </p>
                <p>
                  <strong>Estimate:</strong> today&apos;s peak requests per second × 10, the split of reads and writes, and what each part must do
                  (queries per request, cache hit rate).
                </p>
                <p>
                  <strong>Find bottlenecks:</strong> load test a copy of the real setup to 10× and a bit more. Watch how busy and backed up each part
                  is, and its p99.
                </p>
                <p>
                  <strong>Fix:</strong> autoscale the stateless servers and start extra ones early, since autoscaling takes minutes. Add a cache and a
                  CDN and read replicas, move slow work to queues, and pool connections. Aim for about 70% busy at the expected peak.
                </p>
                <p>
                  <strong>Protect:</strong> rate limits (at most so many requests per user), load shedding, and feature flags (on and off switches) to
                  turn off costly features first. Add dashboards, alerts and a way to undo the release.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Explain quantitatively why you should not run a server at 95% utilization.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> at 95% busy a request takes about 20 times its real work time, and a little more traffic makes it far worse.
                </p>
                <p>
                  For an M/M/1 queue the average time is S ÷ (1 − ρ): 20 S at 95%. The p99 is about 4.6 times that, roughly 92 S. Five more points of
                  load means 100%, where the line grows without limit. At 70% the average is 3.3 S, and five more points only make it 4 S. So 60–70% keeps
                  latency steady and leaves room for a spike or a dead server.
                </p>
                <p>Sharing helps too: c servers with one queue wait far less than c separate queues at the same busy share.</p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
