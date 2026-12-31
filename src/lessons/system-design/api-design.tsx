import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { BuildRequest, LostAnswer, OldApp, TurnThePage } from "./widgets/api-design";

function SlipPicture() {
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three order slips numbered 7, 7 and 8 go into the tea shop, and two cups of tea come out."
    >
      <g fill="#eef2ff" stroke="#4f46e5">
        <rect x={10} y={20} width={44} height={28} rx={4} />
        <rect x={10} y={60} width={44} height={28} rx={4} />
        <rect x={10} y={100} width={44} height={28} rx={4} />
      </g>
      <path d="M58 34L96 66M58 74H96M58 114L96 84" fill="none" stroke="#71717a" />
      <rect x={100} y={50} width={60} height={50} rx={6} fill="#ffedd5" stroke="#ea580c" />
      <path d="M164 66L196 44M164 84L196 108M189 45L196 44L193 51M189 107L196 108L193 101" fill="none" stroke="#059669" strokeWidth={2} />
      <g fill="#ecfdf5" stroke="#059669">
        <path d="M204 28H232L228 58H208Z M232 34Q244 36 231 48" />
        <path d="M204 96H232L228 126H208Z M232 102Q244 104 231 116" />
      </g>
      <g fontSize={11} fill="#18181b" textAnchor="middle">
        <text x={32} y={38}>no. 7</text>
        <text x={32} y={78}>no. 7</text>
        <text x={32} y={118}>no. 8</text>
        <text x={130} y={79}>shop</text>
        <text x={218} y={143}>2 teas</text>
      </g>
    </svg>
  );
}

const RETRY = `orders = []      # teas the shop has made
answers = {}     # key -> (what was asked, first answer)

def create_order(key, item):
    if key in answers:
        asked, answer = answers[key]
        if asked != item:
            return (422, "key already used for another order")
        return answer                  # send the first answer again
    orders.append(item)
    answer = (201, f"order {len(orders)}: {item}")
    answers[key] = (item, answer)      # real database: one transaction
    return answer

slips = [("k7", "tea"), ("k7", "tea"), ("k8", "tea"), ("k7", "coffee")]
for key, item in slips:
    print(key, item, create_order(key, item))
print("teas:", len(orders), "rupees:", 20 * len(orders))`;

