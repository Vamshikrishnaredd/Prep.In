import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DistributedLimiter, LeakyVsToken, TokenBucketLab, WindowAlgorithms } from "./widgets/rate-limiting";

export default function RateLimiting() {
  return (
    <>
      <Lead>
        <p>
          &quot;Design a rate limiter&quot; is one of the most common system design questions, and rate limits show up inside almost every other
          design (APIs, notification senders, crawlers, login endpoints). You need to know the four classic algorithms by their behavior, not just
          their names: which allow bursts, which smooth traffic, which can be fooled at window edges, and what each costs in memory. Then you need to
          make one work across a fleet of servers.
        </p>
      </Lead>

      <Section id="why" title="What a rate limiter is for" eyebrow="Basics">
        <p>
          A rate limiter caps how many requests a client (user, API key, IP address, tenant) may make in some period. It protects a service from
          abuse and accidental overload (a retry loop gone wrong, a scraper), keeps usage fair between tenants, enforces paid tiers, and controls cost
          when each request calls a paid upstream. When a client is over its limit the server answers{" "}
          <strong>HTTP 429 Too Many Requests</strong>, ideally with a <code>Retry-After</code> header so well-behaved clients back off instead of
          hammering.
        </p>
        <StepsList
          items={[
            { title: "Who is limited", body: "Pick the key: user id or API key for authenticated traffic, IP address (careful with NAT and IPv6) for anonymous traffic, plus per-endpoint keys for expensive routes like login or search." },
            { title: "What the rule is", body: "N requests per period, often several at once: 10 per second and 1,000 per hour for the same key, to allow short bursts but cap sustained use." },
            { title: "What happens over the limit", body: "Reject with 429 (most APIs), queue and delay (smoothing outgoing traffic to a partner), or degrade (serve cached or partial results)." },
          ]}
        />
      </Section>

      <Section id="token-bucket" title="Token bucket" eyebrow="Core">
        <p>
          The most widely used algorithm (AWS API Gateway, Stripe and many others describe their limits this way). A bucket holds up to{" "}
          <Tex>b</Tex> tokens and refills at <Tex>r</Tex> tokens per second. Each request removes one token; if none is left, the request is
          rejected. Two parameters, two meanings: <Tex>r</Tex> is the sustained rate, <Tex>b</Tex> is the largest burst you tolerate.
        </p>
        <Formula
          label="What a token bucket allows"
          tex={String.raw`\text{tokens}(t) = \min\!\big(b,\ \text{tokens}(t_{\text{last}}) + r\,(t - t_{\text{last}})\big), \qquad \text{requests in any interval of length } T \le b + r\,T`}
        >
          The state is just two numbers per key (token count and last-refill time), and the refill can be computed lazily when a request arrives, so
          no background timer is needed.
        </Formula>
        <TokenBucketLab />
        <CodeBlock
          title="Lazy-refill token bucket (single process)"
          code={`import time

class TokenBucket:
    def __init__(self, rate: float, capacity: int):
        self.rate, self.capacity = rate, capacity
        self.tokens = capacity
        self.last = time.monotonic()

    def allow(self) -> bool:
        now = time.monotonic()
        self.tokens = min(self.capacity, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False            # caller returns HTTP 429 with Retry-After`}
          highlightLines={[10]}
        />
        <QuickCheck
          question="A token bucket has r = 10 tokens/s and b = 100. The client was idle for a minute and then sends as fast as it can. How many requests succeed in the first 2 seconds?"
          options={["20", "100", "About 120", "600"]}
          answer={2}
          explanation={
            <>
              After a minute idle the bucket is full (capped at b = 100, not 600). The burst spends those 100 tokens immediately, and refill adds
              another 10 × 2 = 20 during the two seconds: about b + rT = 120. After that the client is held to 10 per second.
            </>
          }
        />
      </Section>

      <Section id="leaky-bucket" title="Leaky bucket: shaping instead of policing" eyebrow="Core">
        <p>
          The leaky bucket is a FIFO queue of size <Tex>b</Tex> drained at a constant <Tex>r</Tex> per second; arrivals that find it full are
          dropped. Where the token bucket <em>polices</em> (decides yes or no immediately, keeping bursts), the leaky bucket <em>shapes</em>: the output
          is perfectly smooth, at the price of queueing delay. Use it when the downstream cannot take bursts at all, for example a partner API with a
          strict per-second quota, or an SMS provider.
        </p>
        <LeakyVsToken />
        <Callout kind="note">
          <p>
            Some texts use &quot;leaky bucket&quot; for a meter that rejects instead of queueing (the &quot;leaky bucket as a meter&quot;, equivalent to
            the generic cell rate algorithm, GCRA). As a meter it behaves exactly like a token bucket; the queueing version is the one that shapes.
            Say which one you mean.
          </p>
        </Callout>
      </Section>

      <Section id="windows" title="Window counters and their edge problem" eyebrow="Core">
        <p>Counting requests per time window is the other family. Three variants, from cheapest to most exact:</p>
        <ul>
          <li>
            <strong>Fixed window counter.</strong> One counter per key per clock-aligned window (e.g. per minute), reset when the window changes. One
            integer of state; the classic Redis recipe is <code>INCR</code> plus <code>EXPIRE</code>. Flaw: bursts straddling a boundary get up to{" "}
            <strong>2× the limit</strong> in one window length.
          </li>
          <li>
            <strong>Sliding window log.</strong> Store the timestamp of every accepted request (a Redis sorted set), drop entries older than the window,
            and count the rest. Exact, but memory is O(limit) per key: 10,000 requests per hour means up to 10,000 timestamps per user.
          </li>
          <li>
            <strong>Sliding window counter.</strong> Keep the current and previous fixed-window counts and weight the previous one by how much of it
            still overlaps the sliding window. Two integers per key and a close approximation (it assumes the previous window&apos;s requests were
            spread evenly).
          </li>
        </ul>
        <Formula
          label="Sliding window counter estimate"
          tex={String.raw`\hat n = n_{\text{prev}}\cdot\Big(1 - \frac{t - t_{\text{window start}}}{W}\Big) + n_{\text{curr}}, \qquad \text{allow if } \hat n + 1 \le L`}
          where={[
            [String.raw`n_{\text{prev}}, n_{\text{curr}}`, "counts in the previous and current fixed windows"],
            [String.raw`W`, "window length"],
            [String.raw`L`, "limit per window"],
            [String.raw`t`, "current time"],
          ]}
        />
        <WindowAlgorithms />
        <QuickCheck
          question="An API allows 100 requests per minute using a fixed window counter (windows start on the minute). What is the most a client can get through in any 60-second span?"
          options={["100", "150", "200", "Unlimited"]}
          answer={2}
          explanation={
            <>
              100 requests at 12:00:59 (end of one window) and 100 more at 12:01:00 (start of the next) all pass: 200 within about one second. A sliding
              log caps any 60 s span at exactly 100; the sliding window counter gets close to that with two counters.
            </>
          }
        />
        <CompareTable
          head={["Algorithm", "Bursts", "Accuracy", "State per key", "Good for"]}
          rows={[
            ["Token bucket", "Up to b, then rate r", "Exact for its rule", "2 numbers", "API limits that tolerate short bursts"],
            ["Leaky bucket (queue)", "Smoothed to r, delayed", "Exact", "A queue of up to b", "Protecting a downstream that can't take bursts"],
            ["Fixed window", "2× limit at the edge", "Approximate", "1 counter", "Simple quotas (per day, per month)"],
            ["Sliding log", "None beyond the limit", "Exact", "O(limit) timestamps", "Low limits where precision matters (logins)"],
            ["Sliding window counter", "Small", "Close approximation", "2 counters", "High-volume API limits"],
          ]}
        />
      </Section>

      <Section id="distributed" title="Rate limiting a fleet" eyebrow="Advanced">
        <p>
          A limiter inside one process is easy. Behind a load balancer, a client&apos;s requests land on many servers, so per-server counters either
          multiply the limit by the number of servers or, if you divide it, become unfair when routing is uneven. The standard answer is a{" "}
          <strong>shared counter store</strong>, usually Redis, close to the API servers.
        </p>
        <DistributedLimiter />
        <SubHeading>Making the shared counter correct</SubHeading>
        <p>
          The race in the last mode is a read-modify-write bug: two servers read 9, both decide &quot;under 10&quot;, both write 10. Fix it by making
          the check and the update a single atomic operation: <code>INCR</code> returns the new value, or a Lua script runs the whole token-bucket
          update atomically inside Redis.
        </p>
        <CodeBlock
          lang="text"
          title="Token bucket as a Redis Lua script (runs atomically)"
          code={`-- KEYS[1] = bucket key   ARGV = rate, capacity, now_ms
local rate, cap, now = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
local s = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(s[1]) or cap
local ts = tonumber(s[2]) or now
tokens = math.min(cap, tokens + (now - ts) / 1000 * rate)
local allowed = tokens >= 1
if allowed then tokens = tokens - 1 end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('PEXPIRE', KEYS[1], math.ceil(cap / rate * 1000))
return allowed and 1 or 0`}
          highlightLines={[6, 7, 8]}
        />
        <Callout kind="tip">
          <p>
            Pass <code>now</code> from one clock (or use Redis&apos;s own <code>TIME</code>) rather than each server&apos;s wall clock, so skew between
            servers doesn&apos;t mint free tokens. And set an expiry on every key: idle users should cost no memory.
          </p>
        </Callout>
        <SubHeading>Where to put the limiter</SubHeading>
        <ul>
          <li>
            <strong>Edge / CDN / API gateway:</strong> drops abusive traffic before it costs you anything; ideal for per-IP and per-API-key limits.
          </li>
          <li>
            <strong>Inside the service:</strong> needed for limits that depend on business context (per tenant plan, per expensive operation).
          </li>
          <li>
            <strong>Client side:</strong> a courtesy (SDKs that back off on 429), never a security control.
          </li>
        </ul>
        <p>
          At very high request rates even one Redis round trip per request is too much. Hybrids keep a local token bucket per server and periodically
          sync usage with the central store (or lease batches of tokens from it), trading a little accuracy for no per-request network hop.
        </p>
        <Callout kind="pitfall">
          <p>
            Decide what happens when the limiter&apos;s store is down. <strong>Fail open</strong> (allow everything) keeps the product working but drops
            protection; <strong>fail closed</strong> (reject everything) turns a Redis outage into a full outage. Most public APIs fail open with a
            conservative local fallback limit; login and payment endpoints often fail closed.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Token bucket", body: "Capacity b = burst, refill r = sustained rate; at most b + rT requests in any span T. Two numbers per key, lazy refill." },
            { title: "Leaky bucket", body: "Queue drained at exactly r: smooth output, added delay, drops when the queue (size b) is full." },
            { title: "Fixed window", body: "One INCR + EXPIRE per key; allows up to 2× the limit across a window boundary." },
            { title: "Sliding window", body: "Log: exact, O(limit) memory. Counter: prev × overlap + curr, two integers, approximate." },
            { title: "Distributed", body: "Shared Redis counter with atomic INCR or a Lua script; per-server counters multiply or unfairly split the limit." },
            { title: "Response", body: "HTTP 429 with Retry-After and remaining-quota headers; decide fail-open vs fail-closed per endpoint." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What should an API return when a client exceeds its rate limit?",
            a: (
              <p>
                HTTP <strong>429 Too Many Requests</strong> with a <code>Retry-After</code> header (seconds, or an HTTP date) telling the client when to try
                again. Most APIs also return quota headers on every response, such as <code>X-RateLimit-Limit</code>,{" "}
                <code>X-RateLimit-Remaining</code> and <code>X-RateLimit-Reset</code>, so clients can slow down before hitting the wall. Not 503, which
                means the server itself is unavailable, and not 403, which means the client is not allowed at all.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Token bucket vs leaky bucket: what is the difference?",
            a: (
              <p>
                Both have a rate r and a size b. A token bucket admits requests immediately while tokens remain, so bursts of up to b pass through and
                the long-run rate is r. A leaky bucket (as a queue) releases requests at exactly r, so bursts are smoothed into a steady stream at the
                cost of delay, and arrivals are dropped when the queue is full. Use a token bucket to limit clients of your API; use a leaky bucket to
                protect a downstream that cannot accept bursts.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is the problem with a fixed window counter, and how do you fix it?",
            a: (
              <p>
                Counters reset at window boundaries, so a client can send the full limit at the end of one window and again at the start of the next:
                2× the limit within one window length. Fixes: a sliding window log (store timestamps in a Redis sorted set, trim with{" "}
                <code>ZREMRANGEBYSCORE</code>, count with <code>ZCARD</code>; exact but memory grows with the limit) or a sliding window counter
                (weight the previous window&apos;s count by the remaining overlap; two integers, approximately right), or switch to a token bucket.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your limiter uses Redis GET, compares to the limit, then SET. Under load, clients exceed their limits. Why?",
            a: (
              <p>
                It&apos;s a read-modify-write race: concurrent requests on different servers read the same count, all pass the check, and their writes
                overwrite each other, so increments are lost and the counter under-counts. Make it atomic: use <code>INCR</code> (returns the new value,
                then compare) with <code>EXPIRE</code> set when the key is created, or put the whole algorithm in a Lua script, which Redis executes
                atomically. Optimistic transactions (<code>WATCH</code>/<code>MULTI</code>) also work but retry under contention.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you rate limit by IP address, and what can go wrong?",
            a: (
              <p>
                Key the counter on the client IP taken from a trusted source: the connection address, or the <code>X-Forwarded-For</code> entry added
                by your own load balancer (never the client-supplied leftmost value, which is spoofable). Problems: many users share one IP behind
                corporate NAT or carrier-grade NAT, so set IP limits generously and prefer API keys or user ids for authenticated traffic; attackers
                rotate IPs, and with IPv6 a single host can own a /64, so limit by prefix as well.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Design a rate limiter service for a public API with 10 million users and about 1 million requests per second at peak.",
            a: (
              <>
                <p>
                  <strong>Clarify:</strong> limits per API key and per endpoint (e.g. 100/s with bursts, 10,000/day), hard vs soft limits, required
                  accuracy, latency budget (the limiter must add well under a millisecond), and behavior when the limiter fails.
                </p>
                <p>
                  <strong>Estimate:</strong> 1M checks/s. A token bucket needs two numbers per key, roughly 100 bytes with key and overhead, so 10M keys ≈
                  1 GB: fits in memory, sharded across a Redis cluster by key for throughput (each shard handles on the order of 100k simple ops/s, so
                  plan for 10+ shards plus replicas).
                </p>
                <p>
                  <strong>Design:</strong> enforce at the API gateway. Rules live in a config store and are cached in each gateway. Each request runs an
                  atomic Lua token-bucket script on the shard that owns the key, with Redis time as the clock and a TTL on every key. Responses carry 429
                  plus <code>Retry-After</code> and remaining-quota headers.
                </p>
                <p>
                  <strong>Deep dive and trade-offs:</strong> to cut the per-request hop for hot keys, keep a local bucket per gateway and sync deltas to
                  Redis every few milliseconds (slight over-admission). Multi-region: per-region limits or asynchronous replication of counts, accepting
                  temporary overshoot. If Redis is unavailable, fail open with a conservative local limit, and alert.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A partner's API accepts at most 50 requests per second from you, and bursts get you banned. Many of your workers call it. How do you comply?",
            a: (
              <p>
                This is shaping, not policing: requests must be delayed, not rejected. Put the calls behind a queue and drain it at a controlled rate: a
                single dispatcher (or a leader-elected one) releasing a request every 20 ms, or a distributed leaky bucket where workers take a slot from a
                shared Redis-based scheduler before calling. Leave headroom (target ~45/s) for clock and network jitter, retry 429s from the partner with
                exponential backoff and jitter, and alert when the queue&apos;s age grows, because a steady input above 50/s can never be satisfied.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
