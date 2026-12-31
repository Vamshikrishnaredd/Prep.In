import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DeadLetterQueue, DeliverySemantics, KafkaPartitions, PubSubVsWorkQueue, QueueBacklog } from "./widgets/message-queues";

/** A waiter hangs slips on a rail; the cook takes them off one by one. */
function RailPicture() {
  return (
    <svg
      viewBox="0 0 260 130"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A waiter hangs order slips on a rail, 12 an hour. Slips wait on the rail. A cook takes them off, 8 an hour."
    >
      <circle cx={32} cy={50} r={16} fill="#4f46e5" />
      <line x1={52} y1={50} x2={70} y2={50} stroke="#52525b" strokeWidth={2} />
      <path d="M70 45 L78 50 L70 55 Z" fill="#52525b" />
      <line x1={80} y1={36} x2={182} y2={36} stroke="#18181b" strokeWidth={3} />
      {[86, 105, 124, 143, 162].map((x) => (
        <rect key={x} x={x} y={38} width={14} height={28} rx={2} fill="#fef3c7" stroke="#d97706" strokeWidth={1.5} />
      ))}
      <line x1={184} y1={50} x2={200} y2={50} stroke="#52525b" strokeWidth={2} />
      <path d="M200 45 L208 50 L200 55 Z" fill="#52525b" />
      <circle cx={228} cy={50} r={16} fill="#0d9488" />
      <text x={131} y={24} fontSize={11} textAnchor="middle" fill="#18181b">
        rail
      </text>
      <text x={131} y={88} fontSize={11} textAnchor="middle" fill="#b45309">
        slips wait here
      </text>
      <text x={32} y={88} fontSize={11} textAnchor="middle" fill="#18181b">
        waiter
      </text>
      <text x={32} y={104} fontSize={10} textAnchor="middle" fill="#52525b">
        12 an hour
      </text>
      <text x={228} y={88} fontSize={11} textAnchor="middle" fill="#18181b">
        cook
      </text>
      <text x={228} y={104} fontSize={10} textAnchor="middle" fill="#52525b">
        8 an hour
      </text>
    </svg>
  );
}

