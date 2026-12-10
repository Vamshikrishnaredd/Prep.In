import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { CapacityCalculator, LatencyNumbers, MagnitudeDrill, WorkedExample } from "./widgets/capacity-estimation";

export default function CapacityEstimation() {
  return (
    <>
      <Lead>
        <p>
          Five minutes into most system design interviews you will be asked &quot;roughly how much traffic and data is this?&quot;. The goal is
          not precision; it is getting the right <strong>order of magnitude</strong> fast, because that decides the design: one database or a
          sharded cluster, a cache or not, a CDN or not. Here you will learn the method, the handful of numbers to memorize, and practice until it
          is automatic.
        </p>
      </Lead>

      <Section id="method" title="The method: four numbers from a few assumptions" eyebrow="Basics">
        <StepsList
          items={[
            { title: "State assumptions out loud", body: "Daily active users, actions per user per day, read:write ratio, object sizes, retention, peak factor." },
            { title: "Traffic", body: "Average QPS = daily actions ÷ 86,400; split reads and writes; multiply by a peak factor (2–3× is typical, more for spiky events)." },
            { title: "Storage", body: "New data per day × retention × replication factor. Separate blobs (photos, video) from metadata." },
            { title: "Bandwidth", body: "QPS × payload size, × 8 for bits. Ingress from writes, egress from reads." },
            { title: "Servers and memory", body: "Peak QPS ÷ per-server capacity at ~70% utilization; cache memory ≈ the hot fraction of daily reads." },
          ]}
        />
        <Formula
          label="The one formula you use most"
          tex={String.raw`\text{QPS} = \frac{\text{DAU} \times \text{actions per user per day}}{86{,}400} \approx \frac{\text{DAU} \times \text{actions}}{10^5}`}
        >
          A day has 86,400 seconds; rounding to 100,000 makes the arithmetic mental and errs on the safe side by only 14%. Useful corollary: 1
          million requests a day is about 12 requests per second.
        </Formula>
        <CapacityCalculator />
        <QuickCheck
          question="A service receives 1 billion requests per day, spread evenly. Roughly what is the average QPS?"
          options={["About 1,200/s", "About 12,000/s", "About 120,000/s", "About 1.2 million/s"]}
          answer={1}
          explanation={
            <>
              10⁹ ÷ 86,400 ≈ 11,574/s, so about 12k QPS on average. With a 2–3× peak factor, plan for 25–35k QPS. A quick sanity anchor: 1M/day ≈
              12/s, so 1B/day ≈ 12k/s.
            </>
          }
        />
      </Section>

      <Section id="latency-numbers" title="Latency numbers every engineer should know" eyebrow="Core">
        <p>
          Estimates also cover time. Knowing how long the basic operations take lets you predict whether a design can meet its latency target
          before you build it.
        </p>
        <LatencyNumbers />
        <ul>
          <li>
            <strong>Memory is fast, the network is slow, disks are slower.</strong> A RAM reference is ~100 ns; a round trip inside a datacenter
            ~0.5 ms (5,000× more); a cross-continent round trip ~150 ms.
          </li>
          <li>
            <strong>Sequential beats random.</strong> HDDs do ~100 random seeks per second but stream 100+ MB/s, which is why databases append to
            logs and LSM trees batch writes.
          </li>
          <li>
            <strong>Round trips add up.</strong> Thirty sequential calls at 1 ms each is 30 ms; to another region at 80 ms each it is 2.4 s. Batch,
            parallelize, or move the data closer.
          </li>
        </ul>
        <Callout kind="note">
          <p>
            These classic figures date from around 2012. Modern NVMe SSDs read 4 KB randomly in tens of microseconds and datacenter round trips are
            often 100–500 µs. Quote ranges and orders of magnitude, not exact values. Bandwidth anchors: 1 Gbps ≈ 125 MB/s; 10 Gbps ≈ 1.25 GB/s.
          </p>
        </Callout>
      </Section>

      <Section id="handy-numbers" title="Powers of two and other handy numbers" eyebrow="Core">
        <CompareTable
          head={["Power of two", "Approx.", "Name", "Unit"]}
          rows={[
            ["2¹⁰ = 1,024", "10³", "thousand", "1 KB"],
            ["2²⁰ ≈ 1.05 million", "10⁶", "million", "1 MB"],
            ["2³⁰ ≈ 1.07 billion", "10⁹", "billion", "1 GB"],
            ["2⁴⁰ ≈ 1.1 trillion", "10¹²", "trillion", "1 TB"],
            ["2⁵⁰ ≈ 1.13 quadrillion", "10¹⁵", "quadrillion", "1 PB"],
          ]}
          caption="The 2¹⁰ ≈ 10³ rounding error grows (2.4% at KB, 12.6% at PB), which is irrelevant at estimation precision."
        />
        <CompareTable
          head={["Quantity", "Value", "Use it for"]}
          rows={[
            ["Seconds per day", "86,400 ≈ 10⁵", "Daily counts → QPS"],
            ["Seconds per month", "≈ 2.6 × 10⁶", "Monthly counts → QPS"],
            ["Seconds per year", "≈ 3.15 × 10⁷ (≈ π × 10⁷)", "Yearly counts, retention"],
            ["Sizes", "ASCII char 1 B, int 4 B, timestamp 8 B, UUID 16 B", "Row and record sizes"],
            ["Media", "Photo 200 KB–3 MB; 1080p video at 5 Mbps ≈ 2.25 GB/hour", "Blob storage and bandwidth"],
            ["99.9% uptime", "≈ 8.8 hours of downtime / year", "Availability targets"],
            ["99.99% uptime", "≈ 53 minutes / year", ""],
            ["99.999% uptime", "≈ 5.3 minutes / year", ""],
          ]}
        />
        <MagnitudeDrill />
      </Section>

      <Section id="worked-example" title="Worked example: a photo-sharing app" eyebrow="In practice">
        <p>
          Here is the estimate an interviewer hopes to see for an Instagram-like service. Commit to a guess at each step before the answer
          appears: building the instinct is the point.
        </p>
        <WorkedExample />
        <p>The same estimate as a few lines of code, which is a good habit when you can run it:</p>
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
        <p>Then turn numbers into decisions. This is the part that earns credit:</p>
        <CompareTable
          head={["If the estimate says…", "…it suggests"]}
          rows={[
            ["Writes under ~1k/s, data under ~1 TB", "A single relational primary (plus a replica for failover) is fine"],
            ["Reads in the tens of thousands per second", "A cache in front of the database; read replicas"],
            ["Read:write ratio of 100:1 or more", "Optimize the read path: denormalize, precompute, cache aggressively"],
            ["Writes beyond one primary, or data beyond one machine", "Partition (shard) the data"],
            ["Blobs in TB to PB", "Object storage (S3-like), not the database; store only metadata in the DB"],
            ["Egress in tens of Gbps or more", "A CDN serves static content from the edge"],
            ["Spiky peaks many times the average", "Autoscaling, queues to absorb bursts, rate limits"],
          ]}
        />
        <Callout kind="pitfall">
          <p>
            The classic mistakes: mixing bits and bytes (bandwidth is quoted in bits), forgetting the peak factor, forgetting replication in
            storage, and false precision (&quot;1,157.4 QPS&quot;). Say &quot;about a thousand uploads a second, a few thousand at peak&quot; and
            move on.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "QPS", body: "Daily actions ÷ 86,400 (≈ 10⁵). 1M/day ≈ 12/s; 1B/day ≈ 12k/s. Multiply by 2–3× for peak." },
            { title: "Storage", body: "Items/day × size × 365 × years × replicas. Keep blobs and metadata separate." },
            { title: "Bandwidth", body: "QPS × size × 8 bits. 1 Gbps ≈ 125 MB/s. Big egress means CDN." },
            { title: "Servers", body: "Peak QPS ÷ (per-server QPS × ~70%), plus N+1 for failures." },
            { title: "Latency ladder", body: "RAM ~100 ns, SSD read ~100 µs, DC round trip ~0.5 ms, HDD seek ~10 ms, cross-continent ~150 ms." },
            { title: "Powers", body: "2¹⁰ ≈ 10³: KB, MB, GB, TB, PB step by 1,000. Day ≈ 10⁵ s, year ≈ 3 × 10⁷ s." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "10M daily users each make 10 requests a day. What QPS should you design for?",
            a: (
              <p>
                10⁷ × 10 = 10⁸ requests/day; ÷ 86,400 ≈ 1,160/s average. With a 2–3× peak factor, design for roughly 3k QPS. That is a handful of app
                servers, so the interesting questions are about the data layer, not raw request volume.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "A link is 1 Gbps. How long does it take to transfer 1 TB?",
            a: (
              <p>
                1 Gbps = 125 MB/s. 1 TB ÷ 125 MB/s = 8,000 s ≈ 2.2 hours, at full line rate with no overhead. That is why bulk data migrations of
                petabytes ship on physical devices or run over many parallel links for days.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Estimate storage and cache memory for a URL shortener with 100M new links a month, kept for 5 years.",
            a: (
              <>
                <p>
                  Links: 100M × 12 × 5 = 6B. At ~500 bytes each (long URL, short key, timestamps, owner) that is 3 TB, ~9 TB with 3× replication.
                  A 7-character base62 key gives 62⁷ ≈ 3.5 trillion keys, plenty.
                </p>
                <p>
                  Traffic: 100M/month ÷ 2.6M s ≈ 40 writes/s; with 100:1 reads, ~4k redirects/s (≈ 333M/day). Caching the hottest 20% of a day&apos;s
                  requests: 0.2 × 333M × 500 B ≈ 33 GB, which fits in one cache node&apos;s RAM (use a small cluster for availability).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A page makes 30 sequential calls to a service in another region with an 80 ms round trip. What is the latency and how do you fix it?",
            a: (
              <p>
                30 × 80 ms = 2.4 s before any server work: unacceptable. Fixes, in order of impact: colocate the service or replicate its data in the
                caller&apos;s region (calls drop to ~0.5 ms each); batch the 30 calls into one request; issue independent calls in parallel (latency
                becomes the slowest call, ~80 ms); cache results close to the caller.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How much memory would a cache need for a news feed with 200M DAU who each load their feed 10 times a day?",
            a: (
              <p>
                Clarify what is cached: feed pages (lists of post IDs) or post bodies. Say we cache each active user&apos;s precomputed feed as 500
                post IDs × 8 bytes = 4 KB. For 200M users that is 800 GB, plus overhead (~2×) ≈ 1.6 TB: a cache cluster of a few dozen nodes with 64
                GB each. Post bodies are shared across users; caching the hottest few million posts at ~1 KB is only a few GB. Traffic: 200M × 10 ÷
                86,400 ≈ 23k feed loads/s average, ~70k at peak, which the cache absorbs.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Estimate the storage and ingest bandwidth for video uploads at YouTube scale.",
            a: (
              <>
                <p>
                  <strong>Assumption:</strong> the commonly quoted figure is ~500 hours of video uploaded per minute, i.e. 720,000 hours a day.
                </p>
                <p>
                  <strong>Size:</strong> 1080p at ~5 Mbps is 5 × 3,600 / 8 ≈ 2.25 GB/hour, so ~1.6 PB/day of source video. Transcoding into several
                  resolutions and codecs roughly doubles it, and 3× replication (or ~1.5× with erasure coding) multiplies again: on the order of 5–10
                  PB per day, a few exabytes per year.
                </p>
                <p>
                  <strong>Ingest:</strong> 1.6 PB/day ÷ 86,400 ≈ 19 GB/s ≈ 150 Gbps average. <strong>Implications:</strong> blob storage with tiering
                  (cold storage for rarely watched videos), an asynchronous transcoding pipeline fed by a queue, and a CDN for playback, where egress
                  dwarfs ingest.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your estimate says 2 PB per year. The interviewer asks how confident you are. How do you sanity-check it?",
            a: (
              <p>
                Find which assumption dominates (usually object size or the fraction of users who write) and say how the answer moves if it is off
                by 2× or 10×. Cross-check two ways: top-down (users × actions × size) versus bottom-up (per-server or per-user storage, known public
                figures for similar products). Check units (bits vs bytes, decimal vs binary) and that replication and indexes are included. Then
                state what would change in the design if you were 10× off: at 200 TB a large replicated cluster; at 20 PB, tiered object storage.
                Order-of-magnitude confidence is the goal.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
