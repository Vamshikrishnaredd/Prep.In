import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { EveningCheck, LedgerBook, LostAnswer, PaymentLife } from "./widgets/design-payments";

function BookPicture() {
  return (
    <svg
      viewBox="0 0 260 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A book with three lines: Asha minus 100, Ben plus 98, app plus 2. Under them the sum is 0."
    >
      <rect x={30} y={8} width={200} height={154} rx={8} fill="#fafafa" stroke="#71717a" />
      <g fontSize={12} fill="#18181b">
        <text x={46} y={30} fontWeight="bold">the book</text>
        <text x={46} y={58}>Asha</text>
        <text x={214} y={58} textAnchor="end" fill="#b91c1c">−100</text>
        <text x={46} y={84}>Ben</text>
        <text x={214} y={84} textAnchor="end" fill="#047857">+98</text>
        <text x={46} y={110}>app</text>
        <text x={214} y={110} textAnchor="end" fill="#047857">+2</text>
        <text x={46} y={146} fontWeight="bold">sum</text>
        <text x={214} y={146} textAnchor="end" fontWeight="bold">0</text>
      </g>
      <path d="M46 126H214" stroke="#18181b" strokeWidth={2} />
    </svg>
  );
}

const SAFE_PAY = `import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE payments (key TEXT PRIMARY KEY, paise INTEGER)")
con.execute("CREATE TABLE ledger (key TEXT, who TEXT, paise INTEGER)")

def pay(key, paise, fee):
    try:
        with con:  # all lines are saved, or none
            con.execute("INSERT INTO payments VALUES (?, ?)", (key, paise))
            lines = [("Asha", -paise), ("Ben", paise - fee), ("app", fee)]
            for who, amount in lines:
                con.execute("INSERT INTO ledger VALUES (?, ?, ?)", (key, who, amount))
        return "paid"
    except sqlite3.IntegrityError:  # this key is already there
        return "already done"

print(pay("no-7", 10000, 200))
print(pay("no-7", 10000, 200))
for row in con.execute("SELECT who, SUM(paise) FROM ledger GROUP BY who ORDER BY who"):
    print(row[0], row[1])
print("sum:", con.execute("SELECT SUM(paise) FROM ledger").fetchone()[0])
print(0.1 + 0.2, 10 + 20)`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Asha pays ₹100 to Ben&apos;s shop in an app. Her screen freezes, so she presses Pay again. Will she pay ₹100, or ₹200?
        </p>
        <p>
          Here you design a payment system. It must not take money twice or lose track of it.
        </p>
      </Lead>

      <BigIdea
        hook="Write every movement of money with all its sides, give every payment one number, and compare your book with the bank."
        because="The sides of a payment add up to zero, a repeated number is caught, and a second record shows what you missed."
      >
        <BookPicture />
      </BigIdea>

      <Section id="by-hand" title="One payment on paper" eyebrow="Start here">
        <p>
          Asha pays ₹100. The app keeps ₹2 for its work, and Ben gets ₹98. Write every side in a book. Minus means money left. Plus means money arrived.
        </p>
        <CompareTable
          head={["Who", "Change (₹)"]}
          rows={[
            ["Asha", "−100"],
            ["Ben", "+98"],
            ["app", "+2"],
            ["Sum", "0"],
          ]}
        />
        <p>
          The sum is 0, because money only moved from one place to others. Forget the app&apos;s line and the sum is −2. You see at once that something is wrong.
        </p>
        <p>
          Now the freeze. Asha had ₹500. She gave this payment the number 7. It reaches the server, but the answer to her phone is lost. She presses again.
        </p>
        <QuickCheck
          kind="predict"
          question="Suppose the server ignores payment numbers and treats each press as new. What is Asha's balance after two presses?"
          options={["₹500", "₹400", "₹300", "₹200"]}
          answer={2}
          explanation="500 − 100 − 100 = 300. If the server checks number 7, the second press gets “no. 7 is done”, and she stays at 400."
        />
        <p>
          In the evening, compare your book with the bank&apos;s list. These are three other payments from one day.
        </p>
        <CompareTable
          head={["Payment", "Our book", "Bank"]}
          rows={[
            ["first", "100", "100"],
            ["second", "50", "50"],
            ["third", "30", "missing"],
            ["Total", "180", "150"],
          ]}
          caption="180 − 150 = 30. One payment is in our book and not in the bank's list."
        />
        <p>
          Look for that payment of ₹30. The bank may only be late. Until you know, mark it “we do not know yet”. Do not take the money again.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A book with every side", "double-entry ledger"],
            ["Payment number 7", "idempotency key"],
            ["The evening compare", "reconciliation"],
            ["“We do not know yet”", "pending state"],
          ]}
        />
        <p>
          <strong>Idempotent</strong> means that doing it twice gives the same result as doing it once.
        </p>
      </Section>

      <Section id="requirements" title="What must it do?" eyebrow="Ask first">
        <p>Ask what matters before you draw boxes. Here three promises come first.</p>
        <StepsList
          items={[
            { title: "Never twice", body: "One wish to pay takes money at most once." },
            { title: "Never lost", body: "A payment you accepted stays written, even if a machine dies." },
            { title: "Every rupee explained", body: "For each movement of money, you can say from where, to where and why." },
          ]}
        />
        <p>
          Speed comes after these. A payment that takes one second longer is fine. A wrong balance is not.
        </p>
        <p>
          Now rough sums. Assume 1 million payments a day, and 3 book lines for each.
        </p>
        <Formula
          tex={String.raw`\text{payments per second} = \frac{1{,}000{,}000}{86{,}400} \approx 11.6`}
          label="Rough load"
          where={[["86,400", "seconds in one day"]]}
        >
          <strong>In words:</strong> 1,000,000 ÷ 86,400 is about 12 payments a second on average. If the busy peak is ten times that, plan for about 116. The book grows by 3 million lines a day, about 1.1 billion a year.
        </Formula>
        <p>
          At 200 bytes a line (an assumption), that is about 219 GB a year. These numbers are modest. The hard part here is being right.
        </p>
      </Section>

      <Section id="players" title="Who takes part" eyebrow="The outside world">
        <p>
          You rarely talk to banks yourself. A <strong>payment service provider (PSP)</strong> is a company that moves the money for you. The shop is often called the <strong>merchant</strong>.
        </p>
        <p>A card payment usually has these steps.</p>
        <CompareTable
          head={["Step", "Meaning"]}
          rows={[
            ["Authorize", "The buyer's bank agrees and holds the money"],
            ["Capture", "You ask to take the held money"],
            ["Settle", "The money reaches the shop's bank, often days later"],
            ["Refund", "The money goes back, as a new movement"],
          ]}
        />
        <p>
          A hotel shows why holding helps. It holds money when you arrive, and takes the real bill when you leave. Other ways to pay may do all this in one step.
        </p>
        <p>
          You should not store card numbers. The buyer types the card into the PSP&apos;s form. You get back a <strong>token</strong>: a stand-in code that points to the card. <strong>PCI DSS</strong> is the rule book for anyone who handles card data. Using tokens means much less of your system falls under it.
        </p>
      </Section>

      <Section id="dangers" title="The simple version and its three dangers" eyebrow="First draft">
        <p>The first idea is short. The app asks your server. Your server asks the PSP. Then your server writes the result in the book. Here is where it breaks.</p>
        <CompareTable
          head={["Danger", "What happens", "Result without care"]}
          rows={[
            ["Pressed twice", "The same wish arrives two times", "Money is taken twice"],
            ["No answer", "You asked the PSP, and time ran out", "You do not know if it happened"],
            ["Crash between steps", "The machine dies after one step and before the next", "Money moved, and the book is silent"],
          ]}
        />
        <p>
          Waiting too long for an answer is called a <strong>timeout</strong>. A timeout is not a “no”. The request may have failed on the way there. It may also have worked, with only the answer lost.
        </p>
        <Trap
          title="“No answer means the payment failed”"
          wrong="The PSP did not reply in time, so show “failed” and let Asha pay ₹100 again."
          right="Mark it pending. Ask the PSP what happened to payment 7. Decide after you know."
          why="The PSP may have taken the ₹100 and lost only the reply. A new payment would take ₹200."
        />
      </Section>

      <Section id="core" title="A safe core" eyebrow="The key idea">
        <p>
          The app makes a key, such as <code>no-7</code>, before the first press. It sends the same key on every retry. A new purchase gets a new key. A <strong>retry</strong> means sending the same request again.
        </p>
        <p>
          Your database marks the key column as <strong>unique</strong>: no two rows may hold the same value. So the second insert fails, and you return the first result. This works even when two copies arrive at the same moment.
        </p>
        <p>Each payment also has a <strong>state</strong>, a word for how far it got.</p>
        <StepsList
          items={[
            { title: "created", body: "Saved with its key. Nothing sent yet." },
            { title: "pending", body: "Sent to the PSP, or about to be. The answer is not known." },
            { title: "paid or failed", body: "The PSP gave a clear yes or no." },
            { title: "refunded", body: "A paid payment was given back." },
          ]}
        />
        <p>
          Save “pending” before you call the PSP. Then a crash leaves a note behind, and a <strong>worker</strong> (a background program) can finish the job. Send your key to the PSP too. A PSP that supports idempotency keys will not charge twice for one key.
        </p>
        <p>
          In the figure, choose which message gets lost and press Pay twice. Then switch the key off and try again. It starts from the same ₹500 and ₹100.
        </p>
        <LostAnswer />
        <QuickCheck
          question="Your call to the PSP timed out. What should your server do with the payment?"
          options={[
            "Mark it failed and tell the buyer to pay again",
            "Keep it pending and ask the PSP about it, using the same key",
            "Mark it paid, because it usually works",
            "Delete the row, so that it can start fresh",
          ]}
          answer={1}
          explanation="You do not know the result. Only the PSP does. Asking with the same key is safe. Deleting the row would also delete your only note that money may have moved."
        />
        <Callout kind="note" title="Going deeper: what else to check about a key">
          Store the amount and the shop with the key. If the same key arrives with a different amount, reject it. Keys are usually unique per caller, such as per shop. PSPs may keep a key for a limited time only, so read their rules before a late retry.
        </Callout>
      </Section>

      <Section id="ledger" title="The ledger" eyebrow="The book">
        <p>
          In our book, you only <strong>add</strong> lines. You never change or delete an old line. A mistake is fixed by new lines that reverse it. This is called <strong>append-only</strong>.
        </p>
        <p>
          A refund of Asha&apos;s payment adds Asha +100, Ben −98 and app −2. The old three lines stay. Here the app gives back its ₹2. That is a business rule, and some services keep the fee.
        </p>
        <p>
          All lines of one payment must be saved together. A <strong>transaction</strong> is a group of database changes that happen all, or not at all. In the figure, press Pay and Refund. Then switch on the crash, with and without the transaction.
        </p>
        <LedgerBook />
        <p>
          Store money as whole <strong>paise</strong>, so ₹100 is 10000. A <strong>float</strong> is the computer&apos;s usual number with a decimal point. It stores most decimal fractions only nearly.
        </p>
        <p>This code pays twice with one key, using a small in-memory database.</p>
        <CodeBlock lang="python" title="safe_pay.py" code={SAFE_PAY} output={`paid
already done
Asha -10000
Ben 9800
app 200
sum: 0
0.30000000000000004 30`} />
        <p>
          <strong>In words:</strong> the first call inserts key <code>no-7</code> and three lines. The second call fails at the insert, so it adds nothing. Asha shows −10000 paise, which is −₹100. The sum is 0. In floats, 0.1 + 0.2 is not exactly 0.3, but 10 + 20 paise is exactly 30.
        </p>
        <Trap
          title="“A wrong line in the book should be edited”"
          wrong="The fee was ₹3, not ₹2. Open the old lines and change Ben to 97 and app to 3."
          right="Keep them. Add a correction: Ben −1 and app +1. The sum of the new lines is 0."
          why="An edit hides what really happened. New lines show the mistake and the fix."
        />
        <Callout kind="note" title="Going deeper: debit and credit">
          Accountants write each side as a <strong>debit</strong> or a <strong>credit</strong>, not as plus or minus. The rule is that total debits equal total credits. Our signed numbers carry the same idea in a smaller form.
        </Callout>
      </Section>

      <Section id="states" title="The life of a payment" eyebrow="States">
        <p>
          Code should allow only sensible moves. A failed payment must not turn into a refund. In the figure, press the events and watch what the buyer sees.
        </p>
        <PaymentLife />
        <p>
          Enforce this in the database, too. Change a row only if it still has the state you expect: “set paid where id is 7 and state is pending”. If two workers try at once, only one change succeeds.
        </p>
      </Section>

      <Section id="webhooks" title="News from the PSP, and news for others" eyebrow="Messages">
        <p>
          The PSP can call your server when something happens. That call is a <strong>webhook</strong>. Treat it as a letter from a stranger until you check it.
        </p>
        <StepsList
          items={[
            { title: "Check the signature", body: "A signature is a code made with a secret. It shows the message came from the PSP and was not changed." },
            { title: "Expect repeats", body: "The same event can come twice. Store each event id in a unique column." },
            { title: "Expect wrong order", body: "An old “pending” may arrive after “paid”. Never move a payment backwards." },
            { title: "Answer fast", body: "Save the event, reply “received”, then do the slow work." },
          ]}
        />
        <p>
          Webhooks can also be late or missing. So your worker still asks about old pending payments.
        </p>
        <p>
          Next, other parts need the news, such as the service that sends receipts. Suppose you save the payment and then send a message. A crash between them loses the message. The fix is the <strong>outbox</strong>: in one transaction, write the payment and a row “send this event”. A worker reads those rows and sends them through a <Link href="/system-design/message-queues" className="text-indigo-700 underline">message queue</Link>.
        </p>
        <p>
          The worker may crash after sending and before marking the row done. Then it sends again. So every receiver must handle a repeat safely.
        </p>
      </Section>

      <Section id="reconcile" title="Compare with the bank every day" eyebrow="Safety net">
        <p>
          Code has bugs and messages get lost. The PSP and banks send lists of what they moved. <strong>Reconciliation</strong> means matching those lists with your ledger, line by line.
        </p>
        <p>
          The figure has a new day with other amounts. Tap each payment that does not match. Equal totals are not enough, because two mistakes can cancel.
        </p>
        <EveningCheck />
        <p>
          Money can settle days later, so match by payment id over a few days. A line that stays unmatched goes to a person.
        </p>
      </Section>

      <Section id="grow" title="When it grows" eyebrow="Scale">
        <p>
          At about 116 payments a second, one strong database with copies is often enough. Keep a second copy that confirms each write before you say “paid”. This is <strong>synchronous replication</strong>. It costs a little time and protects the “never lost” promise.
        </p>
        <p>
          Later you may <strong>shard</strong>: split the data over several machines. Splitting by shop keeps one payment&apos;s lines together, so one transaction still works. A very large shop can then overload its shard. Splitting by buyer account moves the problem to shops.
        </p>
        <p>
          Suppose the network between machines is cut. For the money part, refuse or delay a payment rather than risk two different balances. That means you prefer being consistent over being available, as in <Link href="/system-design/cap-consistency" className="text-indigo-700 underline">CAP and consistency</Link>. Less risky parts, such as showing old history, may keep answering.
        </p>
        <SubHeading>Hard corners</SubHeading>
        <CompareTable
          head={["Corner", "What to say"]}
          rows={[
            ["Fraud", "Check for odd patterns before the money moves; hold doubtful cases"],
            ["Chargeback", "The buyer disputes through their bank, which can pull the money back; add new lines"],
            ["Currencies", "Store the currency with each amount; each currency sums to 0 by itself"],
            ["Who may refund", "Only allowed staff or the shop, and never more than was paid"],
          ]}
        />
        <Callout kind="note" title="Going deeper: exactly once">
          No network can promise that a message arrives exactly once. You can send it <strong>at least once</strong> and make the receiver idempotent. Then the effect happens once. That is what people usually mean.
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Asha pays ₹100 and the app keeps ₹2. What are the book lines?", back: "Asha −100, Ben +98, app +2. The sum is 0." },
            { front: "Why does a payment need an idempotency key?", back: "A retry carries the same key, so the server returns the first result and does not charge again." },
            { front: "The PSP call timed out. Did the payment fail?", back: "Unknown. Keep it pending and ask the PSP with the same key." },
            { front: "Why add lines instead of editing the ledger?", back: "History stays true. A fix is visible as new lines that reverse the mistake." },
            { front: "Is a float fine for money?", back: "No. 0.1 + 0.2 gives 0.30000000000000004. Use whole paise." },
            { front: "How are payment and event saved without losing the event?", back: "Outbox: write both in one transaction. A worker sends the event, perhaps more than once." },
            { front: "Our book says ₹180 and the bank says ₹150. What now?", back: "Find the ₹30 payment and ask what happened. Do not charge again before you know." },
            { front: "Authorize or capture: which takes the money?", back: "Authorize holds it. Capture takes it. Settlement moves it to the shop later." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/api-design", title: "API design", why: "Where retries and keys meet." },
            { href: "/system-design/message-queues", title: "Message queues", why: "Sending the outbox, with repeats." },
            { href: "/system-design/cap-consistency", title: "CAP and consistency", why: "Why money prefers being right." },
            { href: "/system-design/reliability-monitoring", title: "Reliability and monitoring", why: "Alerts for old pending payments." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Three promises", body: "Never twice, never lost, every rupee explained. Speed comes after." },
            { title: "One key per wish to pay", body: "Unique in the database. Same key on retries, also to the PSP." },
            { title: "Timeout means unknown", body: "Stay pending. Ask. Never guess." },
            { title: "Ledger", body: "Append-only lines, all sides, in whole paise, saved in one transaction. Sum is 0." },
            { title: "Messages repeat", body: "Verify webhooks, ignore repeats, never move backwards. Send events through an outbox." },
            { title: "Reconcile daily", body: "Match line by line with the PSP and bank lists. Investigate every difference." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How do you avoid charging a buyer twice?",
            a: (
              <p>
                <strong>In short:</strong> give each wish to pay one key, and refuse a second row with that key. The app creates the key and reuses it on retries. A unique column in the database settles two copies that arrive together. Pass the key to the PSP too.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is a double-entry ledger?",
            a: (
              <p>
                <strong>In short:</strong> a book where each movement of money is written with all its sides, so they balance. For ₹100 with a ₹2 fee: −100, +98, +2. Lines are only added. If the sum is not 0, something is wrong. A sum of 0 does not prove that everything is right.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is the difference between authorize and capture?",
            a: (
              <p>
                <strong>In short:</strong> authorize holds the money, and capture takes it. The buyer&apos;s bank approves and reserves at authorization. You capture when you are ready, such as at shipping. Settlement to the shop usually comes later. A hold that is never captured expires.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "The call to the PSP timed out. What do you do?",
            a: (
              <p>
                <strong>In short:</strong> treat the result as unknown, not as failed. Keep the payment pending and tell the buyer you are checking. A worker asks the PSP for the status, or retries with the same key, waiting longer each time. Webhooks and reconciliation are further chances to learn the answer.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How should your server handle webhooks?",
            a: (
              <p>
                <strong>In short:</strong> check them, expect repeats and expect the wrong order. Verify the signature. Store the event id in a unique column and skip known ones. Move states only forward. Reply fast and do slow work later. Also poll old pending payments, since a webhook may never arrive.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Can you process a payment exactly once?",
            a: (
              <p>
                <strong>In short:</strong> you cannot promise exactly-once delivery, but you can get an effect that happens once. Retry until you learn the answer, so the request arrives at least once. Make each step idempotent with keys. Use a transaction for your own writes and an outbox for events. Reconcile to catch what slipped.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A buyer says money left their account, but your system shows nothing. How do you find it?",
            a: (
              <p>
                <strong>In short:</strong> trace the payment by its ids across your records and the PSP&apos;s. Look for a pending payment with that amount and time, then ask the PSP by key or reference. Check webhook logs and the bank&apos;s settlement list. If the PSP took the money, add the missing lines or refund. Then fix the gap that let it happen.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
