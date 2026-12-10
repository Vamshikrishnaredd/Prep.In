import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { CacheFlow, CertChain, HttpBuilder, HttpVersions, TlsHandshake } from "./widgets/http-https";

export default function Lesson() {
  return (
    <>
      <Lead>
        HTTP is a text-based request/response protocol: a client names a method and a URL, the server answers with a status code, headers and a body. HTTPS is the same protocol
        carried inside a TLS tunnel that adds confidentiality, integrity and server authentication. Interviewers love this topic because every data pipeline, API call and
        model-serving endpoint rides on it.
      </Lead>

      <Section id="request-response" title="Anatomy of a request and response" eyebrow="Basics">
        <p>
          Every exchange has a start line, headers (key: value), a blank line and an optional body. The method states intent, the status code reports the outcome, and headers carry
          metadata such as the media type, credentials and caching rules. Build one below and break it on purpose.
        </p>
        <HttpBuilder />
        <Callout kind="definition" title="Safe vs idempotent">
          <b>Safe</b> means the method does not change server state (GET, HEAD, OPTIONS). <b>Idempotent</b> means repeating it has the same effect as doing it once (GET, PUT, DELETE, and
          also HEAD/OPTIONS). Every safe method is idempotent, not the reverse. Idempotency decides whether a client or proxy may automatically retry after a timeout: POST may not,
          unless you add an idempotency key.
        </Callout>
        <QuickCheck
          question="A payment POST times out and the client library retries it. What is the risk, and what is the standard fix?"
          options={["None: HTTP guarantees exactly-once delivery", "The charge may be applied twice; send an Idempotency-Key header so the server can deduplicate", "The server will return 304", "TLS will reject the retry"]}
          answer={1}
          explanation="POST is not idempotent. The first request may have succeeded with the response lost, so a blind retry can double-charge. Payment APIs accept an Idempotency-Key header and replay the stored result for a repeated key."
        />
      </Section>

      <Section id="state" title="Statelessness, cookies and REST conventions" eyebrow="Core">
        <p>
          HTTP is <b>stateless</b>: each request must carry everything the server needs, and the server keeps no memory of earlier requests on the protocol level. That is why servers
          scale horizontally behind a load balancer. Applications add state on top: a server sets a session id with <code>Set-Cookie</code>, the browser replays it in a{" "}
          <code>Cookie</code> header on every later request to that site, or an API client sends a signed token in <code>Authorization: Bearer ...</code>. Mark session cookies{" "}
          <code>HttpOnly</code> (not readable by JavaScript), <code>Secure</code> (HTTPS only) and <code>SameSite</code> (limits cross-site sending, mitigating CSRF).
        </p>
        <CompareTable
          caption="Typical REST conventions (nouns in URLs, verbs as methods)"
          head={["Request", "Meaning", "Success code"]}
          rows={[
            [<code key="1">GET /users</code>, "List users (supports ?page=, ?limit=)", "200"],
            [<code key="2">GET /users/42</code>, "Fetch one", "200, or 404 if missing"],
            [<code key="3">POST /users</code>, "Create; server picks the id", "201 + Location header"],
            [<code key="4">PUT /users/42</code>, "Replace entirely", "200 or 204"],
            [<code key="5">PATCH /users/42</code>, "Change some fields", "200 or 204"],
            [<code key="6">DELETE /users/42</code>, "Remove", "204"],
          ]}
        />
        <Callout kind="pitfall" title="401 vs 403, 301 vs 302">
          401 means &quot;I do not know who you are&quot; (authenticate), 403 means &quot;I know who you are and the answer is no&quot;. 301/308 are permanent redirects, 302/307 temporary; 307 and 308 keep
          the method and body, while old clients may turn a POST into a GET after 301/302.
        </Callout>
        <CacheFlow />
      </Section>

      <Section id="tls" title="What HTTPS protects, and how TLS 1.3 does it" eyebrow="Core">
        <p>
          TLS gives three guarantees: <b>confidentiality</b> (nobody on the path can read the data), <b>integrity</b> (any modification is detected) and <b>authentication</b> (you are
          really talking to the owner of the domain). It does <b>not</b> hide the destination IP address or, normally, the hostname in the SNI field, the request sizes and timing, and it does nothing about a
          malicious or compromised server, malware on your device, or bugs in the application.
        </p>
        <p>
          The two kinds of cryptography play different roles. <b>Asymmetric</b> crypto (ephemeral Diffie-Hellman for key agreement, RSA/ECDSA signatures for identity) is slow but lets two strangers
          agree on a secret in public. <b>Symmetric</b> crypto (AES-GCM, ChaCha20-Poly1305) is fast and encrypts the actual data using the agreed key. Using an ephemeral key per
          connection gives <b>forward secrecy</b>: stealing the server&apos;s long-term key later does not decrypt recorded traffic.
        </p>
        <TlsHandshake />
        <CompareTable
          head={["", "Asymmetric", "Symmetric"]}
          rows={[
            ["Keys", "Public/private pair", "One shared secret"],
            ["Speed", "Slow (about 1000x)", "Very fast, hardware accelerated"],
            ["Role in TLS", "Key exchange and signatures (identity)", "Encrypt and authenticate all application data"],
            ["Examples", "X25519, ECDSA, RSA", "AES-128-GCM, ChaCha20-Poly1305"],
          ]}
        />
        <QuickCheck
          question="Why is the TLS handshake not simply 'client encrypts a secret with the server's public key'?"
          options={["Public keys cannot encrypt anything", "Static RSA key transport has no forward secrecy: one leaked server key decrypts all recorded sessions; ephemeral Diffie-Hellman fixes that", "It is slower than Diffie-Hellman for every size", "Browsers do not know public keys"]}
          answer={1}
          explanation="TLS 1.3 removed static RSA key exchange. Each connection uses fresh ephemeral (EC)DH values, and the long-term key is used only to sign the transcript, so past traffic stays safe if the key is later stolen."
        />
        <CertChain />
        <Callout kind="note" title="Authentication needs a trust anchor">
          Diffie-Hellman alone is vulnerable to a man in the middle who negotiates one key with you and another with the server. The certificate (signed by a CA you already trust) binds the
          server&apos;s public key to its hostname, and the CertificateVerify signature proves it holds the private key. The trust store is the one thing that must arrive out of band.
        </Callout>
      </Section>

      <Section id="versions" title="HTTP/1.1, HTTP/2 and HTTP/3" eyebrow="Advanced">
        <p>
          The semantics (methods, status codes, headers) stayed the same; what changed is how messages are put on the wire. <b>HTTP/1.1</b> allows one outstanding request per connection, so
          browsers open about six connections per host and still suffer head-of-line blocking at the application layer. <b>HTTP/2</b> (binary framing, header compression with HPACK) multiplexes many
          streams over one TCP connection, but TCP delivers one ordered byte stream, so a single lost packet stalls every stream. <b>HTTP/3</b> runs over <b>QUIC</b> (UDP, with TLS 1.3 built in), where loss
          recovery is per stream, setup takes 1 RTT (0-RTT on resume) and connections survive IP changes such as Wi-Fi to cellular.
        </p>
        <HttpVersions />
        <CompareTable
          head={["", "HTTP/1.1", "HTTP/2", "HTTP/3"]}
          rows={[
            ["Transport", "TCP", "TCP", "QUIC over UDP"],
            ["Concurrency", "~6 connections, 1 request each", "Many streams, 1 connection", "Many streams, 1 connection"],
            ["HOL blocking", "Per connection (app level)", "TCP level on loss", "Only within a stream"],
            ["Setup (TCP+TLS 1.3)", "2 RTT", "2 RTT", "1 RTT"],
            ["Wire format", "Text", "Binary, HPACK", "Binary, QPACK"],
          ]}
        />
      </Section>

      <Section id="code" title="In Python" eyebrow="Practice">
        <p>
          In data work you meet HTTP through <code>requests</code> or <code>httpx</code>. Set a timeout (the default is none), reuse a Session for connection pooling, and only retry methods that are safe to repeat.
        </p>
        <CodeBlock
          lang="python"
          title="requests with timeout, retries and caching"
          code={`import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

retry = Retry(
    total=3,
    backoff_factor=0.5,                       # 0.5s, 1s, 2s ...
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
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Review">
        <KeyIdeas
          items={[
            { title: "Request / response", body: "Method + URL + headers + body in; status + headers + body out. Stateless: state lives in cookies or tokens." },
            { title: "Status families", body: "2xx success, 3xx redirect or cached (304), 4xx client's fault (401 authenticate, 403 forbidden, 429 slow down), 5xx server's fault." },
            { title: "Safe and idempotent", body: "GET is safe. GET, PUT, DELETE are idempotent. POST and (generally) PATCH are not, so retry them only with an idempotency key." },
            { title: "TLS roles", body: "Asymmetric for key exchange and identity, symmetric for bulk data. Ephemeral keys give forward secrecy. TLS 1.3 needs 1 RTT, 0-RTT on resume (replayable)." },
            { title: "HTTP versions", body: "1.1 queues per connection, 2 multiplexes but TCP loss stalls all streams, 3 uses QUIC so loss only hurts its own stream." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "What is the difference between 401 and 403?", a: "401 means the request lacks valid authentication, so log in and retry. 403 means the server knows who you are and refuses anyway; re-authenticating will not help." },
          { level: "Easy", q: "What do 'safe' and 'idempotent' mean for HTTP methods?", a: "Safe: no server-side state change (GET, HEAD, OPTIONS). Idempotent: N identical requests leave the same server state as one (GET, PUT, DELETE, and the safe ones). POST and PATCH are generally neither, so automatic retries of them can duplicate effects." },
          { level: "Medium", q: "HTTP is stateless, yet websites remember me. How?", a: "The application layer adds state: the server sends Set-Cookie with a session id (or the client holds a JWT) and the client sends it on each request. The server looks up the session. Statelessness at the protocol level is what lets any server behind a load balancer handle any request." },
          { level: "Medium", q: "Walk through what happens in a TLS 1.3 handshake and why it takes one round trip.", a: "ClientHello carries supported ciphers and an ephemeral key share, so the server can reply in one flight with its key share, certificate, signature and Finished (the certificate onward is already encrypted). The client verifies the chain and the signature, sends Finished, and immediately sends application data. Because the key share is guessed and sent up front, there is no separate key-negotiation round trip as in TLS 1.2." },
          { level: "Medium", q: "How does a browser decide to trust a server's certificate?", a: "It builds a chain from the leaf through intermediates to a root in its trust store, checks each signature with the parent's public key, validity dates, hostname against the SAN list, and optionally revocation (OCSP stapling, CRLs). The server then proves possession of the leaf's private key by signing the handshake transcript." },
          { level: "Hard", q: "Why can HTTP/2 be slower than HTTP/1.1 on a lossy network, and how does HTTP/3 fix it?", a: "HTTP/2 puts all streams in one TCP connection. TCP guarantees in-order delivery, so one lost segment blocks delivery of data for every stream behind it until retransmitted, while HTTP/1.1's six connections lose only one. HTTP/3 uses QUIC over UDP, which has independent streams and per-stream ordering, so only the stream with missing data waits. QUIC also merges transport and TLS handshakes and supports connection migration." },
        ]}
      />
    </>
  );
}
