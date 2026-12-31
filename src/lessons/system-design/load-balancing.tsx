import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ActivePassiveFailover, AlgorithmRace, L4vsL7, LoadBalancerPlayground } from "./widgets/load-balancing";

/** A person at the door, counter A with a long line, counter B with nobody. */
function TwoCountersPicture() {
  return (
    <svg
      viewBox="0 0 240 160"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A person at the door points to two counters. Counter A has a long line of customers. Counter B is empty."
    >
      <rect x={6} y={62} width={62} height={36} rx={6} fill="#ede9fe" stroke="#7c3aed" />
      <text x={37} y={84} fontSize={11} textAnchor="middle" fill="#5b21b6">
        door
      </text>
      <line x1={68} y1={72} x2={164} y2={38} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={68} y1={90} x2={164} y2={122} stroke="#a1a1aa" strokeWidth={1.5} />
      <rect x={166} y={20} width={68} height={36} rx={6} fill="#ffedd5" stroke="#ea580c" />
      <text x={200} y={42} fontSize={11} textAnchor="middle" fill="#9a3412">
        counter A
      </text>
      <rect x={166} y={104} width={68} height={36} rx={6} fill="#dcfce7" stroke="#16a34a" />
      <text x={200} y={126} fontSize={11} textAnchor="middle" fill="#166534">
        counter B
      </text>
      {[86, 100, 114, 128, 142, 156].map((x) => (
        <circle key={x} cx={x} cy={14} r={5} fill="#ea580c" />
      ))}
      <text x={121} y={32} fontSize={10} textAnchor="middle" fill="#9a3412">
        long line
      </text>
      <text x={200} y={154} fontSize={10} textAnchor="middle" fill="#166534">
        nobody waiting
      </text>
    </svg>
  );
}

