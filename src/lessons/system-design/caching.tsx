import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CacheAsideFlow, EvictionStepper, HitRateCurve, StampedeSim, WriteStrategies } from "./widgets/caching";

/** A cook, a near shelf (1 minute) and a far market (10 minutes). */
function KitchenPicture() {
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A cook reaches a nearby shelf in 1 minute. The market is far away and takes 10 minutes."
    >
      <circle cx={28} cy={80} r={10} fill="#18181b" />
      <rect x={18} y={92} width={20} height={24} rx={6} fill="#4f46e5" />
      {["#fdba74", "#86efac", "#93c5fd"].map((jar, i) => (
        <rect key={jar} x={68 + i * 24} y={38} width={16} height={20} rx={3} fill={jar} />
      ))}
      <rect x={60} y={58} width={80} height={4} fill="#71717a" />
      <path d="M 40 74 L 60 62" stroke="#16a34a" strokeWidth={3} />
      <polygon points="64,60 55,61 59,68" fill="#16a34a" />
      <path d="M 44 108 L 188 108" stroke="#ea580c" strokeWidth={3} strokeDasharray="7 5" />
      <polygon points="196,108 186,102 186,114" fill="#ea580c" />
      <polygon points="200,84 225,62 250,84" fill="#ea580c" />
      <rect x={204} y={84} width={42} height={34} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.5} />
      <rect x={218} y={98} width={14} height={20} fill="#c2410c" />
      <text x={100} y={26} fontSize={12} textAnchor="middle" fill="#15803d">
        shelf: 1 min
      </text>
      <text x={116} y={126} fontSize={12} textAnchor="middle" fill="#c2410c">
        10 min
      </text>
      <text x={225} y={134} fontSize={11} textAnchor="middle" fill="#52525b">
        market
      </text>
      <text x={28} y={132} fontSize={11} textAnchor="middle" fill="#52525b">
        cook
      </text>
    </svg>
  );
}

