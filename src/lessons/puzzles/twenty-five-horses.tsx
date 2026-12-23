import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { HorseGame, SevenRaceStepper, TopKVariants, WhyNotSix } from "./widgets/twenty-five-horses";

export default function Lesson() {
  return (
    <>
      <Lead>
        You have 25 horses and a track that fits only 5 at a time. There is no stopwatch: a race tells you the finishing
        order of the horses in it, nothing else. How few races guarantee you the three fastest horses? The puzzle tests
        whether you can reason about what you have proven, not just what you suspect.
      </Lead>

      <Section id="play" title="Feel the problem first" eyebrow="Basics">
        <p>
          Here is a field of 25 horses with hidden, distinct speeds. Select up to five, race them, and read only the
          finishing order. When you think you know the top three, switch to the guessing mode and submit. Turn on{" "}
          <em>Show what my races prove</em> to see which horses already have three or more horses provably ahead of them.
        </p>
        <HorseGame />
        <Callout kind="intuition" title="What a race gives you">
          A race result is a chain of facts like <Tex>{String.raw`a > b > c`}</Tex>. Facts combine by transitivity: if a beat
          b in one race and b beat c in another, then a beats c, even though they never met. Everything in this puzzle is
          bookkeeping on that partial order.
        </Callout>
        <QuickCheck
          question="Before you see the answer: what is the fewest number of races that is guaranteed to find the fastest three, for any possible speeds?"
          options={["5", "6", "7", "9"]}
          answer={2}
          explanation="Seven. Five is too few because every horse must race at least once and five disjoint races teach you nothing across groups. Six cannot finish the job either: the next sections show why. Nine or more is what you get if you do not reuse earlier results."
        />
      </Section>

      <Section id="seven" title="The seven-race plan" eyebrow="The answer">
        <p>
          The plan has one idea: after every race, throw away any horse that already has <strong>three</strong> horses
          provably ahead of it, because it can never be in the top three. Step through it on a fresh field, and press{" "}
          <em>New horses</em> to see that it works for every possible set of speeds.
        </p>
        <SevenRaceStepper />
        <StepsList
          items={[
            { title: "Races 1 to 5", body: "Race each group of five. Each row is now sorted." },
            { title: "Race 6", body: "Race the five row winners and relabel the rows A to E by how their winners finished, so A1 > B1 > C1 > D1 > E1." },
            { title: "Eliminate", body: "A horse in row r (A = 0) at rank c has at least r + c horses ahead. Cut every horse with r + c of 3 or more." },
            { title: "Lock A1", body: "A1 beat its row and every other row winner, so it is 1st with no further race." },
            { title: "Race 7", body: "A2, A3, B1, B2, C1 are the only horses that could still be 2nd or 3rd. Their top two finishers are 2nd and 3rd." },
          ]}
        />
        <Formula
          tex={String.raw`\text{ahead}(r,c)\;\ge\; \underbrace{c}_{\text{faster in own row}} + \underbrace{r}_{\text{faster row winners}}`}
          label="Why the cut works"
          where={[
            ["r", "row index after race 6 (A = 0, E = 4)"],
            ["c", "rank inside the row (0 = row winner)"],
          ]}
        >
          If this lower bound is 3 or more, the horse cannot be in the top three. Exactly the horses with{" "}
          <Tex>{String.raw`r + c \le 2`}</Tex> survive: six horses, and A1 is already known to be 1st, leaving five.
        </Formula>
        <Callout kind="pitfall" title="Two classic slips">
          Candidates people forget: A3 (it could be 3rd if A1 and A2 are the best two) and B2 (it could be 3rd if A1 and B1
          are the best two). Candidates people wrongly include: C2 (it has C1, B1 and A1 ahead of it) and A1 itself, which
          needs no further race.
        </Callout>
      </Section>

      <Section id="why-not-six" title="Why not six?" eyebrow="Lower bound">
        <p>
          A good interviewer will ask for proof of optimality. A short counting argument gives you the first part. Every
          horse must race at least once, otherwise you cannot rule it out, so five races are needed to cover 25 horses. At
          exactly five races the groups are disjoint, and five disjoint races tell you nothing across groups. The standard
          plan then spends race 6 on the winners and still has five live candidates. Can a cleverer race 6 do better?
          Play adversary yourself.
        </p>
        <WhyNotSix />
        <Callout kind="note" title="How rigorous is this?">
          The widget settles the natural line of attack: after five disjoint group races, no choice of race 6 leaves just
          three possible top-3 horses, whatever the finishing order. That is a computed fact, checked over all 53,130
          choices. A complete proof that no scheme with overlapping early races does better needs a longer case analysis;
          it is enough in an interview to say the answer is 7, give this argument, and note that 7 is the known optimum.
        </Callout>
        <p>
          Information theory alone does not rule out six: the top three is one of <Tex>{String.raw`25\cdot 24\cdot 23 = 13{,}800`}</Tex>{" "}
          ordered outcomes, while six races have <Tex>{String.raw`120^6`}</Tex> possible result sequences, which is far more. The
          obstacle is structural: a race only compares the five horses in it.
        </p>
      </Section>

      <Section id="variants" title="Follow-up variants" eyebrow="Variants">
        <p>
          Interviewers love to change one number. The same elimination rule drives all of them. Pick a different{" "}
          <Tex>{String.raw`k`}</Tex> and see how many horses survive the first six races.
        </p>
        <TopKVariants />
        <Formula
          tex={String.raw`\text{races to find the fastest of } n \allowbreak\text{ horses on tracks of size } m \;=\; \left\lceil \frac{n-1}{m-1} \right\rceil`}
          label="Fastest horse only"
          where={[
            ["n", "number of horses"],
            ["m", "horses per race"],
          ]}
        >
          Each race can show at most <Tex>{String.raw`m-1`}</Tex> horses to be non-winners, and <Tex>{String.raw`n-1`}</Tex>{" "}
          horses must each lose somewhere. For 25 horses and 5 tracks that is 6; for 64 horses and 8 tracks it is 9.
        </Formula>
        <CompareTable
          head={["Variant", "Races", "Why"]}
          rows={[
            ["Fastest 1 of 25, tracks of 5", "6", "ceil(24 / 4); matches the lower bound"],
            ["Fastest 3 of 25, tracks of 5", "7", "5 candidates fit in one race"],
            ["Fastest 3 of 36, tracks of 6", "8 with this plan", "6 group races, 1 race of winners, 1 race of the 5 candidates"],
            ["Fastest 5 of 25", "more than 7", "14 candidates after race 6; exact minimum needs a search"],
            ["Rank all 25 horses", "many more", "you need a full order, not just the top"],
          ]}
          caption="Use 'with this plan' unless you can prove optimality."
        />
        <Callout kind="tip" title="A fun data-science twist">
          The plan never uses speeds, only comparisons, so it works for any ordering with no ties. If the speeds are noisy and
          a race outcome can flip, the argument breaks: you are now doing a noisy tournament, and the right tool is a
          probabilistic model such as Bradley-Terry rather than elimination.
        </Callout>
        <CodeBlock
          title="Check the plan by simulation"
          lang="python"
          code={`import random

def seven_races(speed):                       # speed[h]: bigger = faster, no ties
    race = lambda hs: sorted(hs, key=lambda h: -speed[h])
    groups = [race(range(5 * g, 5 * g + 5)) for g in range(5)]   # races 1-5
    rows = sorted(groups, key=lambda r: -speed[r[0]])            # race 6: order of winners
    cand = [rows[0][1], rows[0][2], rows[1][0], rows[1][1], rows[2][0]]
    final = race(cand)                                           # race 7
    return [rows[0][0], final[0], final[1]]

trials, ok = 10_000, 0
for _ in range(trials):
    speed = random.sample(range(25), 25)
    truth = sorted(range(25), key=lambda h: -speed[h])[:3]
    ok += seven_races(speed) == truth
print(ok / trials)`}
          output="1.0"
        />
      </Section>

      <Section id="interview" title="How to say it in an interview" eyebrow="Communication">
        <StepsList
          items={[
            { title: "Name the constraint", body: "No timing, only finishing orders. So I can only learn a partial order, and my goal is to prove who is out." },
            { title: "State the invariant", body: "A horse is out once three horses are provably faster. I will race to create those proofs as cheaply as possible." },
            { title: "Give the plan", body: "Five group races, one race of winners, one race of the five survivors for places 2 and 3. Seven races." },
            { title: "Justify each cut out loud", body: "D1 has A1, B1, C1 ahead, so rows D and E go. C2 has three ahead. B3 has three ahead. A4 has three ahead." },
            { title: "Address optimality", body: "Every horse must race, so at least five; five disjoint races compare nothing across groups; I show no race 6 leaves just three horses in contention." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Think in a partial order", body: "A race gives a chain of comparisons; transitivity builds more. You are collecting proofs." },
            { title: "Out at three", body: "For the top 3, a horse with three horses provably ahead can be discarded." },
            { title: "r + c", body: "After sorting rows and the winners, a horse at row r and rank c has at least r + c horses ahead." },
            { title: "Candidates", body: "A2, A3, B1, B2, C1 compete for 2nd and 3rd; A1 is 1st already." },
            { title: "Seven races", body: "5 groups + 1 winners + 1 final. Fastest one alone needs ceil((n-1)/(m-1)) races." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the fastest way to find the single fastest of 25 horses with tracks of 5?",
            a: "Race the five groups, then race the five winners: 6 races. It is optimal, because 24 horses must each lose a race and a race creates at most 4 losers.",
          },
          {
            level: "Easy",
            q: "In the 7-race solution, why is A1 the fastest overall?",
            a: "It won its own group and then beat the other four group winners. Every other horse is slower than its own group winner, who is slower than or equal to A1 by transitivity.",
          },
          {
            level: "Medium",
            q: "Why can't B3 be in the top three?",
            a: "B1 and B2 beat it in their row, and A1 beat B1 in race 6, so A1, B1, B2 are all provably faster. That is three, so B3 can be at best 4th.",
          },
          {
            level: "Medium",
            q: "Why not race D1 against the candidates in race 7?",
            a: "D1 already has A1, B1 and C1 ahead of it. It has A1, B1 and C1 ahead, so it cannot be top three whatever happens; including it wastes a seat in the final race.",
          },
          {
            level: "Hard",
            q: "How do you know no six-race plan exists?",
            a: "At least five races are needed to see every horse. After five disjoint group races, every possible race 6 leaves at least six horses that could still be top three (A1 included), so a seventh race is necessary. A full proof must also handle plans that overlap early races, which is a longer case analysis; 7 is the known optimum.",
          },
          {
            level: "Hard",
            q: "Generalize: n = m² horses on tracks of m, find the top 3. How many races?",
            a: "m group races, one race of the winners, then the five candidates A2, A3, B1, B2, C1 race together. That needs m at least 5 for a single final race, giving m + 2 races. For smaller m the survivors do not fit in one race, so the count rises.",
          },
        ]}
      />
    </>
  );
}
