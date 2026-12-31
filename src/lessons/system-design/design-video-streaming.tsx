import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { BeThePlayer, CdnShelf, ManyHands, VideoSums } from "./widgets/design-video-streaming";

function PiecesPicture() {
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A film in six pieces, each in a large and a small size. The player takes three small pieces, then steps up to three large ones."
    >
      <g fill="#ede9fe" stroke="#7c3aed">
        <rect x={8} y={48} width={36} height={30} />
        <rect x={48} y={48} width={36} height={30} />
        <rect x={88} y={48} width={36} height={30} />
      </g>
      <g fill="#7c3aed" stroke="#7c3aed">
        <rect x={128} y={48} width={36} height={30} />
        <rect x={168} y={48} width={36} height={30} />
        <rect x={208} y={48} width={36} height={30} />
      </g>
      <g fill="#ca8a04" stroke="#a16207">
        <rect x={8} y={100} width={36} height={18} />
        <rect x={48} y={100} width={36} height={18} />
        <rect x={88} y={100} width={36} height={18} />
      </g>
      <g fill="#fef9c3" stroke="#a16207">
        <rect x={128} y={100} width={36} height={18} />
        <rect x={168} y={100} width={36} height={18} />
        <rect x={208} y={100} width={36} height={18} />
      </g>
      <path d="M26 109H106L146 63H226" fill="none" stroke="#18181b" strokeWidth={2} />
      <g fontSize={10} fill="#3f3f46">
        <text x={8} y={16}>one film, in pieces of 4 seconds</text>
        <text x={8} y={40}>large pieces</text>
        <text x={8} y={136}>small pieces</text>
        <text x={140} y={136}>line gets faster</text>
      </g>
    </svg>
  );
}

const PLAYLISTS = `# the main list: which qualities exist
#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=4000000
small/list.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=12000000
large/list.m3u8

# large/list.m3u8: which pieces exist
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:4
#EXTINF:4.0,
piece001.ts
#EXTINF:4.0,
piece002.ts
#EXT-X-ENDLIST`;

