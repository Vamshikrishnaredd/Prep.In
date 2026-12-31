import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DistributedLimiter, LeakyVsToken, TokenBucketLab, WindowAlgorithms } from "./widgets/rate-limiting";

/** A jar of 5 tokens: 1 drips in each minute, 1 leaves for each ride. */
function JarPicture() {
  const tokens = [
    [96, 116],
    [120, 116],
    [144, 116],
    [108, 93],
    [132, 93],
  ];
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A jar holding 5 tokens. One token drips in from above each minute, and one leaves below for each ride"
    >
      <path d="M70,52 L80,130 L160,130 L170,52" fill="#fffbeb" stroke="#d97706" strokeWidth={2.5} />
      {tokens.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={11} fill="#fbbf24" stroke="#d97706" strokeWidth={1.5} />
      ))}
      <circle cx={120} cy={20} r={9} fill="#fbbf24" stroke="#d97706" strokeWidth={1.5} />
      <line x1={120} y1={34} x2={120} y2={54} stroke="#d97706" strokeWidth={2} strokeDasharray="3 3" />
      <text x={136} y={24} fontSize={11} fill="#92400e">
        +1 a minute
      </text>
      <text x={176} y={72} fontSize={11} fill="#52525b">
        holds 5
      </text>
      <path d="M120,134 L120,150 M114,144 L120,151 L126,144" fill="none" stroke="#16a34a" strokeWidth={2.5} />
      <text x={120} y={168} fontSize={11} textAnchor="middle" fill="#15803d">
        1 token = 1 ride
      </text>
    </svg>
  );
}

