import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { EdgeCases, Estimator, KeyGenExplorer, RequestPath } from "./widgets/design-url-shortener";

function TicketPicture() {
  return (
    <svg
      viewBox="0 0 260 210"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A long address gets the code g8, the book keeps the pair, and a click on g8 leads back to it."
    >
      <g fontSize={10} fill="#52525b">
        <text x={128} y={51}>number 1,000</text>
        <text x={128} y={108}>one new line</text>
        <text x={20} y={115}>the book</text>
        <text x={48} y={167} fill="#047857">click: look up g8</text>
        <text x={242} y={74} textAnchor="end" fill="#047857">send them</text>
        <text x={242} y={86} textAnchor="end" fill="#047857">back</text>
      </g>
      <path d="M120 32V62M115 55L120 62L125 55M120 92V120M115 113L120 120L125 113" fill="none" stroke="#71717a" />
      <path d="M40 178V150M35 157L40 150L45 157M220 135H248V19H202M209 14L202 19L209 24" fill="none" stroke="#059669" strokeWidth={2} />
      <rect x={40} y={6} width={160} height={26} rx={5} fill="#eef2ff" stroke="#4f46e5" />
      <rect x={96} y={64} width={48} height={28} rx={5} fill="#ffedd5" stroke="#ea580c" />
      <rect x={20} y={122} width={200} height={26} fill="#f4f4f5" stroke="#71717a" />
      <line x1={60} y1={122} x2={60} y2={148} stroke="#71717a" />
      <rect x={20} y={178} width={100} height={26} rx={5} fill="#ecfdf5" stroke="#059669" />
      <g fontSize={10} fontFamily="monospace" fill="#18181b">
        <text x={120} y={23} textAnchor="middle">example.com/coat-1000</text>
        <text x={120} y={83} textAnchor="middle" fontSize={14} fontWeight="bold">g8</text>
        <text x={40} y={139} textAnchor="middle">g8</text>
        <text x={140} y={139} textAnchor="middle">example.com/coat-1000</text>
        <text x={70} y={195} textAnchor="middle">prepin.co/g8</text>
      </g>
    </svg>
  );
}

