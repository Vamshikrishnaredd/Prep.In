"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { StepControls, useInterval, useStepper } from "@/components/viz/stepper";
import { Plot, Polyline, Dot, Label, Legend } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";

/* ------------------------------------------------------------------ */
/* 1. Encapsulation                                                    */
/* ------------------------------------------------------------------ */

type LayerId = "eth" | "ip" | "tcp" | "http" | "fcs";
type Field = { k: string; v: string; ch?: string };

const MAC_CLIENT = "aa:aa:aa:00:00:01";
const MAC_R1 = "b8:27:eb:11:22:33";
const MAC_R2 = "de:ad:be:44:55:66";
const MAC_SERVER = "00:16:3e:77:88:99";
const HTTP_TEXT = "GET /index.html HTTP/1.1\r\nHost: example.com\r\n\r\n";

const LAYER_META: Record<LayerId, { name: string; bytes: number; color: string; osi: string }> = {
  eth: { name: "Ethernet header", bytes: 14, color: C.magenta, osi: "Link (L2)" },
  ip: { name: "IPv4 header", bytes: 20, color: C.orange, osi: "Network (L3)" },
  tcp: { name: "TCP header", bytes: 20, color: C.blue, osi: "Transport (L4)" },
  http: { name: "HTTP message (payload)", bytes: HTTP_TEXT.length, color: C.green, osi: "Application (L7)" },
  fcs: { name: "Ethernet trailer (FCS)", bytes: 4, color: C.magenta, osi: "Link (L2)" },
};

function layerFields(id: LayerId, link: 0 | 1, hop: boolean): Field[] {
  const pick = (a: string, b: string): Field["v"] => (link === 0 ? a : b);
  const chg = (a: string, b: string) => (hop ? b : undefined);
  switch (id) {
    case "eth":
      return [
        { k: "Dst MAC", v: hop ? MAC_R1 : pick(MAC_R1, MAC_SERVER), ch: chg(MAC_R1, MAC_SERVER) },
        { k: "Src MAC", v: hop ? MAC_CLIENT : pick(MAC_CLIENT, MAC_R2), ch: chg(MAC_CLIENT, MAC_R2) },
        { k: "EtherType", v: "0x0800 (IPv4)" },
      ];
    case "ip":
      return [
        { k: "Version / IHL", v: "4 / 5 (20 B)" },
        { k: "TTL", v: hop ? "64" : pick("64", "63"), ch: chg("64", "63") },
        { k: "Protocol", v: "6 (TCP)" },
        { k: "Src IP", v: "10.0.0.5" },
        { k: "Dst IP", v: "93.184.216.34" },
        { k: "Header checksum", v: hop ? "0xb1e6" : pick("0xb1e6", "0xb2e6"), ch: chg("0xb1e6", "0xb2e6") },
      ];
    case "tcp":
      return [
        { k: "Src port", v: "51514 (ephemeral)" },
        { k: "Dst port", v: "80 (HTTP)" },
        { k: "Seq", v: "1001" },
        { k: "Ack", v: "5001" },
        { k: "Flags", v: "PSH, ACK" },
        { k: "Window", v: "64240" },
        { k: "Checksum", v: "0x7a3e" },
      ];
    case "http":
      return [{ k: "bytes", v: HTTP_TEXT.replace(/\r\n/g, "␍␊ ").trim() }];
    case "fcs":
      return [{ k: "CRC-32", v: hop ? "0x4e2a91c7" : pick("0x4e2a91c7", "0x9b03f2d8"), ch: chg("0x4e2a91c7", "0x9b03f2d8") }];
  }
}

type EncStep = { title: string; layers: LayerId[]; link: 0 | 1; hop?: boolean; text: string };

