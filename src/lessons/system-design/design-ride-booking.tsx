import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ClaimRace, MatchPairs, NearbySearch, TripLife } from "./widgets/design-ride-booking";

// name, x, y, inside the 9 shaded squares
const CARS: [string, number, number, boolean][] = [
  ["A", 46, 186, false], ["B", 78, 58, true], ["C", 142, 90, true], ["D", 206, 26, false],
  ["E", 110, 154, false], ["F", 174, 186, false], ["G", 78, 122, true], ["H", 206, 154, false],
];

function TownPicture() {
  return (
    <svg
      viewBox="0 0 260 226"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A town map of 36 squares. Asha stands in one square. Only the 9 squares around that spot are shaded, and only 3 of the 8 cars are in them."
    >
      <rect x={62} y={42} width={96} height={96} fill="#dbeafe" />
      <path d="M30 10H222M30 42H222M30 74H222M30 106H222M30 138H222M30 170H222M30 202H222M30 10V202M62 10V202M94 10V202M126 10V202M158 10V202M190 10V202M222 10V202" fill="none" stroke="#a1a1aa" />
      {CARS.map(([name, x, y, near]) => (
        <g key={name}>
          <circle cx={x} cy={y} r={11} fill={near ? "#fdba74" : "#ffffff"} stroke={near ? "#c2410c" : "#71717a"} />
          <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fill="#18181b">{name}</text>
        </g>
      ))}
      <path d="M110 80L120 90L110 100L100 90Z" fill="#1d4ed8" />
      <text x={110} y={117} textAnchor="middle" fontSize={11} fill="#1d4ed8">Asha</text>
      <text x={126} y={219} textAnchor="middle" fontSize={11} fill="#52525b">shaded: the 9 squares to check</text>
    </svg>
  );
}

const GRID = `from collections import defaultdict
from math import hypot

cars = {"A": (1, 1), "B": (2, 5), "C": (4, 4), "D": (6, 6),
        "E": (3, 2), "F": (5, 1), "G": (2, 3), "H": (6, 2)}

squares = defaultdict(list)          # square -> cars in it
for name, spot in cars.items():
    squares[spot].append(name)

def near(x, y, ring=1):
    found = []
    for col in range(x - ring, x + ring + 1):
        for row in range(y - ring, y + ring + 1):
            for n in squares.get((col, row), []):
                cx, cy = cars[n]
                found.append((round(hypot(cx - x, cy - y), 1), n))
    return sorted(found)

print(near(3, 4))
print("checked", len(near(3, 4)), "of", len(cars))
print(near(3, 4, ring=2))`;

