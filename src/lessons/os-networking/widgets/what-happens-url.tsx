"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { Chip, PanelTitle } from "./_shared";

/* ------------------------------------------------------------------ */
/* 1. Journey stepper                                                   */
/* ------------------------------------------------------------------ */

type NodeId = "br" | "rs" | "root" | "tld" | "auth" | "cdn" | "lb" | "app" | "cache" | "db";

const NODES: { id: NodeId; label: string; sub: string; x: number; y: number; color: string }[] = [
  { id: "br", label: "Browser", sub: "+ OS cache", x: 70, y: 150, color: C.blue },
  { id: "rs", label: "Resolver", sub: "ISP / 1.1.1.1", x: 180, y: 50, color: C.violet },
  { id: "root", label: "Root", sub: ".", x: 350, y: 22, color: C.violet },
  { id: "tld", label: ".com TLD", sub: "gTLD servers", x: 470, y: 22, color: C.violet },
  { id: "auth", label: "Authoritative", sub: "example.com", x: 600, y: 72, color: C.violet },
  { id: "cdn", label: "CDN edge", sub: "TLS ends here", x: 240, y: 150, color: C.orange },
  { id: "lb", label: "Load balancer", sub: "L7 routing", x: 370, y: 150, color: C.aqua },
  { id: "app", label: "App server", sub: "/cart handler", x: 500, y: 150, color: C.green },
  { id: "cache", label: "Cache", sub: "Redis", x: 440, y: 255, color: C.yellow },
  { id: "db", label: "Database", sub: "orders, carts", x: 580, y: 255, color: C.magenta },
];

const EDGES: [NodeId, NodeId][] = [
  ["br", "rs"],
  ["rs", "root"],
  ["rs", "tld"],
  ["rs", "auth"],
  ["br", "cdn"],
  ["cdn", "lb"],
  ["lb", "app"],
  ["app", "cache"],
  ["app", "db"],
];

type Stage = {
  name: string;
  short: string;
  nodes: NodeId[];
  edges: [NodeId, NodeId][];
  cost: string;
  text: string;
  warm: string;
  skipWarm: boolean;
};

