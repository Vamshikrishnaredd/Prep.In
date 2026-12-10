import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CacheAsideFlow, EvictionStepper, HitRateCurve, StampedeSim, WriteStrategies } from "./widgets/caching";

export default function Caching() {
  return (
    <>
      <Lead>
        <p>
          A cache is the cheapest performance win in system design and shows up in nearly every interview answer, so interviewers dig past
          &quot;add Redis&quot;: what hit rate will you get, what gets evicted, how do writes stay consistent, and what happens when a hot key
          expires. This page builds each of those answers with a live cache you can poke.
        </p>
      </Lead>

      <Section id="cache-aside" title="Hits, misses and the cache-aside pattern" eyebrow="Basics">
        <p>
          A cache keeps a copy of hot data somewhere faster (memory, closer to the user) than its source of truth. The most common pattern is{" "}
          <strong>cache-aside</strong> (lazy loading): the application checks the cache; on a miss it reads the database and writes the result into
          the cache for next time.
        </p>
        <CacheAsideFlow />
        <Formula
          label="Average latency with a cache"
          tex={String.raw`\bar t = h\, t_{\text{cache}} + (1-h)\,(t_{\text{cache}} + t_{\text{db}}) = t_{\text{cache}} + (1-h)\, t_{\text{db}}`}
          where={[
            [String.raw`h`, "hit rate (fraction of requests served from the cache)"],
            [String.raw`t_{\text{cache}}`, "cache lookup time (~1 ms over the network to Redis)"],
            [String.raw`t_{\text{db}}`, "extra time for a database read on a miss"],
          ]}
        >
          The database sees only the misses: its load is (1 − h) × total traffic. That second effect is often worth more than the latency.
        </Formula>
        <QuickCheck
          question="You raise the cache hit rate from 90% to 99%. What happens to the load on the database?"
          options={["It drops by about 9%", "It drops by about half", "It drops 10×", "Nothing; the hit rate only affects latency"]}
          answer={2}
          explanation={
            <>
              Database load is proportional to the miss rate. Misses go from 10% to 1% of traffic: a 10× reduction. The last few points of hit rate
              are the most valuable ones, which is why teams fight for them.
            </>
          }
        />
        <CodeBlock
          title="Cache-aside in Python with Redis"
          code={`def get_user(user_id: int) -> dict:
    key = f"user:{user_id}"
    cached = r.get(key)
    if cached is not None:                 # hit: ~1 ms
        return json.loads(cached)
    user = db.query_one("SELECT * FROM users WHERE id = %s", user_id)   # miss
    r.set(key, json.dumps(user), ex=3600)  # populate with a TTL
    return user

def update_user(user_id: int, fields: dict) -> None:
    db.update("users", user_id, fields)    # 1. write the source of truth
    r.delete(f"user:{user_id}")            # 2. invalidate (don't overwrite)`}
          highlightLines={[7, 12]}
        />
        <p>
          Alternatives put the cache in charge: <strong>read-through</strong> caches load from the database themselves on a miss (the app only
          talks to the cache), and <strong>write-through</strong> / <strong>write-back</strong> caches also handle writes (below).
        </p>
      </Section>

      <Section id="eviction" title="What to throw away: eviction policies" eyebrow="Core">
        <p>
          A cache is smaller than the data, so when it is full something must go. The policy decides what, and the right choice depends on the
          access pattern.
        </p>
        <EvictionStepper />
        <ul>
          <li>
            <strong>LRU</strong> (least recently used) bets that recent use predicts future use. Great default, but one large scan flushes the hot
            set, and a loop just larger than the cache gets zero hits.
          </li>
          <li>
            <strong>LFU</strong> (least frequently used) protects long-term favourites from scans, but adapts slowly when popularity shifts and
            needs counters (with ageing).
          </li>
          <li>
            <strong>FIFO</strong> ignores usage entirely; simple and cheap, usually worst.
          </li>
          <li>
            Production caches blend recency and frequency: Redis approximates LRU or LFU by sampling a few keys; Caffeine uses W-TinyLFU; databases
            use variants like 2Q or CLOCK.
          </li>
        </ul>
        <CodeBlock
          title="An O(1) LRU cache: hash map + doubly linked list (OrderedDict is both)"
          code={`from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity: int):
        self.cap = capacity
        self.data = OrderedDict()           # order = recency, last = most recent

    def get(self, key):
        if key not in self.data:
            return None
        self.data.move_to_end(key)          # O(1): mark as most recently used
        return self.data[key]

    def put(self, key, value):
        self.data[key] = value
        self.data.move_to_end(key)
        if len(self.data) > self.cap:
            self.data.popitem(last=False)   # O(1): evict least recently used`}
          highlightLines={[11, 18]}
        />
      </Section>

      <Section id="sizing" title="How big should the cache be?" eyebrow="Core">
        <p>
          Real request popularity is heavily skewed. A good model is a <strong>Zipf distribution</strong>: the item of rank <Tex>r</Tex> is
          requested with probability proportional to <Tex>{String.raw`1/r^{s}`}</Tex>. With <Tex>s</Tex> near 1, a tiny fraction of keys
          receives most of the traffic, so a small cache captures most requests.
        </p>
        <HitRateCurve />
        <Callout kind="tip">
          <p>
            Size a cache from the <em>working set</em>, not the dataset: &quot;20% of keys get ~80% of reads, so caching 20% of 50 GB = 10 GB gives
            roughly an 80% hit rate; I&apos;d verify with the real access log.&quot; Notice the curve flattens: doubling an already large cache buys
            little.
          </p>
        </Callout>
      </Section>

      <Section id="writes" title="Writes, TTLs and invalidation" eyebrow="Core">
        <p>
          The moment data is cached, there are two copies, and writes must keep them in step. Three classic strategies:
        </p>
        <WriteStrategies />
        <CompareTable
          head={["", "Write-through", "Write-back", "Write-around (+ invalidate)"]}
          rows={[
            ["Write path", "Cache and DB, synchronously", "Cache only; DB flushed later", "DB only; cached copy deleted"],
            ["Write latency", "Highest (both)", "Lowest (memory)", "DB latency"],
            ["Read after write", "Hit, fresh", "Hit, fresh", "Miss, then fresh"],
            ["Risk", "Caches data that may never be read", "Losing acknowledged writes if the cache dies", "Stale reads if invalidation is skipped or races"],
            ["Good for", "Read-heavy data read right after writing", "Write-heavy counters, metrics, buffers", "Write-once, read-rarely data (logs, uploads)"],
          ]}
        />
        <SubHeading>TTLs and invalidation</SubHeading>
        <p>
          A <strong>TTL</strong> (time to live) bounds staleness: even if an invalidation is missed, the entry dies after the TTL. Explicit{" "}
          <strong>invalidation</strong> on write gives fresher data. Most systems use both: invalidate on write, plus a TTL as a safety net.
        </p>
        <Callout kind="pitfall" title="The cache-aside race">
          <p>
            Even &quot;update DB, then delete the key&quot; has a window: a reader misses, reads the <em>old</em> row, gets delayed, the writer
            updates the row and deletes the key, then the reader writes the old value into the cache, where it stays until the TTL. Mitigations:
            short TTLs, a second delayed delete, version numbers checked on write (only set if newer), or invalidation driven by the database&apos;s
            change stream (CDC) instead of the application.
          </p>
        </Callout>
      </Section>

      <Section id="stampede" title="Cache stampedes (thundering herds)" eyebrow="Advanced">
        <p>
          When a popular entry expires, every request that arrives before it is rebuilt misses and goes to the database. If many keys expire
          together (they were all cached at deploy time with the same TTL) the herd is enormous, the database slows down, rebuilds take longer, and
          the window of misses grows: a feedback loop that can take the database down.
        </p>
        <StampedeSim />
        <StepsList
          items={[
            { title: "Jitter the TTL", body: "TTL × random(0.8, 1.2) so keys cached together don't expire together." },
            { title: "Coalesce requests", body: "A per-key lock or single-flight: one request rebuilds, the rest wait for (or share) its result." },
            { title: "Serve stale while revalidating", body: "Return the expired value immediately and refresh in the background (HTTP's stale-while-revalidate)." },
            { title: "Refresh early, probabilistically", body: "Each request near expiry rebuilds with a small, rising probability (the XFetch algorithm), so exactly one does it before expiry." },
            { title: "Warm the cache", body: "Pre-load hot keys before shifting traffic to a new cache cluster or after a deploy." },
          ]}
        />
      </Section>

      <Section id="cdn" title="CDNs: caching at the edge" eyebrow="In practice">
        <p>
          A content delivery network is a cache in hundreds of locations close to users. A request for an image goes to the nearest edge server; on
          a hit it returns in a few milliseconds instead of crossing an ocean (~150 ms round trip), and the origin only sees misses.
        </p>
        <ul>
          <li>
            Control it with HTTP headers: <code>Cache-Control: public, max-age=31536000, immutable</code> for fingerprinted assets (
            <code>app.3f9a2c.js</code>), short <code>max-age</code> plus <code>stale-while-revalidate</code> for HTML.
          </li>
          <li>
            Invalidate by changing the URL (versioned file names) rather than purging, which is slow and eventually consistent across edges.
          </li>
          <li>
            Caches stack up: browser → CDN edge → reverse proxy → application cache (Redis) → database buffer pool. Each layer absorbs most of the
            traffic that reaches it.
          </li>
        </ul>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Latency and load", body: "t̄ = t_cache + (1 − h) t_db. DB load ∝ miss rate: 90% → 99% hits is 10× less DB traffic." },
            { title: "Cache-aside", body: "Read: cache, else DB then set with TTL. Write: update DB, then delete the key." },
            { title: "Eviction", body: "LRU default (O(1) with hash map + linked list); LFU resists scans; OPT is the unreachable upper bound." },
            { title: "Sizing", body: "Zipf skew means a small hot set gets most reads. Size for the working set; returns diminish." },
            { title: "Writes", body: "Through: safe, slower writes. Back: fast, can lose data. Around: no cache pollution, first read misses." },
            { title: "Stampede", body: "Jittered TTLs, request coalescing, stale-while-revalidate, early refresh, warm-up." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between cache-aside and read-through caching?",
            a: (
              <p>
                In cache-aside the application owns the logic: check the cache, on a miss read the database and populate the cache. In read-through
                the cache library or service loads from the database itself on a miss, so the app only talks to the cache. Cache-aside is more
                flexible (different TTLs per call, survives cache outages by reading the DB) and is the common choice with Redis; read-through
                centralizes the loading logic and makes request coalescing easy.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "How would you implement an LRU cache with O(1) get and put?",
            a: (
              <p>
                A hash map from key to node, plus a doubly linked list ordered by recency. Get: look up the node, unlink it and move it to the head.
                Put: insert or update at the head; if over capacity, remove the tail node and delete its key from the map. Both are O(1) because the
                map finds the node and the doubly linked list unlinks it without a scan. In Python, <code>OrderedDict</code> with{" "}
                <code>move_to_end</code> and <code>popitem(last=False)</code> does exactly this.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "The hit rate dropped from 95% to 80% after a release. How bad is that?",
            a: (
              <p>
                Database read load goes from 5% to 20% of traffic: four times more. If the database was at 30% utilization it is now near 100%, so
                latency explodes (queueing) even though the hit rate &quot;only&quot; fell 15 points. Likely causes: a changed cache key (new
                serialization, added parameter), shorter TTLs, a bigger working set, or a cache node that was replaced cold. Check per-key-prefix hit
                rates and evictions.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you keep the cache consistent with the database?",
            a: (
              <>
                <p>
                  Decide how stale is acceptable first. Then: set TTLs as a safety net; on writes update the database and <em>delete</em> the cache key
                  (deleting is idempotent and avoids racing writers overwriting each other with out-of-order values); for stronger guarantees drive
                  invalidation from the database&apos;s change log (CDC, e.g. Debezium) so every committed change invalidates exactly once.
                </p>
                <p>
                  Know the residual race (a slow reader re-inserting an old value) and its mitigations: short TTLs, delayed double delete, or versioned
                  writes. Reads that must be fresh (a user&apos;s own just-saved profile) can bypass the cache.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Your Redis cluster goes down. What happens and how do you design for it?",
            a: (
              <p>
                With cache-aside every request falls through to the database, which was sized for maybe 10% of the traffic, so it overloads and the
                outage spreads. Design for it: replicate the cache (Redis replicas with automatic failover), shard it so one node failure loses only
                a slice, keep a small in-process cache for the hottest keys, put circuit breakers and rate limits in front of the database, shed
                non-critical traffic, and warm a new cluster before sending it full traffic.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Explain the cache stampede problem and three ways to prevent it.",
            a: (
              <p>
                When a hot key expires, all concurrent requests miss and recompute it against the database simultaneously; with synchronized TTLs
                many keys do this at once, and the extra load slows the database so the miss window widens. Fixes: (1) request coalescing, a per-key
                mutex or single-flight so one caller rebuilds and others wait for its result; (2) TTL jitter so expiries spread out; (3) serving
                stale data while one background refresh runs, or probabilistic early recomputation (XFetch), where each request near expiry rebuilds
                with probability <Tex>{String.raw`e^{-\Delta/(\beta\delta)}`}</Tex> (Δ = time left, δ = rebuild time) so a single refresh happens
                before expiry.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "One key (a celebrity's profile) gets 200k reads per second and overloads a single cache node. What do you do?",
            a: (
              <p>
                A distributed cache sends each key to one node, so a hot key concentrates load no matter how many nodes you add. Options: an
                in-process (L1) cache on each app server with a short TTL, which absorbs most reads locally; replicate the hot key under several
                names (<code>profile:42#0..#9</code>) on different nodes and read a random copy, invalidating all copies on write; serve it from a
                CDN if it is public; and detect hot keys automatically (sampling, Redis hot-key stats) so the mitigation turns on by itself.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Design caching for a product catalog: 100M products, 50k reads/s, prices change a few times a day.",
            a: (
              <>
                <p>
                  <strong>Estimate:</strong> 100M × ~2 KB = 200 GB of product data. Popularity is Zipf-like, so caching the top ~10% (20 GB) likely
                  serves 80–90% of reads, which fits a small Redis cluster with replicas.
                </p>
                <p>
                  <strong>Design:</strong> CDN for images and static pages; cache-aside in Redis for product JSON with a TTL of minutes plus jitter;
                  prices change rarely but must be right at checkout, so publish price-change events (or CDC) that delete the cached product, and
                  re-read the price from the database in the checkout flow. Add an in-process cache for the top few thousand products and request
                  coalescing for misses.
                </p>
                <p>
                  <strong>Trade-off:</strong> a browsing page may show a price a few seconds stale, but checkout never charges a stale price.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