const BASE62 = `ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"

def encode(n: int) -> str:
    if n == 0:
        return ALPHABET[0]
    out = []
    while n > 0:
        n, r = divmod(n, 62)        # 62s and rest
        out.append(ALPHABET[r])
    return "".join(reversed(out))

def decode(s: str) -> int:
    n = 0
    for ch in s:
        n = n * 62 + ALPHABET.index(ch)   # index: its place
    return n

for n in [125, 1000, 61, 62]:
    code = encode(n)
    print(n, code, decode(code))

assert decode(encode(10**12)) == 10**12   # stop if false`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          At a cloakroom you hand in a coat and get a small ticket. A big book says which coat belongs to which ticket. Can a very long web address get a small ticket too?
        </p>
        <p>
          A <strong>URL shortener</strong> does that (URL means web address). Building one takes small choices.
        </p>
      </Lead>

      <BigIdea
        hook="Give each long address a short ticket, write the pair in a book, and read the book when someone shows the ticket."
        because="A few signs from a set of 62 cover a huge number of addresses, and opening a link is one look-up."
      >
        <TicketPicture />
      </BigIdea>

      <Section id="by-hand" title="Two tickets and one click" eyebrow="Start here">
        <p>
          Every new address gets the next number. We write that number with <strong>62 signs</strong> instead of 10. The signs are 0–9 (worth 0 to 9), then a–z (10 to 35), then A–Z (36 to 61). So <code>g</code> is worth 16.
        </p>
        <QuickCheck
          kind="predict"
          question="With the digits 0–9, two places give 100 different codes. With 62 signs, how many codes do two places give?"
          options={["124", "620", "3,844", "1,000"]}
          answer={2}
          explanation="62 × 62 = 3,844. Each of the 62 first signs can be followed by any of 62 second signs. Three places give 238,328."
        />
        <p>For numbers 125 and 1,000, count the 62s and see what is left.</p>
        <CompareTable
          head={["Number", "62s in it", "Left over", "Code"]}
          rows={[
            ["125", "2", "1", "21"],
            ["1,000", "16", "8", "g8"],
          ]}
          caption="125 = 2 × 62 + 1. 1,000 = 16 × 62 + 8."
        />
        <p>
          The book gets one line: g8 → https://example.com/coat-1000. A click on <code>prepin.co/g8</code> (made up) looks up <code>g8</code>. The server says “go to this long address”.
        </p>
        <p>
          Clicks far outnumber new codes. A common guess is 100 look-ups for 1 new line. So keep busy lines on a small, fast shelf.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The ticket, such as g8", "short code, or key"],
            ["The book of code → address", "key-value store"],
            ["Writing with 62 signs", "base62"],
            ["The next number", "counter, or ID generator"],
            ["“Go to this address instead”", "redirect (status 301 or 302)"],
            ["Look up, or add, a line", "a read, or a write"],
            ["The small shelf of copies", "cache"],
          ]}
        />
      </Section>

      <Section id="requirements" title="Requirements and scope" eyebrow="Ask first">
        <p>
          First ask what to build. <strong>Functional</strong> needs are what it does. <strong>Non-functional</strong> needs are how well.
        </p>
        <CompareTable
          head={["Functional", "Non-functional"]}
          rows={[
            ["Create a short link for a long URL", "Redirect latency (waiting time): tens of milliseconds at p99, meaning 99 of 100 are faster"],
            ["Open a short link and get redirected", "Availability (you get an answer) matters more on reads than having the very latest data. A dead link is the worst result"],
            ["Optional custom alias (a code you choose), optional expiry (end date)", "Many more reads than writes (assume 100 to 1)"],
            ["Click analytics: counts, and which page each click came from", "Codes are short, unique and hard to guess"],
          ]}
        />
        <Callout kind="tip" title="Say what you will leave out">
          Accounts, link editing and statistics screens get one sentence each.
        </Callout>
      </Section>

      <Section id="estimates" title="Rough sums before design" eyebrow="Numbers first">
        <p>
          Size the system first, with quick <strong>back-of-envelope estimates</strong>. Move the sliders. Code length depends only on the <em>total</em> number of links.
        </p>
        <Estimator />
        <Formula
          tex={String.raw`k = \lceil \log_{62} N \rceil, \qquad \text{reads/s} = \frac{N_{\text{day}}}{86400}\times \text{ratio}`}
          label="Two formulas worth memorising"
          where={[
            ["N", "total links ever created"],
            ["k", "signs needed in the code"],
            [String.raw`\lceil\ \rceil`, "round up to a whole number"],
            [String.raw`\log_{62} N`, "how many times you multiply 62 to reach N"],
            [String.raw`N_{\text{day}}`, "new links per day"],
            [String.raw`\text{ratio}`, "reads for each write"],
          ]}
        >
          <strong>In words:</strong> for 1,000 links, one sign (62 codes) is too few and two (3,844) are enough, so k = 2. A day has 86,400 seconds. 100 million new links a day is about 1,157 writes a second, and 100 times that is about 115,700 reads a second.
        </Formula>
        <p>
          Why 62? 26 small letters, 26 capitals, 10 digits. All are safe in a web address. Seven signs give <Tex>{String.raw`62^7 \approx 3.5\times 10^{12}`}</Tex> codes, about 3.5 million million. At 100 million new links a day, that lasts nearly a century.
        </p>
        <QuickCheck
          question="You expect 2 billion total URLs over the product's life. What is the minimum base62 code length?"
          options={["5", "6", "7", "8"]}
          answer={1}
          explanation="62^5 is about 9.2e8 (920 million), below 2e9, so five signs are not enough. 62^6 is about 5.7e10 (57 billion), well above 2e9, so six signs are enough. You want the smallest k with 62^k >= N."
        />
      </Section>

      <Section id="api-data" title="API and data model" eyebrow="Contract">
        <p>
          An <strong>API</strong> is the list of requests your service accepts. <code>POST</code> sends new data, <code>GET</code> asks for something, <code>DELETE</code> removes. Answers carry a <strong>status code</strong> number.
        </p>
        <StepsList
          items={[
            { title: "POST /v1/urls", body: "Send long_url, and if you like custom_alias and expires_at. The answer is 201 (created) with the short URL. Accept only http and https addresses. Ask for a login or an API key (a secret pass), so you can limit how much each caller creates." },
            { title: "GET /{code}", body: "Looks up the code. Answers 301 or 302 with a Location header (the address to go to). 404 if the code is unknown, 410 if it has expired." },
            { title: "DELETE /v1/urls/{code}", body: "Owner only. Remove the row, then remove the copy in the cache too (called invalidating it)." },
          ]}
        />
        <p>
          The data is one table. You always find a row by its code: no joining of tables, no searching over a range. So a key-value or wide-column store (a database built for look-up by key) works, and so does a relational (SQL) database. Both can be split over machines.
        </p>
        <p>This SQL creates that table. It needs a SQL database to run.</p>
        <CodeBlock
          lang="sql"
          title="urls"
          code={`CREATE TABLE urls (
  code        VARCHAR(16) PRIMARY KEY,   -- the short key, no two rows alike
  long_url    TEXT        NOT NULL,      -- NOT NULL = must be filled in
  user_id     BIGINT,
  created_at  TIMESTAMP   NOT NULL,
  expires_at  TIMESTAMP                  -- NULL (empty) = never
);`}
        />
        <p>
          <strong>In words:</strong> the line for our ticket has code <code>g8</code> and long_url <code>https://example.com/coat-1000</code>.
        </p>
      </Section>

      <Section id="keygen" title="Making the short code" eyebrow="The core decision">
        <p>Three usual ways:</p>
        <ul>
          <li><strong>Counter:</strong> write the next number in base62, as we did.</li>
          <li><strong>Hash and truncate:</strong> a <strong>hash</strong> turns text into a big number, the same each time. Truncate means keep only the last few signs.</li>
          <li><strong>Ranges:</strong> a central helper gives each server its own block of numbers.</li>
        </ul>
        <p>In the figure, try each way. Watch for two links wanting one code (a <strong>collision</strong>).</p>
        <KeyGenExplorer />
        <p>This code turns a number into a base62 code and back again.</p>
        <CodeBlock
          lang="python"
          title="base62.py"
          code={BASE62}
          output={`125 21 125
1000 g8 1000
61 Z 61
62 10 62`}
        />
        <p>
          <strong>In words:</strong> for 1,000, <code>divmod</code> gives 16 and 8, so it keeps <code>8</code>. For 16 it gives 0 and 16, so it keeps <code>g</code>. Reversed, that is <code>g8</code>. Back: 16 × 62 + 8. <code>10**12</code> means 10 to the power 12.
        </p>
        <Trap
          title="“Nobody can guess a short code they were never told”"
          wrong="Codes come straight from a counter. You got g8, so nobody else knows your neighbours."
          right="g9 and ga come right after g8. Anyone can try them all, and can see how fast you grow."
          why="Scramble the number before you encode it. Codes look random and never collide."
        />
        <Callout kind="note" title="Going deeper: how to scramble without collisions">
          Pass the number through a <strong>bijection</strong>: a shuffle where each number goes to exactly one other, and no two share. Use the remainder of (number × A + B) ÷ 62^k, where A shares no factor with 62^k (coprime). Or use a <strong>Feistel network</strong>, a reversible mixing recipe. The first hides order only from casual eyes.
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
          explanation="Deterministic means the same text always gives the same result, which is useful here. The trouble is cutting: many long URLs share one short end. A first collision is as likely as not after about 1.18 × √(number of codes) links: about 73 for 3,844 codes."
        />
      </Section>

      <Section id="design" title="The whole system, one box at a time" eyebrow="Putting it together">
        <p>
          Add one part at a time and say what it buys. More in the lessons on <Link href="/system-design/caching" className="text-indigo-700 underline">caching</Link>, <Link href="/system-design/replication-sharding" className="text-indigo-700 underline">replication and sharding</Link> and{" "}
          <Link href="/system-design/consistent-hashing" className="text-indigo-700 underline">consistent hashing</Link>. In the figure, switch parts on and watch how often the database is read.
        </p>
        <RequestPath />
        <CompareTable
          head={["Part", "Why it is there", "What it costs"]}
          rows={[
            ["Cache (cache-aside): look on the shelf first; if missing, read the database and keep a copy", "A busy 20% of codes often serves most reads. A hit (found on the shelf) skips the database.", "A copy can be out of date after delete or expiry. You must remove it and give it a TTL (time to live)."],
            ["Read replicas: full copies of the database that answer reads", "Copies share the many reads.", "Copies lag behind. A brand new link may give 404 for a moment."],
            ["Sharding by code: each machine holds one part of the table", "One machine cannot hold all the data or writes forever.", "A question that is not by code must ask every part. Adding parts moves data."],
            ["Stateless app servers: they remember nothing between requests", "Any server can take any request, so the load balancer (the door person) can add or remove them.", "They need a helper to hand out unique numbers."],
          ]}
        />
        <Callout kind="intuition" title="301 or 302?">
          Both say “go elsewhere”. A <strong>301</strong> means moved for good, so browsers and CDNs (servers near the user) may remember it. That cuts load and waiting, but repeat clicks may never reach you. A <strong>302</strong> means for now, so clicks keep coming to you. If you count clicks, choose 302, or 301 with a short <span className="font-mono">Cache-Control: max-age</span> (how long to remember).
        </Callout>
        <Trap
          title="“301 is the better redirect, because it is faster”"
          wrong="Use 301. One person clicks 10 times, and your count may say 1."
          right="Use 302 when you count clicks. All 10 reach your server, at the cost of more traffic."
          why="A remembered 301 jumps there without asking you."
        />
        <Callout kind="note" title="Going deeper: sharding by key">
          Hash the code to pick a <strong>shard</strong> (one part of the data), so each look-up touches one shard. <strong>Consistent hashing</strong> lets you add a shard while moving only a few keys.
        </Callout>
      </Section>

      <Section id="extras" title="Viral links, aliases, expiry, click counts and abuse" eyebrow="Beyond the basics">
        <p>One link can get a huge crowd (a <strong>hot key</strong>). Switch the topics in the figure and try the sliders.</p>
        <EdgeCases />
        <ul className="my-3 list-disc space-y-1 pl-5 text-[15px] text-zinc-700">
          <li><b>Analytics:</b> do not count while the user waits. Put a note (code, time, page before, browser) in a queue (a line of jobs) and count later.</li>
          <li><b>Custom aliases:</b> save them in the same table with the same no-duplicates rule. If taken, answer 409 (conflict). Block words your own pages use, such as admin.</li>
          <li><b>Expiry:</b> check the end date on each read. A background cleaner deletes old rows later. A cached copy must not live longer than the link.</li>
        </ul>
        <p>
          Short links can hide scam pages. Limit how fast each user and network address can create links (see <Link href="/system-design/rate-limiting" className="text-indigo-700 underline">rate limiting</Link>). Check target addresses against a list of bad sites, after saving. Keep a kill switch that deletes a code and clears each cache.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "How many signs does a code need for N links?", back: "The smallest k with 62^k ≥ N. 2 signs give 3,844 codes, 3 signs give 238,328." },
            { front: "Reads per second, from new links per day?", back: "New per day ÷ 86,400 = writes per second. Times the read : write ratio = reads per second." },
            { front: "How do you write 1,000 in base62?", back: "1,000 = 16 × 62 + 8. Sign 16 is g, so the code is g8." },
            { front: "Why can hash and truncate give two URLs one code?", back: "Many long URLs share the last few signs. So check and retry." },
            { front: "Why does a cache help so much?", back: "Reads far outnumber writes, and a few busy codes get most clicks." },
            { front: "Is a counter code private because you did not share the next one?", back: "No. Codes go in order: g8, g9, ga. Scramble first." },
            { front: "Is 301 better than 302 because it is faster?", back: "Not if you count clicks: a browser may remember a 301." },
            { front: "One link goes viral. Do more shards help?", back: "No. One key lives on one shard. Make more copies of it." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/caching", title: "Caching", why: "Keeping the shelf fresh." },
            { href: "/system-design/capacity-estimation", title: "Capacity estimation", why: "Quick sums for any system." },
            { href: "/system-design/consistent-hashing", title: "Consistent hashing", why: "Splitting the book over machines." },
            { href: "/dsa/hash-maps", title: "Hash maps", why: "Finding a value by its key." },
            { href: "/system-design/design-autocomplete", title: "Case study: search autocomplete", why: "The next full design: ready-made answers while you type." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Size it first", body: "writes/s = per day ÷ 86,400. reads/s = writes × ratio. total = per day × 365 × years. Code length = smallest k with 62^k ≥ total." },
            { title: "Choose a code method on purpose", body: "Counter: simple, guessable. Hash: collides. Ranges: no collisions. Scramble to hide order." },
            { title: "Reads matter most", body: "Cache, then read copies. Writes go to the main copy." },
            { title: "One key", body: "Split by hash(code) with consistent hashing, so each request asks one shard." },
            { title: "301 or 302", body: "301 is cheaper but can hide repeat clicks. 302 keeps clicks visible. Pick by whether you count them." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How many characters do you need for 100 million new URLs a day over 10 years?",
            a: (
              <p>
                <strong>In short:</strong> seven characters. The total is 1e8 × 365 × 10 = 3.65e11 (365 billion). 62^6 is 5.7e10, too small. 62^7 is 3.5e12, enough.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why base62 and not base64?",
            a: (
              <p>
                <strong>In short:</strong> all 62 letters and digits are safe in a web address. Standard base64 adds <code>+</code> and <code>/</code> (and <code>=</code> to pad), which have special meanings in URLs and may need escaping (rewriting as %-codes). A URL-safe base64 uses <code>-</code> and <code>_</code> instead.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Compare hashing the URL against a counter for generating codes.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a hash needs no counter but can collide; a counter cannot collide but is easy to guess.
                </p>
                <p>
                  A hash gives one URL one code, so repeats are stored once. Cutting it causes collisions, so each write needs a unique check and a retry with a <strong>salt</strong> (a bit of extra text added before hashing). A counter gives the shortest codes, but needs one shared helper and shows the order unless scrambled.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do multiple app servers get unique ids without a database round trip per write?",
            a: (
              <p>
                <strong>In short:</strong> give each server a block of numbers in advance. A range service (ZooKeeper, a counter row, or a key database) lends, say, 1,000 ids at a time. The server hands them out from memory and asks again when they run out. A crash loses the rest of the block, which does no harm with trillions of codes.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A link goes viral and one cache shard melts. What do you do?",
            a: (
              <p>
                <strong>In short:</strong> make more copies of that one link. All requests for one key go to one node, so more shards do not help. Copy hot keys to several cache nodes and pick one at random on each read. Add a 1-second cache inside each app server. If a 301 is acceptable, let a CDN serve it with a short max-age.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you choose between 301 and 302, and what changes if you need exact click counts?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> choose 302 if every click must be counted.
                </p>
                <p>
                  A browser may keep a 301 for a long time and not come back, so those clicks are missed. For exact counts use 302 (or 301 with max-age=0, so the browser asks each time). Record clicks <strong>asynchronously</strong> (without making the user wait): add them to a queue or log, total them in a separate stream job, and keep the redirect free of slow writes.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