const STAGES: Stage[] = [
  {
    name: "Parse the URL",
    short: "URL",
    nodes: ["br"],
    edges: [],
    cost: "0 round trips",
    text: "The browser splits https://shop.example.com/cart into scheme https, host shop.example.com, default port 443, path /cart. It may upgrade to HTTPS via an HSTS list, and it normalises the host (punycode for non-ASCII). If the text is not a valid URL it becomes a search query instead.",
    warm: "Same work on every visit. HSTS means even an http:// typo is rewritten to https:// locally, with no insecure request.",
    skipWarm: false,
  },
  {
    name: "Check local caches",
    short: "Caches",
    nodes: ["br"],
    edges: [],
    cost: "0 round trips",
    text: "Before touching the network the browser checks its HTTP cache for a fresh copy of /cart, its own DNS cache, then asks the OS (hosts file, OS resolver cache). A fresh, cacheable response ends the journey right here.",
    warm: "A fresh Cache-Control: max-age copy of the page would be served instantly. A cart page is usually private or no-store, so we continue.",
    skipWarm: false,
  },
  {
    name: "DNS resolution",
    short: "DNS",
    nodes: ["br", "rs", "root", "tld", "auth"],
    edges: [["br", "rs"], ["rs", "root"], ["rs", "tld"], ["rs", "auth"]],
    cost: "about 0 to 4 queries, 1 resolver RTT when cold",
    text: "The OS asks a recursive resolver. If the resolver has nothing cached it walks the tree iteratively: root says ask .com, the .com TLD says ask example.com's nameserver, the authoritative server answers with an A/AAAA record (often a CNAME to the CDN) and a TTL. The resolver caches every answer for its TTL.",
    warm: "Skipped: the answer is in the browser or OS cache until its TTL expires, so DNS costs about 0 ms.",
    skipWarm: true,
  },
  {
    name: "TCP handshake",
    short: "TCP",
    nodes: ["br", "cdn"],
    edges: [["br", "cdn"]],
    cost: "1 RTT",
    text: "SYN, SYN-ACK, ACK to the CDN edge IP on port 443. The client can send data right after its ACK, so the cost is one round trip before the first byte of anything useful. Anycast routing sends us to a nearby edge.",
    warm: "Skipped if a keep-alive connection (or an HTTP/2 or HTTP/3 connection) to this origin is already open.",
    skipWarm: true,
  },
  {
    name: "TLS handshake",
    short: "TLS",
    nodes: ["br", "cdn"],
    edges: [["br", "cdn"]],
    cost: "1 RTT (TLS 1.3) or 2 RTT (TLS 1.2)",
    text: "ClientHello carries the SNI (shop.example.com), supported ciphers and a key share. The server answers with its certificate chain and key share. The client verifies the chain to a trusted root, the hostname and expiry, then both derive session keys (ECDHE) and everything after is encrypted.",
    warm: "Skipped on a reused connection. A new connection can still resume with a session ticket (TLS 1.3 may even send early data, 0-RTT, for safe requests).",
    skipWarm: true,
  },
  {
    name: "HTTP request to the edge",
    short: "Request",
    nodes: ["br", "cdn", "lb", "app"],
    edges: [["br", "cdn"], ["cdn", "lb"], ["lb", "app"]],
    cost: "1 RTT plus server time",
    text: "GET /cart HTTP/1.1 (or an HTTP/2 stream) with Host, cookies, Accept and so on. The CDN checks its cache. A static asset hits and returns at once. A personalised cart is a miss, so the edge forwards to the origin through a load balancer, which terminates TLS again or passes it on and picks a healthy app instance.",
    warm: "Same: the request itself always costs at least one round trip, so TTFB can never beat one RTT to the edge.",
    skipWarm: false,
  },
  {
    name: "App server, cache and DB",
    short: "Backend",
    nodes: ["app", "cache", "db"],
    edges: [["app", "cache"], ["app", "db"]],
    cost: "server time, usually 10 to 200 ms",
    text: "The app authenticates the session cookie, then looks up the cart. It tries Redis first (sub-millisecond on a hit) and falls back to the database on a miss, then renders HTML or JSON. This is the time-to-first-byte portion you control with caching, indexes and fewer sequential queries.",
    warm: "Same, but the cache is probably warm, so the DB is skipped more often.",
    skipWarm: false,
  },
  {
    name: "Response travels back",
    short: "Response",
    nodes: ["app", "lb", "cdn", "br"],
    edges: [["lb", "app"], ["cdn", "lb"], ["br", "cdn"]],
    cost: "about 0.5 RTT for the first byte",
    text: "Status line and headers come back first (200 OK, Content-Type: text/html, Cache-Control, Set-Cookie), then the body streams in, usually compressed with gzip or Brotli. The first byte arriving is the TTFB milestone; the browser starts parsing before the rest arrives.",
    warm: "Same; conditional requests (If-None-Match) can turn this into a tiny 304 Not Modified.",
    skipWarm: false,
  },
  {
    name: "Parse and render",
    short: "Render",
    nodes: ["br"],
    edges: [],
    cost: "client CPU, not network",
    text: "HTML becomes the DOM, CSS becomes the CSSOM, together they form the render tree. Then layout (geometry), paint, and compositing put pixels on screen. Sync scripts block the parser, CSS blocks rendering, and every img, script or font discovered triggers more requests over the now-warm connection.",
    warm: "Subresources hit the HTTP cache or reuse the open connection, so a repeat visit paints much sooner.",
    skipWarm: false,
  },
];

function NodeBox({ n, active, dim }: { n: (typeof NODES)[number]; active: boolean; dim: boolean }) {
  const w = 104;
  const h = 40;
  return (
    <g opacity={dim ? 0.35 : 1}>
      <rect
        x={n.x - w / 2}
        y={n.y - h / 2}
        width={w}
        height={h}
        rx={9}
        fill={active ? `${n.color}26` : "#ffffff"}
        stroke={active ? n.color : C.faint}
        strokeWidth={active ? 2.5 : 1}
      />
      <text x={n.x} y={n.y - 2} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.ink}>
        {n.label}
      </text>
      <text x={n.x} y={n.y + 12} textAnchor="middle" fontSize={9.5} fill={C.muted}>
        {n.sub}
      </text>
    </g>
  );
}

