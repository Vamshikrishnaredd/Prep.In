import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { MarkovChain, PatternRace, PenneyGame, SelfOverlap } from "./widgets/coin-flip-sequences";

/** The 8 rows of 3 tosses. A bar under two letters marks one place where HH stands. */
function EightRowsPicture() {
  // [row, x of its first letter, y, first letters of the places where HH starts]
  const rows: [string, number, number, number[]][] = [
    ["HHH", 34, 22, [0, 1]],
    ["HHT", 34, 52, [0]],
    ["HTH", 34, 82, []],
    ["HTT", 34, 112, []],
    ["THH", 166, 22, [1]],
    ["THT", 166, 52, []],
    ["TTH", 166, 82, []],
    ["TTT", 166, 112, []],
  ];
  return (
    <svg
      viewBox="0 0 240 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="The eight results of three tosses. HH stands in four places, but in only three rows, because HHH holds it twice"
    >
      {rows.map(([row, x, y, marks]) => (
        <g key={row}>
          {row.split("").map((c, i) => (
            <text key={i} x={x + i * 20} y={y} fontSize={14} fontFamily="monospace" textAnchor="middle" fill={marks.length ? "#18181b" : "#71717a"}>
              {c}
            </text>
          ))}
          {marks.map((m) => (
            <line key={m} x1={x + m * 20 - 6} y1={y + 6 + m * 5} x2={x + m * 20 + 26} y2={y + 6 + m * 5} stroke="#ea580c" strokeWidth={3} />
          ))}
        </g>
      ))}
      <text x={120} y={146} fontSize={12} textAnchor="middle" fill="#c2410c">
        HH: 4 places, only 3 rows
      </text>
      <text x={120} y={163} fontSize={11} textAnchor="middle" fill="#52525b">
        HHH holds it twice
      </text>
    </svg>
  );
}