const CLAIM = `import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE cars (id TEXT PRIMARY KEY, rider TEXT)")
db.executemany("INSERT INTO cars VALUES (?, NULL)", [("B",), ("C",)])

def claim(car, rider):
    cur = db.execute(
        "UPDATE cars SET rider = ? WHERE id = ? AND rider IS NULL",
        (rider, car))
    db.commit()
    return cur.rowcount              # rows changed: 1 or 0

print("Asha claims C:", claim("C", "Asha"))
print("Ravi claims C:", claim("C", "Ravi"))
print("Ravi claims B:", claim("B", "Ravi"))
print(db.execute("SELECT id, rider FROM cars ORDER BY id").fetchall())`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You tap “book a ride”, and seconds later a car is coming. Thousands of cars are moving around town.
        </p>
        <p>
          We build the system that finds a near car and gives it to one rider only.
        </p>
      </Lead>

      <BigIdea
        hook="Keep cars sorted by map square, look only near the rider, and let only one rider claim a car."
        because="A near car is almost always in a near square, so most cars never need a look. One claim step stops double booking."
      >
        <TownPicture />
      </BigIdea>

      <Section id="by-hand" title="Asha needs a car" eyebrow="Start here">
        <p>
          Draw a town as a map of 6 × 6 = 36 squares. A spot is written as (column, row). Eight free cars are on it: A(1,1), B(2,5), C(4,4), D(6,6), E(3,2), F(5,1), G(2,3) and H(6,2). Asha stands at (3,4). Each car and Asha sit in the middle of a square.
        </p>
        <p>One square’s side counts as 1 step of distance.</p>
        <QuickCheck
          kind="predict"
          question="To find the car nearest to Asha, how many of the 8 cars do you have to measure?"
          options={["All 8", "3", "Only 1, the one that looks closest"]}
          answer={1}
          explanation="Look at Asha’s square and the 8 around it. They hold 3 cars: B, C and G. C is 1 step away. A car outside those 9 squares is at least 2 steps away, so it cannot win."
        />
        <p>
          If those 9 squares held no car, you would look one ring further out.
        </p>
        <p>
          But a straight line is not a road. Say a river lies between Asha and car C, with one bridge. The driving times below are made up.
        </p>
        <CompareTable
          head={["Car", "Straight line", "Driving time"]}
          rows={[
            ["C", "1.0 step", "9 min"],
            ["B", "1.4 steps", "4 min"],
            ["G", "1.4 steps", "5 min"],
          ]}
          caption="Nearest in a straight line: C. Fastest to arrive: B."
        />
        <p>
          So you ask the road map about these 3 cars only, and pick B.
        </p>
        <p>
          One more problem. Ravi, standing close by, asks at the same moment, and B is best for Ravi too. Each car has a paper card. Whoever writes a name on B’s card first gets the car. The other person sees the name and takes the next car.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A square of the map", "grid cell"],
            ["The list of cars in each square", "spatial index (a look-up by place)"],
            ["The driving time to Asha", "ETA (estimated time of arrival)"],
            ["Writing the name only on an empty card", "atomic claim, or compare and set"],
            ["The card being held only for a while", "time limit (timeout)"],
          ]}
        />
        <p>
          <strong>Atomic</strong> means check and write happen as one step.
        </p>
      </Section>

      <Section id="needs" title="What the system must do" eyebrow="Ask first">
        <p>
          First agree on the job. Say what it does, then how well it must do it.
        </p>
        <CompareTable
          head={["It must do", "How well"]}
          rows={[
            ["Find a free car near the rider", "In a few seconds"],
            ["Give a car to one rider only", "Always, even when two ask together"],
            ["Show the car moving on the map", "A few seconds behind is fine"],
            ["Show a price before the ride", "The same price you accepted is charged"],
            ["Run the trip from request to payment", "No trip is lost when a server dies"],
          ]}
        />
        <p>
          A car’s place may be a little old. Who holds a car must never be wrong.
        </p>
      </Section>

      <Section id="sums" title="Rough sums" eyebrow="Numbers first">
        <p>
          Now leave Asha’s 8 cars. Assume a big service: 1 million drivers online. Each phone sends its place every 4 seconds. Assume 5 million rides a day.
        </p>
        <Formula
          tex={String.raw`\frac{1{,}000{,}000}{4} = 250{,}000 \qquad \frac{5{,}000{,}000}{86{,}400} \approx 58`}
          label="Places a second, and rides a second"
          where={[
            ["4", "seconds between two messages from one driver"],
            ["86{,}400", "seconds in a day"],
          ]}
        >
          <strong>In words:</strong> 1 million drivers ÷ 4 seconds = 250,000 messages a second. 5 million rides ÷ a day’s seconds ≈ 58 a second.
        </Formula>
        <p>
          So places arrive over 4,000 times as often as rides. The busy part is not booking. It is keeping the map up to date.
        </p>
        <p>
          Rush hour is higher than average, so plan for several times that.
        </p>
        <p>
          How much memory is the newest place of each car? Assume 100 bytes each. A million cars then need about 100 MB, which one machine can hold.
        </p>
        <p>
          Saving every message is another matter. 250,000 × 100 bytes is 25 MB a second. Over a full day, that is about 2.2 TB (terabytes, millions of MB). This assumes all drivers stay online all day.
        </p>
      </Section>

      <Section id="places" title="Places change all the time" eyebrow="The busy part">
        <p>
          Start with the simple version. One server and one database table hold every car. For each request, the server measures the distance to every car.
        </p>
        <p>
          At our size, two things break. The database gets 250,000 changes a second. And every request measures a million cars. At 58 requests a second, that is 58 million distance sums a second.
        </p>
        <p>The grown version splits the work by how fresh and how safe each thing must be.</p>
        <StepsList
          items={[
            { title: "Keep only the newest place, in memory", body: "A new message replaces the old one. The car moves from its old square list to the new one. Memory is far faster to change than a disk." },
            { title: "Send the history somewhere else", body: "Each message also goes into a stream: a long, ordered log that other programs read later. It serves trip routes, distance for the fare, and disputes." },
            { title: "Forget quiet cars", body: "If a car sends nothing for, say, 30 seconds, drop it from its square. Do not offer a car you cannot hear." },
          ]}
        />
        <p>
          Losing one message from a free car does little harm. The next one arrives in about 4 seconds. If the whole memory index dies, the drivers’ next messages rebuild most of it within seconds. Who is busy must come from the saved trips.
        </p>
        <p>
          A paid trip’s history matters more, since the fare may depend on it. Keep copies of that stream. See <Link href="/system-design/message-queues" className="text-indigo-700 underline">message queues</Link>.
        </p>
      </Section>

      <Section id="nearby" title="Finding the nearest cars" eyebrow="The search">
        <p>
          The rule from paper works on a big map too. Look at the rider’s square and its neighbours. Then check the edge. If the nearest car found is farther than the edge of the searched area, a car outside it could be closer. So look one ring further.
        </p>
        <p>
          This code keeps a dictionary from square to cars, and looks only around the rider.
        </p>
        <CodeBlock
          lang="python"
          title="near.py"
          code={GRID}
          output={`[(1.0, 'C'), (1.4, 'B'), (1.4, 'G')]
checked 3 of 8
[(1.0, 'C'), (1.4, 'B'), (1.4, 'G'), (2.0, 'E')]`}
        />
        <p>
          <strong>In words:</strong> Asha is at (3,4), so <code>near</code> visits columns 2 to 4 and rows 3 to 5. It finds C at 1.0, then B and G at 1.4. With <code>ring=2</code> it visits 25 squares and also finds E at 2.0.
        </p>
        <p>
          The figure uses a new town, 12 km wide, with 40 cars. Move the rider and change the square size.
        </p>
        <NearbySearch />
        <p>
          How big should a square be? If squares are tiny, most are empty, and you widen many times. If they are huge, each one holds too many cars. Here is a rough count, for cars spread evenly and away from the map edge.
        </p>
        <Formula
          tex={String.raw`\text{checked} \approx 9 \times d \times s^2`}
          label="Cars in the 9 squares"
          where={[
            ["9", "the rider’s square and its 8 neighbours"],
            ["d", "free cars in 1 square km"],
            ["s", "side of one square, in km"],
          ]}
        >
          <strong>In words:</strong> assume 5 free cars per square km. With 1 km squares you check about 9 × 5 × 1 = 45 cars. With 3 km squares it is 9 × 5 × 9 = 405 cars. With 200 m squares it is about 2, often too few.
        </Formula>
        <p>
          Real cars crowd at stations. So small squares suit busy areas, and larger ones suit quiet areas.
        </p>
        <Callout kind="note" title="Going deeper: grids of the whole earth">
          <strong>Geohash</strong> turns a position into a short text; a longer text means a smaller box. Places with the same start of text are near. But two near places on either side of a border can start differently, so you still check neighbours. <strong>S2</strong> (from Google) and <strong>H3</strong> (from Uber) are other grids of the earth. H3 mostly uses six-sided cells.
        </Callout>
      </Section>

      <Section id="matching" title="Who gets which car" eyebrow="Matching">
        <p>
          Ask the map service for the ETA of each near car. A few cars are cheap to ask about. A million are not.
        </p>
        <Trap
          title="“The nearest car on the map is the fastest one”"
          wrong="Offer car C, because it is 1 step from Asha."
          right="Compare driving times of the near cars: B takes 4 min, C takes 9."
          why="A river, a one-way street or a jam makes a straight line lie."
        />
        <p>
          Now two riders wait at once. The easy rule is <strong>greedy</strong>: each rider, in turn, takes the best car left. The other rule is <strong>batching</strong>: collect requests for a short time, such as 2 seconds, then match them together.
        </p>
        <QuickCheck
          kind="predict"
          question="Rider 1 is 2 minutes from car 1 and 3 from car 2. Rider 2 is 3 from car 1 and 9 from car 2. What is the smallest total waiting time?"
          options={["11 minutes", "8 minutes", "6 minutes"]}
          answer={2}
          explanation="Greedy gives rider 1 car 1 (2 min), so rider 2 gets car 2 (9 min): 11. Swapped: 3 + 3 = 6. The figure below shows both."
        />
        <MatchPairs />
        <p>
          The swap has a price: rider 1 waits 3 minutes instead of 2. The batch also makes everyone wait for the batch to close. Greedy is simple and answers at once. Batching usually helps when many requests and cars are close together.
        </p>
      </Section>

      <Section id="claim" title="One car, one rider" eyebrow="The hard rule">
        <p>
          Many servers take requests at once. Two of them may pick car C in the same split second. Asha is back with C as the nearest car, on a day with no river. Press Next, then switch the rule.
        </p>
        <ClaimRace />
        <p>
          The fix is a claim in one step: “write this name only if the card is empty”. The store answers yes or no. This code shows it with SQLite, a small database that comes with Python.
        </p>
        <CodeBlock
          lang="python"
          title="claim.py"
          code={CLAIM}
          output={`Asha claims C: 1
Ravi claims C: 0
Ravi claims B: 1
[('B', 'Ravi'), ('C', 'Asha')]`}
        />
        <p>
          <strong>In words:</strong> Asha’s <code>UPDATE</code> finds car C with an empty rider, and changes 1 row. Ravi’s finds no such row, so it changes 0. Ravi then claims B and gets 1.
        </p>
        <p>
          A claim needs a time limit. The driver may not answer. So hold the car for, say, 15 seconds. If the driver says no, or the time passes, free the card and offer the next car.
        </p>
        <p>
          Accepting is also a conditional write. It works only if the card still names this trip and the time has not passed. So a late “yes” cannot take a car that moved on.
        </p>
        <Trap
          title="“I checked that the car was free, so it is safe to book it”"
          wrong="Read the card, see it is empty, then write the name in a second step."
          right="Write only if empty, in one step, and check how many rows changed."
          why="Another server can write between your read and your write."
        />
        <Callout kind="note" title="Going deeper: the same claim in Redis">
          The command is <code>SET car:C trip-7 NX EX 15</code>. NX means only if the key does not exist. EX means delete it after 15 seconds. If that server loses its latest writes, a claim can be lost too. So also check it when saving the trip.
        </Callout>
      </Section>

      <Section id="trip" title="The life of a trip" eyebrow="States">
        <p>
          A trip passes through fixed stages. A list of stages and the allowed moves between them is a <strong>state machine</strong>. Ours has 7 states: asked, offered, accepted, arrived, driving, done and cancelled.
        </p>
        <p>
          A done trip cannot go back to driving. Press the events and watch which buttons stay active.
        </p>
        <TripLife />
        <p>
          Save every change to a durable database (one that survives a crash) before you tell anyone. Then a new server can pick the trip up. Phones also resend messages after a bad connection. Make a repeated “ride ends” do nothing the second time; this is called <strong>idempotent</strong>.
        </p>
      </Section>

      <Section id="system" title="The whole system, and growth" eyebrow="Putting it together">
        <p>One job each.</p>
        <CompareTable
          head={["Part", "Its job"]}
          rows={[
            ["Location service", "Takes the 250,000 places a second and updates the square lists"],
            ["Matching service", "Finds near cars, asks for ETAs, claims one"],
            ["Trip service", "Runs the state machine and saves every change"],
            ["Map service", "Gives driving routes and times"],
            ["Stream", "Keeps the history of places for later use"],
            ["Push channel", "Sends offers to drivers and car positions to riders over an open connection"],
          ]}
        />
        <p>
          One machine cannot serve the whole world. Split the work by city or region. Each has its own square lists and matching.
        </p>
        <p>
          Borders need care. A rider near the edge of a region also asks the next region for cars on the other side. The claim is made where that car’s card lives. The trip belongs to the region where it starts, even if it ends elsewhere.
        </p>
        <p>
          A busy region can be split again. More on splitting is in <Link href="/system-design/replication-sharding" className="text-indigo-700 underline">replication and sharding</Link>.
        </p>
      </Section>

      <Section id="corners" title="Hard corners" eyebrow="What goes wrong">
        <p>
          <strong>The phone loses the network.</strong> The trip stays in the database. The driver’s app keeps its points and sends them later. The rider sees “last seen” rather than a frozen car. Never cancel a trip in progress only because of silence. After a long gap, alert support.
        </p>
        <p>
          <strong>The place is wrong.</strong> Phone positions can be off by tens of metres, often more between tall buildings. Snap the car to a road. Let the rider move the pickup pin.
        </p>
        <p>
          <strong>Few cars, many riders.</strong> Apps often raise the price in that area for a while. Some riders wait, and more drivers may come. Show the price before the rider accepts, and keep it for that trip.
        </p>
        <p>
          <strong>Payment.</strong> Charge after the ride, once, even if the request is sent twice. That needs its own care: see <Link href="/system-design/design-payments" className="text-indigo-700 underline">designing payments</Link>.
        </p>
        <QuickCheck
          question="A driver accepts Asha's trip 20 seconds after the offer. The limit was 15 seconds, and the car was already offered to Ravi. What should happen?"
          options={[
            "The accept succeeds, because Asha asked first",
            "The accept is refused, because the card no longer names Asha's trip",
            "Both riders share the car",
          ]}
          answer={1}
          explanation="Accept is a conditional write. It works only while the card still names Asha’s trip and the time has not passed. The driver’s app shows that the offer expired."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Asha is at (3,4). Which squares do you check first?", back: "Columns 2 to 4, rows 3 to 5: 9 squares. They hold B, C and G, so 3 cars instead of 8." },
            { front: "When must the search widen by a ring?", back: "When no car is found, or the nearest found is farther than the edge of the searched area." },
            { front: "1 million drivers send a place every 4 s. How many a second?", back: "1,000,000 ÷ 4 = 250,000 a second." },
            { front: "Why is losing one free car’s message harmless?", back: "Only the newest place matters, and the next one comes in about 4 seconds." },
            { front: "Why is “look, then write” unsafe?", back: "Two servers can both see an empty card before either writes. Both riders are told the car is theirs." },
            { front: "Is the nearest car in a straight line the fastest?", back: "Not always. Compare the driving time (ETA) of the few near cars." },
            { front: "Does greedy matching give the smallest total wait?", back: "Not always. In the 2 × 2 example greedy gives 11 min and matching together gives 6." },
            { front: "What if a driver does not answer an offer?", back: "The time limit ends, the car is freed, and the trip goes back to asked. Offer the next car." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/message-queues", title: "Message queues", why: "The stream that keeps the history of places." },
            { href: "/system-design/replication-sharding", title: "Replication and sharding", why: "Splitting the map by region." },
            { href: "/system-design/design-chat-app", title: "Design a chat app", why: "Pushing messages over open connections." },
            { href: "/system-design/design-payments", title: "Design payments", why: "Charging once after the ride." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Two kinds of data", body: "Places may be a little old: keep the newest in memory. Claims and trips must be right: save them safely." },
            { title: "Search by square", body: "Rider’s square plus neighbours. Widen if empty or if the edge is closer than the best car." },
            { title: "Then ask the road", body: "Get ETAs for the few near cars only." },
            { title: "One claim", body: "Write only if empty, in one step, with a time limit." },
            { title: "Trip states", body: "Allow only listed moves, save each one, and make repeats harmless." },
            { title: "Grow by region", body: "Each city has its own index. A trip belongs to where it starts." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How do you find the cars near a rider?",
            a: (
              <p>
                <strong>In short:</strong> sort cars into map squares and look only near the rider. Read the rider’s square and its neighbours. Widen if they are empty, or the best car is farther than the edge. Then compare driving times.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why not store cars in a SQL table and compute the distance to all of them?",
            a: (
              <p>
                <strong>In short:</strong> it checks every car for every request, and places change far too often. With 1 million cars and 58 requests a second, that is 58 million distance sums a second. A database can have a spatial index, but 250,000 changes a second to disk-based rows is still costly. Keep the newest places in memory.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you choose the size of a square?",
            a: (
              <p>
                <strong>In short:</strong> small enough to skip most cars, big enough to find some. The cars checked are about 9 × density × side². Busy areas suit small squares and quiet areas big ones. A grid with levels, such as geohash, S2 or H3, lets you pick.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you stop two riders from getting the same car?",
            a: (
              <p>
                <strong>In short:</strong> claim the car with one atomic step that works only if it is free. For example, update the row where rider is null and check that 1 row changed. Give the claim a time limit. Make accept conditional on the same claim.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A driver goes offline in the middle of a trip. What happens?",
            a: (
              <p>
                <strong>In short:</strong> the trip stays open and waits. Its state is saved in the database, so no server memory is needed. The app sends the stored points when the network returns. The rider sees the last known place. After a long silence, flag the trip for a person to check.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you handle 250,000 location messages a second?",
            a: (
              <p>
                <strong>In short:</strong> split them over many servers and keep only the newest place in memory. Route by region, so each server owns some areas. Write the history to a stream, which other programs read later. Drop cars that go quiet. A car crossing into another region is added there and removed from the old one.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Greedy matching or batched matching? And how do you split the data?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> batch when requests are dense, and split everything by region.
                </p>
                <p>
                  Greedy answers at once but can give a worse total. A batch lets you pick pairs together, but adds a short delay, and some riders may wait longer. Each region matches its own riders. Border requests ask the neighbour too.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
