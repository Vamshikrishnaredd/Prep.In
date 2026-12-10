import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { EdgeCases, Estimator, KeyGenExplorer, RequestPath } from "./widgets/design-url-shortener";

const BASE62 = `ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"

def encode(n: int) -> str:
    if n == 0:
        return ALPHABET[0]
    out = []
    while n > 0:
        n, r = divmod(n, 62)
        out.append(ALPHABET[r])
    return "".join(reversed(out))

def decode(s: str) -> int:
    n = 0
    for ch in s:
        n = n * 62 + ALPHABET.index(ch)
    return n

assert encode(125) == "21"          # 2*62 + 1
assert decode(encode(10**12)) == 10**12`;

export default function Lesson() {
  return (
    <>
      <Lead>
        &quot;Design a URL shortener&quot; is the classic system-design warm-up because every decision is small and every decision has a trade-off. Treat it as a template for any interview answer:
        pin down requirements, do the arithmetic, sketch the API and data, then scale the one part that hurts. Below you will build each piece yourself.
      </Lead>

      <Section id="requirements" title="Requirements and scope" eyebrow="Start here">
        <p>Spend the first two minutes asking questions. The answers set every number later.</p>
        <CompareTable
          head={["Functional", "Non-functional"]}
          rows={[
            ["Create a short link for a long URL", "Redirect latency: tens of ms at p99"],
            ["Open a short link and get redirected", "Availability beats consistency on reads (a dead link is the worst outcome)"],
            ["Optional custom alias, optional expiry", "Reads vastly outnumber writes (assume 100:1)"],
            ["Click analytics (counts, referrers)", "Codes must be short, unique and hard to guess"],
          ]}
        />
        <Callout kind="tip" title="Say what is out of scope">
          User accounts, link editing and a rich analytics UI can be one sentence each. Naming them shows you chose the boundary on purpose.
        </Callout>
      </Section>

      <Section id="estimates" title="Back-of-envelope estimates" eyebrow="Numbers first">
        <p>
          Interviewers want to see that you size the system before designing it. Move the sliders to change the assumptions and watch which numbers move: reads dominate traffic, storage grows
          linearly with retention, and the code length depends only on the <em>total</em> number of links.
        </p>
        <Estimator />
        <Formula
          tex={String.raw`k = \lceil \log_{62} N \rceil, \qquad \text{reads/s} = \frac{N_{\text{day}}}{86400}\times \text{ratio}`}
          label="Two formulas worth memorising"
          where={[
            ["N", "total URLs ever created"],
            ["k", "characters needed in the code"],
            [String.raw`N_{\text{day}}`, "new URLs per day"],
          ]}
        />
        <p>
          Why 62? It is 26 lowercase + 26 uppercase + 10 digits, all URL-safe with no escaping. Seven characters give <Tex>{String.raw`62^7 \approx 3.5\times 10^{12}`}</Tex> codes, enough for
          a hundred million links a day for nearly a century.
        </p>
        <QuickCheck
          question="You expect 2 billion total URLs over the product's life. What is the minimum base62 code length?"
          options={["5", "6", "7", "8"]}
          answer={1}
          explanation="62^5 is about 9.2e8, below 2e9, so five characters are not enough. 62^6 is about 5.7e10, which comfortably exceeds 2e9, so six characters suffice (the smallest k with 62^k >= N)."
        />
      </Section>

      <Section id="api-data" title="API and data model" eyebrow="Contract">
        <StepsList
          items={[
            { title: "POST /v1/urls", body: "Body: long_url, optional custom_alias, optional expires_at. Returns 201 with the short URL. Reject bad schemes (only http and https) and enforce an auth or API key for rate limiting." },
            { title: "GET /{code}", body: "Looks up the code and answers 301 or 302 with a Location header. 404 if unknown, 410 if expired." },
            { title: "DELETE /v1/urls/{code}", body: "Owner only. Remove the row, then invalidate the cache entry." },
          ]}
        />
        <p>
          The data model is one table, and the point to make is that the access pattern is a pure key-value lookup: no joins, no range scans. That is why a sharded key-value or wide-column store, or a
          sharded relational database, all work.
        </p>
        <CodeBlock
          lang="sql"
          title="urls"
          code={`CREATE TABLE urls (
  code        VARCHAR(16) PRIMARY KEY,   -- the short key, unique index
  long_url    TEXT        NOT NULL,
  user_id     BIGINT,
  created_at  TIMESTAMP   NOT NULL,
  expires_at  TIMESTAMP                  -- NULL = never
);`}
        />
      </Section>

      <Section id="keygen" title="Generating the short code" eyebrow="The core decision">
        <p>
          There are three standard answers and an interviewer will push on each one. Try all three below: encode a number by hand, see how quickly a truncated hash collides, then hand out id ranges to
          app servers.
        </p>
        <KeyGenExplorer />
        <CodeBlock lang="python" title="base62.py" code={BASE62} />
        <Callout kind="pitfall" title="Sequential codes are public information">
          If code 2 follows code 1, anyone can walk the whole space and also read your growth rate. Pass the id through a bijection on the key space (multiply by a constant coprime to 62^k and add an
          offset, or use a Feistel network) so codes look random but stay collision-free.
        </Callout>
        <QuickCheck
          question="Why does hash-and-truncate need a retry loop even though the hash itself is deterministic?"
          options={[
            "Hashes are not deterministic across servers",
            "Truncating to k characters maps many long URLs onto the same code, so two different URLs can collide",
            "Base62 cannot represent hash output",
            "The hash must be recomputed on every read",
          ]}
          answer={1}
          explanation="Determinism makes the same URL give the same code, which is a feature. The problem is the many-to-one truncation: by the birthday bound a first collision appears after roughly 1.18 times the square root of the space."
        />
      </Section>

      <Section id="design" title="High-level design and scaling" eyebrow="Putting it together">
        <p>
          Start with the simplest picture, then add one component at a time, and say what each one buys. Flip the toggles and fire requests: the path changes, and so does what the database sees. The
          deeper ideas live in the lessons on <Link href="/system-design/caching" className="underline">caching</Link>, <Link href="/system-design/replication-sharding" className="underline">replication and sharding</Link> and{" "}
          <Link href="/system-design/consistent-hashing" className="underline">consistent hashing</Link>.
        </p>
        <RequestPath />
        <CompareTable
          head={["Component", "Why it is there", "What it costs"]}
          rows={[
            ["Cache (cache-aside)", "A hot 20% of codes serve most reads. Hits skip the database entirely.", "Stale entries after delete or expiry; needs invalidation and a TTL."],
            ["Read replicas", "Reads outnumber writes, so scale them out horizontally.", "Replication lag: a link may 404 for a moment after creation."],
            ["Sharding by code", "One machine cannot hold the data or the write load forever.", "Cross-shard queries are impossible; resharding needs consistent hashing."],
            ["Stateless app tier", "Any server can serve any request, so the load balancer can add or remove them freely.", "Needs the key-range service for unique ids."],
          ]}
        />
        <Callout kind="intuition" title="301 or 302?">
          A 301 lets browsers and CDNs remember the redirect, which cuts load and latency. But repeat clicks then never reach you, so analytics undercounts. A 302 keeps every click visible at the cost of
          traffic. If analytics matter (they usually do), choose 302, or 301 with a short <span className="font-mono">Cache-Control: max-age</span>.
        </Callout>
        <Callout kind="note" title="Sharding by key">
          Hash the short code to pick a shard. Because lookups are always by code, every read and write touches exactly one shard. Use consistent hashing so adding a shard moves only a fraction of keys.
        </Callout>
      </Section>

      <Section id="extras" title="Hot keys, aliases, expiry, analytics and abuse" eyebrow="Beyond the basics">
        <EdgeCases />
        <KeyIdeasExtras />
        <p>
          Abuse is real: shorteners hide phishing. Rate-limit creation per user and IP (see <Link href="/system-design/rate-limiting" className="underline">rate limiting</Link>), scan destinations against a
          blocklist asynchronously, and keep a kill switch that deletes a code and purges every cache.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Size it first", body: "writes/s = new per day / 86,400; reads/s = writes x ratio; total = per day x 365 x years; code length k = ceil(log62 N). Seven characters last essentially forever." },
            { title: "Pick a key strategy on purpose", body: "Counter: simple, guessable. Hash: stateless but collides (birthday bound). Range service: no collisions, one coordinator touch per range. Scramble ids to hide order." },
            { title: "Read path dominates", body: "Cache-aside in front of replicas; the hot 20% of codes serve most traffic. Writes go to the primary of the owning shard." },
            { title: "Scale the lookup, not joins", body: "Pure key-value access means you can shard by hash(code) with consistent hashing and never query across shards." },
            { title: "301 versus 302", body: "301 is cheaper but hides repeat clicks from analytics; 302 keeps every click visible. Pick by whether you sell analytics." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "How many characters do you need for 100 million new URLs a day over 10 years?", a: "Total is 1e8 x 365 x 10 = 3.65e11. 62^6 is 5.7e10 (too small) and 62^7 is 3.5e12 (enough), so 7 characters." },
          { level: "Easy", q: "Why base62 and not base64?", a: "Base64 includes + and / (and = padding), which are reserved in URLs and need escaping. The 62 alphanumerics are always safe." },
          { level: "Medium", q: "Compare hashing the URL against a counter for generating codes.", a: "Hashing is stateless and dedupes identical URLs but truncation causes collisions, so every write needs a unique-index check and a salted retry. A counter never collides and gives the shortest codes, but needs a coordinator and exposes sequential, guessable codes unless scrambled." },
          { level: "Medium", q: "How do multiple app servers get unique ids without a database round trip per write?", a: "A range service (ZooKeeper, a counter row, or a key DB) leases blocks of ids, such as 1,000 at a time. Each server hands them out from memory and returns for another block when empty. A crash wastes the rest of a block, which is harmless in a space of trillions." },
          { level: "Hard", q: "A link goes viral and one cache shard melts. What do you do?", a: "All requests for one key hash to one node, so more shards do not help. Replicate hot keys across several cache nodes (random pick on read), add a 1-second in-process cache on app servers, and serve from the CDN with a short max-age if a 301 is acceptable." },
          { level: "Hard", q: "How would you choose between 301 and 302, and what changes if you need exact click counts?", a: "301 is cacheable forever so the browser never returns; analytics misses those clicks. For exact counts use 302 (or 301 with a small max-age) and record clicks asynchronously: append to a queue or log from the redirect handler, aggregate in a stream job, and keep the redirect path free of synchronous writes." },
        ]}
      />
    </>
  );
}

function KeyIdeasExtras() {
  return (
    <ul className="my-3 list-disc space-y-1 pl-5 text-[15px] text-zinc-700">
      <li><b>Analytics:</b> never write counters on the redirect path. Emit an event (code, time, referrer, user agent) to a queue and aggregate asynchronously.</li>
      <li><b>Custom aliases:</b> insert with the same unique index as generated codes and map a conflict to 409. Reserve system routes.</li>
      <li><b>Expiry:</b> lazy check on read, background sweeper for storage, and cache TTL no longer than the remaining lifetime.</li>
    </ul>
  );
}
