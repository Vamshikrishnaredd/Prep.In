import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ModNDemo, ReplicaDemo, RingDemo, VnodeDemo } from "./widgets/consistent-hashing";

/** A clock with cupboards at 4, 8 and 12, a new one at 2, and the only stretch that changes owner. */
function ClockPicture() {
  const parcels = [
    [145, 39],
    [180, 100],
    [145, 161],
    [110, 170],
    [75, 161],
    [40, 100],
    [49, 65],
    [75, 39],
  ];
  return (
    <svg
      viewBox="0 0 220 200"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A clock face with cupboards at 4, 8 and 12. A new cupboard at 2 takes only the parcels between 12 and 2."
    >
      <circle cx={110} cy={100} r={70} fill="none" stroke="#d4d4d8" strokeWidth={3} />
      <path d="M 110 30 A 70 70 0 0 1 171 65" fill="none" stroke="#ea580c" strokeWidth={8} />
      {parcels.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={3} fill="#52525b" />
      ))}
      <rect x={103} y={23} width={14} height={14} rx={3} fill="#4f46e5" />
      <rect x={164} y={128} width={14} height={14} rx={3} fill="#4f46e5" />
      <rect x={42} y={128} width={14} height={14} rx={3} fill="#4f46e5" />
      <rect x={164} y={58} width={14} height={14} rx={3} fill="#ea580c" />
      <text x={110} y={16} fontSize={11} textAnchor="middle" fill="#3730a3">
        at 12
      </text>
      <text x={182} y={150} fontSize={11} fill="#3730a3">
        at 4
      </text>
      <text x={38} y={150} fontSize={11} textAnchor="end" fill="#3730a3">
        at 8
      </text>
      <text x={182} y={62} fontSize={11} fill="#c2410c">
        new, 2
      </text>
      <text x={110} y={97} fontSize={11} textAnchor="middle" fill="#c2410c">
        only this part
      </text>
      <text x={110} y={111} fontSize={11} textAnchor="middle" fill="#c2410c">
        changes owner
      </text>
    </svg>
  );
}

const CLOCK = `import bisect   # finds a place in a sorted list, fast

# Rule 1: parcel number % number of cupboards (% = remainder)
stay = [p for p in range(12) if p % 3 == p % 4]
print("Divide rule: stay", stay, "- moved", 12 - len(stay), "of 12")

# Rule 2: the clock
def owner(hour, cupboards):
    i = bisect.bisect_left(cupboards, hour)   # first cupboard >= hour
    return cupboards[i % len(cupboards)]      # past the end: wrap round

old, new = [4, 8, 12], [2, 4, 8, 12]
moved = [h for h in range(1, 13) if owner(h, old) != owner(h, new)]
print("Clock rule: moved hours", moved, "-", len(moved), "of 12")`;

