import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { DnsLookup, RenderPath, TtfbWaterfall, UrlJourney } from "./widgets/what-happens-url";

export default function Lesson() {
  return (
    <>
      <Lead>
        This is the classic systems question because it touches everything: parsing, caching, DNS, TCP, TLS, HTTP, load balancing, databases and rendering. The
        winning move is to answer top-down in about a minute, name the latency cost of each stage, and then go deep wherever the interviewer steers you.
      </Lead>

      <Section id="big-picture" title="The big picture" eyebrow="Basics">
        <p>
          Nine stages, in order. Memorise the skeleton, because in an interview the skeleton is the answer and the details are follow-ups. Each stage has a
          cost, and most of performance engineering is deleting those costs with caches and connection reuse.
        </p>
        <StepsList
          items={[
            { title: "Parse the URL", body: "Scheme, host, port, path. HSTS may upgrade http to https." },
            { title: "Local caches", body: "HTTP cache, browser DNS cache, OS cache, hosts file." },
            { title: "DNS", body: "Recursive resolver walks root, TLD, authoritative; answers cached by TTL." },
            { title: "TCP", body: "Three-way handshake, 1 RTT." },
            { title: "TLS", body: "Certificate check and key exchange, 1 RTT on TLS 1.3." },
            { title: "HTTP request", body: "Through CDN and load balancer to an app server." },
            { title: "Backend", body: "App logic, cache, database." },
            { title: "Response", body: "Headers then streamed body, compressed." },
            { title: "Render", body: "DOM, CSSOM, layout, paint, then subresources." },
          ]}
        />
        <UrlJourney />
        <Callout kind="tip" title="How to structure the answer">
          Say the nine stages in one breath, then ask &ldquo;want me to go deeper on any part?&rdquo;. For a data-science role, expect follow-ups on caching (what is the
          hit rate, how do you invalidate), latency percentiles and how you would measure each stage. The layers underneath are covered in{" "}
          <Link href="/os-networking/tcp-ip" className="underline">TCP/IP and the handshake</Link> and{" "}
          <Link href="/os-networking/http-https" className="underline">HTTP, HTTPS and TLS</Link>.
        </Callout>
        <QuickCheck
          question="A user has visited the site five minutes ago and the connection is closed. Which stages can still be skipped entirely if DNS TTL is 1 hour?"
          options={["None, everything repeats", "DNS lookup only", "DNS lookup and the TLS handshake, always", "DNS, TCP and TLS"]}
          answer={1}
          explanation="The cached DNS answer is still valid, so DNS is skipped. The TCP connection is closed, so a new handshake is needed. TLS can resume with a session ticket, which is cheaper, but it is not skipped for free in general."
        />
      </Section>

      <Section id="dns" title="DNS: from name to address" eyebrow="Core">
        <p>
          The browser never talks to the root servers itself. It asks a recursive resolver (your ISP, 8.8.8.8, 1.1.1.1), which does the iterative work: root
          returns a referral to the .com servers, .com returns a referral to the domain&apos;s nameservers, and the authoritative server returns the actual A or
          AAAA record. Every layer caches by TTL, which is why a second visit is almost free.
        </p>
        <DnsLookup />
        <Callout kind="pitfall" title="TTL is a trade-off">
          A short TTL (30 to 300 s) lets you fail over or move traffic quickly but sends more queries and makes more users pay the lookup. A long TTL is faster and
          cheaper but slow to change. Also remember negative caching (NXDOMAIN is cached) and that DNS usually uses UDP port 53, falling back to TCP for large
          answers.
        </Callout>
      </Section>

      <Section id="latency" title="Where the time goes" eyebrow="Core">
        <p>
          For a small page the bottleneck is round trips, not bandwidth. Before the server has even seen your request, a cold TLS 1.2 connection has paid for DNS,
          one RTT for TCP and two for TLS. The tools that fix this: cache DNS, reuse connections (keep-alive, HTTP/2), TLS 1.3 and session resumption, QUIC
          (HTTP/3) which merges transport and crypto handshakes, and a CDN to put the first hop close to the user.
        </p>
        <TtfbWaterfall />
        <CompareTable
          head={["Setup", "Round trips before the request", "Notes"]}
          rows={[
            ["TCP + TLS 1.2", "3 (1 TCP + 2 TLS)", "Plus DNS if cold"],
            ["TCP + TLS 1.3", "2 (1 TCP + 1 TLS)", "Resumption can send early data"],
            ["QUIC (HTTP/3)", "1", "UDP, per-stream loss recovery, survives IP changes"],
            ["Reused connection", "0", "Keep-alive, HTTP/2 multiplexing"],
          ]}
        />
        <QuickCheck
          question="RTT to the edge is 100 ms. Roughly how much faster is TTFB on a cold connection if you move from TCP + TLS 1.2 to HTTP/3 (ignoring DNS and server time)?"
          options={["About 100 ms", "About 200 ms", "About 300 ms", "No change, only bandwidth matters"]}
          answer={1}
          explanation="TCP+TLS 1.2 costs 3 RTT (300 ms) before the request; QUIC costs 1 RTT (100 ms). The request itself costs 1 RTT in both, so you save about 200 ms."
        />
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
          The values are cumulative from the start, so subtract neighbours: DNS 12 ms, TCP 34 ms (one RTT), TLS 37 ms, server wait and first byte 48 ms, body
          download 21 ms. In production you would track these as percentiles (p50, p95, p99), never just the mean.
        </p>
      </Section>

      <Section id="backend" title="Edge, load balancer and backend" eyebrow="Core">
        <p>
          The CDN edge terminates TLS close to the user and answers from cache if it can. On a miss it forwards over a warm, long-lived connection to the origin,
          where a load balancer picks a healthy instance (round robin, least connections, or consistent hashing for cache affinity). The app authenticates the
          cookie, checks a cache like Redis, falls back to the database and renders the response. Latency here is &ldquo;server time&rdquo;, and the usual wins are a higher
          cache hit rate, indexes, and avoiding sequential queries.
        </p>
        <Callout kind="intuition" title="Cache hit rate is a weighted average">
          Expected latency = hit rate x hit latency + (1 minus hit rate) x miss latency. With a 4 ms hit, 130 ms miss and a 90% hit rate you get about 16.6 ms on
          average, but the p99 is still dominated by the misses. Averages hide the tail.
        </Callout>
      </Section>

      <Section id="render" title="Rendering in the browser" eyebrow="Advanced">
        <p>
          The browser parses HTML incrementally into the DOM and CSS into the CSSOM, combines them into a render tree, then does layout, paint and compositing.
          Two facts explain most front-end performance advice: CSS is render-blocking (the browser will not paint unstyled content), and a classic script blocks
          the HTML parser. A preload scanner looks ahead and starts downloads early, but it cannot make a blocked script run sooner.
        </p>
        <RenderPath />
        <Callout kind="note" title="Metrics you may be asked about">
          TTFB is the end of the network and server work. First Contentful Paint is the first pixel of content. Largest Contentful Paint is when the main element
          appears. Interaction to Next Paint measures responsiveness. Know which stage each one is sensitive to.
        </Callout>
      </Section>

      <KeyIdeas
        items={[
          { title: "Answer top-down", body: "URL, caches, DNS, TCP, TLS, HTTP through CDN and LB, backend, response, render. Then go deep where asked." },
          { title: "Latency is round trips", body: "Cold TCP + TLS 1.2 costs 3 RTT before any request. TLS 1.3 saves one, QUIC another, reuse removes all." },
          { title: "Caching is everywhere", body: "Browser, OS, resolver, CDN, app cache, DB buffer pool. Each has its own key, TTL and invalidation story." },
          { title: "DNS is iterative behind a recursive resolver", body: "Root refers to TLD, TLD refers to authoritative, answer cached by TTL." },
          { title: "CSS blocks render, sync JS blocks parsing", body: "Use defer or async, inline critical CSS, and measure with TTFB, FCP and LCP percentiles." },
        ]}
      />

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Walk me through what happens when you type https://shop.example.com/cart and press Enter.",
            a: "Parse the URL and check caches (HTTP, DNS, OS). Resolve the host through a recursive resolver (root, TLD, authoritative). Open a TCP connection, then a TLS handshake to the edge or load balancer. Send the HTTP request, which a CDN may serve from cache, otherwise it reaches an app server that consults a cache and database. The response streams back and the browser builds the DOM and CSSOM, lays out, paints and fetches subresources.",
          },
          {
            level: "Easy",
            q: "What does DNS return and why is it cached?",
            a: "Records such as A (IPv4), AAAA (IPv6) and CNAME (alias) with a TTL. Caching at the browser, OS and resolver avoids repeating the multi-hop lookup, cutting latency and load on authoritative servers, at the cost of changes taking up to a TTL to propagate.",
          },
          {
            level: "Medium",
            q: "Why is a TLS 1.3 connection faster than TLS 1.2, and what is 0-RTT?",
            a: "TLS 1.3 sends the client key share in the first message so the handshake needs 1 RTT instead of 2. With a resumption ticket the client can send application data in the first flight (0-RTT), but that data can be replayed, so it should only carry idempotent requests.",
          },
          {
            level: "Medium",
            q: "The page is slow for users far from your servers. What do you change first?",
            a: "Measure first, splitting DNS, connect, TLS and TTFB (curl -w, Resource Timing, RUM). If network round trips dominate, add a CDN to terminate connections near users, enable keep-alive/HTTP2/HTTP3 and TLS 1.3, and cache what you can at the edge. If TTFB server time dominates, work on the backend instead.",
          },
          {
            level: "Hard",
            q: "How does HTTP/3 improve on HTTP/2 over TCP?",
            a: "HTTP/2 multiplexes streams over one TCP connection, so one lost packet stalls every stream (TCP head-of-line blocking). HTTP/3 runs over QUIC on UDP, where loss recovery is per stream, the transport and TLS 1.3 handshakes are combined into 1 RTT, and connection IDs let a connection survive a network change such as Wi-Fi to cellular.",
          },
          {
            level: "Hard",
            q: "A script in the head makes first paint slow. Explain why and give three fixes.",
            a: "A parser-blocking script halts HTML parsing until it is downloaded, executed, and any pending CSS before it has loaded, so no body content exists to paint. Fixes: add defer (or async if order does not matter), inline the critical CSS and load the rest asynchronously, and move or split the script so only what is needed for first render runs early.",
          },
        ]}
      />
    </>
  );
}
