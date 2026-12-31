import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { FailoverLab, FanoutTail, ReplicationLag, ReshardingCost, ShardingHotspots } from "./widgets/replication-sharding";

/** Left: one main book copied into two. Right: the customers split over two books. */
function CopyOrSplitPicture() {
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="On the left, a main book with arrows to two copies that hold the same orders. On the right, two books, A to M and N to Z, that hold different orders."
    >
      <line x1={128} y1={6} x2={128} y2={144} stroke="#d4d4d8" strokeWidth={1.5} />
      <text x={62} y={14} fontSize={11} textAnchor="middle" fill="#18181b">
        Copy: for reads
      </text>
      <rect x={32} y={24} width={60} height={30} rx={5} fill="#4f46e5" />
      <text x={62} y={43} fontSize={11} textAnchor="middle" fill="#ffffff">
        main
      </text>
      {[32, 92].map((x) => (
        <g key={x}>
          <line x1={62} y1={54} x2={x} y2={88} stroke="#71717a" strokeWidth={1.5} />
          <path d={`M ${x - 5} 85 L ${x + 5} 85 L ${x} 93 Z`} fill="#71717a" />
          <rect x={x - 26} y={94} width={52} height={28} rx={5} fill="#e0e7ff" stroke="#4f46e5" />
          <text x={x} y={112} fontSize={11} textAnchor="middle" fill="#3730a3">
            copy
          </text>
        </g>
      ))}
      <text x={62} y={142} fontSize={10} textAnchor="middle" fill="#52525b">
        same orders
      </text>
      <text x={194} y={14} fontSize={11} textAnchor="middle" fill="#18181b">
        Split: for writes
      </text>
      {[
        { x: 164, name: "A–M" },
        { x: 226, name: "N–Z" },
      ].map((b) => (
        <g key={b.x}>
          <line x1={b.x} y1={30} x2={b.x} y2={66} stroke="#ea580c" strokeWidth={2} />
          <path d={`M ${b.x - 5} 64 L ${b.x + 5} 64 L ${b.x} 72 Z`} fill="#ea580c" />
          <rect x={b.x - 27} y={74} width={54} height={48} rx={5} fill="#ffedd5" stroke="#ea580c" />
          <text x={b.x} y={102} fontSize={12} textAnchor="middle" fill="#9a3412">
            {b.name}
          </text>
        </g>
      ))}
      <text x={194} y={142} fontSize={10} textAnchor="middle" fill="#52525b">
        different orders
      </text>
    </svg>
  );
}

