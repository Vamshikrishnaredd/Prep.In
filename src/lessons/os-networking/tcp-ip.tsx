import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CongestionFigure, EncapsulationFigure, HandshakeFigure, ProtocolFigure } from "./widgets/tcp-ip";

export default function Lesson() {
  return (
    <>
      <Lead>
        The internet is a stack of layers, each doing one job and trusting the one below it. TCP/IP is the reason your
        bytes arrive complete and in order over a network that drops, reorders and duplicates packets. Interviewers love
        it because every answer (handshake, retransmission, congestion) is a small, checkable mechanism.
      </Lead>

      <Section id="layers" title="Layers and encapsulation" eyebrow="Basics">
        <p>
          The OSI model has seven layers; the TCP/IP model that is actually deployed folds them into four. Memorize the
          mapping and what each layer <em>adds</em>.
        </p>
        <CompareTable
          head={["TCP/IP layer", "OSI layers", "Unit", "Adds", "Examples"]}
          rows={[
            ["Application", "7, 6, 5", "Message", "Protocol semantics", "HTTP, DNS, TLS, SSH"],
            ["Transport", "4", "Segment / datagram", "Ports, seq/ack, flags", "TCP, UDP"],
            ["Internet", "3", "Packet", "Src/dst IP, TTL", "IP, ICMP"],
            ["Link", "2, 1", "Frame", "Src/dst MAC, CRC", "Ethernet, Wi-Fi"],
          ]}
        />
        <p>
          Sending wraps data in one header per layer (encapsulation); receiving strips them in reverse. Step through it
          below, and watch the router hop closely.
        </p>
        <EncapsulationFigure />
        <Callout kind="intuition" title="MAC is hop-by-hop, IP is end-to-end">
          Ethernet addresses only mean something on one link, so every router builds a new frame with new MACs. The IP
          addresses stay the same all the way (except TTL, and NAT boxes), which is how a packet knows where it is
          ultimately going.
        </Callout>
        <QuickCheck
          question="A packet crosses three routers on its way to the server. Which header fields are guaranteed to be identical at the server and at the client's NIC?"
          options={["Destination MAC", "TTL", "Source IP and TCP ports (without NAT)", "Frame check sequence"]}
          answer={2}
          explanation="MACs and the FCS are rewritten per link, and TTL drops by one at every router. Source IP and the TCP header are only changed by a NAT device."
        />
      </Section>

      <Section id="handshake" title="Connection: handshake, reliable transfer, close" eyebrow="Core">
        <p>
          TCP gives you a reliable, ordered byte stream. It starts with a three-way handshake that synchronizes initial
          sequence numbers (ISNs) in both directions. Every byte is numbered; an ACK carries the next byte the receiver
          expects (cumulative). Walk through a whole connection and try both loss scenarios.
        </p>
        <HandshakeFigure />
        <Callout kind="pitfall" title="Two ways to detect loss">
          <strong>Three duplicate ACKs</strong> mean later data is still flowing: retransmit now (fast retransmit). A{" "}
          <strong>timeout (RTO)</strong> means silence, which is more alarming. The timer is derived from the smoothed RTT
          and doubles on each failure.
        </Callout>
        <QuickCheck
          question="Why does the client stay in TIME_WAIT after sending the final ACK?"
          options={[
            "To wait for the server to send more data",
            "In case the final ACK is lost and the server resends FIN, and to let stale packets expire before the 4-tuple is reused",
            "To free the port for other connections as quickly as possible",
            "Because TCP requires a 3-second idle period",
          ]}
          answer={1}
          explanation="TIME_WAIT lasts 2 x MSL. It protects against a lost last ACK and against old duplicates being mistaken for part of a new connection."
        />
      </Section>

      <Section id="control" title="Flow control vs congestion control" eyebrow="Core">
        <p>
          Two different windows limit how much a sender may have in flight, and the sender obeys the smaller one:
        </p>
        <Formula
          tex={String.raw`\text{in flight} \le \min(\text{rwnd},\ \text{cwnd})`}
          where={[
            [String.raw`\text{rwnd}`, "receiver's advertised window: its free buffer space (flow control, protects the receiver)"],
            [String.raw`\text{cwnd}`, "congestion window: the sender's estimate of what the network can carry (protects the network)"],
          ]}
        />
        <p>
          Congestion control probes for bandwidth. <strong>Slow start</strong> doubles cwnd every RTT (each ACK adds one
          MSS) until it reaches <Tex>{String.raw`\text{ssthresh}`}</Tex>; then <strong>congestion avoidance</strong>{" "}
          adds one MSS per RTT (additive increase). On loss it backs off multiplicatively: AIMD. Rough throughput is{" "}
          <Tex>{String.raw`\text{cwnd}\cdot\text{MSS}/\text{RTT}`}</Tex>.
        </p>
        <CongestionFigure />
        <QuickCheck
          question="In TCP Reno, cwnd is 40 MSS when three duplicate ACKs arrive. What are cwnd and ssthresh right after fast recovery?"
          options={["cwnd = 1, ssthresh = 20", "cwnd = 20, ssthresh = 20", "cwnd = 40, ssthresh = 40", "cwnd = 1, ssthresh = 40"]}
          answer={1}
          explanation="Both are set to half the old window. A timeout would instead drop cwnd to 1 and re-enter slow start, since the network looks badly congested."
        />
      </Section>

      <Section id="tcp-vs-udp" title="TCP vs UDP (and QUIC)" eyebrow="Advanced">
        <p>
          UDP is a thin shim over IP that adds ports and a checksum, nothing else. TCP&apos;s guarantees cost latency: a
          single lost packet blocks delivery of everything after it (head-of-line blocking) even if those bytes already
          arrived. Slide the lost packet and retransmit delay and compare the three.
        </p>
        <ProtocolFigure />
        <Callout kind="tip" title="Why QUIC runs on UDP">
          Middleboxes and OS kernels make changing TCP nearly impossible. QUIC ships reliability, TLS 1.3 and independent
          streams in user space over UDP, so HTTP/3 pages stop stalling all requests when one packet is lost.
        </Callout>
      </Section>

      <Section id="sockets" title="Ports and sockets in code" eyebrow="Practical">
        <p>
          A port picks the process on a host; a connection is identified by the 4-tuple (src IP, src port, dst IP, dst
          port). That is why one server port can serve thousands of clients. The kernel runs the handshake for you:{" "}
          <code>connect()</code> sends the SYN, and <code>accept()</code> returns after the handshake completes.
        </p>
        <CodeBlock
          lang="python"
          title="A tiny TCP echo server and client"
          code={`import socket

# --- server ---
srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)   # SOCK_DGRAM would be UDP
srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1) # reuse port despite TIME_WAIT
srv.bind(("0.0.0.0", 9000))
srv.listen(128)                                           # backlog of completed handshakes
conn, addr = srv.accept()                                 # addr = (client_ip, ephemeral_port)
data = conn.recv(4096)                                    # byte stream: no message boundaries!
conn.sendall(data)
conn.close()                                              # sends FIN

# --- client (another process) ---
c = socket.create_connection(("127.0.0.1", 9000))         # SYN, SYN-ACK, ACK
c.sendall(b"hello")
print(c.recv(4096))
c.close()`}
        />
        <Callout kind="pitfall">
          TCP is a stream, not a message protocol: two <code>send()</code> calls can arrive as one <code>recv()</code>, or
          one as two. Protocols add framing (length prefix or delimiters).
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Encapsulation", body: "Application data gets a TCP header, then an IP header, then an Ethernet header and trailer. Routers rewrite the frame (MACs, CRC) and TTL, not the TCP segment." },
            { title: "Handshake", body: "SYN, SYN-ACK, ACK: exchange ISNs, then ESTABLISHED. Close is FIN/ACK in each direction; the active closer sits in TIME_WAIT for 2 x MSL." },
            { title: "Reliability", body: "Cumulative ACKs and retransmission. Triple duplicate ACK triggers fast retransmit; silence triggers an RTO with exponential backoff." },
            { title: "Flow vs congestion", body: "rwnd protects the receiver, cwnd protects the network; in flight is at most min(rwnd, cwnd). AIMD: slow start doubles, avoidance adds 1 per RTT, loss halves (or resets to 1 on timeout)." },
            { title: "TCP vs UDP", body: "TCP is reliable, ordered and suffers head-of-line blocking; UDP is connectionless and unreliable, used for DNS, real-time media and as QUIC's base." },
          ]}
        />
      </Section>

      <Section id="interview" title="Interview questions">
        <InterviewQuestions
          items={[
            { level: "Easy", q: "Why does TCP need a three-way handshake instead of two messages?", a: "Both sides must choose and confirm an initial sequence number, and each must know the other can send and receive. SYN proves client-to-server, SYN-ACK proves server-to-client and acknowledges the client ISN, and the final ACK acknowledges the server ISN. The third message also protects against old duplicate SYNs establishing phantom connections." },
            { level: "Easy", q: "What is the difference between a port and a socket?", a: "A port is a 16-bit number selecting a process on a host. A socket is an endpoint (IP, port, protocol); a TCP connection is uniquely identified by the 4-tuple of both endpoints, so one listening port can hold many simultaneous connections." },
            { level: "Medium", q: "How does TCP detect and recover from a lost segment?", a: "The receiver sends cumulative ACKs for the next expected byte. Later segments arriving past a hole produce duplicate ACKs; after three, the sender fast-retransmits and halves cwnd. If no ACKs return at all, the retransmission timer fires, the segment is resent, the RTO doubles and cwnd resets to 1." },
            { level: "Medium", q: "Flow control vs congestion control?", a: "Flow control is end-to-end between sender and receiver: the receiver advertises rwnd so it is never overrun. Congestion control reacts to the network: the sender maintains cwnd from loss signals. The sender may have at most min(rwnd, cwnd) unacknowledged bytes." },
            { level: "Medium", q: "Why do many connections in TIME_WAIT appear on a busy client or proxy, and is it a problem?", a: "The side that closes first holds the 4-tuple for 2 x MSL. A client opening thousands of short connections to one server IP and port can exhaust ephemeral ports. Fixes: reuse connections (keep-alive, pooling), widen the port range, or let the server close first; do not just shorten the timer." },
            { level: "Hard", q: "Why can TCP's head-of-line blocking hurt HTTP/2, and how does HTTP/3 fix it?", a: "HTTP/2 multiplexes many requests over one TCP stream, so one lost packet stalls every request until the retransmission arrives. HTTP/3 uses QUIC, which gives each request its own stream with independent ordering over UDP, so a loss only delays the stream whose packet was lost." },
          ]}
        />
      </Section>
    </>
  );
}