const ENC_STEPS: EncStep[] = [
  {
    title: "1. Application: an HTTP request",
    layers: ["http"],
    link: 0,
    text: "The browser writes a plain HTTP request into a socket. At this level it is just 47 bytes of text. It knows nothing about ports, IPs or MACs.",
  },
  {
    title: "2. Transport: wrap in a TCP segment",
    layers: ["tcp", "http"],
    link: 0,
    text: "TCP prepends 20 bytes: source and destination ports pick the right sockets, seq/ack give ordering and reliability, flags (SYN, ACK, FIN, PSH, RST) drive the state machine.",
  },
  {
    title: "3. Network: wrap in an IP packet",
    layers: ["ip", "tcp", "http"],
    link: 0,
    text: "IP adds source and destination addresses plus a TTL. Its job is host-to-host delivery across many networks. The protocol field (6) tells the receiver this carries TCP.",
  },
  {
    title: "4. Link: wrap in an Ethernet frame",
    layers: ["eth", "ip", "tcp", "http", "fcs"],
    link: 0,
    text: "The frame is addressed to the next hop, not the final server: dst MAC is the router's. ARP found it. A CRC trailer lets the receiver detect corruption on the wire.",
  },
  {
    title: "5. A router forwards it",
    layers: ["eth", "ip", "tcp", "http", "fcs"],
    link: 0,
    hop: true,
    text: "The router strips the old frame, looks up the dst IP, decrements TTL (recomputing the IP checksum), and builds a brand-new frame for the next link with new MACs and a new CRC. IP addresses and the whole TCP segment are untouched (a NAT box would also rewrite IPs and ports, but that is a separate job).",
  },
  {
    title: "6. Server NIC: check and strip Ethernet",
    layers: ["ip", "tcp", "http"],
    link: 1,
    text: "The NIC accepts the frame because the dst MAC is its own and the CRC checks out, then hands the payload up as an IP packet. TTL is now 63.",
  },
  {
    title: "7. IP layer: strip the IP header",
    layers: ["tcp", "http"],
    link: 1,
    text: "Dst IP matches this host and the protocol field says 6, so the kernel passes the segment to TCP.",
  },
  {
    title: "8. TCP: demultiplex and deliver",
    layers: ["http"],
    link: 1,
    text: "TCP uses (src IP, src port, dst IP, dst port) to find the right socket, verifies the checksum and sequence number, ACKs, and queues the bytes. The web server's recv() returns the original HTTP request.",
  },
];