const PLAYER = `PIECE = 4                        # seconds of film in one piece
SIZES = {"small": 2, "large": 6}  # MB per piece
speeds = [1, 1, 2, 2, 0.5, 0.5, 2, 2]  # MB per second

def choose(last_speed):
    if last_speed and SIZES["large"] / last_speed < PIECE:
        return "large"
    return "small"

buffer, stopped, last = 0.0, 0.0, None
for n, speed in enumerate(speeds, start=1):
    pick = choose(last)
    seconds = SIZES[pick] / speed           # time to fetch
    stop = 0.0 if n == 1 else max(0.0, seconds - buffer)
    buffer = max(0.0, buffer - seconds) + PIECE
    stopped += stop
    last = speed
    print(n, pick, "took", seconds, "stop", stop, "buffer", buffer)
print("stopped in total:", stopped)`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You press play on your phone, and a film starts almost at once. On a train the picture turns blurry, then sharp again. How does it manage that?
        </p>
        <p>
          Here you design that service. People upload videos, and others watch them on any phone and any line.
        </p>
      </Lead>

      <BigIdea
        hook="Cut the film into short pieces, keep each piece in several sizes, and let the player pick a size for every piece."
        because="A short piece is a small promise. If the line changes, the next piece can be a different size."
      >
        <PiecesPicture />
      </BigIdea>

      <Section id="by-hand" title="One film, two sizes, a slow line" eyebrow="Start here">
        <p>
          Take a film and cut it into pieces that each play for 4 seconds. Make every piece twice: a small one of 2 MB (megabytes) and a large, sharper one of 6 MB.
        </p>
        <p>
          Your line first brings 1 MB each second. While one piece plays, you fetch the next one.
        </p>
        <QuickCheck
          kind="predict"
          question="The line brings 1 MB a second. You always fetch the large 6 MB piece. Each piece plays for 4 seconds. What do you see?"
          options={["A smooth film", "A stop of 2 seconds at every new piece", "A stop of 6 seconds at every new piece", "The film never starts"]}
          answer={1}
          explanation="The next piece needs 6 seconds to arrive. The piece on screen lasts only 4. So you see a still picture for 6 − 4 = 2 seconds."
        />
        <p>Now work out all four cases. The last column says what happens after the first piece.</p>
        <CompareTable
          head={["Line", "Piece", "Fetch time", "While playing"]}
          rows={[
            ["1 MB/s", "small, 2 MB", "2 s", "smooth"],
            ["1 MB/s", "large, 6 MB", "6 s", "2 s stops"],
            ["2 MB/s", "small, 2 MB", "1 s", "smooth"],
            ["2 MB/s", "large, 6 MB", "3 s", "smooth"],
          ]}
          caption="Fetch time = size of the piece ÷ speed of the line."
        />
        <p>
          So before each piece, the player asks one question. <em>Which is the largest piece that arrives in less than 4 seconds?</em> At 1 MB a second it is the small one. At 2 MB a second it is the large one.
        </p>
        <p>
          Someone must make all those pieces. Say the film has 60 pieces, so it lasts 4 minutes. Preparing one piece takes a machine 2 minutes. One machine needs 60 × 2 = 120 minutes. Ten machines, working side by side, need 12 minutes.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A 4-second piece of film", "segment"],
            ["The small and large versions", "quality levels, or renditions"],
            ["Data per second of film: small 4, large 12 megabits", "bitrate"],
            ["Choosing a size for each piece", "adaptive bitrate streaming"],
            ["The list of all pieces and sizes", "manifest, or playlist"],
            ["Film already fetched but not yet played", "buffer"],
            ["The picture standing still", "rebuffering"],
            ["Making the versions from the upload", "transcoding"],
          ]}
        />
        <p>
          A byte is 8 bits. So the small piece is 2 × 8 ÷ 4 = 4 megabits a second.
        </p>
      </Section>

      <Section id="requirements" title="What must it do?" eyebrow="Ask first">
        <p>
          First agree on the job, and leave out comments, search and payments. <strong>Functional</strong> needs say what the system does. <strong>Non-functional</strong> needs say how well it does it.
        </p>
        <CompareTable
          head={["It must do", "It must do it well"]}
          rows={[
            ["Let a person upload a video", "A broken upload does not start again from zero"],
            ["Let anyone watch it", "Works on small and large screens, on slow and fast lines"],
            ["Show title, owner and a small preview picture", "The film starts quickly, ideally within a second or two"],
            ["Count views", "Few stops; a view count may be a little late"],
          ]}
        />
      </Section>

      <Section id="sums" title="Rough sums before design" eyebrow="Numbers first">
        <p>
          The case used one film. Now use the numbers of a large service. These are assumptions for practice, not figures from a real company.
        </p>
        <CompareTable
          head={["Assume", "Value"]}
          rows={[
            ["Uploads a day", "100,000"],
            ["Length of each", "5 minutes"],
            ["Bitrate of the uploaded original", "10 Mbit/s"],
            ["Hours watched a day", "10 million"],
            ["Average viewing bitrate", "3 Mbit/s"],
          ]}
        />
        <p>
          One original is 300 seconds × 10 megabits = 3,000 megabits, or 375 MB. All uploads of a day make 37.5 TB (terabytes, a million MB each).
        </p>
        <Formula
          tex={String.raw`\text{bytes out a day} = \frac{\text{hours} \times 3600 \times \text{bitrate}}{8}`}
          phoneTex={String.raw`\begin{aligned}\text{bytes out a day} &= \text{hours} \times 3600 \\ &\quad \times \text{bitrate} \div 8\end{aligned}`}
          label="Outgoing data"
          where={[
            [String.raw`\text{hours}`, "hours watched in one day, by everyone together"],
            ["3600", "seconds in an hour"],
            [String.raw`\text{bitrate}`, "bits of film for each second played"],
            ["8", "bits in one byte"],
          ]}
        >
          <strong>In words:</strong> 10 million hours × 3,600 seconds × 3 million bits ÷ 8 is 13.5 PB a day (a petabyte is 1,000 TB). Spread over 86,400 seconds, that is about 1.25 terabits a second.
        </Formula>
        <p>
          That is an average. Evenings are busier, so a peak of two or three times as much is a sensible guess.
        </p>
        <VideoSums />
        <p>
          Watching is almost all the traffic. People watch 10 million hours for about 8,300 hours uploaded, roughly 1,200 to 1. So design the watching path first for scale, and keep it cheap.
        </p>
      </Section>

      <Section id="simple" title="The simple version, and what breaks" eyebrow="Start small">
        <p>
          The first design is one server, and it breaks as the service grows. It saves each uploaded file on its disk. To watch, a phone downloads that one file from it.
        </p>
        <CompareTable
          head={["What breaks", "Why", "The fix"]}
          rows={[
            ["Slow lines stop", "One large size for every line", "Several sizes, cut into pieces"],
            ["Uploads fail", "One break means starting again", "Upload in parts"],
            ["Converting is slow", "One machine does it all", "A queue and many workers"],
            ["The server drowns", "Terabits leave from one place", "Copies near viewers"],
            ["A disk dies or fills", "One disk holds everything", "Object storage"],
          ]}
        />
        <p>
          <strong>Object storage</strong> is a service that keeps huge numbers of files, each under a name. It usually keeps several copies, or enough spare pieces to rebuild a lost one.
        </p>
      </Section>

      <Section id="upload" title="Upload and converting" eyebrow="Getting films in">
        <p>
          Do not push big files through your app servers. Ask the app server for permission, then send the bytes straight to object storage.
        </p>
        <p>
          The app server hands out a <strong>signed address</strong>: a web address that lets you upload one named file for a short time. The phone sends the file in <strong>parts</strong>, say 8 MB each. If the train enters a tunnel, only the missing parts are sent again.
        </p>
        <StepsList
          items={[
            { title: "Ask", body: "The phone says “I want to upload”. The server writes a line in its database: new video, state = uploading. It returns a video ID and signed addresses." },
            { title: "Send", body: "The phone uploads the parts to object storage. A retry sends the same part again, which does no harm." },
            { title: "Finish", body: "The phone says “done”. Storage joins the parts. The server marks the video as processing and puts a message on a queue." },
            { title: "Convert", body: "A splitter cuts the original into pieces. It adds one job for each piece and each quality level. Free workers take jobs." },
            { title: "Publish", body: "When every job is done, one step writes the manifest, marks the video ready and tells the uploader." },
          ]}
        />
        <p>
          A <Link href="/system-design/message-queues" className="text-indigo-700 underline">queue</Link> is a line where jobs wait. A <strong>worker</strong> is a machine that takes one job, does it, and takes the next. A worker may crash halfway. So the queue hands the job out again if nobody confirms it.
        </p>
        <p>
          That means a job can run twice. Make it <strong>idempotent</strong>: running it again gives the same file under the same name. A job that keeps failing goes to a side tray for a person to check.
        </p>
        <p>
          How long does converting take? If all jobs take equally long, the busiest worker decides.
        </p>
        <Formula
          tex={String.raw`T = \left\lceil \frac{J}{W} \right\rceil \times m`}
          label="Time until one film is ready"
          where={[
            ["T", "minutes until every job is done"],
            ["J", "number of jobs: pieces × quality levels"],
            ["W", "number of workers"],
            ["m", "minutes for one job"],
            [String.raw`\lceil\ \rceil`, "round up to a whole number"],
          ]}
        >
          <strong>In words:</strong> our film has 60 jobs for one quality. With 10 workers, each does 6 jobs of 2 minutes, so T = 12. With 2 qualities there are 120 jobs, and 10 workers need 24 minutes.
        </Formula>
        <p>Watch what one more worker is worth.</p>
        <ManyHands />
        <Trap
          title="“Twice the workers always means half the time”"
          wrong="60 jobs and 60 workers take 2 minutes. So 120 workers take 1 minute."
          right="It still takes 2 minutes. There are only 60 jobs, and one job cannot be shared between two workers."
          why="Speed-up stops when jobs run out. Cutting and writing the manifest also take time."
        />
        <Callout kind="note" title="Going deeper: making the start faster">
          The smallest quality is usually the quickest to make. You can publish the video when it is ready, and add sharper levels later. The uploader sees the film sooner, but early viewers see it blurrier.
        </Callout>
      </Section>

      <Section id="playing" title="Playing the film" eyebrow="The player decides">
        <p>
          The player first fetches the <strong>manifest</strong>, a text file listing the qualities and pieces. Then it fetches pieces one by one over plain HTTP, the same <Link href="/os-networking/http-https" className="text-indigo-700 underline">request language</Link> web pages use.
        </p>
        <p>
          Two common standards are <strong>HLS</strong> (HTTP Live Streaming, from Apple) and <strong>DASH</strong> (Dynamic Adaptive Streaming over HTTP, an open standard). This text shows what HLS lists for our film, cut to two pieces.
        </p>
        <CodeBlock lang="text" title="HLS playlists (two files)" code={PLAYLISTS} />
        <p>
          <strong>In words:</strong> the main list offers 4,000,000 bits a second (small) and 12,000,000 (large). Each has its own list of 4-second pieces. <code>ENDLIST</code> means no more pieces will come.
        </p>
        <p>
          Why can the player switch size at any piece? Video mostly stores <em>changes</em> from nearby pictures. A <strong>keyframe</strong> is a full picture that needs no other. Every piece starts with one, and all sizes are cut at the same moments. So piece 8 in large follows piece 7 in small cleanly.
        </p>
        <p>
          The player cannot know the future speed. It guesses from how fast recent pieces arrived. Keep that in mind for the next question.
        </p>
        <QuickCheck
          kind="predict"
          question="The line is fast, so the player fetches large pieces. Then the train enters a tunnel and the line slows a lot. Can the picture stop, although the player adapts?"
          options={["No, it switches to small in time", "Yes, the large piece already being fetched may arrive too late", "No, the server pushes a small piece instead", "Only if the manifest is lost"]}
          answer={1}
          explanation="The player learns of the slow line only after a piece crawls in. That piece was chosen at the old speed. A full buffer can cover the gap. The figure below shows it: pick Train tunnel."
        />
        <p>
          The figure uses the same 2 MB and 6 MB pieces. It starts with the case: 1 MB a second, then 2. Try other lines. Watch the buffer and the stops.
        </p>
        <BeThePlayer />
        <p>This code is a tiny player. It picks a size from the last speed and tracks the buffer.</p>
        <CodeBlock
          lang="python"
          title="player.py"
          code={PLAYER}
          output={`1 small took 2.0 stop 0.0 buffer 4.0
2 small took 2.0 stop 0.0 buffer 6.0
3 small took 1.0 stop 0.0 buffer 9.0
4 large took 3.0 stop 0.0 buffer 10.0
5 large took 12.0 stop 2.0 buffer 4.0
6 small took 4.0 stop 0.0 buffer 4.0
7 small took 1.0 stop 0.0 buffer 7.0
8 large took 3.0 stop 0.0 buffer 8.0
stopped in total: 2.0`}
        />
        <p>
          <strong>In words:</strong> at piece 5 the last speed was 2, so it asked for large. The line had dropped to 0.5, so 6 MB took 12 seconds. The buffer held 10 seconds, leaving a 2-second stop.
        </p>
        <Trap
          title="“The server watches your line and picks the quality”"
          wrong="The server keeps track of each viewer's speed and sends the right size."
          right="The player measures its own speed and asks for a piece by name. The server only hands out files."
          why="Plain files need no memory of viewers, so any server or cache can answer."
        />
        <Callout kind="note" title="Going deeper: real players use more signals">
          Many players look at the buffer as well as the speed. With a nearly empty buffer they play safe and pick small. With a full one they dare to go larger. They also avoid jumping up and down at every piece.
        </Callout>
      </Section>

      <Section id="cdn" title="Keep copies near the viewer" eyebrow="Serving at scale">
        <p>
          A far server is slow, and 1.25 terabits a second is too much for one place. A <strong>CDN</strong> (content delivery network) is many servers spread around the world that keep copies of files.
        </p>
        <p>
          A viewer asks a nearby CDN server. If it has the piece, that is a <strong>hit</strong>. If not, that is a <strong>miss</strong>: it fetches the piece from your storage, called the <strong>origin</strong>, and keeps a copy. This is <Link href="/system-design/caching" className="text-indigo-700 underline">caching</Link>.
        </p>
        <p>
          Views are very uneven. Some films are watched all the time, most hardly ever. So a small shelf can serve most views.
        </p>
        <QuickCheck
          kind="predict"
          question="A service has 1,000 films. Film number r by popularity gets views in proportion to 1/r. A cache keeps the top 100 films, one tenth. Roughly what share of views does it serve?"
          options={["10%", "30%", "70%", "99%"]}
          answer={2}
          explanation="About 69%. The first few films get a huge share, and the long tail gets little each. The figure below computes it for any number of films."
        />
        <p>
          The figure assumes that exact pattern, and films of equal size. Real popularity differs. Choose how many films to keep, then send a viewer to a popular or a rare one.
        </p>
        <CdnShelf />
        <p>
          Now the grown design is complete. App servers check logins and hand out addresses. A database holds <strong>metadata</strong>: title, owner, state and manifest address. Object storage holds the files, workers convert them, and the CDN serves them. The heavy video bytes never pass through your app servers.
        </p>
      </Section>

      <Section id="corners" title="Hard corners" eyebrow="Beyond the basics">
        <CompareTable
          head={["Corner", "What to say"]}
          rows={[
            ["Live video", "Pieces are made while the event happens. Shorter pieces cut the delay, but leave a thinner buffer, so more risk of stops. Everyone wants the same newest piece, so the CDN matters even more."],
            ["Counting views", "Send a small event for each view into a stream (a long, ordered log of events). Add them up in batches. The number is rough and a little late, which is usually fine. Filter repeats and bots."],
            ["Paid films", "Encrypt the pieces. The player asks a licence server for the key after it checks you paid. This is called DRM (digital rights management). It makes copying harder, not impossible."],
            ["Preview pictures", "Workers cut them from the video as extra jobs. Store them like other files and serve them by CDN."],
            ["Deleting", "Mark it deleted first, so nobody new can start it. Then remove files, and tell the CDN to drop its copies."],
            ["Start time", "Fetch the first piece small: in our case 1 second at 2 MB/s, not 3. Keep manifests and first pieces near viewers."],
          ]}
        />
        <p>
          Watch cost as well. Rare films need not sit in every quality. Keep the original and a few common levels. Make the others only if people ask, or move old files to cheaper, slower storage.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "What rule did the player use in our two-size case?", back: "Take the largest piece that arrives in less than 4 seconds. At 1 MB/s that is the 2 MB piece; at 2 MB/s the 6 MB one." },
            { front: "Why cut a film into short pieces?", back: "The player can change quality at each piece, caches can store small files, and converting can run side by side." },
            { front: "60 jobs of 2 minutes on 10 workers: how long?", back: "60 ÷ 10 = 6 jobs each. 6 × 2 = 12 minutes." },
            { front: "Bytes watched per day, as a formula?", back: "Hours watched × 3,600 × bits per second ÷ 8." },
            { front: "Does the server choose your video quality?", back: "No. The player measures its speed and asks for the piece it wants." },
            { front: "Can an adaptive player still stop?", back: "Yes. A large piece chosen before the line slowed may arrive after the buffer is empty." },
            { front: "Why does a small CDN cache help so much?", back: "Views are very uneven. A few popular films get most of them." },
            { front: "Why does every piece start with a keyframe?", back: "It is a full picture, so playing can begin there, also after a change of size." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/caching", title: "Caching", why: "What a CDN does with popular pieces." },
            { href: "/system-design/message-queues", title: "Message queues", why: "Handing converting jobs to workers." },
            { href: "/system-design/capacity-estimation", title: "Capacity estimation", why: "The same rough sums for any design." },
            { href: "/os-networking/http-https", title: "HTTP and HTTPS", why: "How each piece is asked for." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Pieces and sizes", body: "Cut into short segments. Keep several bitrates, cut at the same moments, each piece starting with a keyframe." },
            { title: "The player decides", body: "It reads the manifest, measures speed and buffer, and picks each next piece." },
            { title: "Upload straight to storage", body: "Signed address, parts, retries. App servers carry only small messages." },
            { title: "Convert side by side", body: "Queue, many workers, one idempotent job per piece and quality. Then publish the manifest." },
            { title: "Serve from nearby", body: "Watching dwarfs uploading. A CDN serves popular films; the origin serves misses." },
            { title: "Size it", body: "Example: 37.5 TB of originals in and 13.5 PB out each day, about 1.25 Tbit/s on average." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is a film cut into pieces?",
            a: (
              <p>
                <strong>In short:</strong> so that quality can change while you watch. Each segment exists in several bitrates, so the player picks one at a time. Small files are also easy to cache, to retry and to convert side by side. Very short pieces add requests; very long ones react slowly.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why do you need a CDN for video?",
            a: (
              <p>
                <strong>In short:</strong> to serve viewers from a place close to them. In our sums about 1.25 terabits a second leaves on average. A CDN spreads that load and shortens the wait. It usually fetches a popular piece once, then reuses it.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does the player choose the quality?",
            a: (
              <p>
                <strong>In short:</strong> it picks the best size it expects to arrive in time. The manifest gives each rendition&apos;s bitrate. The player estimates throughput (data per second) from recent pieces and checks the buffer. With little buffer it stays low; with plenty it moves up. A sudden drop can still cause rebuffering.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you handle an upload that breaks halfway?",
            a: (
              <p>
                <strong>In short:</strong> send the file in parts and resend only what is missing. On return it asks which parts arrived. Sending a part twice is safe. Unfinished uploads are cleaned up after some days.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you convert videos quickly?",
            a: (
              <p>
                <strong>In short:</strong> split the work and run it side by side. Cut the original at keyframes, queue one job per piece and quality, and add workers as the queue grows. Jobs are idempotent and retried. The manifest is written only when all needed jobs are done.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What changes for live streaming compared with stored video?",
            a: (
              <p>
                <strong>In short:</strong> you must convert while the event is happening. Converting must keep pace with the event, or the delay keeps growing. The list of pieces grows as you go, and the player reloads it. Shorter pieces or partial pieces lower delay but leave less buffer. All viewers want the newest piece, so the CDN should fetch it once and share it.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you count views on a very popular video?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> collect view events and add them up later, not one database write per view.
                </p>
                <p>
                  The player sends an event after some seconds of watching. Events go to a stream, split into partitions (separate lanes) so that one popular video does not overload one machine. Workers total them in short windows and add the totals to the database. Remove repeats by event ID, and filter bots. The shown number is slightly behind; billing needs a stricter, exact pipeline.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