export default function ReplicationSharding() {
  return (
    <>
      <Lead>
        <p>
          A shop keeps all its orders in one book. One clerk with that book can do 40 actions an hour. Customers now ask for 100. What do you do:
          make copies of the book, or cut it in two?
        </p>
        <p>
          A database is that book. Copying it is called <strong>replication</strong>. Cutting it up is called <strong>sharding</strong>. They fix
          different problems, and each one brings its own trouble.
        </p>
      </Lead>

      <BigIdea
        hook="Copy the data so more machines can answer reads. Split the data so each machine takes fewer writes."
        because="A copy must receive every change, so copies never reduce the writing. A part receives only the changes for its own data."
        mnemonic="Copy for readers, split for writers."
      >
        <CopyOrSplitPicture />
      </BigIdea>

      <Section id="by-hand" title="One order book, 40 actions an hour" eyebrow="Start here">
        <p>
          In one hour there are 90 look-ups (“where is my order?”) and 10 new orders. That is 100 actions, too much for one book. So you make 2
          copies. Every new order goes into the main book first, and then into both copies. Look-ups are shared by all 3 books: 90 ÷ 3 = 30 each.
        </p>
        <CompareTable
          head={["Setup", "New orders", "Look-ups", "Total each"]}
          rows={[
            ["1 book", "10", "90", "100"],
            ["3 books", "10", "30", "40"]
          ]}
          caption="Actions per book in one hour. A book can do 40."
        />
        <p>
          It fits exactly. There is one catch. A copy is written a little later than the main book. Look in a copy right after you order, and your
          order may not be there yet.
        </p>
        <QuickCheck
          kind="predict"
          question="Festival time: 60 new orders an hour. How many copies do you need so that no book goes over 40 actions?"
          options={["2 copies are still enough", "5 copies", "59 copies", "No number of copies is enough"]}
          answer={3}
          explanation="Every book must write every order. So each book has at least 60 actions, with 3 books or with 300. Copies share the look-ups, never the writing."
        />
        <p>
          So you split instead. Customers with names A–M go in one book, and N–Z in another. If names are spread evenly, each book writes 30
          orders. That leaves 10 actions for look-ups. Need more look-ups? Give each half its own copies. The price: to list all of today&apos;s
          orders, you must open both books.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The main book", "leader (also called primary)"],
            ["The copies", "followers, or replicas"],
            ["“A little later”", "replication lag"],
            ["Look-ups and new orders", "reads and writes"],
            ["Splitting the book in two", "sharding, or partitioning"],
            ["One of the halves", "a shard, or partition"],
            ["The first letter of the name", "shard key"],
            ["One half much busier than the other", "hot shard"],
            ["Opening both books to answer", "cross-shard query (scatter-gather)"],
          ]}
        />
      </Section>

      <Section id="replication" title="Leader–follower replication" eyebrow="Basics">
        <p>
          The most common setup has one <strong>leader</strong>. It takes all the writes and lists each change in order, in a diary called a{" "}
          <strong>log</strong>. The <strong>followers</strong> read the log and repeat the changes.
        </p>
        <p>
          Reads can go to any copy. So you can serve more reads, and you can keep copies close to users. If the leader dies, a follower can take
          over. That takeover is called <strong>failover</strong>.
        </p>
        <p>Press “Write”, then “Read from B” at once. Watch what comes back.</p>
        <ReplicationLag />
        <p>
          <strong>Asynchronous</strong> means the leader does not wait for the followers. So followers are <em>eventually consistent</em>: they
          catch up in the end, but right now they may be behind. Three promises fix the problems that users notice most:
        </p>
        <ul>
          <li>
            <strong>Read-your-writes</strong>: after you save something, you see it. For a short time after your write, read from the leader. Or
            note how far in the log your write is, and read only from a follower that has got that far.
          </li>
          <li>
            <strong>Monotonic reads</strong>: you never go back in time (new value first, old value next). Send each user to the same follower
            every time.
          </li>
          <li>
            <strong>Consistent prefix</strong>: you never see an answer before its question. Keep writes that depend on each other in the same
            partition.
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
              This is replication lag. The leader said yes to the write. The reload read from a follower that was a few seconds behind. (An old
              page stored in the browser could look the same, but it would not fix itself after a few seconds like this.) The fix is
              read-your-writes.
            </>
          }
        />
      </Section>

      <Section id="sync-async" title="Wait for the followers, or not? And failover" eyebrow="Core">
        <p>
          When does the leader say “OK, saved”? The clerk can say it after writing in the main book, or only after the copies
          have it too. Waiting is slower. Not waiting can lose data if the main book burns.
        </p>
        <p>
          Waiting for every follower is <strong>synchronous</strong>. Waiting for at least one is <strong>semi-synchronous</strong>. Choose a mode
          below, then press the button that kills the leader.
        </p>
        <FailoverLab />
        <CompareTable
          head={["", "Asynchronous", "Semi-synchronous", "Synchronous (all)"]}
          rows={[
            ["Leader says OK after", "Saving it itself", "At least one follower has it", "Every follower has it"],
            ["Write time", "Shortest", "Plus one trip to the fastest follower", "Set by the slowest follower"],
            ["Data lost on failover", "Recent “OK” writes can be lost", "None, if that follower takes over", "None"],
            ["If followers die", "Writes go on", "Depends on the database (see the note below)", "Any dead follower stops writes"],
            ["Where you meet it", "MySQL and PostgreSQL by default", "MySQL semi-sync, PostgreSQL synchronous_standby_names", "Rare across far regions"],
          ]}
        />
        <Callout kind="note" title="Going deeper: what happens when no follower answers">
          <p>
            MySQL semi-sync waits for a set time, then falls back to asynchronous. From then on, a failover can lose “OK” writes. PostgreSQL does
            not fall back: writes wait until a chosen follower answers. Some systems use <strong>consensus</strong> (a voting method such as Raft)
            and wait for a majority, meaning more than half.
          </p>
        </Callout>
        <SubHeading>Failover, step by step</SubHeading>
        <StepsList
          items={[
            {
              title: "Detect",
              body: "The leader sends a regular “I am alive” signal (a heartbeat). None for too long means it is dead. Too short a wait: a brief freeze or network hiccup causes a needless failover. Too long: minutes with no writes.",
            },
            {
              title: "Choose",
              body: "Make the most up-to-date follower the leader. Best done by a voting service (etcd, ZooKeeper, Raft), so only one machine wins.",
            },
            { title: "Reconfigure", body: "Point the apps and the other followers at the new leader." },
            {
              title: "Fence the old leader",
              body: "Fence means block it. If it returns, it must become a follower and throw away writes the new leader never saw. Otherwise two leaders accept writes. That is called split brain.",
            },
          ]}
        />
        <Callout kind="note" title="Going deeper: more than one leader, or none">
          <p>
            <strong>Multi-leader</strong> (for example one leader per region) gives fast local writes everywhere. But two leaders can change the
            same thing at once, and you must settle the clash. <strong>Leaderless</strong> systems (Dynamo, Cassandra) have no leader. They send a
            write to <Tex>N</Tex> copies and wait for <Tex>W</Tex> of them to confirm. A read asks <Tex>R</Tex> copies. If{" "}
            <Tex>{String.raw`W + R > N`}</Tex>, every read asks at least one copy that took the latest write. That group is called a{" "}
            <strong>quorum</strong>.
          </p>
        </Callout>
      </Section>

      <Section id="sharding" title="Sharding: splitting the data" eyebrow="Core">
        <p>
          At festival time, copies did not help. When writes, or the data itself, are too big for one machine, give each machine only some of the
          rows. Each row has a key, such as a customer name or id. The <strong>shard key</strong> is the column that decides which shard gets the
          row.
        </p>
        <p>
          There are two common rules. <strong>Range partitioning</strong> gives each shard a stretch of keys, like A–M and N–Z.{" "}
          <strong>Hash partitioning</strong> first runs the key through a <strong>hash</strong>: a function that turns it into a scrambled number.
          Often you then take that number <code>mod N</code>, the remainder after dividing by the number of shards N.
        </p>
        <p>Try the three kinds of traffic, with both rules. Find the pair that overloads one shard.</p>
        <ShardingHotspots />
        <CompareTable
          head={["", "Range partitioning", "Hash partitioning"]}
          rows={[
            ["Rule", "Sorted key ranges: [a–f], [g–m], …", "hash(key) mod N, or ranges of hashes"],
            ["Read keys 100 to 200", "Cheap: neighbours sit together", "Must ask every shard"],
            ["Balance", "Uneven if keys arrive in order (times, ids 1, 2, 3 …)", "Even for almost any set of keys"],
            ["One very popular key", "Its shard is hot", "Still hot: a hash spreads keys, not the traffic of one key"],
            ["Used by", "Bigtable, HBase, MongoDB ranged, Spanner", "Cassandra, DynamoDB, Redis Cluster, MongoDB hashed"],
          ]}
        />
        <Trap
          title="Hashing the keys removes every hot shard"
          wrong={<p>“We hash user ids, so a film star with 30% of the traffic is spread over 4 shards.”</p>}
          right={<p>One key gives one hash, so one shard. That shard gets the 30%, plus its share of everyone else.</p>}
          why="To spread one key, you must cut it into several keys (star#0 to star#7) and collect the pieces when you read."
        />
        <Callout kind="tip" title="Choosing a shard key">
          <p>
            Pick a key that (1) spreads the load evenly and (2) never changes. It should also (3) keep what one request needs on one shard, such as
            all of one user&apos;s rows. Good picks: <code>user_id</code> for a social app, <code>tenant_id</code> (the customer company) for business
            software, <code>(sensor_id, day)</code> for readings over time. Do not use times or counting ids as range keys.
          </p>
        </Callout>
      </Section>

      <Section id="resharding" title="Resharding without moving everything" eyebrow="Advanced">
        <p>
          Your shop grows, and two books are not enough. Adding shards and moving data to them is called <strong>resharding</strong>. Every moved
          row must be copied while the shop stays open. So you want to move as few as you can.
        </p>
        <p>Press “Add shard” for each method and compare how many keys move.</p>
        <ReshardingCost />
        <p>
          With <code>hash mod N</code>, a new N changes almost every remainder. Do not use it for data that must move. Instead, make many more
          partitions than machines at the start, say 1,000 on 10 machines. Later, move whole partitions. You can also use{" "}
          <Link href="/system-design/consistent-hashing" className="text-indigo-700 underline">
            consistent hashing
          </Link>
          , or split a range when it grows too big. A small map from partition to machine tells each request where to go.
        </p>
        <p>
          This code keeps 1024 partitions on 8 machines, then adds a ninth. <code>zlib.crc32</code> is a ready-made hash, and{" "}
          <code>{"//"}</code> divides and drops the fraction.
        </p>
        <CodeBlock
          title="Fixed partitions: keys never change partition, partitions move between nodes"
          code={`import zlib

NUM_PARTITIONS = 1024                      # chosen once, far more than nodes

def partition_of(key):
    return zlib.crc32(key.encode()) % NUM_PARTITIONS    # never changes

# partition -> node map (real systems keep it in ZooKeeper or etcd)
assignment = {p: f"node-{p % 8}" for p in range(NUM_PARTITIONS)}

keys = ["anil", "bina", "meena", "ravi", "sara"]
before = {k: assignment[partition_of(k)] for k in keys}

# add node-8: give it 1024 // 9 partitions, copy only those
for i in range(NUM_PARTITIONS // 9):
    assignment[i * 9] = "node-8"

for k in keys:
    print(k, partition_of(k), before[k], "->", assignment[partition_of(k)])
print("partitions moved:", list(assignment.values()).count("node-8"))`}
          highlightLines={[6, 9]}
          output={`anil 205 node-5 -> node-5
bina 988 node-4 -> node-4
meena 508 node-4 -> node-4
ravi 400 node-0 -> node-0
sara 963 node-3 -> node-8
partitions moved: 113`}
        />
        <p>
          <strong>In words:</strong> “sara” is in partition 963 before and after. Only the owner of partition 963 changes, from node-3 to node-8. The other four names stay where they were. 113 of 1024 partitions move, about 1 in 9, which is the new machine&apos;s fair share.
        </p>
      </Section>

      <Section id="cross-shard" title="Secondary indexes and cross-shard queries" eyebrow="Advanced">
        <p>
          Split by <code>user_id</code>, and “get the posts of user 42” asks one shard. But “all posts tagged #python” does not name a user. It
          needs a second lookup list, by tag. That is a <strong>secondary index</strong>. You can split it in two ways:
        </p>
        <CompareTable
          head={["", "Local index (by document)", "Global index (by term)"]}
          rows={[
            ["Where it lives", "Each shard lists only its own rows", "The list itself is split by the tag"],
            ["A write", "One shard, done at once, cheap", "Data shard, then index shard (often later)"],
            ["A search by tag", "Ask every shard, then join the answers", "Ask one index shard, then fetch rows"],
            ["Examples", "MongoDB, Elasticsearch, Cassandra secondary indexes", "DynamoDB global secondary indexes"],
          ]}
        />
        <p>
          Asking every shard is called <strong>scatter-gather</strong>. You must wait for the slowest reply. Say each shard is slow 1 time in 100.
          Such a time is beyond its <strong>p99</strong> (99 of 100 replies are faster). With more shards, the chance that at least one is slow
          grows.
        </p>
        <Formula
          label="Chance that a fan-out query is slow"
          tex={String.raw`P(\text{query slow}) = 1 - (1-p)^N`}
          where={[
            [String.raw`P(\text{query slow})`, "the chance that the whole query is slow"],
            [String.raw`p`, "the chance that one shard is slow (0.01 here)"],
            [String.raw`N`, "number of shards the query waits for (the fan-out)"],
          ]}
        >
          <strong>In words:</strong> a shard is quick with chance 0.99. Your two books are both quick with chance 0.99 × 0.99, so about 2% of
          full lists are slow. With 100 shards it is 1 − 0.99¹⁰⁰ = 63%. A rare delay for one shard now hits most queries. The formula assumes
          shards are slow independently of each other.
        </Formula>
        <p>Drag the number of shards and watch the chance climb.</p>
        <FanoutTail />
        <Callout kind="note" title="Going deeper: cutting the wait">
          <p>
            A <strong>hedged request</strong> helps: if a reply is later than 95% of replies, send the same question to a second copy. Use the first
            answer. Fewer, larger shards per query also help.
          </p>
        </Callout>
        <Callout kind="pitfall">
          <p>
            Joins (matching rows from two tables) and transactions (all-or-nothing changes) are costly across shards. A cross-shard transaction
            needs <strong>two-phase commit</strong>: first ask every shard “ready?”, then tell them all to commit (make it final). It is slow, and shards can be
            stuck waiting if the coordinator dies. So pick a shard key that keeps each all-or-nothing change on one shard. Also store data that is
            read together in one place, even if that repeats it (<strong>denormalizing</strong>).
          </p>
        </Callout>
      </Section>

      <Section id="sql-nosql" title="SQL or NoSQL?" eyebrow="In practice">
        <p>
          <strong>SQL</strong> databases keep tables that you can join. <strong>NoSQL</strong> is the name for the other kinds. ACID means a group
          of changes happens fully and safely, or not at all.
        </p>
        <CompareTable
          head={["", "Relational (PostgreSQL, MySQL)", "Key-value / wide-column (DynamoDB, Cassandra)", "Document (MongoDB)"]}
          rows={[
            ["Shape of data", "Tables, joins, rules", "Key → value, or partition key → sorted rows", "JSON documents (nested fields)"],
            ["Transactions", "ACID over many rows", "One key or partition (limited for many items)", "One document; many documents since 4.0"],
            ["More writes", "Bigger machine, then shard by hand or with add-ons (Citus, Vitess)", "Splitting is built in, grows almost in step", "Splitting is built in"],
            ["Questions you can ask", "Any SQL question", "Only those you planned for", "Rich queries inside one collection (group of documents)"],
            ["Pick it when", "Linked data, strict correctness, new questions later", "Huge size, few known questions, very many writes", "Changing shapes, nested data read in one go"],
          ]}
        />
        <p>
          “NoSQL because it scales” is rarely a good interview answer. Say what the data needs. For example: “Orders are linked and need
          transactions, so PostgreSQL with read replicas. The activity feed only adds rows, 50,000 a second, and is read one way. So a wide-column
          store split by user_id.” Many systems use both.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card out loud before you turn it.</p>
        <RecallCards
          cards={[
            { front: "Replication vs sharding: what is the difference?", back: "Replication: the same data on several machines, for reads and survival.\nSharding: different data on each machine, for writes and size." },
            { front: "90 reads and 10 writes, 1 leader and 2 followers. Load on each machine?", back: "All 10 writes plus 90 ÷ 3 = 30 reads: 40 each. This assumes reads are shared evenly." },
            { front: "Will more followers help when writes are too many?", back: "No. Every follower must repeat every write. 60 writes an hour means at least 60 actions on every copy. Shard instead." },
            { front: "Why can you save a change and then not see it?", back: "Replication lag: the leader said OK, but your read went to a follower that had not applied the write yet. Fix: read-your-writes." },
            { front: "Why is hash(key) mod N bad when you add a shard?", back: "Most remainders change. From N to N+1 about N/(N+1) of the keys move: 80% from 4 to 5." },
            { front: "Does hashing the keys cure a hot key?", back: "No. One key still lands on one shard. Cache it, or cut it into sub-keys and add them up on read." },
            { front: "Chance that a query over N shards is slow?", back: "1 − (1 − p)^N, if shards are slow independently. p = 1% and N = 100 gives 63%." },
            { front: "When can a failover lose writes that were confirmed?", back: "With asynchronous replication, or semi-sync that has fallen back to it: the new leader may never have received them." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/consistent-hashing", title: "Consistent hashing", why: "Add a shard and move only a small part of the keys." },
            { href: "/system-design/caching", title: "Caching", why: "Another way to take reads, and hot keys, off the database." },
            { href: "/system-design/cap-consistency", title: "CAP and consistency", why: "What copies can promise when machines cannot reach each other." },
            { href: "/system-design/choosing-a-database", title: "SQL or NoSQL: choosing a database", why: "Pick the shape of the data before you split it." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Replication", body: "Full copies: more reads, failover, copies near users. The leader takes writes, followers repeat its log." },
            { title: "Lag problems", body: "Async followers are behind. Use read-your-writes (check the log position) and monotonic reads (same follower each time)." },
            { title: "Sync vs async", body: "Async: fast, can lose confirmed writes on failover. Sync: safe, slower, stops more easily. Semi-sync is in between." },
            { title: "Sharding", body: "Different data per machine, for writes and size. Range: cheap range reads, hot spots. Hash: balance, but a range must ask all." },
            { title: "Hot keys and resharding", body: "Split or cache hot keys. Avoid hash mod N; use consistent hashing or many fixed partitions." },
            { title: "Cross-shard", body: "Scatter-gather is slow with chance 1 − (1 − p)^N. Keep data used together on one shard." },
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
                <strong>In short:</strong> replication copies the data, sharding splits it. Replication puts the <em>same</em> data on several
                machines. It serves more reads, allows failover and can put data near users, but every copy holds everything and takes every write.
                Sharding puts <em>different</em> data on each machine, so writes and total size can grow. Large systems do both: each shard is a
                small group, such as a leader and two followers.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is replication lag and what problems does it cause?",
            a: (
              <p>
                <strong>In short:</strong> it is how far a follower is behind the leader. It is the delay between a write being saved on the leader
                and applied on the follower: often milliseconds, but seconds or minutes under heavy load or with long transactions. Reads from a
                late follower are old: users miss their own edits, see values go back on reload, or see an answer before its question. Fix it with
                read-your-writes, send each user to one follower, and watch the lag (stop reading from followers that are far behind).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "The primary database fails. Walk through failover and what can go wrong.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> notice it, promote a follower, redirect everyone, and block the old leader. You detect missed
                  heartbeats past a time limit, pick the most up-to-date follower (ideally through a voting service), point apps and the other
                  followers at it, and fence the old leader so it cannot take writes if it returns.
                </p>
                <p>
                  What goes wrong: with async replication, confirmed writes that were not yet copied are lost (and new rows can reuse their counting
                  ids). A time limit that is too short starts failovers during brief freezes. Without fencing you get two leaders (split brain).
                  Apps with old open connections keep writing to the old machine.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you choose a shard key for a multi-tenant SaaS application?",
            a: (
              <p>
                <strong>In short:</strong> usually the customer company&apos;s id, <code>tenant_id</code>. (SaaS is software rented online, and each
                renting company is a tenant.) Almost every query is about one tenant, so it stays on one shard, and joins across tenants are rare.
                The risk is that one huge tenant outgrows a shard. Keep a lookup table from tenant to shard, so a big tenant can get its own shard.
                Or use a two-part key, <code>(tenant_id, entity_id)</code>, for the largest ones. Avoid keys that change and keys that arrive in
                order.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why is hash(key) mod N a bad sharding function?",
            a: (
              <p>
                <strong>In short:</strong> when N changes, most keys move. From N to N+1 shards about N/(N+1) of all data moves (80% from 4 to 5).
                So every time you grow, you copy most of the data, and caches keyed this way miss all at once. Consistent hashing moves only about
                1/(N+1), all of it to the new machine. Many fixed partitions also move only what the new machine takes over.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A celebrity with 100M followers posts; one shard melts. How do you handle hot keys?",
            a: (
              <p>
                <strong>In short:</strong> handle the reads with copies of that one item, and the writes by cutting it into pieces. Reads: serve the
                post from caches (also a small one inside each app server) and a CDN (servers near users), or store it under several cache keys.
                Writes to one key, such as a like counter: split it into sub-keys (<code>post:9#0</code> to <code>#15</code>) on different shards
                and add them up on read, or collect the likes and write them in batches. For feeds, do not copy a celebrity&apos;s post into every
                follower&apos;s feed when it is written. Add it when the feed is read. Detect hot keys automatically, so no person has to.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "You need to go from 8 to 12 shards on a live system. How?",
            a: (
              <p>
                <strong>In short:</strong> move a few partitions at a time, while the system keeps running. This is easy if you already have many
                fixed partitions (or consistent hashing). For each partition that moves: copy a snapshot to the new machine, then send it the newer
                changes until it has caught up (by replication, or CDC, a live stream of database changes). Pause writes to it briefly, or write to
                both. Switch the routing map in one step, and keep the old copy in case you must go back. Limit the copy speed, and compare
                checksums (short fingerprints of the data). If the system used <code>mod N</code>, first move to a partition map. A direct change
                would move most of the data at once.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Design storage for a social network's posts: 500M users, 100M new posts a day, reads 100× writes.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> too big for one machine, so shard by user and give each shard followers.
                </p>
                <p>
                  <strong>Estimate:</strong> 100M posts a day ≈ 1.2k writes a second (≈ 3k at peak); reads ≈ 120k a second. At about 1 KB a post
                  that is 100 GB a day, about 36 TB a year before copies: too big and too write-heavy for one leader within a couple of years.
                </p>
                <p>
                  <strong>Design:</strong> shard posts by <code>user_id</code> (one user writes them, and they are read together), with many fixed
                  partitions. Each shard is a leader and two followers in different data centres, semi-synchronous to one. Build each reader&apos;s
                  timeline ahead of time in a separate store. A cache takes the hot posts. Search and hashtags go to a separate search index, fed by
                  CDC (the change stream), not scatter-gather.
                </p>
                <p>
                  <strong>Trade-offs:</strong> authors read from the leader just after posting, so they see their post. Others may see it a little
                  late. Hot users are handled by caching, and by adding their posts to feeds at read time.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
