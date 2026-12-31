import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { GroupSize, MessageJourney, OrderAndRepeats, PollingTimeline } from "./widgets/design-chat-app";

function LinePicture() {
  return (
    <svg
      viewBox="0 0 260 164"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Phoning every 10 minutes: five empty calls, and a letter from minute 21 is heard at minute 30. With one open line it is heard at minute 21."
    >
      <g fontSize={11} fill="#18181b">
        <text x={15} y={14} fontWeight="bold">Way 1: call every 10 min</text>
        <text x={96} y={31} textAnchor="middle">letter at 21</text>
        <text x={132} y={76} textAnchor="middle">heard at 30</text>
        <text x={15} y={102} fontWeight="bold">Way 2: keep one line open</text>
        <text x={96} y={158} textAnchor="middle">heard at 21</text>
      </g>
      <path d="M15 52H245M15 46V58" stroke="#71717a" fill="none" />
      <g fill="#ffffff" stroke="#71717a" strokeWidth={1.5}>
        <circle cx={53} cy={52} r={5} />
        <circle cx={92} cy={52} r={5} />
        <circle cx={168} cy={52} r={5} />
        <circle cx={207} cy={52} r={5} />
        <circle cx={245} cy={52} r={5} />
      </g>
      <path d="M96 35L101 40L96 45L91 40Z" fill="#2563eb" />
      <circle cx={130} cy={52} r={7} fill="#ea580c" />
      <rect x={15} y={126} width={230} height={12} rx={4} fill="#047857" />
      <path d="M96 110L101 115L96 120L91 115Z" fill="#2563eb" />
      <path d="M96 120V144M92 139L96 145L100 139" stroke="#2563eb" strokeWidth={2} fill="none" />
    </svg>
  );
}

