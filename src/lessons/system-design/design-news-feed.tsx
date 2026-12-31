import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { MergeLists, PostTravels, TimeOrScore, WalkOrCopy } from "./widgets/design-news-feed";

function FeedPicture() {
  return (
    <svg
      viewBox="0 0 260 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="On the left Ben walks to four boards. On the right four friends each drop a copy into one letter box."
    >
      <path d="M92 70L48 27M92 72L48 57M92 76L48 87M92 78L48 117" fill="none" stroke="#2563eb" strokeWidth={1.5} />
      <path d="M170 27L206 66M170 57L206 72M170 87L206 80M170 117L206 86" fill="none" stroke="#ea580c" strokeWidth={1.5} />
      <line x1={130} y1={10} x2={130} y2={160} stroke="#d4d4d8" />
      <g fill="#eef2ff" stroke="#2563eb">
        <rect x={12} y={17} width={36} height={20} rx={3} />
        <rect x={12} y={47} width={36} height={20} rx={3} />
        <rect x={12} y={77} width={36} height={20} rx={3} />
        <rect x={12} y={107} width={36} height={20} rx={3} />
      </g>
      <g fill="#ffedd5" stroke="#ea580c">
        <rect x={150} y={19} width={20} height={16} />
        <rect x={150} y={49} width={20} height={16} />
        <rect x={150} y={79} width={20} height={16} />
        <rect x={150} y={109} width={20} height={16} />
        <rect x={206} y={56} width={40} height={40} rx={4} />
      </g>
      <circle cx={102} cy={74} r={11} fill="#dbeafe" stroke="#2563eb" />
      <g fontSize={11} fill="#18181b">
        <text x={102} y={100} textAnchor="middle">Ben</text>
        <text x={226} y={80} textAnchor="middle">box</text>
        <text x={65} y={152} textAnchor="middle" fontWeight="bold">walk (pull)</text>
        <text x={195} y={152} textAnchor="middle" fontWeight="bold">copy (push)</text>
      </g>
    </svg>
  );
}

const SQL = `SELECT p.id, p.author_id, p.body, p.created_at
FROM posts AS p
JOIN follows AS f ON f.followee_id = p.author_id   -- people I follow
WHERE f.follower_id = 42                           -- I am user 42
ORDER BY p.created_at DESC                         -- newest first
LIMIT 20;                                          -- one screen`;

const PUSH = `from collections import deque

followers = {"asha": ["ben", "dev"], "bala": ["ben"]}
# each box keeps only the 3 newest post numbers
boxes = {"ben": deque(maxlen=3), "dev": deque(maxlen=3)}

def post(author, post_id):
    for reader in followers[author]:
        boxes[reader].appendleft(post_id)    # newest at the front
    print(f"post {post_id} by {author}, copies: {len(followers[author])}")

post("asha", 1)
post("bala", 2)
post("asha", 3)
post("bala", 4)

for name, box in boxes.items():
    print(name, list(box))`;

