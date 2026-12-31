import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CongestionFigure, EncapsulationFigure, HandshakeFigure, ProtocolFigure } from "./widgets/tcp-ip";

/** Six envelopes, number 3 lost, and the note sent back after each one that arrives. */
function LostEnvelopePicture() {
  const notes = ["2", "3", "lost", "3", "3", "3"];
  return (
    <svg
      viewBox="0 0 252 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Six numbered envelopes. Number 3 is lost. The notes back say 2, 3, then 3 three more times, so only envelope 3 is sent again."
    >
      <text x={8} y={14} fontSize={11} fill="#52525b">
        envelopes sent
      </text>
      <text x={8} y={72} fontSize={11} fill="#52525b">
        notes back: “the next one I need”
      </text>
      {notes.map((note, i) => {
        const x = 8 + 40 * i;
        const lost = note === "lost";
        const repeat = i > 2;
        return (
          <g key={i}>
            <rect x={x} y={22} width={36} height={28} rx={4} fill={lost ? "#fef2f2" : "#eef2ff"} stroke={lost ? "#dc2626" : "#4f46e5"} strokeWidth={1.5} strokeDasharray={lost ? "4 3" : undefined} />
            <text x={x + 18} y={41} fontSize={13} textAnchor="middle" fill={lost ? "#b91c1c" : "#18181b"}>
              {i + 1}
            </text>
            <rect x={x} y={82} width={36} height={28} rx={4} fill={repeat ? "#ffedd5" : "#ffffff"} stroke={repeat ? "#ea580c" : "#a1a1aa"} strokeWidth={1.5} />
            <text x={x + 18} y={100} fontSize={lost ? 11 : 13} textAnchor="middle" fill={lost ? "#b91c1c" : "#18181b"}>
              {note}
            </text>
          </g>
        );
      })}
      <text x={126} y={136} fontSize={11} textAnchor="middle" fill="#c2410c">
        3 repeats of “3”: send 3 again
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A friend posts you a letter of 6 pages, one page per envelope. The post may lose an envelope, or deliver them in the wrong order. How can
          you still read the whole letter, in order?
        </p>
        <p>
          The internet has the same problem. It carries your data in small pieces, and pieces can be lost, doubled or mixed up. A set of rules called
          TCP numbers the pieces, sends notes back and sends lost pieces again.
        </p>
      </Lead>

      <BigIdea
        hook="Number every piece, and let the receiver keep saying which number it needs next."
        because="A gap then shows up as the same number asked for again and again. The sender can send only the missing piece."
        mnemonic="Number it, note it, send it again."
      >
        <LostEnvelopePicture />
      </BigIdea>

      <Section id="by-hand" title="Six envelopes and one gets lost" eyebrow="Start here">
        <p>
          Your friend puts a page number on every envelope. After each envelope that reaches you, you send back a note: “the next page I need”.
        </p>
        <p>Envelope 1 comes, so you write “2”. Envelope 2 comes, so you write “3”. Envelope 3 is lost. Then 4, 5 and 6 arrive, and you keep them.</p>
        <QuickCheck
          kind="predict"
          question="Envelope 6 has arrived, and page 3 is still missing. What does your note say?"
          options={["“7”, because 6 is the newest page", "“3”, the first page still missing", "“6”, the page you got last", "No note until page 3 comes"]}
          answer={1}
          explanation="“3”. The note does not name the newest page. It names the first page still missing."
        />
        <CompareTable head={["Envelope", "1", "2", "3", "4", "5", "6"]} rows={[["Your note", "2", "3", "lost", "3", "3", "3"]]} />
        <p>
          Your friend reads “3” after page 2. That is normal. Then “3” comes again, and again, and again: three repeats. So later pages arrive, but
          page 3 does not.
        </p>
        <p>
          Your friend sends page 3 again, and only page 3. You now hold pages 1 to 6, so your note says <strong>“7”</strong>. You have the whole
          letter, in order.
        </p>
        <p>
          <strong>How many envelopes at once?</strong> Your friend does not know how much the post can carry. So they start small and send more each
          time all the notes are back.
        </p>
        <CompareTable
          head={["Round", "1", "2", "3", "4"]}
          rows={[
            ["Sent", "1", "2", "4", "8"],
            ["Sent so far", "1", "3", "7", "15"],
          ]}
        />
        <p>That is 15 envelopes in 4 rounds. When an envelope gets lost, your friend sends fewer, then goes up slowly.</p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["An envelope with one piece", "segment: TCP’s piece of data. It travels inside a packet"],
            ["The number on it", "sequence number. Real TCP counts bytes (single characters), not pages"],
            ["The note “the next one I need”", "ACK (“I got it”). It is cumulative: it covers all before it"],
            ["The same note three more times", "three duplicate ACKs"],
            ["Sending page 3 again at once", "fast retransmit"],
            ["No note at all for a long time", "timeout: then send again"],
            ["How many may be on the way at once", "window"],
            ["1, then 2, 4, 8", "slow start"],
            ["“My table is full”: slow down for me", "flow control"],
            ["“The road is full”: slow down for the network", "congestion control"],
            ["A postcard: no number, no note back", "UDP, TCP’s simpler cousin"],
          ]}
        />
      </Section>

      <Section id="layers" title="Layers: an envelope inside an envelope" eyebrow="Basics">
        <p>
          Think of a parcel service. You write a letter. A clerk adds a room number, then a street address, then a label for the next van. Each
          helper does one job and trusts the next.
        </p>
        <p>
          Networks work the same way, in <strong>layers</strong>. Each layer adds its own <strong>header</strong>: the writing on its envelope. The
          seven-layer <strong>OSI model</strong> is the textbook list. The four-layer <strong>TCP/IP model</strong> is what the internet really uses.
        </p>
        <CompareTable
          head={["TCP/IP layer", "OSI layers", "Unit", "Adds", "Examples"]}
          rows={[
            ["Application", "7, 6, 5", "Message", "What the words mean", "HTTP, DNS, TLS, SSH"],
            ["Transport", "4", "Segment / datagram", "Ports, numbers, notes", "TCP, UDP"],
            ["Internet", "3", "Packet", "IP addresses, TTL", "IP, ICMP"],
            ["Link", "2, 1", "Frame", "MAC addresses, damage check", "Ethernet, Wi-Fi"],
          ]}
        />
        <p>The words in that table:</p>
        <ul>
          <li>
            <strong>HTTP</strong> asks for web pages. <strong>DNS</strong> is the phone book for names. <strong>TLS</strong> keeps data secret.{" "}
            <strong>SSH</strong> logs in to another computer. <strong>ICMP</strong> carries error reports and ping.
          </li>
          <li>
            A <strong>port</strong> is a door number inside one computer. An <strong>IP address</strong> is the address of the computer on the
            internet.
          </li>
          <li>
            A <strong>MAC address</strong> is the number of one network card, used only on the local link. A <strong>link</strong> is one hop, such as
            your laptop to your Wi-Fi box.
          </li>
          <li>
            <strong>TTL</strong> (time to live) counts how many more routers the packet may pass. A <strong>router</strong> is a box that passes
            packets from one network to the next.
          </li>
        </ul>
        <p>
          Wrapping on the way out is called <strong>encapsulation</strong>. The receiver removes the headers in the opposite order. In the figure,
          press the step buttons. Watch which fields change at the router (step 5).
        </p>
        <EncapsulationFigure />
        <Callout kind="intuition" title="MAC changes at every hop, IP stays">
          A MAC address only means something on one link. So every router builds a new frame with new MAC addresses. The IP addresses stay the same
          all the way, so each router knows where the packet is going. Only TTL drops, and a <strong>NAT</strong> box may rewrite addresses. NAT lets
          many home devices share one public address.
        </Callout>
        <QuickCheck
          question="A packet crosses three routers on its way to the server. Which header fields are guaranteed to be identical at the server and at the client's network card?"
          options={["Destination MAC", "TTL", "Source IP and TCP ports (without NAT)", "Frame check sequence"]}
          answer={2}
          explanation="The MAC addresses and the frame check sequence (the damage check) are written again on every link. TTL drops by one at every router. Only a NAT box changes the source IP or the ports."
        />
      </Section>

      <Section id="handshake" title="Start, send, lose, close" eyebrow="Core">
        <p>
          TCP gives a program a <strong>byte stream</strong>: bytes come out in the order they went in, with none missing. Before any data, both
          sides say hello. This is the <strong>three-way handshake</strong>:
        </p>
        <ol>
          <li>
            The client (the one who asks) sends <strong>SYN</strong>: “my numbering starts here”.
          </li>
          <li>
            The server (the one who answers) sends <strong>SYN-ACK</strong>: “got it, and mine starts here”.
          </li>
          <li>
            The client sends <strong>ACK</strong>: “got yours”.
          </li>
        </ol>
        <p>
          Each side picks its own <strong>initial sequence number</strong> (ISN), the number it starts counting from. Closing is polite too. Each side
          sends <strong>FIN</strong> (“I have no more to send”) and gets an ACK back.
        </p>
        <p>
          The figure has new numbers. The client starts at 1000, the server at 5000, and each piece has 100 bytes. <strong>RTT</strong> means round
          trip time: there and back once. Choose a loss, then step through.
        </p>
        <HandshakeFigure />
        <Callout kind="note" title="Going deeper: two ways to notice a loss">
          <p>
            <strong>Three duplicate ACKs</strong> mean later data is still arriving, so the sender resends at once. A <strong>timeout</strong> means
            silence, which is more worrying. Its timer is called the <strong>RTO</strong> (retransmission timeout). It is worked out from a smoothed
            average of recent RTTs, and it doubles after each failure.
          </p>
        </Callout>
        <Trap
          title="“ACK 1101 means piece number 1101 arrived”"
          wrong="The note says 1101, so byte 1101 is safely there."
          right="It says byte 1101 is the next one wanted. Everything before it arrived."
          why="An ACK is cumulative. It names the first gap, not the newest arrival."
        />
        <p>
          After the last ACK, the side that closed first waits a while. This state is called <strong>TIME_WAIT</strong>.
        </p>
        <QuickCheck
          question="Why does the client stay in TIME_WAIT after sending the final ACK?"
          options={[
            "To wait for the server to send more data",
            "In case the final ACK is lost and the server resends FIN, and to let old packets die before the same connection is reused",
            "To free the port for other connections as quickly as possible",
            "Because TCP requires a 3-second idle period",
          ]}
          answer={1}
          explanation="TIME_WAIT lasts 2 × MSL. MSL (maximum segment lifetime) is the longest a packet is expected to survive. The wait covers a lost last ACK. It also stops old copies from being mistaken for part of a new connection."
        />
      </Section>

      <Section id="control" title="Flow control vs congestion control" eyebrow="Core">
        <p>
          Picture pouring water into a bottle through a pipe. You can overflow the bottle, or you can burst the pipe. TCP guards against both with two
          limits, and obeys the smaller one.
        </p>
        <p>
          <strong>Flow control</strong> protects the receiver. It announces its free space, called <strong>rwnd</strong>.{" "}
          <strong>Congestion control</strong> protects the network. The sender keeps its own guess of what the network can carry, called{" "}
          <strong>cwnd</strong>.
        </p>
        <Formula
          tex={String.raw`\text{in flight} \le \min(\text{rwnd},\ \text{cwnd})`}
          where={[
            [String.raw`\text{in flight}`, "data sent but not yet confirmed by an ACK"],
            [String.raw`\text{rwnd}`, "receive window: the receiver's free space"],
            [String.raw`\text{cwnd}`, "congestion window: the sender's guess for the network"],
            [String.raw`\min`, "take the smaller one"],
          ]}
        >
          <strong>In words:</strong> if your table holds 5 envelopes and the post can take 8, send at most 5.
        </Formula>
        <p>
          The sender cannot see the network, so it tests it. At first cwnd doubles every round trip, like 1, 2, 4, 8. This is{" "}
          <strong>slow start</strong>. It begins small but grows fast.
        </p>
        <p>
          Doubling stops at a set size called <Tex>{String.raw`\text{ssthresh}`}</Tex> (slow start threshold). After that, cwnd grows by one segment
          per round trip. This is <strong>congestion avoidance</strong>. A loss makes cwnd drop sharply.
        </p>
        <p>
          Add a little, cut a lot: the name is <strong>AIMD</strong> (additive increase, multiplicative decrease). cwnd is counted in{" "}
          <strong>MSS</strong> (maximum segment size), the most data one segment can hold.
        </p>
        <p>
          A rough speed is <Tex>{String.raw`\text{cwnd}\cdot\text{MSS}/\text{RTT}`}</Tex>. <strong>In words:</strong> 10 segments of 1,460 bytes every
          0.1 seconds is 146,000 bytes a second.
        </p>
        <p>
          The figure uses bigger numbers: ssthresh starts at 32. Press Play, then add a loss and watch the line drop. It follows{" "}
          <strong>TCP Reno</strong>, a classic set of these rules.
        </p>
        <CongestionFigure />
        <QuickCheck
          question="In TCP Reno, cwnd is 40 MSS when three duplicate ACKs arrive. What are cwnd and ssthresh right after fast recovery?"
          options={["cwnd = 1, ssthresh = 20", "cwnd = 20, ssthresh = 20", "cwnd = 40, ssthresh = 40", "cwnd = 1, ssthresh = 40"]}
          answer={1}
          explanation="Both become half of the old window. The short repair phase after three duplicate ACKs is called fast recovery. A timeout is harsher: cwnd drops to 1 and slow start begins again."
        />
      </Section>

      <Section id="tcp-vs-udp" title="TCP vs UDP (and QUIC)" eyebrow="Advanced">
        <p>
          A postcard is quick to send, but nobody tells you if it got lost. <strong>UDP</strong> is like that. It adds only port numbers, a length
          and a damage check to IP. One UDP message is called a <strong>datagram</strong>.
        </p>
        <p>
          TCP&apos;s safety costs time. In the letter, pages 4 to 6 were on your table, but you could not read past the gap at page 3. This is{" "}
          <strong>head-of-line blocking</strong>: one lost piece holds back everything behind it.
        </p>
        <p>
          <strong>QUIC</strong> is a newer protocol built on top of UDP. It can carry several separate <strong>streams</strong> (lines of data) at
          once. In the figure, move the lost packet and the delay. Look for orange cells: data that arrived but must wait.
        </p>
        <ProtocolFigure />
        <Callout kind="tip" title="Why QUIC runs on UDP">
          TCP lives inside the operating system, and many network boxes expect it to behave in the old way. So changing TCP is very hard. QUIC runs as
          part of the application, over UDP, with TLS 1.3 encryption built in. <strong>HTTP/3</strong> uses it, so one lost packet need not stall
          every request on the page.
        </Callout>
      </Section>

      <Section id="sockets" title="Ports and sockets in code" eyebrow="Practical">
        <p>
          A port picks the program on a computer, like a flat number in a building. A <strong>socket</strong> is your program&apos;s end of a
          connection.
        </p>
        <p>
          One connection is named by four things, the <strong>4-tuple</strong>: source IP, source port, destination IP, destination port. So one
          server port can serve thousands of clients.
        </p>
        <p>
          The operating system runs the handshake for you. The code below starts a tiny server that sends back what it gets, then calls it from the
          same computer.
        </p>
        <CodeBlock
          lang="python"
          title="A tiny TCP echo server and client"
          code={`import socket, threading

srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)  # STREAM = TCP, DGRAM = UDP
srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
srv.bind(("127.0.0.1", 0))        # this computer only; port 0 = any free one
srv.listen(128)                   # callers may queue while waiting

def serve():
    conn, addr = srv.accept()     # addr = (client IP, client port)
    data = conn.recv(4096)        # up to 4096 bytes
    conn.sendall(data)            # send them back
    conn.close()                  # sends FIN

threading.Thread(target=serve, daemon=True).start()

c = socket.create_connection(srv.getsockname())  # SYN, SYN-ACK, ACK
c.sendall(b"hello")
print(c.recv(4096))
c.close()
srv.close()`}
          output={`b'hello'`}
        />
        <p>
          <strong>In words:</strong> the server waits in <code>accept()</code> on a background worker (<code>daemon=True</code>: it never keeps
          Python running). The client connects, sends the 5 bytes <code>b&quot;hello&quot;</code> (<code>b</code> means raw bytes) and prints the
          same 5 bytes coming back.
        </p>
        <Callout kind="note" title="Going deeper: SO_REUSEADDR">
          <p>
            On Linux, this line lets a restarted server use its port again while old connections sit in TIME_WAIT. Windows treats the option
            differently: there it can let two programs bind the same port.
          </p>
        </Callout>
        <Trap
          title="“two send() calls arrive as two recv() calls”"
          wrong={'send "hi", send "yo", then expect recv() to give "hi" and next "yo".'}
          right="Say where each message ends: put its length first, or a marker such as a new line. Then keep reading until you have it all."
          why="TCP is a stream of bytes, not a stream of messages. One recv() may return both, or only part of one."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How much data may a TCP sender have in flight?", back: "At most min(rwnd, cwnd): the smaller of the receiver's free space and the sender's guess for the network." },
            { front: "The three handshake messages, in order?", back: "SYN, SYN-ACK, ACK. They swap the two starting sequence numbers." },
            { front: "How does cwnd grow in the two phases?", back: "Slow start: doubles each round trip (1, 2, 4, 8). Congestion avoidance: adds 1 segment each round trip." },
            { front: "Why does the side that closes first wait in TIME_WAIT?", back: "To answer again if its last ACK was lost, and to let old packets die before the same 4-tuple is used again." },
            { front: "Why do three duplicate ACKs cause a resend without waiting?", back: "They show that later pieces are still arriving, so one piece is probably lost and the road still works." },
            { front: "Does ACK 3 mean “I got number 3”?", back: "No. It means “number 3 is the next one I need”. All before it arrived." },
            { front: "Do two send() calls always give two recv() calls?", back: "No. TCP is a byte stream. Add a length or an end marker to each message." },
            { front: "Letter: page 3 lost, pages 1, 2, 4, 5, 6 arrive. What are the notes?", back: "2, 3, 3, 3, 3. Then page 3 is sent again, and the note becomes 7." },
          ]}
        />
        <Connections
          items={[
            { href: "/os-networking/http-https", title: "HTTP and HTTPS", why: "The messages that ride on top of TCP or QUIC." },
            { href: "/os-networking/what-happens-url", title: "What happens when you type a URL", why: "DNS, the handshake and HTTP in one story." },
            { href: "/system-design/load-balancing", title: "Load balancing", why: "Sharing many connections between many servers." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Encapsulation", body: "Data gets a TCP header, then an IP header, then an Ethernet header and trailer. Routers build a new frame (MAC addresses, check) and lower TTL. Without NAT they leave the TCP segment alone." },
            { title: "Handshake and close", body: "SYN, SYN-ACK, ACK swap the starting numbers. Then both are ESTABLISHED (connected). Each side closes with FIN and ACK. The first to close waits in TIME_WAIT for 2 × MSL." },
            { title: "Reliability", body: "ACKs name the next byte wanted. Three duplicate ACKs: fast retransmit. Silence: the RTO timer fires, and each new failure doubles it." },
            { title: "Flow vs congestion", body: "rwnd protects the receiver, cwnd the network. Send at most min(rwnd, cwnd). Slow start doubles; avoidance adds 1 per round trip. A loss halves cwnd, or resets it to 1 on timeout." },
            { title: "TCP vs UDP", body: "TCP is reliable and ordered, but one gap holds back the rest. UDP has no connection and no resending. DNS, live video and QUIC use it." },
          ]}
        />
      </Section>

      <Section id="interview" title="Interview questions">
        <InterviewQuestions
          items={[
            {
              level: "Easy",
              q: "Why does TCP need a three-way handshake instead of two messages?",
              a: (
                <>
                  <strong>In short:</strong> both sides must know their starting number was received. SYN carries the client&apos;s ISN. SYN-ACK
                  confirms it and carries the server&apos;s ISN. The final ACK confirms the server&apos;s. Each side also learns that the other can
                  send and receive. The third message stops an old, late SYN from opening a ghost connection.
                </>
              ),
            },
            {
              level: "Easy",
              q: "What is the difference between a port and a socket?",
              a: (
                <>
                  <strong>In short:</strong> a port is a number, a socket is one end of a connection. The port is 16 bits and picks a program on a
                  computer. A socket is described by IP, port and protocol. A TCP connection is named by both ends (the 4-tuple). So one listening
                  port can hold many connections at once.
                </>
              ),
            },
            {
              level: "Medium",
              q: "How does TCP detect and recover from a lost segment?",
              a: (
                <>
                  <strong>In short:</strong> the notes back stop moving forward, so the sender sends the piece again. The receiver sends cumulative
                  ACKs for the next byte it expects. Pieces after a gap cause duplicate ACKs. After three, the sender fast-retransmits and halves
                  cwnd. If no ACKs come at all, the timer fires. The segment is resent, the RTO doubles and cwnd resets to 1.
                </>
              ),
            },
            {
              level: "Medium",
              q: "Flow control vs congestion control?",
              a: (
                <>
                  <strong>In short:</strong> one protects the receiver, the other protects the network. In flow control, the receiver advertises rwnd,
                  so it is never flooded. In congestion control, the sender keeps cwnd and shrinks it when it sees loss. It may have at most
                  min(rwnd, cwnd) unconfirmed bytes.
                </>
              ),
            },
            {
              level: "Medium",
              q: "Why do many connections in TIME_WAIT appear on a busy client or proxy, and is it a problem?",
              a: (
                <>
                  <strong>In short:</strong> whoever closes first must hold the connection&apos;s name for 2 × MSL. A client that opens thousands of
                  short connections to one server IP and port can run out of its temporary (<strong>ephemeral</strong>) ports. Fixes: reuse
                  connections (keep-alive, pooling), widen the port range, or let the server close first. Do not just shorten the timer. (A{" "}
                  <strong>proxy</strong> is a middle server that makes calls for others.)
                </>
              ),
            },
            {
              level: "Hard",
              q: "Why can TCP's head-of-line blocking hurt HTTP/2, and how does HTTP/3 fix it?",
              a: (
                <>
                  <strong>In short:</strong> HTTP/2 puts all requests into one TCP stream, so one gap stops them all. Every request waits until the
                  lost packet is resent. HTTP/3 uses QUIC over UDP. There each request has its own stream with its own order. A loss delays only the
                  streams that had data in the lost packet.
                </>
              ),
            },
          ]}
        />
      </Section>
    </>
  );
}