export default function RateLimiting() {
  return (
    <>
      <Lead>
        <p>
          A ride at a fair is very popular. One child wants to go again and again. How does the owner stop one child from taking every seat? A few
          rides in a row should still be fine.
        </p>
        <p>
          Websites have the same problem with programs that call them too often. A <strong>rate limiter</strong> is the part that says “yes” or “not
          now” to each request. A request is one question sent to a server, the computer that answers.
        </p>
      </Lead>

      <BigIdea
        hook="A jar of tokens: each request takes one, and new ones drip in at a steady speed."
        because="A full jar lets a short burst through. After that, you can only go as fast as the drip."
      >
        <JarPicture />
      </BigIdea>

      <Section id="why" title="What a rate limiter is for" eyebrow="Basics">
        <p>
          It caps how many requests one <strong>client</strong> may make in some time. A client is whoever is asking: a user, an app or a computer.
          The cap does four jobs:
        </p>
        <ul>
          <li>It protects the service from abuse and accidents, such as a program stuck retrying, or a scraper (a program that copies pages).</li>
          <li>It keeps things fair between customers who share the service.</li>
          <li>It enforces paid plans.</li>
          <li>It controls cost, when each request makes you pay another company.</li>
        </ul>
        <p>
          Over the limit, the server answers <strong>HTTP 429 Too Many Requests</strong>. It should also send a <code>Retry-After</code> header. A
          header is a small note sent with the answer. This one says how long to wait, so polite clients stop hammering.
        </p>
        <StepsList
          items={[
            {
              title: "Who is limited",
              body: "Pick a key: the name you count under. Use the user id or API key (a client’s password-like id) if they signed in. Otherwise use the IP address, the client’s network address. Expensive actions, like login or search, get their own keys.",
            },
            {
              title: "What the rule is",
              body: "N requests per period. Often several rules apply at once: 10 per second and 1,000 per hour. Short bursts pass, but heavy use all day does not.",
            },
            {
              title: "What happens over the limit",
              body: "Most APIs (doors that programs use) reject with 429. Some put requests in a queue (a waiting line) and delay them. Some give a cheaper answer, such as a saved or partial one.",
            },
          ]}
        />
        <Callout kind="note" title="Going deeper: IP addresses">
          <p>
            Be careful with IP keys. Many people can share one address (this is called NAT). And with the newer IPv6 addresses, one user can have a
            huge number of them.
          </p>
        </Callout>
      </Section>

      <Section id="by-hand" title="A jar of tokens at a fair" eyebrow="Start here">
        <p>
          The owner keeps a jar for Asha. It holds at most <strong>5</strong> tokens. Every minute, the owner drops <strong>1</strong> token in, if
          there is room. A ride costs 1 token. The jar is full at the start.
        </p>
        <p>At minute 0, Asha rides 5 times in a row. At minute 1 she asks for 2 more rides. Then she goes away.</p>
        <QuickCheck
          kind="predict"
          question="Asha comes back at minute 10. 9 minutes have passed since her last visit. How many rides can she take right now?"
          options={["5", "9", "10", "1"]}
          answer={0}
          explanation="The jar only holds 5. Tokens that arrive when it is full are thrown away. The table below shows every step."
        />
        <CompareTable
          head={["Minute", "Jar before", "She asks", "She gets", "Jar after"]}
          rows={[
            ["0", "5", "5 rides", "5 yes", "0"],
            ["1", "1", "2 rides", "1 yes, 1 no", "0"],
            ["10", "5", "5 rides", "5 yes", "0"],
          ]}
        />
        <p>
          At minute 1 the owner can also say, “Come back in 1 minute.” That is when the next token drops. So short bursts are fine. Over a long
          time, she gets about 1 ride a minute.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The jar", "token bucket", ""],
            ["It holds at most 5", "capacity (the biggest burst)", "b"],
            ["1 new token a minute", "refill rate", "r"],
            ["The “no” answer", "429 Too Many Requests", ""],
            ["“Come back in 1 minute”", "Retry-After", ""],
          ]}
        />
        <Trap
          title="“9 minutes away means 9 rides saved up”"
          wrong="Tokens after 9 minutes = 0 + 9 = 9, so she gets 9 rides."
          right="Tokens = the smaller of 5 and 0 + 9 = 5. She gets 5 rides."
          why="The capacity is a ceiling. Without it, a client who was away all night could flood you in the morning."
        />
      </Section>

      <Section id="token-bucket" title="Token bucket" eyebrow="Core">
        <p>
          This jar is the most used method. Services such as AWS API Gateway and Stripe describe their limits this way. It has two settings. The rate{" "}
          <Tex>r</Tex> is how fast you may go for a long time. The capacity <Tex>b</Tex> is the biggest burst you allow.
        </p>
        <p>
          No one has to drop tokens in on a timer. You save two numbers per key: the tokens left, and the time you last looked. When a request
          arrives, you add the tokens that are due. This is called <strong>lazy refill</strong>.
        </p>
        <Formula
          label="Refill"
          tex={String.raw`\text{tokens now} = \min\big(b,\ \text{tokens before} + r \times \text{time passed}\big)`}
          where={[
            [String.raw`\min`, "take the smaller of the two"],
            [String.raw`b`, "capacity: the most the jar holds"],
            [String.raw`r`, "tokens added per unit of time"],
          ]}
        >
          <strong>In words:</strong> add what dripped in, but never go above the top. At minute 10: the smaller of 5 and 0 + 1 × 9 is 5.
        </Formula>
        <Formula
          label="The most a token bucket allows"
          tex={String.raw`\text{requests in any time span } T \le b + r\,T`}
          where={[
            [String.raw`T`, "the length of the time span"],
            [String.raw`\le`, "is at most"],
          ]}
        >
          <strong>In words:</strong> at most a full jar, plus what drips in. From minute 0 to minute 10 that is 5 + 1 × 10 = 15 rides. Asha got 11.
          The full jar threw away the other 4.
        </Formula>
        <p>
          Now try it with seconds instead of minutes. Press <strong>Play</strong> and watch the jar. Red bars are requests that got a 429.
        </p>
        <TokenBucketLab />
        <p>
          Here is the jar in Python, run on Asha&apos;s three visits. The clock is passed in, so we can jump to any minute. <code>lambda</code> makes
          a tiny function; this one returns the current minute.
        </p>
        <CodeBlock
          title="Lazy-refill token bucket (single process)"
          code={`import time

class TokenBucket:
    def __init__(self, rate: float, capacity: int, clock=time.monotonic):
        self.rate, self.capacity, self.clock = rate, capacity, clock
        self.tokens = capacity
        self.last = clock()

    def allow(self) -> bool:
        now = self.clock()
        self.tokens = min(self.capacity, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False            # caller returns HTTP 429 with Retry-After

minute = [0]                    # a fake clock that we set by hand
jar = TokenBucket(rate=1, capacity=5, clock=lambda: minute[0])
for m, asks in [(0, 5), (1, 2), (10, 5)]:
    minute[0] = m
    got = sum(jar.allow() for _ in range(asks))   # True counts as 1
    print(f"minute {m}: {got} of {asks}")`}
          highlightLines={[11]}
          output={`minute 0: 5 of 5
minute 1: 1 of 2
minute 10: 5 of 5`}
        />
        <p>
          <strong>In words:</strong> <code>allow</code> refills first (at minute 10, from 0 up to 5), then takes one token if there is one. Without
          a fake clock it reads real time, and <code>rate</code> means tokens per second.
        </p>
        <QuickCheck
          question="A token bucket has r = 10 tokens/s and b = 100. The client was idle for a minute and then sends as fast as it can. How many requests succeed in the first 2 seconds?"
          options={["20", "100", "About 120", "600"]}
          answer={2}
          explanation={
            <>
              After a minute idle the bucket is full: it stops at b = 100, not 600. The burst spends those 100 tokens at once. Refill adds another 10 ×
              2 = 20 in the two seconds. So about b + rT = 120 succeed. After that the client is held to 10 per second.
            </>
          }
        />
      </Section>

      <Section id="leaky-bucket" title="Leaky bucket: make the flow smooth" eyebrow="Core">
        <p>
          Picture a bucket with a small hole. You can pour water in quickly, but it drips out at one speed. If the bucket is full, extra water
          spills.
        </p>
        <p>
          Here the bucket is a queue of size <Tex>b</Tex>. First in is first out (FIFO). Requests leave at a steady <Tex>r</Tex> per second. A
          request that finds the queue full is dropped. This is the <strong>leaky bucket</strong>.
        </p>
        <CompareTable
          head={["", "Token bucket", "Leaky bucket"]}
          rows={[
            ["Its job", "Police: yes or no, at once", "Shape: line them up"],
            ["A burst", "Passes through", "Spread out over time"],
            ["The price", "Bursts reach the server", "Requests wait"],
          ]}
        />
        <p>
          Use the leaky bucket when the next service cannot take bursts at all. Examples are a partner with a strict per-second limit, or a company
          that sends your text messages. In the figure, pick “Bursty” and compare the orange and blue lines.
        </p>
        <LeakyVsToken />
        <Callout kind="note" title="Going deeper: two meanings of “leaky bucket”">
          <p>
            Some books use “leaky bucket” for a counter that rejects instead of queueing. It is called the “leaky bucket as a meter”, and matches the
            generic cell rate algorithm (GCRA). It allows the same traffic as a token bucket. Only the queue version smooths. Say which one you mean.
          </p>
        </Callout>
      </Section>

      <Section id="windows" title="Window counters and their edge problem" eyebrow="Core">
        <p>
          Another idea is to count: “at most 100 requests per minute”. The stretch of time you count in is the <strong>window</strong>. There are three
          ways to do it, from cheapest to most exact.
        </p>
        <ul>
          <li>
            <strong>Fixed window counter.</strong> Keep one number per key for each clock minute. It starts again at 0 with the next minute. In Redis (a
            very fast store in memory) you use <code>INCR</code> (add 1) and <code>EXPIRE</code> (delete later). Flaw: around the change of minute, a
            client can get up to <strong>2× the limit</strong> in one window length.
          </li>
          <li>
            <strong>Sliding window log.</strong> Write down the time of every accepted request. Drop times older than one window, then count the rest.
            It is exact. But a limit of 10,000 an hour can mean 10,000 saved times per user. In Redis this list is a sorted set.
          </li>
          <li>
            <strong>Sliding window counter.</strong> Keep two counts: this window and the one before. Count only part of the old one: the part the last
            60 seconds still cover. It is close, not exact, because it assumes the old requests were spread evenly.
          </li>
        </ul>
        <p>
          An example with a limit of 10 a minute. Last minute had 8 requests. This minute has 3, and you are 15 seconds into it. So ¾ of the last
          minute still counts.
        </p>
        <Formula
          label="Sliding window counter estimate"
          tex={String.raw`\hat n = n_{\text{prev}}\cdot\Big(1 - \frac{t - t_{\text{window start}}}{W}\Big) + n_{\text{curr}}, \qquad \text{allow if } \hat n + 1 \le L`}
          where={[
            [String.raw`\hat n`, "the estimate of requests in the last window length"],
            [String.raw`n_{\text{prev}}, n_{\text{curr}}`, "counts in the previous and current fixed windows"],
            [String.raw`t - t_{\text{window start}}`, "time passed in the current window"],
            [String.raw`W`, "window length"],
            [String.raw`L`, "limit per window"],
          ]}
        >
          <strong>In words:</strong> the estimate is 8 × ¾ + 3 = 9. One more makes 10, which is not above the limit, so it is allowed.
        </Formula>
        <p>
          The figure uses 5 requests per 10 seconds. Switch between the three methods, and watch the reading “Worst 10 s span”.
        </p>
        <WindowAlgorithms />
        <QuickCheck
          question="An API allows 100 requests per minute using a fixed window counter (windows start on the minute). What is the most a client can get through in any 60-second span?"
          options={["100", "150", "200", "Unlimited"]}
          answer={2}
          explanation={
            <>
              Send 100 at 12:00:59 (end of one window) and 100 more at 12:01:00 (start of the next). All pass: 200 within about one second. A sliding
              log allows at most 100 in any 60 s. The sliding window counter gets close to that with two numbers.
            </>
          }
        />
        <CompareTable
          head={["Algorithm", "Bursts", "Accuracy", "State per key", "Good for"]}
          rows={[
            ["Token bucket", "Up to b, then rate r", "Exact for its rule", "2 numbers", "API limits where short bursts are fine"],
            ["Leaky bucket (queue)", "Smoothed to r, delayed", "Exact", "A queue of up to b", "Protecting a service that can't take bursts"],
            ["Fixed window", "2× limit at the edge", "Approximate", "1 counter", "Simple quotas (per day, per month)"],
            ["Sliding log", "None beyond the limit", "Exact", "Up to L saved times", "Low limits that must be exact (logins)"],
            ["Sliding window counter", "Small", "Close estimate", "2 counters", "Busy APIs"],
          ]}
        />
      </Section>

      <Section id="distributed" title="Rate limiting across many servers" eyebrow="Advanced">
        <p>
          A big service has many servers. A <strong>load balancer</strong> at the front sends each request to one of them. So one client&apos;s
          requests land on different servers.
        </p>
        <QuickCheck
          kind="predict"
          question="The limit is 10 requests per window. Each of 3 servers counts on its own and allows 10. How many can one busy client get through per window?"
          options={["10", "About 13", "Up to 30", "About 3"]}
          answer={2}
          explanation="Each server sees only its own share and allows 10 of them, so 3 × 10 = 30. Try it in the figure below."
        />
        <Trap
          title="“a limit of 10 on every server is a limit of 10”"
          wrong="3 servers each allow 10, so the client gets 10."
          right="The client can get 30. Keep one shared count that all 3 servers use."
          why="Splitting it as 3 per server is not fair either. A busy server says no while the others still have room."
        />
        <p>
          The usual answer is a <strong>shared counter store</strong>, often Redis, placed close to the servers. In the figure, try all four choices
          and watch “Allowed this window”.
        </p>
        <DistributedLimiter />
        <SubHeading>Making the shared counter correct</SubHeading>
        <p>
          The last choice in the figure has a bug. Two servers both read 9. Both think “under 10”, and both write 10. One request was never counted.
          This is a <strong>race</strong> (a read, change, write race).
        </p>
        <p>
          The fix is to check and update in one step that nothing can cut into. That is called <strong>atomic</strong>. Redis <code>INCR</code> adds 1
          and returns the new number in one step. Here is the difference, with a plain dictionary standing in for Redis.
        </p>
        <CodeBlock
          title="GET then SET, compared with INCR"
          code={`store = {"asha": 9}          # 9 requests used, limit 10

def get_then_set():
    a = store["asha"]        # server A reads 9
    b = store["asha"]        # server B reads 9 too
    passed = 0
    for seen in (a, b):
        if seen < 10:
            store["asha"] = seen + 1
            passed += 1
    return passed

def incr():                  # stands for Redis INCR: add, then tell me
    store["asha"] += 1
    return store["asha"]

print("GET then SET:", get_then_set(), "passed, count =", store["asha"])
store["asha"] = 9
passed = sum(incr() <= 10 for _ in range(2))
print("INCR:", passed, "passed, count =", store["asha"])`}
          output={`GET then SET: 2 passed, count = 10
INCR: 1 passed, count = 11`}
        />
        <p>
          <strong>In words:</strong> with GET then SET, both get in and the count says 10, not 11. With INCR, one sees 10 and passes, the other sees
          11 and is refused. In real Python, <code>+=</code> is not atomic across threads; Redis <code>INCR</code> is.
        </p>
        <p>
          A token bucket needs more than one step. So you write it as a <strong>Lua script</strong>, a small program that Redis runs atomically. This
          one needs a Redis server. It refills, takes a token if it can, saves both numbers and sets an expiry.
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
        <p>
          <strong>In words:</strong> with rate 1, capacity 5, 0 tokens left and 9,000 ms passed, line 6 gives the smaller of 5 and 9. That is 5. One
          is taken and 4 are saved. The key is deleted after 5 seconds of silence, when the jar would be full again anyway.
        </p>
        <Callout kind="tip">
          <p>
            Take <code>now</code> from one clock, or use Redis&apos;s own <code>TIME</code>. Server clocks differ a little, and that can hand out free
            tokens. Put an expiry on every key, so quiet users cost no memory.
          </p>
        </Callout>
        <SubHeading>Where to put the limiter</SubHeading>
        <ul>
          <li>
            <strong>At the front door</strong> (edge, CDN or API gateway: the machines a request meets first). Bad traffic is dropped before it costs
            you anything. Good for limits per IP address or per API key.
          </li>
          <li>
            <strong>Inside the service.</strong> Needed when the limit depends on what you know there, such as the customer&apos;s plan or how costly
            the action is.
          </li>
          <li>
            <strong>In the client.</strong> A polite client slows down after a 429. This is good manners, never security.
          </li>
        </ul>
        <p>
          With huge traffic, even one trip to Redis per request is too slow. Then each server keeps a small jar of its own. Now and then it syncs with
          the central store, or borrows a batch of tokens from it. You lose a little accuracy and save the trip.
        </p>
        <Callout kind="pitfall" title="What if the limiter's store is down?">
          <p>
            Decide this early. <strong>Fail open</strong> means allow everything: the product works, but it is unprotected.{" "}
            <strong>Fail closed</strong> means reject everything: a Redis failure takes down the whole product. Most public APIs fail open, with a
            careful backup limit on each server. Login and payment often fail closed.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Token bucket refill rule?", back: "tokens = the smaller of b and (tokens before + r × time passed). Then 1 request takes 1 token." },
            { front: "Most requests a token bucket allows in time T?", back: "b + r × T: a full bucket, plus what drips in." },
            { front: "Sliding window counter estimate?", back: "previous count × (share of it still in the window) + current count." },
            { front: "Why is GET, compare, then SET unsafe?", back: "Two servers can read the same number and both pass. One count is lost. Use INCR or a Lua script." },
            {
              front: "Why use a leaky bucket queue for a strict partner?",
              back: "It sends at a steady rate, so no bursts reach them. The price is that requests wait, and a full queue drops them.",
            },
            { front: "“5 tokens, 1 a minute, away 9 minutes: 9 rides?”", back: "No, 5. The bucket never holds more than its capacity." },
            { front: "“Limit 10 on each of 3 servers means limit 10?”", back: "No. Up to 30. The servers need one shared count." },
            { front: "b = 5, r = 1 a minute. Empty now. Tokens after 3 minutes?", back: "The smaller of 5 and 0 + 3, so 3." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/load-balancing", title: "Load balancing", why: "It spreads one client over many servers, so they need a shared count." },
            { href: "/system-design/caching", title: "Caching", why: "The same fast memory stores, such as Redis, and expiry times." },
            { href: "/system-design/message-queues", title: "Message queues", why: "A leaky bucket is a queue emptied at a steady speed." },
            { href: "/system-design/capacity-estimation", title: "Capacity estimation", why: "How many keys, how much memory and how many machines a limiter needs." },
            { href: "/system-design/login-security", title: "Login and security", why: "Limits on password guesses protect accounts." },
          ]}
        />
        <p>
          New to <code>lambda</code> or passing a clock in? See{" "}
          <Link href="/python/functions-closures-decorators" className="text-indigo-700 underline">
            functions in Python
          </Link>
          .
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Token bucket", body: "Capacity b = biggest burst, refill r = long-run rate. At most b + rT requests in time T. Two numbers per key, lazy refill." },
            { title: "Leaky bucket", body: "A queue of size b, emptied at a steady r. Smooth output, some waiting, drops when full." },
            { title: "Fixed window", body: "One counter per key (INCR + EXPIRE). Allows up to 2× the limit around the window edge." },
            { title: "Sliding window", body: "Log: exact, but saves up to L times per key. Counter: previous × overlap + current, two numbers, an estimate." },
            { title: "Many servers", body: "One shared Redis count with atomic INCR or a Lua script. Separate counts multiply the limit, or split it unfairly." },
            { title: "Response", body: "HTTP 429 with Retry-After and quota headers. Choose fail open or fail closed for each kind of request." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What should an API return when a client exceeds its rate limit?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a 429 answer that says when to try again.
                </p>
                <p>
                  Send HTTP <strong>429 Too Many Requests</strong> with a <code>Retry-After</code> header (seconds, or a date). Many APIs also send
                  quota headers on every answer: <code>X-RateLimit-Limit</code>, <code>X-RateLimit-Remaining</code> and{" "}
                  <code>X-RateLimit-Reset</code>. These are a common habit, not an official standard. Clients can then slow down early. Do not use 503
                  (the server is unavailable) or 403 (you are not allowed at all).
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Token bucket vs leaky bucket: what is the difference?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a token bucket lets bursts through, and a leaky bucket smooths them out.
                </p>
                <p>
                  Both have a rate r and a size b. A token bucket admits a request at once while tokens remain. Bursts of up to b pass, and the
                  long-run rate is at most r. A leaky bucket (as a queue) releases requests no faster than r, so they wait. New ones are dropped when
                  the queue is full. Use a token bucket to limit your API&apos;s clients. Use a leaky bucket to protect a service that cannot take
                  bursts.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is the problem with a fixed window counter, and how do you fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a client can get twice the limit around the moment the counter restarts.
                </p>
                <p>
                  Send the full limit at the end of one window and again at the start of the next. One fix is a sliding window log. Store times in a
                  Redis sorted set, remove old ones with <code>ZREMRANGEBYSCORE</code>, and count with <code>ZCARD</code>. It is exact, but memory
                  grows with the limit. Another fix is a sliding window counter: two numbers, roughly right. Or switch to a token bucket.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Your limiter uses Redis GET, compares to the limit, then SET. Under load, clients exceed their limits. Why?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> two requests read the same old number, so both pass.
                </p>
                <p>
                  It is a read, change, write race. The writes overwrite each other, so the counter counts too few. Make it atomic. Use{" "}
                  <code>INCR</code>, compare the value it returns, and set <code>EXPIRE</code> when the key is created. Or put the whole method in a
                  Lua script. <code>WATCH</code> with <code>MULTI</code> also works: it cancels your write if the key changed, so you must retry.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How would you rate limit by IP address, and what can go wrong?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> count per address, but remember that addresses can be shared, changed or faked.
                </p>
                <p>
                  Take the IP from a source you trust: the connection itself, or the <code>X-Forwarded-For</code> entry added by your own load
                  balancer. Never trust the leftmost value, because the client can write anything there. Offices and mobile networks put many people
                  behind one address (NAT). So set IP limits generously, and use user ids or API keys for signed-in traffic. Attackers change IPs. With
                  IPv6, one host often has a whole /64 block of addresses, so limit the block too.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Design a rate limiter service for a public API with 10 million users and about 1 million requests per second at peak.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> token buckets in Redis, split over many machines, checked at the front door.
                </p>
                <p>
                  <strong>Ask first:</strong> limits per API key and per endpoint (one URL of the API), for example 100 a second with bursts and 10,000
                  a day. May a limit be exceeded a little? How exact must it be? How much delay is allowed (well under a millisecond)? What if the
                  limiter fails?
                </p>
                <p>
                  <strong>Estimate:</strong> 1M checks a second. One bucket is two numbers, about 100 bytes with its key. 10M keys × 100 bytes ≈ 1 GB,
                  so memory is fine. Speed is the problem. One Redis shard (one part of the data, on its own machine) does about 100k simple
                  operations a second. So plan 10 or more shards, split by key, plus copies (replicas).
                </p>
                <p>
                  <strong>Design:</strong> check at the API gateway. The rules live in a settings store, and each gateway keeps a copy. Each request
                  runs the Lua token-bucket script on the shard that owns its key. Use Redis time and an expiry on every key. Answer with 429,{" "}
                  <code>Retry-After</code> and the remaining quota.
                </p>
                <p>
                  <strong>Trade-offs:</strong> for very busy keys, keep a local bucket in each gateway and send the changes to Redis every few
                  milliseconds. A few extra requests slip in. With several regions, give each region its own limit, or copy counts between them later
                  and accept some overshoot. If Redis is down, fail open with a careful local limit, and raise an alert.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A partner's API accepts at most 50 requests per second from you, and bursts get you banned. Many of your workers call it. How do you comply?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> line the calls up in one queue and send them at a steady speed.
                </p>
                <p>
                  This is shaping, not policing: delay requests, do not reject them. One sender takes from the queue. If it fails, another takes over.
                  Or the workers ask a shared Redis schedule for a time slot before each call. Aim below the limit, say 45 a second (one every 22 ms),
                  because clocks and networks wobble. If the partner still sends 429, retry after longer and longer waits, with a little randomness
                  (exponential backoff with jitter). Alert when the oldest job gets old. If work keeps arriving faster than you send, the queue grows
                  without end.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