export function UrlJourney() {
  const st = useStepper(STAGES.length, { interval: 2600 });
  const [warm, setWarm] = useState(false);
  const stage = STAGES[st.i];
  const nodeById = (id: NodeId) => NODES.find((n) => n.id === id)!;
  const skipped = warm && stage.skipWarm;
  return (
    <Figure
      title="Follow one request: https://shop.example.com/cart"
      caption="Step through (or press play). The lit boxes and lines are the machines involved at this stage. Flip to a returning visit to see what caching and connection reuse remove."
      controls={
        <div className="flex flex-wrap items-center gap-4">
          <StepControls stepper={st} />
          <Toggle label="Returning visit (warm caches, open connection)" checked={warm} onChange={setWarm} />
        </div>
      }
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {STAGES.map((s, k) => {
          const isSkip = warm && s.skipWarm;
          return (
            <button
              key={s.short}
              type="button"
              onClick={() => st.set(k)}
              className="rounded-md px-2 py-1 font-mono text-[11.5px] font-semibold"
              style={{
                backgroundColor: k === st.i ? C.blue : k < st.i ? `${C.blue}1a` : "#f4f4f5",
                color: k === st.i ? "#fff" : isSkip ? C.faint : C.text,
                textDecoration: isSkip ? "line-through" : "none",
              }}
            >
              {k + 1}. {s.short}
            </button>
          );
        })}
      </div>
      <svg viewBox="0 0 700 290" role="img" aria-label="Architecture diagram: browser, DNS servers, CDN, load balancer, app server, cache and database" className="w-full">
        {EDGES.map(([a, b]) => {
          const A = nodeById(a);
          const B = nodeById(b);
          const on = stage.edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
          return (
            <line
              key={`${a}-${b}`}
              x1={A.x}
              y1={A.y}
              x2={B.x}
              y2={B.y}
              stroke={on ? (skipped ? C.faint : C.blue) : C.grid}
              strokeWidth={on ? 3 : 1.5}
              strokeDasharray={on && skipped ? "5 4" : undefined}
            />
          );
        })}
        {NODES.map((n) => (
          <NodeBox key={n.id} n={n} active={stage.nodes.includes(n.id) && !skipped} dim={skipped && stage.nodes.includes(n.id)} />
        ))}
      </svg>
      <Readouts cols={2}>
        <Readout label={`Stage ${st.i + 1} of ${STAGES.length}`} value={stage.name} color={C.blue} />
        <Readout label="Network cost" value={skipped ? "skipped" : stage.cost} color={skipped ? C.faint : C.orange} />
      </Readouts>
      <div className="mt-3">
        <Narration>
          <div>{stage.text}</div>
          {warm && (
            <div className="mt-2 text-[13.5px]" style={{ color: C.text }}>
              <Chip color={C.green}>returning visit</Chip> {stage.warm}
            </div>
          )}
        </Narration>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Timing waterfall                                                  */
/* ------------------------------------------------------------------ */

type Opts = { dnsCached: boolean; reuse: boolean; tls13: boolean; cdnHit: boolean; h3: boolean };
type Row = { key: string; label: string; ms: number; color: string; note: string };

const ORIGIN_RTT = 70; // edge to origin round trip (warm backbone connection)
const APP_TIME = 60; // app logic plus cache or DB queries
const EDGE_HIT = 4; // CDN cache lookup

function model(rtt: number, o: Opts): Row[] {
  const dns = o.dnsCached ? 0 : rtt * 0.25 + 3 * rtt * 0.5;
  const quic = o.h3 && !o.reuse;
  const tcp = o.reuse || o.h3 ? 0 : rtt;
  const tls = o.reuse || o.h3 ? 0 : o.tls13 ? rtt : 2 * rtt;
  const req = rtt;
  const wait = o.cdnHit ? EDGE_HIT : ORIGIN_RTT + APP_TIME;
  return [
    { key: "dns", label: "DNS lookup", ms: dns, color: C.violet, note: o.dnsCached ? "cached" : "0.25 RTT to resolver + 3 queries x 0.5 RTT" },
    { key: "tcp", label: "TCP handshake", ms: tcp, color: C.aqua, note: o.reuse ? "connection reused" : o.h3 ? "no TCP, QUIC runs on UDP" : "1 RTT" },
    {
      key: "tls",
      label: quic ? "QUIC + TLS 1.3" : "TLS handshake",
      ms: quic ? rtt : tls,
      color: C.orange,
      note: o.reuse ? "session already encrypted" : quic ? "transport and crypto in one RTT" : o.tls13 ? "TLS 1.3: 1 RTT" : "TLS 1.2: 2 RTT",
    },
    { key: "req", label: "Request to edge", ms: req, color: C.blue, note: "1 RTT: request out, first byte back" },
    { key: "wait", label: o.cdnHit ? "CDN cache hit" : "Edge to origin + app", ms: wait, color: o.cdnHit ? C.green : C.red, note: o.cdnHit ? "served from the edge" : `${ORIGIN_RTT} ms origin RTT + ${APP_TIME} ms app and DB` },
  ].map((r) => (r.key === "tls" && quic ? { ...r, ms: rtt } : r));
}

const sum = (rows: Row[]) => rows.reduce((a, r) => a + r.ms, 0);

export function TtfbWaterfall() {
  const [rtt, setRtt] = useState(60);
  const [o, setO] = useState<Opts>({ dnsCached: false, reuse: false, tls13: true, cdnHit: false, h3: false });
  const rows = model(rtt, o);
  const base = model(rtt, { dnsCached: false, reuse: false, tls13: false, cdnHit: false, h3: false });
  const total = sum(rows);
  const baseTotal = sum(base);
  const trips = rows.slice(0, 4).reduce((a, r) => a + r.ms, 0) / rtt;
  const placed = rows.map((r, k) => ({ ...r, start: rows.slice(0, k).reduce((a, x) => a + x.ms, 0) }));
  const set = (p: Partial<Opts>) => setO((cur) => ({ ...cur, ...p }));
  return (
    <Figure
      title="Time to first byte, piece by piece"
      caption="Drag the round-trip time and flip the optimisations. Each one deletes whole round trips, which is why latency (not bandwidth) dominates small pages. Model: the resolver is near (0.25 RTT), origin is 70 ms behind the edge."
      controls={
        <div className="space-y-3">
          <Slider label="Client to edge round-trip time" value={rtt} onChange={setRtt} min={5} max={300} step={5} format={(v) => `${v} ms`} />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Toggle label="DNS cached" checked={o.dnsCached} onChange={(v) => set({ dnsCached: v })} />
            <Toggle label="Connection reused" checked={o.reuse} onChange={(v) => set({ reuse: v })} />
            <Toggle label="CDN cache hit" checked={o.cdnHit} onChange={(v) => set({ cdnHit: v })} />
            <Toggle label="HTTP/3 (QUIC)" checked={o.h3} onChange={(v) => set({ h3: v })} />
          </div>
          <Segmented
            label="TLS version (TCP only)"
            options={[
              { value: "12", label: "TLS 1.2" },
              { value: "13", label: "TLS 1.3" },
            ]}
            value={o.tls13 || o.h3 ? "13" : "12"}
            onChange={(v) => set({ tls13: v === "13" })}
          />
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="TTFB" value={`${fmt(total, 0)} ms`} color={C.blue} />
        <Readout label="Cold TLS 1.2 baseline" value={`${fmt(baseTotal, 0)} ms`} color={C.faint} />
        <Readout label="Saved" value={`${fmt(baseTotal - total, 0)} ms`} sub={`${fmt(((baseTotal - total) / baseTotal) * 100, 0)}% faster`} color={C.green} />
        <Readout label="Round trips before request" value={fmt(trips - 1, 2)} sub="DNS + TCP + TLS" color={C.orange} />
      </Readouts>
      <div className="mt-3 space-y-1.5">
        {placed.map((r) => (
          <div key={r.key} className="grid grid-cols-[110px_1fr_64px] items-center gap-2 sm:grid-cols-[150px_1fr_72px]">
            <div className="text-[12.5px] font-medium text-zinc-700">{r.label}</div>
            <div className="relative h-6 rounded bg-zinc-100" title={r.note}>
              <div
                className="absolute top-0 h-6 rounded"
                style={{
                  left: `${((r.start / baseTotal) * 100).toFixed(2)}%`,
                  width: `${((r.ms / baseTotal) * 100).toFixed(2)}%`,
                  backgroundColor: r.color,
                }}
              />
            </div>
            <div className="text-right font-mono text-[12px] text-zinc-600">{r.ms === 0 ? "skipped" : `${fmt(r.ms, 0)} ms`}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 text-[12.5px] text-zinc-500">
        Bars share one time axis, so shorter totals leave empty space on the right. Hover a bar for what it models.
        {o.h3 && " HTTP/3 always uses TLS 1.3 inside QUIC."}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. DNS lookup                                                        */
/* ------------------------------------------------------------------ */

type Party = "br" | "rs" | "root" | "tld" | "auth";
type DnsStep = { from: Party; to: Party; ask: string; reply: string; net: boolean };

const PARTIES: { id: Party; label: string; color: string }[] = [
  { id: "br", label: "Browser / OS", color: C.blue },
  { id: "rs", label: "Recursive resolver", color: C.violet },
  { id: "root", label: "Root", color: C.orange },
  { id: "tld", label: ".com TLD", color: C.aqua },
  { id: "auth", label: "Authoritative", color: C.green },
];

const Q = "A? shop.example.com";

const SCENARIOS: Record<string, { label: string; steps: DnsStep[]; note: string }> = {
  cold: {
    label: "Cold (nothing cached)",
    note: "Four hops over the network. Each referral is an NS record plus glue; only the last reply is an answer.",
    steps: [
      { from: "br", to: "rs", ask: Q, reply: "(recursion desired, RD=1)", net: true },
      { from: "rs", to: "root", ask: Q, reply: "Referral: .com NS = a.gtld-servers.net ... (TTL 2 days)", net: true },
      { from: "rs", to: "tld", ask: Q, reply: "Referral: example.com NS = ns1.example.net (TTL 2 days)", net: true },
      { from: "rs", to: "auth", ask: Q, reply: "Answer: 203.0.113.10, TTL 300 s (authoritative, AA=1)", net: true },
      { from: "rs", to: "br", ask: "Final answer", reply: "203.0.113.10, TTL 300 s. Resolver caches it too.", net: true },
    ],
  },
  tld: {
    label: "Resolver knows example.com NS",
    note: "Root and TLD answers live in the resolver cache for days, so most real lookups only reach the authoritative server.",
    steps: [
      { from: "br", to: "rs", ask: Q, reply: "(recursion desired)", net: true },
      { from: "rs", to: "auth", ask: Q, reply: "Answer: 203.0.113.10, TTL 300 s", net: true },
      { from: "rs", to: "br", ask: "Final answer", reply: "203.0.113.10, TTL 300 s", net: true },
    ],
  },
  resolver: {
    label: "Resolver cache hit",
    note: "Another user already asked recently, so the shared resolver answers from memory. One short round trip.",
    steps: [
      { from: "br", to: "rs", ask: Q, reply: "(recursion desired)", net: true },
      { from: "rs", to: "br", ask: "Cached answer", reply: "203.0.113.10, remaining TTL 212 s", net: true },
    ],
  },
  browser: {
    label: "Second visit (browser cache)",
    note: "Zero packets. TTL still above zero, so the browser or OS reuses the address. After 300 s the entry expires and we fall back to a resolver query.",
    steps: [{ from: "br", to: "br", ask: "Local cache lookup", reply: "Hit: 203.0.113.10, remaining TTL 168 s. No network.", net: false }],
  },
};

export function DnsLookup() {
  const [key, setKey] = useState("cold");
  const sc = SCENARIOS[key];
  const st = useStepper(sc.steps.length, { interval: 1800 });
  const cur = sc.steps[Math.min(st.i, sc.steps.length - 1)];
  const hops = sc.steps.filter((s) => s.net).length;
  return (
    <Figure
      title="Resolving shop.example.com"
      caption="Pick a cache state, then step through the queries. The recursive resolver does the legwork on the browser's behalf, asking one level of the hierarchy at a time."
      controls={
        <div className="space-y-3">
          <Segmented
            options={Object.entries(SCENARIOS).map(([value, s]) => ({ value, label: s.label }))}
            value={key}
            onChange={(v) => {
              setKey(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="grid grid-cols-5 gap-1.5 max-sm:flex max-sm:flex-wrap">
        {PARTIES.map((p) => {
          const on = cur.from === p.id || cur.to === p.id;
          return (
            <div
              key={p.id}
              className="rounded-lg px-1 py-2 text-center text-[11.5px] font-semibold leading-tight max-sm:grow max-sm:px-2"
              style={{
                backgroundColor: on ? `${p.color}26` : "#fafafa",
                boxShadow: `inset 0 0 0 ${on ? 2 : 1}px ${on ? p.color : C.grid}`,
                color: on ? C.ink : C.muted,
              }}
            >
              {p.label}
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <PanelTitle>Message log</PanelTitle>
        <ol className="space-y-1.5">
          {sc.steps.map((s, k) => {
            const shown = k <= st.i;
            return (
              <li
                key={k}
                className="rounded-lg px-3 py-2 text-[13px] leading-snug"
                style={{
                  opacity: shown ? 1 : 0.25,
                  backgroundColor: k === st.i ? `${C.blue}14` : "#fafafa",
                  boxShadow: `inset 0 0 0 1px ${k === st.i ? C.blue : C.grid}`,
                }}
              >
                <span className="font-mono text-[12px] font-semibold text-zinc-700">
                  {s.from === s.to ? "Browser" : `${PARTIES.find((p) => p.id === s.from)!.label} to ${PARTIES.find((p) => p.id === s.to)!.label}`}
                </span>
                <span className="text-zinc-500">{`  ${s.ask}`}</span>
                {shown && <div className="mt-0.5 text-zinc-700">{s.reply}</div>}
              </li>
            );
          })}
        </ol>
      </div>
      <Readouts cols={3}>
        <Readout label="Network messages" value={`${hops}`} color={hops === 0 ? C.green : C.orange} />
        <Readout label="Upstream servers asked" value={`${sc.steps.filter((s) => s.to === "root" || s.to === "tld" || s.to === "auth").length}`} color={C.violet} />
        <Readout label="Lookup cost" value={hops === 0 ? "about 0 ms" : hops === 2 ? "1 resolver RTT" : hops === 3 ? "resolver RTT + 1 query" : "resolver RTT + 3 queries"} color={C.blue} />
      </Readouts>
      <div className="mt-3">
        <Narration>{sc.note}</Narration>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Critical rendering path                                           */
/* ------------------------------------------------------------------ */

type Bar = { label: string; start: number; end: number; color: string };

function BarRow({ b, scale }: { b: Bar; scale: number }) {
  return (
    <div className="grid grid-cols-[96px_1fr] items-center gap-2">
      <div className="text-[12px] font-medium text-zinc-700">{b.label}</div>
      <div className="relative h-5 rounded bg-zinc-100">
        {b.end > b.start && (
          <div
            className="absolute top-0 h-5 rounded"
            style={{
              left: `${((b.start / scale) * 100).toFixed(2)}%`,
              width: `${(((b.end - b.start) / scale) * 100).toFixed(2)}%`,
              backgroundColor: b.color,
            }}
          />
        )}
      </div>
    </div>
  );
}

const PARSE = 40; // ms to parse the whole HTML
const HEAD_CHUNK = 20; // ms until the first body content exists
const PAINT = 15; // style + layout + paint

export function RenderPath() {
  const [fcss, setFcss] = useState(150);
  const [fjs, setFjs] = useState(200);
  const [ejs, setEjs] = useState(80);
  const [mode, setMode] = useState("sync");
  const [inline, setInline] = useState(false);

  const cssReady = inline ? 5 : fcss + 10;
  let execStart = 0;
  let parseEnd = PARSE;
  let firstBody = HEAD_CHUNK;
  let dcl = PARSE;
  if (mode === "sync") {
    execStart = Math.max(fjs, cssReady);
    parseEnd = execStart + ejs + PARSE;
    firstBody = execStart + ejs + HEAD_CHUNK;
    dcl = parseEnd;
  } else if (mode === "defer") {
    execStart = Math.max(PARSE, fjs, cssReady);
    dcl = execStart + ejs;
  } else {
    execStart = fjs;
    if (fjs < PARSE) parseEnd = PARSE + ejs;
    if (fjs < HEAD_CHUNK) firstBody = HEAD_CHUNK + ejs;
    dcl = parseEnd;
  }
  const execEnd = execStart + ejs;
  const fp = Math.max(cssReady, firstBody) + PAINT;
  const scale = Math.max(fp, dcl, execEnd, parseEnd, fcss, fjs) * 1.05;
  const bars: Bar[] = [
    { label: "HTML parse", start: 0, end: parseEnd, color: C.blue },
    { label: inline ? "CSS (inlined)" : "CSS fetch", start: 0, end: inline ? 0 : fcss, color: C.violet },
    { label: "JS fetch", start: 0, end: fjs, color: C.aqua },
    { label: "JS execute", start: execStart, end: execEnd, color: C.orange },
  ];
  return (
    <Figure
      title="What blocks the first paint?"
      caption="Times are measured from the moment the first HTML bytes arrive. Simplified model: the preload scanner starts all fetches immediately; CSS blocks rendering and script execution; a sync script blocks the parser."
      controls={
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Slider label="CSS fetch" value={fcss} onChange={setFcss} min={20} max={400} step={10} format={(v) => `${v} ms`} />
            <Slider label="JS fetch" value={fjs} onChange={setFjs} min={20} max={400} step={10} format={(v) => `${v} ms`} />
            <Slider label="JS execute" value={ejs} onChange={setEjs} min={10} max={200} step={10} format={(v) => `${v} ms`} />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Segmented
              label="Script tag"
              options={[
                { value: "sync", label: "<script> in head" },
                { value: "defer", label: "defer" },
                { value: "async", label: "async" },
              ]}
              value={mode}
              onChange={setMode}
            />
            <Toggle label="Inline critical CSS" checked={inline} onChange={setInline} />
          </div>
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label="First paint" value={`${fmt(fp, 0)} ms`} color={C.green} />
        <Readout label="DOMContentLoaded" value={`${fmt(dcl, 0)} ms`} color={C.blue} />
        <Readout label="Script runs at" value={`${fmt(execStart, 0)} ms`} color={C.orange} />
      </Readouts>
      <div className="mt-3 space-y-1.5">
        {bars.map((b) => (
          <BarRow key={b.label} b={b} scale={scale} />
        ))}
        <div className="grid grid-cols-[96px_1fr] items-center gap-2">
          <div className="text-[12px] font-medium text-zinc-700">First paint</div>
          <div className="relative h-5 rounded bg-zinc-100">
            <div className="absolute top-0 h-5 w-1 rounded" style={{ left: `${((fp / scale) * 100).toFixed(2)}%`, backgroundColor: C.green }} />
          </div>
        </div>
      </div>
      <div className="mt-3">
        <Narration>
          {mode === "sync" && "A script in the head stops the parser, and it cannot run until the CSS before it has loaded (it might read computed styles). So the page waits for both the CSS and the JS before any body content exists."}
          {mode === "defer" && "Defer downloads in parallel without stopping the parser and runs after parsing, in order. First paint now waits only for the CSS."}
          {mode === "async" && "Async runs the moment it arrives, in whatever order. It does not delay first paint unless it lands early enough to pause the parser, and it can run before the DOM is complete."}
          {inline && " Inlining the critical CSS removes the stylesheet request from the critical path; the rest loads without blocking."}
        </Narration>
      </div>
    </Figure>
  );
}
