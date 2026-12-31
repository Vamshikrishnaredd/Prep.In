import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CacheFlow, CertChain, HttpBuilder, HttpVersions, TlsHandshake } from "./widgets/http-https";

/** You and the shop send 8 and 6 past the postman, and both end with 7. */
function SecretPostcardPicture() {
  return (
    <svg
      viewBox="0 0 260 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="You keep the secret 3 and send 8. The shop keeps the secret 9 and sends 6. The postman in the middle reads 8 and 6. Only you and the shop end with 7."
    >
      <rect x={6} y={10} width={76} height={150} rx={8} fill="#eef2ff" stroke="#4f46e5" />
      <rect x={178} y={10} width={76} height={150} rx={8} fill="#fff7ed" stroke="#ea580c" />
      <text x={44} y={30} fontSize={12} textAnchor="middle" fill="#18181b">you</text>
      <text x={216} y={30} fontSize={12} textAnchor="middle" fill="#18181b">shop</text>
      <text x={44} y={50} fontSize={10} textAnchor="middle" fill="#52525b">secret 3</text>
      <text x={216} y={50} fontSize={10} textAnchor="middle" fill="#52525b">secret 9</text>
      <line x1={82} y1={70} x2={170} y2={70} stroke="#4f46e5" strokeWidth={2} />
      <path d="M178 70 l-10 -5 v10 z" fill="#4f46e5" />
      <text x={130} y={62} fontSize={14} textAnchor="middle" fill="#18181b">8</text>
      <line x1={90} y1={98} x2={178} y2={98} stroke="#ea580c" strokeWidth={2} />
      <path d="M82 98 l10 -5 v10 z" fill="#ea580c" />
      <text x={130} y={91} fontSize={14} textAnchor="middle" fill="#18181b">6</text>
      <text x={130} y={125} fontSize={10} textAnchor="middle" fill="#52525b">postman reads</text>
      <text x={130} y={140} fontSize={10} textAnchor="middle" fill="#52525b">8 and 6</text>
      <text x={44} y={135} fontSize={28} textAnchor="middle" fill="#047857">7</text>
      <text x={216} y={135} fontSize={28} textAnchor="middle" fill="#047857">7</text>
      <text x={44} y={152} fontSize={10} textAnchor="middle" fill="#047857">shared</text>
      <text x={216} y={152} fontSize={10} textAnchor="middle" fill="#047857">shared</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You order from a shop by post. You write what you want, and the shop writes back. But the postman can read every postcard. How can you send the shop your
          card number?
        </p>
        <p>
          The web works like this post. <b>HTTP</b> is the set of rules for writing the letters. <b>HTTPS</b> is the same letters, locked, after you have checked who
          is answering.
        </p>
      </Lead>

      <BigIdea
        hook="HTTP is a question and an answer. HTTPS first agrees on a secret in public, checks who is there, then locks every letter."
        because="Each side mixes its own secret number into the other side's public number. Both reach the same result, and the reader in the middle does not."
      >
        <SecretPostcardPicture />
      </BigIdea>

      <Section id="by-hand" title="A shop by post, and a secret on postcards" eyebrow="Start here">
        <p>
          <b>Part 1: the order form.</b> Each letter to the shop has the same parts:
        </p>
        <CompareTable
          head={["On the form", "Example"]}
          rows={[
            ["What you want done", "“show me”"],
            ["Of what", "“the price list”"],
            ["Small notes", "“in English, please”"],
          ]}
        />
        <p>
          The answer starts with a number. 200 means “here it is”. 404 means “we do not have that”. 500 means “our mistake”. Then the shop forgets you. So it gives
          you a ticket number, and you write it on every new form.
        </p>
        <p>
          <b>Part 2: the secret.</b> The postman reads everything. You and the shop want one secret number that the postman does not know. Everybody may know the
          numbers 2 and 11.
        </p>
        <p>
          The one tool is “the remainder after taking out elevens”. For example, 14 has one eleven in it, and 3 is left.
        </p>
        <QuickCheck
          kind="predict"
          question="You and the shop can only send postcards that the postman reads. Can you still end up with a number that the postman never sees?"
          options={["No: whatever you agree on, the postman reads it", "Yes, if each side keeps one number to itself", "Only if you meet once first"]}
          answer={1}
          explanation="Yes. Neither side ever sends the secret. Each side sends a mixed-up number, and each side builds the secret at home. Follow the table below."
        />
        <CompareTable
          head={["Step", "You", "The shop"]}
          rows={[
            ["Keep a secret", "3", "9"],
            ["Multiply 2 that many times", "2×2×2 = 8", "2 nine times = 512"],
            ["Take out elevens", "8", "512 − 506 = 6"],
            ["Post the result", "sends 8", "sends 6"],
            ["Use the number you got", "6×6×6 = 216", "8 nine times"],
            ["Take out elevens", "216 − 209 = 7", "also 7"],
          ]}
        />
        <p>
          Both of you have <strong>7</strong>. The postman saw 2, 11, 8 and 6, and never saw 7. With numbers this small, the postman could try every secret. Real
          numbers are so big that nobody knows how to do that in any useful time.
        </p>
        <p>Here is the same sum in Python, so the computer checks your paper work.</p>
        <CodeBlock
          lang="python"
          title="The postcard secret"
          code={`g, p = 2, 11                 # everybody knows these
a, b = 3, 9                  # your secret, the shop's secret
A = pow(g, a, p)             # 2 three times, keep the remainder by 11
B = pow(g, b, p)
print("sent:", A, B)
print("you:", pow(B, a, p), " shop:", pow(A, b, p))`}
          output={`sent: 8 6
you: 7  shop: 7`}
        />
        <p>
          <strong>In words:</strong> <code>pow(2, 3, 11)</code> multiplies 2 three times and keeps the remainder by 11, which is 8. You raise 6 to your 3 and get 7.
          The shop raises 8 to its 9 and gets 7.
        </p>
        <p>One gap is left. Is it the shop that answers, or the postman pretending? So the shop shows an identity card, signed by an office you trust.</p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The order form you send", "request"],
            ["“show me”", "method (GET)"],
            ["“the price list”", "path"],
            ["Small notes", "headers"],
            ["The number in the answer", "status code"],
            ["The shop forgets you", "stateless"],
            ["The ticket number", "cookie"],
            ["The secret trick", "Diffie–Hellman key exchange"],
            ["The 7", "shared key"],
            ["The signed identity card", "certificate"],
            ["Trick + card + locked letters", "TLS"],
            ["HTTP carried inside TLS", "HTTPS"],
          ]}
        />
      </Section>

      <Section id="request-response" title="What is inside a request and a response" eyebrow="Basics">
        <p>
          The one who asks is the <b>client</b>, for example your browser. The one who answers is the <b>server</b>. Every message has the same shape:
        </p>
        <StepsList
          items={[
            { title: "Start line", body: "In a request: the method and the path. In a response: the status code." },
            { title: "Headers", body: "Small notes, one per line, as name: value. They can say the type of the data, who you are, and how long to keep a copy." },
            { title: "A blank line", body: "It says that the notes are over." },
            { title: "Body (may be empty)", body: "The data itself, such as the price list." },
          ]}
        />
        <p>Now build a request yourself. Break it on purpose: switch off Content-Type, or spoil the body, and watch the status code.</p>
        <HttpBuilder />
        <Callout kind="definition" title="Safe and idempotent">
          A method is <b>safe</b> if it only asks to look, not to change anything (GET, HEAD, OPTIONS). A method is <b>idempotent</b> if doing it twice gives the same
          result as doing it once. Examples: GET, PUT, DELETE, HEAD, OPTIONS. Every safe method is idempotent. Not every idempotent method is safe: DELETE changes
          things.
        </Callout>
        <p>
          This decides what may be sent again after a timeout (no answer in time). A client or a proxy (a helper in the middle) may repeat an idempotent request by
          itself. It should not repeat a POST, unless you add an idempotency key: a unique number for this one order.
        </p>
        <QuickCheck
          question="A payment POST times out and the client library retries it. What is the risk, and what is the standard fix?"
          options={["None: HTTP guarantees exactly-once delivery", "The charge may be applied twice; send an Idempotency-Key header so the server can deduplicate", "The server will return 304", "TLS will reject the retry"]}
          answer={1}
          explanation="POST is not idempotent. The first try may have worked and only the answer got lost, so a blind retry can charge twice. Many payment APIs accept an Idempotency-Key header. For a key they have seen, they send back the saved result and charge nothing again."
        />
      </Section>

      <Section id="state" title="The server forgets you: cookies, REST and caching" eyebrow="Core">
        <p>
          HTTP is <b>stateless</b>: HTTP itself remembers nothing about your earlier requests. So each request must carry everything the server needs. This helps big
          sites. Any of many servers can take your next request, if they share the stored data. A <Link href="/system-design/load-balancing" className="text-indigo-700 underline">load balancer</Link>{" "}
          hands requests out among them.
        </p>
        <p>
          Apps add memory on top, with the ticket. The server sends <code>Set-Cookie</code> with a session id (your ticket number). The browser sends it back in a{" "}
          <code>Cookie</code> header on later requests to that site. A program that calls an API (a door for programs) often sends a signed token instead, in{" "}
          <code>Authorization: Bearer ...</code>.
        </p>
        <Callout kind="note" title="Going deeper: three locks for a session cookie">
          <code>HttpOnly</code> hides the cookie from JavaScript. <code>Secure</code> sends it over HTTPS only. <code>SameSite</code> limits sending it from other
          sites. That reduces CSRF, a trick where another site makes your browser act as you.
        </Callout>
        <p>
          Many web APIs follow a habit called <b>REST</b>: the URL names a thing (a noun), and the method says what to do with it.
        </p>
        <CompareTable
          caption="Typical REST habits (nouns in URLs, verbs as methods)"
          head={["Request", "Meaning", "Success code"]}
          rows={[
            [<code key="1">GET /users</code>, "List users (may take ?page=, ?limit=)", "200"],
            [<code key="2">GET /users/42</code>, "Fetch one", "200, or 404 if missing"],
            [<code key="3">POST /users</code>, "Create; the server picks the id", "201 + Location header"],
            [<code key="4">PUT /users/42</code>, "Replace the whole thing", "200 or 204"],
            [<code key="5">PATCH /users/42</code>, "Change some fields", "200 or 204"],
            [<code key="6">DELETE /users/42</code>, "Remove", "204"],
          ]}
        />
        <p>201 means “created”, 204 “done, nothing to send back”. A <b>redirect</b> (3xx) says “go elsewhere”.</p>
        <Trap
          title="“401 and 403 are the same no, and so are all redirects”"
          wrong="The server says 403, so log in again and again. Use 302 for a move, and a POST stays a POST."
          right="401: I do not know who you are, so log in. 403: you may not do this, and logging in again as the same user will not help. 301 and 308 are permanent; 302 and 307 are temporary."
          why="307 and 308 keep the method and the body. After 301 or 302, many clients, browsers too, turn a POST into a GET."
        />
        <p>
          A <b>cache</b> is a kept copy. The server can say how long your copy stays fresh (<code>max-age</code>). It can also give the copy a label, the{" "}
          <b>ETag</b>. Later you ask: “still this label?” If yes, the answer is 304 “not changed”, with no body. Move the time slider past max-age and watch the
          request appear.
        </p>
        <CacheFlow />
      </Section>

      <Section id="tls" title="What HTTPS protects, and how TLS 1.3 does it" eyebrow="Core">
        <p>TLS (version 1.3 here) makes three promises:</p>
        <ul>
          <li>
            <b>Confidentiality</b>: nobody on the way can read the data.
          </li>
          <li>
            <b>Integrity</b>: any change on the way is noticed.
          </li>
          <li>
            <b>Authentication</b>: you are really talking to the owner of that web name (the domain).
          </li>
        </ul>
        <Trap
          title="“the padlock means the site is safe and nobody knows I visited it”"
          wrong="It is HTTPS, so the shop is honest and my visit is invisible."
          right="The path is private. The server can still be bad or broken into. Your own device can have a virus, and the app can have bugs."
          why="TLS does not hide the server's IP address (its number on the network). It usually does not hide the site name in the first message (the SNI field). Sizes and timing show too."
        />
        <p>
          TLS uses two kinds of locks. The first uses a pair of numbers: one public, one private. This is <b>asymmetric</b> cryptography. It is slow, but it lets two
          strangers agree on a secret in public. It also lets the server <b>sign</b>: make a mark that only its private key can make, and that anyone can check.
        </p>
        <p>
          The second uses one shared key to lock and to open. This is <b>symmetric</b> cryptography. It is fast, so it carries the actual data.
        </p>
        <CompareTable
          head={["", "Asymmetric", "Symmetric"]}
          rows={[
            ["Keys", "Public/private pair", "One shared secret"],
            ["Speed", "Slow (about 1000x)", "Very fast, hardware accelerated"],
            ["Job in TLS", "Agree on a key and sign (identity)", "Encrypt and check all app data"],
            ["Examples", "X25519, ECDSA, RSA", "AES-128-GCM, ChaCha20-Poly1305"],
          ]}
        />
        <p>
          The secret numbers, your 3 and the shop&apos;s 9, are thrown away after each connection. Such one-time keys are called <b>ephemeral</b>. They give{" "}
          <b>forward secrecy</b>: a thief who later steals the server&apos;s long-term key still cannot open old recorded letters.
        </p>
        <p>
          In the figure, step through the messages and watch what a listener can read. In the full handshake, the first two messages are open and the rest are locked. The
          figure writes the shared secret as g^ab. That is our 7: g is the 2, a and b are the two secrets, and ^ means “to the power”.
        </p>
        <TlsHandshake />
        <QuickCheck
          question="Why is the TLS handshake not 'client encrypts a secret with the server's public key'?"
          options={["Public keys cannot encrypt anything", "Static RSA key transport has no forward secrecy: one leaked server key decrypts all recorded sessions; ephemeral Diffie-Hellman fixes that", "It is slower than Diffie-Hellman for every size", "Browsers do not know public keys"]}
          answer={1}
          explanation="TLS 1.3 removed this older way. Each connection uses fresh one-time Diffie–Hellman numbers. The long-term key only signs the handshake messages. So old traffic stays safe if that key is stolen later."
        />
        <p>
          Now the identity card. A <b>certificate</b> says: this web name owns this public key. An office called a <b>CA</b> (certificate authority) signs it. Pick a
          fault below and see which check fails.
        </p>
        <CertChain />
        <Callout kind="note" title="Why the card is needed">
          Without it, a <b>man in the middle</b> (our postman) could agree on one secret with you and another with the shop. The certificate ties the public key to the web
          name. A second signature, CertificateVerify, proves the server holds the matching private key. Your trusted CA list must be on your device beforehand.
        </Callout>
      </Section>

      <Section id="versions" title="HTTP/1.1, HTTP/2 and HTTP/3" eyebrow="Advanced">
        <p>
          Methods, status codes and headers stayed the same. What changed is how the letters travel. A <b>connection</b> is an open line between client and server.{" "}
          <Link href="/os-networking/tcp-ip" className="text-indigo-700 underline">TCP</Link> is the usual line: it delivers bytes in order, and sends lost ones again.
        </p>
        <ul>
          <li>
            <b>HTTP/1.1</b>: browsers use one request at a time on each connection. So they open about six connections to one site. A slow answer holds up the ones
            behind it. This is <b>head-of-line blocking</b>.
          </li>
          <li>
            <b>HTTP/2</b>: many requests share one connection, as separate <b>streams</b>. But TCP keeps one order for all bytes. So one lost packet (one piece of the
            data) makes every stream wait.
          </li>
          <li>
            <b>HTTP/3</b>: it runs on <b>QUIC</b>, built on UDP (a bare way to send packets). QUIC tracks each stream by itself, so a loss delays only that stream.
          </li>
        </ul>
        <p>
          An <b>RTT</b> (round trip) is there and back once. Press Play. Then switch on the lost packet and watch which bars turn red.
        </p>
        <HttpVersions />
        <CompareTable
          head={["", "HTTP/1.1", "HTTP/2", "HTTP/3"]}
          rows={[
            ["Runs on", "TCP", "TCP", "QUIC over UDP"],
            ["At once", "~6 connections, 1 request each", "Many streams, 1 connection", "Many streams, 1 connection"],
            ["Head-of-line blocking", "Per connection", "All streams, on loss", "Only within a stream"],
            ["Setup (with TLS 1.3)", "2 RTT", "2 RTT", "1 RTT"],
            ["Format", "Text", "Binary, HPACK", "Binary, QPACK"],
          ]}
        />
        <Callout kind="note" title="Going deeper: more about HTTP/2 and HTTP/3">
          HPACK and QPACK are ways to shrink repeated headers. QUIC has TLS 1.3 built in. A new QUIC connection needs 1 RTT, and a repeat visit can send data at once
          (0-RTT). A QUIC connection can also survive a change of IP address, for example from Wi-Fi to mobile data.
        </Callout>
      </Section>

      <Section id="code" title="In Python" eyebrow="Practice">
        <p>
          In data work you often use the <code>requests</code> or <code>httpx</code> library. Three habits help. Set a timeout, because <code>requests</code> has none by
          default. Reuse one <code>Session</code>, so the connection stays open. Retry only what is safe to repeat.
        </p>
        <p>The sample below does these. It needs the internet, the requests library and a real server, so there is no output here.</p>
        <CodeBlock
          lang="python"
          title="requests with timeout, retries and caching"
          code={`import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

retry = Retry(
    total=3,
    backoff_factor=0.5,                       # waits about 0 s, 1 s, 2 s
    status_forcelist=[429, 500, 502, 503, 504],
    allowed_methods=["GET", "PUT", "DELETE"], # idempotent only; never blind-retry POST
)
s = requests.Session()                        # keep-alive, connection pool, cookie jar
s.mount("https://", HTTPAdapter(max_retries=retry))
s.headers.update({"Authorization": "Bearer <token>", "Accept": "application/json"})

r = s.get("https://api.example.com/users/42", timeout=(3.05, 10))  # connect, read
r.raise_for_status()                          # raises on 4xx / 5xx
print(r.status_code, r.headers["Content-Type"], r.json())

# conditional GET: reuse the cached copy if the ETag still matches
r2 = s.get("https://api.example.com/users/42", headers={"If-None-Match": r.headers.get("ETag", "")}, timeout=10)
print(r2.status_code)                         # 304 means "use what you have"

# TLS verification is on by default; never ship verify=False
# requests.get(url, verify="/path/to/corp-ca.pem")   # custom CA bundle instead`}
        />
        <p>
          <strong>In words:</strong> ask for user 42, and wait at most 3.05 s to connect and 10 s between pieces of the answer. Retry up to 3 times if the server is
          busy or failing. Then ask again with the ETag. A 304 means your copy is still right.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "g = 2, p = 11, secrets 3 and 9. What is sent, and what is shared?", back: "You send 2³ mod 11 = 8. The shop sends 2⁹ mod 11 = 6. Both get 7 (6³ and 8⁹, mod 11)." },
            { front: "What are the parts of a request?", back: "A method and a path, then headers, a blank line and maybe a body. The answer has a status code instead of a method and path." },
            { front: "Status families: 2xx, 3xx, 4xx, 5xx?", back: "2xx worked. 3xx go elsewhere, or use your copy (304). 4xx the client's fault. 5xx the server's fault." },
            { front: "Why does HTTP use cookies?", back: "HTTP is stateless: it remembers nothing between requests. The cookie carries a ticket the server can look up." },
            { front: "Why does TLS use two kinds of locks?", back: "The slow asymmetric kind agrees on a key and proves identity. The fast symmetric kind then locks the data." },
            { front: "A POST timed out. Is it safe to send it again?", back: "Not by itself: it may run twice. Use an idempotency key, so the server can spot the repeat." },
            { front: "Does HTTPS mean the website is honest?", back: "No. It protects the path and shows who owns the web name. A bad or hacked server is still bad." },
            { front: "Why can one lost packet stall all of HTTP/2?", back: "All streams share one TCP connection, and TCP delivers bytes in order. HTTP/3 (QUIC) orders each stream by itself." },
          ]}
        />
        <Connections
          items={[
            { href: "/os-networking/tcp-ip", title: "TCP/IP", why: "The line underneath HTTP/1.1 and HTTP/2, with its handshake and resends." },
            { href: "/os-networking/what-happens-url", title: "What happens when you type a URL", why: "DNS, TCP, TLS and HTTP in one story." },
            { href: "/system-design/caching", title: "Caching", why: "The same idea as max-age and ETag, in bigger systems." },
            { href: "/system-design/load-balancing", title: "Load balancing", why: "Stateless requests let any server take the next one." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Review">
        <KeyIdeas
          items={[
            { title: "Request / response", body: "Method + URL + headers + body go in. Status + headers + body come out. Stateless: memory lives in cookies or tokens." },
            { title: "Status families", body: "2xx success. 3xx redirect or use your copy (304). 4xx client's fault (401 log in, 403 forbidden, 429 slow down). 5xx server's fault." },
            { title: "Safe and idempotent", body: "GET is safe. GET, PUT, DELETE are idempotent. POST and (usually) PATCH are not, so retry them only with an idempotency key." },
            { title: "TLS roles", body: "Asymmetric to agree on a key and show identity, symmetric for the data. One-time keys give forward secrecy. TLS 1.3 needs 1 RTT, 0-RTT on resume (can be replayed)." },
            { title: "HTTP versions", body: "1.1 queues on each connection. 2 shares one, but a TCP loss stalls all streams. 3 uses QUIC, so a loss hurts only its own stream." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between 401 and 403?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 401 means “who are you?”, and 403 means “you may not”.
                </p>
                <p>With 401 the request lacks valid login proof, so log in and retry. With 403 the server refuses anyway, and logging in again as the same user will not help.</p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What do 'safe' and 'idempotent' mean for HTTP methods?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> safe means look only. Idempotent means twice is the same as once.
                </p>
                <p>
                  Safe methods ask for no change on the server (GET, HEAD, OPTIONS). For idempotent ones, many identical requests leave the server as one would (PUT, DELETE
                  and the safe ones). POST and PATCH are generally neither, so automatic retries can do a thing twice.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "HTTP is stateless, yet websites remember me. How?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> you carry a ticket and show it every time.
                </p>
                <p>
                  The server sends <code>Set-Cookie</code> with a session id, or the client holds a JWT (a signed token with facts inside). The client sends it with each
                  request. With a session id, the server looks up the session. Because HTTP keeps no state, any server behind a load balancer can take the request, if it can reach the stored data.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Walk through what happens in a TLS 1.3 handshake and why it takes one round trip.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the client sends its half of the key exchange in the very first message.
                </p>
                <p>
                  ClientHello carries the supported ciphers and a one-time key share. The server replies in one go with its key share, certificate, signature and Finished (a check
                  value over all messages). From the certificate on, this is encrypted. The client checks the chain and signature, sends Finished, and sends data at once. TLS 1.2
                  usually needed an extra round trip. If the client guessed the wrong kind of key share, TLS 1.3 needs one more too.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does a browser decide to trust a server's certificate?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it follows the signatures up to an office it already trusts.
                </p>
                <p>
                  It builds a chain from the server certificate (the leaf) through intermediates to a root in its trust store. It checks each signature with the parent&apos;s
                  public key, the dates, and that the web name is in the SAN list (the names on the card). It may check revocation, meaning a cancelled certificate (OCSP
                  stapling, CRLs). Last, the server proves it holds the leaf&apos;s private key by signing the handshake messages.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why can HTTP/2 be slower than HTTP/1.1 on a lossy network, and how does HTTP/3 fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> HTTP/2 puts all its eggs in one TCP connection.
                </p>
                <p>
                  TCP delivers in order, so one lost segment (TCP&apos;s packet) holds back the data of every stream behind it until it is sent again. With HTTP/1.1&apos;s six
                  connections, one loss stops only one. HTTP/3 uses QUIC over UDP. QUIC orders each stream by itself, so only the stream with the gap waits. It also joins the
                  transport and TLS handshakes, and connections can move to a new address.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
