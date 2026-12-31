import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { MakeYourGuess } from "./widgets/_shared-b";
import { BoardingPlay, FlightSimulator, ProbabilityTree } from "./widgets/airplane-seat";

/** A row of seats. Only the first and the last one decide the game. */
function TwoSeatsPicture() {
  return (
    <svg
      viewBox="0 0 240 110"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A row of seats. Seat 1 is green, the last seat is red, and the seats between them are grey"
    >
      <text x={120} y={18} fontSize={12} textAnchor="middle" fill="#18181b">
        Which one is taken first?
      </text>
      <rect x={14} y={32} width={36} height={36} rx={8} fill="#ccfbf1" stroke="#0d9488" strokeWidth={3} />
      {[58, 102, 146].map((x) => (
        <rect key={x} x={x} y={36} width={36} height={28} rx={6} fill="#f4f4f5" stroke="#d4d4d8" />
      ))}
      <rect x={190} y={32} width={36} height={36} rx={8} fill="#fee2e2" stroke="#dc2626" strokeWidth={3} />
      <text x={32} y={84} fontSize={11} textAnchor="middle" fill="#0f766e">
        seat 1
      </text>
      <text x={208} y={84} fontSize={11} textAnchor="middle" fill="#b91c1c">
        last seat
      </text>
      <text x={120} y={102} fontSize={10} textAnchor="middle" fill="#52525b">
        other seats only pass it on
      </text>
    </svg>
  );
}