export default function Caching() {
  return (
    <>
      <Lead>
        <p>
          You are cooking. The market is 10 minutes away. A shelf next to you takes 1 minute, but it holds only 3 things. Which things should stay on
          the shelf?
        </p>
        <p>
          Computers have the same problem. Data is kept in a big, slower store. Copies of a few items are kept in a small, fast one. This page shows
          how to choose those copies and keep them fresh.
        </p>
      </Lead>

      <BigIdea
        hook="Keep copies of what you use often somewhere close, so you make the long trip less often."
        because="A few items are usually asked for far more than the rest. So a small shelf can answer many of the requests."
      >
        <KitchenPicture />
      </BigIdea>

      <Section id="by-hand" title="A shelf with room for three" eyebrow="Start here">
        <p>
          Taking something from the shelf costs 1 minute. A market trip costs 10. After a trip, the thing goes on the shelf. When the shelf is full,
          the thing not used for the longest time goes out.
        </p>
        <p>The shelf starts empty. The cook needs, in this order: salt, tea, salt, rice, salt, oil, salt, tea.</p>
        <QuickCheck
          kind="predict"
          question="There are only 4 different things, and the shelf holds 3. How many trips to the market will the cook make?"
          options={["3 trips", "4 trips: one for each thing", "5 trips", "8 trips"]}
          answer={2}
          explanation="Five. Each of the 4 things needs a first trip. Tea is thrown out for oil, so tea needs a second trip. The table shows each step."
        />
        <CompareTable
          head={["Need", "Found at", "Shelf after"]}
          rows={[
            ["salt", "market", "salt"],
            ["tea", "market", "salt, tea"],
            ["salt", "shelf", "tea, salt"],
            ["rice", "market", "tea, salt, rice"],
            ["salt", "shelf", "tea, rice, salt"],
            ["oil", "market (tea out)", "rice, salt, oil"],
            ["salt", "shelf", "rice, oil, salt"],
            ["tea", "market (rice out)", "oil, salt, tea"],
          ]}
          caption="The shelf is listed from “not used for longest” to “used last”."
        />
        <p>
          3 of the 8 needs came from the shelf. The time is 5 × 10 + 3 × 1 = <strong>53 minutes</strong>. With no shelf it would be 8 × 10 = 80.
        </p>
        <p>
          There is a catch: the salt on your shelf may be old, while the market sells a new sort. So write a use-by time on the jar, or throw it out
          when the market changes.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The shelf", "cache"],
            ["The market", "database: the store that holds the true data"],
            ["Found on the shelf", "hit"],
            ["Had to go to the market", "miss"],
            ["3 of 8 from the shelf (37.5%)", "hit rate"],
            ["The shelf holds 3 things", "capacity"],
            ["Throw out what was unused longest", "LRU (least recently used) eviction. To evict is to throw out."],
            ["A use-by time on the jar", "TTL (time to live)"],
            ["Throw the copy out on a change", "invalidation"],
            ["Look on the shelf first, else fetch and keep a copy", "cache-aside"],
          ]}
        />
      </Section>

      <Section id="cache-aside" title="Hits, misses and the cache-aside pattern" eyebrow="Basics">
        <p>
          The main store is called the <strong>source of truth</strong>. In <strong>cache-aside</strong> (also called lazy loading), your program looks in the cache
          first. On a miss, it reads the database and saves a copy.
        </p>
        <p>
          Watch the figure below. An app asks for keys (names of items) k1 to k30. A hit takes 1 ms (millisecond, a thousandth of a second). A miss
          takes 10 ms more. Change the cache size and see the hit rate move.
        </p>
        <CacheAsideFlow />
        <p>
          The time for one answer is called <strong>latency</strong>. Here is its average.
        </p>
        <Formula
          label="Average latency with a cache"
          tex={String.raw`\bar t = h\, t_{\text{cache}} + (1-h)\,(t_{\text{cache}} + t_{\text{db}}) = t_{\text{cache}} + (1-h)\, t_{\text{db}}`}
          where={[
            [String.raw`\bar t`, "the average time for one answer"],
            [String.raw`h`, "hit rate: the share of requests found in the cache"],
            [String.raw`t_{\text{cache}}`, "time to look in the cache (about 1 ms for a cache on another machine)"],
            [String.raw`t_{\text{db}}`, "extra time to read the database on a miss"],
          ]}
        >
          <strong>In words:</strong> everyone pays for one look. The misses, a share of 1 − h, also pay for the database. In the kitchen a look is 1
          minute and a market trip adds 9. So the average is 1 + (1 − 0.375) × 9 = 6.625 minutes, and 8 × 6.625 = 53.
        </Formula>
        <p>
          The second gain is often bigger than the speed. The database sees only the misses, so its load is (1 − h) × all the requests.
        </p>
        <QuickCheck
          question="You raise the cache hit rate from 90% to 99%. What happens to the load on the database?"
          options={["It drops by about 9%", "It drops by about half", "It drops 10×", "Nothing; the hit rate only affects latency"]}
          answer={2}
          explanation={
            <>
              The database load follows the miss rate. Misses go from 10% to 1% of requests, which is 10 times less. So the last few points of hit
              rate are worth a lot.
            </>
          }
        />
        <p>
          Here is cache-aside with <strong>Redis</strong>, a popular cache program that keeps data in memory. It needs a Redis server and a database.
        </p>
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
          <strong>In words:</strong> to read user 7, build the name <code>user:7</code> (the <code>f&quot;…&quot;</code> puts the number into the
          text). If Redis has it, turn the stored text back into data with <code>json.loads</code>. If not, ask the database, then save a copy for{" "}
          <code>ex=3600</code> seconds.
        </p>
        <p>The same idea runs below with two dictionaries. It also shows what goes wrong if the old copy stays.</p>
        <CodeBlock
          title="The salt on the shelf, with plain dictionaries"
          code={`market = {"salt": "old salt"}    # the database
shelf = {}                       # the cache

def get(name):
    if name in shelf:            # hit
        return shelf[name], "hit"
    value = market[name]         # miss: go to the market
    shelf[name] = value          # keep a copy
    return value, "miss"

def change(name, value, invalidate):
    market[name] = value         # 1. write the database
    if invalidate:
        shelf.pop(name, None)    # 2. throw the copy out

print(get("salt"))
print(get("salt"))
change("salt", "new salt", invalidate=False)
print(get("salt"))
change("salt", "new salt", invalidate=True)
print(get("salt"))`}
          output={`('old salt', 'miss')
('old salt', 'hit')
('old salt', 'hit')
('new salt', 'miss')`}
        />
        <p>
          <strong>In words:</strong> miss, then hit. The market changes but the copy stays, so you get “old salt”: <strong>stale</strong> data. After{" "}
          <code>pop</code> removes the copy, you get “new salt”.
        </p>
        <p>
          In <strong>read-through</strong>, the cache itself loads from the database on a miss, so your program only talks to the cache.
        </p>
      </Section>

      <Section id="eviction" title="What to throw away: eviction policies" eyebrow="Core">
        <p>
          A cache is smaller than the data. When it is full, something must go. The rule that picks it is the <strong>eviction policy</strong>. The
          right one depends on the order in which items are asked for.
        </p>
        <p>
          The figure uses letters as items. Pick a pattern and a policy, then press Next. Try “Loop bigger than cache” with LRU.
        </p>
        <EvictionStepper />
        <ul>
          <li>
            <strong>LRU</strong> (least recently used) throws out what was unused longest. It bets that what you used lately you will use again. It is
            a good first choice. But one long pass over many items (a <strong>scan</strong>) pushes out the popular ones. A loop slightly bigger than
            the cache gets no hits at all.
          </li>
          <li>
            <strong>LFU</strong> (least frequently used) throws out what was used fewest times. It protects old favourites from a scan. But it is slow
            to notice new favourites, and it needs counts that fade with age.
          </li>
          <li>
            <strong>FIFO</strong> (first in, first out) throws out what came in first, used or not. It is cheap and often the weakest. In the kitchen
            it gets 2 hits where LRU gets 3.
          </li>
        </ul>
        <p>
          This LRU cache runs the eight kitchen needs. An <code>OrderedDict</code> is a dictionary that keeps an order you can change.
        </p>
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
            self.data.popitem(last=False)   # O(1): evict least recently used

