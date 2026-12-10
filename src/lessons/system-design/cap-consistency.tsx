import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ConsistencyGame, GossipConvergence, PartitionPlayground, QuorumPlayground } from "./widgets/cap-consistency";

export default function Lesson() {
  return (
    <>
      <Lead>
        Replicate data across machines and the network will eventually cut some of them off from each other. The CAP theorem says what you can do
        then: refuse to answer, or answer with possibly stale data. Most of the interview is knowing what that means precisely, and what the
        consistency spectrum looks like on either side of that choice.
      </Lead>

      <Section id="cap" title="CAP, stated precisely" eyebrow="Basics">
        <p>
          <strong>Consistency</strong> here means linearizability: every read returns the latest acknowledged write, as if there were one copy.{" "}
          <strong>Availability</strong> means every request to a non-failed node gets a non-error response. <strong>Partition tolerance</strong> means
          the system keeps its promises despite dropped messages between nodes.
        </p>
        <Callout kind="definition" title="The theorem, correctly">
          Partitions are not optional on a real network, so you do not pick two of three. <em>When a partition happens</em>, you choose between C and A.
          With no partition you can have both. &quot;CA system&quot; is not a meaningful category for anything distributed.
        </Callout>
        <p>
          Play with it below. Isolate replica C, write through A, then read through C. In CP mode C refuses (it sits in the minority and cannot
          prove it is current). In AP mode C answers with the old value. Then in AP mode write on both sides and heal the link: last-write-wins
          keeps one write and silently discards the other.
        </p>
        <PartitionPlayground />
        <QuickCheck
          question="A partition splits a 5-node majority-quorum store into 3 and 2 nodes. What happens to clients of the 2-node side?"
          options={["They keep reading and writing normally", "Their requests fail or time out; the 3-node side keeps serving", "Both sides reject all requests", "The data is lost"]}
          answer={1}
          explanation="A majority quorum needs 3 of 5. Only the 3-node side can form one, so the minority gives up availability to preserve consistency (CP). Nothing is lost: the minority catches up after healing."
        />
      </Section>

      <Section id="quorums" title="Quorums: tuning N, W and R" eyebrow="Core idea">
        <p>
          Dynamo-style stores keep <Tex>N</Tex> replicas. A write succeeds after <Tex>W</Tex> acknowledgements and a read queries <Tex>R</Tex> replicas,
          returning the newest version it sees. If the sets must intersect, the read always touches at least one replica with the latest write:
        </p>
        <Formula tex={String.raw`R + W > N \;\Longrightarrow\; |W\text{-set}\cap R\text{-set}| \ge R + W - N \ge 1`} label="Quorum overlap" />
        <p>
          Drag the sliders and click replicas to choose the read set. Notice the trade: <Tex>{String.raw`W = N,\ R = 1`}</Tex> makes reads fast but a
          single dead replica blocks writes; <Tex>{String.raw`W = R = \lceil (N+1)/2 \rceil`}</Tex> tolerates the most failures while still overlapping.
        </p>
        <QuorumPlayground />
        <Callout kind="pitfall" title="Overlap is necessary, not sufficient">
          Even with R + W &gt; N, sloppy quorums, concurrent writes, clock-based conflict resolution, or a write that failed halfway (leaving some
          replicas ahead) can still return stale or surprising values. Quorums give you a building block, not linearizability by themselves.
        </Callout>
      </Section>

      <Section id="eventual" title="Eventual consistency and conflicts" eyebrow="The AP side">
        <p>
          AP systems accept writes anywhere and repair divergence in the background with <strong>anti-entropy</strong>: gossip, read repair, hinted
          handoff, Merkle-tree comparison. Replicas converge in roughly <Tex>{String.raw`O(\log N)`}</Tex> gossip rounds, but you also need a rule for
          concurrent writes. The simplest, <strong>last-write-wins</strong>, keeps the larger timestamp, which is only as honest as your clocks.
        </p>
        <GossipConvergence />
        <Callout kind="tip" title="Safer than LWW">
          Version vectors detect true concurrency so the app (or a merge function) can resolve it; CRDTs (counters, sets, registers) are designed so that
          merges commute and converge without losing updates. Use LWW only when dropping a concurrent write is acceptable.
        </Callout>
      </Section>

      <Section id="models" title="The consistency ladder and PACELC" eyebrow="Advanced">
        <p>
          Between &quot;one perfect copy&quot; and &quot;anything goes&quot; sits a ladder. Each rung allows strictly more histories than the one above,
          and the cheaper rungs need less coordination. Try to classify the histories below.
        </p>
        <ConsistencyGame />
        <CompareTable
          caption="Consistency models from strongest to weakest"
          head={["Model", "Guarantee", "Typical cost"]}
          rows={[
            ["Linearizable", "Real-time order, behaves like one copy", "Consensus or leader round trip on each op; unavailable in a minority partition"],
            ["Sequential", "One global order consistent with each process's order", "Still needs global ordering; rarely offered by name"],
            ["Causal", "Cause precedes effect everywhere", "Dependency tracking; can stay available during partitions"],
            ["Session guarantees", "Read-your-writes, monotonic reads", "Sticky sessions or version tokens; cheap"],
            ["Eventual", "Replicas converge if writes stop", "Cheapest; fastest and always available"],
          ]}
        />
        <Callout kind="note" title="PACELC: the part CAP leaves out">
          If there is a <strong>P</strong>artition, choose <strong>A</strong> or <strong>C</strong>; <strong>E</strong>lse (normal operation) choose{" "}
          <strong>L</strong>atency or <strong>C</strong>onsistency. Even with a healthy network, waiting for far-away replicas costs milliseconds (see the
          latencies in the quorum figure). Spanner is PC/EC; Dynamo and Cassandra are PA/EL by default; MongoDB defaults lean PC/EC; DynamoDB offers
          eventually consistent reads (cheaper, faster) or strongly consistent reads per request.
        </Callout>
        <CodeBlock
          lang="python"
          title="Read with a quorum, repair stale replicas"
          code={`def quorum_read(replicas, key, R):
    answers = [(r, r.get(key)) for r in pick_fastest(replicas, R)]   # (replica, (version, value))
    version, value = max((a for _, a in answers), key=lambda a: a[0])
    for r, (v, _) in answers:                                         # read repair
        if v < version:
            r.put(key, version, value)
    return value`}
        />
      </Section>

      <QuickCheck
        question="N = 5, W = 2, R = 2. Which statement is true?"
        options={["Reads are always fresh because W + R = 4", "Reads can be stale because R + W = 4 ≤ N", "Reads are always fresh because W + R > N / 2", "Writes cannot succeed"]}
        answer={1}
        explanation="You need R + W > N = 5. With 4, a read set of 2 can be entirely among the 3 replicas the write did not reach, so it can return the old value."
      />

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "CAP is about partitions", body: "During a partition choose consistency (reject requests) or availability (serve possibly stale data). Without a partition you get both." },
            { title: "Quorum overlap", body: "R + W > N forces every read set to intersect every write set. Smaller R or W trades freshness for latency and availability." },
            { title: "Eventual is not wrong", body: "Convergence needs anti-entropy plus a conflict rule. LWW can drop writes and depends on clocks; version vectors and CRDTs avoid that." },
            { title: "Ladder", body: "Linearizable > sequential > causal > session guarantees > eventual. Pick the weakest model your invariants tolerate." },
            { title: "PACELC", body: "Even when healthy, stronger consistency costs latency. Name both halves when you classify a database." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "State the CAP theorem.", a: "In an asynchronous network, a system that must tolerate partitions cannot be both linearizable and always available: when a partition occurs, it must reject some requests (C) or return possibly stale data (A). Without a partition both are possible." },
          { level: "Easy", q: "Is MySQL with async replicas CP or AP?", a: "Neither label fits cleanly. Reads from replicas are stale during lag (not linearizable), and the primary is a single point for writes. CAP classification is per operation and configuration, not per product." },
          { level: "Medium", q: "Why does R + W > N give overlap, and what does it not give you?", a: "Any W-set and R-set drawn from N replicas share at least R + W - N members, so a read sees the latest acknowledged write. It does not guarantee linearizability: concurrent writes, partially failed writes, sloppy quorums, and clock-based resolution can still produce anomalies." },
          { level: "Medium", q: "Explain PACELC and give examples.", a: "If Partition: Availability vs Consistency; Else: Latency vs Consistency. Spanner is PC/EC, Cassandra and Dynamo default to PA/EL, a single-leader store with synchronous replication is PC/EC, and DynamoDB lets you choose strong or eventual reads per request." },
          { level: "Hard", q: "Last-write-wins loses a write that happened later in real time. How?", a: "Timestamps come from unsynchronized clocks. A node with a fast clock stamps an older write with a larger timestamp, so on merge it wins and the genuinely newer write is discarded. Use logical clocks or version vectors to detect concurrency, or CRDTs to merge it." },
          { level: "Hard", q: "How would you give users read-your-writes on an eventually consistent store?", a: "Route a user's reads to the replica that took their write (sticky sessions), or return a version or timestamp token with the write and have reads wait until the replica has caught up to it, or read from the leader for a short window after writes. It is a session guarantee: cheaper than linearizability and enough for most UIs." },
        ]}
      />
    </>
  );
}