/** The 3-seat plane as a tree: every way it can go. */
function ThreeSeatTree() {
  // [y of the box, chance of this path, is it a good end?]
  const ends: [number, string, boolean][] = [
    [22, "✓ 1/3", true],
    [62, "✓ 1/6", true],
    [108, "✗ 1/6", false],
    [148, "✗ 1/3", false],
  ];
  return (
    <svg
      viewBox="0 0 260 168"
      className="mx-auto h-auto w-full max-w-sm"
      role="img"
      aria-label="Tree for 3 seats. Passenger 1 picks seat 1, 2 or 3. After seat 2, passenger 2 picks seat 1 or 3. Green ends add up to one half, red ends too"
    >
      <g stroke="#a1a1aa" strokeWidth={1.5}>
        <line x1={34} y1={76} x2={192} y2={22} />
        <line x1={37} y1={85} x2={112} y2={85} />
        <line x1={34} y1={94} x2={192} y2={148} />
        <line x1={137} y1={80} x2={192} y2={62} />
        <line x1={137} y1={90} x2={192} y2={108} />
      </g>
      <circle cx={24} cy={85} r={13} fill="#c2410c" />
      <circle cx={125} cy={85} r={13} fill="#c2410c" />
      <text x={24} y={89} fontSize={10} textAnchor="middle" fill="#ffffff">
        P1
      </text>
      <text x={125} y={89} fontSize={10} textAnchor="middle" fill="#ffffff">
        P2
      </text>
      <text x={82} y={50} fontSize={10} textAnchor="end" fill="#52525b">
        seat 1
      </text>
      <text x={74} y={80} fontSize={10} textAnchor="middle" fill="#52525b">
        seat 2
      </text>
      <text x={70} y={124} fontSize={10} textAnchor="end" fill="#52525b">
        seat 3
      </text>
      <text x={158} y={62} fontSize={10} textAnchor="middle" fill="#52525b">
        seat 1
      </text>
      <text x={158} y={116} fontSize={10} textAnchor="middle" fill="#52525b">
        seat 3
      </text>
      {ends.map(([y, label, good]) => (
        <g key={y}>
          <rect x={192} y={y - 10} width={60} height={20} rx={10} fill={good ? "#ccfbf1" : "#fee2e2"} stroke={good ? "#0d9488" : "#dc2626"} />
          <text x={222} y={y + 4} fontSize={11} textAnchor="middle" fill="#18181b">
            {label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function AirplaneSeat() {
  return (
    <>
      <Lead>
        <p>
          100 people board a full plane, one at a time. Passenger 1 goes first, then passenger 2, and so on. Passenger number k has a ticket for seat
          number k. But passenger 1 has lost the ticket, so they sit anywhere: every seat is equally likely.
        </p>
        <p>
          Everyone after them sits in their own seat if it is free. If it is taken, they pick any free seat, each one equally likely. What is the chance
          that passenger 100, the last one, gets seat 100?
        </p>
      </Lead>

      <BigIdea
        hook="Do not follow 100 people. Watch only two seats: seat 1 and the last seat."
        because="Once somebody takes seat 1, everyone later finds their own seat free. Once somebody takes the last seat, the last passenger has lost it."
      >
        <TwoSeatsPicture />
      </BigIdea>

      <Section id="by-hand" title="First, a tiny plane" eyebrow="Start here">
        <p>
          Take <strong>2 seats</strong>. Passenger 1 sits on seat 1 or seat 2, equally likely. So passenger 2 gets the right seat in 1 of 2 cases.
        </p>
        <p>
          Now take <strong>3 seats</strong>. Same rules.
        </p>
        <QuickCheck
          kind="predict"
          question="3 seats. What is the chance that passenger 3, the last one, gets seat 3?"
          options={["1/3, because there are 3 seats", "1/2", "2/3, because passenger 1 takes seat 3 only 1 time in 3", "1/4"]}
          answer={1}
          explanation="It is one half, the same as with 2 seats. Passenger 1 is not the only one who can take seat 3. The table below counts every case."
        />
        <p>Passenger 1 has three choices. Each one has chance 1/3.</p>
        <CompareTable
          head={["P1 takes", "What happens", "Seat 3 free?", "Chance"]}
          rows={[
            ["Seat 1", "All sit right", "✓ yes", "1/3"],
            ["Seat 3", "Seat 3 is gone", "✗ no", "1/3"],
            ["Seat 2", "P2 takes seat 1", "✓ yes", "1/3 × 1/2"],
            ["Seat 2", "P2 takes seat 3", "✗ no", "1/3 × 1/2"],
          ]}
          caption="P1 and P2 mean passenger 1 and passenger 2. When P1 takes seat 2, P2 picks seat 1 or seat 3, half and half."
        />
        <ThreeSeatTree />
        <p>
          Add the good cases: 1/3 + half of 1/3 = 1/3 + 1/6 = <strong>1/2</strong>. Look at every choice that was made. In the end the question was
          always “seat 1 or the last seat?”. Does this still hold with 100 seats? You will guess that next.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["All the ways it can go, drawn as branches", "a tree of cases"],
            ["1/3 × 1/2 for two picks in a row", "the chance along a branch: multiply"],
            ["Seat 1 and the last seat look the same to a person who is choosing", "symmetry"],
            ["Every free seat has the same chance", "a uniformly random pick"],
          ]}
        />
      </Section>

      <Section id="the-puzzle" title="The puzzle" eyebrow="Basics">
        <p>
          Back to the full plane: 100 seats, passengers 1 to 100 in order. Passenger 1 picks a <strong>uniformly random</strong> seat. A later passenger
          takes their own seat if it is free, otherwise a uniformly random free seat. Lock in your guess first.
        </p>
        <MakeYourGuess
          question="What's the probability that the last of the 100 passengers sits in their own seat?"
          min={0}
          max={1}
          step={0.01}
          initial={0.1}
          answer={0.5}
          format="pct"
          tolerance={0.02}
          typical={<>Common first guesses are 1% (“passenger 1 has to hit seat 1”) and about 37%.</>}
          reveal={
            <>
              <strong>Exactly 1/2</strong>. It is also 1/2 for 3 seats or 1000 seats: for any number of 2 or more. The mix-up can pass through many
              people, but it can only end in two ways. The two are equally likely.
            </>
          }
        />
        <p>Now watch some flights. A <strong>displaced</strong> passenger is one who finds their seat taken. Press Play and look at which seat stays free
          until the end.</p>
        <BoardingPlay />
        <Trap
          title="“I must follow all 100 passengers”"
          wrong="List every way the random picks can go. There are 2⁹⁹ ways, about 6 followed by 29 zeros."
          right="Solve 2 seats and 3 seats. Both give 1/2. Then look for the reason."
          why="A tiny case is small enough to count, and it often shows the pattern of the big one."
        />
      </Section>

      <Section id="simulate" title="Run 10,000 flights" eyebrow="See it">
        <p>
          A <strong>simulation</strong> lets the computer play many flights and count. It gives you the number before you have a proof. The figure saves
          work: it follows only the people who choose at random.
        </p>
        <p>Run 10,000 flights and look at which seat was left for the last passenger.</p>
        <FlightSimulator />
        <p>This code boards every passenger, 20,000 times each for planes of 2, 10 and 100 seats.</p>
        <CodeBlock
          title="A direct simulation"
          code={`import random
random.seed(1)                                # same random picks on every run

def last_gets_seat(n):
    free = list(range(1, n + 1))              # seats 1, 2, ..., n
    free.remove(random.choice(free))          # passenger 1 sits anywhere
    for p in range(2, n):                     # passengers 2 .. n-1
        if p in free:
            free.remove(p)                    # own seat is free
        else:
            free.remove(random.choice(free))  # taken: any free seat
    return free == [n]                        # is the one seat left seat n?

for n in (2, 10, 100):
    trials = 20_000
    wins = sum(last_gets_seat(n) for _ in range(trials))   # True counts as 1
    print(n, wins / trials)`}
          highlightLines={[12]}
          output={`2 0.50225
10 0.5004
100 0.50225`}
        />
        <p>
          <strong>In words:</strong> <code>random.choice</code> picks one item from a list, and <code>remove</code> marks that seat as taken. After
          passenger n − 1, one seat is left. For 2, 10 and 100 seats it is seat n about half the time.
        </p>
      </Section>

      <Section id="symmetry" title="Why it is one half" eyebrow="The math">
        <p>Here is the reason in five steps. n is the number of seats.</p>
        <StepsList
          items={[
            {
              title: "Only random choosers matter",
              body: "A random chooser is passenger 1, or anyone who finds their seat taken. Everyone else takes their own seat.",
            },
            {
              title: "Only a random chooser can take seat 1 or seat n",
              body: "No passenger before the last one owns seat n. Seat 1 belongs to passenger 1, who chooses at random.",
            },
            {
              title: "A chooser treats seat 1 and seat n the same",
              body: "While both are free and m seats are free in all, each of the two has chance 1/m.",
            },
            {
              title: "Three kinds of pick",
              body: "Seat 1: the mix-up ends, and everyone later sits right. Seat n: the last passenger loses. Any other seat j: passenger j becomes the next random chooser.",
            },
            {
              title: "So it is a fair coin",
              body: "Seat 1 or seat n is picked first, each with chance 1/2. So the last free seat is seat n or seat 1.",
            },
          ]}
        />
        <p>
          This is the 3-seat plane again, only bigger. There, seat 2 put the choice off to passenger 2. Here, many people may put it off, one after
          another.
        </p>
        <Callout kind="intuition">
          <p>
            Swap the labels “seat 1” and “seat n” at the last pick. A path where you win becomes a path where you lose, with the same chance. So wins and
            losses pair up. The tree below shows the pairs: click a green or red end.
          </p>
        </Callout>
        <ProbabilityTree />
        <p>
          There is a second proof. It solves a plane of n seats by using smaller planes. This is called <strong>recursion</strong>.
        </p>
        <Formula
          label="The same result by recursion"
          tex={String.raw`P(n) = \underbrace{\tfrac{1}{n}\cdot 1}_{\text{seat }1} + \underbrace{\tfrac{1}{n}\cdot 0}_{\text{seat }n} + \sum_{j=2}^{n-1}\tfrac{1}{n}\,P(n-j+1) = \tfrac{1}{n} + \tfrac{n-2}{n}\cdot\tfrac12 = \tfrac12`}
          phoneTex={String.raw`\begin{aligned} P(n) &= \tfrac{1}{n}\cdot 1 + \tfrac{1}{n}\cdot 0 \\ &\quad + \sum_{j=2}^{n-1}\tfrac{1}{n}\,P(n-j+1) \\ &= \tfrac{1}{n} + \tfrac{n-2}{n}\cdot\tfrac12 = \tfrac12 \end{aligned}`}
          where={[
            [String.raw`P(n)`, "the chance that the last of n passengers gets their seat"],
            [String.raw`j`, "the seat that passenger 1 takes"],
            [String.raw`\textstyle\sum`, "add this up for every j from 2 to n − 1"],
          ]}
        >
          <strong>In words:</strong> with 3 seats, seat 1 gives 1/3 and seat 3 gives 0. Seat 2 gives 1/3 × P(2). The total is 1/3 + 1/6 = 1/2. In general, if passenger 1
          takes seat j, passengers 2 to j − 1 sit right. Passenger j then faces the same puzzle with n − j + 1 seats, where seat 1 acts as their own
          seat. P(2) = 1/2, so every smaller plane gives 1/2, one size after another. This step is called <strong>induction</strong>.
        </Formula>
        <QuickCheck
          question="Same flight of 100. What is the chance that passenger 99 (second to last) sits in their own seat?"
          options={["1/2", "2/3", "98/99", "1/99"]}
          answer={1}
          explanation={
            <>
              Look at three seats: 1, 99 and 100. A random chooser is equally likely to take any of the three first. Passenger 99 loses only if seat 99
              goes first. So they keep it with chance 2/3. In general, passenger k (from 2 to n) keeps their seat with chance{" "}
              <Tex>{String.raw`\frac{n-k+1}{n-k+2}`}</Tex>.
            </>
          }
        />
      </Section>

      <Section id="variants" title="Follow-up questions" eyebrow="Advanced">
        <p>
          One trick answers most follow-ups. Find the seats that decide the question. A random chooser treats them all the same, so each is equally likely
          to be taken first. Then count.
        </p>
        <p>
          Two symbols appear below. <strong>Hₙ</strong> means 1 + 1/2 + 1/3 + … + 1/n. <strong>ln n</strong> is the natural logarithm, a number that grows
          very slowly. An <strong>expected</strong> number is the average over
          very many flights.
        </p>
        <CompareTable
          head={["Question", "Answer", "Why"]}
          rows={[
            ["Last passenger gets own seat", "1/2", "Seat 1 or seat n goes first"],
            ["Passenger k gets own seat (k from 2 to n)", "(n − k + 1)/(n − k + 2)", "Loses only if seat k goes first among 1, k, k+1, …, n"],
            ["Last m passengers all get own seats (m below n)", "1/(m + 1)", "Seat 1 must go first among 1 and the last m seats"],
            ["Expected displaced passengers (not counting P1)", "Hₙ − 1 ≈ ln n − 0.42", "Add 1/(n − k + 2) for k = 2 to n: 4.19 for n = 100"],
            ["Expected people in the wrong seat", "Hₙ − 1/n", "The displaced ones, plus P1 unless they hit seat 1"],
            ["P1 avoids seat 1 on purpose", "(n − 2)/(2(n − 1))", "Seat n with chance 1/(n − 1), else a fair coin: 0.495 for n = 100"],
          ]}
          caption="P1 means passenger 1."
        />
        <p>
          The number of displaced passengers grows only like ln n. Most people are never disturbed. In the bottom chart of the simulation, the trouble
          piles up at the very end of the queue.
        </p>
      </Section>

      <Section id="under-pressure" title="Explaining it aloud" eyebrow="In practice">
        <StepsList
          items={[
            { title: "Check the rules", body: "Every pick is equally likely? Boarding in seat order? A displaced passenger may take any free seat?" },
            { title: "Do 2 and 3 seats by hand", body: "For 3: seat 1 (1/3) wins, seat 3 (1/3) loses, seat 2 (1/3) is half and half. Total 1/2." },
            { title: "Say that you expect a symmetry", body: "Guess 1/2 for every size. An answer that does not depend on n hints that two cases balance." },
            { title: "Say the key fact", body: "The last free seat is seat 1 or seat n, and a random chooser is equally likely to take either." },
            { title: "Keep the recursion as a backup", body: "If they want a strict proof: P(n) = 1/n + (1/n) × (sum of P of the smaller planes), then induction." },
            { title: "Go one step further", body: "Passenger k keeps their seat with chance (n − k + 1)/(n − k + 2)." },
          ]}
        />
        <Callout kind="tip">
          <p>
            The one sentence to remember: <em>“It is decided when somebody sits in seat 1 or seat 100. A random chooser is equally likely to pick
            either one.”</em>
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Lost boarding pass: chance the last passenger gets their seat?", back: "1/2, for any plane with 2 or more seats." },
            { front: "3 seats: how do you get 1/2 by hand?", back: "P1 takes seat 1: win (1/3). Seat 3: lose. Seat 2: P2 picks seat 1 or 3, so half of 1/3 wins.\n1/3 + 1/6 = 1/2" },
            { front: "Why do only seat 1 and the last seat matter?", back: "Seat 1 taken: everyone later sits right. Last seat taken: the last passenger loses. Any other seat only passes the choice on." },
            { front: "Why are the two outcomes equally likely?", back: "Every random chooser gives seat 1 and the last seat the same chance. So each is taken first half the time." },
            { front: "Passenger 1 must hit seat 1 for the last one to win. True?", back: "No. A later random chooser can take seat 1 too, and that also saves the last passenger." },
            { front: "Can the last passenger end up in seat 2?", back: "No. The last free seat is always seat 1 or their own seat." },
            { front: "Chance that passenger k (2 to n) gets their own seat?", back: "(n − k + 1) ÷ (n − k + 2)\nFor the second to last passenger it is 2/3." },
            { front: "Average number of displaced passengers, not counting passenger 1?", back: "1/2 + 1/3 + … + 1/n = Hₙ − 1.\nAbout 4 on a 100-seat plane." },
          ]}
        />
        <Connections
          items={[
            { href: "/puzzles/monty-hall", title: "Monty Hall", why: "Another puzzle where a small case by hand beats your first guess." },
            { href: "/puzzles/coupon-collector", title: "Coupon collector", why: "The same sum 1 + 1/2 + … + 1/n appears again." },
            { href: "/dsa/dynamic-programming", title: "Dynamic programming", why: "Solve a big case from smaller ones, as the recursion does here." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Answer", body: "1/2 for every n of 2 or more. The last passenger gets seat n or seat 1, never another." },
            { title: "Symmetry", body: "A random chooser cannot favour seat 1 over seat n. The first of the two to be taken decides everything." },
            { title: "Putting it off", body: "Taking another seat j makes passenger j the next random chooser: same puzzle, fewer seats." },
            { title: "Recursion", body: "P(n) = 1/n + (1/n)·Σⱼ P(n − j + 1), for j from 2 to n − 1. It gives 1/2 by induction from P(2) = 1/2." },
            { title: "Passenger k", body: "Keeps their seat with chance (n − k + 1)/(n − k + 2): 2/3 for the second to last." },
            { title: "Little trouble", body: "Expected displaced passengers Hₙ − 1, close to ln n: about 4 on a 100-seat plane." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Solve the 3-passenger version by hand.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the last passenger wins with chance one half.
                </p>
                <p>
                  Passenger 1 picks seat 1, 2 or 3, each with chance 1/3. Seat 1: everyone sits right. Seat 3: the last passenger loses. Seat 2:
                  passenger 2 takes seat 1 or seat 3, half and half. Total: 1/3 + 1/3 · 1/2 = 1/2.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Does the answer change for a plane with 10,000 seats?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, it is still one half.
                </p>
                <p>
                  The last free seat is seat 1 or seat n with equal chance. What grows with n is how long the mix-up lasts. The expected number of
                  displaced passengers is <Tex>{String.raw`H_n - 1 \approx \ln n - 0.42`}</Tex>, still only about 9 for 10,000 seats.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is the probability that passenger k sits in their own seat?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is (n − k + 1) out of (n − k + 2), for k from 2 to n.
                </p>
                <p>
                  Look at seats 1, k, k + 1, …, n. Only a random chooser can take one of them before passenger k boards. The first of these seats to be
                  taken is equally likely to be any of the n − k + 2. Passenger k is displaced only if it is seat k. So the answer is{" "}
                  <Tex>{String.raw`\frac{n-k+1}{n-k+2}`}</Tex>. Check: k = n gives 1/2. k = 2 gives (n − 1)/n, because passenger 2 is displaced only
                  if passenger 1 takes seat 2.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "On average, how many passengers have to pick a random seat because theirs was taken?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> only a few, about 4.19 when there are 100 seats.
                </p>
                <p>
                  The average of a count is the sum of each person&apos;s chance. This rule is called linearity of expectation. So add the chances of
                  being displaced: <Tex>{String.raw`\sum_{k=2}^{n} \frac{1}{n-k+2} = \frac12 + \frac13 + \dots + \frac1n = H_n - 1`}</Tex>. Passenger 1
                  is in a wrong seat with chance 1 − 1/n. Adding that gives <Tex>{String.raw`H_n - 1/n`}</Tex> people in wrong seats.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Passenger 1 is mischievous and deliberately sits in a random seat that is NOT their own. Now what?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the chance drops a little below one half.
                </p>
                <p>
                  Passenger 1 picks from seats 2 to n, all equally likely. With chance 1/(n − 1) they take seat n, and the last passenger loses.
                  Otherwise they take a seat j in between. Then passenger j chooses at random, seat 1 and seat n are equal again, and the chance is 1/2.
                  Total: <Tex>{String.raw`\frac{n-2}{n-1}\cdot\frac12 = \frac{n-2}{2(n-1)}`}</Tex>, about 0.495 for n = 100.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Prove the 1/2 result rigorously, without hand-waving about symmetry.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> show it for 2 seats, then show that each bigger plane follows from the smaller ones.
                </p>
                <p>
                  This is induction on n. P(2) = 1/2. Passenger 1 takes each seat with chance 1/n. Seat 1: the last passenger wins. Seat n: they lose.
                  Seat j in between: passengers 2 to j − 1 sit right. Passenger j is now the lost passenger, with seats 1, j + 1, …, n. That is a smaller
                  plane of n − j + 1 seats, where seat 1 acts as their own seat. By induction it gives 1/2. So{" "}
                  <Tex>{String.raw`P(n) = \frac1n + \frac{n-2}{n}\cdot\frac12 = \frac12`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is the probability that the last two passengers both get their own seats? The last m?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> one third for the last two, and 1/(m + 1) for the last m.
                </p>
                <p>
                  Take n of at least 3 and look at seats 1, n − 1 and n. A random chooser is equally likely to take any of the three first. Both
                  passengers are happy only if it is seat 1. So 1/3. For the last m, with m below n, use seat 1 and the last m seats:{" "}
                  <Tex>{String.raw`\frac{1}{m+1}`}</Tex>.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
