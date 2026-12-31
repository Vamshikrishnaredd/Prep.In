"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { AnimStyles, Chip, PanelTitle, SequenceDiagram, type SeqLane, type SeqMsg } from "./_shared";

// =====================================================================
// 1. Request / response builder
// =====================================================================

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const METHOD_INFO: Record<Method, { safe: boolean; idem: boolean; cacheable: string; body: boolean; use: string }> = {
  GET: { safe: true, idem: true, cacheable: "yes", body: false, use: "Read something. It should change nothing on the server." },
  POST: { safe: false, idem: false, cacheable: "rarely", body: true, use: "Create something new, or start an action. Sending it twice can create two rows." },
  PUT: { safe: false, idem: true, cacheable: "no", body: true, use: "Replace the whole thing at this URL. Sending it twice gives the same result." },
  PATCH: { safe: false, idem: false, cacheable: "no", body: true, use: "Change a part. Twice is the same only for “set x = 5”, not for “add 1 to x”." },
  DELETE: { safe: false, idem: true, cacheable: "no", body: false, use: "Remove it. A second DELETE may answer 404, but the server ends up the same." },
};

type CodeInfo = { text: string; meaning: string; headers: string[]; retry: string };

const CODES: Record<number, CodeInfo> = {
  200: { text: "OK", meaning: "It worked, and the body holds the result.", headers: ["Content-Type: application/json", "Cache-Control: max-age=60"], retry: "Nothing to retry." },
  201: { text: "Created", meaning: "Something new now exists. Location says where.", headers: ["Content-Type: application/json", "Location: /users/43"], retry: "Do not resend a POST blindly: you may create a copy." },
  204: { text: "No Content", meaning: "It worked, and there is nothing to send back (common for DELETE).", headers: [], retry: "Nothing to retry." },
  301: { text: "Moved Permanently", meaning: "This has moved for good. Go to Location and update your links.", headers: ["Location: https://api.example.com/v2/users"], retry: "Follow Location. A POST may turn into a GET." },
  304: { text: "Not Modified", meaning: "Your kept copy is still right, so no body is sent.", headers: ['ETag: "v7-a1b2"', "Cache-Control: max-age=60"], retry: "Use your kept copy." },
  400: { text: "Bad Request", meaning: "The server cannot read or accept the request. The client's fault.", headers: ["Content-Type: application/json"], retry: "Fix the request, then retry." },
  401: { text: "Unauthorized", meaning: "The server does not know who you are: login proof is missing or wrong (the name misleads).", headers: ['WWW-Authenticate: Bearer realm="api"'], retry: "Log in, or get a new token." },
  403: { text: "Forbidden", meaning: "The server will not allow this. The same login again will not help.", headers: ["Content-Type: application/json"], retry: "You need different rights." },
  404: { text: "Not Found", meaning: "Nothing at this URL (or the server hides it on purpose).", headers: ["Content-Type: application/json"], retry: "Check the URL." },
  415: { text: "Unsupported Media Type", meaning: "The body's type (Content-Type) is missing or not accepted here.", headers: ["Accept-Post: application/json"], retry: "Send a correct Content-Type." },
  429: { text: "Too Many Requests", meaning: "Too many requests. Slow down.", headers: ["Retry-After: 30"], retry: "Wait Retry-After seconds. Then wait longer after each failure." },
  500: { text: "Internal Server Error", meaning: "The server crashed or hit a bug. Not your fault.", headers: ["Content-Type: application/json"], retry: "Retry only if the method is idempotent. Wait longer each time." },
  503: { text: "Service Unavailable", meaning: "The server is too busy or closed for repairs.", headers: ["Retry-After: 120"], retry: "Retry later, waiting longer each time." },
};

const CODE_LIST = [200, 201, 204, 301, 304, 400, 401, 403, 404, 415, 429, 500, 503];

function familyColor(code: number): string {
  if (code < 300) return C.green;
  if (code < 400) return C.blue;
  if (code < 500) return C.orange;
  return C.red;
}

function familyName(code: number): string {
  if (code < 300) return "2xx Success";
  if (code < 400) return "3xx Redirection";
  if (code < 500) return "4xx Client error";
  return "5xx Server error";
}

function isValidJson(s: string): boolean {
  try {
    JSON.parse(s);
    return true;
  } catch {
    return false;
  }
}

function responseBody(code: number, method: Method): string {
  switch (code) {
    case 200:
      return method === "GET" ? '{"id":42,"name":"Ada","role":"admin"}' : '{"updated":true}';
    case 201:
      return '{"id":43,"name":"Ada"}';
    case 400:
      return '{"error":"malformed JSON body"}';
    case 401:
      return '{"error":"missing or invalid token"}';
    case 403:
      return '{"error":"admin role required"}';
    case 404:
      return '{"error":"no such user"}';
    case 415:
      return '{"error":"expected application/json"}';
    case 429:
      return '{"error":"rate limit exceeded"}';
    case 500:
      return '{"error":"unexpected failure"}';
    case 503:
      return '{"error":"try again later"}';
    default:
      return "";
  }
}