export default function LoadBalancing() {
  return (
    <>
      <Lead>
        <p>
          A shop has two billing counters. One has a long line. The other stands empty. A person at the door could fix that. Which counter should they
          send each new customer to?
        </p>
        <p>
          A website with many computers has the same problem. A <strong>load balancer</strong> is that person at the door. It picks a computer for each
          request, and stops picking broken ones.
        </p>
      </Lead>

      <BigIdea
        hook="A load balancer is the person at the door: it sends each customer to a counter that is open and not too busy."
      >
        <TwoCountersPicture />
      </BigIdea>

      <Section id="by-hand" title="Two counters, five customers" eyebrow="Start here">
        <p>
          There are two counters, A and B. Customers arrive one per minute. They need 8, 1, 8, 1 and 2 minutes of work. First, send them{" "}
          <em>in turn</em>: A, B, A, B, A.
        </p>
        <QuickCheck
          kind="predict"
          question="In turn, A gets three customers and B gets two. How many minutes of work does each counter get?"
          options={["About the same: 11 and 9", "A gets 18, B gets 2", "A gets 12, B gets 8"]}
          answer={1}
          explanation="A gets 8 + 8 + 2 = 18 minutes. B gets 1 + 1 = 2. Equal turns are not equal work."
        />
        <p>Now try a second rule: go where fewer people are. If both have the same number, go to A.</p>
        <CompareTable
          head={["Arrives", "Needs", "In turn", "Fewer people"]}
          rows={[
            ["min 0", "8 min", "A, waits 0", "A, waits 0"],
            ["min 1", "1 min", "B, waits 0", "B, waits 0"],
            ["min 2", "8 min", "A, waits 6", "B, waits 0"],
            ["min 3", "1 min", "B, waits 0", "A, waits 5"],
            ["min 4", "2 min", "A, waits 12", "B, waits 6"],
          ]}
          caption="“Waits” means minutes in the line before the work starts. “Fewer people” counts the one being served too."
        />
        <ul>
          <li>
            <strong>In turn:</strong> 0 + 0 + 6 + 0 + 12 = 18 minutes of waiting. The average is 18 ÷ 5 = 3.6.
          </li>
          <li>
            <strong>Fewer people:</strong> 0 + 0 + 0 + 5 + 6 = 11 minutes. The average is 2.2.
          </li>
        </ul>
        <p>
          Counting people is a cheap hint, usually good enough. Also, a counter may close, and the door person may fall ill.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A counter", "server (also called a backend)"],
            ["A customer", "request"],
            ["The person at the door", "load balancer"],
            ["Send in turn", "round robin"],
            ["Go where fewer people are", "least connections"],
            ["“Are you open?”", "health check"],
            ["Only one door person", "single point of failure"],
          ]}
        />
      </Section>

      <Section id="what-it-does" title="What a load balancer does" eyebrow="Basics">
        <p>
          Users’ phones and browsers (the <strong>clients</strong>) talk to one address. Behind it, the balancer picks a healthy server for each new
          connection or request. A <strong>connection</strong> is an open line that can carry many requests. This gives you three things:
        </p>
        <ul>
          <li>
            <strong>Capacity</strong>: to serve more people, add servers.
          </li>
          <li>
            <strong>Availability</strong> (the site keeps answering): a broken server is taken off the list.
          </li>
          <li>
            <strong>Easy upkeep</strong>: stop sending work to one server, update it, and put it back.
          </li>
        </ul>
        <p>In the figure, make Server 2 slow and watch its line. Then kill Server 3 and watch the red dots.</p>
        <LoadBalancerPlayground />
        <SubHeading>Health checks</SubHeading>
        <ul>
          <li>
            <strong>Active checks</strong>: the balancer asks each server every few seconds, for example <code>GET /healthz</code> (a tiny “are you
            there?” page). After <em>k</em> failures in a row, the server is marked unhealthy. After <em>m</em> successes in a row, it is healthy again.
            These two limits stop <strong>flapping</strong> (switching in and out again and again).
          </li>
          <li>
            <strong>Passive checks</strong> (also called outlier detection): the balancer watches real requests. It removes a server with too many errors
            or timeouts. This catches failures that a simple check misses.
          </li>
          <li>
            <strong>Shallow or deep</strong>: a shallow check only asks “is the program answering?”. It misses a broken database behind the server. A
            deep check asks “can you reach the database?”. If the shared database stops for a moment, <em>every</em> server looks unhealthy, and the
            whole site goes down. So many balancers can <strong>fail open</strong>: if most or all servers look unhealthy, they send traffic to all of
            them anyway.
          </li>
          <li>
            <strong>Connection draining</strong>: before you remove a server for an update, send it no new requests. Let the running ones finish.
          </li>
        </ul>
        <p>
          A small sum: a check every 5 seconds, with k = 3, takes about 5 × 3 = 15 seconds to notice a dead server. Some requests sent there in that
          time fail.
        </p>
        <QuickCheck
          question="Server 2 starts to pause often to clean up its memory (garbage collection). It still answers health checks, but each request now takes 4× longer. Which rule limits the damage best?"
          options={["Round robin", "Weighted round robin with equal weights", "Least connections", "IP hash"]}
          answer={2}
          explanation={
            <>
              Health checks don&apos;t remove a slow server that still answers. Least connections sees unfinished requests pile up on Server 2 and sends
              new work elsewhere. Round robin and IP hash (the user’s network address picks the server) keep giving it the same share. “Power of two
              choices”, explained next, adapts nearly as well.
            </>
          }
        />
      </Section>

      <Section id="algorithms" title="Choosing an algorithm" eyebrow="Core">
        <p>
          The rule for picking a server is called the <strong>algorithm</strong>. A <strong>weight</strong> says how big a server is: weight 2 gets two
          turns for every one turn of weight 1. A <strong>hash</strong> turns some text into a number. <code>mod N</code> is the remainder after dividing
          by N, the number of servers.
        </p>
        <CompareTable
          head={["Algorithm", "How it picks", "Needs", "Weak spot"]}
          rows={[
            ["Round robin", "Next server in turn", "Nothing", "Ignores slow servers and uneven work"],
            ["Weighted round robin", "Turns in proportion to a fixed weight", "Weights (for example by machine size)", "Weights don’t change when a server gets slow"],
            ["Random", "Any server, by chance", "Nothing", "Chance bunches up: some servers briefly get far more"],
            ["Least connections", "Fewest unfinished requests (can be divided by weight)", "Live counts", "Many balancers with old counts can all rush to one server"],
            ["Power of two choices", "Pick 2 at random, use the less busy one", "Counts for 2 servers", "Slightly worse than ideal least connections"],
            ["IP / key hash", "hash(user’s IP address or a key) mod N", "Nothing", "Heavy users overload one server; changing N moves most users"],
          ]}
        />
        <p>Below, all six get the same 20,000 requests. p50: half finish faster than this. p99: 99 of 100 do. Make Server 1 slower.</p>
        <AlgorithmRace />
        <Callout kind="intuition" title="Why two random choices are so much better than one">
          <p>
            Looking at two servers, not one, avoids most crowded ones. It also stops{" "}
            <strong>herding</strong>. That is when many balancers, each with slightly old counts, all rush to the same idle server.
          </p>
        </Callout>
        <p>
          Sometimes you <em>want</em> the same user, or the same data key, to reach the same server every time. This is called <strong>affinity</strong>.
          Its saved copies (the <strong>cache</strong>) then stay useful. Hashing does this. But with plain <code>hash mod N</code>, changing N
          moves almost every key. <strong>Consistent hashing</strong> (a later lesson) moves only about 1/N of them.
        </p>
        <p>
          The code below is <strong>smooth weighted round robin</strong>, the method the NGINX balancer uses. Servers <code>a</code>, <code>b</code> and{" "}
          <code>c</code> have weights 5, 1 and 1. Each server is a <code>dict</code> (named values, read as <code>s[&quot;weight&quot;]</code>).
        </p>
        <CodeBlock
          title="Smooth weighted round robin (the algorithm nginx uses)"
          code={`def pick(servers):
    total = 0
    best = None                        # None means "no winner yet"
    for s in servers:
        s["current"] += s["weight"]    # everyone gains its weight
        total += s["weight"]
        if best is None or s["current"] > best["current"]:
            best = s
    best["current"] -= total           # the winner pays for its turn
    return best

servers = [
    {"name": "a", "weight": 5, "current": 0},
    {"name": "b", "weight": 1, "current": 0},
    {"name": "c", "weight": 1, "current": 0},
]
for turn in range(7):
    print(pick(servers)["name"], end=" ")   # end=" " stays on one line`}
          output={`a a b a c a a `}
          highlightLines={[9]}
        />
        <p>
          <strong>In words:</strong> on turn 1 the scores become 5, 1, 1. <code>a</code> wins and pays 7, so it drops to −2. Over 7 turns,{" "}
          <code>a</code> gets 5 and the others get 1 each. The turns are spread out, not <code>a a a a a b c</code>.
        </p>
        <Callout kind="note" title="Going deeper: how crowded does the worst server get?">
          <p>
            Take the textbook case: <Tex>n</Tex> requests, <Tex>n</Tex> servers, and no request leaves. With random picks, the busiest server ends with
            about <Tex>{String.raw`\ln n / \ln\ln n`}</Tex> requests. With two choices, about <Tex>{String.raw`\ln\ln n / \ln 2`}</Tex>. Here{" "}
            <Tex>{String.raw`\ln`}</Tex> is the natural logarithm, which grows very slowly. One extra look gives an exponential improvement.
          </p>
        </Callout>
      </Section>

      <Section id="l4-l7" title="Layer 4 vs layer 7" eyebrow="Core">
        <p>
          A door person can read the outside of a parcel, or open it. Networks have layers: layer 4 is the outside, layer 7 the letter inside.
        </p>
        <p>
          A <strong>layer-4</strong> balancer works with TCP or UDP, the two basic ways to send data. It sees addresses (<strong>IP</strong>) and door
          numbers (<strong>ports</strong>). It passes the bytes on without reading them. A <strong>layer-7</strong> balancer ends the user’s connection
          itself and unlocks the encryption (<strong>TLS</strong>, the lock in HTTPS). Then it reads each web (<strong>HTTP</strong>) request and can
          choose by anything in it. It can even send a few users to a new version (a <strong>canary</strong>).
        </p>
        <p>In the figure, pick a request and a layer, then press “Send request”. Watch what stays hidden.</p>
        <L4vsL7 />
        <CompareTable
          head={["", "Layer 4 (transport)", "Layer 7 (application)"]}
          rows={[
            ["Sees", "IP addresses, ports, TCP flags", "The full request: method, path, headers, cookies, body"],
            ["Balances", "Each connection", "Each request"],
            ["TLS", "Passed through (or unlocked here)", "Usually unlocked at the balancer"],
            ["Can do", "Very high traffic, any TCP/UDP protocol", "Routing by path or host, canaries, retries, header changes, login checks, caching, rate limits"],
            ["Cost", "Very cheap per packet", "More CPU and memory per request"],
            ["Examples", "AWS NLB, Linux IPVS, Google Maglev", "NGINX, HAProxy, Envoy, AWS ALB"],
          ]}
        />
        <Trap
          title="“any load balancer spreads gRPC calls evenly”"
          wrong="A layer-4 balancer is in front of 4 servers. One client opens 1 gRPC connection and sends 1,000 calls. You expect about 250 per server."
          right="All 1,000 calls reach one server. Use a layer-7 balancer, or let the client spread the calls itself."
          why="gRPC (a way for programs to call each other) runs over HTTP/2. That puts many requests on one long connection, and layer 4 picks a server only once per connection."
        />
      </Section>

      <Section id="no-spof" title="What if the load balancer itself dies?" eyebrow="Advanced">
        <p>
          With one balancer, a dead balancer takes the whole site down. That is the <strong>single point of failure</strong>: one part whose failure
          stops everything.
        </p>
        <p>
          The classic fix is two balancers that share one <strong>virtual IP</strong>, an address that can move between machines. The{" "}
          <strong>active</strong> one holds it. The <strong>standby</strong> listens for its <strong>heartbeats</strong> (small “I am alive” messages).
          When they stop, the standby takes the address. This pair is called <strong>active–passive</strong>.
        </p>
        <p>In the figure, press “Kill LB-A” and watch LB-B take over. Count the lost requests.</p>
        <ActivePassiveFailover />
        <p>There are other ways, too:</p>
        <ul>
          <li>
            <strong>Active–active</strong>: several balancers all work. Traffic is split by DNS (the internet’s phone book; its
            several addresses are called A records), by routers (ECMP, equal routes side by side), or by anycast. Nobody sits idle, and losing one
            removes only its share of capacity.
          </li>
          <li>
            <strong>Global load balancing (GSLB)</strong>: DNS answers with the closest healthy region (a group of data centres in one part of the
            world). It can choose by place (geo DNS) or by speed (latency-based). Phones and DNS servers remember an answer for its <strong>TTL</strong>{" "}
            (use-by time). Some keep it longer. So keep the TTL short, 30–60 seconds, for addresses you may need to move.
          </li>
          <li>
            <strong>Anycast</strong>: many places announce the same IP address, using BGP (how networks tell each other routes). The internet takes each
            user to a nearby one. CDNs (shared copy servers) and public DNS services use it. When a failed site stops announcing, traffic moves without
            waiting for DNS memories to expire.
          </li>
          <li>
            <strong>Managed cloud balancers</strong> (AWS ALB and NLB, Google Cloud Load Balancing) are themselves many machines. If you set them up
            across zones (separate buildings), you get this backup without running it yourself.
          </li>
        </ul>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How long to notice a dead server with health checks?", back: "About check interval × failures needed.\nEvery 5 s with 3 failures: about 15 s." },
            { front: "How does plain hash balancing pick a server?", back: "hash(user IP or key) mod N, where N is the number of servers. Changing N moves most keys." },
            { front: "What does “power of two choices” do?", back: "Picks 2 servers at random and sends the request to the less busy one." },
            {
              front: "Why can a deep health check take the whole site down?",
              back: "If it tests a shared database and the database stops briefly, every server looks unhealthy at once. Failing open limits this.",
            },
            {
              front: "Why does least connections cope better with a slow server?",
              back: "Unfinished requests pile up on it, so its count grows and it is picked less. Round robin keeps giving it the same share.",
            },
            {
              front: "Do equal turns mean equal work?",
              back: "No. With jobs of 8, 1, 8, 1, 2 minutes sent A, B, A, B, A: counter A gets 18 minutes and B gets 2.",
            },
            {
              front: "Is a layer-4 balancer enough to spread gRPC requests?",
              back: "Usually not. It picks a server once per connection, and gRPC sends many requests on one connection. Use layer 7 or client-side balancing.",
            },
            {
              front: "Customers need 8, 1, 8, 1, 2 min, one per minute. Total wait at 2 counters?",
              back: "In turn: 0 + 0 + 6 + 0 + 12 = 18.\nGo to the counter with fewer people (tie: A): 0 + 0 + 0 + 5 + 6 = 11.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/scaling-basics", title: "Scaling basics", why: "Adding more servers only helps if something shares the work among them." },
            { href: "/system-design/consistent-hashing", title: "Consistent hashing", why: "Keeps users on the same server while servers come and go." },
            { href: "/system-design/reliability-monitoring", title: "Handling failures and monitoring", why: "A spare helps only if traffic moves to it." },
            { href: "/system-design/design-chat-app", title: "Case study: chat app", why: "Balancing lines that stay open for hours." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Jobs", body: "Share load, remove sick servers, unlock TLS, keep one address, update with no downtime." },
            { title: "Algorithms", body: "Round robin for equal servers. Least connections or power of two choices for uneven work or slow servers. Hashing for affinity." },
            { title: "Health checks", body: "Active checks plus passive watching. k failures to remove, m successes to return. Be careful with deep checks on shared parts." },
            { title: "L4 vs L7", body: "L4: connections, fast, any protocol. L7: single requests, routing by content, retries, canaries. gRPC needs L7 or client-side balancing." },
            { title: "No single point of failure", body: "Active–passive with a virtual IP and heartbeats, or active–active with DNS, ECMP or anycast. Time to notice ≈ interval × misses." },
            { title: "Global", body: "DNS (limited by TTL) or anycast sends users to a near, healthy region." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Besides spreading traffic, what does a load balancer do for you?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it hides broken servers and gives users one fixed address.
                </p>
                <p>
                  It finds and removes unhealthy servers, so servers can change freely behind that address. It can unlock TLS, so certificates sit in one
                  place and servers use less CPU. It drains servers, so you can update with no downtime. At layer 7 it can also route by path or header
                  (for canaries, which try a new version on a few users, or A/B tests). It can retry failed requests, enforce rate limits, add request IDs and
                  measurements, and soak up some abusive traffic.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "When does round robin perform badly, and what would you use instead?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it does badly when servers or jobs are not alike.
                </p>
                <p>
                  Servers of different size need weights. Jobs of very different length let one server collect several slow ones. A server can also turn
                  slow in a way health checks don&apos;t see, such as memory clean-up pauses or a noisy neighbour (another program on the same machine).
                  Least connections or power of two choices adapt, because unfinished requests pile up on the slow server and it stops being picked.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do health checks work, and how can they make an outage worse?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the balancer keeps asking each server if it is fine, and a badly set question can remove good servers.
                </p>
                <p>
                  It checks on a timer and changes a server’s state after k failures or m successes in a row. Checks that are too shallow keep a broken
                  server in use. Checks that are too deep (testing the database) can mark every server down when the database blips. That turns a partial
                  outage into a total one. Limits that are too tight cause flapping under load. This pushes traffic onto the others, which can then fail one
                  after another. Fixes: keep “is it alive?” (liveness) apart from “can it take work?” (readiness). Use passive checks. Cap the share of
                  servers that can be removed, and fail open when most look unhealthy.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Layer 4 or layer 7 for a gRPC microservice platform? Why?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> layer 7, because it spreads single requests, not whole connections.
                </p>
                <p>
                  gRPC runs over HTTP/2, which puts many requests on a few long connections. A layer-4 balancer picks a server once per connection. Load
                  sticks to the servers that got them, and new servers get nothing until clients reconnect. A layer-7 proxy (such as Envoy, or a service
                  mesh, which is a proxy next to every service) or client-side balancing spreads requests. It also adds retries, timeouts and outlier
                  detection. You can keep a layer-4 balancer at the outer edge for raw speed.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Our app needs sticky sessions. Is that a problem?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it can be, because a user’s data then lives on one server.
                </p>
                <p>
                  Sticky sessions (using a cookie, a small note in the browser, or an IP hash) keep a user on one server. If that server dies or is removed
                  to shrink the group, its users lose their sessions. Load also gets uneven: heavy users, or a whole office sharing one address (NAT), land
                  on one machine. Updates get slower, because you must wait for long sessions to drain. Prefer <strong>stateless</strong> servers, which
                  keep nothing about you. Store sessions in Redis (a fast shared store) or in a signed token. Use affinity only to speed things up, never to
                  make them correct. A WebSocket (a connection that stays open) is naturally sticky, so plan for reconnects with random, growing waits.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Design load balancing for a service with users on three continents.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> first send each user to a near region, then share the work inside that region.
                </p>
                <p>
                  <strong>Global layer:</strong> latency-based or geo DNS (or anycast) sends users to the nearest healthy region. A health check on each
                  region removes a failed one. With short TTLs, most clients move within about a minute.
                </p>
                <p>
                  <strong>Regional layer:</strong> a backed-up layer-4 tier (a managed NLB, or ECMP across several IPVS or Maglev machines) sits in front
                  of layer-7 proxies (Envoy or NGINX). Those unlock TLS and route by path to groups of servers, using least requests or power of two
                  choices. They retry with a limit (a retry budget) and remove outliers.
                </p>
                <p>
                  <strong>Trade-offs:</strong> each region needs spare capacity to take a neighbour’s traffic. Some users may be tied to a home region, if
                  data must stay there by law or if all writes must be seen the same everywhere (strong consistency).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Many load balancer instances each use least connections and the system still has hot spots. Why? What fixes it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they act on old or partial counts, so they rush to the same server.
                </p>
                <p>
                  Each balancer sees only its own connections, or sees the total late. When a server joins or becomes idle, many balancers decide at once
                  that it is least busy and flood it (herding). Then they all move away together. Power of two choices helps: each balancer picks two at
                  random and uses the less busy one. Choices spread out, and crowded servers are still avoided. In the textbook case (n requests, n servers,
                  fresh counts), the busiest server holds about ln ln n / ln 2, against ln n / ln ln n for pure random.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How would you use the load balancer to deploy a new version with zero downtime?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> move users off a server before you change it.
                </p>
                <p>
                  <strong>Rolling:</strong> take out one group of servers at a time. Mark them not ready, drain their requests and connections, install,
                  pass health checks, add them back. <strong>Blue/green:</strong> build a full second set of servers and switch the balancer to it at once.
                  Keep the old set, so you can switch back instantly. <strong>Canary:</strong> a layer-7 rule sends 1–5% of traffic (or users with a
                  certain header or cookie) to the new version. Compare errors and speed, then raise the share.
                </p>
                <p>
                  In all three, the app must handle SIGTERM (the “please stop” signal) cleanly. The readiness check must fail before shutdown begins.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
