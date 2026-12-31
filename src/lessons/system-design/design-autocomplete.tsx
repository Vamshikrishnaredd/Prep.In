import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { HotLetters, LetterJourney, LetterTree, QuestionCounter } from "./widgets/design-autocomplete";

function TreePicture() {
  return (
    <svg
      viewBox="0 0 260 210"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A letter tree of tea, toy, ten, team and top. The card next to t says tea, toy. The card next to te says tea, ten."
    >
      <path d="M125 27L80 89M125 27L175 89M80 111L45 139M80 111L105 139M175 111L150 139M175 111L200 139M45 161V181" fill="none" stroke="#a1a1aa" strokeWidth={1.5} />
      <path d="M143 16H160M62 100H56" fill="none" stroke="#ea580c" />
      <g fill="#eef2ff" stroke="#4f46e5">
        <rect x={107} y={5} width={36} height={22} rx={6} />
        <rect x={62} y={89} width={36} height={22} rx={6} />
        <rect x={157} y={89} width={36} height={22} rx={6} />
        <rect x={27} y={139} width={36} height={22} rx={6} />
        <rect x={87} y={139} width={36} height={22} rx={6} />
        <rect x={132} y={139} width={36} height={22} rx={6} />
        <rect x={182} y={139} width={36} height={22} rx={6} />
        <rect x={27} y={181} width={36} height={22} rx={6} />
      </g>
      <rect x={160} y={5} width={70} height={22} fill="#ffedd5" stroke="#ea580c" />
      <rect x={2} y={89} width={54} height={22} fill="#ffedd5" stroke="#ea580c" />
      <g fontSize={11} textAnchor="middle" fill="#18181b">
        <text x={125} y={20}>t</text>
        <text x={80} y={104}>te</text>
        <text x={175} y={104}>to</text>
        <text x={45} y={154}>tea</text>
        <text x={105} y={154}>ten</text>
        <text x={150} y={154}>toy</text>
        <text x={200} y={154}>top</text>
        <text x={45} y={196}>team</text>
        <text x={195} y={20}>tea, toy</text>
        <text x={29} y={104} fontSize={10}>tea, ten</text>
      </g>
      <g fontSize={10} fill="#c2410c">
        <text x={100} y={196}>cards: best two words</text>
      </g>
    </svg>
  );
}

