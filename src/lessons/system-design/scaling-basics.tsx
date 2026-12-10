import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BottleneckGame, HockeyStick, ScaleOutSimulator, StatelessDemo } from "./widgets/scaling-basics";

export default function ScalingBasics() {
  return (
    <>
      <Lead>
        <p>
          Every system design interview eventually asks &quot;and what happens when traffic grows 10×?&quot;. To answer well you need three ideas:
          what actually limits one server, why latency falls off a cliff long before 100% CPU, and the two ways to add capacity (bigger machines or
          more machines) with what each costs you. By the end of this page you will be able to find a bottleneck from a few numbers and explain
          the fix.
        </p>
      </Lead>

      <Section id="one-server" title="One server, one queue" eyebrow="Basics">
        <p>Three words carry most of the conversation:</p>
        <ul>
          <li>
            <strong>Latency</strong>: how long one request takes, end to end. Report percentiles (p50, p99), not just the average, because users
            feel the slow tail.
          </li>
          <li>
            <strong>Throughput</strong>: how many requests per second the system completes. Its ceiling is the <strong>capacity</strong>.
          </li>
          <li>
            <strong>Utilization</strong> ρ: the fraction of time a resource (CPU, disk, a database connection) is busy. Offered load divided by
            capacity.
          </li>
        </ul>
        <p>
          A server is a small factory: requests arrive, wait in a queue if every worker is busy, get processed, and leave. Below, each vCPU is one
          worker. Push the traffic up and watch what breaks first.
        </p>
        <ScaleOutSimulator />
        <p>
          Two ways out. <strong>Scaling up</strong> (vertical) swaps in a bigger machine: no code changes, but it means a restart, a price tag that
          grows with size, a hard ceiling (the biggest instance anyone sells) and still a single point of failure. <strong>Scaling out</strong>{" "}
          (horizontal) adds more machines behind a load balancer: nearly unlimited, survives the loss of a machine, but only works if any server
          can handle any request.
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
              Utilization drops to about 48%, but latency is dominated by <em>queueing</em>, which scales like 1/(1 − ρ). At 95% the queueing factor
              is 20; at 48% it is about 2. So latency improves roughly tenfold, not twofold. Doubling capacity buys the most when you are near
              saturation.
            </>
          }
        />
      </Section>

      <Section id="hockey-stick" title="Why latency explodes near 100%" eyebrow="The math">
        <p>
          Two results from queueing theory explain almost every capacity conversation. The first, <strong>Little&apos;s Law</strong>, holds for any
          stable system, no assumptions about distributions:
        </p>
        <Formula
          label="Little's Law"
          tex={String.raw`L = \lambda\, W`}
          where={[
            [String.raw`L`, "average number of requests in the system (in flight)"],
            [String.raw`\lambda`, "arrival rate (requests per second)"],
            [String.raw`W`, "average time a request spends in the system"],
          ]}
        >
          A service doing 2,000 req/s at 150 ms average latency has 2,000 × 0.15 = 300 requests in flight. That is how many threads, connections or
          coroutines you need across the fleet, before any headroom.
        </Formula>
        <p>
          The second describes a single server with random arrivals and random service times (the M/M/1 queue). With mean service time{" "}
          <Tex>S</Tex> and utilization <Tex>{String.raw`\rho = \lambda S`}</Tex>:
        </p>
        <Formula
          label="M/M/1 response time"
          tex={String.raw`W = \frac{S}{1-\rho}, \qquad L = \frac{\rho}{1-\rho}, \qquad P(T > t) = e^{-(1-\rho)\,t/S}`}
        >
          At ρ = 50% a request takes 2S on average; at 90%, 10S; at 99%, 100S. Response times are exponentially distributed, so p99 = ln(100) ×
          mean ≈ 4.6 × mean.
        </Formula>
        <HockeyStick />
        <Callout kind="intuition">
          <p>
            Queueing is caused by <em>variability</em>, not by being over capacity. Even below 100%, arrivals bunch up: three requests land in the
            same millisecond and two must wait. The closer you run to full, the less idle time there is to drain those bursts, so the waiting line
            grows without bound as ρ → 1.
          </p>
        </Callout>
        <Callout kind="tip">
          <p>
            This is why capacity plans target roughly 60 to 70% utilization at peak, not 100%. Say it in an interview: &quot;I&apos;d size for peak
            traffic at about 70% utilization so latency stays flat and we survive losing a server.&quot; Turn on the 4-server curve too: one shared
            queue feeding many workers (a pool) waits far less than separate queues, which is why load balancers should prefer idle servers.
          </p>
        </Callout>
        <QuickCheck
          question="A service runs at 50% utilization with 20 ms mean latency. Traffic grows 80%, so utilization reaches 90%. Using M/M/1, what is the new mean latency?"
          options={["36 ms (80% more traffic, 80% more latency)", "40 ms", "100 ms", "It stays at 20 ms until utilization hits 100%"]}
          answer={2}
          explanation={
            <>
              W = S / (1 − ρ). At ρ = 0.5, 20 ms = 2S, so S = 10 ms. At ρ = 0.9, W = 10 / 0.1 = 100 ms: five times worse for 80% more traffic.
              That non-linearity is the hockey stick.
            </>
          }
        />
      </Section>

      <Section id="up-vs-out" title="Vertical vs horizontal scaling" eyebrow="Core">
        <CompareTable
          head={["", "Scale up (vertical)", "Scale out (horizontal)"]}
          rows={[
            ["What you do", "Move to a bigger machine (more CPU, RAM, faster disk)", "Add more machines behind a load balancer"],
            ["Code changes", "None", "Servers must be stateless; data must be shareable or partitioned"],
            ["Ceiling", "Hard: the largest machine available", "Practically none for stateless tiers"],
            ["Scaling event", "Usually a restart (downtime unless you fail over)", "Add or remove nodes live; autoscaling"],
            ["Failure", "Single point of failure", "Survives losing nodes (N+1 redundancy)"],
            ["Cost", "Roughly linear per vCPU in the cloud, until the specialty sizes", "Linear, plus load balancer and operational complexity"],
            ["Best for", "Databases and stateful systems, early-stage products", "Stateless web/API tiers, workers, caches"],
          ]}
        />
        <p>
          Real systems use both. A common shape is a horizontally scaled, stateless application tier in front of a vertically scaled primary
          database. The database is the hardest thing to scale out, so you push it as far as a big machine, caching and read replicas allow before
          you shard it.
        </p>
        <Callout kind="pitfall">
          <p>
            Scaling out only helps if the work parallelizes. If every request takes the same lock, updates the same database row or calls the same
            single-threaded downstream, adding servers adds contention, not throughput. Contention and coordination can even make throughput{" "}
            <em>fall</em> as you add nodes (the Universal Scalability Law captures both effects).
          </p>
        </Callout>
      </Section>

      <Section id="stateless" title="Stateless servers make scaling out easy" eyebrow="Core">
        <p>
          A server is <strong>stateless</strong> when it keeps nothing between requests that another server would need: no sessions, carts or
          uploaded files in local memory or disk. Then the load balancer can send any request anywhere, and servers can be added, removed or killed
          at will.
        </p>
        <StatelessDemo />
        <p>Where does the state go instead?</p>
        <ul>
          <li>
            <strong>Shared session store</strong>: Redis or Memcached keyed by session id (fast, but now a dependency you must make highly
            available).
          </li>
          <li>
            <strong>The database</strong>: for anything durable, like carts and orders.
          </li>
          <li>
            <strong>The client</strong>: a signed token (e.g. a JWT) carrying the user id and claims. Nothing to look up, but hard to revoke before
            it expires.
          </li>
          <li>
            <strong>Object storage</strong> (S3, GCS) for uploaded files, never the app server&apos;s local disk.
          </li>
        </ul>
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
    size = r.rpush(f"cart:{user_id}", item)  # atomic append, returns new length
    r.expire(f"cart:{user_id}", 7 * 24 * 3600)
    return {"size": size}`}
          highlightLines={[2, 12]}
        />
      </Section>

      <Section id="bottlenecks" title="Find the bottleneck, then fix it" eyebrow="In practice">
        <p>
          A request passes through several components: load balancer, app server, cache, database. Each has a capacity and each request asks a
          certain amount of work from it (its <em>service demand</em>). The whole system can go no faster than its most constrained component:
        </p>
        <Formula
          label="Bottleneck law"
          tex={String.raw`X_{\max} = \min_i \frac{c_i}{D_i}, \qquad U_i = X \cdot \frac{D_i}{c_i}`}
          where={[
            [String.raw`c_i`, "capacity of component i (e.g. queries/s)"],
            [String.raw`D_i`, "work one request puts on component i (e.g. 3 queries)"],
            [String.raw`X`, "system throughput (req/s)"],
            [String.raw`U_i`, "utilization of component i"],
          ]}
        >
          Adding capacity anywhere except the bottleneck changes nothing. Once you fix it, the bottleneck moves somewhere else.
        </Formula>
        <BottleneckGame />
        <SubHeading>The usual scaling journey</SubHeading>
        <StepsList
          items={[
            { title: "One box", body: "App and database on one machine. Fine for a prototype; scale it up while you can." },
            { title: "Split the database out", body: "App and DB stop fighting over CPU and memory; each can be sized for its job." },
            { title: "Load balancer + stateless app servers", body: "Scale the app tier out and survive server failures." },
            { title: "Cache and CDN", body: "Serve repeated reads from memory and static content from the edge. Usually the biggest single win." },
            { title: "Read replicas", body: "Spread reads over copies of the database. Writes still go to one primary." },
            { title: "Queues for slow work", body: "Emails, thumbnails and fan-out happen asynchronously, smoothing spikes." },
            { title: "Shard the database", body: "Split data across primaries when writes or data size outgrow one machine." },
          ]}
        />
        <Callout kind="tip">
          <p>
            In interviews, name the bottleneck before proposing a fix: &quot;At 50k reads/s the single Postgres primary is the bottleneck, so
            I&apos;d add a cache in front; with a 90% hit rate it sees 5k reads/s, well within one machine.&quot; Measuring first (load tests,
            per-component utilization, saturation and error metrics) beats guessing.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Latency vs throughput", body: "Time per request vs requests per second. Report latency as percentiles; p99 is what users feel." },
            { title: "Little's Law", body: "L = λW. In-flight requests = rate × latency. Use it to size thread pools and connection pools." },
            { title: "The hockey stick", body: "M/M/1: W = S/(1−ρ). 50% → 2S, 90% → 10S. Plan for ~60–70% utilization at peak." },
            { title: "Up vs out", body: "Up: simple, but a ceiling, restarts and a single point of failure. Out: unlimited and resilient, needs stateless servers." },
            { title: "Stateless tier", body: "Keep sessions in Redis/DB/signed tokens and files in object storage so any server can serve any request." },
            { title: "Bottleneck", body: "Throughput = min over components of capacity / demand. Fix the bottleneck; it then moves elsewhere." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between latency and throughput? Can you improve one and hurt the other?",
            a: (
              <p>
                Latency is the time for one request; throughput is completed requests per second. They trade off: batching (e.g. grouping writes)
                raises throughput but makes each item wait for its batch, and running servers hotter raises throughput per dollar but increases
                queueing latency. By Little&apos;s Law, for a fixed number of concurrent workers L, throughput = L / latency, so cutting latency also
                raises the throughput a fixed pool can sustain.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Vertical or horizontal scaling: which would you choose and when?",
            a: (
              <p>
                Start vertical when it is cheap and simple, especially for the database: one big machine avoids distributed-systems problems. Go
                horizontal for stateless tiers (web/API servers, workers) as soon as you need redundancy or more than one machine&apos;s capacity,
                because it removes the single point of failure, allows rolling deploys and autoscaling, and has no ceiling. The database usually goes
                horizontal last, via replicas and then sharding.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A service handles 5,000 req/s with 200 ms average latency across 20 servers. How many concurrent requests does each server handle? What happens if a dependency slows to 1 s?",
            a: (
              <>
                <p>
                  Little&apos;s Law: L = 5,000 × 0.2 = 1,000 requests in flight, so 50 per server. With thread-per-request you need at least 50
                  threads per server plus headroom.
                </p>
                <p>
                  If a dependency makes latency 1 s, in-flight requests jump to 5,000 (250 per server). Thread pools and connection pools exhaust,
                  requests queue, and the slowdown cascades upstream. Defences: timeouts shorter than the caller&apos;s, bounded pools and queues,
                  circuit breakers, and load shedding.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Average CPU is only 50%, yet p99 latency spikes every afternoon. What could be going on?",
            a: (
              <p>
                Averages hide bursts. A 5-minute average of 50% can contain seconds at 100%, and queueing is driven by those peaks. Check per-instance
                and per-second utilization (one hot instance from uneven load balancing or a hot key), other saturated resources (DB connections,
                locks, disk I/O, a downstream API, GC pauses), and traffic mix changes (a batch job or a few expensive endpoints). Use the USE method:
                utilization, saturation (queue lengths) and errors for every resource.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why do app servers need to be stateless to scale out? Where does the state go?",
            a: (
              <p>
                If a server keeps session data in memory, the next request must reach that same server. That breaks round-robin balancing, makes
                autoscaling and deploys lose sessions, and turns each server into a single point of failure for its users. Move state to a shared
                store (Redis for sessions, the database for durable data, object storage for files) or to the client as a signed token. Sticky
                sessions are a stopgap: they work until a server dies and they unbalance load.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "We added 50% more app servers but throughput did not increase. Why, and what do you do?",
            a: (
              <>
                <p>
                  The app tier was not the bottleneck. Throughput is capped by the most constrained component: often the database (CPU, IOPS,
                  connections, lock contention on hot rows), a shared downstream service, a rate-limited third-party API, or a global lock. More app
                  servers can even make it worse by opening more DB connections and increasing contention (the Universal Scalability Law models
                  this as throughput that peaks and then falls).
                </p>
                <p>
                  Measure utilization and saturation of every component to find it, then apply the matching fix: cache or read replicas for read
                  load, batching or sharding for write load, pooling (PgBouncer) for connection limits, or redesigning the hot row.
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
                  <strong>Clarify:</strong> 10× of what (page views, sign-ups, writes)? Average or peak? For how long? Which endpoints?
                </p>
                <p>
                  <strong>Estimate:</strong> today&apos;s peak QPS × 10, the read/write split, and per-component demand (queries per request, cache
                  hit rate) to compute the load on each tier.
                </p>
                <p>
                  <strong>Find bottlenecks:</strong> load test a production-like environment to 10× plus margin and watch utilization, saturation and
                  p99 per component.
                </p>
                <p>
                  <strong>Fix:</strong> autoscale the stateless tier (and pre-warm it, since autoscaling reacts in minutes), add caching and a CDN,
                  read replicas, move slow work to queues, add connection pooling. Target about 70% utilization at expected peak.
                </p>
                <p>
                  <strong>Protect:</strong> rate limits, load shedding and feature flags to degrade gracefully (turn off expensive features first),
                  plus dashboards, alerts and a rollback plan.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Explain quantitatively why you should not run a server at 95% utilization.",
            a: (
              <p>
                For an M/M/1 queue, mean response time is S/(1 − ρ): at 95% that is 20× the bare service time, and p99 is about 4.6 times the mean, so
                roughly 92S. Worse, the curve is so steep there that a 5% traffic bump to 100% makes the queue grow without bound. At 70%, mean latency
                is 3.3S and the same 5% bump barely matters. Running at 60–70% buys stable latency and room to absorb a failed server or a spike.
                Pooling helps too: c servers sharing one queue wait far less than c separate queues at the same utilization.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
