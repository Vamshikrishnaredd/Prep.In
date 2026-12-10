import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ModNDemo, ReplicaDemo, RingDemo, VnodeDemo } from "./widgets/consistent-hashing";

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
        i = bisect.bisect_left(self.points, h(key))   # first point >= hash(key)
        out = []
        for j in range(len(self.points)):
            node = self.owner[self.points[(i + j) % len(self.points)]]
            if node not in out:
                out.append(node)
            if len(out) == replicas:
                break
        return out`;

export default function Lesson() {
  return (
    <>
      <Lead>
        When data or cache entries are spread over many machines, you need a rule that says which machine owns which
        key. The obvious rule, hash modulo the number of servers, works until the number of servers changes, and then
        almost everything moves. Consistent hashing changes the rule so that adding or removing a server moves only
        about 1/N of the keys.
      </Lead>

      <Section id="mod-n" title="Why mod-N falls apart" eyebrow="The problem">
        <p>
          With <Tex>{String.raw`\text{server} = \text{hash}(key) \bmod N`}</Tex>, a key stays put only if its hash gives the same remainder
          modulo N and modulo N+1. That happens for roughly 1 key in N+1, so about <Tex>{String.raw`N/(N+1)`}</Tex> of all keys move when
          you add one server. For a cache, every moved key is a miss that falls through to the database, so a routine
          scale-out looks like a cold start and can overload the backend.
        </p>
        <ModNDemo />
        <Callout kind="pitfall" title="Same story on removal">
          A server crash is a change from N to N-1, so the same mass reshuffle happens exactly when the system is
          already stressed.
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
          Hash both servers and keys onto the same circular space, say 0 to 2^32 - 1 wrapped into a ring. A key is
          owned by the first server you meet walking clockwise from the key&apos;s position. When a server joins, it
          takes over only the arc between itself and its predecessor; keys elsewhere do not change owner. When it
          leaves, its arc goes to its clockwise successor.
        </p>
        <RingDemo />
        <Formula
          tex={String.raw`\mathbb{E}[\text{keys moved}] \approx \frac{K}{N}`}
          label="Expected movement when one server joins or leaves"
          where={[
            ["K", "number of keys"],
            ["N", "number of servers (after the join, or before the leave)"],
          ]}
        />
        <p>
          That is the minimum any scheme can achieve, since the new server must receive about its fair share of
          the keys. Compare the last two readouts in the figure: the ring moves a handful of keys where mod-N moves
          most of them.
        </p>
      </Section>

      <Section id="vnodes" title="Virtual nodes and capacity" eyebrow="Making it balanced">
        <p>
          With one point per server the arcs are random lengths, so some servers own several times more keys than
          others. The fix is to give each physical server many points (virtual nodes) by hashing labels like
          &quot;S3#0&quot;, &quot;S3#1&quot;, and so on. Many small random arcs average out: the imbalance shrinks roughly as
          1/sqrt(v) for v virtual nodes. Vnodes also help recovery, because a failed server&apos;s load spreads across
          many survivors instead of dumping onto one neighbour.
        </p>
        <VnodeDemo />
        <Callout kind="tip" title="Heterogeneous machines">
          Give a machine with twice the capacity twice as many vnodes and it receives about twice the keys. Toggle the
          switch above and check that the ratio is measured against each server&apos;s fair share, not the plain mean.
        </Callout>
        <QuickCheck
          question="Why do production rings use 100 or more virtual nodes per server instead of 1?"
          options={[
            "It makes hashing faster",
            "It evens out the key distribution and spreads a failed node's load over many survivors",
            "It removes the need for a hash function",
            "It guarantees no key ever moves",
          ]}
          answer={1}
          explanation="One point per server gives random, uneven arcs. Many vnodes average the arc lengths out and distribute a failure's load widely. The cost is a larger ring to store and search."
        />
      </Section>

      <Section id="replication" title="Replication and real systems" eyebrow="In practice">
        <p>
          Storage systems also need copies. The standard trick is to store each key on the next R distinct physical
          servers clockwise from its position, skipping extra vnodes of a server already chosen. Amazon Dynamo and
          Cassandra use this, calling the set a preference list.
        </p>
        <ReplicaDemo />
        <p>
          Where you will meet it: Dynamo-style stores (Dynamo, Cassandra, Riak) partition data this way; memcached
          clients such as ketama pick a cache server by ring; CDNs and load balancers use it to send a URL to the
          same edge node so its cache stays warm; and sharded databases and sticky routing use it to limit data
          movement during scale-out.
        </p>
        <Callout kind="note" title="Alternative: rendezvous (highest random weight) hashing">
          For each key, compute hash(key, server) for every server and pick the highest score. Adding or removing a
          server moves only the keys that server wins or held, again about K/N, with no ring, no vnodes and trivially
          even balance. The cost is O(N) work per lookup, which is fine for tens of servers, and why it shows up in
          load balancers and some CDNs.
        </Callout>
      </Section>

      <Section id="code" title="A small implementation" eyebrow="Code">
        <p>
          A sorted list of points plus <code>bisect</code> gives O(log n) lookups; adding a node is O(v log n)
          here because of insertion, which is fine for a sketch.
        </p>
        <CodeBlock title="ring.py" lang="python" code={PY} highlightLines={[22, 23]} />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Mod-N reshuffles almost everything", body: "Changing N moves about N/(N+1) of the keys, causing a cache-miss storm." },
            { title: "Ring ownership", body: "Hash servers and keys onto one circle; a key belongs to the first server clockwise." },
            { title: "Minimal movement", body: "A join or leave moves about K/N keys, only those in the affected arc." },
            { title: "Virtual nodes", body: "Many points per server even out load, spread failures, and encode capacity by weight." },
            { title: "Replication and alternatives", body: "Store on the next R distinct servers; rendezvous hashing gets the same movement with O(N) lookup." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "Why is hash(key) mod N a poor sharding scheme for a cache?", a: "Changing N remaps about N/(N+1) of the keys, so adding or losing a server invalidates nearly the whole cache and sends a surge of misses to the database." },
          { level: "Easy", q: "How does a key find its server on a hash ring?", a: "Hash the key to a position, then walk clockwise to the first server position, wrapping at the end. A sorted array with binary search does it in O(log n)." },
          { level: "Medium", q: "How many keys move when a server is added to a ring of N servers holding K keys?", a: "About K/(N+1) in expectation, namely the keys in the new server's arc, all coming from its successor (or successors, with vnodes). No other key changes owner." },
          { level: "Medium", q: "What are virtual nodes and what problems do they solve?", a: "Each physical server is placed at many ring positions. This evens out arc lengths (imbalance falls roughly as 1/sqrt(v)), spreads a failed node's load across many peers, and lets you weight servers by capacity." },
          { level: "Hard", q: "How do you choose replicas on a ring, and what can go wrong?", a: "Take the next R distinct physical servers clockwise, skipping vnodes of servers already chosen. Pitfalls: replicas in the same rack or zone (use zone-aware skipping) and a hot key that still overloads its coordinator, which hashing alone does not fix." },
          { level: "Hard", q: "Compare consistent hashing with rendezvous hashing.", a: "Both move about K/N keys on membership change. Rendezvous scores every server per key and takes the max: no ring state and naturally uniform, but O(N) per lookup. The ring needs vnodes for balance but looks up in O(log n); jump consistent hash is another option when servers are only numbered 0..N-1." },
        ]}
      />
    </>
  );
}