function MsgBox({ lines, accent }: { lines: string[]; accent: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 font-mono text-[11.5px] leading-[1.55] text-zinc-800">
      {lines.map((l, i) => (
        <div key={i} className={i === 0 ? "font-bold" : ""} style={i === 0 ? { color: accent } : undefined}>
          {l === "" ? " " : l}
        </div>
      ))}
    </pre>
  );
}

/** Content-Length counts bytes, not characters: “é” is 2 bytes in UTF-8. */
const byteLength = (text: string) => new TextEncoder().encode(text).length;

export function HttpBuilder() {
  const [method, setMethod] = useState<Method>("GET");
  const [path, setPath] = useState("/users/42");
  const [accept, setAccept] = useState(true);
  const [ctype, setCtype] = useState(true);
  const [auth, setAuth] = useState(true);
  const [cacheCtl, setCacheCtl] = useState(false);
  const [cookie, setCookie] = useState(false);
  const [body, setBody] = useState('{"name":"Ada","role":"admin"}');
  const [forced, setForced] = useState<number | null>(null);

  const info = METHOD_INFO[method];
  const hasBody = info.body && body.trim() !== "";

  const reqLines = useMemo(() => {
    const l = [`${method} ${path} HTTP/1.1`, "Host: api.example.com"];
    if (accept) l.push("Accept: application/json");
    if (hasBody && ctype) l.push("Content-Type: application/json");
    if (hasBody) l.push(`Content-Length: ${byteLength(body)}`);
    if (auth) l.push("Authorization: Bearer eyJhbGciOi...");
    if (cacheCtl) l.push("Cache-Control: no-cache");
    if (cookie) l.push("Cookie: session=abc123");
    if (hasBody) {
      l.push("");
      l.push(body);
    }
    return l;
  }, [method, path, accept, ctype, auth, cacheCtl, cookie, hasBody, body]);

  const warnings: string[] = [];
  if (hasBody && !ctype) warnings.push("Body without Content-Type: the server cannot know how to read it.");
  if (hasBody && ctype && !isValidJson(body)) warnings.push("Content-Type says JSON but the body is not valid JSON.");
  if (!auth && method !== "GET") warnings.push("A change without Authorization is usually refused.");
  if (!info.body && body.trim() !== "") warnings.push(`${method} normally has no body, so the body box is ignored here.`);

  let auto = 200;
  if (hasBody && !ctype) auto = 415;
  else if (hasBody && !isValidJson(body)) auto = 400;
  else if (!auth && method !== "GET") auto = 401;
  else if (method === "POST") auto = 201;
  else if (method === "DELETE") auto = 204;
  const code = forced ?? auto;
  const ci = CODES[code];
  const rb = responseBody(code, method);
  const resLines = [`HTTP/1.1 ${code} ${ci.text}`, ...ci.headers];
  if (rb) resLines.push(`Content-Length: ${byteLength(rb)}`);
  resLines.push("");
  if (rb) resLines.push(rb);
  const col = familyColor(code);

  return (
    <Figure
      title="Build a request, read the response"
      caption="HTTP/1.1 sends this as plain text. HTTP/2 and 3 send the same fields as binary. Keep Auto to see the server react to mistakes, or pick a status code."
      controls={
        <div className="space-y-3">
          <Segmented<Method> label="Method" options={(Object.keys(METHOD_INFO) as Method[]).map((m) => ({ value: m, label: m }))} value={method} onChange={setMethod} />
          <Segmented label="Path" options={[{ value: "/users", label: "/users" }, { value: "/users/42", label: "/users/42" }, { value: "/search?q=tls", label: "/search?q=tls" }]} value={path} onChange={setPath} />
          <ControlGrid cols={3}>
            <Toggle label="Accept: json" checked={accept} onChange={setAccept} />
            <Toggle label="Content-Type: json" checked={ctype} onChange={setCtype} />
            <Toggle label="Authorization" checked={auth} onChange={setAuth} />
            <Toggle label="Cache-Control: no-cache" checked={cacheCtl} onChange={setCacheCtl} />
            <Toggle label="Cookie" checked={cookie} onChange={setCookie} />
          </ControlGrid>
          <label className="block text-xs font-semibold text-zinc-600">
            Body {info.body ? "" : "(not used for " + method + ")"}
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              disabled={!info.body}
              rows={2}
              spellCheck={false}
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white p-2 font-mono text-[12px] text-zinc-800 disabled:bg-zinc-100 disabled:text-zinc-400"
            />
          </label>
          <div>
            <div className="mb-1 text-xs font-semibold text-zinc-600">Server answers with</div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setForced(null)} className={`rounded-md border px-2 py-1 font-mono text-[11.5px] font-semibold ${forced === null ? "border-zinc-800 bg-zinc-800 text-white" : "border-zinc-300 bg-white text-zinc-600"}`}>
                Auto ({auto})
              </button>
              {CODE_LIST.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForced(c)}
                  className="rounded-md border px-2 py-1 font-mono text-[11.5px] font-semibold"
                  style={forced === c ? { backgroundColor: familyColor(c), color: "#fff", borderColor: familyColor(c) } : { backgroundColor: "#fff", color: familyColor(c), borderColor: `${familyColor(c)}66` }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Chip color={info.safe ? C.green : C.red}>{info.safe ? "safe" : "not safe"}</Chip>
        <Chip color={info.idem ? C.green : C.red}>{info.idem ? "idempotent" : "not idempotent"}</Chip>
        <Chip color={info.cacheable === "yes" ? C.green : C.muted}>cacheable: {info.cacheable}</Chip>
        <span className="text-xs text-zinc-600">{info.use}</span>
      </div>
      {warnings.length > 0 && (
        <ul className="mb-3 space-y-1 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <PanelTitle>Request (client to server)</PanelTitle>
          <MsgBox lines={reqLines} accent={C.blue} />
        </div>
        <div>
          <PanelTitle>Response (server to client)</PanelTitle>
          <MsgBox lines={resLines} accent={col} />
        </div>
      </div>
      <div className="mt-3 rounded-lg border p-2.5 text-sm" style={{ borderColor: `${col}55`, backgroundColor: `${col}0f` }}>
        <Chip color={col} solid>
          {code} {ci.text}
        </Chip>{" "}
        <span className="font-semibold text-zinc-700">{familyName(code)}.</span> <span className="text-zinc-700">{ci.meaning}</span>
        <div className="mt-1 text-xs text-zinc-600">
          <b>Retry advice:</b> {ci.retry}
        </div>
      </div>
    </Figure>
  );
}

// =====================================================================
// 2. TLS 1.3 handshake + eavesdropper
// =====================================================================

type Wire = { readable: boolean; shows: string; hides: string };
type TlsStep = { msg: SeqMsg; wire: Wire; narration: string };

const TLS_LANES: SeqLane[] = [
  { id: "c", label: "Client", sub: "browser", color: C.blue },
  { id: "s", label: "Server", sub: "example.com", color: C.orange },
];

const HEX = "17 03 03 02 1a 8f 3c e1 7b 09 d4 52 ...";

const TLS_FULL: TlsStep[] = [
  {
    msg: { from: "c", to: "s", label: "ClientHello + key_share", color: C.blue, leftState: "one-time key a" },
    wire: { readable: true, shows: "TLS version, the lock types offered, the client's public number, the site name (SNI = example.com), HTTP versions spoken (ALPN: h2, http/1.1).", hides: "Nothing yet: this message is open. (The site name shows unless Encrypted Client Hello is used.)" },
    narration: "The client sends its TLS version, the lock types it knows, and its public number g^a (key_share; like your 8). Sending it in the first message lets TLS 1.3 finish in 1 round trip instead of 2.",
  },
  {
    msg: { from: "s", to: "c", label: "ServerHello + key_share", color: C.orange, leftState: "knows g^ab", rightState: "knows g^ab" },
    wire: { readable: true, shows: "The chosen lock type (e.g. TLS_AES_128_GCM_SHA256) and the server's public number.", hides: "The shared secret g^ab. It is never sent. A listener with both public numbers cannot work it out." },
    narration: "The server picks a lock type and sends its public number g^b (like the 6). Now both sides work out the same secret g^ab and make keys from it. From here on everything is locked, even the certificate (new in TLS 1.3).",
  },
  {
    msg: { from: "s", to: "c", label: "{Certificate, CertVerify, Finished}", locked: true, color: C.orange },
    wire: { readable: false, shows: HEX, hides: "The certificate chain, the server's signature over the messages so far, and a check value. All look like random bytes." },
    narration: "Locked: the server's certificates, a signature that proves it holds the private key (CertificateVerify), and Finished. Finished is a check value over all messages, so changes to the two open ones are caught.",
  },
  {
    msg: { from: "c", to: "s", label: "{Finished}", locked: true, color: C.blue, leftState: "chain verified" },
    wire: { readable: false, shows: HEX, hides: "The client's check value, sent only after it checked the certificates (see the chain figure below)." },
    narration: "The client checks the certificates, the site name, the dates and the signature. Then it sends its own Finished. Both sides make the keys for the data. Cost so far: 1 round trip.",
  },
  {
    msg: { from: "c", to: "s", label: "{GET /account + Cookie}", locked: true, color: C.blue, leftState: "1-RTT done" },
    wire: { readable: false, shows: HEX, hides: "Method, path, headers, cookies, Authorization, body. Still visible: IP addresses, ports, sizes and timing." },
    narration: "The HTTP request goes right after Finished, so data leaves after 1 round trip (plus the TCP handshake; QUIC joins the two). Each piece is locked so that changes are noticed (AES-GCM or ChaCha20-Poly1305).",
  },
  {
    msg: { from: "s", to: "c", label: "{200 OK + body}", locked: true, color: C.orange },
    wire: { readable: false, shows: HEX, hides: "Status code, headers, page contents, Set-Cookie." },
    narration: "The answer is locked too. The data uses the fast shared-key locks. The slow public-key work happened only in the handshake.",
  },
];

const TLS_RESUME: TlsStep[] = [
  {
    msg: { from: "c", to: "s", label: "ClientHello + PSK ticket + early_data", color: C.blue, leftState: "has ticket" },
    wire: { readable: true, shows: "The same hello fields as before, plus a ticket label and an early_data mark.", hides: "The saved key itself." },
    narration: "On a repeat visit the client holds a ticket with a saved key (PSK, pre-shared key) from last time. It can start locking data at once.",
  },
  {
    msg: { from: "c", to: "s", label: "{GET /feed} 0-RTT early data", locked: true, color: C.violet },
    wire: { readable: false, shows: HEX, hides: "The request, already locked with a key made from the saved key, with no extra round trip." },
    narration: "0-RTT: the request travels with the first message. The risk: an attacker can record it and send it again (a replay). Servers should accept 0-RTT only for requests that are safe to repeat, such as GET, never for payments.",
  },
  {
    msg: { from: "s", to: "c", label: "ServerHello: ticket accepted", color: C.orange },
    wire: { readable: true, shows: "The chosen lock type, a yes to the ticket, and the server's fresh public number.", hides: "The keys. They are never sent." },
    narration: "This message is open, like every ServerHello. The server accepts the saved key and adds a fresh key exchange, so later data has forward secrecy.",
  },
  {
    msg: { from: "s", to: "c", label: "{Finished}", locked: true, color: C.orange, leftState: "early data OK" },
    wire: { readable: false, shows: HEX, hides: "The server's check value. No certificate is sent: the saved key already shows who the server is." },
    narration: "Locked: the server finishes. No certificates are sent, which saves bytes and time.",
  },
  {
    msg: { from: "c", to: "s", label: "{EndOfEarlyData, Finished}", locked: true, color: C.blue },
    wire: { readable: false, shows: HEX, hides: "The last check value of the handshake." },
    narration: "The client confirms. Later requests use new keys and cannot be replayed.",
  },
  {
    msg: { from: "s", to: "c", label: "{200 OK + body}", locked: true, color: C.orange, leftState: "0 extra RTT" },
    wire: { readable: false, shows: HEX, hides: "The whole response." },
    narration: "The answer arrives about 1 round trip after the request left, like plain HTTP without TLS. The TLS waiting is gone.",
  },
];

const PLAIN_HTTP = ["GET /account HTTP/1.1", "Host: example.com", "Cookie: session=abc123", "Authorization: Bearer eyJhbGciOi..."];

export function TlsHandshake() {
  const [resume, setResume] = useState(false);
  const steps = resume ? TLS_RESUME : TLS_FULL;
  const st = useStepper(steps.length, { interval: 1600 });
  const shown = st.i + 1;
  const messages = steps.map((s) => s.msg);
  const cur = steps[st.i];
  const lastApp = st.i >= steps.length - 2;

  return (
    <Figure
      title="TLS 1.3 handshake, and what a wire-tapper sees"
      caption="Step through the messages. Padlocks mark locked ones. The listener panel shows what someone on the same Wi-Fi can read in each message."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <StepControls stepper={st} />
          <Toggle
            label="Resumed session with 0-RTT"
            checked={resume}
            onChange={(v) => {
              setResume(v);
              st.reset();
            }}
          />
        </div>
      }
    >
      <AnimStyles />
      <SequenceDiagram lanes={TLS_LANES} messages={messages} shown={shown} ariaLabel={resume ? "TLS 1.3 resumption with 0-RTT early data" : "TLS 1.3 full handshake in one round trip"} />
      <Narration>{cur.narration}</Narration>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 p-2.5">
          <PanelTitle>The listener sees in this message</PanelTitle>
          <div className={`rounded-md p-2 font-mono text-[11.5px] ${cur.wire.readable ? "bg-amber-50 text-amber-900" : "bg-zinc-100 text-zinc-500"}`}>{cur.wire.shows}</div>
          <div className="mt-2 text-xs text-zinc-600">
            <b>Hidden:</b> {cur.wire.hides}
          </div>
        </div>
        <div className="rounded-lg border border-zinc-200 p-2.5">
          <PanelTitle>Same request, two wires</PanelTitle>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <Chip color={C.red}>http://</Chip>
              <div className="mt-1 rounded-md bg-red-50 p-1.5 font-mono leading-snug text-red-900">
                {PLAIN_HTTP.map((l) => (
                  <div key={l} className="break-all">
                    {l}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <Chip color={C.green}>https://</Chip>
              <div className="mt-1 rounded-md bg-zinc-100 p-1.5 font-mono leading-snug text-zinc-500">
                {lastApp || st.i >= 1 ? (
                  <>
                    <div>{HEX}</div>
                    <div className="mt-1 text-amber-800">visible: IP, port, SNI, sizes, timing</div>
                  </>
                ) : (
                  <div>(handshake not finished)</div>
                )}
              </div>
            </div>
          </div>
          <div className="mt-2 text-xs text-zinc-600">Locking hides the content, not the fact that you talked to this server.</div>
        </div>
      </div>
    </Figure>
  );
}

// =====================================================================
// 3. Certificate chain verification
// =====================================================================

type CertScenario = "ok" | "host" | "expired" | "forged" | "selfsigned";

const CERT_SCENARIOS: { value: CertScenario; label: string }[] = [
  { value: "ok", label: "Valid" },
  { value: "host", label: "Wrong hostname" },
  { value: "expired", label: "Expired leaf" },
  { value: "forged", label: "Forged (MITM)" },
  { value: "selfsigned", label: "Self-signed" },
];

type CertCheck = { label: string; ok: boolean; fail: string };

function certChecks(s: CertScenario): CertCheck[] {
  return [
    { label: "The name example.com is on the leaf card (SAN list)", ok: s !== "host", fail: "Certificate is for other-site.com" },
    { label: "The leaf is in date today", ok: s !== "expired", fail: "The end date (notAfter) has passed" },
    { label: "The leaf's signature matches the intermediate's public key", ok: s !== "forged" && s !== "selfsigned", fail: s === "selfsigned" ? "No issuer: it signed itself" : "The signature does not match: an attacker changed or made this certificate" },
    { label: "The intermediate's signature matches the root's public key", ok: s !== "selfsigned", fail: "No intermediate or root to link to" },
    { label: "The root CA is on the device's trusted list", ok: s !== "selfsigned", fail: "Issuer is not a trusted CA" },
  ];
}

const ERRORS: Record<CertScenario, string> = {
  ok: "Connection proceeds. The padlock appears.",
  host: "NET::ERR_CERT_COMMON_NAME_INVALID: the certificate is real but belongs to someone else.",
  expired: "NET::ERR_CERT_DATE_INVALID: certificates end on a date, so stolen keys stop working (Let's Encrypt: 90 days).",
  forged: "NET::ERR_CERT_AUTHORITY_INVALID or a bad signature: nobody can fake the signer's mark without its private key.",
  selfsigned: "NET::ERR_CERT_AUTHORITY_INVALID: anyone can sign their own certificate, so nothing proves who you are talking to.",
};

export function CertChain() {
  const [sc, setSc] = useState<CertScenario>("ok");
  const checks = certChecks(sc);
  const allOk = checks.every((c) => c.ok);
  const certs = [
    { name: "Leaf", cn: sc === "host" ? "other-site.com" : "example.com", by: sc === "selfsigned" ? "example.com (itself)" : "Example Intermediate CA R1", note: "holds the server's public key", color: C.blue },
    { name: "Intermediate", cn: "Example Intermediate CA R1", by: "Example Root CA", note: "does the daily signing, can be cancelled", color: C.violet },
    { name: "Root", cn: "Example Root CA", by: "itself", note: "comes with your system or browser", color: C.green },
  ];
  const shown = sc === "selfsigned" ? certs.slice(0, 1) : certs;

  return (
    <Figure title="Verify the certificate chain" caption="Pick a fault and watch which check fails. The browser needs all checks to pass. The root is trusted only because it was already installed.">
      <div className="mb-3">
        <Segmented<CertScenario> options={CERT_SCENARIOS} value={sc} onChange={setSc} size="sm" />
      </div>
      <div className="grid gap-3 md:grid-cols-[1fr_1.2fr]">
        <div className="space-y-1.5">
          {shown.map((c, i) => (
            <div key={c.name}>
              <div className="rounded-lg border p-2 text-xs" style={{ borderColor: `${c.color}66`, backgroundColor: `${c.color}0f` }}>
                <div className="flex items-center justify-between">
                  <b style={{ color: c.color }}>{c.name} certificate</b>
                  {sc === "expired" && i === 0 && <Chip color={C.red}>expired</Chip>}
                  {sc === "forged" && i === 0 && <Chip color={C.red}>bad signature</Chip>}
                </div>
                <div className="font-mono text-[11px] text-zinc-800">Subject: {c.cn}</div>
                <div className="font-mono text-[11px] text-zinc-600">Signed by: {c.by}</div>
                <div className="text-[11px] text-zinc-500">{c.note}</div>
              </div>
              {i < shown.length - 1 && <div className="py-0.5 text-center text-[11px] text-zinc-400">signed by ↓ (verified with the parent&apos;s public key)</div>}
            </div>
          ))}
        </div>
        <div>
          <PanelTitle>Browser checks</PanelTitle>
          <ul className="space-y-1.5">
            {checks.map((c) => (
              <li key={c.label} className="flex gap-2 text-xs">
                <span className="mt-px font-mono font-bold" style={{ color: c.ok ? C.green : C.red }}>
                  {c.ok ? "PASS" : "FAIL"}
                </span>
                <span className="text-zinc-700">
                  {c.label}
                  {!c.ok && <span className="block text-red-700">{c.fail}</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded-lg border p-2 text-xs" style={{ borderColor: `${allOk ? C.green : C.red}66`, backgroundColor: `${allOk ? C.green : C.red}10` }}>
            <b>{allOk ? "Trusted." : "Connection refused."}</b> {ERRORS[sc]}
          </div>
        </div>
      </div>
    </Figure>
  );
}

// =====================================================================
// 4. HTTP/1.1 vs HTTP/2 vs HTTP/3 waterfall
// =====================================================================

type Proto = "h1" | "h2" | "h3";
type Res = { name: string; work: number; color: string };

const RES: Res[] = [
  { name: "index.html", work: 15, color: C.blue },
  { name: "app.css", work: 12, color: C.violet },
  { name: "vendor.js", work: 30, color: C.yellow },
  { name: "app.js", work: 20, color: C.yellow },
  { name: "font.woff2", work: 25, color: C.magenta },
  { name: "hero.jpg", work: 70, color: C.aqua },
  { name: "img1.jpg", work: 20, color: C.aqua },
  { name: "img2.jpg", work: 18, color: C.aqua },
  { name: "img3.jpg", work: 15, color: C.aqua },
  { name: "img4.jpg", work: 12, color: C.aqua },
  { name: "icons.svg", work: 10, color: C.green },
  { name: "api.json", work: 8, color: C.orange },
];

const RTT = 40;
const STALL = 100;
const T_LOSS = 170;

type Row = { conn: number; start: number; head: number; end: number; stallFrom: number; stallTo: number };
type Sim = { rows: Row[]; setup: number; total: number; conns: number; extraReady: number };

function simulate(proto: Proto, loss: boolean): Sim {
  const n = RES.length;
  const S = proto === "h3" ? RTT : 2 * RTT; // TCP + TLS 1.3 = 2 RTT, QUIC = 1 RTT
  const phase = new Array<number>(n).fill(0); // 0 idle, 1 waiting, 2 receiving, 3 done
  const waitLeft = new Array<number>(n).fill(0);
  const workLeft = RES.map((r) => r.work);
  const stallUntil = new Array<number>(n).fill(0);
  const rows: Row[] = RES.map(() => ({ conn: 0, start: -1, head: -1, end: -1, stallFrom: -1, stallTo: -1 }));
  const nConn = proto === "h1" ? 6 : 1;
  const connReady = new Array<number>(nConn).fill(Infinity);
  const connBusy = new Array<number>(nConn).fill(-1);
  connReady[0] = S;
  let next = 0;
  let globalStall = 0;
  let lossPending = loss;
  let extraReady = 0;

  const startRes = (i: number, t: number, c: number) => {
    phase[i] = 1;
    waitLeft[i] = RTT;
    rows[i].start = t;
    rows[i].conn = c;
  };

  for (let t = 0; t < 6000; t++) {
    if (phase.every((p) => p === 3)) break;
    // dispatch
    if (proto === "h1") {
      for (let c = 0; c < nConn; c++) {
        if (connBusy[c] === -1 && connReady[c] <= t && next < n && (next === 0 || phase[0] === 3)) {
          startRes(next, t, c);
          connBusy[c] = next;
          next++;
        }
      }
    } else {
      if (next === 0 && t >= S) {
        startRes(0, t, 0);
        next = 1;
      } else if (next === 1 && phase[0] === 3) {
        for (let i = 1; i < n; i++) startRes(i, t, i);
        next = n;
      }
    }
    // packet loss strikes the receiving stream with the most data left
    if (lossPending && t >= T_LOSS) {
      let victim = -1;
      for (let i = 0; i < n; i++) if (phase[i] === 2 && (victim < 0 || workLeft[i] > workLeft[victim])) victim = i;
      if (victim >= 0) {
        lossPending = false;
        if (proto === "h2") globalStall = t + STALL;
        else stallUntil[victim] = t + STALL;
      }
    }
    const stalled = (i: number) => t < stallUntil[i] || (proto === "h2" && t < globalStall);
    const recv: number[] = [];
    for (let i = 0; i < n; i++) if (phase[i] === 2 && !stalled(i)) recv.push(i);
    for (let i = 0; i < n; i++) {
      if ((phase[i] === 1 || phase[i] === 2) && stalled(i)) {
        if (rows[i].stallFrom < 0) rows[i].stallFrom = t;
        rows[i].stallTo = t + 1;
      }
    }
    for (let i = 0; i < n; i++) {
      if (phase[i] === 1 && !stalled(i)) {
        waitLeft[i] -= 1;
        if (waitLeft[i] <= 0) {
          phase[i] = 2;
          rows[i].head = t + 1;
          if (i === 0 && proto === "h1") {
            for (let c = 1; c < nConn; c++) connReady[c] = t + 1 + S;
            extraReady = t + 1 + S;
          }
        }
      }
    }
    const share = recv.length > 0 ? 1 / recv.length : 0;
    for (const i of recv) {
      workLeft[i] -= share;
      if (workLeft[i] <= 1e-9) {
        phase[i] = 3;
        rows[i].end = t + 1;
        if (proto === "h1") connBusy[rows[i].conn] = -1;
      }
    }
  }
  const total = Math.max(...rows.map((r) => r.end));
  return { rows, setup: S, total, conns: proto === "h1" ? 6 : 1, extraReady };
}

const PROTOS: { id: Proto; name: string; sub: string; color: string }[] = [
  { id: "h1", name: "HTTP/1.1", sub: "6 TCP connections, 1 request at a time on each", color: C.red },
  { id: "h2", name: "HTTP/2", sub: "1 TCP connection, many streams", color: C.orange },
  { id: "h3", name: "HTTP/3", sub: "QUIC over UDP, each stream on its own", color: C.green },
];

function Waterfall({ sim, proto, scale, cursor }: { sim: Sim; proto: Proto; scale: number; cursor: number }) {
  const pct = (v: number) => `${((v / scale) * 100).toFixed(2)}%`;
  const seg = (a: number, b: number, bg: string, extra?: string) => {
    const hi = Math.min(b, cursor);
    if (hi <= a) return null;
    return <div className={`absolute top-0 h-full ${extra ?? ""}`} style={{ left: pct(a), width: pct(hi - a), backgroundColor: bg }} />;
  };
  return (
    <div className="relative space-y-px">
      <div className="pointer-events-none absolute inset-y-0 w-px bg-zinc-800" style={{ left: `calc(84px + (100% - 128px) * ${(Math.min(cursor, scale) / scale).toFixed(4)})` }} />
      <div className="flex items-center gap-2">
        <div className="w-[76px] shrink-0 text-right font-mono text-[10px] text-zinc-500">TCP/TLS setup</div>
        <div className="relative h-3 flex-1 rounded-sm bg-zinc-50">
          {seg(0, sim.setup, "#fcd34d")}
          {proto === "h1" && sim.extraReady > 0 && seg(sim.rows[0].head, sim.extraReady, "#fde68a")}
        </div>
        <div className="w-9 shrink-0" />
      </div>
      {RES.map((r, i) => {
        const row = sim.rows[i];
        return (
          <div key={r.name} className="flex items-center gap-2">
            <div className="w-[76px] shrink-0 truncate text-right font-mono text-[10px] text-zinc-600">{r.name}</div>
            <div className="relative h-3 flex-1 rounded-sm bg-zinc-50">
              {seg(row.start, row.head, "#d4d4d8")}
              {seg(row.head, row.end, r.color)}
              {row.stallFrom >= 0 && seg(row.stallFrom, row.stallTo, "#dc2626", "opacity-70")}
            </div>
            <div className="w-9 shrink-0 font-mono text-[10px] text-zinc-400">{proto === "h1" ? `c${row.conn + 1}` : ""}</div>
          </div>
        );
      })}
    </div>
  );
}

export function HttpVersions() {
  const [loss, setLoss] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);

  const sims = useMemo(() => ({ h1: simulate("h1", loss), h2: simulate("h2", loss), h3: simulate("h3", loss) }), [loss]);
  const maxT = Math.max(sims.h1.total, sims.h2.total, sims.h3.total);
  const scale = Math.ceil(maxT / 50) * 50;
  const running = playing && cursor < scale;
  useAnimationFrame(running, (dt) => setCursor((c) => Math.min(scale, c + dt * 160)));

  return (
    <Figure
      title="Loading one page: HTTP/1.1 vs HTTP/2 vs HTTP/3"
      caption="12 files, 40 ms round trip, one shared line (files that arrive together share its speed). Grey = waiting for the first byte, color = receiving, red = stopped by a lost packet. The HTML must arrive before the other 11 are known."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => {
              if (cursor >= scale) setCursor(0);
              setPlaying((p) => !p);
            }}
            variant="primary"
            size="sm"
          >
            {running ? "Pause" : cursor >= scale ? "Replay" : "Play"}
          </Button>
          <Button
            onClick={() => {
              setPlaying(false);
              setCursor(0);
            }}
            variant="secondary"
            size="sm"
          >
            Reset
          </Button>
          <div className="min-w-[200px] flex-1">
            <Slider label="Time" value={Math.round(cursor)} onChange={(v) => setCursor(v)} min={0} max={scale} step={1} format={(v) => `${v} ms`} />
          </div>
          <Toggle label="One packet is lost at 170 ms" checked={loss} onChange={setLoss} />
        </div>
      }
    >
      <div className="space-y-4">
        {PROTOS.map((p) => (
          <div key={p.id}>
            <div className="mb-1 flex flex-wrap items-baseline gap-2">
              <span className="text-sm font-bold" style={{ color: p.color }}>
                {p.name}
              </span>
              <span className="text-xs text-zinc-500">{p.sub}</span>
              <span className="ml-auto font-mono text-xs font-semibold text-zinc-700">done at {sims[p.id].total} ms</span>
            </div>
            <Waterfall sim={sims[p.id]} proto={p.id} scale={scale} cursor={cursor} />
          </div>
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="HTTP/1.1" value={`${sims.h1.total} ms`} sub="5 extra connections to set up, lines form on each" color={C.red} />
        <Readout label="HTTP/2" value={`${sims.h2.total} ms`} sub={loss ? "TCP stops every stream" : "one connection, no waiting line"} color={C.orange} />
        <Readout label="HTTP/3" value={`${sims.h3.total} ms`} sub={loss ? "only the stream with the loss stops" : "setup takes 1 round trip"} color={C.green} />
      </Readouts>
      <Narration>
        {loss
          ? "With loss: in HTTP/1.1 one of six connections stops for a while. HTTP/2 stops all 11 streams, because TCP delivers in order and waits for the resend (head-of-line blocking). QUIC tracks each stream alone, so the others keep arriving."
          : "Without loss: HTTP/1.1 sets up six connections and takes one request at a time on each (a big hero.jpg keeps its connection busy). HTTP/2 sends everything on one connection. HTTP/3 also saves a round trip at setup."}
      </Narration>
    </Figure>
  );
}

// =====================================================================
// 5. Caching: Cache-Control + ETag
// =====================================================================

type Policy = "max-age" | "no-cache" | "no-store";

export function CacheFlow() {
  const [policy, setPolicy] = useState<Policy>("max-age");
  const [maxAge, setMaxAge] = useState(120);
  const [elapsed, setElapsed] = useState(60);
  const [changed, setChanged] = useState(false);

  const fresh = policy === "max-age" && elapsed < maxAge;
  let outcome: "cache" | "304" | "200";
  if (fresh) outcome = "cache";
  else if (policy === "no-store") outcome = "200";
  else outcome = changed ? "200" : "304";

  const BODY = 48000;
  const bytes = outcome === "cache" ? 0 : outcome === "304" ? 350 : BODY + 400;
  const cc = policy === "max-age" ? `max-age=${maxAge}` : policy;
  const reqLines =
    outcome === "cache"
      ? ["(no request is sent)"]
      : policy === "no-store"
        ? ["GET /app.js HTTP/1.1", "Host: example.com"]
        : ["GET /app.js HTTP/1.1", "Host: example.com", 'If-None-Match: "v7-a1b2"'];
  const resLines =
    outcome === "cache"
      ? ["served from local cache, 0 ms"]
      : outcome === "304"
        ? ["HTTP/1.1 304 Not Modified", 'ETag: "v7-a1b2"', `Cache-Control: ${cc}`]
        : ["HTTP/1.1 200 OK", `ETag: "${changed ? "v8-c3d4" : "v7-a1b2"}"`, `Cache-Control: ${cc}`, "Content-Length: 48000", "", "...48 KB of JavaScript..."];
  const color = outcome === "cache" ? C.green : outcome === "304" ? C.blue : C.orange;

  return (
    <Figure
      title="Cache-Control and ETag: do we even need the network?"
      caption="The first response had the headers shown. Move time forward. Within max-age the browser does not ask at all. After that it asks with If-None-Match, and the server can answer with a tiny 304."
      controls={
        <div className="space-y-3">
          <Segmented<Policy> label="Cache-Control on the first response" options={[{ value: "max-age", label: "max-age" }, { value: "no-cache", label: "no-cache" }, { value: "no-store", label: "no-store" }]} value={policy} onChange={setPolicy} />
          <ControlGrid cols={2}>
            <Slider label="max-age" value={maxAge} onChange={setMaxAge} min={0} max={300} step={10} format={(v) => `${v} s`} disabled={policy !== "max-age"} />
            <Slider label="Time since first fetch" value={elapsed} onChange={setElapsed} min={0} max={600} step={10} format={(v) => `${v} s`} />
          </ControlGrid>
          <Toggle label="File changed on the server" checked={changed} onChange={setChanged} />
        </div>
      }
    >
      <div className="relative mb-3 h-5 rounded bg-zinc-100">
        {policy === "max-age" && <div className="absolute top-0 h-full rounded-l bg-green-200" style={{ width: `${((Math.min(maxAge, 600) / 600) * 100).toFixed(2)}%` }} />}
        <div className="absolute top-0 h-full w-0.5 bg-zinc-900" style={{ left: `${((elapsed / 600) * 100).toFixed(2)}%` }} />
        <div className="absolute inset-x-0 top-5 flex justify-between font-mono text-[10px] text-zinc-500">
          <span>0 s</span>
          <span>300 s</span>
          <span>600 s</span>
        </div>
      </div>
      <div className="mt-7 grid gap-3 md:grid-cols-2">
        <div>
          <PanelTitle>Request</PanelTitle>
          <MsgBox lines={reqLines} accent={C.blue} />
        </div>
        <div>
          <PanelTitle>Response</PanelTitle>
          <MsgBox lines={resLines} accent={color} />
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Outcome" value={outcome === "cache" ? "Fresh hit" : outcome === "304" ? "304 revalidated" : "200 full download"} color={color} />
        <Readout label="Bytes on the wire" value={bytes === 0 ? "0" : bytes.toLocaleString("en-US")} sub="headers + body" color={color} />
        <Readout label="Round trips" value={outcome === "cache" ? "0" : "1"} sub={outcome === "cache" ? "no network at all" : "at least one round trip"} color={color} />
      </Readouts>
      <Narration>
        {outcome === "cache"
          ? "Still fresh: the browser uses its kept copy and asks nobody. The catch: if the file changes now, the user keeps the old one until max-age ends. So build tools put a code made from the content into the file name."
          : outcome === "304"
            ? "Old (or no-cache): the browser checks by sending the ETag back. The server finds that it matches the current version and answers 304 with no body. You pay one round trip, not the download."
            : policy === "no-store"
              ? "no-store means: keep no copy at all (use it for private pages). Every visit is a full download."
              : "The ETag no longer matches, so the server sends the new body and a new ETag with a normal 200."}
      </Narration>
    </Figure>
  );
}