const PAGES = `notes = [10, 9, 8, 7, 6, 5, 4]        # newest first

def by_offset(skip, size=3):
    return notes[skip:skip + size]

def by_cursor(before=None, size=3):
    older = [n for n in notes if before is None or n < before]
    page = older[:size]
    cursor = page[-1] if len(older) > size else None
    return page, cursor

first, cursor = by_cursor()
print("page 1:", first, "cursor:", cursor)

notes.insert(0, 11)                   # a new note arrives
print("new note  -> offset:", by_offset(3), " cursor:", by_cursor(cursor)[0])

notes.remove(11)                      # back to the start
notes.remove(9)                       # now delete note 9
print("9 deleted -> offset:", by_offset(3), " cursor:", by_cursor(cursor)[0])`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You order tea on a paper slip, and no answer comes back. Do you send the slip again, and risk two teas?
        </p>
        <p>
          Apps ask servers for things all day, and messages get lost. Here you design what they may ask, and what they hear back.
        </p>
      </Lead>

      <BigIdea
        hook="Write down what you accept and what you answer, so a repeated or old request still works."
        because="Networks lose messages and old apps stay installed, so the other side cannot be changed or trusted to ask only once."
      >
        <SlipPicture />
      </BigIdea>

      <Section id="by-hand" title="Three slips, two teas" eyebrow="Start here">
        <p>
          A tea shop takes orders on paper slips. A boy carries them. One tea costs ₹20. Asha sends slip number 7: “1 tea”. No answer comes back, because the boy lost the answer on the way.
        </p>
        <p>
          Did the shop get her order? She cannot know. So she sends slip number 7 again. Then Ben sends slip number 8: “1 tea”. The shop now holds three slips: 7, 7 and 8.
        </p>
        <QuickCheck
          kind="predict"
          question="The shop reads only the words “1 tea” on each slip. How many teas does it make?"
          options={["1", "2", "3", "It cannot be worked out"]}
          answer={2}
          explanation="Three slips say “1 tea”, so it makes 3 teas and takes ₹60. But only two orders were meant. The slip number is what tells the shop this."
        />
        <p>Now the shop also reads the number, and keeps a list of numbers it has served.</p>
        <CompareTable
          head={["Slip", "Words only", "Number too"]}
          rows={[
            ["7", "make tea", "make tea"],
            ["7 again", "make tea", "old answer"],
            ["8", "make tea", "make tea"],
            ["Teas", "3", "2"],
            ["Money", "₹60", "₹40"],
          ]}
          caption="For the second slip 7, the shop sends its first answer again and makes nothing."
        />
        <p>
          The answers are short notes: “done”, “no such tea” or “we are too busy”. The note tells the sender what to do next.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The list of slips the shop accepts", "API (application programming interface)"],
            ["One slip", "request"],
            ["The note that comes back", "response"],
            ["“done”, “no such tea”, “too busy”", "status code, such as 201, 404, 503"],
            ["Same slip twice, one tea", "idempotent"],
            ["The number on the slip", "idempotency key"],
          ]}
        />
      </Section>

      <Section id="resources" title="Things and actions" eyebrow="The basic shape">
        <p>
          Most web APIs are built from nouns and a few verbs. A noun is a thing, such as an order. It is called a <strong>resource</strong>, and it has an address called a path. All orders live at <code>/orders</code>. Order 7 lives at <code>/orders/7</code>.
        </p>
        <p>
          The verb says what you want done. It is called the <strong>method</strong>, and it is part of <Link href="/os-networking/http-https" className="text-indigo-700 underline">HTTP</Link>, the language of web requests.
        </p>
        <CompareTable
          head={["Request", "What it does"]}
          rows={[
            ["GET /orders", "read the list"],
            ["GET /orders/7", "read one order"],
            ["POST /orders", "make a new order; the server picks the number"],
            ["PUT /orders/7", "replace all of order 7 with what you send"],
            ["PATCH /orders/7", "change some parts of order 7"],
            ["DELETE /orders/7", "remove order 7"],
          ]}
        />
        <p>Two words describe how careful a client must be.</p>
        <ul className="my-3 list-disc space-y-1 pl-5 text-[15px] text-zinc-700">
          <li>A <b>safe</b> method only reads. GET is safe: it should change nothing you asked about.</li>
          <li>An <b>idempotent</b> method has the same effect sent once or five times. GET, PUT and DELETE are defined this way.</li>
          <li>POST is not idempotent. PATCH need not be: “set the note” repeats well, but “add one cup” does not.</li>
        </ul>
        <p>
          These are promises in the HTTP rules. Your server code must keep them; nothing forces it to. In the figure, the shop holds orders 7 and 8. Watch the second send.
        </p>
        <BuildRequest />
        <Trap
          title="“Idempotent means you get the same answer every time”"
          wrong="The second DELETE /orders/7 answers 404, not 204, so DELETE is not idempotent."
          right="It is idempotent. After one delete or two, order 7 is gone. The effect on the server is what counts."
          why="Only the answer changed."
        />

        <SubHeading>Status codes</SubHeading>
        <p>
          A status code is a three-digit number on each response. The first digit gives the family. <strong>2xx</strong> means it worked. <strong>3xx</strong> means look somewhere else. <strong>4xx</strong> means the request has a problem. <strong>5xx</strong> means the server failed.
        </p>
        <CompareTable
          head={["Code", "Meaning"]}
          rows={[
            ["200 OK", "worked, here is the answer"],
            ["201 Created", "a new thing was made"],
            ["202 Accepted", "taken in, not finished yet"],
            ["204 No Content", "worked, nothing to send back"],
            ["400 Bad Request", "the request is badly formed"],
            ["401 Unauthorized", "who are you? log in, or your pass is bad"],
            ["403 Forbidden", "I will not let you do this"],
            ["404 Not Found", "no such thing"],
            ["409 Conflict", "it clashes with the current state"],
            ["422 Unprocessable Content", "well formed, but the values make no sense"],
            ["429 Too Many Requests", "slow down"],
            ["500 Internal Server Error", "something broke in the server"],
            ["503 Service Unavailable", "cannot serve now, often overloaded"],
          ]}
        />
        <p>
          A code is for programs. Also send a short error name that never changes, and a sentence for a person. This sample body goes with a 422.
        </p>
        <CodeBlock
          lang="text"
          title="error body"
          code={`{ "error": "unknown_item",
  "message": "We do not sell soup.",
  "request_id": "r-481" }`}
        />
        <p>
          <strong>In words:</strong> the app checks for <code>unknown_item</code>, you read the sentence, and <code>r-481</code> helps someone find this request in the server&apos;s records.
        </p>
      </Section>

      <Section id="retries" title="Safe retries" eyebrow="The lost answer">
        <p>
          A client that hears nothing has three possible stories. The request was lost. The server is still working. Or the work was done and the answer was lost. From outside they look alike.
        </p>
        <p>
          So a client <strong>retries</strong> (sends again). For GET, PUT and DELETE that is fine. For POST it can charge a person twice.
        </p>
        <p>
          The fix is your slip number. The client makes a random, unique <strong>idempotency key</strong> for each thing it means to do. It sends the same key on every retry, often in a header (a labelled line sent with the request) named <code>Idempotency-Key</code>. A new order gets a new key.
        </p>
        <p>In the figure, lose the answer, then send twice. Then turn the key on.</p>
        <LostAnswer />
        <p>Three rules make the key work.</p>
        <ul className="my-3 list-disc space-y-1 pl-5 text-[15px] text-zinc-700">
          <li><b>Save together.</b> Store the key, the order and the answer in one <strong>transaction</strong> (steps that all happen, or none do).</li>
          <li><b>Check the body.</b> The same key with a different order is a mistake. Answer with an error, often 422.</li>
          <li><b>Keep it for a while.</b> Delete old keys after a set time, such as a day. A retry after that counts as new.</li>
        </ul>
        <p>This code is a tiny shop with those checks. A dictionary plays the database.</p>
        <CodeBlock lang="python" title="retry.py" code={RETRY} output={`k7 tea (201, 'order 1: tea')
k7 tea (201, 'order 1: tea')
k8 tea (201, 'order 2: tea')
k7 coffee (422, 'key already used for another order')
teas: 2 rupees: 40`} />
        <p>
          <strong>In words:</strong> the first <code>k7</code> makes order 1. The second <code>k7</code> finds it and returns the same answer. <code>k8</code> makes order 2. The last slip reuses <code>k7</code> for coffee, so it is refused. Two teas, ₹40.
        </p>
        <QuickCheck
          question="A payment request with key A sends ₹500. The app then sends key A again, with ₹900. What should the server do?"
          options={["Charge ₹900", "Charge ₹1,400", "Refuse it with an error", "Silently answer with the ₹500 result"]}
          answer={2}
          explanation="One key stands for one intended action. A different body under the same key shows a bug in the client. Answering with the ₹500 result would let the app believe ₹900 was paid."
        />
        <Callout kind="note" title="Going deeper: two copies at the same moment">
          A retry can arrive while the first try is still running. Make the key column <strong>unique</strong> in the database, so only one of them can claim it. The other waits, or gets 409 and tries later. Also give retries longer and longer pauses, with a little randomness, so clients do not all return at once.
        </Callout>
      </Section>

      <Section id="pages" title="Long lists: pages" eyebrow="Send it in pieces">
        <p>
          A list of a million orders cannot go in one answer. You send one <strong>page</strong> at a time. A notice board shows newest notes first: 10, 9, 8, 7, 6, 5, 4. Each page holds three. Page 1 is 10, 9, 8.
        </p>
        <QuickCheck
          kind="predict"
          question="You read page 1. Then note 11 arrives. You ask: “skip 3, give me 3”. What do you get?"
          options={["7, 6, 5", "8, 7, 6", "11, 10, 9", "10, 9, 8"]}
          answer={1}
          explanation="The board is now 11, 10, 9, 8, 7, … Skipping three removes 11, 10 and 9, so you see 8 again. The figure below shows it."
        />
        <p>
          The other way is to say “give me 3 notes older than 8”. You get 7, 6, 5, and the new note does not disturb it. Now delete note 9 instead. “Skip 3” gives 6, 5, 4, and you never see 7. “Older than 8” still gives 7, 6, 5.
        </p>
        <p>
          Skipping by a count is called <strong>offset</strong> paging. Pointing at the last item you saw is called <strong>cursor</strong> paging. Press the buttons to see both.
        </p>
        <TurnThePage />
        <p>This code runs both ways.</p>
        <CodeBlock lang="python" title="paging.py" code={PAGES} output={`page 1: [10, 9, 8] cursor: 8
new note  -> offset: [8, 7, 6]  cursor: [7, 6, 5]
9 deleted -> offset: [6, 5, 4]  cursor: [7, 6, 5]`} />
        <p>
          <strong>In words:</strong> page 1 ends at 8, so the cursor is 8. After note 11, skipping 3 repeats 8. After deleting 9, skipping 3 jumps past 7. “Below 8” is right both times.
        </p>
        <CompareTable
          head={["", "Offset", "Cursor"]}
          rows={[
            ["Request", "?offset=40&limit=20", "?after=abc&limit=20"],
            ["List changes", "repeats or misses", "stays in place"],
            ["Deep pages", "slower and slower", "fast with an index"],
            ["Jump to page 50", "yes", "no"],
          ]}
        />
        <p>
          Offset is slow deep down because the database usually still reads the skipped rows. With 20 per page, page 500 reads past 9,980 rows first. A cursor query asks for ids below the cursor, newest first. An <Link href="/sql/indexes-query-plans" className="text-indigo-700 underline">index</Link> (a sorted look-up list) jumps straight there.
        </p>
        <p>
          The sort order needs a tie-breaker. If you sort by time, two notes can share one time. Sort by time and then id, and put both in the cursor. Servers often scramble it into an opaque string, so clients do not depend on its insides.
        </p>
      </Section>

      <Section id="change" title="Changing an API without breaking old apps" eyebrow="People do not update">
        <p>
          You can update your server this afternoon. You cannot update the app on a phone that has not been opened for a year. An old app will keep asking the old way.
        </p>
        <p>Pick a change in the figure and see how the old app takes it.</p>
        <OldApp />
        <CompareTable
          head={["Usually safe", "Breaks old apps"]}
          rows={[
            ["Add an optional request field", "Make a new request field required"],
            ["Add a field to the answer", "Rename or remove a field"],
            ["Add a new address", "Change a field’s type or meaning"],
          ]}
        />
        <p>
          Adding to an answer is safe only if clients skip fields they do not know. Say that in your docs from day one. A new value in a fixed list, such as a new order state, can also break a client.
        </p>
        <p>
          When you must break something, make a new <strong>version</strong>, often in the path: <code>/v1/orders</code> and <code>/v2/orders</code>. Keep v1 running while people use it. Count who still calls it, tell them the end date, and only then remove it.
        </p>
      </Section>

      <Section id="styles" title="REST, GraphQL, gRPC and friends" eyebrow="Other shapes">
        <p>
          What you built so far, with resources and methods, is usually called <strong>REST</strong> style. Two other styles are common.
        </p>
        <CompareTable
          head={["", "REST", "GraphQL", "gRPC"]}
          rows={[
            ["You ask for", "a resource at a path", "exactly the fields you name", "a function call"],
            ["Usual data", "JSON text", "JSON text", "Protocol Buffers (compact binary)"],
            ["Good for", "public APIs", "screens needing varied data", "service to service"],
            ["Watch out", "too much or several trips", "harder to cache and limit", "browsers need a helper"],
          ]}
          caption="JSON is a readable text format. Binary means bytes you cannot read by eye."
        />
        <p>
          <strong>GraphQL</strong> usually has one path, and you send a query that lists fields. <strong>gRPC</strong> runs over HTTP/2 and generates client code from a shared file of function types. A browser cannot speak it directly, so you add gRPC-Web and a go-between.
        </p>

        <SubHeading>When the server calls you</SubHeading>
        <p>
          Suppose a payment takes a while. Asking “done yet?” every second wastes work. With a <strong>webhook</strong>, you give the payment company an address of yours. It sends a POST there when something happens.
        </p>
        <ul className="my-3 list-disc space-y-1 pl-5 text-[15px] text-zinc-700">
          <li>Check a <strong>signature</strong> (a code only the real sender can make), because anyone can post to your address.</li>
          <li>Answer fast and do the slow work later.</li>
          <li>Expect the same event twice. Store its id and skip repeats.</li>
        </ul>

        <SubHeading>Slow work: take it now, finish later</SubHeading>
        <p>
          A yearly report may take minutes. Do not hold the request open. Answer <strong>202 Accepted</strong> with an address such as <code>/jobs/91</code>. The client asks there for the state: waiting, running, done or failed. Behind it, a <Link href="/system-design/message-queues" className="text-indigo-700 underline">queue</Link> holds the job until a worker takes it.
        </p>
        <Callout kind="note" title="Going deeper: who may call, and how often">
          Ask for a token or key on private requests. Check what it may touch (<Link href="/system-design/login-security" className="text-indigo-700 underline">login and security</Link>). Cap calls with 429 (<Link href="/system-design/rate-limiting" className="text-indigo-700 underline">rate limiting</Link>).
        </Callout>
      </Section>

      <Section id="design" title="Design an order API from start to finish" eyebrow="Putting it together">
        <p>
          In an interview, start with what it must do. Here: create an order, see it, see your list, cancel it, and pay once.
        </p>
        <p>
          Do a rough sum (an assumption, not a fact): 100,000 orders a day is about 1.2 a second, since a day has 86,400 seconds. Say the busy hour is ten times that, about 12 a second. One database can usually carry that, so spend your effort on correctness.
        </p>
        <CompareTable
          head={["Request", "Answer"]}
          rows={[
            ["POST /v1/orders with a key", "201 and the order"],
            ["GET /v1/orders/7", "200, or 404"],
            ["GET /v1/orders?after=…&limit=20", "200, a page and next cursor"],
            ["POST /v1/orders/7/cancel", "200, or 409 if too late"],
            ["POST /v1/orders/7/payments with a key", "201, or 202 if still running"],
          ]}
        />
        <p>
          The simple version is one server and one database. As it grows, keep the server <strong>stateless</strong> (it remembers nothing between requests), and put the keys in the shared database. Then a retry that lands on another server still finds its key.
        </p>
        <Trap
          title="“After a timeout, a POST is safe to send again”"
          wrong="The payment timed out, so send the same POST again. One tap, one charge."
          right="The first may have worked. Send it with the same idempotency key, or first ask what happened."
          why="A timeout tells you nothing about what the server did."
        />
        <p>Hard corners to mention:</p>
        <ul className="my-3 list-disc space-y-1 pl-5 text-[15px] text-zinc-700">
          <li>Cancel an order that is already being made: 409, with a reason.</li>
          <li>Ask for another person&apos;s order: check the owner on every request. Answering 404 hides that it exists.</li>
          <li>Set a largest page size, so nobody asks for a million rows.</li>
        </ul>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Three slips arrive: 7, 7, 8. Tea is ₹20. Teas and money with a slip number check?", back: "2 teas, ₹40. Without the check: 3 teas, ₹60." },
            { front: "Which methods are idempotent by definition?", back: "GET, PUT and DELETE (also HEAD and OPTIONS). Not POST. PATCH need not be." },
            { front: "Is DELETE still idempotent if the second call answers 404?", back: "Yes. Idempotent is about the effect on the server, not the answer." },
            { front: "Why must the key be saved in the same step as the order?", back: "Otherwise a crash between the two leaves an order with no key, and the retry makes a second one." },
            { front: "401 or 403?", back: "401: I do not know who you are. 403: I understood you, and you may not." },
            { front: "Why can offset paging repeat an item?", back: "A new item at the top pushes the rest down, so “skip 3” lands one place early." },
            { front: "What does a cursor give up?", back: "Jumping to a chosen page number, such as page 50." },
            { front: "Is renaming a field in the answer safe?", back: "No. Old apps still look for the old name. Add the new one, keep the old, or make a new version." },
          ]}
        />
        <Connections
          items={[
            { href: "/os-networking/http-https", title: "HTTP and HTTPS", why: "The methods, headers and codes used here." },
            { href: "/system-design/rate-limiting", title: "Rate limiting", why: "When to answer 429." },
            { href: "/system-design/message-queues", title: "Message queues", why: "Slow work and repeated messages." },
            { href: "/system-design/design-payments", title: "Design payments", why: "Idempotency keys where money is at stake." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Nouns in paths, verbs in methods", body: "/orders/7 is the thing. GET, POST, PUT, PATCH and DELETE are what you do to it." },
            { title: "Codes guide the client", body: "2xx worked. 4xx fix your request (429: wait). 5xx our fault, a careful retry may help." },
            { title: "Retries need a key", body: "Client makes it, server saves it with the result in one step, for a limited time." },
            { title: "Cursor for moving lists", body: "Offset is easy and can jump. A cursor stays in place and stays fast with an index." },
            { title: "Add, do not alter", body: "Optional additions are usually safe. Renames, removals and new required fields need a new version." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between PUT, PATCH and POST?",
            a: (
              <p>
                <strong>In short:</strong> PUT replaces a thing, PATCH changes parts of it, and POST asks the server to process something, often making a new thing. PUT is idempotent. POST is not. PATCH depends on what the change says. With PUT, a field you leave out is normally cleared or reset.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is the difference between 401 and 403?",
            a: (
              <p>
                <strong>In short:</strong> 401 means you have not proved who you are, and 403 means you may not do this. After a 401, logging in can help. After a 403, logging in again as the same user does not.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you make a payment request safe to retry?",
            a: (
              <p>
                <strong>In short:</strong> the client sends one unique key per payment, and the server does the work only once per key. Claim the key in a database with a unique rule, and save the result with it. A repeat gets the saved answer. Another body under that key is an error. If an outside bank is involved, one transaction cannot cover it: record “started” first, pass the bank a key too, and check the state before retrying.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Offset or cursor paging?",
            a: (
              <p>
                <strong>In short:</strong> use a cursor for long or changing lists, and offset for small ones that need page numbers. Offset repeats or skips items when rows are added or deleted above, and reads past the skipped rows. A cursor needs a unique sort order, such as time plus id, and cannot jump to page 50.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When would you pick REST, GraphQL or gRPC?",
            a: (
              <p>
                <strong>In short:</strong> REST for a public API, GraphQL when screens need different fields, gRPC between your own services. REST is easy to try and to cache. GraphQL saves trips but needs limits on costly queries. gRPC is compact and typed, but browsers need gRPC-Web.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Your app is on old phones. How do you change the API?",
            a: (
              <p>
                <strong>In short:</strong> only add optional things, and put anything that breaks into a new version. To rename a field, send both names for a while. Keep /v1 while it is used, measure its traffic, warn people, and have a way to ask very old apps to update.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Design the API of an order or to-do service.",
            a: (
              <p>
                <strong>In short:</strong> name the things, give each a path, and pick a method, codes and retry rule for each action. For orders: POST /v1/orders with a key (201), GET one (200 or 404), GET a list with a cursor, and a cancel action (409 if too late). Then add login, owner checks, a largest page size, rate limits, a readable error body and 202 for slow work.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
