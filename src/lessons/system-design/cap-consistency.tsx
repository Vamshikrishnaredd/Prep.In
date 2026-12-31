import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ConsistencyGame, GossipConvergence, PartitionPlayground, QuorumPlayground } from "./widgets/cap-consistency";

/** Two shops, a cut phone line between them, one cake and one customer in each shop. */
function TwoShopsPicture() {
  return (
    <svg
      viewBox="0 0 260 176"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Two cake shops, a cut phone line, one cake, two customers"
    >
      <rect x={8} y={32} width={80} height={46} rx={8} fill="#eef2ff" stroke="#4f46e5" strokeWidth={2} />
      <rect x={172} y={32} width={80} height={46} rx={8} fill="#eef2ff" stroke="#4f46e5" strokeWidth={2} />
      <text x={48} y={60} fontSize={12} textAnchor="middle" fill="#312e81">
        Shop A
      </text>
      <text x={212} y={60} fontSize={12} textAnchor="middle" fill="#312e81">
        Shop B
      </text>
      <line x1={88} y1={55} x2={114} y2={55} stroke="#52525b" strokeWidth={2} />
      <line x1={146} y1={55} x2={172} y2={55} stroke="#52525b" strokeWidth={2} />
      <line x1={122} y1={47} x2={138} y2={63} stroke="#dc2626" strokeWidth={3} />
      <line x1={138} y1={47} x2={122} y2={63} stroke="#dc2626" strokeWidth={3} />
      <text x={130} y={24} fontSize={11} textAnchor="middle" fill="#b91c1c">
        line cut
      </text>
      <rect x={112} y={98} width={36} height={20} rx={4} fill="#f59e0b" />
      <line x1={130} y1={98} x2={130} y2={88} stroke="#b45309" strokeWidth={2.5} />
      <text x={130} y={134} fontSize={11} textAnchor="middle" fill="#92400e">
        1 cake
      </text>
      <line x1={66} y1={102} x2={108} y2={108} stroke="#71717a" strokeWidth={1.5} strokeDasharray="4 3" />
      <line x1={194} y1={102} x2={152} y2={108} stroke="#71717a" strokeWidth={1.5} strokeDasharray="4 3" />
      <circle cx={48} cy={96} r={8} fill="#18181b" />
      <circle cx={212} cy={96} r={8} fill="#18181b" />
      <path d="M34 124 Q48 96 62 124 Z" fill="#18181b" />
      <path d="M198 124 Q212 96 226 124 Z" fill="#18181b" />
      <text x={48} y={140} fontSize={10} textAnchor="middle" fill="#52525b">
        wants it
      </text>
      <text x={212} y={140} fontSize={10} textAnchor="middle" fill="#52525b">
        wants it
      </text>
      <text x={130} y={167} fontSize={11} textAnchor="middle" fill="#18181b">
        refuse, or risk selling twice
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          One owner has two cake shops. Both sell from one shared stock, and after each sale the shops phone each other. One cake is left, and the
          phone line is cut. A customer in each shop asks for that cake. What should the shops do?
        </p>
        <p>Computers that keep copies of data face the same problem.</p>
      </Lead>

      <BigIdea
        hook="When copies cannot talk to each other, a copy must either refuse to answer or risk giving an old answer."
        because="A cut-off copy cannot know what changed on the other side. While the line works, it can ask, so it does not have to choose."
      >
        <TwoShopsPicture />
      </BigIdea>

      <Section id="by-hand" title="Two cake shops, one cake" eyebrow="Start here">
        <p>Each shop writes the stock in its own notebook. It says “1 cake”. Then the line is cut.</p>
        <QuickCheck
          kind="predict"
          question="Can the shops find a rule so that both customers get a true yes-or-no answer, and the cake is not sold twice?"
          options={["Yes, with a clever enough rule", "Yes, if both shops are very careful", "No: a shop must refuse, or risk being wrong"]}
          answer={2}
          explanation="Shop B cannot know whether shop A has sold the cake. It can say “I cannot tell you now”, or it can guess. The table shows both choices."
        />
        <CompareTable
          head={["While the line is cut", "Good part", "Bad part"]}
          rows={[
            ["Choice 1: refuse until the line is back", "Nobody gets a wrong answer", "Customers go home without a cake"],
            ["Choice 2: sell anyway", "Everybody gets an answer", "The cake may be sold twice. Someone must sort it out later"],
          ]}
        />
        <p>With the line cut, no third choice gives both good parts. With the line working, you do not have to choose.</p>

        <p>
          <strong>Now three notebooks instead of one.</strong> A cake costs ₹400. The owner changes the price to ₹450. Each note has a date, and
          the newer date wins. The rule: write the new price in at least 2 of the 3 notebooks. When you read, ask 2 notebooks.
        </p>
        <CompareTable
          head={["Written in", "You ask", "You see", "Right price?"]}
          rows={[
            ["1 and 2", "1 and 2", "450, 450", "yes"],
            ["1 and 2", "1 and 3", "450, 400", "yes"],
            ["1 and 2", "2 and 3", "450, 400", "yes"],
            ["only 1", "only 3", "400", "no"],
          ]}
        />
        <p>
          The safe rule is: notebooks written
          + notebooks asked must be more than the number of notebooks. Here 2 + 2 = 4, and 4 is more than 3.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A shop with its notebook", "replica (a full copy), or node", ""],
            ["The cut phone line", "network partition", "P"],
            ["Refuse, so no wrong answers", "consistency", "C"],
            ["Answer anyway", "availability", "A"],
            ["The 3 notebooks", "number of replicas", "N"],
            ["The 2 you write in", "write quorum", "W"],
            ["The 2 you ask", "read quorum", "R"],
            ["2 + 2 is more than 3", "overlapping quorums", "R + W > N"],
          ]}
        />
        <p>
          A <strong>quorum</strong> is the number of copies that must answer before an operation counts. A system that refuses is called{" "}
          <strong>CP</strong>. A system that answers anyway is called <strong>AP</strong>.
        </p>
      </Section>

      <Section id="cap" title="CAP, stated precisely" eyebrow="Basics">
        <p>
          <strong>CAP</strong> stands for three words. Each one has a narrower meaning than in daily talk.
        </p>
        <ul>
          <li>
            <strong>Consistency</strong>: it behaves as if there were only one copy. A read returns the newest write that was already confirmed. The
            exact name for this is <strong>linearizability</strong>.
          </li>
          <li>
            <strong>Availability</strong>: every request to a machine that has not crashed gets a real answer, not an error.
          </li>
          <li>
            <strong>Partition tolerance</strong>: the system keeps its promises even when messages between machines are lost.
          </li>
        </ul>
        <Trap
          title="“CAP means you pick any two of the three, for good”"
          wrong="“Our database is CA: consistent and available, so it needs no partition tolerance.”"
          right="On a real network you cannot rule out cuts. When a partition happens, you choose between C and A. With no partition you can have both."
          why="Our two shops cannot vote that the phone line will never fail. So “CA” is not a useful label for data spread over machines."
        />
        <p>
          The figure has three replicas, A, B and C. Instead of cakes they store one number, x. Press <strong>Isolate C</strong>, write through A,
          then read through C. Do it once in each mode.
        </p>
        <ul>
          <li>
            In CP mode, C refuses. It can reach only itself, so it is in the <strong>minority</strong> (the smaller side). It cannot prove that its
            value is new.
          </li>
          <li>In AP mode, C answers with the old value.</li>
        </ul>
        <p>
          Then, in AP mode, write on both sides and press <strong>Heal all</strong>. “Heal” means the lines work again. A rule called{" "}
          <strong>last-write-wins</strong> keeps one value and throws the other away without telling anyone.
        </p>
        <PartitionPlayground />
        <QuickCheck
          question="A partition splits a 5-node majority-quorum store into 3 and 2 nodes. What happens to clients of the 2-node side?"
          options={["They keep reading and writing normally", "Their requests fail or time out; the 3-node side keeps serving", "Both sides reject all requests", "The data is lost"]}
          answer={1}
          explanation="A majority of 5 is 3. Only the 3-node side has that many, so the 2-node side refuses, to stay consistent (CP). Nothing that was confirmed is lost. The 2 nodes catch up after the line heals."
        />
      </Section>

      <Section id="quorums" title="Quorums: tuning N, W and R" eyebrow="Core idea">
        <p>
          This is the notebook rule with any numbers. Stores that work this way are called <strong>Dynamo-style</strong>, after an Amazon design.
        </p>
        <p>
          There are <Tex>N</Tex> replicas. A write succeeds after <Tex>W</Tex> of them say “done” (an <strong>acknowledgement</strong>). A read asks{" "}
          <Tex>R</Tex> replicas and takes the newest version it sees. If the two groups must share a replica, the read meets the latest write.
        </p>
        <Formula tex={String.raw`R + W > N \;\Longrightarrow\; |W\text{-set}\cap R\text{-set}| \ge R + W - N \ge 1`} label="Quorum overlap">
          <strong>In words:</strong> suppose asked plus written is more than all the copies. Then the groups share at least R + W − N. With the
          notebooks: 2 + 2 − 3 = 1 shared notebook. The arrow ⟹ means “so”, and ∩ means “in both groups”.
        </Formula>
        <p>
          In the figure, move the sliders and tap replicas to choose which ones you read. A time in ms (thousandths of a second) shows how far each
          replica is. Compare two settings:
        </p>
        <ul>
          <li>
            <Tex>{String.raw`W = N,\ R = 1`}</Tex>: reads are fast, but one dead replica blocks every write.
          </li>
          <li>
            <Tex>{String.raw`W = R = \lceil (N+1)/2 \rceil`}</Tex>: both are a <strong>majority</strong> (more than half). The groups still overlap,
            and both reads and writes survive the most dead replicas. ⌈ ⌉ means “round up”. For N = 3 it gives 2.
          </li>
        </ul>
        <QuorumPlayground />
        <Trap
          title="“R + W > N, so every read is correct”"
          wrong="“N = 3, W = 2, R = 2. The groups overlap, so we have full consistency.”"
          right="Overlap is needed, but it is not enough. You can still read old or surprising values."
          why={
            <>
              Four things can break it. Two writes can happen at once. A write can reach some replicas and then fail. Clocks can pick the wrong winner.
              And a <strong>sloppy quorum</strong> lets stand-in machines accept a write when the usual ones are unreachable. Quorums are a building
              block, not linearizability by themselves.
            </>
          }
        />
      </Section>

      <Section id="eventual" title="Eventual consistency and conflicts" eyebrow="The AP side">
        <p>
          Shop B sold the cake while the line was cut. Later the two notebooks must agree again. An AP system accepts writes on any replica and
          repairs the differences afterwards. The promise is <strong>eventual consistency</strong>: if the writes stop, all replicas end up with the
          same value.
        </p>
        <p>
          The repair work is called <strong>anti-entropy</strong>. Some ways:
        </p>
        <ul>
          <li>
            <strong>Gossip</strong>: every so often, each replica compares notes with another one picked at random.
          </li>
          <li>
            <strong>Read repair</strong>: a read that finds an old copy fixes it.
          </li>
          <li>
            <strong>Hinted handoff</strong>: a helper machine holds a write for a replica that is away, and passes it on later.
          </li>
          <li>
            <strong>Merkle-tree comparison</strong>: replicas compare short fingerprints of blocks of data, to find the blocks that differ.
          </li>
        </ul>
        <p>
          With gossip, a new value usually reaches everyone in about <Tex>{String.raw`O(\log N)`}</Tex> rounds. That means: ten times more replicas
          add only a few rounds.
        </p>
        <p>
          You also need a rule for two writes that did not know about each other (<strong>concurrent</strong> writes). The simplest rule is
          last-write-wins (<strong>LWW</strong>): keep the value with the larger timestamp. It is only as honest as the machines&apos; clocks. In the
          figure, press <strong>Write at a random node</strong> and watch it spread. Then raise the clock skew (how far one clock is off) and press{" "}
          <strong>Skew demo</strong>.
        </p>
        <GossipConvergence />
        <Callout kind="tip" title="Safer than LWW">
          <strong>Version vectors</strong> are small counters, one per replica. They show whether two writes were truly concurrent, so your app can
          merge them. <strong>CRDTs</strong> are data types (counters, sets, registers) built so that merging in any order gives the same result,
          without losing updates. Use LWW only when dropping one of two concurrent writes is acceptable.
        </Callout>
      </Section>

      <Section id="models" title="The consistency ladder and PACELC" eyebrow="Advanced">
        <p>
          Between “one perfect copy” and “anything goes” there are steps, like a ladder. Each step down allows more strange results. It also needs
          less talk between machines. A <strong>consistency model</strong> is the promise made on one step.
        </p>
        <p>
          The game shows short stories of reads and writes, called <strong>histories</strong>. P1, P2 and so on are the clients doing them. Read the
          table first, then pick the strongest model that each history obeys.
        </p>
        <CompareTable
          caption="Consistency models from strongest to weakest"
          head={["Model", "Promise", "Typical cost"]}
          rows={[
            ["Linearizable", "Behaves like one copy, in real clock order", "A trip to a leader (the one replica in charge) or an agreement among replicas on each operation. A cut-off minority cannot serve"],
            ["Sequential", "Everyone sees one same order. Each client's own steps keep their order", "Still needs one global order. Products rarely offer it by name"],
            ["Causal", "A cause is seen before its effect, everywhere", "Must track what depends on what. Can stay available during partitions"],
            ["Session guarantees", "Read-your-writes, and monotonic reads (no going back in time)", "Keep a user on one replica, or pass along a version number. Cheap"],
            ["Eventual", "Replicas agree once writes stop", "Cheapest and fastest. Stays available"],
          ]}
        />
        <ConsistencyGame />

        <Callout kind="note" title="PACELC: the part CAP leaves out">
          If there is a <strong>P</strong>artition, choose <strong>A</strong> or <strong>C</strong>. <strong>E</strong>lse (a normal day, when far replicas still cost time), choose{" "}
          <strong>L</strong>atency (a fast answer) or <strong>C</strong>onsistency. Spanner is PC/EC. Dynamo and Cassandra are PA/EL by default.
          MongoDB depends on its settings: the paper that introduced PACELC put it at PA/EC. DynamoDB lets each read be eventual (cheaper, faster) or strong.
        </Callout>
        <p>
          The code below does a quorum read with read repair. It uses the three notebooks: the new price 450 is in notebooks 1 and 2 only. Each
          notebook has a <code>delay</code>, so that “the fastest R” means something.
        </p>
        <CodeBlock
          lang="python"
          title="Read with a quorum, repair stale replicas"
          code={`class Replica:
    def __init__(self, delay):
        self.delay, self.data = delay, {}
    def get(self, key):
        return self.data[key]                  # (version, value)
    def put(self, key, version, value):
        self.data[key] = (version, value)

def pick_fastest(replicas, R):
    return sorted(replicas, key=lambda r: r.delay)[:R]

def quorum_read(replicas, key, R):
    answers = [(r, r.get(key)) for r in pick_fastest(replicas, R)]   # (replica, (version, value))
    version, value = max((a for _, a in answers), key=lambda a: a[0])
    for r, (v, _) in answers:                                         # read repair
        if v < version:
            r.put(key, version, value)
    return value

notebooks = [Replica(3), Replica(2), Replica(1)]     # notebooks 1, 2, 3
for n in notebooks:
    n.put("cake", 1, 400)
for n in notebooks[:2]:                              # the new price reaches only 1 and 2
    n.put("cake", 2, 450)

print("R=1:", quorum_read(notebooks, "cake", 1))
print("R=2:", quorum_read(notebooks, "cake", 2))
print("notebook 3 now:", notebooks[2].get("cake"))`}
          output={`R=1: 400
R=2: 450
notebook 3 now: (2, 450)`}
        />
        <p>
          <strong>In words:</strong> with R = 1 the code asks only notebook 3, the fastest, and gets the old 400. With R = 2 it asks notebooks 3 and
          2. Version 2 (the newer note) wins, so it returns 450 and writes it into notebook 3. (<code>lambda</code> makes a tiny unnamed function. <code>[:R]</code> takes the first R items.)
        </p>
      </Section>

      <QuickCheck
        question="N = 5, W = 2, R = 2. Which statement is true?"
        options={["Reads are always fresh because W + R = 4", "Reads can be stale because R + W = 4 ≤ N", "Reads are always fresh because W + R > N / 2", "Writes cannot succeed"]}
        answer={1}
        explanation="You need R + W > N = 5. With 4, both replicas you read can be among the 3 that the write did not reach. Then you get the old value."
      />

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "What must a system choose during a network partition?", back: "Consistency (refuse some requests) or availability (answer, maybe with old data)." },
            { front: "When do the two groups of a quorum overlap?", back: "When R + W > N. They share at least R + W − N replicas." },
            { front: "N = 3, W = 2, R = 2. How many replicas must be in both groups?", back: "At least 2 + 2 − 3 = 1." },
            { front: "Why must a cut-off cake shop refuse or gamble?", back: "It cannot know what the other shop sold." },
            { front: "Why can last-write-wins drop the newer write?", back: "Machine clocks disagree. A fast clock gives an older write a larger timestamp, so it wins." },
            { front: "Does CAP let you pick any two of the three for good?", back: "No. You cannot rule out partitions. You choose C or A only while one is happening." },
            { front: "R + W > N. Is every read now linearizable?", back: "No. Concurrent writes, half-failed writes, sloppy quorums and wrong clocks can still give odd values." },
            { front: "What does PACELC add to CAP?", back: "With no partition, you still choose: low latency or consistency." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/replication-sharding", title: "Replication and sharding", why: "Where the copies come from, and why a copy can lag behind." },
            { href: "/system-design/caching", title: "Caching", why: "A cache is one more copy, so it can also be out of date." },
            { href: "/system-design/consistent-hashing", title: "Consistent hashing", why: "Decides which N machines hold each key." },
            { href: "/system-design/message-queues", title: "Message queues", why: "Carry changes to other copies later, when they are reachable." },
            { href: "/system-design/design-payments", title: "Case study: payments", why: "A place where being right beats always answering." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "CAP is about partitions", body: "During a cut, choose consistency (refuse some requests) or availability (serve possibly old data). Without a cut you can have both." },
            { title: "Quorum overlap", body: "R + W > N makes every read group meet every write group. Smaller R or W gives up freshness for speed and availability." },
            { title: "Eventual is not wrong", body: "Replicas agree only with a repair process and a conflict rule. LWW can drop writes. Version vectors and CRDTs avoid that." },
            { title: "Ladder", body: "Pick the weakest model your rules can live with." },
            { title: "PACELC", body: "Even on a good day, stronger consistency costs time. Name both halves when you describe a database." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "State the CAP theorem.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when the network splits, a system must give up either fresh answers or some answers.
                </p>
                <p>
                  Precisely: in an asynchronous network (messages can take any amount of time), a system that must tolerate partitions cannot be both
                  linearizable and always available. During a partition it must reject some requests (C) or return possibly stale data (A). Without a
                  partition both are possible.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Is MySQL with async replicas CP or AP?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> neither label fits cleanly.
                </p>
                <p>
                  With async replicas, the primary (main copy) confirms a write before the others have it. So reads from replicas can be stale, which
                  is not linearizable. And all writes depend on the one primary. CAP labels belong to an operation and its settings, not to a product.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does R + W > N give overlap, and what does it not give you?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the two groups are too big to stay apart, but overlap alone is not full consistency.
                </p>
                <p>
                  Any W-set and R-set taken from the same N replicas share at least R + W − N members. So a read reaches the latest acknowledged
                  write. It does not guarantee linearizability. Concurrent writes, partly failed writes, sloppy quorums and clock-based conflict rules
                  can still produce odd results.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Explain PACELC and give examples.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> CAP covers the bad day, and PACELC adds the normal day.
                </p>
                <p>
                  If Partition: Availability or Consistency. Else: Latency or Consistency. Spanner is PC/EC. Cassandra and Dynamo default to PA/EL. A
                  single-leader store that waits for its followers (synchronous replication) is PC/EC. DynamoDB lets you choose strong or eventual
                  reads per request.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Last-write-wins loses a write that happened later in real time. How?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the machines&apos; clocks do not agree.
                </p>
                <p>
                  A node with a fast clock stamps an older write with a larger timestamp. At merge time that older write wins, and the newer one is
                  thrown away. Use version vectors to detect concurrent writes (logical clocks, which are counters, give an order without real time),
                  or CRDTs to merge them.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How would you give users read-your-writes on an eventually consistent store?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> make each user read from a copy that already has their change.
                </p>
                <p>
                  Send a user&apos;s reads to the replica that took their write (sticky sessions). Or return a version or timestamp token with the
                  write, and make reads wait until the replica has caught up to it. Or read from the leader for a short time after a write. This is a
                  session guarantee. It is cheaper than linearizability and enough for most screens.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
