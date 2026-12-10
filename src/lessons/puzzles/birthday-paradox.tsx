import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BirthdayRoom, HashCollisions, MatchCurve, PairsAndProduct } from "./widgets/birthday-paradox";

export default function BirthdayParadox() {
  return (
    <>
      <Lead>
        <p>
          In a room of just 23 people, the chance that two share a birthday is better than 50%. It feels wrong because we instinctively think about our
          <em> own</em> birthday, but the count that matters is pairs, and pairs grow quadratically. Interviewers use it to test complement counting, and
          then pivot to what it really means in engineering: hash collisions, random IDs and A/B bucket clashes all follow the same √N rule.
        </p>
      </Lead>

      <Section id="guess" title="Guess, then fill a room" eyebrow="Basics">
        <QuickCheck
          question="Assume 365 equally likely birthdays. How many people do you need for a better-than-even chance that at least two share a birthday?"
          options={["183 (half of 365)", "253", "23", "57"]}
          answer={2}
          explanation={
            <>
              23 people give P = 50.7%. 183 is the &quot;half the days&quot; intuition, which is far too high. 253 answers a different question: how many{" "}
              <em>other</em> people you need for a 50% chance that someone shares <em>your</em> birthday. 57 people already give 99%.
            </>
          }
        />
        <p>
          Now watch it happen. People walk in one at a time; each lights up their birthday on the calendar. Most rooms hit a match surprisingly early.
        </p>
        <BirthdayRoom />
      </Section>

      <Section id="derivation" title="The derivation: count the complement" eyebrow="The math">
        <p>
          &quot;At least one shared birthday&quot; has many messy cases (one pair, two pairs, a triple…). Its complement, &quot;all birthdays
          different&quot;, has exactly one: line people up and require each to avoid everyone before them. Person 1 is free, person 2 must avoid 1 day,
          person 3 must avoid 2 days, and so on.
        </p>
        <Formula
          label="Exact probability of at least one shared birthday"
          tex={String.raw`P(\text{match}) = 1 - \prod_{k=0}^{n-1}\Big(1 - \frac{k}{365}\Big) = 1 - \frac{365!}{(365-n)!\;365^{n}}`}
          where={[
            [String.raw`1 - k/365`, "chance person k+1 avoids the k birthdays already taken"],
            [String.raw`n`, "people in the room"],
          ]}
        />
        <p>
          Using <Tex>{String.raw`\ln(1-x) \approx -x`}</Tex> for small x turns the product into a sum, and the sum of 0 + 1 + … + (n−1) is exactly the number
          of pairs:
        </p>
        <Formula
          label="The pairs approximation"
          tex={String.raw`P(\text{no match}) \approx \exp\Big(-\sum_{k=0}^{n-1}\frac{k}{365}\Big) = \exp\Big(-\frac{n(n-1)}{2\cdot 365}\Big) = e^{-\binom n2/365}`}
        >
          Set this equal to 1/2: <Tex>{String.raw`n(n-1) \approx 2 \cdot 365 \ln 2 \approx 506`}</Tex>, so <Tex>{String.raw`n \approx 23`}</Tex>. In general
          the 50% point is <Tex>{String.raw`n \approx \sqrt{2N\ln 2} \approx 1.18\sqrt N`}</Tex>.
        </Formula>
        <PairsAndProduct />
        <MatchCurve />
        <CompareTable
          head={["People n", "Pairs", "P(any shared birthday)", "P(someone shares yours)"]}
          rows={[
            ["10", "45", "11.7%", "2.4%"],
            ["23", "253", "50.7%", "5.9%"],
            ["30", "435", "70.6%", "7.6%"],
            ["41", "820", "90.3%", "10.4%"],
            ["57", "1,596", "99.0%", "14.2%"],
            ["70", "2,415", "99.9%", "17.2%"],
          ]}
          caption="'Shares yours' counts only the n − 1 pairs that include you: 1 − (364/365)^(n−1)."
        />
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
      </Section>

      <Section id="hashes" title="The same math, everywhere in engineering" eyebrow="Advanced">
        <p>
          Swap 365 days for N possible values and people for items, and the birthday bound tells you when random identifiers, hash buckets or sampled IDs
          start colliding: after about <Tex>{String.raw`\sqrt N`}</Tex> items, not N. That gap is huge. A 32-bit hash has 4.3 billion values, yet collisions
          are a coin flip after only ~77,000 keys.
        </p>
        <HashCollisions />
        <QuickCheck
          question="You assign 32-bit random IDs to new users. Roughly how many users until there's a 50% chance two share an ID?"
          options={["About 2 billion (half of 2³²)", "About 65,000 (2¹⁶)", "About 77,000", "About 4.3 billion (2³²)"]}
          answer={2}
          explanation={
            <>
              The 50% point is <Tex>{String.raw`\sqrt{2N\ln 2} \approx 1.18 \times 2^{16} \approx 77{,}000`}</Tex>. Exactly √N = 65,536 gives about 39%
              (1 − e^(−1/2)). Half of N is the same mistake as guessing 183 people.
            </>
          }
        />
        <CompareTable
          head={["ID / hash space", "N", "50% collision after", "Use"]}
          rows={[
            ["32-bit", "4.3 × 10⁹", "≈ 77,000 items", "Too small for user IDs; fine as a checksum"],
            ["64-bit", "1.8 × 10¹⁹", "≈ 5.1 × 10⁹ items", "Random IDs for millions of rows, with care at billions"],
            ["UUID v4 (122 random bits)", "5.3 × 10³⁶", "≈ 2.7 × 10¹⁸ items", "Effectively never collides"],
            ["256-bit hash (SHA-256)", "1.2 × 10⁷⁷", "≈ 4 × 10³⁸ items", "Collision resistance ~2¹²⁸ work"],
          ]}
        />
        <Callout kind="note" title="Birthday attacks">
          <p>
            For a cryptographic hash with b-bit output, finding <em>some</em> collision takes about 2^(b/2) work, while finding a second input matching a{" "}
            <em>given</em> hash takes about 2^b. That&apos;s the same &quot;any pair&quot; vs &quot;my birthday&quot; distinction, and why hash sizes are
            chosen at twice the desired security level.
          </p>
        </Callout>
      </Section>

      <Section id="under-pressure" title="Talking it through under pressure" eyebrow="In practice">
        <StepsList
          items={[
            { title: "State assumptions", body: "365 days, uniform, independent, ignore Feb 29. (Real birthdays are slightly non-uniform, which only makes matches more likely.)" },
            { title: "Go to the complement", body: "\"Easier to compute everyone different: 365/365 × 364/365 × … × (365−n+1)/365.\"" },
            { title: "Explain the intuition with pairs", body: "\"23 people make 253 pairs, each matching with probability 1/365. That's about 0.7 expected matching pairs.\"" },
            { title: "Give the general rule", body: "\"50% collision at about 1.18√N. For hashes that's 2^(b/2).\"" },
          ]}
        />
        <Callout kind="pitfall">
          <p>
            Don&apos;t compute 253/365 = 69% and call it the probability: that&apos;s the <em>expected number</em> of matching pairs, and pairs overlap (if A=B
            and B=C, then A=C), so probabilities don&apos;t simply add. The exact answer, 50.7%, is lower.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Headline numbers", body: "23 people → 50.7%, 41 → 90%, 57 → 99%, 70 → 99.9%." },
            { title: "Formula", body: "P(match) = 1 − Π(1 − k/365) for k = 0..n−1. Always go through the complement." },
            { title: "Why so few", body: "Pairs grow like n²/2: 23 people, 253 pairs. P(no match) ≈ e^(−C(n,2)/365)." },
            { title: "√N rule", body: "With N equally likely values, 50% collision after ≈ 1.18√N items; expected first collision ≈ √(πN/2)." },
            { title: "Yours vs any", body: "Someone sharing YOUR birthday needs 253 others for 50%: only n − 1 pairs involve you." },
            { title: "Hashes", body: "b-bit hash: collisions after ~2^(b/2) items. Size IDs and hashes accordingly." },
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
                Because what matters is the number of <em>pairs</em>, 23 × 22 / 2 = 253, and each pair matches with probability 1/365. Computing the
                complement exactly: P(all different) = Π(1 − k/365) for k = 0..22 = 0.493, so P(match) = 0.507.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "How many people do you need for a 50% chance that someone shares YOUR birthday?",
            a: (
              <p>
                Solve 1 − (364/365)^m ≥ 1/2 for the m other people: m ≥ ln 2 / −ln(364/365) ≈ 252.7, so 253 others. Only the m pairs that include you count,
                which is why it&apos;s so much larger than 23.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What's the expected number of pairs sharing a birthday among n people? When does it reach 1?",
            a: (
              <p>
                By linearity of expectation over the C(n,2) pairs, each matching with probability 1/365: E = n(n−1)/730. For n = 23 it&apos;s 0.69; it passes 1
                at n = 28 (378/365 ≈ 1.04). Linearity works even though the pair events are dependent: that&apos;s exactly why it&apos;s the go-to tool.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "You generate random 32-bit IDs. How many can you create before a collision is likely, and what would you change?",
            a: (
              <p>
                50% collision at √(2 · 2³² · ln 2) ≈ 77,000 IDs; 1% already at ~9,300. Use 64-bit (50% at ~5 billion) or 122-bit UUIDv4, or a counter /
                Snowflake-style ID if you need guaranteed uniqueness. Always size by √N, not N.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Birthdays in reality are not uniform (more in September, fewer on holidays). Does that make a match more or less likely?",
            a: (
              <p>
                More likely. For fixed n, P(all distinct) is maximized when the distribution is uniform (it&apos;s a Schur-concave function of the day
                probabilities). Any skew concentrates mass and raises collision chances, so the uniform calculation is a lower bound on the real probability.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How many people do you need for a 50% chance that three people share a birthday?",
            a: (
              <p>
                88 (P = 51.1%; with 87 people it is 49.95%). There&apos;s no neat product formula, so track the number of days holding exactly one and
                exactly two people as people arrive (a small Markov chain / DP over those two counts), or simulate. Expect the jump from 23 to 88: triples
                need about N^(2/3) people instead of N^(1/2).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How many people for a 50% chance that two have birthdays within one day of each other (on a circular 365-day year)?",
            a: (
              <p>
                14. Each person now &quot;blocks&quot; a window of 3 days, so collisions come faster. The exact formula is P(no two within k days) = (N − nk −
                1)! / (N^(n−1) (N − n(k+1))!); with N = 365, k = 1 it gives 48.3% at n = 13 and 53.7% at n = 14. Within a week (k = 7) only 7 people are
                needed (60.6%).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What's the expected number of people who enter before the first shared birthday? Generalize to N values.",
            a: (
              <p>
                E[K] = Σ_{"{n≥0}"} P(K &gt; n) = Σ P(first n all distinct) ≈ 24.6 for N = 365. For general N, E[K] ≈ √(πN/2) + 2/3, and K/√N converges to a
                Rayleigh distribution with density x·e^(−x²/2). This is the basis of Pollard&apos;s rho and of estimating the size of a space by counting how
                long it takes to see a repeat.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