const CARDS = `counts = {"tea": 50, "toy": 40, "ten": 30, "team": 20, "top": 10}

def build_cards(counts, k=2, max_len=20):
    cards = {}
    # biggest count first, so each card fills in the right order
    words = sorted(counts, key=lambda w: (-counts[w], w))
    for word in words:
        for end in range(1, min(len(word), max_len) + 1):
            prefix = word[:end]
            best = cards.setdefault(prefix, [])
            if len(best) < k:
                best.append(word)
    return cards

cards = build_cards(counts)
print(len(cards), "cards")
for typed in ["t", "te", "to"]:
    print(typed, "->", cards.get(typed, []))`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You type two letters in a search box. A list of likely searches appears before you finish. How can it be that fast?
        </p>
        <p>
          We will build that helper, called <strong>search autocomplete</strong>. The secret is to do the hard work before anybody types.
        </p>
      </Lead>

      <BigIdea
        hook="Write the best answers for every beginning on cards in advance. Then each letter is one look."
        because="Many people type, but the best answers change slowly. So you can prepare them once and read them many times."
      >
        <TreePicture />
      </BigIdea>

      <Section id="by-hand" title="Five searches on paper" eyebrow="Start here">
        <p>Last week a tiny site saw five searches. Here is how often each was typed.</p>
        <CompareTable
          head={["Search", "Times"]}
          rows={[
            ["tea", "50"],
            ["toy", "40"],
            ["ten", "30"],
            ["team", "20"],
            ["top", "10"],
          ]}
        />
        <p>
          While somebody types, you show the best two. “Best” means typed most often. After <code>t</code>, all five words fit, so you show tea and toy.
        </p>
        <p>
          The slow way is to read all five words at every letter. To type “tea” you read 5 + 5 + 5 = 15 words.
        </p>
        <p>
          Now try another way. For every beginning, write a card with its best two words. A beginning is t, or te, or tea.
        </p>
        <QuickCheck
          kind="predict"
          question="Five words hold 3 + 3 + 3 + 4 + 3 = 16 letters. How many different cards do you need?"
          options={["5", "8", "16", "26"]}
          answer={1}
          explanation="Words share beginnings. The cards are t, te, tea, team, ten, to, toy and top: 8 cards. All five words share the one card “t”."
        />
        <CompareTable
          head={["Card", "Best two"]}
          rows={[
            ["t", "tea, toy"],
            ["te", "tea, ten"],
            ["tea", "tea, team"],
            ["team", "team"],
            ["ten", "ten"],
            ["to", "toy, top"],
            ["toy", "toy"],
            ["top", "top"],
          ]}
          caption="Eight cards. Now every letter typed is one look at one card."
        />
        <p>
          To type “tea” you now look at 3 cards, not 15 words. With millions of words, that gap decides everything.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A beginning, such as te", "prefix"],
            ["Letters joined into branches", "trie (letter tree)"],
            ["The best two on a card", "top-k (here k = 2)"],
            ["Writing cards before typing", "precomputing"],
            ["Making new cards at night", "batch job"],
          ]}
        />
      </Section>

      <Section id="requirements" title="What must it do?" eyebrow="Ask first">
        <p>Before you draw boxes, agree on the job. In an interview, say these aloud and ask which matter.</p>
        <StepsList
          items={[
            { title: "Show a short list while typing", body: "Usually the top 5 to 10. We used 2 to stay small." },
            { title: "Be fast", body: "Each answer should come back within about 100 ms (a tenth of a second) after you ask." },
            { title: "Put popular searches first", body: "Popular means typed often, and often lately." },
            { title: "Stay fresh enough", body: "New searches may appear within a day. Hot news may need an hour or less." },
            { title: "Show nothing nasty", body: "Rude, hateful or private text must not be suggested." },
          ]}
        />
        <p>
          Say what you leave out too. Here we skip the search results page itself. We only suggest the words.
        </p>
      </Section>

      <Section id="estimates" title="Rough sums before design" eyebrow="Numbers first">
        <p>
          Now leave the five words. Picture a large site, with numbers we assume. It has 10 million users a day. Each makes 5 searches.
        </p>
        <p>
          Each search sends about 6 questions while it is typed. That assumes the browser pauses a little before asking, which you will see later.
        </p>
        <Formula
          tex={String.raw`\text{per second} = \frac{\text{users} \times \text{searches} \times \text{asks}}{86{,}400}`}
          label="Questions per second, on average"
          where={[
            [String.raw`\text{users}`, "people who use it in a day"],
            [String.raw`\text{searches}`, "searches by one person in a day"],
            [String.raw`\text{asks}`, "questions sent during one search"],
            ["86{,}400", "seconds in a day"],
          ]}
        >
          <strong>In words:</strong> 10,000,000 × 5 × 6 = 300,000,000 questions a day. Divide by 86,400 and you get about 3,500 a second.
        </Formula>
        <p>
          People do not type evenly. At the busy hour, take 2 to 3 times the average. That is roughly 7,000 to 10,500 questions a second.
        </p>
        <p>
          Notice the shape of the load. Almost every request only reads. New cards are written rarely. More on such sums is in <Link href="/system-design/capacity-estimation" className="text-indigo-700 underline">capacity estimation</Link>.
        </p>
      </Section>

      <Section id="simple" title="The simple version, and where it hurts" eyebrow="Version one">
        <p>
          Start with one <strong>database</strong> (a program that stores tables and answers questions about them). One table holds each word and its count.
        </p>
        <p>This SQL asks for the five most typed words that begin with “te”. It needs a table named searches.</p>
        <CodeBlock
          lang="sql"
          title="top five for “te”"
          code={`SELECT word
FROM searches
WHERE word LIKE 'te%'
ORDER BY count DESC
LIMIT 5;`}
        />
        <p>
          <strong>In words:</strong> keep the words that start with te (<code>%</code> means any ending). Sort them by count, biggest first. Take five. On our five words that gives tea, ten, team.
        </p>
        <p>
          This works for a small site. An <strong>index</strong> (a sorted helper list, like at the back of a book) can jump to the “te” words. See <Link href="/sql/indexes-query-plans" className="text-indigo-700 underline">indexes and query plans</Link>.
        </p>
        <p>
          The trouble is the sorting. The database must look at every match to find the five biggest counts. For one letter, that can be a huge part of the table. And it happens thousands of times a second.
        </p>
      </Section>

      <Section id="cards" title="Cards in memory" eyebrow="The core idea">
        <p>
          So do the sorting once, before the questions come. Keep the finished cards in <strong>memory</strong> (RAM, the computer&apos;s fast desk, not its disk).
        </p>
        <p>
          Picture a tree. The first step is a letter, then the next letter, and so on. Words that start alike share a path. This is a <strong>trie</strong>. Each spot on it holds its own card.
        </p>
        <p>In the figure, press t, then e, then a. Then raise the count of “ten” and watch the “te” card.</p>
        <LetterTree />
        <p>
          You can also skip the tree. A <strong>hash map</strong> finds a value by its key in one step, like a locker number. Use the prefix as the key and the card as the value. See <Link href="/dsa/hash-maps" className="text-indigo-700 underline">hash maps</Link>.
        </p>
        <CompareTable
          head={["Question", "Trie", "Hash map"]}
          rows={[
            ["Find a card", "one step per letter", "one look-up"],
            ["Shared starts", "stored once", "repeated in keys"],
            ["Easy to use", "you build it", "built in"],
          ]}
          caption="Both can hold the same cards. Both answer very fast."
        />
        <p>This code builds the cards for our five words as a Python dictionary, which is a hash map.</p>
        <CodeBlock
          lang="python"
          title="cards.py"
          code={CARDS}
          output={`8 cards
t -> ['tea', 'toy']
te -> ['tea', 'ten']
to -> ['toy', 'top']`}
        />
        <p>
          <strong>In words:</strong> words go in by count: tea, toy, ten, team, top. Tea is first onto cards t, te and tea. Toy takes the second place on t. Ten finds t full, but takes the second place on te.
        </p>
        <p>
          Memory grows with word length, because one long search makes one card per letter. So set a limit, say 20 letters. After that, stop making cards.
        </p>
        <p>
          A rough size helps. Assume 10 million cards, each with 5 words of 20 bytes (a byte holds one plain letter). That is about 1 GB (a billion bytes) of text. The program needs extra room on top.
        </p>
        <Callout kind="note" title="Going deeper: a slimmer tree">
          A plain trie spends memory on links between spots. A <strong>compressed trie</strong> joins a chain with no branches into one step. You can also store word numbers on the cards, not the words. To keep only the best k while building, many use a <Link href="/dsa/heaps" className="text-indigo-700 underline">heap</Link>.
        </Callout>
      </Section>

      <Section id="building" title="Where do the cards come from?" eyebrow="The slow path">
        <p>
          Cards come from what people searched. You do not change them on every search. You rebuild them in a <strong>batch job</strong>: one big run over saved data, on a timetable.
        </p>
        <StepsList
          items={[
            { title: "Log", body: "Write each finished search into a log (a list you only add to). Do not log every letter as a search." },
            { title: "Count", body: "A job adds up how often each search appeared, for example over the last 7 days." },
            { title: "Build", body: "Another job makes a fresh set of cards, and drops blocked words." },
            { title: "Ship and switch", body: "Load the new set next to the old one. When it is ready and checked, switch over." },
          ]}
        />
        <p>
          Why not edit the live cards? Readers could see half-changed lists. Editing also slows the reading. With two full sets, you can switch back if the new one is bad.
        </p>
        <p>
          How fresh is it? A nightly build can be a day behind. An hourly build is fresher and costs more work.
        </p>
        <p>
          Some words cannot wait. Say “tent” is suddenly in the news. Keep a second, small count of the last hour, and mix it into the score.
        </p>
        <Formula
          tex={String.raw`\text{score} = \text{week} + 2 \times \text{hour}`}
          label="One possible score"
          where={[
            [String.raw`\text{week}`, "times typed in the last 7 days"],
            [String.raw`\text{hour}`, "times typed in the last hour"],
            ["2", "a made-up weight: how much the last hour matters"],
          ]}
        >
          <strong>In words:</strong> say tea has week 50 and hour 1, so it scores 52. Ten has week 30 and hour 15, so it scores 60. Ten now beats tea.
        </Formula>
      </Section>

      <Section id="browser" title="Ask less, from the browser" eyebrow="In front of it">
        <p>The <strong>browser</strong> (the program showing the page) can save the server much work. Three habits help.</p>
        <StepsList
          items={[
            { title: "Wait a little", body: "Do not ask at every key. Ask after the person pauses, often for 150 to 300 ms. This is called debounce." },
            { title: "Remember answers", body: "Keep recent answers in the browser cache (a small shelf of copies). Pressing back a letter then needs no new question." },
            { title: "Drop late answers", body: "Show an answer only if its letters still match the box." },
          ]}
        />
        <p>
          The wait has a price. The list shows up later by that much. So choose it by measuring, not by taste.
        </p>
        <QuickCheck
          kind="predict"
          question="You type “laptop” with no mistakes, one key every 400 ms. The browser waits 200 ms before asking. How many questions are sent?"
          options={["1", "3", "6", "0"]}
          answer={2}
          explanation="Six. Each pause (400 ms) is longer than the wait (200 ms), so every letter gets asked. The wait only helps when keys come faster than the wait."
        />
        <p>In the figure, set the wait to 0, then to 500. Watch which rows are skipped.</p>
        <QuestionCounter />
        <p>
          The server can also help the browser remember. It adds a note to the answer: <code>Cache-Control: max-age=3600</code>. That means “you may reuse this for 3,600 seconds”. See <Link href="/os-networking/http-https" className="text-indigo-700 underline">HTTP</Link>.
        </p>
        <Trap
          title="“Answers come back in the order you asked”"
          wrong="Show each answer as it arrives. Answer “t” arrives after answer “te”, so the box says te but lists toy."
          right="Keep the letters with each question. The box says te, so the answer for t is thrown away."
          why="Each question can take a different time, so a later one may finish first."
        />
        <p>
          Now put the boxes together. A <strong>load balancer</strong> is the person at the door who sends each question to a free server. Press the three buttons in the figure.
        </p>
        <LetterJourney />
      </Section>

      <Section id="growing" title="When it grows" eyebrow="The grown version">
        <p>One server cannot take 10,000 questions a second for ever, and it can break. Two moves fix that.</p>
        <p>
          <strong>Copies for reading.</strong> Put the same cards on several servers, called <strong>replicas</strong>. Any of them can answer. This is easy here, because the cards only change at a switch.
        </p>
        <p>
          <strong>Splitting.</strong> If the cards are too big for one machine, give each machine part of the prefixes. Each part is a <strong>shard</strong>. A router sends “te” to the shard that holds t.
        </p>
        <p>
          The catch: letters are not equally busy. Think how many words start with s, and how few with x. In the figure, use 4 servers. Then switch between the two rules.
        </p>
        <HotLetters />
        <p>
          With the made-up shares, 4 servers with equal letters give the busiest one 37%. Equal load gives it 29%. A fair share is 25%. So split by measured load, not by letter count.
        </p>
        <Trap
          title="“Equal letters on each server means equal work”"
          wrong="Two servers get a–m and n–z, 13 letters each. Call that balanced and move on."
          right="Count requests per prefix first. Cut the ranges so each server gets about the same number."
          why="With our made-up shares, a–m gets 53% and n–z 47%. With 4 servers the gap grows."
        />
        <p>
          Short prefixes such as “s” are asked by huge numbers of people. Keep their answers in a <Link href="/system-design/caching" className="text-indigo-700 underline">cache</Link> in front of the card servers. A server near the user (a CDN) can hold them too. More on splitting is in <Link href="/system-design/replication-sharding" className="text-indigo-700 underline">replication and sharding</Link>.
        </p>
      </Section>

      <Section id="corners" title="The hard corners" eyebrow="Beyond the basics">
        <StepsList
          items={[
            { title: "Spelling mistakes", body: "“tae” finds no card. You can then try words one small change away: swap, add, drop or replace a letter. Here, swapping a and e gives “tea”. Do this only when the card is empty or weak, because it costs more." },
            { title: "Your own searches", body: "Mix a person's recent searches into the list. The browser can keep them, so shared cards stay the same for everyone." },
            { title: "Blocked words", body: "Drop them when you build. Also keep a small block list checked while answering, so a bad word can vanish at once." },
            { title: "Rare searches can be private", body: "A search may hold a name or a phone number. Suggest it only if many different people typed it, say at least 100 (a made-up limit)." },
            { title: "Cheaters", body: "One person can type a word again and again to push it up. Count each person once, or cap their votes." },
          ]}
        />
        <Callout kind="note" title="Going deeper: other languages">
          Our cards split words letter by letter. Some scripts build one visible sign from several stored pieces. Cut prefixes between visible signs, and keep cards per language or region.
        </Callout>
        <QuickCheck
          question="A rude word is trending, and the next build is tonight. What stops it from being suggested right now?"
          options={["Wait for the nightly build", "A block list checked while answering", "Add more replicas", "A longer debounce"]}
          answer={1}
          explanation="The live block list filters the card before it is sent. Old copies in browser caches can still show it until they expire."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Why do we write cards before anybody types?", back: "Reads are many and the best answers change slowly. Sort once, then each letter is one look-up." },
            { front: "Five words: tea, toy, ten, team, top. How many cards?", back: "8: t, te, tea, team, ten, to, toy, top. Card “te” holds tea and ten." },
            { front: "What is a trie?", back: "A tree of letters. Words with the same start share a path, and each spot can hold its best answers." },
            { front: "Questions per second from daily use?", back: "Users × searches × asks ÷ 86,400. 10 million × 5 × 6 ÷ 86,400 ≈ 3,500." },
            { front: "What does debounce do?", back: "Waits for a pause before asking. It saves questions only when keys come faster than the wait." },
            { front: "Can answers arrive in the wrong order?", back: "Yes. Show one only if its letters still match the box." },
            { front: "Do equal letter ranges give equal load?", back: "No. Some letters are far busier. Split by measured requests." },
            { front: "Why load new cards next to the old ones?", back: "Readers never see half-built lists, and you can switch back." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/trees-bst", title: "Trees", why: "A trie is a tree whose path spells a word." },
            { href: "/dsa/heaps", title: "Heaps", why: "Keeping the best k of many." },
            { href: "/system-design/caching", title: "Caching", why: "Copies close to the reader." },
            { href: "/system-design/design-url-shortener", title: "Design a URL shortener", why: "Another system with many reads and few writes." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Precompute top-k", body: "Store the best words for each prefix. Limit prefix length." },
            { title: "Two paths", body: "Fast path: read a card from memory. Slow path: log, count, build, switch." },
            { title: "Ask less", body: "Debounce, browser cache, and throw away late answers." },
            { title: "Fresh enough", body: "Daily or hourly builds, plus a small recent count for trends." },
            { title: "Grow", body: "Replicas for reads. Shards by prefix range, cut by load." },
            { title: "Safety", body: "Block list, a minimum number of people, and limits on cheating." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How do you answer within 100 ms?",
            a: (
              <p>
                <strong>In short:</strong> prepare the answers first, and keep them in memory. Store the top words for each prefix, so a request is one look-up with no sorting. Then most of the time goes on the network. Serve from places near users, and cache the busiest prefixes.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Trie or hash map of prefixes?",
            a: (
              <p>
                <strong>In short:</strong> both work, so pick by memory and ease. A hash map gives one look-up and is easy to keep in a key-value cache such as Redis. It repeats the letters in its keys. A trie shares them and can walk on to longer words, but you must build and ship it yourself.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How fresh are the suggestions, and how would you make them fresher?",
            a: (
              <p>
                <strong>In short:</strong> as fresh as your last build. A daily build can be a day old. Build more often, or keep a small count of the last few minutes and mix it into the score. Swap whole versions, so readers never see half-made cards.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you rank the suggestions?",
            a: (
              <p>
                <strong>In short:</strong> by how often a search was typed, with newer ones counting more. Add recent counts for trends. Then you can boost the user&apos;s own past searches or their region. Count each person once per period, so one person cannot push a word up.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A user types fast and the answers come back in the wrong order. What do you do?",
            a: (
              <p>
                <strong>In short:</strong> show an answer only if it matches what is in the box now. Send the letters back with each answer, or number the questions. The browser can also cancel old requests, though the server may still do the work. Debounce makes this rarer, but does not prevent it.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "The cards do not fit on one machine, or the traffic is too high. How do you split?",
            a: (
              <p>
                <strong>In short:</strong> copy for more traffic, and split for more data. Replicas share the reads. Shards each hold a range of prefixes, with a small table saying who holds what. Cut the ranges by measured load, and split a busy letter by its second letter.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you handle spelling mistakes?",
            a: (
              <p>
                <strong>In short:</strong> when the card is empty or weak, look for close words. Try prefixes one edit away (swap, add, drop or replace a letter) and rank by count. Limit this to longer input, because one or two letters match too much. A list of common mistakes, built from logs, is cheaper.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
