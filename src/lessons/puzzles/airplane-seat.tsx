import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { MakeYourGuess } from "./widgets/_shared-b";
import { BoardingPlay, FlightSimulator, ProbabilityTree } from "./widgets/airplane-seat";

export default function AirplaneSeat() {
  return (
    <>
      <Lead>
        <p>
          The lost boarding pass is a favorite at trading firms because brute force is hopeless (100 passengers, an astronomically large tree of
          possibilities) while the answer is a clean <strong>1/2</strong>. Interviewers want to watch you find the symmetry that makes it obvious. By the end
          you&apos;ll be able to simulate it, enumerate it exactly for small n, prove it in three sentences and handle the standard follow-ups.
        </p>
      </Lead>

      <Section id="the-puzzle" title="The puzzle" eyebrow="Basics">
        <p>
          100 passengers board a full plane one at a time, in the order of their seat numbers. Passenger 1 has lost their boarding pass and sits in a seat
          chosen <strong>uniformly at random</strong>. Every later passenger sits in their own seat if it&apos;s free, and otherwise picks a{" "}
          <strong>uniformly random free seat</strong>. What is the probability that passenger 100, the last to board, ends up in their own seat?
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
          typical={<>Common first guesses are 1% (&quot;passenger 1 has to hit seat 1&quot;) and 1/e ≈ 37%.</>}
          reveal={
            <>
              <strong>Exactly 1/2</strong>, and not just for 100 passengers: for 3, for 1000, for any n ≥ 2. The chaos can run through many passengers, but
              it can only end in two ways, and they are equally likely. Watch a few flights before we prove it.
            </>
          }
        />
        <BoardingPlay />
        <Callout kind="pitfall">
          <p>
            Don&apos;t try to track 100 passengers. Even the list of possible chains of displaced passengers has 2<sup>99</sup> entries. Shrink to n = 2 and
            n = 3, notice the answer is 1/2 both times, and go looking for the reason.
          </p>
        </Callout>
      </Section>

      <Section id="simulate" title="Run 10,000 flights" eyebrow="See it">
        <p>
          A simulation settles the number before you have a proof, which is exactly what you&apos;d do on the job. The fast way to simulate only follows the
          random choosers: once someone picks seat 1 nobody else is ever displaced, and once someone picks seat n the last passenger has lost.
        </p>
        <FlightSimulator />
        <CodeBlock
          title="A direct simulation"
          code={`import random
random.seed(1)

def last_gets_seat(n):
    free = list(range(1, n + 1))
    free.remove(random.choice(free))          # passenger 1 sits anywhere
    for p in range(2, n):                     # passengers 2 .. n-1
        if p in free:
            free.remove(p)                    # own seat is free
        else:
            free.remove(random.choice(free))  # displaced: random free seat
    return free == [n]                        # the one seat left is the last passenger's?

for n in (2, 10, 100):
    trials = 100_000
    print(n, sum(last_gets_seat(n) for _ in range(trials)) / trials)`}
          highlightLines={[13]}
          output={`2 0.50022
10 0.50378
100 0.50045`}
        />
      </Section>

      <Section id="symmetry" title="The symmetry argument" eyebrow="The math">
        <p>The simulation says 1/2. Here is why, in five steps you can say out loud:</p>
        <StepsList
          items={[
            {
              title: "Only random choosers matter",
              body: "Passenger 1 and every displaced passenger pick uniformly among the free seats. Everyone else just takes their own seat.",
            },
            {
              title: "Seats 1 and n can only be taken by a random chooser",
              body: "Nobody else owns them before the last passenger boards. So both stay free until some random chooser picks one of them.",
            },
            {
              title: "Every random chooser sees both and picks each with the same probability",
              body: "If m seats are free, seat 1 and seat n each have probability 1/m. The chooser cannot tell them apart.",
            },
            {
              title: "Seat 1 ends the chaos; seat n dooms the last passenger; any other seat postpones",
              body: "After seat 1 is taken every remaining passenger finds their own seat free. Picking seat j (1 < j < n) only makes passenger j the next random chooser.",
            },
            {
              title: "So the first of {seat 1, seat n} to be chosen is a fair coin flip",
              body: "The last free seat is always seat 1 or seat n, each with probability exactly 1/2.",
            },
          ]}
        />
        <Callout kind="intuition">
          <p>
            Every random chooser treats seat 1 and seat n identically, so swapping their labels changes nothing about the process except who wins. Any
            sequence of choices ending in seat 1 has a mirror sequence ending in seat n with exactly the same probability. The tree below makes that pairing
            literal.
          </p>
        </Callout>
        <ProbabilityTree />
        <Formula
          label="The same result by recursion"
          tex={String.raw`P(n) = \underbrace{\tfrac{1}{n}\cdot 1}_{\text{seat }1} + \underbrace{\tfrac{1}{n}\cdot 0}_{\text{seat }n} + \sum_{j=2}^{n-1}\tfrac{1}{n}\,P(n-j+1) = \tfrac{1}{n} + \tfrac{n-2}{n}\cdot\tfrac12 = \tfrac12`}
        >
          If passenger 1 takes seat j, passengers 2…j−1 sit normally and passenger j faces exactly the original problem with n − j + 1 seats (seat 1 playing
          the role of their own seat). With P(2) = 1/2 and induction, every term in the sum is 1/2, and the whole thing collapses to 1/2.
        </Formula>
        <QuickCheck
          question="Same flight of 100. What is the probability that passenger 99 (second to last) sits in their own seat?"
          options={["1/2", "2/3", "98/99", "1/99"]}
          answer={1}
          explanation={
            <>
              Look at the three seats {"{1, 99, 100}"}. The first of them to be chosen by a random chooser is equally likely to be any of the three. Passenger
              99 loses only if seat 99 comes first, so they keep their seat with probability 2/3. In general passenger k keeps it with probability{" "}
              <Tex>{String.raw`\frac{n-k+1}{n-k+2}`}</Tex>.
            </>
          }
        />
      </Section>

      <Section id="variants" title="Follow-ups and variants" eyebrow="Advanced">
        <p>
          The same &quot;which special seat is chosen first&quot; trick answers almost every follow-up. Identify the seats that decide the event, note that
          every random chooser treats them symmetrically, and count.
        </p>
        <CompareTable
          head={["Question", "Answer", "Why"]}
          rows={[
            ["Last passenger gets own seat", "1/2", "First of {1, n} to be chosen"],
            ["Passenger k gets own seat (2 ≤ k ≤ n)", "(n − k + 1)/(n − k + 2)", "Loses only if seat k is first among {1, k, k+1, …, n}"],
            ["Last m passengers all get own seats", "1/(m + 1)", "Seat 1 must be first among {1, n−m+1, …, n}"],
            ["Expected displaced passengers (excluding #1)", "Hₙ − 1 ≈ ln n − 0.42", "Sum of 1/(n − k + 2) over k = 2…n; 4.19 for n = 100"],
            ["Expected people in the wrong seat", "Hₙ − 1/n", "Displaced ones plus passenger 1 unless they hit seat 1"],
            ["Passenger 1 deliberately avoids seat 1", "(n − 2)/(2(n − 1))", "Seat n with prob 1/(n−1), else back to the fair coin: 0.495 for n = 100"],
          ]}
          caption="All of these match a simulation to within noise; the bottom chart in the simulator shows the k-th passenger formula directly."
        />
        <p>
          The expected number of displaced passengers grows only like <Tex>{String.raw`\ln n`}</Tex>: most passengers are never disturbed, and the trouble
          concentrates at the very end of the queue, where the bottom chart of the simulator shoots up.
        </p>
      </Section>

      <Section id="under-pressure" title="Talking through it under pressure" eyebrow="In practice">
        <StepsList
          items={[
            { title: "Pin down the rules", body: "Uniform choices? Boarding in seat order? Displaced passengers choose uniformly among all free seats?" },
            { title: "Do n = 2 and n = 3 by hand", body: "n = 3: seat 1 (1/3) wins, seat 3 (1/3) loses, seat 2 (1/3) gives passenger 2 a 50/50. Total 1/3 + 1/6 = 1/2." },
            { title: "Conjecture 1/2 and say you expect a symmetry", body: "An answer independent of n is a strong hint that something cancels." },
            { title: "State the key fact", body: "The last free seat is always seat 1 or seat n, and every random chooser is equally likely to take either." },
            { title: "Offer the recursion as a backup proof", body: "If they want rigor: P(n) = 1/n + (1/n)·Σ P(n − j + 1), then induction." },
            { title: "Generalize before they ask", body: "Passenger k keeps their seat with probability (n − k + 1)/(n − k + 2)." },
          ]}
        />
        <Callout kind="tip">
          <p>
            The one sentence to land: <em>&quot;The game is decided the moment someone sits in seat 1 or seat 100, and every random chooser is equally likely
            to pick either one.&quot;</em> Everything else is detail.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Answer", body: "1/2 for every n ≥ 2. The last passenger gets seat n or seat 1, never anything else." },
            { title: "Symmetry", body: "Random choosers can't tell seat 1 from seat n; the first one picked decides everything." },
            { title: "Postponing", body: "Picking any other seat j just makes passenger j the next random chooser: same problem, fewer seats." },
            { title: "Recursion", body: "P(n) = 1/n + (1/n)·Σⱼ P(n − j + 1) = 1/2 by induction from P(2) = 1/2." },
            { title: "Passenger k", body: "Keeps their seat with probability (n − k + 1)/(n − k + 2): 2/3 for the second to last." },
            { title: "Disruption is small", body: "Expected displaced passengers Hₙ − 1 ≈ ln n: about 4 for a 100-seat plane." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Solve the 3-passenger version by hand.",
            a: (
              <p>
                Passenger 1 picks seat 1, 2 or 3 with probability 1/3 each. Seat 1: everyone sits correctly, last passenger wins. Seat 3: last passenger loses.
                Seat 2: passenger 2 is displaced and picks seat 1 or seat 3 with probability 1/2 each. Total: 1/3 + 1/3 · 1/2 = 1/2.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Does the answer change for a plane with 10,000 seats?",
            a: (
              <p>
                No. For any n ≥ 2 the last free seat is seat 1 or seat n with equal probability. What does change with n is how long the chaos lasts: the expected
                number of displaced passengers is <Tex>{String.raw`H_n - 1 \approx \ln n - 0.42`}</Tex>, still only about 9 for 10,000 seats.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is the probability that passenger k sits in their own seat?",
            a: (
              <p>
                <Tex>{String.raw`\frac{n-k+1}{n-k+2}`}</Tex> for 2 ≤ k ≤ n. Consider the seats {"{1, k, k+1, …, n}"}. None of them can be taken before a random
                chooser picks one, and the first pick among them is uniform over these n − k + 2 seats. Passenger k is displaced only if seat k comes first.
                Check: k = n gives 1/2, k = 2 gives (n − 1)/n (passenger 1 has to hit seat 2 exactly).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "On average, how many passengers have to pick a random seat because theirs was taken?",
            a: (
              <p>
                By linearity of expectation, sum the displacement probabilities:{" "}
                <Tex>{String.raw`\sum_{k=2}^{n} \frac{1}{n-k+2} = \frac12 + \frac13 + \dots + \frac1n = H_n - 1`}</Tex>. For n = 100 that is 4.19. Adding
                passenger 1 (in the wrong seat unless they hit seat 1, probability 1 − 1/n) gives <Tex>{String.raw`H_n - 1/n`}</Tex> people in wrong seats.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Passenger 1 is mischievous and deliberately sits in a random seat that is NOT their own. Now what?",
            a: (
              <p>
                Passenger 1 picks uniformly from seats 2…n. With probability 1/(n − 1) they take seat n and the last passenger loses. Otherwise they take some
                seat j with 1 &lt; j &lt; n, and passenger j becomes an ordinary random chooser for whom seat 1 and seat n are symmetric again, so the last
                passenger wins with probability 1/2. Total: <Tex>{String.raw`\frac{n-2}{n-1}\cdot\frac12 = \frac{n-2}{2(n-1)}`}</Tex>, about 0.495 for n = 100.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Prove the 1/2 result rigorously, without hand-waving about symmetry.",
            a: (
              <p>
                Induction on n. P(2) = 1/2. If passenger 1 picks seat 1 (prob 1/n) the last passenger wins; seat n (prob 1/n) they lose; seat j in between (prob
                1/n each) passengers 2…j−1 sit normally and passenger j is now the lost passenger in a problem with seats {"{1, j+1, …, n}"}, i.e. size n − j +
                1 &lt; n, where seat 1 plays the role of their own seat. By hypothesis that sub-problem gives 1/2, so{" "}
                <Tex>{String.raw`P(n) = \frac1n + \frac{n-2}{n}\cdot\frac12 = \frac12`}</Tex>.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the probability that the last two passengers both get their own seats? The last m?",
            a: (
              <p>
                Look at seats {"{1, n−1, n}"}: the first one picked by a random chooser is uniform over the three, and both passengers are happy only if it is
                seat 1. So 1/3. In general the last m passengers all sit correctly with probability <Tex>{String.raw`\frac{1}{m+1}`}</Tex>, using the set{" "}
                {"{1, n−m+1, …, n}"}.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