const INBOX = `class Inbox:
    def __init__(self):
        self.next = 1      # the number I want now
        self.held = {}     # early arrivals: number -> text

    def receive(self, seq, text):
        if seq < self.next or seq in self.held:
            return []                  # a repeat: drop it
        self.held[seq] = text
        shown = []
        while self.next in self.held:  # no gap here
            shown.append(self.held.pop(self.next))
            self.next += 1
        return shown

inbox = Inbox()
notes = {1: "Meet at 5?", 2: "Or at 6?", 3: "OK!"}
for seq in [1, 3, 3, 2]:
    out = inbox.receive(seq, notes[seq])
    print(seq, out, "want", inbox.next)`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You type “Meet at 5?” and your friend reads it a second later. We design the system behind that. It must work even when your friend’s phone is off.
        </p>
      </Lead>

      <BigIdea
        hook="Keep a line open to each phone. Save each message before saying “sent”. Number it, to catch gaps."
        because="An open line lets the server speak first. A saved, numbered message can be sent again safely until it arrives."
      >
        <LinePicture />
      </BigIdea>

      <Section id="by-hand" title="Ben waits for a letter" eyebrow="Start here">
        <p>
          Ben waits for a letter at home. The post office has it, but Ben cannot see that. He tries two ways, each for one hour.
        </p>
        <p>
          <strong>Way 1:</strong> Ben phones the post office every 10 minutes and asks, “Anything for me?”. A letter comes in at minute 21.
        </p>
        <p>
          <strong>Way 2:</strong> Ben phones once and keeps the line open. The post office speaks when a letter comes.
        </p>
        <QuickCheck
          kind="predict"
          question="Ben wants to hear sooner. In Way 1 he now phones every 1 minute, and still one letter comes. How many calls in the hour bring nothing?"
          options={["5", "6", "59", "21"]}
          answer={2}
          explanation="He makes 60 calls and only one brings news, so 59 are wasted. He waits less, but the post office answers ten times as many calls."
        />
        <CompareTable
          head={["In one hour", "Way 1", "Way 2"]}
          rows={[
            ["Calls made", "6", "1"],
            ["Empty calls", "5", "0"],
            ["Heard at", "min 30", "min 21"],
            ["Late by", "9 min", "0 min"],
            ["Line busy", "briefly", "all hour"],
          ]}
          caption="The calls in Way 1 are at minutes 10, 20, 30, 40, 50 and 60."
        />
        <p>
          Now a second problem. Your friend writes three short notes: 1 “Meet at 5?”, 2 “Or at 6?” and 3 “OK!”. The post brings them as 1, 3, 2.
        </p>
        <CompareTable
          head={["Note arrives", "No numbers", "With numbers"]}
          rows={[
            ["1", "Meet at 5?", "Meet at 5?"],
            ["3", "OK!", "(waits for 2)"],
            ["2", "Or at 6?", "Or at 6?, OK!"],
          ]}
          caption="Each row shows what Ben reads at that moment, after the lines above."
        />
        <p>
          Without numbers, Ben reads “Meet at 5? OK! Or at 6?”. With numbers, he sees that 2 is missing. He holds note 3 back until 2 comes.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Asking again and again", "polling"],
            ["One line kept open both ways", "WebSocket"],
            ["The number on each note", "sequence number"],
            ["Saying “got it” back", "acknowledgement (ack)"],
            ["The post office", "server"],
            ["Ben, the one asking", "client"],
          ]}
        />
      </Section>

      <Section id="requirements" title="What must the app do?" eyebrow="Ask first">
        <p>In an interview, ask before you draw. Agree on a short list like this one.</p>
        <StepsList
          items={[
            { title: "Send messages", body: "One-to-one chats and group chats." },
            { title: "Keep the order", body: "Everyone in a chat sees the same order." },
            { title: "Lose nothing", body: "A message still arrives when the other phone was off." },
            { title: "Show ticks", body: "Sent, delivered and read." },
            { title: "Many devices", body: "A phone and a laptop both get the chat." },
          ]}
        />
        <p>
          Also say how well. A message between two online people should arrive within about a second. A saved message must never disappear. Leave voice calls and video out, and say that you are doing so.
        </p>
      </Section>

      <Section id="sums" title="Rough sums before design" eyebrow="Numbers first">
        <p>
          These numbers are assumptions for this design, not facts about any real app. Say 10 million people use it each day. Each sends 40 messages of about 200 bytes.
        </p>
        <Formula
          tex={String.raw`\frac{10{,}000{,}000 \times 40}{86{,}400} \approx 4{,}600 \text{ messages a second}`}
          phoneTex={String.raw`\begin{aligned} 10^7 \times 40 &= 4 \times 10^8 \text{ a day} \\ 4 \times 10^8 / 86{,}400 &\approx 4{,}600 \text{ a second} \end{aligned}`}
          label="Average message rate"
        >
          <strong>In words:</strong> 10 million people times 40 messages is 400 million messages a day. A day has 86,400 seconds, so that is about 4,600 a second on average.
        </Formula>
        <CompareTable
          head={["Question", "Rough answer"]}
          rows={[
            ["Busy hour, if 3 times the average", "about 14,000 messages a second"],
            ["New data: 400 million × 200 bytes", "80 GB a day"],
            ["In a year: 80 GB × 365", "about 29 TB, before copies"],
            ["Open lines at the same time (assumed)", "1 million"],
            ["Servers, at 50,000 lines each (assumed)", "20 at the very least"],
          ]}
        />
        <p>
          Twenty servers leave no room for a failure. If one dies, 19 servers must hold 1 million lines. That is about 52,600 each, over the limit. So run some spares, say 25 servers with 40,000 lines each.
        </p>
      </Section>

      <Section id="open-lines" title="Holding the lines open" eyebrow="The simple version">
        <p>
          A normal web request works like Way 1. The phone asks, the server answers, and the exchange is over. The server cannot start a talk on its own.
        </p>
        <p>
          A <strong>WebSocket</strong> works like Way 2. It begins as an ordinary <Link href="/os-networking/http-https" className="text-indigo-700 underline">HTTP</Link> request that asks to upgrade. After that, the connection stays open and both sides may send at any time.
        </p>
        <p>
          Some networks block or cut such lines. The usual backup is <strong>long polling</strong>. The phone asks, and the server holds the question until it has news or a time limit passes. Then the phone asks again.
        </p>
        <p>
          Now polling at full size. If 1 million phones each ask every 10 seconds, that is 100,000 requests a second. The app sends only about 4,600 messages a second. So most answers would be empty.
        </p>
        <p>
          In the figure, start with Ben’s case. Then add messages and switch between the three ways.
        </p>
        <PollingTimeline />
        <p>
          A server whose job is to hold these lines is a <strong>gateway</strong>. With many gateways, you need to know where each person is. A small table says which user is on which gateway. It often lives in a fast key-value store, such as Redis.
        </p>
        <CompareTable
          head={["User and device", "Gateway"]}
          rows={[
            ["Asha, phone", "gateway 1"],
            ["Ben, phone", "gateway 2"],
            ["Ben, laptop", "gateway 5"],
          ]}
          caption="One person can have several lines, one for each device."
        />
        <p>
          A gateway is not <em>stateless</em> (free of memory between requests), because it holds live lines. So keep its job small. It moves messages in and out. The thinking happens in a separate <strong>chat service</strong> behind it. A <Link href="/system-design/load-balancing" className="text-indigo-700 underline">load balancer</Link> (the person at the door) picks a gateway when a phone connects.
        </p>
      </Section>

      <Section id="one-message" title="The way of one message" eyebrow="The core path">
        <p>Asha sends “Meet at 5?” to Ben. In this chat it becomes number 42.</p>
        <StepsList
          items={[
            { title: "Send", body: "Asha’s phone sends it up its open line to gateway 1." },
            { title: "Save", body: "The chat service gives it a number and writes it to the store." },
            { title: "Tick “sent”", body: "Only now does the server tell Asha it has the message." },
            { title: "Deliver", body: "The chat service finds Ben in the table and sends through gateway 2." },
            { title: "Tick “delivered”", body: "Ben’s phone sends an ack, and the server passes it to Asha." },
            { title: "Later, “read”", body: "Ben opens the chat, and his phone reports that too." },
          ]}
        />
        <QuickCheck
          kind="predict"
          question="When is it safe to show Asha the first tick, “sent”?"
          options={[
            "As soon as she presses send",
            "Once the server has saved the message",
            "Once gateway 1 has it in memory",
            "Once Ben has read it",
          ]}
          answer={1}
          explanation="The tick is a promise that the message will not be lost. A gateway can die and forget what was in memory. So save first, then tick. The figure below shows the order."
        />
        <MessageJourney />
        <p>
          The services can talk to each other directly, or through a <Link href="/system-design/message-queues" className="text-indigo-700 underline">message queue</Link> (a rail where jobs wait). A queue helps when one side is slow or briefly down.
        </p>
      </Section>

      <Section id="offline" title="Ben’s phone is off" eyebrow="When it breaks">
        <p>
          Ben is in no row of the table. Nothing is lost, because the message is already in the store. It waits there.
        </p>
        <p>
          The server also asks for a <strong>push notification</strong>. That is a notice sent through the phone maker’s service. Apple runs one for iPhones, and Android apps commonly use Google’s Firebase Cloud Messaging.
        </p>
        <p>
          A push may come late or not at all. Treat it as a tap on the shoulder, not as delivery. The store holds the truth.
        </p>
        <p>
          When Ben’s phone connects again, it says, “In this chat I have up to 41.” The server sends everything after 41.
        </p>
        <CompareTable
          head={["In the store", "Ben has it?", "Sent now?"]}
          rows={[
            ["40", "yes", "no"],
            ["41", "yes", "no"],
            ["42", "no", "yes"],
            ["43", "no", "yes"],
          ]}
          caption="Here Asha sent one more message, number 43, while Ben was away."
        />
        <p>
          Each device keeps its own “up to” number. So Ben’s laptop can catch up later, even if his phone already has everything.
        </p>
      </Section>

      <Section id="order" title="Never twice, and in order" eyebrow="Hard corner">
        <p>
          Asha’s phone sends a message, and no answer comes back. Was the message lost, or only the answer? Her phone cannot tell, so it sends again.
        </p>
        <p>
          That gives <strong>at-least-once delivery</strong>: nothing is lost, but copies can appear. The cure has two parts.
        </p>
        <StepsList
          items={[
            { title: "An id from the sender", body: "Asha’s phone gives each message its own id, and keeps it on every retry. The server checks the id before saving. A second copy gets “sent” again, but no new row." },
            { title: "A sequence number from the server", body: "Each chat has its own row of numbers: 1, 2, 3 and so on. One place hands them out. The receiving phone sorts by them." },
          ]}
        />
        <p>
          An action that gives the same result when done twice is called <strong>idempotent</strong>. The id makes saving idempotent.
        </p>
        <p>
          Now back to Ben’s three notes, with number 3 sent twice. This code keeps early notes aside, drops repeats and returns what may be shown.
        </p>
        <CodeBlock
          lang="python"
          title="inbox.py"
          code={INBOX}
          output={`1 ['Meet at 5?'] want 2
3 [] want 2
3 [] want 2
2 ['Or at 6?', 'OK!'] want 4`}
        />
        <p>
          <strong>In words:</strong> note 1 is the one wanted, so it shows. Note 3 is early and waits. The second 3 is dropped. Note 2 fills the gap, so 2 and 3 show together.
        </p>
        <p>
          If a gap stays open for a few seconds, the phone asks the server for the missing numbers. In the figure, try other orders.
        </p>
        <OrderAndRepeats />
        <Trap
          title="“Sort the messages by the time on the sender’s phone”"
          wrong="Ben’s clock is 2 minutes slow. His “OK!” sorts before the question it answers."
          right="The server numbers each chat: question 42, answer 43. Phones sort by number."
          why="Phone clocks differ, and two messages can carry the same time. Show the time, but do not order by it."
        />
      </Section>

      <Section id="storing" title="Storing the messages" eyebrow="Data">
        <p>
          The store gets about 4,600 new rows a second on average. The most common question is narrow: “give me chat 7, after number 41”.
        </p>
        <CompareTable
          head={["Column", "Example"]}
          rows={[
            ["chat_id", "7"],
            ["seq", "42"],
            ["sender", "Asha"],
            ["client_id", "a7f3"],
            ["sent_at", "16:02"],
            ["text", "Meet at 5?"],
          ]}
          caption="One row per message. The pair (chat_id, seq) finds it."
        />
        <p>
          Split the rows into <strong>shards</strong> (parts on separate machines) by chat_id, and keep them sorted by seq. Then one chat lives on one shard, and catching up reads rows that sit side by side. The shard’s main copy can hand out the next number.
        </p>
        <p>
          A wide-column store such as Cassandra fits this shape. A SQL database split the same way can also work. See <Link href="/system-design/choosing-a-database" className="text-indigo-700 underline">choosing a database</Link> and <Link href="/system-design/replication-sharding" className="text-indigo-700 underline">replication and sharding</Link>.
        </p>
        <Callout kind="note" title="Going deeper: copies and very busy chats">
          Keep copies of each shard, say 3. Our 29 TB a year then becomes about 88 TB. Wait for more than one copy before the “sent” tick, or one dead disk can break the promise. A very busy chat makes its shard hot (overloaded), because all its writes go to one place.
        </Callout>
      </Section>

      <Section id="groups" title="Groups: one message, many deliveries" eyebrow="The grown version">
        <p>
          In a group of 10, one message needs 9 deliveries. In a channel of 100,000, it needs 99,999. There are two ways to do the work.
        </p>
        <CompareTable
          head={["Way", "What happens", "Good for"]}
          rows={[
            ["Copy (fan-out on write)", "Put an entry in each member’s inbox as the message arrives", "small groups"],
            ["Fetch (fan-out on read)", "Store it once. Members ask when they look", "big channels"],
          ]}
        />
        <p>
          <strong>Fan-out</strong> means one thing turning into many. Copying makes reading easy, since each phone checks one inbox. Fetching makes writing cheap, since one row is enough.
        </p>
        <Formula
          tex={String.raw`\text{deliveries a second} = \frac{\text{messages a minute}}{60} \times (\text{members} - 1)`}
          phoneTex={String.raw`\begin{aligned} d &= \frac{m}{60} \times (N - 1) \\ d &: \text{deliveries a second} \\ m &: \text{messages a minute} \\ N &: \text{members} \end{aligned}`}
          label="Cost of copying"
        >
          <strong>In words:</strong> take 6 messages a minute, which is 0.1 a second. Times 99,999 other members gives about 10,000 deliveries a second. That one channel makes more than twice the whole app’s 4,600 messages.
        </Formula>
        <p>Move the group size in the figure, then make the chat quiet or busy.</p>
        <GroupSize />
        <Trap
          title="“Always copy each message to every member, so reads are fast”"
          wrong="A channel has 100,000 members. Each post writes 99,999 inbox entries, mostly for people not looking."
          right="Store the post once. A member who opens the channel asks for posts after their last number."
          why="Copying is cheap for 10 people and costly for 100,000. Many designs use both, with a size limit between them."
        />
        <p>
          Where to draw the line is a choice you should say aloud. The same trade-off shapes a <Link href="/system-design/design-news-feed" className="text-indigo-700 underline">news feed</Link>.
        </p>
      </Section>

      <Section id="corners" title="Hard corners" eyebrow="What else can go wrong">
        <SubHeading>A gateway dies</SubHeading>
        <p>
          Up to 50,000 lines drop at once. The phones must connect to other gateways. If all of them retry in the same second, the others get a sudden crowd. So each phone waits a random time first.
        </p>
        <p>
          Spread over 30 seconds, 50,000 reconnects are about 1,700 a second. Each phone then says its “up to” number, so nothing is missed.
        </p>
        <SubHeading>The green “online” dot</SubHeading>
        <p>
          A phone in a tunnel cannot say goodbye. So each phone sends a tiny <strong>heartbeat</strong> (“still here”), say every 30 seconds. After a couple of missed beats, the server marks it offline.
        </p>
        <p>
          This is not free. 1 million lines at one beat per 30 seconds is about 33,000 beats a second. Do not announce every change to every contact. Send it to people who have that chat open.
        </p>
        <SubHeading>Pictures and files</SubHeading>
        <p>
          Do not push a 3 MB photo through the chat path. The phone uploads it to <strong>object storage</strong> (a service for large files). The message carries only its address. The other phone downloads the photo from there.
        </p>
        <SubHeading>End-to-end encryption</SubHeading>
        <p>
          With <strong>end-to-end encryption</strong>, only the phones hold the keys that open messages. The server carries locked boxes it cannot open. It can still number, store and deliver them.
        </p>
        <Callout kind="note" title="Going deeper: what encryption changes">
          The server can still see who wrote to whom, when, and how big the message was. It cannot search the text for you. A new laptop has no old keys, so old history needs a separate safe way to move. With several devices, the sender must make the message readable by each one.
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Ben phones every 10 minutes, a letter comes at minute 21. How late?", back: "He hears at minute 30, so 9 minutes late. Of 6 calls in the hour, 5 are empty." },
            { front: "Why use a WebSocket for chat?", back: "The server can send at any moment over one open connection. No empty questions, no waiting for the next one." },
            { front: "When may the “sent” tick appear?", back: "After the server has saved the message. The tick promises it will not be lost." },
            { front: "What two numbers or ids stop repeats and wrong order?", back: "A message id from the sender spots retries. A sequence number per chat, from the server, gives the order." },
            { front: "Ben was offline. How does he catch up?", back: "His device says the last number it has, such as 41. The server sends everything after it from the store." },
            { front: "Does a push notification deliver the message?", back: "No. It may be late or lost. It only tries to wake the phone; the store holds the message." },
            { front: "Can you order messages by the phone’s clock?", back: "No. Clocks differ. Use the server’s sequence number for each chat." },
            { front: "6 messages a minute in a 100,000 channel. Copying costs what?", back: "0.1 a second × 99,999 ≈ 10,000 deliveries a second. So big channels store once and let members fetch." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/message-queues", title: "Message queues", why: "Retries, acks and repeats again." },
            { href: "/system-design/replication-sharding", title: "Replication and sharding", why: "Splitting and copying the message store." },
            { href: "/system-design/design-news-feed", title: "News feed", why: "Copy or fetch, on a bigger scale." },
            { href: "/system-design/load-balancing", title: "Load balancing", why: "Choosing a gateway for each phone." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Open lines", body: "WebSocket, with long polling as backup. Gateways hold the lines, and a table says who is where." },
            { title: "Save, then tick", body: "Save the message before “sent”. “Delivered” needs an ack from the other phone." },
            { title: "Offline is normal", body: "The store keeps it. Push wakes the phone. The phone asks for everything after its last number." },
            { title: "Once, in order", body: "Retry until acked. Drop repeats by id. Sort by the chat’s sequence number." },
            { title: "Split by chat", body: "Shard by chat_id, sort by seq. Catching up reads one place." },
            { title: "Groups", body: "Copy for small groups. Store once and fetch for huge channels." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why a WebSocket and not polling?",
            a: (
              <p>
                <strong>In short:</strong> the server can push a message the moment it arrives. Polling adds waiting and many empty requests: 1 million phones asking every 10 seconds make 100,000 requests a second. The cost of open lines is that gateways must hold them, and reconnects need care. Long polling is the usual backup.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What happens when the receiver is offline?",
            a: (
              <p>
                <strong>In short:</strong> the message waits in the store until the device asks for it. The server sends a push notification as a wake-up. On reconnect, the device reports the last sequence number it has in each chat and receives what came later. Delivery is marked only after its ack.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you know which server Ben is connected to?",
            a: (
              <p>
                <strong>In short:</strong> a shared table maps each user and device to a gateway. The gateway writes the row when a line opens and removes it when the line closes. Each row also gets a TTL (a use-by time) that heartbeats renew, so rows left by a dead gateway disappear. If the row is wrong, delivery fails, and the message is still in the store.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you keep messages in the right order?",
            a: (
              <p>
                <strong>In short:</strong> the server gives each chat its own sequence numbers. One owner per chat, such as the leader (the copy that takes writes) of its shard, hands them out. Devices sort by number, hold early ones and ask again for gaps. You need no order across different chats, which keeps this cheap.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Can a message be delivered exactly once?",
            a: (
              <p>
                <strong>In short:</strong> you send it at least once and make sure it is shown once. A network can lose the ack, so the sender must retry. The server drops a repeat by the sender’s message id. The receiver drops a repeat by the sequence number. The user sees one copy.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you handle a channel with 100,000 members?",
            a: (
              <p>
                <strong>In short:</strong> store each post once and let members fetch it. Copying would mean 99,999 writes per post. Members who have the channel open can get a small “new post” signal, sent once per gateway and passed to the lines there. Others fetch when they open it. Cache the latest posts, because many people read the same ones.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A gateway with 50,000 users crashes. What happens?",
            a: (
              <p>
                <strong>In short:</strong> the phones reconnect elsewhere and fetch what they missed. They wait a random time first, so the retries are spread out, and wait longer after each failure. Spare capacity must exist on the other gateways. No saved message is lost, because gateways hold lines and not the only copy. Unacked messages from senders are sent again with the same id.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
