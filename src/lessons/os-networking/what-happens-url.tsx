import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DnsLookup, RenderPath, TtfbWaterfall, UrlJourney } from "./widgets/what-happens-url";

/** A first order (2 + 10 + 10 + 10 + 5 = 37 minutes) and a second one (10 + 5 = 15). 1 minute = 6 px. */
function TwoOrdersPicture() {
  const first = [
    { x: 12, w: 12, mins: "2", name: "find", fill: "#c4b5fd" },
    { x: 24, w: 60, mins: "10", name: "hello", fill: "#5eead4" },
    { x: 84, w: 60, mins: "10", name: "code", fill: "#fdba74" },
    { x: 144, w: 60, mins: "10", name: "order", fill: "#93c5fd" },
    { x: 204, w: 30, mins: "5", name: "build", fill: "#d4d4d8" },
  ];
  return (
    <svg
      viewBox="0 0 250 140"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A long bar of 37 minutes in five parts: find 2, hello 10, code 10, order 10, build 5. Under it a short bar of 15 minutes: order 10, build 5."
    >
      <text x={12} y={14} fontSize={11} fontWeight={600} fill="#18181b">
        First order: 37 minutes
      </text>
      {first.map((p) => (
        <g key={p.name}>
          <rect x={p.x} y={22} width={p.w} height={26} fill={p.fill} stroke="#ffffff" />
          <text x={p.x + p.w / 2} y={39} fontSize={10} textAnchor="middle" fill="#18181b">
            {p.mins}
          </text>
          <text x={p.x + p.w / 2} y={61} fontSize={10} textAnchor="middle" fill="#52525b">
            {p.name}
          </text>
        </g>
      ))}
      <text x={12} y={90} fontSize={11} fontWeight={600} fill="#18181b">
        Second order: 15 minutes
      </text>
      <rect x={12} y={98} width={60} height={26} fill="#93c5fd" stroke="#ffffff" />
      <rect x={72} y={98} width={30} height={26} fill="#d4d4d8" stroke="#ffffff" />
      <text x={42} y={115} fontSize={10} textAnchor="middle" fill="#18181b">
        10
      </text>
      <text x={87} y={115} fontSize={10} textAnchor="middle" fill="#18181b">
        5
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You type <code>https://shop.example.com/cart</code> and press Enter. Your shopping cart appears within a second or so. What happened in that
          time?
        </p>
        <p>
          Your computer had to find the shop, greet it, agree on secrecy, ask for the page and draw it. Much of the wait is messages going there and
          back. We follow the journey step by step.
        </p>
      </Lead>

      <BigIdea
        hook="A first visit is several trips there and back before you see anything. Speed it up by making trips fewer or shorter."
        because="Each trip must finish before the next one can start. What you already know, or still have open, needs no new trip."
      >
        <TwoOrdersPicture />
      </BigIdea>

      <Section id="by-hand" title="Ordering a chair by bicycle messenger" eyebrow="Start here">
        <p>
          You order a chair from a shop in the next town. A messenger on a bicycle carries every message. There and back takes 10 minutes. The shop has
          the chair ready at once.
        </p>
        <StepsList
          items={[
            { title: "Find the address in your address book", body: "2 minutes." },
            { title: "Ask “are you there?” and wait for “yes”", body: "10 minutes." },
            { title: "Agree on a secret code", body: "10 minutes." },
            { title: "Send the order and get the chair back", body: "10 minutes." },
            { title: "Put the chair together", body: "5 minutes." },
          ]}
        />
        <p>
          That is 2 + 10 + 10 + 10 + 5 = <strong>37 minutes</strong>.
        </p>
        <QuickCheck
          kind="predict"
          question="You may change one thing about a first order. Which change saves the most time?"
          options={[
            "Put the chair together in 2 minutes, not 5",
            "Know the address already",
            "A shop that is 8 minutes there and back, not 10",
            "A shop that works faster",
          ]}
          answer={2}
          explanation="The nearer shop. It is only 2 minutes nearer, but you pay that ride three times, so you save 6. Faster building saves 3, the address saves 2, and the shop is already instant."
        />
        <p>Now order a second chair right away. You know the address, the shop is still waiting for you, and the code still holds.</p>
        <p>Or suppose the shop opens a branch in your street, 2 minutes there and back. Here is a first order from that branch, beside the other two:</p>
        <CompareTable
          head={["Step (minutes)", "First", "Second", "Branch"]}
          rows={[
            ["Address", "2", "0", "2"],
            ["Are you there?", "10", "0", "2"],
            ["Secret code", "10", "0", "2"],
            ["Order, chair", "10", "10", "2"],
            ["Put together", "5", "5", "5"],
            ["Total", "37", "15", "13"],
          ]}
        />
        <p>
          On the first order, 30 of the 37 minutes are riding. A quicker shop would not help much. Fewer rides help, and so does a nearer shop.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["You and your messenger", "the browser, the program you surf with"],
            ["The shop", "the server, the computer that answers"],
            ["The address book", "DNS, which turns a name into a number"],
            ["There and back once", "a round trip, or RTT"],
            ["“Are you there?” and “yes”", "the TCP handshake, which opens a connection"],
            ["Agreeing on a secret code", "the TLS handshake, which makes it secret"],
            ["The order, then the chair", "the HTTP request and response"],
            ["Putting the chair together", "rendering, or drawing the page"],
            ["The shop still waiting for you", "an open connection (keep-alive)"],
            ["The branch in your street", "a CDN edge, a server near you"],
          ]}
        />
        <p>One difference: a real browser often has to ask other computers for the address. So DNS can cost round trips too.</p>
      </Section>

      <Section id="big-picture" title="The nine stages" eyebrow="Basics">
        <p>Here is the real journey, in order. Learn this outline first. In an interview, the outline is the answer and the details are follow-ups.</p>
        <p>
          Two words first. A <strong>cache</strong> is a saved copy that you can reuse. <strong>HTTPS</strong> is the web&apos;s request language, HTTP,
          made secret with TLS.
        </p>
        <StepsList
          items={[
            {
              title: "Read the URL (the web address)",
              body: "It has a scheme (https), a host (shop.example.com), a port (a door number, here 443) and a path (/cart). A rule called HSTS may switch http to https.",
            },
            { title: "Look in your own caches", body: "Saved pages, and saved addresses in the browser, the operating system (OS) and the hosts file." },
            { title: "DNS", body: "Turn the name into an IP address, the number of a computer." },
            { title: "TCP", body: "Open a connection with a three-message hello. 1 round trip." },
            { title: "TLS", body: "Check the server’s identity card and agree on keys. 1 round trip in the newest version, TLS 1.3." },
            { title: "HTTP request", body: "“Give me /cart.” It passes a CDN and a load balancer to reach an app server." },
            { title: "Backend (the server side)", body: "The program runs. It reads a cache and a database." },
            { title: "Response", body: "First the headers (notes about the answer), then the body, piece by piece, squeezed smaller." },
            { title: "Render", body: "Build the page, place things, paint them, fetch the images and other files." },
          ]}
        />
        <p>Press play and watch which machines light up at each stage. Then switch on “returning visit” and see what gets crossed out.</p>
        <UrlJourney />
        <Callout kind="tip" title="How to answer in an interview">
          <p>
            Say the nine stages in one breath. Then ask: “Should I go deeper on any part?” For a data-science job, expect questions about caching. How
            often is the answer already there? How do you throw away old copies?
          </p>
          <p>
            You may also be asked how you would measure each stage. The layers underneath are in{" "}
            <Link href="/os-networking/tcp-ip" className="text-indigo-700 underline">TCP/IP and the handshake</Link> and{" "}
            <Link href="/os-networking/http-https" className="text-indigo-700 underline">HTTP, HTTPS and TLS</Link>.
          </p>
        </Callout>
        <QuickCheck
          question="You visited the site five minutes ago. The connection is now closed. DNS answers are kept for 1 hour. What can be skipped completely?"
          options={["Nothing: everything repeats", "Only the DNS lookup", "DNS and the TLS handshake, always", "DNS, TCP and TLS"]}
          answer={1}
          explanation="The saved address is still good, so DNS is skipped. The connection is closed, so TCP must say hello again. TLS can often resume using a saved “ticket”. That is cheaper, but it is not free in general."
        />
      </Section>

      <Section id="dns" title="DNS: from name to address" eyebrow="Core">
        <p>
          Think of asking a librarian for a book. The librarian walks from shelf to shelf, and you wait at the desk. For addresses, the librarian is
          the <strong>recursive resolver</strong>. Your internet company runs one, and there are public ones such as 8.8.8.8 and 1.1.1.1.
        </p>
        <p>If the resolver knows nothing yet, it asks three kinds of server, one after another:</p>
        <StepsList
          items={[
            { title: "A root server", body: "“I don’t know, but ask the servers for .com.”" },
            { title: "A .com server (top-level domain, or TLD)", body: "“I don’t know, but ask the name server of example.com.”" },
            { title: "The authoritative server (the owner of the answer)", body: "It gives the address. An A record holds an IPv4 address, an AAAA record an IPv6 one." },
          ]}
        />
        <p>
          Every answer comes with a <strong>TTL</strong> (time to live): the seconds it may be kept. Caches along the way keep it that long. So a second
          lookup is often almost free.
        </p>
        <p>Pick what is already saved, then step through the questions. Watch how the list gets shorter.</p>
        <DnsLookup />
        <Trap
          title="“a short TTL is always better”"
          wrong="Set the TTL to 30 seconds everywhere, so that changes show up fast."
          right="A short TTL (30 to 300 s) lets you move traffic quickly. But it causes more lookups, and more users pay for them. A long TTL is faster and cheaper, but slow to change."
          why="The TTL says how long others may keep your old answer."
        />
        <Callout kind="note" title="Going deeper: missing names and transport">
          <p>
            “No such name” (NXDOMAIN) is cached too. DNS usually travels by UDP, a send-without-hello method, on port 53. Large answers fall back to
            TCP.
          </p>
        </Callout>
      </Section>

      <Section id="latency" title="Where the time goes" eyebrow="Core">
        <p>
          Remember the chair: 30 of 37 minutes were riding. A small web page is like that. The delay of each round trip matters more than{" "}
          <strong>bandwidth</strong> (how much fits through per second).
        </p>
        <p>
          On a first visit with the older TLS 1.2, you pay DNS first. Then TCP takes one round trip and TLS takes two. Only after that does your request
          leave.
        </p>
        <p>There are five cures:</p>
        <ul>
          <li>Save the DNS answer.</li>
          <li>
            Reuse an open connection (<strong>keep-alive</strong>). HTTP/2 can also send many requests on it at once.
          </li>
          <li>Use TLS 1.3, and resume old sessions.</li>
          <li>
            Use <strong>QUIC</strong>, the carrier under HTTP/3. It does both hellos together.
          </li>
          <li>
            Use a <strong>CDN</strong>, the branch in your street.
          </li>
        </ul>
        <p>
          Now drag the round-trip time and flip the switches. Watch whole bars disappear. <strong>TTFB</strong> (time to first byte) is the wait until
          the answer starts to arrive. The figure uses its own numbers, in milliseconds (ms).
        </p>
        <TtfbWaterfall />
        <CompareTable
          head={["Setup", "Round trips before the request", "Notes"]}
          rows={[
            ["TCP + TLS 1.2", "3 (1 TCP + 2 TLS)", "Plus DNS if nothing is saved"],
            ["TCP + TLS 1.3", "2 (1 TCP + 1 TLS)", "A resumed session can send data at once"],
            ["QUIC (HTTP/3)", "1", "Built on UDP. One lost packet delays only its own stream. Survives a change of network."],
            ["Reused connection", "0", "Keep-alive, or many requests at once in HTTP/2"],
          ]}
        />
        <QuickCheck
          question="One round trip to the edge takes 100 ms. Ignore DNS and server time. About how much sooner does the first byte arrive with HTTP/3 than with TCP + TLS 1.2, on a first connection?"
          options={["About 100 ms", "About 200 ms", "About 300 ms", "No change: only bandwidth matters"]}
          answer={1}
          explanation="TCP + TLS 1.2 costs 3 round trips (300 ms) before the request. QUIC costs 1 (100 ms). The request itself costs 1 in both, so you save about 200 ms."
        />
        <p>
          The tool <code>curl</code> fetches a page from the command line and can print when each step ended. It needs a terminal and the internet. The
          output shows example numbers, in seconds.
        </p>
        <CodeBlock
          lang="text"
          title="Measure it yourself with curl"
          code={String.raw`curl -o /dev/null -s -w "dns:     %{time_namelookup}\nconnect: %{time_connect}\ntls:     %{time_appconnect}\nttfb:    %{time_starttransfer}\ntotal:   %{time_total}\n" https://shop.example.com/cart`}
          output={`dns:     0.012
connect: 0.046
tls:     0.083
ttfb:    0.131
total:   0.152`}
        />
        <p>
          <strong>In words:</strong> every time counts from the start, so subtract neighbours. DNS took 12 ms. TCP took 46 − 12 = 34 ms (one round trip).
          TLS took 83 − 46 = 37 ms. The first byte took 131 − 83 = 48 ms more. The rest of the body took 21 ms.
        </p>
        <Callout kind="note" title="Going deeper: do not trust the average">
          <p>
            Real teams track these times as <strong>percentiles</strong>, never only the mean. p95 is the time that 95 of every 100 requests beat. p50
            and p99 work the same way.
          </p>
        </Callout>
      </Section>

      <Section id="backend" title="The server side: edge, load balancer and app" eyebrow="Core">
        <p>
          The <strong>CDN edge</strong> is the branch in your street. Your TLS connection ends there. If it has a saved copy, it answers at once.
        </p>
        <p>
          If it has none (a <strong>miss</strong>), it asks the main server, called the <strong>origin</strong>. It uses a connection that is already
          open.
        </p>
        <p>
          There a <strong>load balancer</strong> picks a healthy copy of the app. It can take turns (round robin) or pick the least busy one. It can
          also send the same key to the same copy (consistent hashing), so that the copy&apos;s cache is useful.
        </p>
        <p>
          The app reads your <strong>cookie</strong> (a small note that says who you are). It looks in a fast cache such as Redis, then in the database
          if needed, and builds the answer. This part is <strong>server time</strong>.
        </p>
        <p>To cut it, find answers in the cache more often and add database indexes. Also avoid many queries that wait for each other.</p>
        <p>
          How long does a lookup take on average? The share found in the cache is the <strong>hit rate</strong>.
        </p>
        <Formula
          label="Average time with a cache"
          tex={String.raw`T = h \times T_{\text{hit}} + (1 - h) \times T_{\text{miss}}`}
          where={[
            [String.raw`T`, "the average time"],
            [String.raw`h`, "the hit rate, as a share between 0 and 1"],
            [String.raw`T_{\text{hit}},\ T_{\text{miss}}`, "the time when it is found, and when it is not"],
          ]}
        >
          <strong>In words:</strong> say a hit takes 4 ms and a miss 130 ms. With 90 hits in 100, T = 0.9 × 4 + 0.1 × 130 = 16.6 ms. Yet the p99 is still a miss,
          130 ms, because more than 1 request in 100 misses. An average hides the slow ones.
        </Formula>
      </Section>

      <Section id="render" title="Drawing the page" eyebrow="Advanced">
        <p>The chair arrives in parts, and you still have to build it. The page arrives as three kinds of file:</p>
        <ul>
          <li>
            <strong>HTML</strong>, the content. The browser turns it into a tree called the <strong>DOM</strong>.
          </li>
          <li>
            <strong>CSS</strong>, the styling. It becomes a second tree, the <strong>CSSOM</strong>.
          </li>
          <li>
            <strong>JavaScript</strong> (JS), small programs that run on the page.
          </li>
        </ul>
        <p>
          DOM and CSSOM together make the <strong>render tree</strong>. Then comes layout (where each thing goes), paint (colouring the dots) and
          compositing (stacking the layers).
        </p>
        <p>Two facts explain much of the speed advice:</p>
        <ul>
          <li>
            <strong>CSS blocks rendering.</strong> The browser waits for it, so you never see an unstyled page.
          </li>
          <li>
            <strong>A plain script blocks reading the HTML.</strong> The browser stops, fetches the script and runs it.
          </li>
        </ul>
        <p>
          A helper called the preload scanner reads ahead and starts downloads early. It cannot make a blocked script run sooner. Below, change the
          script tag and watch when the first paint happens.
        </p>
        <RenderPath />
        <Callout kind="note" title="Going deeper: speed measures you may be asked about">
          <p>
            TTFB ends when the first byte arrives. First Contentful Paint (FCP) is the first content on screen. Largest Contentful Paint (LCP) is when
            the main item appears. Interaction to Next Paint (INP) measures how fast the page reacts to you. Know which stage each one depends on.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "The nine stages, in order?", back: "URL, local caches, DNS, TCP, TLS, HTTP request, backend, response, render." },
            {
              front: "Round trips before the request: TLS 1.2, TLS 1.3, QUIC, reused?",
              back: "TCP + TLS 1.2: 3. TCP + TLS 1.3: 2. QUIC: 1. Reused connection: 0. DNS comes on top if nothing is saved.",
            },
            { front: "Average time with a cache?", back: "hit rate × hit time + (1 − hit rate) × miss time.\n0.9 × 4 + 0.1 × 130 = 16.6 ms." },
            { front: "Why does more bandwidth barely help a small page?", back: "The wait is mostly round trips, one after another. Make them fewer or shorter." },
            { front: "Why is a second visit so much faster?", back: "The address and many files are saved, and a connection may still be open. So those trips are skipped." },
            { front: "Is a short DNS TTL always better?", back: "No. Changes spread sooner, but there are more lookups and more users pay for them." },
            { front: "Connection closed, address still saved: does TLS come free?", back: "No. TCP needs a new handshake. TLS can resume with a ticket: cheaper, not free in general." },
            {
              front: "Chair order: 2 + 10 + 10 + 10 + 5. How long? And the second order?",
              back: "37 minutes, then 10 + 5 = 15. From the branch in your street, a first order takes 2 + 2 + 2 + 2 + 5 = 13.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/os-networking/tcp-ip", title: "TCP/IP and the handshake", why: "What the “are you there?” step really sends." },
            { href: "/os-networking/http-https", title: "HTTP, HTTPS and TLS", why: "The request, the response and the secret code in detail." },
            { href: "/system-design/caching", title: "Caching", why: "Saving copies, and knowing when to throw them away." },
            { href: "/system-design/load-balancing", title: "Load balancing", why: "How one of many app servers is picked." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Answer from the top", body: "URL, caches, DNS, TCP, TLS, HTTP through CDN and load balancer, backend, response, render. Then go deep where asked." },
            { title: "Delay is mostly round trips", body: "New TCP + TLS 1.2 costs 3 before any request. TLS 1.3 saves one, QUIC another, reuse removes all." },
            { title: "Caches are everywhere", body: "Browser, OS, resolver, CDN, app cache, database memory. Each needs a key, a lifetime and a way to drop old copies." },
            { title: "DNS asks step by step", body: "The resolver asks root, then TLD, then authoritative. The answer is kept for its TTL." },
            { title: "CSS blocks painting, plain JS blocks reading", body: "Use defer or async on scripts. Put the few CSS rules needed first inside the page. Measure TTFB, FCP and LCP as percentiles." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Walk me through what happens when you type https://shop.example.com/cart and press Enter.",
            a: (
              <>
                <strong>In short:</strong> the browser finds the server, connects, asks for the page and draws it. In detail: read the URL and check the
                page and DNS caches. Resolve the host through a recursive resolver (root, TLD, authoritative). Open a TCP connection, then do a TLS
                handshake with the edge or load balancer. Send the HTTP request. A CDN may answer it from cache. Otherwise an app server uses a cache
                and a database. The response streams back. The browser builds the DOM and CSSOM, lays out, paints and fetches the other files.
              </>
            ),
          },
          {
            level: "Easy",
            q: "What does DNS return and why is it cached?",
            a: (
              <>
                <strong>In short:</strong> it returns records that lead a name to an address, and caching avoids asking again. Common records are A
                (IPv4), AAAA (IPv6) and CNAME (another name for the same place), each with a TTL. The browser, OS and resolver cache them. This cuts
                delay and load on the authoritative servers. The cost: a change can take up to one TTL to reach everyone.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why is a TLS 1.3 connection faster than TLS 1.2, and what is 0-RTT?",
            a: (
              <>
                <strong>In short:</strong> TLS 1.3 needs one round trip for its hello instead of two. The client sends its key share (its half of the
                secret) in the very first message. With a ticket from an earlier visit, it can even send data in that first message. That is 0-RTT. An
                attacker can copy and resend that data, so it should only carry requests that are safe to repeat, such as a plain read.
              </>
            ),
          },
          {
            level: "Medium",
            q: "The page is slow for users far from your servers. What do you change first?",
            a: (
              <>
                <strong>In short:</strong> measure first, to see whether the network or the server is slow. Split the time into DNS, connect, TLS and
                TTFB, with <code>curl -w</code> or timings collected from real users&apos; browsers. If round trips dominate, add a CDN so connections
                end near users. Turn on keep-alive, HTTP/2 or HTTP/3 and TLS 1.3, and cache what you can at the edge. If server time dominates, fix the
                backend instead.
              </>
            ),
          },
          {
            level: "Hard",
            q: "How does HTTP/3 improve on HTTP/2 over TCP?",
            a: (
              <>
                <strong>In short:</strong> one lost packet no longer holds up every request. HTTP/2 sends many streams over one TCP connection. TCP
                delivers bytes in order, so one lost packet stalls all of them (head-of-line blocking). HTTP/3 runs over QUIC on UDP, which repairs loss
                per stream. It also joins the connection and TLS 1.3 hellos into 1 round trip. Connection IDs let it survive a network change, such as
                Wi-Fi to mobile data.
              </>
            ),
          },
          {
            level: "Hard",
            q: "A script in the head makes first paint slow. Explain why and give three fixes.",
            a: (
              <>
                <strong>In short:</strong> the browser stops reading the page until the script has run. It must fetch the script and wait for any CSS
                listed before it, then run it. Meanwhile the content below does not exist yet, so it cannot be painted. Three fixes: add{" "}
                <code>defer</code> (or <code>async</code> if order does not matter). Put the critical CSS inside the page and load the rest without
                blocking. Move or split the script, so that only the code needed for the first view runs early.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