export default function MessageQueues() {
  return (
    <>
      <Lead>
        <p>
          It is lunch time in a busy restaurant. Orders come in faster than the cook can make them. Must the waiter stand at the kitchen door until
          each dish is ready?
        </p>
        <p>
          No. The waiter hangs a slip on a rail and walks away. The cook takes the slips one by one. A <strong>message queue</strong> is that rail,
          for computer programs.
        </p>
      </Lead>

      <BigIdea
        hook="A queue lets the sender walk away while the worker catches up. It does not make the worker faster."
        because="Waiting jobs sit on the rail. If jobs keep coming faster than they are done, the pile only grows. A worker that fails halfway can also cause a job to be done twice."
      >
        <RailPicture />
      </BigIdea>

      <Section id="by-hand" title="A waiter, a rail and one cook" eyebrow="Start here">
        <p>
          For 2 hours, the waiter hangs 12 order slips an hour. The cook can finish 8 an hour, so one dish takes 7.5 minutes. After those 2 hours, no
          new orders come.
        </p>
        <QuickCheck
          kind="predict"
          question="One dish takes 7.5 minutes to cook. About how long does the very last order, hung at the end of hour 2, wait for its food?"
          options={["About 7.5 minutes", "About 15 minutes", "About 1 hour", "It is never cooked"]}
          answer={2}
          explanation="About 1 hour. At that moment 8 slips hang on the rail, and the last one is at the back. 8 dishes × 7.5 minutes = 60 minutes. The table below shows how the pile grows."
        />
        <CompareTable
          head={["After hour", "Came", "Done", "Hanging"]}
          rows={[
            ["1", "12", "8", "4"],
            ["2", "24", "16", "8"],
            ["3 (no new)", "24", "24", "0"],
          ]}
          caption="“Came” and “Done” are totals since the start."
        />
        <ul>
          <li>The pile grows by 12 − 8 = 4 slips an hour.</li>
          <li>Once orders stop, 1 more hour clears the 8 slips.</li>
          <li>The waiter never had to stand and wait for the cook.</li>
          <li>With two cooks (16 an hour), no pile builds up on average.</li>
        </ul>
        <p>
          Now something goes wrong. A cook finishes a dish, but falls ill before crossing off the slip. The next cook sees the slip and cooks it{" "}
          <em>again</em>. The fix: write the order number on each finished dish. A second dish with the same number is not served.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["An order slip", "message"],
            ["The rail", "queue"],
            ["The software that looks after the rail", "broker"],
            ["The waiter, who hangs slips", "producer"],
            ["The cook, who takes slips", "consumer"],
            ["Slips still hanging", "backlog (or lag)"],
            ["Crossing off a slip", "ack (short for acknowledge: “done”)"],
            ["A slip may be cooked again", "at-least-once delivery"],
            ["Checking the order number first", "idempotent consumer (doing it twice = doing it once)"],
            ["A separate nail for slips that never work", "dead-letter queue"],
          ]}
        />
      </Section>

      <Section id="why-queues" title="A buffer between two speeds" eyebrow="Basics">
        <p>
          A normal call between two programs is like a phone call. The caller waits for the answer. If the other side is down, the caller fails too.
          This is a <strong>synchronous call</strong>.
        </p>
        <p>
          With a queue in between, the producer only hands the message to the broker. The broker saves it safely on disk (if set up to do so) until a
          consumer takes it. Now the two sides can run at different speeds, grow separately and fail separately.
        </p>
        <p>
          One number tells you if the consumers can keep up. Divide the work coming in by the most that can be done. This is the{" "}
          <strong>utilization</strong>, written ρ (“rho”).
        </p>
        <Formula
          label="Utilization and backlog growth"
          tex={String.raw`\rho = \frac{\lambda}{c\,\mu}, \qquad \frac{d\,\text{backlog}}{dt} \approx \lambda - c\,\mu \;\;\text{when } \rho > 1`}
          phoneTex={String.raw`\begin{gathered}\rho = \frac{\lambda}{c\,\mu} \\ \frac{d\,\text{backlog}}{dt} \approx \lambda - c\,\mu \\ \text{when } \rho > 1 \end{gathered}`}
          where={[
            [String.raw`\lambda`, "“lambda”: messages arriving per second (or per hour)"],
            [String.raw`\mu`, "“mu”: what one consumer finishes in that time = 1 ÷ time per message"],
            [String.raw`c`, "number of consumers"],
            [String.raw`\rho`, "utilization: the busy share"],
            [String.raw`\frac{d\,\text{backlog}}{dt}`, "how fast the backlog grows"],
          ]}
        >
          <strong>In words:</strong> one cook gives ρ = 12 ÷ (1 × 8) = 1.5. That is above 1, so the pile grows by 12 − 8 = 4 slips an hour. Two cooks
          give ρ = 12 ÷ 16 = 0.75, so they keep up.
        </Formula>
        <p>
          Below 1, the queue empties on average. But messages arrive in random clumps, so lines still form. The nearer ρ gets to 1, the longer you
          wait, and it rises steeply.
        </p>
        <Callout kind="note" title="Going deeper: how steeply?">
          <p>
            Take one server with random arrivals and random service times (the “M/M/1” model). The average number waiting is ρ²/(1 − ρ). That is 0.5
            at ρ = 0.5, 8.1 at ρ = 0.9 and 98 at ρ = 0.99.
          </p>
        </Callout>
        <QuickCheck
          kind="predict"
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
              The backlog grows by 120 − 100 = 20 messages a second. So 9,000,000 extra places fill in 450,000 s, about 5.2 days. That is a delay, not a
              fix. With 10M messages ahead, a new one waits 10M ÷ 100 = 100,000 s, over a day. Try it in the figure below.
            </>
          }
        />
        <p>
          Press <strong>Play</strong>. It starts with more work than two consumers can do. Watch the pile, add a third consumer, then try the buttons
          for a full queue.
        </p>
        <QueueBacklog />
        <Trap
          title="“a longer queue fixes a slow consumer”"
          wrong="Work comes in at 120 a second and 100 get done, so allow 10 million messages in the queue."
          right="Add consumers, make each one faster, or send less. The queue soaks up a short burst. It adds no capacity."
          why="While more comes in than goes out, the wait keeps growing, and so does the space used. Something breaks in the end."
        />
        <p>
          So give the queue a size limit. Then choose what happens when it is full. Blocking the producer is called <strong>back-pressure</strong>:
          the slowness travels back to the sender.
        </p>
        <CompareTable
          head={["When full", "What happens", "Use when"]}
          rows={[
            ["No limit (unbounded)", "The pile and the wait grow without end", "Never on purpose; bursts must be short and rare"],
            ["Reject or drop", "The broker says no (HTTP 429 “too many requests”, or a send error). The producer retries later or gives up.", "The work can be dropped, or the sender can retry"],
            ["Block (back-pressure)", "The producer waits, and so does whoever feeds it", "Losing data is not acceptable"],
          ]}
        />
      </Section>

      <Section id="pubsub" title="Work queues and pub/sub" eyebrow="Core">
        <p>
          Cooks share the order slips: each slip goes to one cook. Now think of a school notice. Every class gets its own copy. Both are called
          “queues” in daily talk.
        </p>
        <p>
          In a <strong>work queue</strong>, consumers <em>compete</em>. Each message goes to one of them, so more consumers means more work done. In{" "}
          <strong>publish/subscribe</strong> (pub/sub), a message is sent to a named channel called a <strong>topic</strong>. Every{" "}
          <strong>subscription</strong> (a reader who signed up) gets its own copy. The sender does not need to know who they are.
        </p>
        <p>Switch between the two models, then make one subscriber slow. Watch which line grows.</p>
        <PubSubVsWorkQueue />
        <p>
          Real systems mix both. A topic copies each message to several subscriptions, and a group of workers shares each one. Kafka does this with a
          topic plus <strong>consumer groups</strong> (teams of consumers). On AWS, the service SNS (topic) feeds SQS (queues).
        </p>
        <p>The big win: a slow analytics reader builds up only its own pile. Order emails are not delayed.</p>
        <CompareTable
          head={["", "Work queue", "Pub/sub"]}
          rows={[
            ["Each message goes to", "One consumer", "Every subscription (one copy each)"],
            ["Adding consumers", "More work gets done", "Adds a new reader of its own"],
            ["Typical use", "Background jobs: resize images, send one email", "Events: order placed → billing, email, search, analytics"],
            ["Examples", "SQS, RabbitMQ queue, Celery", "Kafka topics, SNS, Google Pub/Sub, RabbitMQ fanout exchange"],
          ]}
        />
      </Section>

      <Section id="delivery" title="Delivery guarantees" eyebrow="Core">
        <p>
          A consumer takes a message and does some work that changes something: charges a card, or saves a row. This change is a{" "}
          <strong>side effect</strong>. Then it sends an ack, and the broker may delete the message.
        </p>
        <p>The program can crash between any two steps. The order of the last two steps decides what a crash costs.</p>
        <StepsList
          items={[
            {
              title: "At-most-once: ack, then work",
              body: "A crash after the ack loses the message. Fine for rough measurements or “is online” signals, not for money.",
            },
            {
              title: "At-least-once: work, then ack",
              body: "A crash after the work but before the ack means the broker sends it again. The work can happen twice. This is the usual setup with SQS, RabbitMQ (manual acks) and Kafka.",
            },
            {
              title: "Effectively-once: at-least-once + idempotent consumer",
              body: "Save the message's ID in the same all-or-nothing step as the work. A repeat finds the ID and changes nothing.",
            },
          ]}
        />
        <p>
          Press <strong>Play</strong> in each of the three designs. With the same crashes, compare the money charged with the $190 expected.
        </p>
        <DeliverySemantics />
        <p>
          The broker alone cannot promise <strong>exactly-once</strong> from end to end. It cannot know if your consumer charged the card before it
          crashed. So you make repeats harmless instead. The ID you check is called the <strong>idempotency key</strong>.
        </p>
        <p>Here is the restaurant in Python. Slip 7 arrives twice, and the second time is skipped.</p>
        <CodeBlock
          lang="python"
          title="The order number check"
          code={`done = set()      # a set keeps each order number once
plates = []

def cook(order_no, dish):
    if order_no in done:        # seen this number before?
        return "skipped"
    plates.append(dish)
    done.add(order_no)
    return "cooked"

# slip 7 comes twice: the first cook never crossed it off
for order_no, dish in [(6, "dosa"), (7, "idli"), (7, "idli"), (8, "vada")]:
    print(order_no, dish, cook(order_no, dish))
print("plates served:", len(plates))`}
          output={`6 dosa cooked
7 idli cooked
7 idli skipped
8 vada cooked
plates served: 3`}
        />
        <p>
          <strong>In words:</strong> slips 6, 7 and 8 are cooked once each. The second slip 7 finds 7 in <code>done</code>, so only 3 plates go out.
        </p>
        <p>
          A real program can crash, and a set in memory is then lost. So a real system keeps the IDs in a database. The next sample needs a
          PostgreSQL database. It saves the ID and takes the money in one <strong>transaction</strong> (all steps happen, or none).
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
        <p>
          <strong>In words:</strong> write down <code>order-42</code>. <code>UNIQUE</code> means the table refuses a second copy. If nothing was
          written, stop and ack. Otherwise take 25 from user 7 and <code>COMMIT</code> (save both together).
        </p>
        <Trap
          title="“check the key first, then do the work”"
          wrong="Ask a cache “have I seen order-42?”. It says no. Then charge the card in a separate step."
          right="Make the check and the work one step that cannot be split: a unique constraint, a conditional write (write only if absent) or a transaction."
          why="Two copies of the message can both pass the check before either one records it. For an outside service, send the key along: many payment providers accept an Idempotency-Key header."
        />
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
              No ack arrived. The <strong>visibility timeout</strong> is how long a taken message stays hidden from others (30 s by default in SQS).
              When it ends, the message shows again and another consumer repeats the work. The broker cannot see your database.
            </>
          }
        />
        <SubHeading>Retries, poison messages and the dead-letter queue</SubHeading>
        <p>
          Trying again fixes short problems, like a slow network or a restart. But some messages fail every time: broken data, a row that was
          deleted, a bug. This is a <strong>poison message</strong>. Retrying it for ever wastes work. In a queue that keeps order, it also blocks
          everything behind it.
        </p>
        <p>
          So limit the tries, then move the message to a <strong>dead-letter queue</strong> (DLQ), the separate nail. SQS calls the limit{" "}
          <code>maxReceiveCount</code>, set in its “redrive policy”.
        </p>
        <p>
          Press <strong>Play</strong> and wait for a violet diamond. Then switch the dead-letter queue on.
        </p>
        <DeadLetterQueue />
        <Callout kind="tip">
          <p>In an interview, give every queue three things:</p>
          <ul>
            <li>
              <strong>Exponential backoff with jitter</strong>: wait longer after each failure, plus a small random extra. Then all the retries do not
              hit a recovering service at the same moment.
            </li>
            <li>
              A <strong>DLQ with an alarm</strong> on how many messages it holds.
            </li>
            <li>
              A <strong>redrive</strong> step: send the DLQ messages through again after the bug is fixed.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section id="kafka" title="Kafka: partitions, consumer groups and ordering" eyebrow="Advanced">
        <p>
          Think of a shop&apos;s bill book. New lines are added at the end, and reading a line does not tear it out. <strong>Kafka</strong> stores
          messages like that. It is a <strong>log</strong> (add at the end only), copied to several machines.
        </p>
        <p>
          A topic is split into <strong>partitions</strong>, which are separate logs. The producer picks one from the message&apos;s <strong>key</strong>{" "}
          (a label such as a user id): <Tex>{String.raw`\text{hash}(\text{key}) \bmod P`}</Tex>.
        </p>
        <p>
          <strong>In words:</strong> turn the key into a number (the <strong>hash</strong>), divide by the number of partitions P, and keep the
          remainder. If the hash is 7 and P is 3, the message goes to partition 1. Messages without a key are spread across partitions.
        </p>
        <p>
          Each consumer group remembers how far it has read in each partition. That position is the <strong>offset</strong>, and saving it is called a
          commit. Messages stay for the <strong>retention</strong> time (7 days by default). So a new group can read the history again.
        </p>
        <p>Watch the partitions fill. Set 6 consumers on 3 partitions, then turn off the key.</p>
        <KafkaPartitions />
        <p>Three rules answer most Kafka interview questions:</p>
        <ul>
          <li>
            <strong>Order holds only inside one partition.</strong> Give related events the same key (user id, order id). There is no order across
            partitions. One partition gives full order, but limits how much you can process.
          </li>
          <li>
            <strong>In a consumer group, each partition goes to at most one consumer.</strong> So the partition count limits how many can work at once.
            With 3 partitions and 6 consumers, 3 sit idle. Each group still gets every message (the pub/sub part).
          </li>
          <li>
            <strong>Adding partitions moves keys.</strong> In <Tex>{String.raw`\text{hash}(k) \bmod P`}</Tex>, P changes, so many keys get a new remainder. A key&apos;s order can break at that
            moment. Create more partitions than you need at the start.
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
              Only 4 of the 6 can work, one per partition, so 2 are already idle. More of them do nothing. A second group would process every message
              again, not share the work. Add partitions (keys will move) or make the work on each partition faster.
            </>
          }
        />
        <CompareTable
          head={["", "Kafka (log)", "RabbitMQ / SQS (queue)"]}
          rows={[
            ["After reading", "Kept until retention ends; can be read again", "Deleted once acked"],
            ["Who tracks progress", "The consumer: one offset per partition", "The broker tracks each message"],
            ["Ordering", "Per partition", "SQS standard: not promised. SQS FIFO (first in, first out): per message group"],
            ["Adding consumers", "Helps up to the number of partitions per group", "Add them freely"],
            ["Best for", "Huge event streams, replay, live processing", "Task queues, retrying single messages, routing"],
          ]}
        />
        <Callout kind="note" title="Going deeper: exactly-once inside Kafka">
          <p>
            Kafka does offer exactly-once, but <em>within Kafka</em>. An idempotent producer (the default since Kafka 3.0) removes copies made by its
            own retries. Transactions let a read–process–write job save its output and its input offsets together. Readers must be set to read only
            committed data. Once the effect leaves Kafka (a payment, an email), you need idempotent consumers again.
          </p>
          <p>Newer Kafka versions also offer “share groups”, where several consumers can share one partition, more like a work queue.</p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Utilization ρ: what is it?", back: "ρ = λ ÷ (c × μ): arrival rate over all the consumers' capacity. Above 1, the backlog keeps growing." },
            { front: "Overloaded: how fast does the backlog grow?", back: "By λ − c × μ. Example: 120 in and 100 done per second gives 20 more messages every second." },
            {
              front: "12 orders an hour, 1 cook does 8, for 2 hours. Slips left? Time to clear?",
              back: "(12 − 8) × 2 = 8 slips. With no new orders, 8 ÷ 8 = 1 hour.",
            },
            { front: "Why can the same message be processed twice?", back: "The consumer did the work but crashed before the ack. The broker saw no ack, so it sends the message again." },
            { front: "Why give all of one user's events the same Kafka key?", back: "They land in one partition, which one consumer of the group reads in order. Order is kept only inside a partition." },
            { front: "A bigger queue fixes an overload?", back: "No. It only delays the moment it fills, while the wait keeps growing. Add capacity or send less." },
            { front: "More consumers than Kafka partitions: more speed?", back: "No. In a consumer group each partition has at most one consumer, so the extra ones sit idle." },
            { front: "How do you get “effectively-once”?", back: "At-least-once delivery plus an idempotent consumer: save the message key and the effect in one transaction." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/rate-limiting", title: "Rate limiting", why: "The other way to handle too much: let less in." },
            { href: "/system-design/load-balancing", title: "Load balancing", why: "Sharing work among many servers, like competing consumers." },
            { href: "/system-design/replication-sharding", title: "Replication and sharding", why: "Partitions are shards; the copies are replicas." },
            { href: "/system-design/consistent-hashing", title: "Consistent hashing", why: "A way to add machines without moving most keys." },
            { href: "/system-design/api-design", title: "API design", why: "The same key trick makes a repeated request safe." },
            { href: "/system-design/design-news-feed", title: "Case study: news feed", why: "Workers copy one post into many boxes." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Utilization decides", body: "ρ = λ / (cμ). Above 1 the backlog grows by λ − cμ per second; near 1 waits shoot up. A bigger queue buys time, not capacity." },
            { title: "Limit the queue", body: "Choose what happens when full: reject (drop load) or block (back-pressure). Alert on the pile size and on the age of the oldest message." },
            { title: "Work queue vs pub/sub", body: "Competing consumers split the work; subscriptions each get a copy. Kafka = topics (pub/sub) + consumer groups (work sharing)." },
            { title: "Delivery guarantees", body: "At-most-once: ack then work (may lose). At-least-once: work then ack (may repeat). Effectively once: at-least-once + idempotency key." },
            { title: "Retries", body: "Exponential backoff with jitter, a limit on tries, a DLQ with an alarm, and a way to redrive." },
            { title: "Kafka ordering", body: "Order only inside a partition; use the user or order id as key. Partitions limit a group's parallel work; adding partitions moves keys." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why put a message queue between two services instead of calling directly?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> so the sender does not have to wait for the receiver, or fail when it fails.
                </p>
                <p>
                  <strong>Decoupling:</strong> the producer succeeds even if the consumer is down or slow. <strong>Load leveling:</strong> a burst waits
                  in the queue and is handled at the consumer&apos;s pace. <strong>Independent scaling:</strong> add consumers without touching
                  producers. <strong>Retries</strong> come built in, and <strong>fan-out</strong> lets new services subscribe without changing the
                  producer.
                </p>
                <p>
                  Costs: the caller does not get the result at once, so other parts catch up later (eventual consistency). You must handle repeats and
                  ordering, watch the lag, and run one more system that stores data.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What is the difference between a queue and a topic?",
            a: (
              <p>
                <strong>In short:</strong> a queue gives each message to one worker; a topic gives a copy to everyone who subscribed. Each
                subscription is then usually emptied by its own pool of consumers. Use a queue for “do this job once”. Use a topic for “this happened,
                whoever cares can react”.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you guarantee that a payment message is processed exactly once?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> I let it arrive more than once, and make sure only the first one has any effect.
                </p>
                <p>
                  Exactly-once delivery over an unreliable network is impossible end to end. So I use at-least-once (ack only after success) plus an
                  idempotent consumer. The producer adds a stable key (order id, or a UUID, a long random id). It is created with the request, not at
                  send time, so producer retries reuse it.
                </p>
                <p>
                  The consumer inserts the key into a table with a unique constraint, in the same transaction as the balance update. A repeat hits the
                  constraint and is only acked. For the outside card charge, I pass the same key in the payment provider&apos;s idempotency header.
                </p>
                <p>
                  If an event must also be published after a database write, I use the <strong>transactional outbox</strong>: write the event to an
                  outbox table in the same transaction. A relay program publishes it later (at-least-once again, so readers remove repeats).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Consumer lag on your queue keeps growing. Walk through your response.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> first find out if something is broken or if there is too much work.
                </p>
                <p>
                  Compare the input rate with the processing rate, and look at errors, retries and the DLQ. A poison message or a failing service shows
                  up as retries and flat output. More traffic shows up as higher input while each message still takes the usual time.
                </p>
                <p>
                  For too much work: add consumers (in a Kafka consumer group, only up to the partition count), handle messages in batches, and make
                  each one faster (fewer waiting calls, bulk database writes). Meanwhile protect the system: back-pressure, or drop low-priority work.
                  Put urgent work in its own queue, so a big old job does not block it. Long term: add consumers automatically when lag or the oldest
                  message&apos;s age rises.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you preserve the order of events for each user in Kafka while still scaling out?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> use the user id as the key, so each user&apos;s events stay in one line.
                </p>
                <p>
                  All of a user&apos;s events go to one partition, which one group member reads in offset order. Different users are spread across
                  partitions and handled in parallel. Keep the producer idempotent (the default since Kafka 3.0), so retries do not reorder or repeat
                  within a partition.
                </p>
                <p>
                  Watch for <strong>hot keys</strong>: one very active user sits on one partition, which can become the slow spot. Choose the partition
                  count early, because adding partitions moves keys.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Design the notification pipeline for an e-commerce site: email, SMS and push for order events.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the order service announces the event, and a separate queue per channel does the sending.
                </p>
                <p>
                  <strong>Ask first:</strong> volume (say 10M orders a day ≈ 115 a second on average, 5–10× at peak sales). How fast? (one-time
                  password SMS in seconds, marketing in hours). User preferences and quiet hours. Are repeats acceptable? An extra marketing email is
                  fine; a second password SMS is confusing.
                </p>
                <p>
                  <strong>Design:</strong> the order service writes an outbox row and publishes <code>order-placed</code> to a topic. A notification
                  service subscribes, looks up preferences and message templates, and puts jobs on separate queues (email, SMS, push). Urgent messages
                  get their own lane, so a marketing blast never delays them. Workers call the providers with idempotency keys and retry with backoff and
                  jitter. They respect the provider&apos;s rate limits (a token bucket: a send needs a token, and tokens refill slowly). After N tries
                  the job goes to a DLQ.
                </p>
                <p>
                  <strong>Trade-offs:</strong> at-least-once plus a table of sent keys (event id, channel) gives effectively-once sends. Track each
                  message&apos;s status for support, alarm on DLQ size and queue age, and switch to a backup provider when one gets worse.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A service updates its database and then publishes an event. Sometimes the event is missing. Why, and how do you fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> saving and publishing are two separate steps, and a failure can happen between them.
                </p>
                <p>
                  This is the <strong>dual-write problem</strong>. A crash or network error after the database save loses the event. Publishing first
                  has the opposite fault: an event for a change that was undone.
                </p>
                <p>
                  Fix it with the <strong>transactional outbox</strong>: write the event into an outbox table in the same transaction as the change. A
                  relay publishes those rows and marks them sent. It can poll the table, or use change data capture (such as Debezium, which reads the
                  database&apos;s log). Publishing is now at-least-once, so consumers remove repeats by event id.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "When would you choose Kafka over SQS or RabbitMQ?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> Kafka for large event streams that many readers replay; SQS or RabbitMQ for a list of jobs.
                </p>
                <p>
                  Kafka: very high volume, several independent readers of the same data, replay (redo history after a bug fix, or fill a new service),
                  order per key at scale, or stream processing.
                </p>
                <p>
                  SQS or RabbitMQ: a task queue with an ack per message, visibility timeouts or redelivery, retries, delayed messages, or flexible
                  routing (RabbitMQ exchanges). SQS standard queues also need no partition planning.
                </p>
                <p>
                  Kafka&apos;s costs: the partition count limits parallel work, a slow message holds up its partition, you build per-message retries
                  yourself (retry topics, DLQ topics), and it is heavier to run.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