const MERGE = `import heapq
from itertools import islice

# newest first; a bigger post number means a newer post
ben_box = [98, 91, 84, 77, 60]     # pushed here by normal friends
mia = [95, 80, 79]                 # a star: pulled at read time
raj = [99, 70]                     # another star

def page(older_than, size=6):
    merged = heapq.merge(ben_box, mia, raj, reverse=True)
    older = (p for p in merged if p < older_than)
    return list(islice(older, size))  # stop after one screen

first = page(older_than=1000)
cursor = first[-1]                 # the oldest post shown
print("page 1:", first)
print("cursor:", cursor)
print("page 2:", page(older_than=cursor))`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You open an app and see new notes from people you follow. The app has millions of people. How does your list appear so fast?
        </p>
        <p>
          We design that list, called a <strong>news feed</strong>. The big choice is when to do the work.
        </p>
      </Lead>

      <BigIdea
        hook="Either you walk to every friend when you look, or every friend drops a copy in your box when they write."
        because="Reading happens far more often than writing, so copying early usually pays. A writer with a huge crowd breaks that rule."
      >
        <FeedPicture />
      </BigIdea>

      <Section id="by-hand" title="Ben and four boards" eyebrow="Start here">
        <p>
          Ben follows 4 friends. Each friend writes 1 note a day on their own board. Ben looks for news 10 times a day.
        </p>
        <ul>
          <li><strong>Way 1, walk:</strong> at every look, Ben walks to all 4 boards. That is 10 × 4 = 40 walks a day.</li>
          <li><strong>Way 2, copy:</strong> every friend drops a copy of each note into Ben&apos;s letter box. That is 4 copies. Ben opens one box 10 times. In total, 4 + 10 = 14 small jobs.</li>
        </ul>
        <p>Here we count one walk, one copy or one box opening as one job.</p>
        <QuickCheck
          kind="predict"
          question="Dev also follows 4 people, who write 1 note a day each. But Dev looks only once a day. Which way is less work for Dev?"
          options={["Copying", "Walking", "Both are exactly equal", "Copying, because it is always cheaper"]}
          answer={1}
          explanation="Walking costs 1 × 4 = 4 jobs. Copying costs 4 copies + 1 opening = 5 jobs. Copies made for someone who rarely looks are partly wasted."
        />
        <CompareTable
          head={["Reader", "Looks a day", "Walk jobs", "Copy jobs"]}
          rows={[
            ["Ben", "10", "40", "14"],
            ["Dev", "1", "4", "5"],
          ]}
          caption="Walk = looks × 4. Copy = 4 copies + looks."
        />
        <p>
          Now add a film star with 1,000 followers. The star writes one note. Way 2 must make 1,000 copies for that one note. Try other numbers below.
        </p>
        <WalkOrCopy />
        <SubHeading>Now give the parts their names</SubHeading>
        <p>
          <strong>Fan-out</strong> means one thing spreading to many places. A <strong>follower</strong> is a person who follows you.
        </p>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Walk to the boards when you look", "fan-out on read, or pull"],
            ["Drop copies when someone writes", "fan-out on write, or push"],
            ["The letter box kept ready for Ben", "precomputed feed (made before you ask)"],
            ["The star with a huge crowd", "celebrity problem"],
            ["Copies for most, walking for stars", "hybrid"],
          ]}
        />
      </Section>

      <Section id="requirements" title="What must it do?" eyebrow="Ask first">
        <p>
          In an interview, agree on the job before you draw boxes. Here is a small, clear version.
        </p>
        <CompareTable
          head={["It must", "How well"]}
          rows={[
            ["Let you post a note, maybe with a picture", "A saved post must not be lost"],
            ["Let you follow and unfollow people", "The change shows within seconds"],
            ["Show posts from people you follow, newest or best first", "Opens in a blink; a few seconds late is fine"],
          ]}
        />
        <p>
          That last line is a gift. A feed that may be slightly <strong>stale</strong> (behind the newest data) lets you copy in the background. A bank balance would not allow that so easily.
        </p>
        <p>Say what you leave out: comments, search, adverts and private chat.</p>
      </Section>

      <Section id="sums" title="Rough sums" eyebrow="Numbers first">
        <p>
          We now leave Ben&apos;s tiny case for a big app. These are assumed numbers, not facts about any company:
        </p>
        <ul>
          <li>10 million people use it each day.</li>
          <li>Each opens the feed 10 times a day.</li>
          <li>Each writes 1 post a day.</li>
          <li>Each has 200 followers on average. If all follows stay inside this group, each also follows 200 on average.</li>
        </ul>
        <Formula
          tex={String.raw`\text{per second} = \frac{\text{per day}}{86{,}400}`}
          label="From a day to a second"
          where={[[String.raw`86{,}400`, "seconds in one day"]]}
        >
          <strong>In words:</strong> 10 million × 10 = 100 million feed reads a day, about 1,200 a second. 10 million posts × 200 followers = 2 billion copies a day, about 23,000 a second.
        </Formula>
        <p>Now compare the two ways for the whole app.</p>
        <CompareTable
          head={["Way", "Work a day", "A second"]}
          rows={[
            ["Pull", "20 billion", "230,000"],
            ["Push", "2.1 billion", "24,000"],
          ]}
          caption="Pull: 100 million reads × 200 people looked up. Push: 2 billion copies + 100 million box reads."
        />
        <p>
          Push does about ten times less work here. A copy and a look-up do not cost exactly the same, so treat this as rough. Busy hours are higher than the average, often by a few times.
        </p>
        <p>
          More on such sums is in <Link href="/system-design/capacity-estimation" className="text-indigo-700 underline">capacity estimation</Link>.
        </p>
      </Section>

      <Section id="simple" title="The simple version: ask the database" eyebrow="Start small">
        <p>
          Keep two tables. <code>posts</code> holds every post once. <code>follows</code> holds pairs: who follows whom. A <strong>join</strong> matches rows of two tables (see <Link href="/sql/joins" className="text-indigo-700 underline">joins</Link>).
        </p>
        <p>This SQL builds the feed of user 42 at the moment of asking.</p>
        <CodeBlock lang="sql" title="feed.sql" code={SQL} />
        <p>
          <strong>In words:</strong> find the people user 42 follows, take their posts, sort by time, keep 20. This is pull.
        </p>
        <p>
          For a small app this is a good design. Add an <strong>index</strong> (a sorted helper list) on the author and time of posts. See <Link href="/sql/indexes-query-plans" className="text-indigo-700 underline">indexes and query plans</Link>.
        </p>
        <p>
          It breaks when it grows. Each read now gathers posts from about 200 authors and sorts them. At 1,200 reads a second, that is the 230,000 author look-ups from the table above. And the posts may sit on many machines.
        </p>
      </Section>

      <Section id="push-pull" title="Push, pull, and the mix" eyebrow="The core decision">
        <p>
          Push moves the work from reading to writing. The author should not wait for 200 copies. So the post is saved once, and one job goes on a <Link href="/system-design/message-queues" className="text-indigo-700 underline">queue</Link> (a waiting line of jobs). <strong>Workers</strong> (programs that take jobs) do the copying.
        </p>
        <p>This code pushes four posts into boxes that hold only 3 post numbers.</p>
        <CodeBlock
          lang="python"
          title="push.py"
          code={PUSH}
          output={`post 1 by asha, copies: 2
post 2 by bala, copies: 1
post 3 by asha, copies: 2
post 4 by bala, copies: 1
ben [4, 3, 2]
dev [3, 1]`}
        />
        <p>
          <strong>In words:</strong> Asha&apos;s post 1 goes to Ben and Dev. Ben&apos;s box then gets 2, 3 and 4. It holds 3, so post 1 falls out. Dev follows only Asha, so Dev&apos;s box holds 3 and 1.
        </p>
        <QuickCheck
          kind="predict"
          question="A star has 2,000,000 followers. Workers write 100,000 copies a second. With push, how long until the last follower has the post?"
          options={["0.2 seconds", "2 seconds", "20 seconds", "3 minutes"]}
          answer={2}
          explanation="2,000,000 ÷ 100,000 = 20 seconds. And other posts wait behind those copies if they share the workers. The figure below shows it."
        />
        <p>Send one post each way. Then switch to the star and compare.</p>
        <PostTravels />
        <p>
          The usual answer is a <strong>hybrid</strong>. Push posts from normal people. Do not push posts from stars. When you open your feed, the server takes your box and pulls the recent posts of the stars you follow. Then it merges them.
        </p>
        <p>
          Who counts as a star? You pick a follower limit, say 100,000, and tune it. It is a trade between copy work and read work.
        </p>
        <p>
          One more saving: skip the boxes of people who have not come for a month. When such a person returns, build the box once by pulling.
        </p>
        <Trap
          title="“Reads outnumber writes, so always push”"
          wrong="Push every post. A star with 2,000,000 followers posts 10 times: 20,000,000 copies in one day."
          right="Push for normal authors. Pull for the few stars, and merge when someone reads."
          why="One star can add as much copy work as many thousands of normal people."
        />
        <SubHeading>Merging the lists</SubHeading>
        <p>
          Your box is newest first. So is each star&apos;s list. To merge, compare only the top unused post of each list, and take the newest. Repeat until the screen is full. Watch Ben, who now follows two stars.
        </p>
        <MergeLists />
        <p>
          This is called a <strong>k-way merge</strong> (k is the number of lists). With many lists, a <Link href="/dsa/heaps" className="text-indigo-700 underline">heap</Link> finds the newest head quickly. A heap is a structure that keeps the smallest or largest item ready.
        </p>
        <p>Python&apos;s <code>heapq.merge</code> does it. This code merges the same three lists and makes two pages.</p>
        <CodeBlock
          lang="python"
          title="merge.py"
          code={MERGE}
          output={`page 1: [99, 98, 95, 91, 84, 80]
cursor: 80
page 2: [79, 77, 70, 60]`}
        />
        <p>
          <strong>In words:</strong> the merge yields 99, 98, 95 and so on. Page 1 stops after six posts and remembers 80. Page 2 keeps only numbers below 80.
        </p>
      </Section>

      <Section id="box" title="What goes in the box" eyebrow="Keep it small">
        <p>
          Put only <strong>post numbers</strong> (IDs) in the box, not the text. Keep a few hundred at most, say 500. Older posts can be pulled if someone scrolls that far.
        </p>
        <Formula tex={String.raw`10{,}000{,}000 \times 500 \times 8 \text{ bytes} = 40 \text{ GB}`} label="All boxes together, rough">
          <strong>In words:</strong> 10 million boxes, 500 numbers each, 8 bytes per number. That is 40 GB before the store&apos;s own extra space.
        </Formula>
        <p>
          Boxes are often kept in memory, for example in Redis. The text of each post comes from a <Link href="/system-design/caching" className="text-indigo-700 underline">cache</Link> (a fast shelf of copies), with the database behind it. Pictures come from a <strong>CDN</strong> (servers near the reader that hold copies of files).
        </p>
        <StepsList
          items={[
            { title: "Read the box", body: "Get the newest post numbers for this reader." },
            { title: "Add the stars", body: "Pull recent post numbers from followed stars and merge." },
            { title: "Fill in the posts", body: "Fetch text, author name and like count for those numbers, many at once." },
            { title: "Filter and send", body: "Drop deleted or blocked posts, then send one screen." },
          ]}
        />
        <Trap
          title="“Copy the whole post into every box”"
          wrong="Store 1,000 bytes of text per entry: 10 million × 500 × 1,000 bytes = 5 TB. One edit must change every copy."
          right="Store the 8-byte number: 40 GB. The text lives in one place, so one edit fixes it."
        />
      </Section>

      <Section id="pages" title="Showing it page by page" eyebrow="Scrolling">
        <p>
          A screen holds about 20 posts. “Skip 20, give 20 more” goes wrong in a feed. If 3 new posts arrive, everything slides down by 3. Page 2 then repeats 3 posts.
        </p>
        <p>
          Use a <strong>cursor</strong>: a bookmark that says “give me posts older than number 80”. New posts on top do not move it. This works when newer posts get bigger numbers. See <Link href="/system-design/api-design" className="text-indigo-700 underline">API design</Link> for more.
        </p>
        <QuickCheck
          question="You saw posts 99, 98, 95, 91, 84, 80. Then post 101 arrives. You scroll down with cursor 80. What comes next?"
          options={["101, then 79", "84, 80, 79 again", "79, 77, 70, 60", "Nothing until you reload"]}
          answer={2}
          explanation="The cursor asks only for numbers below 80. Post 101 is newer, so it shows when you go back to the top or refresh."
        />
        <Callout kind="note" title="Going deeper: numbers that grow with time">
          Many machines must hand out post numbers without asking one counter each time. A common design puts the time in the front bits, then a machine number, then a small sequence. Twitter&apos;s Snowflake is a well-known example. Such numbers are only roughly in time order across machines.
        </Callout>
      </Section>

      <Section id="ranking" title="Newest first, or best first?" eyebrow="Ordering">
        <p>
          Newest first is easy to explain. But a note from a close friend may sink under chatter. So many feeds give each post a <strong>score</strong> and sort by it.
        </p>
        <Formula
          tex={String.raw`\text{score} = w_n \, n + w_c \, c + w_l \, l`}
          label="A toy score"
          where={[
            ["n", "newness: 10 minus the age in hours (for posts under 10 hours old)"],
            ["c", "closeness to the author, 0 to 10"],
            ["l", "like points: likes ÷ 10"],
            [String.raw`w_n, w_c, w_l`, "weights: how much each thing counts"],
          ]}
        >
          <strong>In words:</strong> Chitra&apos;s post is 3 hours old, closeness 3, with 100 likes. With all weights 1, the score is 7 + 3 + 10 = 20. Bala gets 8 + 9 + 2 = 19.
        </Formula>
        <p>Set the weights yourself. Try likes only, then newness only.</p>
        <TimeOrScore />
        <p>
          Real feeds often replace the hand-set weights with a <strong>model</strong> (a program that learned from past data). It guesses what you will like or open; see <Link href="/machine-learning/recommender-systems" className="text-indigo-700 underline">recommender systems</Link>. Scoring costs time, so it is usually done on a few hundred recent candidates, not every post.
        </p>
        <p>
          Ranking also affects paging, because scores change. One fix is to rank once, save that ordered list for a short time, and page through it.
        </p>
      </Section>

      <Section id="corners" title="The hard corners" eyebrow="Beyond the happy path">
        <p>Interviewers often push on these. Most have one theme: check again at read time.</p>
        <CompareTable
          head={["Case", "What to do"]}
          rows={[
            ["A post is deleted", "Mark it deleted. Skip it when filling in posts. Clean boxes later, if at all."],
            ["You block someone", "Filter their posts at read time, so it works at once."],
            ["You follow someone new", "Add their recent posts to your box in the background."],
            ["You unfollow someone", "Filter at read time; old entries fade out."],
            ["Your own post", "Show it to you at once: add it to your own box before you get the answer."],
            ["Like counts", "Count in batches. A slightly old number is fine."],
            ["Workers fall behind", "The queue grows and feeds lag. Add workers; watch how old the oldest job is."],
          ]}
        />
        <Callout kind="note" title="Going deeper: a job that runs twice">
          A worker can crash halfway, and the queue hands the job out again. Then some boxes would get the post twice. Make the write <strong>idempotent</strong> (twice gives the same result as once). A set of unique post numbers ordered by score does this, such as a Redis sorted set. Also split a huge follower list into many small jobs, so a retry repeats little.
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "What is fan-out on write (push)?", back: "When a post is written, copy its number into every follower’s box. Writes cost more; reads are cheap." },
            { front: "What is fan-out on read (pull)?", back: "When you look, collect posts from everyone you follow and merge them. Writes are cheap; reads cost more." },
            { front: "Ben follows 4 writers (1 note a day each) and looks 10 times. Walk or copy?", back: "Walk: 10 × 4 = 40 jobs. Copy: 4 + 10 = 14 jobs. Copy wins." },
            { front: "Is copying always cheaper than walking?", back: "No. Dev looks once a day: walking costs 4 jobs, copying costs 4 + 1 = 5." },
            { front: "Why do stars get pull instead of push?", back: "One post would need a copy for every follower. 2,000,000 copies at 100,000 a second take 20 s." },
            { front: "Why does the box hold only post numbers?", back: "Small: 40 GB instead of 5 TB in our sums. An edit or delete is handled in one place." },
            { front: "Copies per day from posts and followers?", back: "Posts a day × average followers. 10 million × 200 = 2 billion, about 23,000 a second." },
            { front: "Must a deleted post be removed from every box at once?", back: "No. Mark it deleted and skip it at read time." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/message-queues", title: "Message queues", why: "The waiting line that carries the copy jobs." },
            { href: "/system-design/caching", title: "Caching", why: "Keeping post texts close and fast." },
            { href: "/system-design/api-design", title: "API design", why: "Cursors for pages." },
            { href: "/dsa/heaps", title: "Heaps", why: "Merging many sorted lists." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Choose when to work", body: "Push works at write time. Pull works at read time. Reads usually far outnumber writes." },
            { title: "Hybrid", body: "Push for normal authors, pull for stars, merge at read. Skip people who stay away." },
            { title: "Numbers, not texts", body: "A box holds a few hundred post IDs. Texts come from a cache, pictures from a CDN." },
            { title: "Page with a cursor", body: "Ask for posts older than the last one shown, not “skip 20”." },
            { title: "Check at read time", body: "Deleted, blocked and unfollowed posts are filtered when the feed is built." },
            { title: "Copies lag", body: "A queue lets the author leave early. A short delay is the price." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between fan-out on write and fan-out on read?",
            a: (
              <p>
                <strong>In short:</strong> push does the work when someone posts, pull does it when someone looks. Push makes reads fast but copies each post once per follower. Pull stores each post once but must gather and merge at every read.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What do you store in a user’s feed list?",
            a: (
              <p>
                <strong>In short:</strong> a short list of post numbers, newest first. Keep a few hundred per person. Fetch text and author details at read time from a cache, and pictures from a CDN. This keeps memory small and lets one edit or delete apply everywhere.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A user with 50 million followers posts. What happens in your design?",
            a: (
              <p>
                <strong>In short:</strong> the post is saved once and not copied into boxes. Followers pull it when they open the feed and merge it with their box. That author&apos;s recent posts become very popular, a <strong>hot key</strong> (one item asked for far more than others). Keep several cached copies of it.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you page through a feed that keeps changing?",
            a: (
              <p>
                <strong>In short:</strong> use a cursor, not a skip count. The client sends the last post number it saw, and you return older ones. New posts then cause no repeats. For a ranked feed, save the ranked list for a short session and let the cursor point into it.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you rank the feed instead of sorting by time?",
            a: (
              <p>
                <strong>In short:</strong> gather a few hundred recent candidates, score each, and sort by score. Signals include age, closeness to the author and likes. Start with fixed weights, then train a model on what people opened or liked. Compare versions with an A/B test (two groups, two versions).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A post is deleted after it was copied into a million boxes. What do you do?",
            a: (
              <p>
                <strong>In short:</strong> mark the post deleted in one place and filter it out on every read. Also remove the cached text. Cleaning the boxes can happen slowly in the background, or never, because old entries fall off the end. Blocked users are handled the same way.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How fresh must the feed be, and what if the copy workers fall behind?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a few seconds is usually fine, so copy through a queue and watch the delay.
                </p>
                <p>
                  Measure the age of the oldest waiting job. If it rises, add workers. Split big follower lists into small jobs. Keep separate queues so a large author cannot block small ones. You can also lower the star limit, so more authors are pulled. Posts are safe in the post store, so a slow queue delays feeds but loses nothing, if the queue keeps jobs until done.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