shelf = LRUCache(3)
hits = misses = 0
for name in ["salt", "tea", "salt", "rice", "salt", "oil", "salt", "tea"]:
    if shelf.get(name) is None:
        misses += 1
        shelf.put(name, "jar of " + name)
    else:
        hits += 1

print("hits:", hits, "misses:", misses)
print("minutes:", misses * 10 + hits * 1)
print("on the shelf:", list(shelf.data))`}
          highlightLines={[11, 18]}
          output={`hits: 3 misses: 5
minutes: 53
on the shelf: ['oil', 'salt', 'tea']`}
        />
        <p>
          <strong>In words:</strong> <code>move_to_end</code> puts a used name at the newest end. <code>popitem(last=False)</code> drops the name at
          the oldest end. You get 3 hits and 53 minutes again. <code>O(1)</code> means the work stays the same
          however big the cache is.
        </p>
        <Callout kind="note" title="Going deeper: what real caches do">
          <p>
            Real caches mix “used lately” with “used often”. Redis gets close to LRU or LFU by looking at a few random keys and evicting the worst of
            them. Caffeine, a Java cache, uses a method called W-TinyLFU. Databases use variants such as 2Q or CLOCK.
          </p>
        </Callout>
      </Section>

      <Section id="sizing" title="How big should the cache be?" eyebrow="Core">
        <p>
          Think of songs. A few hits are played all day, and most songs are rarely played. Requests for data are usually uneven like that. A common
          model is the <strong>Zipf distribution</strong>. Rank the items from most to least popular. The item of rank <Tex>r</Tex> is asked for in
          proportion to <Tex>{String.raw`1/r^{s}`}</Tex>.
        </p>
        <p>
          The number <Tex>s</Tex> says how uneven it is. With <Tex>s = 1</Tex>, item 2 gets half as many requests as item 1. Item 10 gets a tenth. So
          with 1,000 items, the top 200 (20%) get about 79% of requests.
        </p>
        <p>In the figure, drag the cache size and watch the hit rate. Then change the skew, which is the s.</p>
        <HitRateCurve />
        <Callout kind="tip">
          <p>
            Size a cache from the <strong>working set</strong>: the items in real use now, not all the data. You might say: “20% of keys get about
            80% of reads. So caching 20% of 50 GB, which is 10 GB, gives about an 80% hit rate. I would check this with the real access log.” The
            curve flattens, so doubling a large cache adds little.
          </p>
        </Callout>
      </Section>

      <Section id="writes" title="Writes, TTLs and invalidation" eyebrow="Core">
        <p>
          Once data is cached, there are two copies. Every change must keep them in step, like the market salt and the shelf salt. There are three
          classic plans. Write-through changes both at once. Write-back changes the cache first. Write-around changes the database and drops the copy.
        </p>
        <CompareTable
          head={["", "Write-through", "Write-back", "Write-around (+ invalidate)"]}
          rows={[
            ["Where a write goes", "Cache and DB, then “done”", "Cache only; DB later", "DB only; cached copy deleted"],
            ["Time for a write", "Longest (both)", "Shortest (memory)", "One DB write"],
            ["Read right after", "Hit, fresh", "Hit, fresh", "Miss, then fresh"],
            ["Risk", "Fills the cache with data nobody reads", "Writes you confirmed are lost if the cache dies", "Old values if the delete is skipped or comes at a bad moment"],
            ["Good for", "Data read right after it is written", "Counters and measurements that change all the time", "Data written once and rarely read (logs, uploads)"],
          ]}
          caption="DB = database."
        />
        <p>In the figure, write a value, read it, then crash the cache. Do this for each plan.</p>
        <WriteStrategies />
        <SubHeading>TTLs and invalidation</SubHeading>
        <p>
          A <strong>TTL</strong> (time to live) is the use-by time. It limits how long a copy can stay stale, even if someone forgets to delete it.
          Deleting the copy when the data changes is <strong>invalidation</strong>. It gives fresher data. Most systems use both: delete on write, and
          keep a TTL as a safety net.
        </p>
        <Trap
          title="“update the database, then delete the key, and the cache cannot be stale”"
          wrong="A reader misses and reads the old price, ₹50. Before it saves the copy, a writer sets the database to ₹60 and deletes the key."
          right="The slow reader now saves ₹50 into the cache. It stays there until the TTL ends. Keep the TTL short, or add one of the fixes below."
          why="This is the cache-aside race: two programs run at once, and the older value arrives last."
        />
        <p>
          Other fixes: delete the key a second time a little later. Or give each value a version number, and save it only if it is newer. Or let the
          database&apos;s own stream of changes, not your program, delete the keys. This is called <strong>CDC</strong> (change data capture).
        </p>
      </Section>

      <Section id="stampede" title="Cache stampedes (thundering herds)" eyebrow="Advanced">
        <p>
          Ten cooks find the salt jar empty and all run to the market. In a cache, a popular item expires, and every request hits the database until a
          new copy is saved. This is a <strong>cache stampede</strong>, or thundering herd. It is worse when many keys expire together, such as keys
          cached at the same moment with the same TTL. The database slows, rebuilds take longer, more requests miss, and it can go down.
        </p>
        <p>In the figure, watch the red bars, which mean more than the database can do. Then switch on the fixes one at a time.</p>
        <StampedeSim />
        <StepsList
          items={[
            { title: "Jitter the TTL", body: "Jitter means a small random change. Use TTL × random(0.8, 1.2), so keys cached together don't expire together." },
            { title: "Coalesce requests", body: "Join them into one. A lock per key (also called single-flight) lets one request rebuild. The others wait for its result." },
            { title: "Serve stale while revalidating", body: "Return the old value at once and fetch a new one in the background. In HTTP this is stale-while-revalidate." },
            { title: "Refresh early, by chance", body: "Near the end of the TTL, each request may rebuild, with a small chance that grows. Usually one does it before expiry. This is the XFetch method." },
            { title: "Warm the cache", body: "Load popular keys before you send users to a new cache, or after a new release." },
          ]}
        />
      </Section>

      <Section id="cdn" title="CDNs: caching at the edge" eyebrow="In practice">
        <p>
          A <strong>CDN</strong> (content delivery network) is a set of shelves in hundreds of places near users. Each place is an{" "}
          <strong>edge server</strong>. Your own main server is the <strong>origin</strong>.
        </p>
        <p>
          A request for a picture goes to the nearest edge. On a hit it comes back in a few ms. Without this, it might cross an ocean and back, about
          150 ms. The origin sees only the misses.
        </p>
        <ul>
          <li>
            You control it with <strong>HTTP headers</strong>, which are notes sent along with a web answer. For files whose name changes with their
            content, such as <code>app.3f9a2c.js</code>, use <code>Cache-Control: public, max-age=31536000, immutable</code>. That means: anyone may
            keep it for a year, and it will not change. For HTML pages, use a short <code>max-age</code> plus <code>stale-while-revalidate</code>.
          </li>
          <li>
            To replace a file, change its URL (a new file name). Asking every edge to delete the old one (a <strong>purge</strong>) is slow. The
            edges do not all update at once.
          </li>
          <li>
            Caches stack up, and each usually answers much of what reaches it. The order is: browser → CDN edge → reverse proxy. Then app cache
            (Redis) → the database&apos;s buffer pool, its own memory cache.
          </li>
        </ul>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Average latency with a cache?", back: "cache time + (1 − hit rate) × extra database time. Every request looks in the cache; only misses go further." },
            { front: "How much load reaches the database?", back: "(1 − hit rate) × all read requests. From 90% to 99% hits means 10 times less load." },
            { front: "The cache-aside steps for a read and for a write?", back: "Read: look in the cache; on a miss read the database and save a copy with a TTL.\nWrite: update the database, then delete the key." },
            { front: "Why delete the key on a write instead of overwriting it?", back: "Two writers can finish in the wrong order and leave the older value. Deleting twice does no harm." },
            { front: "Why can a small cache answer most reads?", back: "Requests are usually uneven: a few items get most of them. With evenly spread requests, a small cache helps little." },
            { front: "Is LRU always a good choice?", back: "No. A long scan pushes out popular items, and a loop slightly bigger than the cache gets no hits." },
            { front: "Does “delete after writing” remove all stale data?", back: "No. A slow reader can save an old value after the delete. A TTL limits how long it stays." },
            { front: "Shelf holds 3: salt, tea, salt, rice, salt, oil, salt, tea. Hits? Time (1 or 10 min)?", back: "3 hits, 5 misses (LRU). 3 × 1 + 5 × 10 = 53 minutes instead of 80." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/scaling-basics", title: "Scaling basics", why: "A cache is one of the first ways to take load off a database." },
            { href: "/system-design/consistent-hashing", title: "Consistent hashing", why: "How a cache spread over many machines decides which one holds a key." },
            { href: "/dsa/hash-maps", title: "Hash maps", why: "How an LRU cache finds a key in one step." },
            { href: "/dsa/linked-lists", title: "Linked lists", why: "How it moves a key to the newest end in one step." },
            { href: "/system-design/design-autocomplete", title: "Case study: search autocomplete", why: "Ready-made answers in memory for every beginning." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Latency and load", body: "t̄ = t_cache + (1 − h) t_db. Database load follows the miss rate: 90% → 99% hits is 10× less." },
            { title: "Cache-aside", body: "Read: cache, else database, then save with a TTL. Write: update the database, then delete the key." },
            { title: "Eviction", body: "LRU is the usual first choice (O(1) with hash map + linked list). LFU resists scans. OPT knows the future, so no real cache beats it." },
            { title: "Sizing", body: "Uneven (Zipf) popularity: a few keys get most reads. Size for the working set; extra room helps less and less." },
            { title: "Writes", body: "Through: safe, slower writes. Back: fast, can lose data. Around: no useless copies, first read misses." },
            { title: "Stampede", body: "Random TTLs, one rebuild per key, serve stale while refreshing, refresh early, warm up." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between cache-aside and read-through caching?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> in cache-aside your program fetches on a miss; in read-through the cache does.
                </p>
                <p>
                  Cache-aside is flexible: each call can pick its TTL, and reads still work from the database if the cache is down. It is the common
                  choice with Redis. In read-through, a cache library or service does the loading. The code is in one place, so joining many misses
                  into one is easy.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How would you implement an LRU cache with O(1) get and put?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a dictionary finds the item, and a linked list keeps the order of use.
                </p>
                <p>
                  Use a hash map (a dictionary) from key to node, plus a doubly linked list: a chain where each node knows the one before and after
                  it. On get, find the node and move it to the head (the newest end). On put, add or update at the head. If over capacity, remove
                  the tail node and delete its key from the map. Both are O(1), because nothing is searched one by one. In Python,{" "}
                  <code>OrderedDict</code> with <code>move_to_end</code> and <code>popitem(last=False)</code> does this.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "The hit rate dropped from 95% to 80% after a release. How bad is that?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> very bad, because the database now gets four times as many reads.
                </p>
                <p>
                  Misses go from 5% to 20% of requests. A database that was 30% busy would need 120%, which it cannot do. Requests queue up and
                  answers get very slow. Likely causes: the cache key changed (a new format or an added part), TTLs got shorter, more items are in use,
                  or a cache machine was replaced by an empty one. Check the hit rate per kind of key and the number of evictions.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you keep the cache consistent with the database?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> delete the cached copy on every write, and give every copy a TTL.
                </p>
                <p>
                  First decide how old a value may be. On writes, update the database and <em>delete</em> the key. Deleting twice does no harm, and
                  two writers cannot leave values in the wrong order. For stronger guarantees, delete keys from the database&apos;s change log (CDC,
                  for example with the tool Debezium). It then catches every committed change. It may send one twice, which is harmless for a delete.
                </p>
                <p>
                  A slow reader can still save an old value. Fixes: short TTLs, a second delayed delete, or version numbers on writes. A read that must
                  be fresh, such as your own just-saved profile, can skip the cache.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Your Redis cluster goes down. What happens and how do you design for it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> all requests fall on the database, which may not survive it, so protect the database.
                </p>
                <p>
                  With cache-aside, every request goes to a database sized for perhaps 10% of them. It overloads and other parts fail too. Design for
                  it: keep replicas (copies) of the cache with automatic failover (a copy takes over). Shard it, so one dead machine loses only a
                  slice. Keep a small cache inside each app server for the hottest keys. Limit requests to the database, and add a circuit breaker
                  that stops calls when it is struggling. Drop unimportant traffic. Warm a new cluster before full traffic.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Explain the cache stampede problem and three ways to prevent it.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a popular copy expires and many requests rebuild it at once.
                </p>
                <p>
                  Fixes: (1) one rebuild per key with a lock or single-flight, while the others wait; (2) TTL jitter, so expiry times spread out; (3)
                  serve the old value while one background refresh runs, or refresh early by chance (XFetch). In XFetch, a request rebuilds with
                  chance <Tex>{String.raw`e^{-\Delta/(\beta\delta)}`}</Tex>.
                </p>
                <p>
                  <strong>In words:</strong> Δ is the time left, δ is how long a rebuild takes, and β is a setting (1 is usual). With δ = 0.5 s, β = 1
                  and 2 s left, the chance is about 2%. At 0.5 s left it is about 37%.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "One key (a celebrity's profile) gets 200k reads per second and overloads a single cache node. What do you do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> make more copies of that one item, so many machines share the reads.
                </p>
                <p>
                  A cache spread over many machines sends each key to one of them. So adding machines does not help a <strong>hot key</strong>.
                  Options: keep it inside each app server (a first-level cache) with a short TTL. Or store it under several names (
                  <code>profile:42#0..#9</code>) on different machines, read one at random, and delete all of them on a write. If it is public, serve
                  it from a CDN. Find hot keys automatically (sampling, Redis hot-key stats), so the fix can switch on by itself.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Design caching for a product catalog: 100M products, 50k reads/s, prices change a few times a day.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> cache the popular products, and always re-check the price at checkout.
                </p>
                <p>
                  <strong>Estimate:</strong> 100M products × about 2 KB = 200 GB. Popularity is usually Zipf-like, so the top 10% (20 GB) likely
                  serves 80–90% of reads. That fits a small Redis cluster with replicas.
                </p>
                <p>
                  <strong>Design:</strong> a CDN for images and pages that are the same for everyone. Cache-aside in Redis for product data (JSON),
                  with a TTL of minutes plus jitter. When a price changes, publish an event (or use CDC) that deletes the cached product. Read the
                  price from the database again at checkout. Add a small cache in each app server for the top few thousand products, and join
                  repeated misses into one.
                </p>
                <p>
                  <strong>Trade-off:</strong> a browsing page may show a price a few seconds old, but checkout does not charge an old price.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
