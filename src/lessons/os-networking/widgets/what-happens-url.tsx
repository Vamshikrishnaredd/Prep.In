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
    text: "The browser splits https://shop.example.com/cart into scheme https, host shop.example.com, port 443 (the usual door number) and path /cart. A saved rule (HSTS) may switch http to https. Text that is not a web address becomes a search.",
    warm: "Same work on every visit. If the browser knows the site's HSTS rule, a typed http:// becomes https:// before anything is sent.",
    skipWarm: false,
  },
  {
    name: "Check local caches",
    short: "Caches",
    nodes: ["br"],
    edges: [],
    cost: "0 round trips",
    text: "Before using the network, the browser looks for a saved, still fresh copy of /cart. It also looks for a saved address: its own, then the operating system's. A fresh saved page would end the journey right here.",
    warm: "A page the server allowed to be saved would show at once. A cart page is usually private or not saved, so we go on.",
    skipWarm: false,
  },
  {
    name: "DNS resolution",
    short: "DNS",
    nodes: ["br", "rs", "root", "tld", "auth"],
    edges: [["br", "rs"], ["rs", "root"], ["rs", "tld"], ["rs", "auth"]],
    cost: "up to 4 queries; 0 if saved",
    text: "The operating system asks a resolver. If the resolver knows nothing, it asks in turn: the root says ask .com, .com says ask example.com's name server, and that server gives the address, with a TTL (how long to keep it).",
    warm: "Skipped: the address is saved in the browser or operating system until its TTL runs out, so DNS costs about 0 ms.",
    skipWarm: true,
  },
  {
    name: "TCP handshake",
    short: "TCP",
    nodes: ["br", "cdn"],
    edges: [["br", "cdn"]],
    cost: "1 RTT",
    text: "Three messages (SYN, SYN-ACK, ACK) open a connection to the CDN edge, a server near you, on port 443. You can send data right after the third one, so the cost is one round trip.",
    warm: "Skipped if a connection to this site is still open (keep-alive, HTTP/2 or HTTP/3).",
    skipWarm: true,
  },
  {
    name: "TLS handshake",
    short: "TLS",
    nodes: ["br", "cdn"],
    edges: [["br", "cdn"]],
    cost: "1 RTT (TLS 1.3) or 2 RTT (TLS 1.2)",
    text: "The browser says which site it wants and sends its half of a secret. The server answers with its certificate (identity card) and its half. The browser checks the card, both build the same keys, and everything after is secret.",
    warm: "Skipped on a reused connection. A new connection can still resume with a saved ticket. TLS 1.3 may even send data at once (0-RTT), for requests that are safe to repeat.",
    skipWarm: true,
  },
  {
    name: "HTTP request to the edge",
    short: "Request",
    nodes: ["br", "cdn", "lb", "app"],
    edges: [["br", "cdn"], ["cdn", "lb"], ["lb", "app"]],
    cost: "about 0.5 RTT (the way there)",
    text: "The browser sends GET /cart with the site name and your cookies. The CDN looks for a saved copy. A shared image would be found. Your own cart is not, so the edge passes it to a load balancer, which picks a healthy app server.",
    warm: "Same: request and answer still cost at least one round trip together, so the first byte can never come sooner than that.",
    skipWarm: false,
  },
  {
    name: "App server, cache and DB",
    short: "Backend",
    nodes: ["app", "cache", "db"],
    edges: [["app", "cache"], ["app", "db"]],
    cost: "server time, usually 10 to 200 ms",
    text: "The app checks your cookie to see who you are, then finds your cart. It looks in a fast cache (Redis) first and in the database if needed. Then it builds the page. Caching and database indexes cut this time.",
    warm: "Same, but the cache probably has the cart already, so the database is needed less often.",
    skipWarm: false,
  },
  {
    name: "Response travels back",
    short: "Response",
    nodes: ["app", "lb", "cdn", "br"],
    edges: [["lb", "app"], ["cdn", "lb"], ["br", "cdn"]],
    cost: "about 0.5 RTT (the way back) for the first byte",
    text: "The headers come first: status 200 OK, the type of content, cache rules and cookies. Then the body follows piece by piece, usually squeezed (gzip or Brotli). The browser starts reading before all of it has arrived.",
    warm: "Same. The browser can also ask “has it changed?” and get a tiny answer: 304 Not Modified.",
    skipWarm: false,
  },
  {
    name: "Parse and render",
    short: "Render",
    nodes: ["br"],
    edges: [],
    cost: "work on your computer, not the network",
    text: "HTML becomes the DOM and CSS the CSSOM. Together they make the render tree. Then layout (where things go), paint and compositing (stacking layers). Plain scripts pause the reading of HTML, CSS delays painting, and images and fonts cause more requests.",
    warm: "Images and other files are often saved already, or the connection is still open, so the page appears much sooner.",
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
      caption="Step through, or press play. The lit boxes and lines are the machines used at this stage. Switch to a returning visit to see what saved copies and an open connection remove."
      controls={
        <div className="flex flex-wrap items-center gap-4">
          <StepControls stepper={st} />
          <Toggle label="Returning visit (saved copies, open connection)" checked={warm} onChange={setWarm} />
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
      <svg viewBox="0 0 700 290" role="img" aria-label="Diagram of the machines: browser, DNS servers, CDN, load balancer, app server, cache and database" className="w-full">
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
  const dns = o.dnsCached || o.reuse ? 0 : rtt * 0.25 + 3 * rtt * 0.5;
  const quic = o.h3 && !o.reuse;
  const tcp = o.reuse || o.h3 ? 0 : rtt;
  const tls = o.reuse || o.h3 ? 0 : o.tls13 ? rtt : 2 * rtt;
  const req = rtt;
  const wait = o.cdnHit ? EDGE_HIT : ORIGIN_RTT + APP_TIME;
  return [
    { key: "dns", label: "DNS lookup", ms: dns, color: C.violet, note: o.reuse ? "not needed: connection reused" : o.dnsCached ? "cached" : "0.25 round trip to the resolver + 3 questions of 0.5 each" },
    { key: "tcp", label: "TCP handshake", ms: tcp, color: C.aqua, note: o.reuse ? "connection reused" : o.h3 ? "no TCP: QUIC runs on UDP" : "1 RTT" },
    {
      key: "tls",
      label: quic ? "QUIC + TLS 1.3" : "TLS handshake",
      ms: quic ? rtt : tls,
      color: C.orange,
      note: o.reuse ? "session already encrypted" : quic ? "connecting and securing in one round trip" : o.tls13 ? "TLS 1.3: 1 RTT" : "TLS 1.2: 2 RTT",
    },
    { key: "req", label: "Request to edge", ms: req, color: C.blue, note: "1 round trip: request out, first byte back" },
    { key: "wait", label: o.cdnHit ? "CDN cache hit" : "Main server + app", ms: wait, color: o.cdnHit ? C.green : C.red, note: o.cdnHit ? "a saved copy at the edge" : `${ORIGIN_RTT} ms to the main server and back + ${APP_TIME} ms app and database` },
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
      caption="Drag the round-trip time and flip the switches. They remove round trips or server wait. For small pages, delay matters more than bandwidth. Model: the resolver is near (0.25 of a round trip) and the main server is 70 ms behind the edge."
      controls={
        <div className="space-y-3">
          <Slider label="Round-trip time from you to the edge" value={rtt} onChange={setRtt} min={5} max={300} step={5} format={(v) => `${v} ms`} />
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
        <Readout label="First visit, TLS 1.2" value={`${fmt(baseTotal, 0)} ms`} color={C.faint} />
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
        All bars use one time scale, so a shorter total leaves space on the right. Point at a bar to see what it stands for.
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
    note: "The resolver asks three servers. The first two only say whom to ask next (an NS record, often with that server's address). The third gives the answer.",
    steps: [
      { from: "br", to: "rs", ask: Q, reply: "(please find the full answer for me)", net: true },
      { from: "rs", to: "root", ask: Q, reply: "Ask next: .com is run by a.gtld-servers.net ... (TTL 2 days)", net: true },
      { from: "rs", to: "tld", ask: Q, reply: "Ask next: example.com is run by ns1.example.net (TTL 2 days)", net: true },
      { from: "rs", to: "auth", ask: Q, reply: "Answer: 203.0.113.10, TTL 300 s (from the owner of the answer)", net: true },
      { from: "rs", to: "br", ask: "Final answer", reply: "203.0.113.10, TTL 300 s. Resolver caches it too.", net: true },
    ],
  },
  tld: {
    label: "Resolver knows example.com NS",
    note: "The resolver keeps the answers of root and .com servers for days. So many lookups go straight to the authoritative server.",
    steps: [
      { from: "br", to: "rs", ask: Q, reply: "(please find the answer)", net: true },
      { from: "rs", to: "auth", ask: Q, reply: "Answer: 203.0.113.10, TTL 300 s", net: true },
      { from: "rs", to: "br", ask: "Final answer", reply: "203.0.113.10, TTL 300 s", net: true },
    ],
  },
  resolver: {
    label: "Resolver cache hit",
    note: "Somebody else asked a short while ago, so the shared resolver answers from memory. One short round trip.",
    steps: [
      { from: "br", to: "rs", ask: Q, reply: "(please find the answer)", net: true },
      { from: "rs", to: "br", ask: "Cached answer", reply: "203.0.113.10, remaining TTL 212 s", net: true },
    ],
  },
  browser: {
    label: "Second visit (browser cache)",
    note: "Nothing is sent. The TTL has not run out, so the browser or operating system reuses the address. After 300 s it expires, and the resolver is asked again.",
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
      caption="Pick what is already saved, then step through the questions. The recursive resolver does the walking for the browser, one level at a time."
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
        <Readout label="Lines that use the network" value={`${hops}`} color={hops === 0 ? C.green : C.orange} />
        <Readout label="Other servers asked" value={`${sc.steps.filter((s) => s.to === "root" || s.to === "tld" || s.to === "auth").length}`} color={C.violet} />
        <Readout label="Lookup cost" value={hops === 0 ? "about 0 ms" : hops === 2 ? "1 resolver RTT" : hops === 3 ? "resolver RTT + 1 question" : "resolver RTT + 3 questions"} color={C.blue} />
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
    { label: "Read HTML", start: 0, end: parseEnd, color: C.blue },
    { label: inline ? "CSS (inside)" : "CSS fetch", start: 0, end: inline ? 0 : fcss, color: C.violet },
    { label: "JS fetch", start: 0, end: fjs, color: C.aqua },
    { label: "JS run", start: execStart, end: execEnd, color: C.orange },
  ];
  return (
    <Figure
      title="What blocks the first paint?"
      caption="Time starts when the first HTML arrives. A simple model: all downloads start at once. CSS delays painting and waiting scripts. A plain script stops the reading of HTML."
      controls={
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Slider label="CSS fetch" value={fcss} onChange={setFcss} min={20} max={400} step={10} format={(v) => `${v} ms`} />
            <Slider label="JS fetch" value={fjs} onChange={setFjs} min={20} max={400} step={10} format={(v) => `${v} ms`} />
            <Slider label="JS run" value={ejs} onChange={setEjs} min={10} max={200} step={10} format={(v) => `${v} ms`} />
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
            <Toggle label="Put key CSS inside the page" checked={inline} onChange={setInline} />
          </div>
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label="First paint" value={`${fmt(fp, 0)} ms`} color={C.green} />
        <Readout label="Page read (DOMContentLoaded)" value={`${fmt(dcl, 0)} ms`} color={C.blue} />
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
          {mode === "sync" && "A plain script in the head stops the reading of HTML. It cannot run until the CSS before it has loaded, because it might ask about styles. So the page waits for both before any content exists."}
          {mode === "defer" && "Defer downloads on the side and runs after the HTML is read, in order. First paint now waits only for the CSS."}
          {mode === "async" && "Async runs the moment it arrives, in any order. It delays first paint only if it arrives early enough to pause the reading. It can run before the DOM is complete."}
          {inline && " With the key CSS inside the page, first paint does not wait for the CSS file. The rest loads without blocking."}
        </Narration>
      </div>
    </Figure>
  );
}
