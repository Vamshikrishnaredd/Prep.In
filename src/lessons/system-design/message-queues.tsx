import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DeadLetterQueue, DeliverySemantics, KafkaPartitions, PubSubVsWorkQueue, QueueBacklog } from "./widgets/message-queues";

export default function MessageQueues() {
  return (
    <>
      <Lead>
        <p>
          Almost every system design answer eventually says &quot;put a queue here&quot;. Interviewers then probe whether you know what that buys
          (decoupling, buffering spikes, retries, fan-out) and what it costs (eventual consistency, duplicates, ordering, a backlog to monitor). By the
          end of this page you will be able to reason about backlog growth with one number, pick between a work queue and pub/sub, explain why
          &quot;exactly once&quot; is really at-least-once plus idempotency, and size Kafka partitions for a consumer group.
        </p>
      </Lead>

      <Section id="why-queues" title="A buffer between two speeds" eyebrow="Basics">
        <p>
          With a synchronous call, the caller waits for the callee and fails when the callee fails. Put a queue between them and the producer only
          has to hand the message to the broker, which stores it durably until a consumer pulls it. The two sides can now run at different speeds,
          scale independently and fail independently.
        </p>
        <p>
          The one number to watch is <strong>utilization</strong>: arrival rate over total service capacity. With <Tex>c</Tex> consumers each
          handling <Tex>\mu</Tex> messages per second:
        </p>
        <Formula
          label="Utilization and backlog growth"
          tex={String.raw`\rho = \frac{\lambda}{c\,\mu}, \qquad \frac{d\,\text{backlog}}{dt} \approx \lambda - c\,\mu \;\;\text{when } \rho > 1`}
          where={[
            [String.raw`\lambda`, "arrival rate (messages/s)"],
            [String.raw`\mu`, "one consumer's rate = 1 / processing time"],
            [String.raw`c`, "number of consumers"],
            [String.raw`\rho`, "utilization: below 1 or the queue grows forever"],
          ]}
        >
          Below 1 the queue drains on average, but random arrivals still form lines, and the wait grows sharply as ρ approaches 1 (for a single
          M/M/1 server the average number waiting is ρ²/(1 − ρ): 0.5 at ρ = 0.5, 8.1 at ρ = 0.9, 98 at ρ = 0.99).
        </Formula>
        <QueueBacklog />
        <p>
          A queue <em>absorbs</em> bursts; it does not create capacity. If demand stays above capacity, an unbounded queue just converts the overload
          into ever-growing latency and memory until something falls over. Bounded queues force an explicit choice when they fill up:
        </p>
        <CompareTable
          head={["Overflow policy", "What happens", "Use when"]}
          rows={[
            ["Unbounded", "Backlog and latency grow without limit", "Never on purpose; bursts must be short and rare"],
            ["Reject / drop", "Broker refuses (HTTP 429, publish error); producer retries later or sheds", "Work that can be dropped or retried by the client"],
            ["Block (back-pressure)", "Producer waits; the slowdown propagates upstream", "Pipelines where losing data is unacceptable"],
          ]}
        />
        <QuickCheck
          question="Producers send 120 msg/s; your consumers together handle 100 msg/s. A teammate proposes raising the queue's max size from 1M to 10M messages. What does that buy you?"
          options={[
            "Enough headroom to fix the problem permanently",
            "More time before the queue fills (about 5 more days), with latency growing the whole time",
            "Higher throughput, because consumers can batch more",
            "Nothing, because the extra messages are dropped",
          ]}
          answer={1}
          explanation={
            <>
              The backlog grows at 120 − 100 = 20 msg/s, so nine million extra slots fill in 9,000,000 / 20 = 450,000 s ≈ 5.2 days. That is a delay, not
              a fix: every message waits behind an ever-longer line (a message at depth 10M waits 10M / 100 = 100,000 s, over a day). Only more consumer
              capacity or less input solves ρ &gt; 1.
            </>
          }
        />
      </Section>

      <Section id="pubsub" title="Work queues and pub/sub" eyebrow="Core">
        <p>
          &quot;Queue&quot; covers two different delivery models. In a <strong>work queue</strong> (point-to-point), consumers <em>compete</em>: each
          message is processed by exactly one of them, so adding consumers adds throughput. In <strong>publish/subscribe</strong>, a message is
          published to a topic and every subscription receives its own copy, so independent services can react to the same event without the
          publisher knowing they exist.
        </p>
        <PubSubVsWorkQueue />
        <p>
          Real systems combine both: a topic fans out to several subscriptions, and each subscription is drained by a group of competing workers.
          That is exactly Kafka&apos;s model (topic + consumer groups) and the SNS → SQS pattern on AWS. Isolation is the big win: a slow analytics
          consumer builds up its own backlog without delaying email confirmations.
        </p>
        <CompareTable
          head={["", "Work queue", "Pub/sub"]}
          rows={[
            ["Each message goes to", "One consumer", "Every subscription (one copy each)"],
            ["Adding consumers", "Adds throughput", "Adds a new independent reader"],
            ["Typical use", "Background jobs: resize images, send one email", "Events: order-placed → billing, email, search, analytics"],
            ["Examples", "SQS, RabbitMQ queue, Celery", "Kafka topics, SNS, Google Pub/Sub, RabbitMQ fanout exchange"],
          ]}
        />
      </Section>

      <Section id="delivery" title="Delivery guarantees" eyebrow="Core">
        <p>
          A consumer receives a message, does some work with a side effect (charge a card, write a row) and acknowledges it so the broker can delete it.
          A crash can happen between any two of those steps, and the order of the last two decides what a crash costs you:
        </p>
        <StepsList
          items={[
            { title: "At-most-once: ack, then work", body: "A crash after the ack loses the message. Fine for metrics samples or presence pings, not for money." },
            { title: "At-least-once: work, then ack", body: "A crash after the work but before the ack causes a redelivery, so the side effect can happen twice. The default for SQS, RabbitMQ and Kafka consumers." },
            {
              title: "Effectively-once: at-least-once + idempotent consumer",
              body: "Record an idempotency key in the same transaction as the side effect; a redelivered duplicate finds the key and becomes a no-op.",
            },
          ]}
        />
        <DeliverySemantics />
        <p>
          The broker cannot give you end-to-end exactly-once on its own: it cannot know whether your consumer&apos;s side effect in an external system
          happened before the crash. The standard fix makes duplicates harmless by storing the message&apos;s idempotency key atomically with the
          effect:
        </p>
        <CodeBlock
          lang="sql"
          title="Idempotent consumer: the key and the effect commit together"
          code={`BEGIN;
-- processed_messages has a UNIQUE constraint on message_id
INSERT INTO processed_messages (message_id) VALUES ('order-42')
ON CONFLICT (message_id) DO NOTHING;
-- if 0 rows were inserted, this is a redelivery: ROLLBACK and just ack

UPDATE accounts SET balance = balance - 25 WHERE user_id = 7;
COMMIT;   -- then ack the message`}
          highlightLines={[3, 4]}
        />
        <Callout kind="pitfall">
          <p>
            Checking &quot;have I seen this key?&quot; in a cache and then doing the work in a separate step is <em>not</em> idempotent: two redeliveries
            can both pass the check. The check and the effect need one atomic step (a unique constraint, a conditional write, or a transaction). For
            external APIs, pass the key along: payment providers accept an <code>Idempotency-Key</code> header for exactly this reason.
          </p>
        </Callout>
        <QuickCheck
          question="A consumer reads a message, writes to the database, then acks. It crashes right after the database write. What happens with a standard at-least-once queue?"
          options={[
            "The message is lost, because the consumer never finished",
            "The message is redelivered after the visibility timeout, and the database write runs again unless the consumer is idempotent",
            "The broker detects the database write and skips redelivery",
            "The message goes straight to the dead-letter queue",
          ]}
          answer={1}
          explanation={
            <>
              No ack arrived, so once the visibility timeout (SQS default: 30 s) expires the broker makes the message visible again and another consumer
              repeats the work. The broker cannot see your database. That is why at-least-once consumers must be idempotent.
            </>
          }
        />
        <SubHeading>Retries, poison messages and the dead-letter queue</SubHeading>
        <p>
          Retrying handles transient failures (a timeout, a deploy). But some messages fail every time: a malformed payload, a reference to a
          deleted row, a bug. Retry those forever and they burn capacity and, in an ordered queue, block everything behind them. Cap the attempts and
          move the message to a <strong>dead-letter queue</strong> (DLQ): SQS calls the limit <code>maxReceiveCount</code> in a redrive policy.
        </p>
        <DeadLetterQueue />
        <Callout kind="tip">
          <p>
            In an interview, pair every queue with three things: <strong>exponential backoff with jitter</strong> on retries (so a recovering
            dependency isn&apos;t hit by a synchronized retry storm), a <strong>DLQ with an alarm</strong> on its depth, and a{" "}
            <strong>redrive</strong> procedure to replay DLQ messages once the bug is fixed.
          </p>
        </Callout>
      </Section>

      <Section id="kafka" title="Kafka: partitions, consumer groups and ordering" eyebrow="Advanced">
        <p>
          Kafka is not a queue that deletes messages on ack; it is a replicated, append-only <strong>log</strong>. A topic is split into partitions.
          Producers append to a partition chosen by <Tex>{String.raw`\text{hash}(\text{key}) \bmod P`}</Tex> (or spread keyless messages across
          partitions). Consumers track their position with an <strong>offset</strong> per partition and commit it as they go; messages stay for the
          retention period (7 days by default), so a new consumer group can replay history.
        </p>
        <KafkaPartitions />
        <p>Three rules generate most Kafka interview questions:</p>
        <ul>
          <li>
            <strong>Ordering is per partition only.</strong> Give related events the same key (user id, order id) to keep their order. There is no
            global order across partitions; a single partition gives total order but caps throughput.
          </li>
          <li>
            <strong>Within a consumer group, each partition goes to at most one consumer.</strong> So the partition count is the group&apos;s maximum
            parallelism: 3 partitions and 6 consumers leaves 3 idle. Different groups each get every message (that is the pub/sub part).
          </li>
          <li>
            <strong>Adding partitions remaps keys.</strong> With <Tex>{String.raw`\text{hash}(k) \bmod P`}</Tex>, changing P moves most keys to a
            different partition, so per-key ordering breaks across the change. Over-provision partitions up front.
          </li>
        </ul>
        <QuickCheck
          question="A topic has 4 partitions. Your consumer group has 6 instances and lag keeps growing. What do you do?"
          options={[
            "Add more consumer instances",
            "Increase partitions (and consumers to match), or make each consumer faster, e.g. batching or more threads per partition with care for ordering",
            "Create a second consumer group on the same topic",
            "Switch the producer to acks=0",
          ]}
          answer={1}
          explanation={
            <>
              Two of the six instances are already idle: a group can use at most one consumer per partition. More instances do nothing; a second group
              would process every message again rather than share the work. Increase partitions (accepting the key remapping) or speed up per-partition
              processing.
            </>
          }
        />
        <CompareTable
          head={["", "Kafka (log)", "RabbitMQ / SQS (queue)"]}
          rows={[
            ["After consumption", "Kept until retention expires; replayable", "Deleted once acked"],
            ["Consumer position", "Offset per partition, owned by the consumer", "Broker tracks per-message state"],
            ["Ordering", "Per partition", "SQS standard: best effort; SQS FIFO: per message group"],
            ["Scaling consumers", "Up to the number of partitions per group", "Add consumers freely"],
            ["Sweet spot", "High-throughput event streams, replay, stream processing", "Task queues, per-message retries and routing"],
          ]}
        />
        <Callout kind="note">
          <p>
            Kafka does offer exactly-once semantics, but <em>within Kafka</em>: an idempotent producer (on by default since Kafka 3.0) removes duplicates
            from producer retries, and transactions let a consume-transform-produce job commit its output and its input offsets atomically. As soon as
            the side effect leaves Kafka (a payment API, an email) you are back to idempotent consumers.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Utilization decides everything", body: "ρ = λ / (cμ). Above 1 the backlog grows by λ − cμ per second; near 1 waits explode. A bigger queue buys time, not capacity." },
            { title: "Bound the queue", body: "Pick an overflow policy on purpose: reject (shed load) or block (back-pressure). Alert on depth and on age of the oldest message." },
            { title: "Work queue vs pub/sub", body: "Competing consumers split the work; subscriptions each get a copy. Kafka = topics (pub/sub) + consumer groups (work sharing)." },
            { title: "Delivery guarantees", body: "At-most-once: ack then work (may lose). At-least-once: work then ack (may duplicate). Exactly-once = at-least-once + idempotency key." },
            { title: "Retries", body: "Exponential backoff with jitter, a max-attempts limit, a DLQ with an alarm, and a redrive path." },
            { title: "Kafka ordering", body: "Order only within a partition; key by entity. Partitions cap a group's parallelism; adding partitions remaps keys." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why put a message queue between two services instead of calling directly?",
            a: (
              <p>
                <strong>Decoupling in time and failure:</strong> the producer succeeds even if the consumer is down or slow. <strong>Load
                leveling:</strong> a burst is buffered and drained at the consumer&apos;s pace instead of overloading it. <strong>Independent
                scaling:</strong> add consumers without touching producers. <strong>Retries</strong> come for free, and <strong>fan-out</strong> lets new
                services subscribe without changing the producer. Costs: the caller no longer gets the result synchronously (eventual consistency), you
                must handle duplicates and ordering, add monitoring for lag, and operate one more stateful system.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is the difference between a queue and a topic?",
            a: (
              <p>
                A queue delivers each message to one of its competing consumers (work distribution). A topic delivers each message to every subscription
                (broadcast); each subscription is then usually drained by its own pool of consumers. Use a queue for &quot;do this job once&quot; and a
                topic for &quot;this happened, whoever cares can react&quot;.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you guarantee that a payment message is processed exactly once?",
            a: (
              <>
                <p>
                  End-to-end exactly-once delivery is impossible over an unreliable network, so I make processing <em>effectively</em> once: at-least-once
                  delivery (ack only after success) plus an idempotent consumer. The producer attaches a stable idempotency key (order id or a UUID created
                  at request time, not at send time, so producer retries reuse it). The consumer inserts the key into a table with a unique constraint in
                  the same transaction as the balance update; a duplicate hits the constraint and becomes a no-op ack. For the external card charge, I
                  pass the same key to the payment provider&apos;s idempotency header.
                </p>
                <p>
                  If the event must also be published after a DB write, I use the transactional outbox: write the event to an outbox table in the same
                  transaction, and a relay publishes it (at-least-once again, deduplicated downstream).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Consumer lag on your queue keeps growing. Walk through your response.",
            a: (
              <p>
                First check whether it is capacity or a fault: compare input rate to processing rate, and look at errors, retries and the DLQ. A poison
                message or a failing dependency shows up as retries and flat throughput; a traffic increase shows up as higher input with healthy
                per-message latency. For capacity: scale consumers (in Kafka only up to the partition count), batch work, make processing faster
                (fewer synchronous calls, bulk DB writes). Protect the system meanwhile: back-pressure or shed low-priority work, and split priorities into
                separate queues so urgent work isn&apos;t stuck behind a bulk backfill. Long term: autoscale on lag or on oldest-message age.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you preserve the order of events for each user in Kafka while still scaling out?",
            a: (
              <p>
                Use the user id as the message key, so all of a user&apos;s events go to one partition, which a single group member reads in offset
                order. Different users are spread across partitions and processed in parallel. Keep the producer idempotent (default since Kafka 3.0)
                so retries don&apos;t reorder or duplicate within a partition. Watch for hot keys: one very active user maps to one partition, which can
                become a bottleneck; and choose the partition count up front, because adding partitions remaps keys.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Design the notification pipeline for an e-commerce site: email, SMS and push for order events.",
            a: (
              <>
                <p>
                  <strong>Clarify:</strong> volume (say 10M orders/day ≈ 115/s average, 5–10× at peak sales), latency targets (OTP SMS within seconds,
                  marketing within hours), user preferences and quiet hours, and whether duplicates are tolerable (an extra marketing email is fine,
                  a duplicate OTP is confusing).
                </p>
                <p>
                  <strong>Design:</strong> the order service writes an outbox row and publishes <code>order-placed</code> to a topic. A notification
                  service subscribes, looks up preferences and templates, and enqueues per-channel jobs onto separate queues (email, SMS, push) with
                  separate priority lanes, so a marketing blast never delays transactional messages. Channel workers call providers with idempotency
                  keys, retry with exponential backoff and jitter, respect provider rate limits with a token bucket, and dead-letter after N attempts.
                </p>
                <p>
                  <strong>Trade-offs:</strong> at-least-once plus a dedup table keyed by (event id, channel) gives effectively-once sends. Track delivery
                  status per message for support, alarm on DLQ depth and queue age, and fall back to a secondary provider when one degrades.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A service updates its database and then publishes an event. Sometimes the event is missing. Why, and how do you fix it?",
            a: (
              <p>
                That is the dual-write problem: the DB commit and the publish are two separate operations, and a crash or network error between them
                leaves them inconsistent (publishing first has the opposite failure: an event for a change that rolled back). Fix it with the
                <strong> transactional outbox</strong>: write the event into an outbox table in the same DB transaction as the business change; a relay
                (polling, or change data capture such as Debezium reading the DB log) publishes outbox rows and marks them sent. Publishing is now
                at-least-once, so consumers deduplicate by event id.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "When would you choose Kafka over SQS or RabbitMQ?",
            a: (
              <p>
                Kafka when you need very high throughput event streams, multiple independent consumers reading the same data, replay (reprocess history
                after a bug fix, bootstrap a new service), per-key ordering at scale, or stream processing. SQS or RabbitMQ when you need a task queue:
                per-message acks, visibility timeouts and retries, delayed messages, flexible routing (RabbitMQ exchanges), or simply zero partition
                planning (SQS scales with no capacity decisions). Kafka&apos;s costs: partition count limits consumer parallelism, slow consumers on one
                partition block it, per-message retry semantics must be built by you (retry topics, DLQ topics), and operating it is heavier.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