export default function CoinFlipSequences() {
  return (
    <>
      <Lead>
        <p>
          You toss a fair coin again and again. Every toss is heads (H) or tails (T), each with chance 1/2. No toss changes the next one. You stop the
          first time you see HH: two heads in a row.
        </p>
        <p>
          Your friend plays the same way, but stops at the first HT: a head and then a tail. Over very many games, who needs more tosses on average? Make
          a guess before you read on.
        </p>
      </Lead>

      <BigIdea
        hook="Do not only ask how often a pattern turns up. Ask whether it comes in bunches."
        because="To get the answer, remember one thing while you toss: how much of the pattern you already hold."
      >
        <EightRowsPicture />
      </BigIdea>

      <Section id="by-hand" title="Toss only 3 times" eyebrow="Start here">
        <p>
          Start very small. Toss a coin 3 times. There are 8 possible results, and all 8 are <strong>equally likely</strong> (none is favoured):
        </p>
        <p>HHH, HHT, HTH, HTT, THH, THT, TTH, TTT.</p>
        <QuickCheck
          kind="predict"
          question="Look for HH and for HT inside these 8 rows. Which one is found in more rows?"
          options={["HH is in more rows", "HT is in more rows", "Both are in the same number of rows"]}
          answer={1}
          explanation="HT is in 4 rows and HH in only 3. Yet both stand in 4 places. The table below counts them."
        />
        <CompareTable
          head={["Pattern", "Rows with it", "Places"]}
          rows={[
            ["HH", "3", "4"],
            ["HT", "4", "4"],
          ]}
          caption="HH rows: HHH, HHT, THH. HT rows: HHT, HTH, HTT, THT."
        />
        <p>
          A “place” is any two tosses side by side. Each row has two places: tosses 1–2 and tosses 2–3. HH and HT fill the same number of places. So
          both are equally common.
        </p>
        <p>
          But HHH holds HH twice. HH spends two of its 4 places on one row. So fewer rows have HH at all. Keep this in mind for your guess.
        </p>
        <p>This code counts both patterns in the 8 rows.</p>
        <CodeBlock
          title="Count the 8 rows"
          code={`from itertools import product

rows = ["".join(t) for t in product("HT", repeat=3)]   # all 8 rows
for pat in ["HH", "HT"]:
    found = sum(pat in r for r in rows)               # rows that hold it
    places = sum(r[i:i+2] == pat for r in rows for i in range(2))
    print(pat, "rows:", found, "places:", places)`}
          output={`HH rows: 3 places: 4
HT rows: 4 places: 4`}
        />
        <p>
          <strong>In words:</strong> <code>product</code> builds every row of 3 tosses, and <code>join</code> glues each into a word. <code>r[i:i+2]</code> cuts out the two letters at place i.{" "}
          <code>sum</code> counts how often the test is true: 3 and 4 rows, and 4 places each.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <p>
          While you toss, you need to remember only how much of the pattern you hold. After one H, you hold the first half of HH.
        </p>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["One row of tosses", "sequence"],
            ["The letters you wait for", "pattern"],
            ["HHH holds HH twice", "the pattern overlaps itself"],
            ["The part you already hold", "state"],
            ["Tosses needed, averaged over very many games", "expected waiting time"],
          ]}
        />
      </Section>

      <Section id="guess" title="Guess, then race" eyebrow="Basics">
        <p>Now the real puzzle. There is no limit of 3 tosses: you keep going until your pattern shows up.</p>
        <QuickCheck
          question="You toss a fair coin again and again. On average, which takes longer to appear for the first time: HH or HT?"
          options={["HT takes longer", "HH takes longer", "Same: each pair of tosses has chance 1/4, so both take 4", "Same: both take 6"]}
          answer={1}
          explanation={
            <>
              HH takes 6 tosses on average. HT takes only 4. Any two tosses match either one with chance 1/4. The difference comes after a near miss.
              Waiting for HT, an H is never lost: another H still leaves you one step away. Waiting for HH, a T after your H sends you back to the start.
            </>
          }
        />
        <p>
          It is the same trick as with 3 tosses, only bigger. Both patterns turn up equally often in the long run. HH comes in bunches, so the gaps
          between the bunches must be longer.
        </p>
        <p>
          Now race them below. Press “New race” to watch one game. Then run 10,000 and compare the two averages.
        </p>
        <PatternRace />
        <p>
          The computer games agree with 6 and 4. They also show that HH waits vary much more. The usual measure of that spread is the{" "}
          <strong>standard deviation</strong>: roughly, how far one game lands from the average. It is about 4.7 tosses for HH and 2.0 for HT. A long
          run of near misses (HT, HT, …) keeps sending HH back to the start.
        </p>
      </Section>

      <Section id="first-step" title="First-step analysis: the method" eyebrow="Core">
        <p>
          Think of a board game with a few squares. Your square is your <strong>state</strong>: how much of the pattern you hold. Each toss moves you to
          a square, and each of the two moves has chance 1/2.
        </p>
        <p>
          Ask what one toss does, then ask the same question again from the new square. This is <strong>first-step analysis</strong>. Such a game, where
          the next move depends only on your square, is a <strong>Markov chain</strong>. Data and trading interviews
          often test it this way.
        </p>
        <p>
          Write <Tex>{String.raw`E_s`}</Tex> for the average number of <em>more</em> tosses you need from state s. The sign{" "}
          <Tex>{String.raw`\varnothing`}</Tex> means “I hold nothing useful”.
        </p>
        <StepsList
          items={[
            { title: "Name the states", body: "For HH: ∅ (nothing useful), H (one head), HH (done). For HT: ∅, H, HT." },
            {
              title: "Draw the moves",
              body: "Each state has one arrow for H and one for T. After a wrong toss, keep the longest end of your tosses that is also a start of the pattern.",
            },
            {
              title: "Write one equation per state",
              body: "E_s = 1 + ½ E_(after H) + ½ E_(after T). The 1 is the toss you make now. At the finished state, E = 0.",
            },
            { title: "Solve from the end", body: "Put one equation into the other. Your answer is E_∅." },
          ]}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Formula
            label="HH"
            tex={String.raw`\begin{aligned} E_\varnothing &= 1 + \tfrac12 E_H + \tfrac12 E_\varnothing \\ E_H &= 1 + \tfrac12\cdot 0 + \tfrac12 E_\varnothing \\ E_\varnothing &= 2 + E_H \\ &= 3 + \tfrac12 E_\varnothing = 6 \end{aligned}`}
            where={[
              [String.raw`E_\varnothing`, "average tosses from the start"],
              [String.raw`E_H`, "average extra tosses when you hold one H"],
            ]}
          >
            <strong>In words:</strong> from the start, spend 1 toss, then you hold an H or nothing. From H, spend 1 toss, then you are done or back at
            nothing. That trip back makes the answer 6.
          </Formula>
          <Formula
            label="HT"
            tex={String.raw`\begin{aligned} E_\varnothing &= 1 + \tfrac12 E_H + \tfrac12 E_\varnothing \\ E_H &= 1 + \tfrac12 E_H + \tfrac12\cdot 0 \\ E_H &= 2 \\ E_\varnothing &= 2 + E_H = 4 \end{aligned}`}
          >
            <strong>In words:</strong> the first line is the same as for HH. From H, another H keeps you at H, so nothing is lost. You wait 2 tosses for
            the first H, then 2 more for a T.
          </Formula>
        </div>
        <p>
          Below, press “Flip” and watch the dot move between the squares. Then press “Repeat until solved”. It starts every E at 0 and uses the
          equations again and again, until the numbers stop changing.
        </p>
        <MarkovChain />
        <Callout kind="tip">
          <p>
            In an interview, name your unknowns first. Let x be the average from the start. Let y be the average extra after an H. Clear states matter more
            than algebra.
          </p>
        </Callout>
      </Section>

      <Section id="overlap" title="Why HT is faster: self-overlap" eyebrow="Intuition">
        <p>
          Write the pattern on two strips of paper. Slide one strip along the other. Does the end of the top strip read the same as the start of the
          bottom strip? Then the pattern has a <strong>self-overlap</strong> there.
        </p>
        <p>
          A shortcut by the mathematician John Conway uses this and needs no equations. For every overlap of k letters, add <Tex>{String.raw`2^{\text{overlap}}`}</Tex>: 2 to the power k. The whole
          pattern on top of itself always counts.
        </p>
        <Formula
          label="Average waiting time for a pattern (fair coin)"
          tex={String.raw`E[T_A] = \sum_{k=1}^{L} 2^k\,\mathbb 1\{\text{the last } k \text{ flips of } A \text{ equal its first } k\}`}
          where={[
            [String.raw`A`, "the pattern you wait for"],
            [String.raw`E[T_A]`, "average number of tosses until A first appears"],
            [String.raw`L`, "number of letters in A"],
            [String.raw`\textstyle\sum`, "add up, for k from 1 to L"],
            [String.raw`\mathbb 1\{\ldots\}`, "1 if the statement inside is true, else 0"],
          ]}
        >
          <strong>In words:</strong> HH matches itself at 1 letter and at 2 letters, so 2 + 4 = 6. HT matches only at 2 letters (the whole pattern), so
          4. HTH matches at 1 and 3 letters, so 2 + 8 = 10.
        </Formula>
        <p>Click the coins below to build a pattern. Green rows are overlaps, and only they add to the wait.</p>
        <SelfOverlap />
        <CompareTable
          head={["Pattern", "Self-overlaps", "Expected flips", "Pattern", "Self-overlaps", "Expected flips"]}
          rows={[
            ["HHH", "1, 2, 3", "14", "HTH", "1, 3", "10"],
            ["HHT", "3", "8", "HTT", "3", "8"],
            ["THH", "3", "8", "THT", "1, 3", "10"],
            ["TTH", "3", "8", "TTT", "1, 2, 3", "14"],
          ]}
          caption="n heads in a row: 2 + 4 + … + 2ⁿ = 2ⁿ⁺¹ − 2."
        />
        <p>Now a new question. This time you and your friend watch one shared coin.</p>
        <QuickCheck
          question="Same coin, same tosses: which appears first more often, HH or HT?"
          options={["HT, since it has a shorter expected wait", "HH", "They're equally likely to appear first", "Depends on the first toss"]}
          answer={2}
          explanation={
            <>
              It is 50/50. Neither can appear before the first H. At that point the very next toss decides: H means HH wins, T means HT wins. A longer
              average wait and “who comes first” are different questions. HH’s setback never matters here, because a T right after that first H ends the
              game.
            </>
          }
        />
        <Callout kind="note" title="Going deeper: a coin that is not fair">
          <p>
            Say heads has chance p. Replace 2<sup>k</sup> by 1 ÷ (chance of the first k letters). That gives E[HH] = 1/p + 1/p² and E[HT] = 1/(p(1−p)).
          </p>
        </Callout>
      </Section>

      <Section id="penney" title="Penney’s game: the second player has the edge" eyebrow="Advanced">
        <p>
          Two players each pick a pattern of 3 letters. They watch one fair coin until one of the two patterns appears. That player wins. This is{" "}
          <strong>Penney’s game</strong>.
        </p>
        <p>
          If you pick first, the second player can always pick something better. Their chance to win is at least twice yours. The rule: put the opposite
          of your middle letter in front of your first two. Against HHH, that gives THH.
        </p>
        <p>
          So there is no best pattern. Like rock, paper and scissors, every choice is beaten by another. The word for this is{" "}
          <strong>non-transitive</strong>. Choose a pattern below, then race 10,000 times.
        </p>
        <PenneyGame />
        <p>
          Conway also found a formula for the odds. <strong>Odds</strong> of 7 to 1 mean 7 wins for one side for each win of the other.
        </p>
        <Formula
          label="Conway’s odds for a race between A and B"
          tex={String.raw`\frac{P(B \text{ before } A)}{P(A \text{ before } B)} = \frac{AA - AB}{BB - BA}, \qquad XY = \sum_{k} 2^{k-1}\,\mathbb 1\{\text{last } k \text{ of } X = \text{first } k \text{ of } Y\}`}
          where={[
            [String.raw`P(\ldots)`, "the chance of the thing inside"],
            [String.raw`XY`, "add 2 to the power k−1 for each k where the end of X matches the start of Y"],
          ]}
        >
          <strong>In words:</strong> take A = HHH and B = THH. AA = 1 + 2 + 4 = 7 and AB = 0. BB = 4. BA = 3, because THH ends with H and HH, which
          start HHH: 1 + 2. The odds are (7 − 0) to (4 − 3), so 7 to 1. THH wins 7 games in 8.
        </Formula>
        <p>The code puts both of Conway’s rules into Python.</p>
        <CodeBlock
          title="Waiting times and Penney odds in Python"
          code={`def corr(x, y):
    """Add 2^(k-1) when the last k of x == the first k of y."""
    # x[-k:] is the last k letters, y[:k] the first k, ** means power
    return sum(2 ** (k - 1) for k in range(1, min(len(x), len(y)) + 1) if x[-k:] == y[:k])

def expected_wait(a):             # fair coin
    return 2 * corr(a, a)

def p_b_beats_a(a, b):
    num, den = corr(a, a) - corr(a, b), corr(b, b) - corr(b, a)
    return num / (num + den)      # odds num : den, turned into a chance

print(expected_wait("HH"), expected_wait("HT"), expected_wait("HTH"))
print(p_b_beats_a("HHH", "THH"), p_b_beats_a("HTH", "HHT"))`}
          output={`6 4 10
0.875 0.6666666666666666`}
        />
        <p>
          <strong>In words:</strong> the waits are 6, 4 and 10. THH beats HHH with chance 0.875 (7/8). HHT beats HTH with chance 2/3.
        </p>
      </Section>

      <Section id="under-pressure" title="Talking it through under pressure" eyebrow="In practice">
        <SubHeading>A 60-second script for “expected flips until HH”</SubHeading>
        <ol>
          <li>“I look at one toss at a time. Let x be the average tosses from the start. Let y be the average extra tosses after I saw an H.”</li>
          <li>“From the start I make one toss. Then I am at H or back at the start: x = 1 + y/2 + x/2.”</li>
          <li>“From H I make one toss. Then I am done or back at the start: y = 1 + x/2.”</li>
          <li>“The first line gives x = 2 + y. So x = 3 + x/2, and x = 6.”</li>
          <li>“Check: it is more than 4, which fits, because HH comes in bunches.”</li>
        </ol>
        <Trap
          title="HH has chance 1/4 on two tosses, so you wait 4 tosses"
          wrong={<>Chance of HH on a pair = 1/4, so the wait is 1 ÷ 1/4 = 4.</>}
          right={<>Solve with states: x = 1 + y/2 + x/2 and y = 1 + x/2. The wait is 6.</>}
          why={
            <>
              The rule “wait 1 ÷ p” needs separate tries, where one says nothing about the next. Tosses 1–2 and tosses 2–3 share a toss. It gives the
              right number for HT only because HT cannot overlap itself.
            </>
          }
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer before you turn each card.</p>
        <RecallCards
          cards={[
            { front: "In 3 tosses, how many of the 8 rows hold HH, and how many hold HT?", back: "HH: 3 rows. HT: 4 rows. Both stand in 4 places, but HHH holds HH twice." },
            { front: "Average tosses until H, HT and HH (fair coin)?", back: "H: 2. HT: 4. HH: 6." },
            { front: "Shortcut for the average wait of any pattern (fair coin)?", back: "Add 2 to the power k for every k where the last k letters equal the first k. The full length always counts." },
            { front: "Average wait for n heads in a row (fair coin)?", back: "2ⁿ⁺¹ − 2. So 2, 6, 14, 30 for n = 1, 2, 3, 4." },
            { front: "Why does HH take longer than HT?", back: "Both turn up equally often. HH comes in bunches, so gaps are longer. A T after H sends HH back to the start." },
            { front: "Why can the wait not be 1 ÷ 1/4 = 4 for HH?", back: "That rule needs separate tries. Neighbouring pairs of tosses share a toss, so they are not separate." },
            { front: "HH takes longer, so HT usually comes first on one shared coin?", back: "No. It is 50/50. After the first H, the next toss decides." },
            { front: "Penney’s game: you pick XYZ. What beats it?", back: "(Not Y) X Y. The second player then wins with chance between 2/3 and 7/8." },
          ]}
        />
        <Connections
          items={[
            { href: "/puzzles/gamblers-ruin", title: "Gambler’s ruin", why: "The same method: one equation per state, then look one step ahead." },
            { href: "/puzzles/coupon-collector", title: "Coupon collector", why: "Another average waiting time, built stage by stage." },
            { href: "/puzzles/monty-hall", title: "Monty Hall", why: "Again the first guess misleads, and counting helps." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Numbers", body: "Average tosses, fair coin. H: 2, HT: 4, HH: 6, HHT: 8, HTH: 10, HHH: 14. n heads in a row: 2ⁿ⁺¹ − 2." },
            { title: "Method", body: "State = how much of the pattern you hold. E_s = 1 + ½E_(H) + ½E_(T), and E_done = 0. Solve from the end." },
            { title: "Shortcut", body: "Add 2ᵏ for every k where the last k letters equal the first k. k = full length always counts." },
            { title: "Why HH is slower", body: "It comes in bunches, so the gaps are longer. A T after H resets HH. An extra H does not reset HT." },
            { title: "Race ≠ wait", body: "HH against HT on one coin is 50/50, though the waits are 6 and 4." },
            { title: "Penney", body: "Beat XYZ with (not Y)XY. The second player then wins 2/3 to 7/8 of games. No pattern is best." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Expected number of flips until the first head? Until HT?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 2 tosses for a head, and 4 for HT.
                </p>
                <p>
                  Each toss shows H with chance p = 1/2. The wait for something with chance p in separate tries is 1/p (the{" "}
                  <strong>geometric</strong> wait), so 2. For HT, wait 2 for an H, then 2 more for a T. Extra H’s do no harm.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Expected number of flips until HH? Derive it.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 6 tosses, because a T after an H throws you back to the start.
                </p>
                <p>
                  Let x be the average from the start and y the average extra after an H. Then x = 1 + ½y + ½x and y = 1 + ½·0 + ½x. So x = 2 + y = 3 +
                  x/2, and x = 6.
                </p>
                <p>
                  The waits also vary more. The <strong>variance</strong> (standard deviation squared) is 22 for HH and 4 for HT.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Expected flips until n heads in a row?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 2ⁿ⁺¹ − 2 tosses.
                </p>
                <p>
                  First get n − 1 in a row, which takes E_(n−1) tosses. Then toss once more. Heads finishes. Tails starts you over. So E_n = E_(n−1) + 1 +
                  ½E_n, which gives E_n = 2E_(n−1) + 2.
                </p>
                <p>Start with E_0 = 0: you get 2, 6, 14, 30. The overlap rule gives the same: 2 + 4 + … + 2ⁿ.</p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "The coin lands heads with probability p. Expected flips until HH and until HT?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> HH takes (1 + p)/p² tosses, and HT takes 1/(p(1−p)).
                </p>
                <p>
                  For HH: x = 1 + p·y + (1−p)x and y = 1 + (1−p)x. Solving gives (1 + p)/p². For HT: wait 1/p for an H, then 1/(1−p) for a T. The sum is
                  1/(p(1−p)).
                </p>
                <p>At p = 1/2 these give 6 and 4. HT stays the same if you swap p and 1−p. HH does not.</p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Expected flips until HTH? Explain the overlap formula.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 10 tosses: HTH overlaps itself at 1 and 3 letters, so 2 + 8.
                </p>
                <p>
                  The proof imagines a fair casino. Before every toss, a new gambler bets $1 that the pattern starts here. Each correct toss doubles the
                  money, and the gambler bets it all again. A wrong toss loses it.
                </p>
                <p>
                  Stop when the pattern first appears, after T tosses. The casino has taken in T dollars. Only gamblers who started at a self-overlap
                  still hold money. One who started k tosses before the end holds 2ᵏ dollars.
                </p>
                <p>
                  The game is fair, so on average money in equals money held: E[T] = sum of 2ᵏ over the self-overlaps. (A fair game like this is called a{" "}
                  <strong>martingale</strong>.)
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Penney's game: I choose HHH. What do you choose, and what's your win probability?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> I choose THH and win 7 games in 8.
                </p>
                <p>
                  HHH can win only if the first three tosses are HHH (chance 1/8). Otherwise a T comes before the first HHH. The first HH after that T has
                  just completed THH.
                </p>
                <p>In general, answer XYZ with (not Y)XY. The second player then wins with a chance from 2/3 to 7/8.</p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Two players flip until HH or HT appears on the same sequence. Who's favored? Then: HH vs TH?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> HH against HT is even. TH beats HH 3 times in 4.
                </p>
                <p>HH against HT: the toss after the first H decides, so 50/50.</p>
                <p>
                  HH against TH: HH wins only if the first two tosses are HH. After any T, the first H completes TH. A shorter average wait does not decide
                  who wins a race: here both patterns matter together.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
