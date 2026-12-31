import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CapacityCalculator, LatencyNumbers, MagnitudeDrill, WorkedExample } from "./widgets/capacity-estimation";

/** Cups of tea in each of 4 hours (200, 80, 60, 60) and the average line at 100. 1 cup = 0.6 px. */
function TeaHoursPicture() {
  // [left edge, top of the bar, cups]
  const bars = [[24, 40, 200], [76, 112, 80], [128, 124, 60], [180, 124, 60]];
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Four bars for four hours: 200, 80, 60 and 60 cups. A dashed line marks the average of 100. The first bar is twice as high as the line."
    >
      {bars.map(([x, top, cups], i) => (
        <g key={x}>
          <rect x={x} y={top} width={36} height={160 - top} fill={cups > 100 ? "#ea580c" : "#a5b4fc"} />
          <text x={x + 18} y={cups > 100 ? top - 6 : top - 3} fontSize={11} textAnchor="middle" fill="#3f3f46">
            {cups}
          </text>
          <text x={x + 18} y={174} fontSize={10} textAnchor="middle" fill="#52525b">
            hour {i + 1}
          </text>
        </g>
      ))}
      <line x1={16} y1={160} x2={228} y2={160} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={16} y1={100} x2={228} y2={100} stroke="#4f46e5" strokeWidth={2} strokeDasharray="5 4" />
      <text x={228} y={93} fontSize={11} textAnchor="end" fill="#4338ca">
        average 100
      </text>
      <text x={84} y={20} fontSize={11} fill="#52525b">
        cups in each hour
      </text>
    </svg>
  );
}

