import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BirthdayRoom, HashCollisions, MatchCurve, PairsAndProduct } from "./widgets/birthday-paradox";

/** Four people as dots, with all six pairs drawn as lines. */
function FourPeoplePicture() {
  const dots = [
    [70, 40],
    [190, 40],
    [190, 130],
    [70, 130],
  ];
  return (
    <svg viewBox="0 0 260 180" className="h-auto w-full max-w-sm" role="img" aria-label="Four dots for four people, joined by all six possible lines, one line for each pair">
      {dots.map(([x1, y1], i) => dots.slice(i + 1).map(([x2, y2]) => <line key={`${x1}-${y1}-${x2}-${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#7c3aed" strokeWidth={2.5} />))}
      {dots.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={11} fill="#4f46e5" />
      ))}
      <text x={130} y={16} fontSize={13} textAnchor="middle" fill="#18181b">
        4 people
      </text>
      <text x={130} y={162} fontSize={13} textAnchor="middle" fill="#6d28d9">
        6 pairs = 6 chances
      </text>
    </svg>
  );
}

export default function BirthdayParadox() {
  return (
    <>
      <Lead>
        <p>
          You are in a room with some other people. Each person has a birthday, one of 365 days. All days are equally likely, and nobody&apos;s birthday
          depends on anybody else&apos;s (no twins). We ignore 29 February. How many people make it more likely than not that some two share a
          birthday?
        </p>
        <p>Guess a number now. We will first solve a small version by hand.</p>
      </Lead>

      <BigIdea
        hook="Count pairs, not people. Every pair is one more chance for a match."
        because="A new person can match anybody who is already there. So the pairs grow much faster than the people."
        mnemonic="“People add, pairs pile up.”"
      >
        <FourPeoplePicture />
      </BigIdea>

      <Section id="by-hand" title="First, days of the week" eyebrow="Start here">
        <p>
          Forget dates for a moment. On which <strong>day of the week</strong> were you born? Say all 7 days are equally likely, and people do not
          affect each other.
        </p>
        <QuickCheck
          kind="predict"
          question="How many people make it more likely than not that some two share a weekday?"
          options={["3 people", "4 people", "5 people", "7 people"]}
          answer={1}
          explanation="4 people. With 3 the chance is about 39%, and with 4 it is about 65%. The steps below show why."
        />
        <p>
          Trick: count the opposite case, <strong>all different</strong>. Then take that away from 1. Line the people up, one by one.
        </p>
        <StepsList
          items={[
            { title: "Person 2", body: "6 of the 7 days differ from person 1. Chance: 6/7 = 86%. So “same day” has 14%." },
            { title: "Person 3", body: "If the first two differ, 2 days are taken. 5 days are free: 5/7. Multiply: 6/7 × 5/7 = 30/49 = 61%." },
            { title: "Person 4", body: "3 days are taken, so 4 are free: 4/7. Multiply: 6/7 × 5/7 × 4/7 = 120/343 = 35%." },
          ]}
        />
        <p>Now take each “all different” away from 100%. Also count the pairs:</p>
        <CompareTable
          head={["People", "All differ", "Some share", "Pairs"]}
          rows={[
            ["2", "86%", "14%", "1"],
            ["3", "61%", "39%", "3"],
            ["4", "35%", "65%", "6"],
          ]}
        />
        <p>
          Why so quick? 2 people make 1 pair, 3 make 3, 4 make 6 and 5 make 10. Each pair is a chance for a match.
        </p>
        <p>
          The code below checks this. It lists every way to give weekdays to 2, 3 and 4 people. <code>product(range(7), repeat=n)</code> makes those
          lists. <code>set(days)</code> drops repeats, so a shorter set means somebody shares.
        </p>
        <CodeBlock
          title="Count every case"
          code={`from itertools import product

for n in (2, 3, 4):
    cases = list(product(range(7), repeat=n))
    share = sum(len(set(days)) < n for days in cases)
    print(n, share, len(cases), round(share / len(cases), 2))`}
          output={`2 7 49 0.14
3 133 343 0.39
4 1561 2401 0.65`}
        />
        <p>
          <strong>In words:</strong> for 3 people there are 343 lists, and 133 of them have a repeat. 133 ÷ 343 is 0.39, as we found by hand.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The opposite case, “all different”", "complement", "1 − P"],
            ["How many of 100 tries, as a part of 1", "chance, or probability", "P"],
            ["Nobody’s day depends on another’s", "independent", ""],
            ["How many pairs n people make", "“n choose 2”", "n(n − 1)/2"],
          ]}
        />
        <p>
          For 4 people: 4 × 3 / 2 = 6 pairs. The big puzzle uses 365 days instead of 7. The same steps work.
        </p>
      </Section>

      <Section id="guess" title="Guess, then fill a room" eyebrow="Basics">
        <QuickCheck
          kind="predict"
          question="Assume 365 equally likely birthdays. How many people do you need for a better-than-even chance that at least two share a birthday?"
          options={["183 (half of 365)", "253", "23", "57"]}
          answer={2}
          explanation={
            <>
              23 people give a 50.7% chance. 183 is the “half the days” guess, which is far too high. 253 answers another question: how many{" "}
              <em>other</em> people give a 50% chance that someone shares <em>your</em> birthday. 57 people already give 99%.
            </>
          }
        />
        <p>
          Now watch it happen. Press Play: people walk in one at a time, and each lights up a birthday on the calendar. Look for the first red day. Then
          fill many rooms and see how many people they usually need.
        </p>
        <BirthdayRoom />
      </Section>

      <Section id="derivation" title="Why 23: count the opposite case" eyebrow="The math">
        <p>
          “At least two share” can happen in many messy ways: one pair, two pairs, three people on one day. “All different” is one single case, so it is
          easier to count.
          Each person misses every day taken before. Person 1 is free. Person 2 must miss 1 day, person 3 must miss 2 days, and so on.
        </p>
        <Formula
          label="Exact chance of at least one shared birthday"
          tex={String.raw`P(\text{match}) = 1 - \prod_{k=0}^{n-1}\Big(1 - \frac{k}{365}\Big) = 1 - \frac{365!}{(365-n)!\;365^{n}}`}
          where={[
            [String.raw`n`, "people in the room"],
            [String.raw`1 - k/365`, "chance that the next person misses the k days already taken"],
            [String.raw`\prod`, "multiply all these together"],
            [String.raw`365!`, "365 × 364 × … × 1, called “factorial”"],
          ]}
        >
          <strong>In words:</strong> multiply 365/365 × 364/365 × 363/365, one part per person. For 23 people the last part is 343/365. The product is
          0.493, so the chance of a match is 1 − 0.493 = 0.507.
        </Formula>
        <p>
          It is the weekday sum with 365 in place of 7: <strong>the same trick, only bigger</strong>.
        </p>
        <p>
          There is also a shortcut. It uses the number <Tex>e</Tex> (about 2.718). For a small <Tex>x</Tex>, <Tex>{String.raw`1-x`}</Tex> is very close
          to <Tex>{String.raw`e^{-x}`}</Tex>. So the product becomes a sum in the power of <Tex>e</Tex>. That sum, 0 + 1 + … + (n−1), is the number of
          pairs.
        </p>
        <Formula
          label="The pairs shortcut"
          tex={String.raw`P(\text{no match}) \approx \exp\Big(-\sum_{k=0}^{n-1}\frac{k}{365}\Big) = \exp\Big(-\frac{n(n-1)}{2\cdot 365}\Big) = e^{-\binom n2/365}`}
          where={[
            [String.raw`\exp(a)`, "another way to write e to the power a"],
            [String.raw`\sum`, "add these up"],
            [String.raw`\binom n2`, "the number of pairs, n(n−1)/2"],
          ]}
        >
          <strong>In words:</strong> 23 people make 253 pairs. e to the power −253/365 is 0.500, close to the exact 0.493. To find the halfway point, set
          the shortcut to 1/2. That gives <Tex>{String.raw`n(n-1) \approx 2 \cdot 365 \ln 2 \approx 506`}</Tex>, so <Tex>{String.raw`n \approx 23`}</Tex>{" "}
          (<Tex>{String.raw`\ln`}</Tex> undoes <Tex>e</Tex> to a power). With N possible days, the 50% point is{" "}
          <Tex>{String.raw`n \approx \sqrt{2N\ln 2} \approx 1.18\sqrt N`}</Tex>.
        </Formula>
        <p>Move the slider. Watch the lines (pairs) grow fast while the orange curve falls.</p>
        <PairsAndProduct />
        <p>Now drag the dot along the curve. Compare “any two share” with “someone shares yours”.</p>
        <MatchCurve />
        <CompareTable
          head={["People", "Pairs", "Any two share", "Shares yours"]}
          rows={[
            ["10", "45", "11.7%", "2.4%"],
            ["23", "253", "50.7%", "5.9%"],
            ["30", "435", "70.6%", "7.6%"],
            ["41", "820", "90.3%", "10.4%"],
            ["57", "1,596", "99.0%", "14.2%"],
            ["70", "2,415", "99.9%", "17.2%"],
          ]}
          caption="“Shares yours” counts only the n − 1 pairs that include you: 1 − (364/365)^(n−1)."
        />
        <p>
          The code below finds the exact chance, then tests it on 100,000 random rooms. <code>np.arange(n)</code> is the list 0, 1, …, n−1.{" "}
          <code>len(set(r)) &lt; 23</code> is true when room <code>r</code> has a repeat.
        </p>
        <CodeBlock
          title="Exact value and a simulation"
          code={`import numpy as np

def p_match(n, N=365):
    return 1 - np.prod(1 - np.arange(n) / N)

rng = np.random.default_rng(0)
rooms = rng.integers(0, 365, size=(100_000, 23))
has_dup = [len(set(r)) < 23 for r in rooms]

print(round(p_match(23), 4), np.mean(has_dup))`}
          output={`0.5073 0.50699`}
        />
        <p>
          <strong>In words:</strong> <code>np.prod</code> multiplies the 23 parts, giving 0.5073 for a match. The 100,000 rooms give 0.50699, almost the
          same. A computer test like this is a <strong>simulation</strong>.
        </p>
        <Trap
          title="“253 pairs out of 365 days, so the chance is 69%”"
          wrong="253 ÷ 365 = 69%, so that is the chance of a shared birthday."
          right="69% is 0.69, the average number of matching pairs. The chance of at least one match is 50.7%."
          why="One room can hold several matching pairs at once. If A matches B and B matches C, then A matches C. So the pair chances do not add up."
        />
      </Section>

      <Section id="hashes" title="The same math in computing" eyebrow="Advanced">
        <p>
          A <strong>hash</strong> is a number a program makes from a piece of data. A <strong>collision</strong> is two items that get the same number.
          Swap 365 days for N possible numbers, and people for items. Then collisions become likely after about{" "}
          <Tex>{String.raw`\sqrt N`}</Tex> items (the square root of N), not N.
        </p>
        <QuickCheck
          kind="predict"
          question="You give new users random 32-bit IDs. Roughly how many users until there is a 50% chance that two share an ID?"
          options={["About 2 billion (half of 2³²)", "About 65,000 (2¹⁶)", "About 77,000", "About 4.3 billion (2³²)"]}
          answer={2}
          explanation={
            <>
              32 bits give 2³², about 4.3 billion IDs. The 50% point is{" "}
              <Tex>{String.raw`\sqrt{2N\ln 2} \approx 1.18 \times 2^{16} \approx 77{,}000`}</Tex>. Exactly √N = 65,536
              gives only about 39%. Half of N is the same mistake as guessing 183 people. Try it in the figure below.
            </>
          }
        />
        <p>Move the bits slider and read the 50% point. Then run the small tests and watch the bars follow the black curve.</p>
        <HashCollisions />
        <p>
          A <strong>UUID v4</strong> is a common kind of random ID. <strong>SHA-256</strong> is a hash used in security.
        </p>
        <CompareTable
          head={["ID or hash", "N", "50% collision after", "Use"]}
          rows={[
            ["32-bit", "4.3 × 10⁹", "≈ 77,000 items", "Too small for user IDs; fine as a checksum (an error check)"],
            ["64-bit", "1.8 × 10¹⁹", "≈ 5.1 × 10⁹ items", "Random IDs for millions of rows, with care at billions"],
            ["UUID v4 (122 random bits)", "5.3 × 10³⁶", "≈ 2.7 × 10¹⁸ items", "In practice never collides"],
            ["256-bit hash (SHA-256)", "1.2 × 10⁷⁷", "≈ 4 × 10³⁸ items", "Finding a collision takes about 2¹²⁸ tries"],
          ]}
        />
        <Callout kind="note" title="Going deeper: birthday attacks">
          <p>
            Take a secure hash with b bits of output. Finding <em>some</em> two inputs that collide takes about 2^(b/2) tries. Finding an input that
            matches one <em>given</em> hash takes about 2^b tries. It is “any pair” against “my birthday” again. So designers pick b as twice the
            security level they want.
          </p>
        </Callout>
      </Section>

      <Section id="under-pressure" title="Saying it in an interview" eyebrow="In practice">
        <StepsList
          items={[
            { title: "State your assumptions", body: "365 days, all equally likely, independent, no 29 February. Real birthdays are a bit uneven, which makes a match more likely." },
            { title: "Go to the opposite case", body: "“It is easier to compute all different: 365/365 × 364/365 × … × (365 − n + 1)/365.”" },
            { title: "Explain with pairs", body: "“23 people make 253 pairs. Each matches with chance 1/365. That is about 0.7 matching pairs on average.”" },
            { title: "Give the general rule", body: "“50% collision at about 1.18√N. For a b-bit hash that is about 2^(b/2).”" },
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Chance that n people all have different birthdays?", back: "365/365 × 364/365 × … × (365 − n + 1)/365.\nThe chance of a match is 1 minus that." },
            { front: "How many pairs do n people make?", back: "n(n − 1) ÷ 2. For 23 people that is 253." },
            { front: "With N equally likely values, when is a repeat 50% likely?", back: "After about 1.18 × √N items. For N = 365 that is 23." },
            { front: "Why do so few people give a match?", back: "Pairs grow much faster than people, and every pair is a chance for a match." },
            { front: "Why count “all different” first?", back: "It is one single case, so it is easy to count. A shared birthday can happen in many messy ways." },
            { front: "Is 23 also enough for someone to share YOUR birthday?", back: "No. That chance is only 5.9%. You need 253 other people to pass 50%." },
            { front: "253 pairs ÷ 365 = 69%. Is that the chance of a match?", back: "No. 0.69 is the average number of matching pairs. The chance is 50.7%." },
            { front: "7 weekdays, 3 people. Chance that some two share a day?", back: "1 − 6/7 × 5/7 = 1 − 30/49 = 19/49, about 39%." },
          ]}
        />
        <Connections
          items={[
            { href: "/puzzles/coupon-collector", title: "Coupon collector", why: "The flip side: how long until every value has appeared, not only one repeat." },
            { href: "/dsa/hash-maps", title: "Hash maps", why: "Keys collide early, so every hash map needs a plan for collisions." },
            { href: "/system-design/capacity-estimation", title: "Capacity estimation", why: "Choosing an ID size is this sum with your own item counts." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Headline numbers", body: "23 people → 50.7%, 41 → 90%, 57 → 99%, 70 → 99.9%." },
            { title: "Formula", body: "P(match) = 1 − (product of 1 − k/365 for k = 0 to n−1). Count the opposite case first." },
            { title: "Why so few", body: "Pairs grow like n²/2: 23 people, 253 pairs. P(no match) ≈ e^(−pairs/365)." },
            { title: "√N rule", body: "N equally likely values: 50% repeat after ≈ 1.18√N items. On average the first repeat comes at about √(πN/2)." },
            { title: "Yours or any", body: "Someone sharing YOUR birthday needs 253 others for 50%, because only the pairs with you count." },
            { title: "Hashes", body: "A b-bit hash collides after about 2^(b/2) items. Pick ID and hash sizes with that in mind." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why do only 23 people give a 50% chance of a shared birthday?",
            a: (
              <p>
                <strong>In short:</strong> 23 people already make 253 pairs. Each pair matches with chance 1/365. The exact sum: all different is the
                product of (1 − k/365) for k = 0 to 22, which is 0.493. So a match has chance 0.507.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "How many people do you need for a 50% chance that someone shares YOUR birthday?",
            a: (
              <p>
                <strong>In short:</strong> 253 other people. Solve 1 − (364/365)^m ≥ 1/2 for m others: m ≥ ln 2 / −ln(364/365) ≈ 252.7. Only the m pairs
                that include you count, so the number is far above 23.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What's the expected number of pairs sharing a birthday among n people? When does it reach 1?",
            a: (
              <p>
                <strong>In short:</strong> n(n−1)/730, and it passes 1 at 28 people. “Expected” means the average over very many rooms. There are
                n(n−1)/2 pairs, each matching with chance 1/365. Averages add up even when the pairs depend on each other (
                <strong>linearity of expectation</strong>). At n = 23 it is 0.69, and at n = 28 it is 378/365 ≈ 1.04.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "You generate random 32-bit IDs. How many can you create before a collision is likely, and what would you change?",
            a: (
              <p>
                <strong>In short:</strong> about 77,000 for a 50% chance, so use longer IDs. That is √(2 · 2³² · ln 2). A 1% chance comes already at about
                9,300. With 64 bits, 50% is at about 5 billion. A UUID v4 has 122 random bits. If IDs must never repeat, use a counter or a “Snowflake”
                ID (time + machine number + counter). Size random IDs by √N, not N.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Birthdays in reality are not uniform (more in September, fewer on holidays). Does that make a match more or less likely?",
            a: (
              <p>
                <strong>In short:</strong> more likely. Crowded days collect more people. For a fixed n, “all different” is most likely when every day is
                equal (in maths terms it is <strong>Schur-concave</strong> in the day chances). So the even-days answer is a lowest value for the real
                chance.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How many people do you need for a 50% chance that three people share a birthday?",
            a: (
              <p>
                <strong>In short:</strong> 88 (chance 51.1%; with 87 it is 49.95%). There is no neat product formula. Add people one at a time and track
                how many days hold exactly one person and exactly two. This is a small dynamic programme (a Markov chain), or you can simulate. Triples
                need about N^(2/3) people, against N^(1/2) for pairs.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How many people for a 50% chance that two have birthdays within one day of each other (on a circular 365-day year)?",
            a: (
              <p>
                <strong>In short:</strong> 14. Circular means 31 December is next to 1 January. Each birthday now blocks 3 days, so clashes come faster.
                The chance that no two are within k days is (N − nk − 1)! / (N^(n−1) (N − n(k+1))!). With N = 365 and k = 1, a clash has 48.3% at n = 13
                and 53.7% at n = 14. For “within a week” (k = 7), 7 people are enough (60.6%).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What's the expected number of people who enter before the first shared birthday? Generalize to N values.",
            a: (
              <p>
                <strong>In short:</strong> about 24.6 people, counting the one who makes the first match. Call that number K. Its average is the sum, over
                n ≥ 0, of P(K &gt; n), the chance that the first n are all different. For large N it is about √(πN/2) + 2/3. K/√N follows the{" "}
                <strong>Rayleigh</strong> shape x·e^(−x²/2). The same idea is used in <strong>Pollard&apos;s rho</strong> (a factoring method) and to
                estimate the size of a set from how soon repeats appear.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
