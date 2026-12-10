import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { FailoverLab, FanoutTail, ReplicationLag, ReshardingCost, ShardingHotspots } from "./widgets/replication-sharding";

export default function ReplicationSharding() {
  return (
    <>
      <Lead>
        <p>
          A single database eventually runs out of something: read capacity, write capacity, disk, or the patience of whoever is on call when it
          dies. <strong>Replication</strong> copies the same data to several machines (for reads and survival); <strong>sharding</strong> splits
          different data across machines (for writes and size). Interviewers expect you to know both, and especially their failure modes: stale
          reads, lost writes on failover, hot partitions and expensive resharding.
        </p>
      </Lead>

      <Section id="replication" title="Leader–follower replication" eyebrow="Basics">
        <p>
          The most common setup: one <strong>leader</strong> (primary) accepts all writes and appends them to a log; <strong>followers</strong>{" "}
          (replicas) replay that log. Reads can go to any copy. You get read scaling, a hot standby for failover, and copies closer to users.
        </p>
        <ReplicationLag />
        <p>
          With asynchronous replication, followers are <em>eventually</em> consistent: they converge, but at any instant they may be behind.
          Three guarantees fix the most visible anomalies:
        </p>
        <ul>
          <li>
            <strong>Read-your-writes</strong>: after you write, your reads see it. Route a user&apos;s reads to the leader for a short time after
            they write, or remember the log position of their last write and only read from replicas that have reached it.
          </li>
          <li>
            <strong>Monotonic reads</strong>: you never see time go backwards (new value, then old). Pin each user to one replica.
          </li>
          <li>
            <strong>Consistent prefix</strong>: you see writes in an order that makes sense (an answer never before its question). Keep causally
            related writes in the same partition.
          </li>
        </ul>
        <QuickCheck
          question="A user edits their bio, gets 'Saved!', reloads the page and sees the old bio. Five seconds later the new bio appears. What is the most likely cause?"
          options={[
            "The write was lost and then retried",
            "The read was served by a follower that hadn't applied the write yet",
            "The browser cached the old page",
            "Two leaders accepted conflicting writes",
          ]}
          answer={1}
          explanation={
            <>
              Classic replication lag: the write was acknowledged by the leader, the reload read from an asynchronous follower that was a few seconds
              behind. (A browser cache could do it too, but would not fix itself on the server&apos;s timeline.) Fix with read-your-writes routing.
            </>
          }
        />
      </Section>

      <Section id="sync-async" title="Synchronous vs asynchronous, and failover" eyebrow="Core">
        <p>
          When does the leader say &quot;OK&quot;? That one choice trades write latency against durability, and it decides what a failover can
          lose.
        </p>
        <FailoverLab />
        <CompareTable
          head={["", "Asynchronous", "Semi-synchronous", "Synchronous (all)"]}
          rows={[
            ["Leader acks after", "Writing locally", "At least one follower has it", "Every follower has it"],
            ["Write latency", "Lowest", "+ one round trip to the fastest follower", "Set by the slowest follower"],
            ["Data lost on failover", "Recent acknowledged writes can be lost", "None, if that follower is promoted", "None"],
            ["Availability", "Writes continue if followers die", "Degrades to async if no follower answers", "Any follower failure blocks writes"],
            ["Typical", "MySQL/Postgres default", "MySQL semi-sync, Postgres synchronous_standby_names", "Rare across regions; consensus (Raft) uses a majority instead"],
          ]}
        />
        <SubHeading>Failover, step by step</SubHeading>
        <StepsList
          items={[
            { title: "Detect", body: "No heartbeat for a timeout. Too short: needless failovers during a GC pause or network blip. Too long: minutes of write downtime." },
            { title: "Choose", body: "Promote the most up-to-date follower, ideally via a consensus system (etcd, ZooKeeper, Raft) so only one node wins." },
            { title: "Reconfigure", body: "Point clients and the other followers at the new leader (DNS, proxy, service discovery)." },
            { title: "Fence the old leader", body: "When it comes back it must become a follower and discard writes the new leader never saw; otherwise two leaders accept writes (split brain)." },
          ]}
        />
        <Callout kind="note">
          <p>
            Two other topologies exist. <strong>Multi-leader</strong> (one leader per region) gives local writes everywhere but must resolve
            conflicting concurrent writes. <strong>Leaderless</strong> (Dynamo, Cassandra) writes to <Tex>W</Tex> of <Tex>N</Tex> replicas and
            reads from <Tex>R</Tex>; choosing <Tex>{String.raw`W + R > N`}</Tex> makes every read quorum overlap the latest write quorum.
          </p>
        </Callout>
      </Section>

      <Section id="sharding" title="Sharding: splitting the data" eyebrow="Core">
        <p>
          Replication copies everything everywhere, so it does not help when <em>writes</em> or <em>data size</em> outgrow one machine. Sharding
          (partitioning) gives each machine a subset of the keys. Everything depends on the <strong>shard key</strong> and how keys map to
          shards.
        </p>
        <ShardingHotspots />
        <CompareTable
          head={["", "Range partitioning", "Hash partitioning"]}
          rows={[
            ["Mapping", "Sorted key ranges: [a–f], [g–m], …", "hash(key) mod N, or hash ranges"],
            ["Range scans", "Efficient: adjacent keys live together", "Must query every shard"],
            ["Balance", "Skewed if keys arrive in order (timestamps, auto-increment ids)", "Even for almost any key distribution"],
            ["Hot keys", "Hot", "Still hot: hashing spreads keys, not load on one key"],
            ["Used by", "Bigtable/HBase, MongoDB ranged, Spanner", "Cassandra, DynamoDB, Redis Cluster, MongoDB hashed"],
          ]}
        />
        <Callout kind="tip" title="Choosing a shard key">
          <p>
            Pick a key that (1) spreads load evenly, (2) keeps the data a typical request needs on one shard (all of a user&apos;s rows, all of a
            tenant&apos;s orders) and (3) won&apos;t change. <code>user_id</code> for a social app, <code>tenant_id</code> for SaaS,{" "}
            <code>(sensor_id, day)</code> for time series. Avoid raw timestamps and auto-increment ids as range keys.
          </p>
        </Callout>
      </Section>

      <Section id="resharding" title="Resharding without moving everything" eyebrow="Advanced">
        <p>
          Data grows, so shards get added. Every key whose shard changes must be copied while the system keeps serving traffic, so the placement
          scheme determines how painful growth is.
        </p>
        <ReshardingCost />
        <p>
          The lesson: never use plain <code>hash mod N</code> for data that must move. Use consistent hashing, or create many more partitions than
          machines up front (say 1,000 partitions on 10 nodes) and move whole partitions, or split ranges as they grow. The router keeps a small
          map from partition to node, usually in a coordination service.
        </p>
        <CodeBlock
          title="Fixed partitions: keys never change partition, partitions move between nodes"
          code={`NUM_PARTITIONS = 1024                      # chosen once, far more than nodes

def partition_of(key: str) -> int:
    return murmur3(key) % NUM_PARTITIONS    # stable forever

# partition -> node map, stored in ZooKeeper/etcd and cached by routers
assignment = {p: f"node-{p % 8}" for p in range(NUM_PARTITIONS)}

def node_for(key: str) -> str:
    return assignment[partition_of(key)]

# adding node-8: reassign ~1024/9 = 113 partitions to it, copy only those`}
          highlightLines={[4, 7]}
        />
      </Section>

      <Section id="cross-shard" title="Secondary indexes and cross-shard queries" eyebrow="Advanced">
        <p>
          Sharding by <code>user_id</code> makes &quot;get user 42&apos;s posts&quot; a single-shard query. But &quot;all posts tagged
          #python&quot; has no shard key, so it needs a secondary index, and there are two ways to partition one:
        </p>
        <CompareTable
          head={["", "Local index (by document)", "Global index (by term)"]}
          rows={[
            ["Where it lives", "Each shard indexes only its own rows", "The index itself is sharded by the indexed value"],
            ["Writes", "One shard, synchronous and cheap", "Touch the data shard and an index shard (often async)"],
            ["Reads by indexed value", "Scatter-gather to every shard", "One index shard, then fetch rows"],
            ["Examples", "MongoDB, Elasticsearch, Cassandra secondary indexes", "DynamoDB global secondary indexes"],
          ]}
        />
        <p>Scatter-gather has a hidden cost: the query is as slow as the slowest shard.</p>
        <Formula
          label="Fan-out tail latency"
          tex={String.raw`P(\text{query slow}) = 1 - (1-p)^N`}
          where={[
            [String.raw`p`, "probability one shard is slow (0.01 for its p99)"],
            [String.raw`N`, "number of shards the query waits for"],
          ]}
        >
          With 100 shards and p = 1%, 63% of queries hit at least one slow shard: the shards&apos; p99 becomes the query&apos;s median-ish
          experience. Hedged requests (send a backup request after the p95 delay) and fewer, larger shards per query help.
        </Formula>
        <FanoutTail />
        <Callout kind="pitfall">
          <p>
            Joins and transactions across shards are expensive: cross-shard transactions need two-phase commit (slow, blocks on coordinator
            failure). Design the shard key so the operations that must be atomic touch one shard, and denormalize data that is read together.
          </p>
        </Callout>
      </Section>

      <Section id="sql-nosql" title="SQL or NoSQL?" eyebrow="In practice">
        <CompareTable
          head={["", "Relational (PostgreSQL, MySQL)", "Key-value / wide-column (DynamoDB, Cassandra)", "Document (MongoDB)"]}
          rows={[
            ["Data model", "Tables, joins, constraints", "Key → value or partition key → sorted rows", "JSON documents"],
            ["Transactions", "Multi-row ACID", "Single-key/partition (limited multi-item)", "Single document; multi-document since 4.0"],
            ["Scaling writes", "Vertical, then manual or extension sharding (Citus, Vitess)", "Built-in partitioning, near-linear", "Built-in sharding"],
            ["Query flexibility", "Ad-hoc SQL", "Access patterns designed up front", "Rich queries within a collection"],
            ["Pick it when", "Relationships, consistency, unknown future queries", "Huge scale, simple known access patterns, high write rates", "Flexible schemas, nested data read as a whole"],
          ]}
        />
        <p>
          A good interview answer is rarely &quot;NoSQL because it scales&quot;. Say: &quot;The core entities are relational and need
          transactions, so Postgres with read replicas; the activity feed is append-heavy at 50k writes/s with one access pattern, so a
          wide-column store partitioned by user_id.&quot; Many systems use both.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Replication", body: "Copies of all data: read scaling, failover, locality. Leader takes writes, followers replay its log." },
            { title: "Lag anomalies", body: "Async followers are behind. Fix with read-your-writes (route by log position), monotonic reads (pin a replica)." },
            { title: "Sync vs async", body: "Async: fast, can lose acknowledged writes on failover. Sync: durable, slower, less available. Semi-sync in between." },
            { title: "Sharding", body: "Different data per machine for write throughput and size. Range: scans, hotspots. Hash: balance, no scans." },
            { title: "Hot keys and resharding", body: "Salt or cache hot keys. Avoid hash mod N; use consistent hashing or many fixed partitions." },
            { title: "Cross-shard", body: "Scatter-gather tail: 1 − (1 − p)^N. Co-locate data that is queried or updated together." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between replication and sharding? When do you need each?",
            a: (
              <p>
                Replication stores the <em>same</em> data on several machines: it scales reads, provides failover and can put data near users, but
                every replica still holds everything and every write goes to every replica. Sharding stores <em>different</em> data on each machine:
                it scales writes and total size. Large systems do both: each shard is a small replicated group (e.g. a leader and two followers).
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is replication lag and what problems does it cause?",
            a: (
              <p>
                The delay between a write committing on the leader and a follower applying it; usually milliseconds, but seconds or minutes under
                heavy load or long transactions. Reads from lagging followers return stale data: users don&apos;t see their own edits, see values go
                backwards across reloads, or see effects before causes. Mitigate with read-your-writes routing, pinning users to a replica, and
                monitoring lag (taking badly lagging replicas out of the read pool).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "The primary database fails. Walk through failover and what can go wrong.",
            a: (
              <>
                <p>
                  Detect the failure (missed heartbeats past a timeout), elect the most up-to-date replica (ideally through a consensus service),
                  repoint clients and the remaining replicas, and fence the old primary so it cannot accept writes if it comes back.
                </p>
                <p>
                  What goes wrong: with async replication, writes acknowledged by the old primary but not yet replicated are lost (and can collide
                  with reused auto-increment ids); a timeout that is too short triggers failovers during brief pauses; without fencing you get split
                  brain with two primaries; clients with cached connections keep writing to the old node.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you choose a shard key for a multi-tenant SaaS application?",
            a: (
              <p>
                Usually <code>tenant_id</code>: almost every query is scoped to one tenant, so it stays on one shard and cross-tenant joins are rare.
                The risk is skew: one huge tenant can outgrow a shard. Handle it by mapping tenants to shards through a directory (so a big tenant can
                get a dedicated shard) or by using a composite key (<code>tenant_id, entity_id</code>) for the largest tenants. Avoid keys that change
                and keys that arrive in order.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why is hash(key) mod N a bad sharding function?",
            a: (
              <p>
                Changing N remaps almost every key: going from N to N+1 shards moves about N/(N+1) of all data (80% when going from 4 to 5). That is
                a near-total data migration every time you grow, and caches keyed this way go cold at once. Consistent hashing moves only about
                1/(N+1), all of it to the new node; fixed partitions (many more partitions than nodes) also move only what the new node takes over.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A celebrity with 100M followers posts; one shard melts. How do you handle hot keys?",
            a: (
              <p>
                Separate reads from writes. Reads of the celebrity&apos;s post: serve from caches (including in-process caches on app servers) and a
                CDN, replicate the hot key under several cache keys. Writes concentrated on one key (likes, counters): split the key into k
                sub-keys (<code>post:9#0…#15</code>) on different shards and sum them on read, or buffer increments and apply them in batches. For
                feeds, don&apos;t fan out celebrity posts on write; merge them into followers&apos; feeds at read time. Detect hot keys automatically
                so mitigation kicks in without a human.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "You need to go from 8 to 12 shards on a live system. How?",
            a: (
              <p>
                Ideally the system already uses many fixed partitions (or consistent hashing), so this is reassigning partitions, not rehashing.
                For each moving partition: snapshot-copy it to the new node, then stream ongoing changes (CDC/replication) until it catches up,
                briefly block or dual-write that partition, flip the routing map entry atomically in the coordination service, and keep the old copy
                for rollback. Throttle copying to protect latency, move a few partitions at a time, and verify with checksums. If the system used{" "}
                <code>mod N</code>, first migrate to a partition directory, since a direct change would move most of the data at once.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Design storage for a social network's posts: 500M users, 100M new posts a day, reads 100× writes.",
            a: (
              <>
                <p>
                  <strong>Estimate:</strong> 100M posts/day ≈ 1.2k writes/s (≈ 3k peak); reads ≈ 120k/s. Posts ~1 KB → 100 GB/day, ~36 TB/year
                  before replication: too big and too write-heavy for one primary within a couple of years.
                </p>
                <p>
                  <strong>Design:</strong> shard posts by <code>user_id</code> (a user&apos;s posts are read together and written by one user) using
                  many fixed partitions; each shard is a leader with two followers in different zones, semi-synchronous to one of them. Timelines
                  are precomputed into a separate store keyed by follower; a cache absorbs hot posts. Global queries (search, hashtags) go to a
                  separate search index fed by CDC rather than scatter-gather.
                </p>
                <p>
                  <strong>Trade-offs:</strong> read-your-writes for the author via leader reads right after posting; eventual consistency for
                  everyone else; hot users handled by caching and fan-out-on-read.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
