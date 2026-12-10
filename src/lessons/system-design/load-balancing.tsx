import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ActivePassiveFailover, AlgorithmRace, L4vsL7, LoadBalancerPlayground } from "./widgets/load-balancing";

export default function LoadBalancing() {
  return (
    <>
      <Lead>
        <p>
          The load balancer is the front door of every horizontally scaled design, so interviewers probe it: which algorithm, how failures are
          detected, layer 4 or layer 7, and what happens when the balancer itself dies. After this page you can pick an algorithm for a given
          workload and defend it, explain health checks precisely, and draw a balancer setup with no single point of failure.
        </p>
      </Lead>

      <Section id="what-it-does" title="What a load balancer does" eyebrow="Basics">
        <p>
          Clients talk to one address. Behind it, the balancer picks a healthy backend for every new connection or request. That one decision gives
          you three things: <strong>capacity</strong> (add servers to serve more), <strong>availability</strong> (failed servers are taken out of
          rotation) and <strong>operability</strong> (drain a server, deploy, put it back, with no client noticing).
        </p>
        <LoadBalancerPlayground />
        <SubHeading>Health checks</SubHeading>
        <ul>
          <li>
            <strong>Active checks</strong>: the balancer polls each backend (e.g. <code>GET /healthz</code> every few seconds). A backend is marked
            unhealthy after <em>k</em> consecutive failures and healthy again after <em>m</em> successes; the two thresholds stop flapping.
          </li>
          <li>
            <strong>Passive checks</strong> (outlier detection): watch real traffic and eject a backend that returns too many errors or timeouts.
            This catches failures a ping misses.
          </li>
          <li>
            <strong>Shallow vs deep</strong>: a shallow check (&quot;the process answers&quot;) misses a broken dependency; a deep check (&quot;I
            can reach the database&quot;) can mark <em>every</em> server unhealthy when the shared database blips, taking the whole site down. Many
            balancers therefore fail open: if most backends look unhealthy, they keep sending traffic to all of them.
          </li>
          <li>
            <strong>Connection draining</strong>: before removing a server for a deploy, stop sending it new requests and let in-flight ones finish.
          </li>
        </ul>
        <QuickCheck
          question="Server 2 starts hitting long garbage-collection pauses. It still answers health checks, but each request now takes 4× longer. Which algorithm limits the damage best?"
          options={["Round robin", "Weighted round robin with equal weights", "Least connections", "IP hash"]}
          answer={2}
          explanation={
            <>
              Health checks don&apos;t remove a slow-but-alive server. Least connections notices that requests pile up on Server 2 (its in-flight
              count grows) and sends new work elsewhere. Round robin and IP hash keep giving it a fixed share regardless of how backed up it is.
              Power of two choices adapts nearly as well.
            </>
          }
        />
      </Section>

      <Section id="algorithms" title="Choosing an algorithm" eyebrow="Core">
        <CompareTable
          head={["Algorithm", "How it picks", "Needs", "Weak spot"]}
          rows={[
            ["Round robin", "Next server in turn", "Nothing", "Ignores slow servers and uneven request costs"],
            ["Weighted round robin", "Turns proportional to a static weight", "Weights (e.g. by instance size)", "Weights don't track live slowness"],
            ["Random", "Uniformly at random", "Nothing", "Random clumps: some servers briefly get far more"],
            ["Least connections", "Fewest in-flight requests (optionally ÷ weight)", "Live connection counts", "Global view; stale counts herd many balancers onto one server"],
            ["Power of two choices", "Sample 2 at random, take the less loaded", "Counts for 2 servers", "Slightly worse than ideal least-connections"],
            ["IP / key hash", "hash(client IP or key) mod N", "Nothing", "Heavy clients skew load; changing N remaps most clients"],
          ]}
        />
        <AlgorithmRace />
        <Callout kind="intuition" title="Why two random choices are so much better than one">
          <p>
            Throw <Tex>n</Tex> requests at <Tex>n</Tex> servers at random and the busiest server ends up with about{" "}
            <Tex>{String.raw`\ln n / \ln\ln n`}</Tex> of them. Pick two servers at random and use the less loaded one, and the maximum drops to
            about <Tex>{String.raw`\ln\ln n / \ln 2`}</Tex>: an exponential improvement from a single extra sample. It also avoids herding: many
            independent balancers using strict least-connections with slightly stale counts all pile onto the same idle server at once, while
            random sampling spreads them out.
          </p>
        </Callout>
        <p>
          Hash-based balancing is still useful when you <em>want</em> affinity: send all requests for one user or one cache key to the same server
          so its local cache stays warm. Plain <code>hash mod N</code> remaps almost every key when N changes; consistent hashing (next lessons)
          moves only about 1/N of them.
        </p>
        <CodeBlock
          title="Smooth weighted round robin (the algorithm nginx uses)"
          code={`def pick(servers):
    """servers: list of dicts with 'weight' and a running 'current' score."""
    total = 0
    best = None
    for s in servers:
        s["current"] += s["weight"]
        total += s["weight"]
        if best is None or s["current"] > best["current"]:
            best = s
    best["current"] -= total          # the winner pays for its turn
    return best

# weights 5, 1, 1 -> a a b a c a a   (spread out, not a a a a a b c)`}
          highlightLines={[10]}
        />
      </Section>

      <Section id="l4-l7" title="Layer 4 vs layer 7" eyebrow="Core">
        <p>
          A <strong>layer-4</strong> balancer works on TCP/UDP connections: it sees IP addresses and ports and forwards bytes without reading them.
          A <strong>layer-7</strong> balancer terminates the connection (and TLS), parses each HTTP request and can route on anything in it.
        </p>
        <L4vsL7 />
        <CompareTable
          head={["", "Layer 4 (transport)", "Layer 7 (application)"]}
          rows={[
            ["Sees", "IPs, ports, TCP flags", "Full HTTP: method, path, headers, cookies, body"],
            ["Balances", "Per connection", "Per request"],
            ["TLS", "Passed through (or terminated)", "Usually terminated at the balancer"],
            ["Can do", "Very high throughput, any TCP/UDP protocol", "Path/host routing, canaries, retries, header rewrite, auth, caching, rate limits"],
            ["Cost", "Very cheap per packet", "More CPU and memory per request"],
            ["Examples", "AWS NLB, Linux IPVS, Google Maglev", "NGINX, HAProxy, Envoy, AWS ALB"],
          ]}
        />
        <Callout kind="pitfall">
          <p>
            HTTP/2 and gRPC multiplex many requests over one long-lived connection. A layer-4 balancer balances <em>connections</em>, so one client
            can pin all its traffic to a single backend while others sit idle. Use a layer-7 (request-level) balancer or client-side balancing
            for gRPC.
          </p>
        </Callout>
      </Section>

      <Section id="no-spof" title="Making the balancer itself highly available" eyebrow="Advanced">
        <p>
          One load balancer in front of many servers just moves the single point of failure. The classic fix is a pair of balancers sharing a{" "}
          <strong>virtual IP</strong>: the active one owns it, the standby watches its heartbeats and takes the address over when they stop.
        </p>
        <ActivePassiveFailover />
        <ul>
          <li>
            <strong>Active–active</strong>: several balancers all serve traffic, spread by DNS (several A records), ECMP routing in the network, or
            anycast. No idle standby, and losing one only removes a share of capacity.
          </li>
          <li>
            <strong>Global load balancing (GSLB)</strong>: DNS answers with the closest healthy region (geo DNS, latency-based routing). Failover is
            limited by DNS TTLs and resolvers that cache longer than told, so keep TTLs short (30–60 s) for records you may need to move.
          </li>
          <li>
            <strong>Anycast</strong>: the same IP is announced via BGP from many locations; the internet routes each client to the nearest one.
            CDNs and public DNS resolvers use it, and it reroutes around a failed site without waiting for DNS caches.
          </li>
          <li>
            <strong>Managed cloud balancers</strong> (ALB, NLB, Google Cloud Load Balancing) are themselves distributed fleets, so you get this
            redundancy without running it.
          </li>
        </ul>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Jobs", body: "Spread load, remove unhealthy backends, terminate TLS, give clients one stable address, enable zero-downtime deploys." },
            { title: "Algorithms", body: "Round robin for identical servers; least connections or power-of-two for uneven requests or slow servers; hashing for affinity." },
            { title: "Health checks", body: "Active pings + passive outlier detection; k failures out, m successes in; beware deep checks on shared dependencies." },
            { title: "L4 vs L7", body: "L4: connections, fast, protocol-agnostic. L7: requests, content routing, retries, canaries. gRPC needs L7." },
            { title: "No SPOF", body: "Active–passive with a virtual IP and heartbeats, or active–active via DNS/ECMP/anycast. Detection time = interval × misses." },
            { title: "Global", body: "GSLB via DNS (TTL-limited) or anycast routes users to the nearest healthy region." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Besides spreading traffic, what does a load balancer do for you?",
            a: (
              <p>
                It detects and removes unhealthy servers, gives clients one stable address so servers can change freely, terminates TLS (one place
                for certificates, less CPU on backends), drains servers for zero-downtime deploys, and at layer 7 routes by path or header (canaries,
                A/B tests), retries failed requests, enforces rate limits, adds request IDs and metrics, and absorbs some abusive traffic before it
                reaches your servers.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "When does round robin perform badly, and what would you use instead?",
            a: (
              <p>
                When servers differ in capacity (use weights), when request costs vary widely (one server collects several expensive requests), or
                when one server becomes slow for reasons a health check doesn&apos;t see (GC pauses, a noisy neighbour). Least connections or power
                of two choices adapt because a backed-up server accumulates in-flight requests and stops being chosen.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do health checks work, and how can they make an outage worse?",
            a: (
              <p>
                The balancer probes each backend on an interval and flips its state after k consecutive failures or m successes. Failure modes:
                checks that are too shallow keep a broken server in rotation; checks that are too deep (testing the database) mark every server
                down when the database blips, turning a partial outage into a total one; thresholds that are too tight cause flapping under load,
                which pushes more traffic onto the survivors and can cascade. Mitigations: separate liveness from readiness, use passive outlier
                detection, cap the fraction of hosts that can be ejected, and fail open when most hosts look unhealthy.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Layer 4 or layer 7 for a gRPC microservice platform? Why?",
            a: (
              <p>
                Layer 7. gRPC runs over HTTP/2, which multiplexes many requests over a few long-lived connections; an L4 balancer picks a backend
                once per connection, so load sticks to whichever servers got the connections, and new servers receive nothing until clients
                reconnect. An L7 proxy (Envoy, a service mesh) or client-side balancing distributes individual requests and adds retries, timeouts
                and outlier detection. Keep an L4 balancer at the edge for raw throughput if needed.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Our app needs sticky sessions. Is that a problem?",
            a: (
              <p>
                Stickiness (via a cookie or IP hash) keeps a user on one server, which works until that server dies or is scaled in: its users lose
                their sessions. It also unbalances load (heavy users or a big NAT land on one box) and makes deploys slower because you must drain
                long sessions. Prefer stateless servers with sessions in Redis or a signed token. Keep affinity only as an optimization (cache
                locality), not for correctness; WebSockets are naturally sticky per connection, so plan for reconnects with jittered backoff.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Design load balancing for a service with users on three continents.",
            a: (
              <>
                <p>
                  <strong>Global layer:</strong> latency-based or geo DNS (or anycast) sends users to the nearest healthy region; health checks per
                  region withdraw a region on failure, with short TTLs so clients move within a minute.
                </p>
                <p>
                  <strong>Regional layer:</strong> a redundant L4 tier (managed NLB, or ECMP across several IPVS/Maglev nodes) in front of an L7
                  proxy fleet (Envoy/NGINX) that terminates TLS and routes by path to service pools, with least-request or power-of-two balancing,
                  retries with budgets, and outlier detection.
                </p>
                <p>
                  <strong>Trade-offs:</strong> keep enough spare capacity in each region to absorb a neighbour&apos;s traffic during failover; data
                  that must stay in a region (residency) or strongly consistent writes may pin some users to a home region.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Many load balancer instances each use least connections and the system still has hot spots. Why? What fixes it?",
            a: (
              <p>
                Each balancer only sees its own connections, or sees global counts with a delay. When a new server joins or one becomes idle, every
                balancer simultaneously decides it is the least loaded and floods it (the herd effect), then they all move away together. Power of
                two choices fixes this: each balancer samples two servers at random and picks the less loaded, so decisions are spread out while
                still avoiding overloaded servers, and the theory guarantees a maximum load of about ln ln n / ln 2 instead of ln n / ln ln n for pure
                random.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you use the load balancer to deploy a new version with zero downtime?",
            a: (
              <p>
                Rolling: take servers out one batch at a time (mark not-ready, drain in-flight requests and connections, deploy, pass health checks,
                re-add). Blue/green: bring up a full new pool and switch the balancer&apos;s target group at once, keeping the old pool for instant
                rollback. Canary: an L7 rule sends 1–5% of traffic (or users with a header/cookie) to the new version, compare error rates and
                latency, then ramp the weight up. In all cases, the app must handle SIGTERM gracefully and the readiness check must fail before
                shutdown begins.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