const PY = `import bisect, hashlib

def h(s: str) -> int:
    return int.from_bytes(hashlib.md5(s.encode()).digest()[:8], "big")

class Ring:
    def __init__(self, vnodes=100):
        self.vnodes, self.points, self.owner = vnodes, [], {}

    def add(self, node, weight=1):
        for i in range(int(self.vnodes * weight)):
            p = h(f"{node}#{i}")
            bisect.insort(self.points, p)
            self.owner[p] = node

    def remove(self, node):
        self.points = [p for p in self.points if self.owner[p] != node]
        self.owner = {p: n for p, n in self.owner.items() if n != node}

    def get(self, key, replicas=1):
        i = bisect.bisect_left(self.points, h(key))   # first place >= hash(key)
        out = []
        for j in range(len(self.points)):
            node = self.owner[self.points[(i + j) % len(self.points)]]
            if node not in out:
                out.append(node)
            if len(out) == replicas:
                break
        return out

ring = Ring()                          # 100 places per server
for name in ["A", "B", "C"]:
    ring.add(name)

keys = [f"parcel-{i}" for i in range(1000)]
before = {k: ring.get(k)[0] for k in keys}   # owner of each key

ring.add("D")                          # a 4th server joins
moved = [k for k in keys if ring.get(k)[0] != before[k]]
print("moved:", len(moved), "of", len(keys))
print("new owners of moved keys:", {ring.get(k)[0] for k in moved})
print("3 copies of parcel-7:", ring.get("parcel-7", replicas=3))`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A shop keeps parcels in 3 cupboards. A rule says which cupboard holds which parcel. One day a 4th cupboard arrives. How many parcels must
          you carry to a new place?
        </p>
        <p>
          Computers have the same problem when they share data between many machines. The obvious rule moves almost everything.{" "}
          <strong>Consistent hashing</strong> is a rule that moves only a small part.
        </p>
      </Lead>

      <BigIdea
        hook="Put the machines and the data on one clock face. Each item goes clockwise to the next machine."
        because="A new machine only cuts one stretch of the clock in two. Everything outside that stretch keeps its old owner."
      >
        <ClockPicture />
      </BigIdea>

      <Section id="by-hand" title="12 parcels and a new cupboard" eyebrow="Start here">
        <p>
          You have 12 parcels, numbered 0 to 11, and cupboards 0, 1 and 2. The rule: divide the parcel number by the number of cupboards. The{" "}
          <strong>remainder</strong> (what is left over) is the cupboard. So parcel 7 goes to cupboard 1, because 7 ÷ 3 leaves 1.
        </p>
        <QuickCheck
          kind="predict"
          question="A 4th cupboard arrives, so you now divide by 4. A fair share for it is 3 parcels. How many of the 12 parcels change cupboard?"
          options={["3", "4", "6", "9"]}
          answer={3}
          explanation="9. Only parcels 0, 1 and 2 give the same remainder for 3 and for 4. The table below shows all 12."
        />
        <CompareTable
          head={["Parcel", "Old (÷ 3)", "New (÷ 4)", "Moves?"]}
          rows={[
            ["0", "0", "0", "no"],
            ["1", "1", "1", "no"],
            ["2", "2", "2", "no"],
            ["3", "0", "3", "yes"],
            ["4", "1", "0", "yes"],
            ["5", "2", "1", "yes"],
            ["6", "0", "2", "yes"],
            ["7", "1", "3", "yes"],
            ["8", "2", "0", "yes"],
            ["9", "0", "1", "yes"],
            ["10", "1", "2", "yes"],
            ["11", "2", "3", "yes"],
          ]}
          caption="The number in each cell is the cupboard."
        />
        <p>
          Now try a better rule: a clock face. Cupboards stand at 4, 8 and 12 o&apos;clock. Each parcel gets an hour from 1 to 12. It walks clockwise
          to the next cupboard. A parcel exactly at a cupboard stays there. Then a new cupboard is put at 2 o&apos;clock.
        </p>
        <CompareTable
          head={["Parcel hours", "Before", "After"]}
          rows={[
            ["1, 2", "at 4", "at 2"],
            ["3, 4", "at 4", "at 4"],
            ["5 to 8", "at 8", "at 8"],
            ["9 to 12", "at 12", "at 12"],
          ]}
          caption="Only 2 of the 12 parcels move, both from cupboard 4 to the new one."
        />
        <p>This short program checks both rules.</p>
        <CodeBlock
          title="Both rules on 12 parcels"
          lang="python"
          code={CLOCK}
          output={`Divide rule: stay [0, 1, 2] - moved 9 of 12
Clock rule: moved hours [1, 2] - 2 of 12`}
        />
        <p>
          <strong>In words:</strong> <code>owner</code> finds the first cupboard at or after the hour. Hours 1 and 2 used to find 4, and now find 2.
        </p>
        <p>The catch: only the cupboard at 4 got help. The four cupboards now hold 2, 2, 4 and 4 parcels. We fix that later.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A parcel", "a key (the name of one piece of data)"],
            ["A cupboard", "a server (a computer that holds data)"],
            ["The remainder rule", "mod N (N = number of servers)"],
            ["The clock face", "the hash ring"],
            ["An hour on the clock", "a hash value (next section)"],
            ["Several places per cupboard", "virtual nodes"],
          ]}
        />
      </Section>

      <Section id="mod-n" title="Why mod-N falls apart" eyebrow="The problem">
        <p>
          Real keys are names, not numbers 0 to 11. So we first use a <strong>hash</strong> function. It turns any name into a big number that looks
          random. The same name always gives the same number. Then <strong>mod</strong> takes the remainder:
        </p>
        <p>
          <Tex>{String.raw`\text{server} = \text{hash}(key) \bmod N`}</Tex>
        </p>
        <p>Now add one server. A key stays only if it has the same remainder for N and for N + 1. That is rare.</p>
        <Formula
          tex={String.raw`\text{share of keys that move} \approx \frac{N}{N+1}`}
          label="Mod-N, when one server is added"
          where={[["N", "number of servers before the new one"]]}
        >
          <strong>In words:</strong> with 3 cupboards going to 4, the share is 3 ÷ 4. That is 9 of our 12 parcels.
        </Formula>
        <p>
          This hurts most with a <strong>cache</strong>: a fast store that keeps copies of answers close by. A moved key is not found on its new
          server. That is called a <strong>miss</strong>, and the question goes to the slow database. So adding one server can act like switching the
          cache off. The database may be overloaded.
        </p>
        <p>Add and remove servers below. A black outline marks each key that moved.</p>
        <ModNDemo />
        <Callout kind="pitfall" title="Same story on removal">
          A crashed server changes N to N − 1. The same big reshuffle happens, exactly when the system is already in trouble.
        </Callout>
        <QuickCheck
          question="A cache cluster uses hash(key) mod 9 and you add a 10th server. Roughly what fraction of cached keys now map to a different server?"
          options={["About 10%", "About 50%", "About 90%", "Exactly 0%, since mod preserves ownership"]}
          answer={2}
          explanation="A key keeps its server only when hash mod 9 equals hash mod 10, which is about 1 in 10. So about 9/10 of the keys move."
        />
      </Section>

      <Section id="ring" title="The hash ring" eyebrow="The idea">
        <p>
          The clock had 12 hours. A real <strong>hash ring</strong> has billions of positions, for example 0 to 2³² − 1. After the last position comes
          0 again, so the line bends into a circle.
        </p>
        <ul>
          <li>Hash each server&apos;s name. That gives its place on the ring.</li>
          <li>Hash each key. That gives its place too.</li>
          <li>A key belongs to the first server you meet going clockwise.</li>
          <li>A new server takes only the stretch behind it, back to the previous server.</li>
          <li>A server that leaves gives its stretch to the next one clockwise.</li>
        </ul>
        <p>A stretch of the ring is also called an <strong>arc</strong>. Press a server button below. Watch which keys change owner.</p>
        <RingDemo />
        <Formula
          tex={String.raw`\mathbb{E}[\text{keys moved}] \approx \frac{K}{N}`}
          label="Keys moved when one server joins or leaves"
          where={[
            [String.raw`\mathbb{E}[\ldots]`, "the average over many possible ring layouts"],
            ["K", "number of keys"],
            ["N", "number of servers (after a join, or before a leave)"],
          ]}
        >
          <strong>In words:</strong> only one server&apos;s fair share moves. For the clock, 12 keys ÷ 4 servers = 3 on average. We saw 2, because this
          one stretch was short.
        </Formula>
        <p>
          On average, no rule that keeps the shares even can move fewer. The new server has to receive its fair share. 
        </p>
      </Section>

      <Section id="vnodes" title="Virtual nodes and capacity" eyebrow="Making it balanced">
        <p>
          With one place per server, the stretches have random lengths. Some servers can own several times more keys than others. The fix: give each
          server many places. Hash the labels &quot;S3#0&quot;, &quot;S3#1&quot; and so on, all for server S3. Each extra place is a{" "}
          <strong>virtual node</strong> (vnode for short). It is not a new machine.
        </p>
        <p>Give our four cupboards A, B, C and D three places each, one per hour, in a mixed order:</p>
        <CompareTable
          head={["Cupboard", "Its hours", "If A leaves"]}
          rows={[
            ["A", "1, 5, 9", "(gone)"],
            ["B", "2, 7, 12", "gets hour 1"],
            ["C", "3, 6, 11", "gets hour 5"],
            ["D", "4, 8, 10", "gets hour 9"],
          ]}
        />
        <p>
          Every cupboard holds 3 parcels. When A leaves, its 3 parcels go to 3 different cupboards. No single neighbour
          takes them all.
        </p>
        <Callout kind="note" title="Going deeper: how fast it evens out">
          Real places come from a hash, so shares are never perfectly equal. With v places per server, the unevenness shrinks roughly as 1/√v. So 100
          places give about 10 times less unevenness than 1.
        </Callout>
        <p>Drag the slider from 1 upward. Watch the bars come close to the dashed fair share.</p>
        <VnodeDemo />
        <Trap
          title="“the ring by itself shares keys evenly”"
          wrong="Each server has one place on the ring, so each gets one quarter of the keys."
          right="Our clock with places at 2, 4, 8 and 12 held 2, 2, 4 and 4 parcels. Give each server many places."
          why="One random place per server gives uneven stretches. Many small stretches average out."
        />
        <Callout kind="tip" title="Bigger machines">
          A machine twice as big can get twice as many places. It then receives about twice the keys. Flip the switch in the figure to try it. Compare each server with its own
          fair share.
        </Callout>
        <QuickCheck
          question="Why do production rings give each server many virtual nodes instead of 1?"
          options={[
            "It makes hashing faster",
            "It evens out the key distribution and spreads a failed node's load over many survivors",
            "It removes the need for a hash function",
            "It guarantees no key ever moves",
          ]}
          answer={1}
          explanation="One place per server gives random, uneven stretches. Many places average the lengths out and spread a failed server's work widely. The cost is a bigger ring to store and search. The best number differs between systems."
        />
      </Section>

      <Section id="replication" title="Replication and real systems" eyebrow="In practice">
        <p>
          If a server dies, its data should not die with it. So a database keeps copies, called <strong>replicas</strong>. Start at the key and walk
          clockwise. Take the next R <em>different</em> real servers (R = the number of copies). Skip another place of a server you already chose.
        </p>
        <p>
          Amazon&apos;s Dynamo and the Cassandra database work this way. Dynamo calls the list of servers for a key its <strong>preference list</strong>.
          Move the key and R below, and follow the numbers round the ring.
        </p>
        <ReplicaDemo />
        <p>Where you will meet the ring:</p>
        <ul>
          <li>Databases like Dynamo, Cassandra and Riak split their data this way.</li>
          <li>Tools that talk to memcached (a cache program), such as ketama, pick a server by ring.</li>
          <li>Load balancers (they hand out requests) and CDNs (copies of web files in many cities) use it too. One web address goes to one machine.</li>
          <li>Split databases and “same user, same server” routing use it to move less data when they grow.</li>
        </ul>
        <Callout kind="note" title="Going deeper: rendezvous (highest random weight) hashing">
          There is another way with no ring. For each key, compute a score, hash(key, server), for every server. The highest score wins. A join or leave
          moves only the keys that server wins or held, about K/N. It needs no vnodes and balances evenly on average. The cost is one score per server,
          O(N), for each lookup. That is fine for tens of servers, so some load balancers and CDNs use it.
        </Callout>
      </Section>

      <Section id="code" title="A small implementation" eyebrow="Code">
        <p>
          This class keeps all places in a sorted list and finds a key&apos;s owner with <code>bisect</code>. Then it adds a 4th server to 3 and counts
          the moved keys. <code>md5</code> is the hash function here, and <code>%</code> wraps round the ring.
        </p>
        <CodeBlock
          title="ring.py"
          lang="python"
          code={PY}
          highlightLines={[22, 23]}
          output={`moved: 229 of 1000
new owners of moved keys: {'D'}
3 copies of parcel-7: ['B', 'C', 'D']`}
        />
        <p>
          <strong>In words:</strong> 229 of 1,000 keys moved, close to the fair share of 250. All of them went to D, the newcomer. parcel-7 is stored on
          B, C and D.
        </p>
        <Callout kind="note" title="Going deeper: what the code costs">
          A lookup with one copy is O(log n), where n is the number of places: each step halves the list. Adding a server is slower. <code>insort</code>{" "}
          finds the spot fast, but must then shift the list, so each insert can take O(n). That is fine for a sketch.
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Who owns a key on a hash ring?", back: "The first server clockwise from the key's place. Past the end, wrap to the start." },
            { front: "Share of keys moved when mod N goes to N + 1?", back: "About N/(N+1). From 3 to 4 servers: 3/4." },
            { front: "Keys moved when one server joins or leaves a ring?", back: "About K/N on average: K keys, N servers (counting the one that joins or leaves)." },
            { front: "Why does a new server on the ring move so few keys?", back: "It only takes the stretch between the previous server and itself. All other keys keep their owner." },
            { front: "Why give each server many places (virtual nodes)?", back: "Shares get more even, and a dead server's keys spread over many others. Bigger machines can get more places." },
            { front: "Is one place per server enough for even shares?", back: "No. Places at 2, 4, 8 and 12 o'clock give shares of 2, 2, 4 and 4." },
            { front: "Do copies go to the next R places on the ring?", back: "Not quite. They go to the next R different real servers. Skip repeat places of a server." },
            { front: "Cupboards at 4, 8, 12. Add one at 2. Which of hours 1–12 move?", back: "Only hours 1 and 2, from 4 to 2. That is 2 of 12." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/replication-sharding", title: "Replication and sharding", why: "Splitting data across machines, and keeping copies." },
            { href: "/system-design/caching", title: "Caching", why: "Why a flood of misses hurts the database." },
            { href: "/system-design/load-balancing", title: "Load balancing", why: "Another place where each request must pick a server." },
            { href: "/dsa/binary-search", title: "Binary search", why: "How bisect finds the next place in O(log n)." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Mod-N reshuffles almost everything", body: "Adding a server to N moves about N/(N+1) of the keys. A cache then gets a storm of misses." },
            { title: "Ring ownership", body: "Hash servers and keys onto one circle. A key belongs to the first server clockwise." },
            { title: "Small movement", body: "A join or leave moves about K/N keys, only those in the affected stretch." },
            { title: "Virtual nodes", body: "Many places per server even out the load, spread failures, and give bigger machines more work." },
            { title: "Replication and alternatives", body: "Store on the next R different servers. Rendezvous hashing moves as little, with O(N) lookup." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is hash(key) mod N a poor sharding scheme for a cache?",
            a: (
              <>
                <strong>In short:</strong> changing the server count moves almost every key. Adding one server to N remaps about N/(N+1) of them, and
                losing one remaps about (N−1)/N. Nearly the whole cache misses, and the database gets a surge.
              </>
            ),
          },
          {
            level: "Easy",
            q: "How does a key find its server on a hash ring?",
            a: (
              <>
                <strong>In short:</strong> go clockwise from the key to the first server. Hash the key to a position, then find the first server
                position at or after it, wrapping at the end. A sorted array with binary search does it in O(log n).
              </>
            ),
          },
          {
            level: "Medium",
            q: "How many keys move when a server is added to a ring of N servers holding K keys?",
            a: (
              <>
                <strong>In short:</strong> about one fair share. In expectation it is K/(N+1), the keys that now fall to the new server. They come from
                the next server clockwise (from several, with vnodes). No other key changes owner.
              </>
            ),
          },
          {
            level: "Medium",
            q: "What are virtual nodes and what problems do they solve?",
            a: (
              <>
                <strong>In short:</strong> each real server gets many places on the ring. This evens out the stretch lengths (imbalance falls roughly as
                1/√v), spreads a failed server&apos;s load over many others, and lets you give bigger servers more weight.
              </>
            ),
          },
          {
            level: "Hard",
            q: "How do you choose replicas on a ring, and what can go wrong?",
            a: (
              <>
                <strong>In short:</strong> take the next R different real servers clockwise. Skip repeat places of servers already chosen. One risk:
                all copies sit in the same rack or zone (a part of a data centre that can fail together), so also skip by zone. Another: a{" "}
                <strong>hot key</strong> (very popular) still overloads its <strong>coordinator</strong>, the server that handles its requests. Hashing
                alone does not fix that.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Compare consistent hashing with rendezvous hashing.",
            a: (
              <>
                <strong>In short:</strong> both move about K/N keys when servers change. Rendezvous scores every server for each key and takes the
                highest: no ring to store, naturally even, but O(N) per lookup. The ring needs vnodes for balance but looks up in O(log n). Jump
                consistent hash is another choice when servers are only numbered 0 to N−1.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