export default function CapacityEstimation() {
  return (
    <>
      <Lead>
        <p>
          You are arranging tea for a wedding. There are 200 guests, and tea is served for 4 hours. How many tea urns do you book? How much milk do
          you buy?
        </p>
        <p>
          You do not need the exact number of cups. You guess a few things and multiply. Builders of apps do the same, to see how many computers they
          need.
        </p>
      </Lead>

      <BigIdea
        hook="Guess a few numbers, multiply, and plan for the busiest hour, not the average one."
        because="The answer only has to be roughly right. A factor of 2 or 3 is fine. A factor of 100 changes what you would build."
      >
        <TeaHoursPicture />
      </BigIdea>

      <Section id="by-hand" title="Tea for 200 guests" eyebrow="Start here">
        <p>
          Say each guest drinks 2 cups, which is 400 cups. But the crowd is uneven. Half of the cups, 200, are drunk in the first hour. One urn makes
          60 cups an hour.
        </p>
        <QuickCheck
          kind="predict"
          question="400 cups, 4 hours, 200 of them in the first hour. One urn makes 60 cups an hour. How many urns do you book?"
          options={["2 urns", "4 urns", "7 urns", "1 urn"]}
          answer={1}
          explanation="4 urns: the first hour needs 200 ÷ 60 = 3.3. The average says 2, and then you get a long line."
        />
        <CompareTable
          head={["Step", "Sum", "Result"]}
          rows={[
            ["All cups", "200 × 2", "400 cups"],
            ["Average hour", "400 ÷ 4", "100 cups"],
            ["First hour", "half of 400", "200 cups"],
            ["Urns", "200 ÷ 60 = 3.3", "4 urns"],
            ["Milk", "400 × 100 ml", "40 litres"],
          ]}
          caption="With 2 urns you make only 120 cups in hour 1."
        />
        <p>
          Each number is a guess you can change. In Python, <code>math.ceil</code> rounds up to a whole number:
        </p>
        <CodeBlock
          title="The tea sum"
          code={`import math

guests, cups_each, hours = 200, 2, 4
cups = guests * cups_each
average = cups / hours      # cups in a normal hour
peak = 200                  # cups in the first hour
urn = 60                    # cups one urn makes per hour

print("cups:", cups)
print(f"average: {average:.0f} per hour, peak factor {peak / average:.0f}")
print("urns for the average:", math.ceil(average / urn))
print("urns for the peak:", math.ceil(peak / urn))
print(f"milk: {cups * 100 / 1000:.0f} litres")`}
          output={`cups: 400
average: 100 per hour, peak factor 2
urns for the average: 2
urns for the peak: 4
milk: 40 litres`}
        />
        <p>
          <strong>In words:</strong> the busy hour has 200 cups, twice the average, so 4 urns. <code>:.0f</code> prints no decimals.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Guests", "users"],
            ["Cups per guest", "requests per user (a request is one question sent to the app)"],
            ["Cups per hour", "QPS, “queries per second”: requests in one second"],
            ["The first hour", "the peak, the busiest time"],
            ["Twice the average", "peak factor"],
            ["One urn", "a server, a computer that answers"],
            ["The milk you must hold", "storage"],
            ["The whole rough sum", "back-of-the-envelope estimate"],
          ]}
        />
      </Section>

      <Section id="method" title="The method: four numbers from a few assumptions" eyebrow="Basics">
        <p>
          For an app, ask how many requests, how much data to keep and move, and how many machines. The rough size decides the design.
        </p>
        <p>
          Sizes are counted in <strong>bytes</strong> (B). One letter of plain English takes 1 byte. KB, MB, GB, TB and PB each step up by about
          1,000. <strong>DAU</strong> means daily active users: the people who use the app in a day. In counts, M is million and B is billion.
        </p>
        <StepsList
          items={[
            {
              title: "State assumptions out loud",
              body: "DAU and actions per user per day. Reads per write (a write saves data, a read fetches it). Item size, years kept (retention) and peak factor.",
            },
            {
              title: "Traffic",
              body: "Average QPS = actions in a day ÷ 86,400 (the seconds in a day). Count reads and writes separately. Multiply by a peak factor: 2–3× is typical, more for sudden events like a match final.",
            },
            {
              title: "Storage",
              body: "New data per day × days you keep it × number of copies (the replication factor). Count big files, called blobs (photos, video), apart from metadata (the small facts about them).",
            },
            {
              title: "Bandwidth",
              body: "QPS × size of one answer or upload, × 8 to turn bytes into bits. Ingress is data coming in (writes). Egress is data going out (reads).",
            },
            {
              title: "Servers and memory",
              body: "Peak QPS ÷ what one server can do at about 70% busy. A cache (a fast copy kept in memory, RAM) is sized to the popular part of a day’s reads.",
            },
          ]}
        />
        <Formula
          label="The one formula you use most"
          tex={String.raw`\text{QPS} = \frac{\text{DAU} \times \text{actions per user per day}}{86{,}400} \approx \frac{\text{DAU} \times \text{actions}}{10^5}`}
          where={[
            [String.raw`86{,}400`, "seconds in one day"],
            [String.raw`10^5`, "100,000, an easy stand-in for 86,400"],
          ]}
        >
          <strong>In words:</strong> all the actions of one day, shared over the seconds of that day. At the wedding: 200 × 2 ÷ 4 = 100 cups
          an hour. For an app, 1 million requests a day is about 12 per second. Dividing by 100,000 is easy in your head. It gives about 14%
          less than the true value, so do not treat it as a safety margin.
        </Formula>
        <p>Pick a preset, move one slider, and watch.</p>
        <CapacityCalculator />
        <QuickCheck
          question="A service receives 1 billion requests per day, spread evenly. Roughly what is the average QPS?"
          options={["About 1,200/s", "About 12,000/s", "About 120,000/s", "About 1.2 million/s"]}
          answer={1}
          explanation={
            <>
              10⁹ ÷ 86,400 ≈ 11,574/s, so about 12k (12,000) QPS on average. With a 2–3× peak factor, plan for about 23–35k QPS. A handy anchor: 1M
              a day ≈ 12/s, so 1B a day ≈ 12k/s.
            </>
          }
        />
        <Trap
          title="“size the servers for the average”"
          wrong="400 cups over 4 hours is 100 an hour, so 2 urns."
          right="The busy hour has 200 cups: 4 urns. Multiply average QPS by the peak factor."
        />
      </Section>

      <Section id="latency-numbers" title="Latency numbers every engineer should know" eyebrow="Core">
        <p>
          Fetching sugar from your pocket, the kitchen or another town takes very different times. Computers are the same. The wait for one answer is
          called <strong>latency</strong>. Knowing these waits tells you if a design can be fast enough before you build it.
        </p>
        <p>
          The units get 1,000 times smaller each step: second, millisecond (ms), microsecond (µs), nanosecond (ns). An SSD is a disk with no moving
          parts. An HDD is a spinning disk. Click a row to compare.
        </p>
        <LatencyNumbers />
        <ul>
          <li>
            <strong>Memory is fast; network and disks are far slower.</strong> Reading from memory (RAM) takes ~100 ns. A there-and-back message (a{" "}
            <strong>round trip</strong>) inside one data centre takes ~0.5 ms, 5,000× more. Across continents it takes ~150 ms.
          </li>
          <li>
            <strong>Reading in order beats jumping around.</strong> A spinning disk does ~100 jumps (seeks) a second. Read in order, it gives over
            100 MB a second. So databases add new data to the end of a file.
          </li>
          <li>
            <strong>Round trips add up.</strong> Thirty calls, one after another, at 1 ms each make 30 ms. At 80 ms each, to a far region, they make
            2.4 s. So group them into one call, send them together, or move the data closer.
          </li>
        </ul>
        <Callout kind="note" title="Going deeper: these figures are old">
          <p>
            They date from around 2012. Modern NVMe SSDs read a random 4 KB in tens of microseconds. Data centre round trips are often 100–500 µs.
            Quote ranges. 1 Gbps ≈ 125 MB/s; 10 Gbps ≈ 1.25 GB/s. LSM trees (a storage design) save writes in batches.
          </p>
        </Callout>
      </Section>

      <Section id="handy-numbers" title="Powers of two and other handy numbers" eyebrow="Core">
        <p>2¹⁰ is ten 2s multiplied: 1,024. That is close to 10³.</p>
        <CompareTable
          head={["Power of two", "Approx.", "Name", "Unit"]}
          rows={[
            ["2¹⁰ = 1,024", "10³", "thousand", "1 KB"],
            ["2²⁰ ≈ 1.05 million", "10⁶", "million", "1 MB"],
            ["2³⁰ ≈ 1.07 billion", "10⁹", "billion", "1 GB"],
            ["2⁴⁰ ≈ 1.1 trillion", "10¹²", "trillion", "1 TB"],
            ["2⁵⁰ ≈ 1.13 quadrillion", "10¹⁵", "quadrillion", "1 PB"],
          ]}
          caption="The gap grows from 2.4% at KB to 12.6% at PB. For a rough estimate it does not matter."
        />
        <p>
          <strong>Uptime</strong> is the share of time a service works.
        </p>
        <CompareTable
          head={["Quantity", "Value", "Use it for"]}
          rows={[
            ["Seconds per day", "86,400 ≈ 10⁵", "Daily counts → QPS"],
            ["Seconds per month", "≈ 2.6 × 10⁶", "Monthly counts → QPS"],
            ["Seconds per year", "≈ 3.15 × 10⁷ (≈ π × 10⁷)", "Yearly counts, retention"],
            ["Sizes", "plain letter 1 B, int (whole number) 4 B, time 8 B, UUID (a long ID) 16 B", "Row and record sizes"],
            ["Media", "Photo 200 KB–3 MB; HD video (1080p) at 5 Mbps ≈ 2.25 GB per hour", "File storage and bandwidth"],
            ["99.9% uptime", "≈ 8.8 hours down per year", "Availability targets"],
            ["99.99% uptime", "≈ 53 minutes per year", ""],
            ["99.999% uptime", "≈ 5.3 minutes per year", ""],
          ]}
        />
        <p>Guess first, then click.</p>
        <MagnitudeDrill />
      </Section>

      <Section id="worked-example" title="Worked example: a photo-sharing app" eyebrow="In practice">
        <p>
          Now leave the wedding. Picture an app like Instagram, with its own numbers. Guess each step first. A{" "}
          <strong>CDN</strong> is a set of copy servers near users. <strong>Blob storage</strong> is a service built for big files.
        </p>
        <WorkedExample />
        <p>
          Here are the same sums in code. <code>500e6</code> means 500 million. In the output, <code>:,.0f</code> adds commas and drops decimals.
        </p>
        <CodeBlock
          title="Photo app estimate"
          code={`DAY = 86_400
dau, uploads_per_user, views_per_user = 500e6, 0.2, 100
photo_bytes, served_bytes, peak, replicas = 2e6, 200e3, 2, 3

upload_qps = dau * uploads_per_user / DAY
view_qps = dau * views_per_user / DAY
storage_day = dau * uploads_per_user * photo_bytes
egress_bps = view_qps * served_bytes * 8

print(f"upload QPS: {upload_qps:,.0f} (peak {upload_qps * peak:,.0f})")
print(f"view QPS: {view_qps:,.0f} (peak {view_qps * peak:,.0f})")
print(f"photo storage/day: {storage_day / 1e12:.0f} TB")
print(f"photo storage/year x3: {storage_day * 365 * replicas / 1e15:.0f} PB")
print(f"egress: {egress_bps / 1e9:.0f} Gbps")`}
          output={`upload QPS: 1,157 (peak 2,315)
view QPS: 578,704 (peak 1,157,407)
photo storage/day: 200 TB
photo storage/year x3: 219 PB
egress: 926 Gbps`}
        />
        <p>
          <strong>In words:</strong> 500M users × 0.2 is 100M photos a day, or 1,157 a second. At 2 MB each, that is 200 TB a day.
        </p>
        <p>
          Then turn numbers into decisions. The <strong>primary</strong> is the database that takes writes; a{" "}
          <strong>replica</strong> is a copy.
        </p>
        <CompareTable
          head={["If the estimate says…", "…it suggests"]}
          rows={[
            ["Writes under ~1k/s, data under ~1 TB", "One SQL database is fine, plus a replica to take over if it fails"],
            ["Reads in the tens of thousands per second", "A cache in front of the database; extra copies that serve reads (read replicas)"],
            ["100 or more reads for each write", "Make reads cheap: keep copies of data together, prepare answers early, cache a lot"],
            ["More writes or data than one machine can take", "Split the data across machines (partition, or shard)"],
            ["Big files in TB to PB", "Object storage (S3-like), not the database; the database keeps only their details"],
            ["Egress in tens of Gbps or more", "A CDN serves unchanging files from near the user"],
            ["Peaks many times the average", "Add servers automatically (autoscaling), hold bursts in a queue, limit how fast one user may ask"],
          ]}
        />
        <Callout kind="tip">
          <p>
            Files are counted in bytes, links in bits: 100 MB/s is 800 Mbps. Count the copies in storage. Say “about a thousand uploads a second”,
            not “1,157.4”.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How do you turn requests per day into average QPS?", back: "Divide by 86,400, the seconds in a day. About 10⁵ for head sums. 1M a day ≈ 12/s." },
            { front: "How do you estimate storage?", back: "New items per day × size of one × days kept × number of copies." },
            { front: "QPS and answer size are known. Bandwidth?", back: "QPS × size in bytes × 8 = bits per second." },
            { front: "Why plan for the peak and not the average?", back: "Requests bunch up. At the wedding the first hour had 200 cups, twice the average of 100." },
            { front: "Why is a rough answer enough?", back: "It only has to pick the design. An error of 2 or 3 times rarely changes it. An error of 100 times does." },
            { front: "Is a 1 Gbps link 1 gigabyte per second?", back: "No. It is 1 gigabit per second, about 125 MB/s." },
            { front: "Is storage the size of the data alone?", back: "No. Multiply by the number of copies. With 3 copies, 3 TB of links takes about 9 TB." },
            { front: "200 guests, 2 cups each, half in hour 1, urn = 60 an hour. Urns?", back: "400 cups. First hour 200. 200 ÷ 60 = 3.3, so 4 urns." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/scaling-basics", title: "Scaling basics", why: "What to do when one server is not enough for your peak." },
            { href: "/system-design/caching", title: "Caching", why: "The popular part of your reads is what goes into memory." },
            { href: "/system-design/replication-sharding", title: "Replication and sharding", why: "When the storage estimate is too big for one machine." },
            { href: "/system-design/design-url-shortener", title: "Design a URL shortener", why: "The same sums, used in a full design." },
            { href: "/system-design/design-video-streaming", title: "Case study: video streaming", why: "Sums where the outgoing traffic is almost everything." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "QPS", body: "Daily actions ÷ 86,400 (≈ 10⁵). 1M a day ≈ 12/s; 1B a day ≈ 12k/s. Multiply by 2–3× for the peak." },
            { title: "Storage", body: "Items per day × size × 365 × years × copies. Count big files and their details apart." },
            { title: "Bandwidth", body: "QPS × size × 8 bits. 1 Gbps ≈ 125 MB/s. Big egress means a CDN." },
            { title: "Servers", body: "Peak QPS ÷ (QPS of one server × 70%), plus one spare for failures (N+1)." },
            { title: "Latency ladder", body: "RAM ~100 ns, SSD read ~100 µs, data centre round trip ~0.5 ms, spinning disk seek ~10 ms, cross-continent ~150 ms." },
            { title: "Powers", body: "2¹⁰ ≈ 10³: KB, MB, GB, TB, PB step by 1,000. A day ≈ 10⁵ s, a year ≈ 3 × 10⁷ s." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "10M daily users each make 10 requests a day. What QPS should you design for?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 3,000 requests a second at the busiest time.
                </p>
                <p>
                  10⁷ × 10 = 10⁸ requests a day. ÷ 86,400 ≈ 1,160/s on average. With a 2–3× peak factor, design for roughly 3k QPS. A handful of app
                  servers can do that. So the interesting questions are about the data layer, not the request count.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "A link is 1 Gbps. How long does it take to transfer 1 TB?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a little over 2 hours.
                </p>
                <p>
                  1 Gbps = 125 MB/s. 1 TB ÷ 125 MB/s = 8,000 s ≈ 2.2 hours, if the link is fully used with nothing extra. So moves of petabytes
                  ship on physical devices, or run over many links side by side for days.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Estimate storage and cache memory for a URL shortener with 100M new links a month, kept for 5 years.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 9 TB of disk with copies, and about 33 GB of cache.
                </p>
                <p>
                  Links: 100M × 12 × 5 = 6B. At ~500 bytes each (long URL, short key, times, owner) that is 3 TB, ~9 TB with 3 copies. A short key of
                  7 characters uses letters and digits (62 choices, called base62). 62⁷ ≈ 3.5 trillion keys, which is plenty.
                </p>
                <p>
                  Traffic: 100M a month ÷ 2.6M s ≈ 40 writes/s. With 100 reads per write, ~4k redirects/s (≈ 333M a day). Cache the hottest 20% of a
                  day&apos;s requests: 0.2 × 333M × 500 B ≈ 33 GB. That fits in one cache server&apos;s RAM. Use a small group so one failure does not
                  stop you.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A page makes 30 sequential calls to a service in another region with an 80 ms round trip. What is the latency and how do you fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 2.4 seconds of waiting; bring the service close, or stop calling one by one.
                </p>
                <p>
                  30 × 80 ms = 2.4 s before any server work. Fixes, biggest effect first. Put the service, or a copy of its data, in the caller&apos;s
                  region (each call drops to ~0.5 ms). Send the 30 calls as one request (batching). Run calls that do not depend on each other at the
                  same time (the wait becomes the slowest one, ~80 ms). Keep answers in a cache near the caller.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How much memory would a cache need for a news feed with 200M DAU who each load their feed 10 times a day?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 1.6 TB, spread over a few dozen cache servers.
                </p>
                <p>
                  First ask what is cached: feed pages (lists of post IDs) or the posts themselves. Say we cache each user&apos;s ready-made feed as
                  500 post IDs × 8 bytes = 4 KB. For 200M users that is 800 GB. Extra bookkeeping (about 2×) makes ~1.6 TB: a few dozen servers with
                  64 GB each. Posts are shared by many users. Caching the hottest few million at ~1 KB is only a few GB. Traffic: 200M × 10 ÷ 86,400
                  ≈ 23k feed loads/s on average, ~70k at peak, which the cache takes.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Estimate the storage and ingest bandwidth for video uploads at YouTube scale.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> several petabytes of new data a day, and about 150 Gbps coming in.
                </p>
                <p>
                  <strong>Assumption:</strong> the commonly quoted figure is ~500 hours of video uploaded each minute, which is 720,000 hours a day.
                </p>
                <p>
                  <strong>Size:</strong> 1080p at ~5 Mbps is 5 × 3,600 / 8 ≈ 2.25 GB per hour, so ~1.6 PB a day of original video. Making extra
                  versions in other sizes and formats (transcoding) roughly doubles it. Then 3 copies multiply it again. Erasure coding (extra check
                  pieces instead of full copies) costs only ~1.5×. That gives about 5–10 PB a day, a few exabytes (1,000 PB each) a year.
                </p>
                <p>
                  <strong>Ingest:</strong> 1.6 PB a day ÷ 86,400 ≈ 19 GB/s ≈ 150 Gbps on average. <strong>So you need:</strong> file storage with a
                  cheap slow tier for rarely watched videos, a queue (a waiting line of jobs) that feeds transcoding later, and a CDN for watching.
                  Data going out is far larger than data coming in.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your estimate says 2 PB per year. The interviewer asks how confident you are. How do you sanity-check it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> I am sure of the rough size, and I test the guess that matters most.
                </p>
                <p>
                  Find the assumption that drives the answer, usually item size or the share of users who write. Say how the answer moves if it is off
                  by 2× or 10×. Check it two ways: from the top (users × actions × size) and from the bottom (storage per user or per server, or
                  public figures for similar products). Check units (bits or bytes, 1,000 or 1,024). Check that copies and indexes (lookup lists the
                  database keeps) are counted. Then say what changes if you are 10× off: at 200 TB, a large cluster with copies; at 20 PB, object
                  storage with cheap tiers.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