export function EncapsulationFigure() {
  const st = useStepper(ENC_STEPS.length, {});
  const step = ENC_STEPS[st.i];
  const total = step.layers.reduce((a, l) => a + LAYER_META[l].bytes, 0);

  return (
    <Figure
      title="Encapsulation and decapsulation"
      caption="Step through: each layer adds its header on the way down, a router rewrites only the frame, and the receiver peels the layers off in reverse."
      controls={<StepControls stepper={st} />}
    >
      <div className="space-y-3">
        <div className="text-sm font-semibold" style={{ color: C.text }}>
          {step.title}
        </div>
        <div className="flex h-9 w-full overflow-hidden rounded-md border text-[11px] font-semibold" style={{ borderColor: C.grid }}>
          {step.layers.map((l) => (
            <div
              key={l}
              className="flex items-center justify-center overflow-hidden whitespace-nowrap px-1"
              style={{ flexGrow: LAYER_META[l].bytes, flexBasis: 0, backgroundColor: LAYER_META[l].color, color: "#fff", minWidth: 28 }}
              title={`${LAYER_META[l].name}: ${LAYER_META[l].bytes} bytes`}
            >
              {l === "http" ? "HTTP" : l === "fcs" ? "FCS" : l.toUpperCase()}
            </div>
          ))}
        </div>
        <div className="space-y-2">
          {step.layers.map((l) => {
            const m = LAYER_META[l];
            const fields = layerFields(l, step.link, !!step.hop);
            return (
              <div key={l} className="rounded-lg border-l-4 border px-3 py-2" style={{ borderColor: C.grid, borderLeftColor: m.color }}>
                <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold" style={{ color: m.color }}>
                    {m.name}
                  </span>
                  <span style={{ color: C.muted }}>
                    {m.osi} · {m.bytes} B
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-x-4 gap-y-0.5 font-mono text-xs sm:grid-cols-2">
                  {fields.map((f) => (
                    <div key={f.k} className="flex flex-wrap gap-x-2">
                      <span style={{ color: C.muted }}>{f.k}:</span>
                      {f.ch ? (
                        <span className="rounded px-1 font-semibold" style={{ backgroundColor: "rgba(230,120,30,0.18)", color: C.text }}>
                          {f.v} <span style={{ color: C.orange }}>{"→"}</span> {f.ch}
                        </span>
                      ) : (
                        <span style={{ color: C.text }}>{f.v}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <Readouts cols={3}>
          <Readout label="Layers present" value={String(step.layers.length)} />
          <Readout label="Bytes on this link" value={`${total} B`} sub={`${total - 47} B of overhead`} />
          <Readout label="Changed at the hop" value={step.hop ? "MACs, TTL, checksums, FCS" : "—"} sub={step.hop ? "TCP and IP addresses unchanged" : undefined} />
        </Readouts>
        <Narration>{step.text}</Narration>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Handshake, data, loss, close                                     */
/* ------------------------------------------------------------------ */

type LossMode = "none" | "dup" | "rto";
type Ev = {
  kind: "msg" | "note";
  from?: "C" | "S";
  label: string;
  color: string;
  lost?: boolean;
  cs?: string;
  ss?: string;
  text: string;
};

function buildSession(mode: LossMode): Ev[] {
  const ev: Ev[] = [];
  const seqOf = (k: number) => 1001 + 100 * (k - 1);
  const data = (k: number, rtx = false, lost = false): Ev => ({
    kind: "msg",
    from: "C",
    label: `${rtx ? "RETX " : ""}DATA seq=${seqOf(k)} len=100`,
    color: rtx ? C.magenta : C.green,
    lost,
    text: lost
      ? `Segment ${k} (seq ${seqOf(k)}) is dropped by a congested router. Neither side knows yet.`
      : rtx
        ? `The sender retransmits segment ${k} (seq ${seqOf(k)}). The receiver already holds the later segments, so this fills the hole.`
        : `Segment ${k} carries bytes ${seqOf(k)}..${seqOf(k) + 99}.`,
  });
  const ack = (n: number, dup = 0): Ev => ({
    kind: "msg",
    from: "S",
    label: dup ? `ACK ${n} (dup #${dup})` : `ACK ${n}`,
    color: dup ? C.orange : C.muted,
    text: dup
      ? `Out-of-order segment arrived, so the receiver repeats ACK ${n}: "I still need byte ${n}". This is duplicate ACK number ${dup}.`
      : `Cumulative ACK ${n}: everything before byte ${n} has been received in order.`,
  });

  ev.push({ kind: "msg", from: "C", label: "SYN seq=1000", color: C.blue, cs: "SYN_SENT", ss: "SYN_RCVD", text: "Client picks a random initial sequence number (1000 here) and sends SYN. The SYN consumes one sequence number." });
  ev.push({ kind: "msg", from: "S", label: "SYN-ACK seq=5000 ack=1001", color: C.blue, cs: "ESTABLISHED", text: "Server picks its own ISN (5000), acknowledges the client's SYN (ack = 1000 + 1) and sends its own SYN. The client now knows the server is reachable and listening." });
  ev.push({ kind: "msg", from: "C", label: "ACK seq=1001 ack=5001", color: C.blue, ss: "ESTABLISHED", text: "Client acknowledges the server's SYN (ack = 5000 + 1). Both sides are ESTABLISHED after 1.5 round trips; the first data can ride on this third packet." });

  if (mode === "none") {
    for (let k = 1; k <= 5; k++) {
      ev.push(data(k));
      ev.push(ack(seqOf(k) + 100));
    }
  } else if (mode === "dup") {
    ev.push(data(1), ack(1101), data(2, false, true));
    ev.push(data(3), ack(1101, 1), data(4), ack(1101, 2), data(5), ack(1101, 3));
    ev.push({
      kind: "note",
      label: "3 duplicate ACKs: fast retransmit (no timer needed)",
      color: C.red,
      text: "Three duplicate ACKs strongly suggest one segment was lost while later ones got through. The sender retransmits immediately instead of waiting for the retransmission timeout, then halves cwnd (fast recovery).",
    });
    ev.push(data(2, true), ack(1501));
    ev[ev.length - 1].text = "The receiver had 1201..1500 buffered, so one retransmit lets it jump the cumulative ACK straight to 1501.";
  } else {
    for (let k = 1; k <= 4; k++) {
      ev.push(data(k), ack(seqOf(k) + 100));
    }
    ev.push(data(5, false, true));
    ev.push({
      kind: "note",
      label: "RTO expires: no ACK ever came",
      color: C.red,
      text: "The lost segment was the last one in flight, so no later segment could trigger duplicate ACKs. Only the retransmission timer can detect this. On expiry TCP retransmits, doubles the RTO (exponential backoff) and drops cwnd to 1 MSS.",
    });
    ev.push(data(5, true), ack(1501));
  }

  ev.push({ kind: "msg", from: "C", label: "FIN,ACK seq=1501 ack=5001", color: C.violet, cs: "FIN_WAIT_1", ss: "CLOSE_WAIT", text: "The client has no more data and sends FIN (active close). Each direction of a TCP connection is closed independently, hence four segments." });
  ev.push({ kind: "msg", from: "S", label: "ACK ack=1502", color: C.muted, cs: "FIN_WAIT_2", text: "Server ACKs the FIN (1501 + 1). The connection is now half-closed: the client can still receive, the server can still send." });
  ev.push({ kind: "msg", from: "S", label: "FIN,ACK seq=5001 ack=1502", color: C.violet, cs: "TIME_WAIT", ss: "LAST_ACK", text: "When the server application calls close(), the server sends its own FIN." });
  ev.push({ kind: "msg", from: "C", label: "ACK seq=1502 ack=5002", color: C.muted, ss: "CLOSED", text: "Client ACKs the final FIN and enters TIME_WAIT. The server closes immediately." });
  ev.push({
    kind: "note",
    label: "TIME_WAIT: wait 2×MSL, then CLOSED",
    color: C.violet,
    cs: "CLOSED",
    text: "The side that closed first lingers (about 60 s on Linux). Why: if that last ACK was lost, the server resends FIN and the client must still answer; and stray delayed packets from this connection must die out before the same 4-tuple is reused.",
  });
  return ev;
}

const ROW_H = 34;
const X_C = 120;
const X_S = 520;

export function HandshakeFigure() {
  const [mode, setMode] = useState<LossMode>("none");
  const events = useMemo(() => buildSession(mode), [mode]);
  const st = useStepper(events.length, {});
  const cur = events[Math.min(st.i, events.length - 1)];

  let cs = "CLOSED";
  let ss = "LISTEN";
  for (let j = 0; j <= st.i && j < events.length; j++) {
    if (events[j].cs) cs = events[j].cs as string;
    if (events[j].ss) ss = events[j].ss as string;
  }
  const height = 70 + events.length * ROW_H + 10;

  return (
    <Figure
      title="TCP lifecycle: connect, send, lose a packet, close"
      caption="Step through a whole connection. Pick a loss scenario to see the two ways TCP notices a drop."
      controls={
        <>
          <Segmented
            label="Loss scenario"
            value={mode}
            onChange={(v) => {
              setMode(v as LossMode);
              st.reset();
            }}
            options={[
              { value: "none", label: "No loss" },
              { value: "dup", label: "Drop segment 2 (3 dup ACKs)" },
              { value: "rto", label: "Drop last segment (timeout)" },
            ]}
          />
          <StepControls stepper={st} />
        </>
      }
    >
      <div className="space-y-3">
        <Readouts cols={3}>
          <Readout label="Client state" value={cs} color={C.blue} />
          <Readout label="Server state" value={ss} color={C.orange} />
          <Readout label="Step" value={`${st.i + 1} / ${events.length}`} />
        </Readouts>
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 640 ${height}`} className="w-full min-w-[520px]" role="img" aria-label="TCP sequence diagram">
            <text x={X_C} y={18} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.blue}>
              Client
            </text>
            <text x={X_S} y={18} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.orange}>
              Server
            </text>
            <line x1={X_C} y1={28} x2={X_C} y2={height - 6} stroke={C.grid} strokeWidth={2} />
            <line x1={X_S} y1={28} x2={X_S} y2={height - 6} stroke={C.grid} strokeWidth={2} />
            {events.map((e, j) => {
              const y = 52 + j * ROW_H;
              const shown = j <= st.i;
              const active = j === st.i;
              const op = shown ? 1 : 0.1;
              if (e.kind === "note") {
                return (
                  <g key={j} opacity={op}>
                    <rect x={X_C - 40} y={y - 8} width={X_S - X_C + 80} height={22} rx={6} fill={e.color} fillOpacity={active ? 0.22 : 0.1} stroke={e.color} strokeDasharray="4 3" />
                    <text x={(X_C + X_S) / 2} y={y + 7} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={C.text}>
                      {e.label}
                    </text>
                  </g>
                );
              }
              const fromX = e.from === "C" ? X_C : X_S;
              const toX = e.from === "C" ? X_S : X_C;
              const y2 = y + 20;
              const endX = e.lost ? Math.round((fromX + (toX - fromX) * 0.58) * 100) / 100 : toX;
              const endY = e.lost ? Math.round((y + 20 * 0.58) * 100) / 100 : y2;
              const mx = Math.round(((fromX + toX) / 2) * 100) / 100;
              const dir = toX > fromX ? 1 : -1;
              return (
                <g key={j} opacity={op}>
                  <line x1={fromX} y1={y} x2={endX} y2={endY} stroke={e.color} strokeWidth={active ? 3 : 2} strokeDasharray={e.lost ? "5 4" : undefined} />
                  {!e.lost && <polygon points={`${toX},${y2} ${toX - 9 * dir},${y2 - 5} ${toX - 9 * dir},${y2 + 3}`} fill={e.color} />}
                  {e.lost && (
                    <g stroke={C.red} strokeWidth={3}>
                      <line x1={endX - 6} y1={endY - 6} x2={endX + 6} y2={endY + 6} />
                      <line x1={endX - 6} y1={endY + 6} x2={endX + 6} y2={endY - 6} />
                    </g>
                  )}
                  <text x={mx} y={y + 6} textAnchor="middle" fontSize={11.5} fontWeight={active ? 700 : 500} fill={C.text}>
                    {e.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <Narration>{cur.text}</Narration>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Congestion control                                               */
/* ------------------------------------------------------------------ */

type LossKind = "dup" | "rto";
type Loss = { round: number; kind: LossKind };
type CwndPt = { t: number; cwnd: number; ssthresh: number; phase: "ss" | "ca"; note: string };

const MAX_ROUND = 36;
const INIT_SSTHRESH = 32;

function simulate(losses: Loss[], upto: number): CwndPt[] {
  const pts: CwndPt[] = [];
  let cwnd = 1;
  let ssthresh = INIT_SSTHRESH;
  let note = "Start: cwnd = 1 MSS (slow start)";
  for (let t = 0; t <= upto; t++) {
    const phase: "ss" | "ca" = cwnd < ssthresh ? "ss" : "ca";
    pts.push({ t, cwnd, ssthresh, phase, note });
    const loss = losses.find((l) => l.round === t);
    if (loss) {
      ssthresh = Math.max(Math.floor(cwnd / 2), 2);
      if (loss.kind === "rto") {
        cwnd = 1;
        note = `Timeout: ssthresh = cwnd/2 = ${ssthresh}, cwnd back to 1, slow start again`;
      } else {
        cwnd = ssthresh;
        note = `3 dup ACKs: ssthresh = cwnd/2 = ${ssthresh}, cwnd = ssthresh (fast recovery), then linear growth`;
      }
    } else if (cwnd < ssthresh) {
      cwnd = Math.min(cwnd * 2, ssthresh);
      note = "Slow start: cwnd doubles each RTT (+1 MSS per ACK)";
    } else {
      cwnd = cwnd + 1;
      note = "Congestion avoidance: cwnd grows +1 MSS per RTT";
    }
  }
  return pts;
}

export function CongestionFigure() {
  const [round, setRound] = useState(0);
  const [losses, setLosses] = useState<Loss[]>([]);
  const [playing, setPlaying] = useState(false);
  const running = playing && round < MAX_ROUND;
  useInterval(running, 450, () => setRound((r) => Math.min(r + 1, MAX_ROUND)));

  const pts = useMemo(() => simulate(losses, round), [losses, round]);
  const last = pts[pts.length - 1];
  const inject = (kind: LossKind) => setLosses((l) => [...l.filter((x) => x.round !== round), { round, kind }]);
  const lossPts = losses.filter((l) => l.round <= round);

  return (
    <Figure
      title="Congestion window over RTTs (TCP Reno)"
      caption="Press play, then inject losses. Time is in round-trip times; cwnd is in MSS units. A timeout is punished much harder than three duplicate ACKs."
      controls={
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setPlaying((p) => !p)} variant="primary" size="sm">
            {running ? "Pause" : "Play"}
          </Button>
          <Button onClick={() => setRound((r) => Math.min(r + 1, MAX_ROUND))} variant="secondary" size="sm" disabled={round >= MAX_ROUND}>
            Step 1 RTT
          </Button>
          <Button onClick={() => inject("dup")} variant="secondary" size="sm" disabled={round >= MAX_ROUND}>
            Inject 3 dup ACKs
          </Button>
          <Button onClick={() => inject("rto")} variant="secondary" size="sm" disabled={round >= MAX_ROUND}>
            Inject timeout
          </Button>
          <Button
            onClick={() => {
              setPlaying(false);
              setRound(0);
              setLosses([]);
            }}
            variant="ghost"
            size="sm"
          >
            Reset
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <Readouts cols={4}>
          <Readout label="RTT round" value={String(last.t)} />
          <Readout label="cwnd" value={`${last.cwnd} MSS`} color={last.phase === "ss" ? C.orange : C.blue} />
          <Readout label="ssthresh" value={`${last.ssthresh} MSS`} />
          <Readout label="Phase" value={last.phase === "ss" ? "Slow start" : "Cong. avoidance"} />
        </Readouts>
        <Plot x={[0, MAX_ROUND]} y={[0, 70]} ariaLabel="TCP congestion window versus RTT round" xLabel="RTT round" yLabel="cwnd (MSS)" grid>
          {(s) => (
            <>
              <Polyline s={s} points={pts.map((p) => [p.t, p.ssthresh] as [number, number])} color={C.muted} />
              <Polyline s={s} points={pts.map((p) => [p.t, p.cwnd] as [number, number])} color={C.blue} />
              {pts.map((p) => (
                <Dot key={p.t} s={s} x={p.t} y={p.cwnd} r={3.5} color={p.phase === "ss" ? C.orange : C.blue} title={`Round ${p.t}: cwnd ${p.cwnd}`} />
              ))}
              {lossPts.map((l) => {
                const p = pts[l.round];
                return (
                  <g key={l.round}>
                    <Dot s={s} x={l.round} y={p.cwnd} r={7} color={C.red} title={l.kind === "rto" ? "Timeout" : "3 duplicate ACKs"} />
                    <Label s={s} x={l.round} y={p.cwnd} dy={-14} color={C.red} size={11}>
                      {l.kind === "rto" ? "timeout" : "3 dup ACKs"}
                    </Label>
                  </g>
                );
              })}
            </>
          )}
        </Plot>
        <Legend
          items={[
            { label: "cwnd (slow start dots orange, avoidance blue)", color: C.blue },
            { label: "ssthresh", color: C.muted },
            { label: "loss event", color: C.red },
          ]}
        />
        <Narration>{last.note}</Narration>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. TCP vs UDP vs QUIC                                               */
/* ------------------------------------------------------------------ */

type Proto = "tcp" | "udp" | "quic";
type PktRow = { k: number; stream: "A" | "B"; send: number; arrive: number | null; deliver: number | null; lostFirst: boolean };

function analyze(proto: Proto, lost: number, rtx: number): PktRow[] {
  const rows: PktRow[] = [];
  const arrive: (number | null)[] = [];
  for (let k = 1; k <= 8; k++) {
    if (k === lost) arrive.push(proto === "udp" ? null : k + 1 + rtx);
    else arrive.push(k + 1);
  }
  for (let k = 1; k <= 8; k++) {
    const a = arrive[k - 1];
    let d: number | null = null;
    if (a !== null) {
      d = a;
      if (proto === "tcp") {
        for (let j = 1; j < k; j++) d = Math.max(d, arrive[j - 1] as number);
      } else if (proto === "quic") {
        for (let j = k % 2 === 0 ? 2 : 1; j < k; j += 2) d = Math.max(d, arrive[j - 1] as number);
      }
    }
    rows.push({ k, stream: k % 2 === 1 ? "A" : "B", send: k, arrive: a, deliver: d, lostFirst: k === lost });
  }
  return rows;
}

const PROTO_INFO: Record<Proto, { name: string; rows: [string, string][] }> = {
  tcp: {
    name: "TCP",
    rows: [
      ["Reliability", "Yes: ACKs, retransmission, checksums"],
      ["Ordering", "Strict byte order, one stream"],
      ["Head-of-line blocking", "Yes: one hole stalls everything behind it"],
      ["Setup", "1 RTT handshake (+1 RTT for TLS 1.2, 0–1 for 1.3)"],
      ["Control", "Flow control (rwnd) and congestion control (cwnd)"],
      ["Use for", "Web, email, SSH, database connections, file transfer"],
    ],
  },
  udp: {
    name: "UDP",
    rows: [
      ["Reliability", "None: datagrams may be lost, duplicated or reordered"],
      ["Ordering", "None"],
      ["Head-of-line blocking", "No: each datagram stands alone"],
      ["Setup", "None (no connection, 8-byte header)"],
      ["Control", "None built in; the application must be a good citizen"],
      ["Use for", "DNS lookups, live video/voice, games, QUIC's substrate"],
    ],
  },
  quic: {
    name: "QUIC (over UDP)",
    rows: [
      ["Reliability", "Yes: implemented in user space on top of UDP"],
      ["Ordering", "Per stream, not per connection"],
      ["Head-of-line blocking", "Only within the stream that lost a packet"],
      ["Setup", "1 RTT including TLS 1.3, 0-RTT on resumption"],
      ["Control", "Per-stream and connection flow control, congestion control"],
      ["Use for", "HTTP/3: many parallel requests on one connection"],
    ],
  },
};

export function ProtocolFigure() {
  const [proto, setProto] = useState<Proto>("tcp");
  const [lost, setLost] = useState(3);
  const [rtx, setRtx] = useState(4);
  const rows = useMemo(() => analyze(proto, lost, rtx), [proto, lost, rtx]);

  const delivered = rows.filter((r) => r.deliver !== null);
  const maxDeliver = delivered.reduce((m, r) => Math.max(m, r.deliver as number), 0);
  const T = maxDeliver + 2;
  const stall = delivered.reduce((m, r) => Math.max(m, (r.deliver as number) - (r.arrive as number)), 0);
  const info = PROTO_INFO[proto];

  return (
    <Figure
      title="Packet loss: who waits for whom?"
      caption="Eight packets are sent one per tick. One is lost. Rows show when each packet is in flight (blue), held back by the transport (orange), and handed to the application (green)."
      controls={
        <>
          <Segmented
            label="Protocol"
            value={proto}
            onChange={(v) => setProto(v as Proto)}
            options={[
              { value: "tcp", label: "TCP" },
              { value: "udp", label: "UDP" },
              { value: "quic", label: "QUIC (2 streams)" },
            ]}
          />
          <Slider label="Lost packet #" value={lost} onChange={setLost} min={1} max={8} step={1} />
          <Slider label="Retransmit delay (ticks)" value={rtx} onChange={setRtx} min={1} max={8} step={1} disabled={proto === "udp"} />
        </>
      }
    >
      <div className="space-y-3">
        <div className="overflow-x-auto">
          <div className="min-w-[420px] space-y-1">
            {rows.map((r) => (
              <div key={r.k} className="flex items-center gap-2">
                <div className="w-14 shrink-0 text-right font-mono text-[11px]" style={{ color: C.muted }}>
                  #{r.k}
                  {proto === "quic" ? ` (${r.stream})` : ""}
                </div>
                <div className="grid flex-1 gap-px" style={{ gridTemplateColumns: `repeat(${T}, minmax(0, 1fr))` }}>
                  {Array.from({ length: T }, (_, t) => {
                    let bg = "transparent";
                    let txt = "";
                    const origArrive = r.k + 1;
                    if (t >= r.send && t < origArrive) bg = "rgba(60,120,220,0.35)";
                    if (r.lostFirst && t === origArrive) {
                      bg = "rgba(220,50,50,0.25)";
                      txt = "✕";
                    }
                    if (r.arrive !== null && r.deliver !== null) {
                      if (t >= origArrive && t < r.arrive && r.lostFirst) bg = "rgba(60,120,220,0.18)";
                      if (t >= r.arrive && t < r.deliver) bg = "rgba(240,150,30,0.55)";
                      if (t === r.deliver) {
                        bg = "rgba(40,170,90,0.75)";
                        txt = "✓";
                      }
                    }
                    return (
                      <div key={t} className="flex h-5 items-center justify-center rounded-sm text-[10px] font-bold" style={{ backgroundColor: bg, color: txt === "✕" ? C.red : "#fff", boxShadow: `inset 0 0 0 1px ${C.grid}` }}>
                        {txt}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <div className="w-14 shrink-0 text-right text-[11px]" style={{ color: C.muted }}>
                tick
              </div>
              <div className="grid flex-1 gap-px" style={{ gridTemplateColumns: `repeat(${T}, minmax(0, 1fr))` }}>
                {Array.from({ length: T }, (_, t) => (
                  <div key={t} className="text-center font-mono text-[10px]" style={{ color: C.muted }}>
                    {t}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <Readouts cols={3}>
          <Readout label="Longest hold-up" value={`${stall} ticks`} sub="arrived but not yet delivered" color={stall > 0 ? C.orange : C.green} />
          <Readout label="Delivered to app" value={`${delivered.length} / 8`} color={delivered.length < 8 ? C.red : C.green} />
          <Readout label="Last delivery" value={`tick ${maxDeliver}`} />
        </Readouts>
        <div className="rounded-lg border p-3" style={{ borderColor: C.grid }}>
          <div className="mb-1 text-sm font-semibold" style={{ color: C.text }}>
            {info.name}
          </div>
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-[10rem_1fr]">
            {info.rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="font-semibold" style={{ color: C.muted }}>
                  {k}
                </dt>
                <dd style={{ color: C.text }}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Figure>
  );
}
