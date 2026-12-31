import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { HorseGame, SevenRaceStepper, TopKVariants, WhyNotSix } from "./widgets/twenty-five-horses";

/** The small case after race 4: A1 is 1st, A2 and B1 can still be 2nd, the rest are out. */
function NineRunnersPicture() {
  const rows = ["A", "B", "C"];
  return (
    <svg
      viewBox="0 0 220 168"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Nine runners in three rows. A1 wears a crown, A2 and B1 are highlighted, and the other six are crossed out"
    >
      <text x={28} y={14} fontSize={10} fill="#52525b">
        faster first in each row →
      </text>
      {rows.map((letter, r) =>
        [0, 1, 2].map((c) => {
          const x = 28 + c * 60;
          const y = 32 + r * 38;
          const first = r === 0 && c === 0;
          const maybe = r + c === 1;
          return (
            <g key={`${letter}${c}`}>
              <rect
                x={x}
                y={y}
                width={52}
                height={30}
                rx={6}
                fill={first ? "#e0e7ff" : maybe ? "#ffedd5" : "#f4f4f5"}
                stroke={first ? "#4f46e5" : maybe ? "#ea580c" : "#a1a1aa"}
                strokeWidth={2}
              />
              <text x={x + 26} y={y + 20} fontSize={13} textAnchor="middle" fill={first || maybe ? "#18181b" : "#71717a"}>
                {`${letter}${c + 1}`}
              </text>
              {!first && !maybe && <line x1={x + 8} y1={y + 24} x2={x + 44} y2={y + 6} stroke="#71717a" strokeWidth={1.5} />}
            </g>
          );
        }),
      )}
      <path d="M44 30 L44 20 L49 25 L54 18 L59 25 L64 20 L64 30 Z" fill="#eab308" />
      <text x={110} y={160} fontSize={11} textAnchor="middle" fill="#c2410c">
        only A2 or B1 can be 2nd
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        You have 25 horses, and a track with room for 5 at a time. There is no clock, so a race only shows who finished
        ahead of whom. Each horse always runs at the same speed, and no two are equally fast. How few races are sure to
        find the 3 fastest horses, in order, even if you are unlucky?
      </Lead>

      <BigIdea
        hook="Cross out everyone who already has too many faster rivals. Race only those who are left."
        because="If you want the best 2, a runner with 2 faster runners cannot be one of them. Extra races for that runner are wasted."
      >
        <NineRunnersPicture />
      </BigIdea>

      <Section id="by-hand" title="A small version: 9 runners, 3 lanes" eyebrow="Start here">
        <p>
          Nine runners want to know who the <strong>2 fastest</strong> are. The track has 3 lanes and there is no clock.
          Everybody always runs at the same speed, with no ties.
        </p>
        <QuickCheck
          kind="predict"
          question="How few races are sure to find the 2 fastest of these 9 runners?"
          options={["3", "4", "5", "6"]}
          answer={2}
          explanation="Five. Three races only let everyone run once. The steps below show a plan that always finishes after race 5."
        />
        <p>
          Split them into three groups and race each group. In the names, the letter is the group and the number is the
          finishing place. So A2 came second in group A.
        </p>
        <p>
          Then race the three winners. Say A1 beats B1, and B1 beats C1. (Name the groups after this race, so the winning
          group is always A.)
        </p>
        <CompareTable
          head={["Race", "Who runs", "Finish"]}
          rows={[
            ["1", "group A", "A1 > A2 > A3"],
            ["2", "group B", "B1 > B2 > B3"],
            ["3", "group C", "C1 > C2 > C3"],
            ["4", "the winners", "A1 > B1 > C1"],
          ]}
          caption="“>” means “finished ahead of”."
        />
        <p>
          A1 is the fastest of all 9. Who can be second? A runner who has two faster runners above them is out. Count the
          faster ones, also through other runners: A1 beats B1 and B1 beats B2, so A1 is faster than B2.
        </p>
        <CompareTable
          head={["Runner", "Known faster", "Can be 2nd?"]}
          rows={[
            ["A2", "A1", "yes"],
            ["A3", "A1, A2", "no"],
            ["B1", "A1", "yes"],
            ["B2", "A1, B1", "no"],
            ["C1", "A1, B1", "no"],
            ["B3, C2, C3", "2 or more", "no"],
          ]}
        />
        <p>
          <strong>Race 5:</strong> A2 against B1. The winner is the second fastest. Done in 5 races.
        </p>
        <p>
          Could 4 races do it? No: a computer search through every way of choosing the races finds no 4-race plan that
          always works.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Crossing out who has 2 faster runners", "pruning"],
            ["A2 and B1, who can still be second", "candidates"],
            ["A1 beats B1, B1 beats B2, so A1 beats B2", "transitivity"],
            ["Knowing some pairs, but not all of them", "partial order"],
            ["The number of races even bad luck cannot beat", "worst case"],
          ]}
        />
      </Section>

      <Section id="play" title="Now try the big puzzle" eyebrow="Basics">
        <p>
          Here are 25 horses with hidden speeds. Pick up to five, race them, and read the finishing order. Then name your top
          three. Switch on <em>Show what my races prove</em> to see which horses already have three faster horses.
        </p>
        <HorseGame />
        <Callout kind="intuition" title="What a race gives you">
          A race result is a chain of facts, such as <Tex>{String.raw`a > b > c`}</Tex>. Chains join up. If a beat b once,
          and b beat c in another race, then a is faster than c. They never had to meet.
        </Callout>
        <QuickCheck
          question="Before you see the answer: what is the fewest number of races that is sure to find the fastest three, whatever the speeds are?"
          options={["5", "6", "7", "9"]}
          answer={2}
          explanation="Seven. Five races only let every horse run once, so you cannot compare the groups. The sections below show a 7-race plan, and why the obvious 6-race tries fail."
        />
      </Section>

      <Section id="seven" title="The seven-race plan" eyebrow="The answer">
        <p>
          It is the same trick, only bigger. You want the best three now, so cross out a horse once it has{" "}
          <strong>three</strong> faster horses. Step through the plan below, then press <em>New horses</em> and watch it work
          again.
        </p>
        <SevenRaceStepper />
        <StepsList
          items={[
            { title: "Races 1 to 5", body: "Race each group of five. Each group is now in order. Think of it as a row." },
            { title: "Race 6", body: "Race the five row winners. Name the rows A to E by how their winners finished: A1 > B1 > C1 > D1 > E1." },
            { title: "Cross out", body: "Every horse with three or more faster horses is out. That leaves A1, A2, A3, B1, B2 and C1." },
            { title: "Keep A1 as 1st", body: "A1 beat its row and the other winners. It needs no more racing." },
            { title: "Race 7", body: "A2, A3, B1, B2 and C1 race. The first two of them are 2nd and 3rd overall." },
          ]}
        />
        <p>
          How do you count the faster horses quickly? Look at the row and the place. Count rows from A = 0, and places in a
          row from 0 too.
        </p>
        <Formula
          tex={String.raw`\text{ahead}(r,c)\;\ge\; \underbrace{c}_{\text{faster in own row}} + \underbrace{r}_{\text{faster row winners}}`}
          label="Why the cut works"
          where={[
            ["r", "row number after race 6 (A = 0, E = 4)"],
            ["c", "place inside the row (0 = row winner)"],
          ]}
        >
          <strong>In words:</strong> B3 has r = 1 and c = 2. So B1 and B2 are faster in its row, and A1 is a faster winner.
          That is 1 + 2 = 3 horses, so B3 is out. The ≥ sign means “at least”. Only horses with{" "}
          <Tex>{String.raw`r + c \le 2`}</Tex> (2 or less) survive: six horses.
        </Formula>
        <Trap
          title="“only the row winners and the runners-up matter”"
          wrong="Cross out A3, because it only came third in its own race."
          right="A3 has only two faster horses, A1 and A2. It can still be 3rd overall."
          why="A place in one race says nothing about how fast that whole group is."
        />
        <Callout kind="pitfall" title="Other slips">
          Do not forget B2: it is 3rd if A1 and B1 are the two best. Do not include C2: C1, B1 and A1 are all faster. Do not
          race A1 again.
        </Callout>
        <p>
          Look back at the 9 runners. There, two faster runners put you out, and 2 candidates raced. Here, three faster
          horses put you out, and 5 candidates race. Both times it takes the group races, one race of winners and one last
          race.
        </p>
      </Section>

      <Section id="why-not-six" title="Why not six?" eyebrow="Lower bound">
        <p>
          An interviewer may ask why six races are not enough. A reason why nobody can do better is called a{" "}
          <strong>lower bound</strong>.
        </p>
        <p>
          First, every horse must race, or you know nothing about it. That needs 5 races. With exactly 5, no horse runs
          twice, so nothing links one group to another.
        </p>
        <p>
          So suppose the first five races are five separate groups. Can a clever race 6 finish? Try it below. An{" "}
          <strong>adversary</strong> picks the finishing order that is worst for you.
        </p>
        <WhyNotSix />
        <Callout kind="note" title="Going deeper: what this does and does not prove">
          <p>
            A computer checked all 53,130 ways to pick five horses for race 6. Each one has a finishing order that leaves
            at least 6 horses still possible for the top 3. So after five separate group races, a 7th race is needed.
          </p>
          <p>
            This does not cover plans whose first races share horses. A full proof needs a longer case-by-case argument. 7
            is the known best answer.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: counting answers does not rule out six">
          There are <Tex>{String.raw`25\cdot 24\cdot 23 = 13{,}800`}</Tex> possible ordered top threes. Six races have up to{" "}
          <Tex>{String.raw`120^6`}</Tex> different result lists, which is far more. The limit comes from somewhere else: a
          race only compares the five horses in it.
        </Callout>
      </Section>

      <Section id="variants" title="Follow-up questions: change one number" eyebrow="Variants">
        <p>
          Interviewers like to change the numbers. The same crossing-out rule still works. Below, pick how many top horses
          you want, and count who survives the first six races.
        </p>
        <TopKVariants />
        <p>
          Want only the single fastest? Every other horse must lose at least once. A race of 5 has 4 losers, so it can knock
          out at most 4 new horses.
        </p>
        <Formula
          tex={String.raw`\text{races to find the fastest of } n \allowbreak\text{ horses on tracks of size } m \;=\; \left\lceil \frac{n-1}{m-1} \right\rceil`}
          label="Fastest horse only"
          where={[
            ["n", "number of horses"],
            ["m", "horses per race"],
            [String.raw`\lceil\ \rceil`, "round up to a whole number"],
          ]}
        >
          <strong>In words:</strong> horses to knock out ÷ knock-outs per race, rounded up. For 25 horses and 5 lanes:
          24 ÷ 4 = 6. For 64 horses and 8 lanes: 63 ÷ 7 = 9.
        </Formula>
        <CompareTable
          head={["Question", "Races", "Why"]}
          rows={[
            ["Fastest 1 of 25, 5 lanes", "6", "24 ÷ 4, and nobody can do better"],
            ["Fastest 3 of 25, 5 lanes", "7", "5 candidates fit in one race"],
            ["Fastest 3 of 36, 6 lanes", "8 with this plan", "6 group races, 1 of winners, 1 of the 5 candidates"],
            ["Fastest 5 of 25", "more than 7", "14 candidates after race 6; the exact fewest needs a search"],
            ["Order all 25 horses", "many more", "you need every place, not only the top"],
          ]}
          caption="Say “with this plan” unless you can prove that no plan is shorter."
        />
        <Callout kind="note" title="Going deeper: when a race can give the wrong order">
          The plan never uses speeds, only finishing orders. It needs those orders to be the same every time. If a slower
          horse can sometimes win, crossing out is unsafe. You would then need a model of chances, such as Bradley-Terry,
          which gives each horse a strength.
        </Callout>
        <p>
          This program plays the 7-race plan on 10,000 random fields. It prints the share of fields where the answer is
          right.
        </p>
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

print(seven_races(list(range(25))))           # horse 24 is the fastest

random.seed(1)
trials, ok = 10_000, 0
for _ in range(trials):
    speed = random.sample(range(25), 25)      # 25 speeds in random order
    truth = sorted(range(25), key=lambda h: -speed[h])[:3]
    ok += seven_races(speed) == truth         # True counts as 1
print(ok / trials)`}
          output={`[24, 23, 22]
1.0`}
        />
        <p>
          <strong>In words:</strong> <code>lambda</code> makes a small function with no name. <code>race</code> sorts some
          horses, fastest first. When horse 24 is fastest, the plan answers 24, 23, 22. Over 10,000 random fields it is
          right every time: 1.0.
        </p>
      </Section>

      <Section id="interview" title="How to say it in an interview" eyebrow="Communication">
        <StepsList
          items={[
            { title: "Name the limit", body: "No clock, only finishing orders. So I must prove who is out." },
            { title: "State the rule", body: "A horse is out once three horses are known to be faster." },
            { title: "Give the plan", body: "Five group races, one race of winners, one race of five candidates for places 2 and 3. Seven races." },
            { title: "Explain each cut", body: "D1 has A1, B1, C1 ahead, so rows D and E go. C2, B3 and A4 each have three ahead." },
            { title: "Say why not fewer", body: "Every horse must race, so at least five. After five separate groups, no race 6 is sure to finish." },
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "When is a horse out, if you want the top 3?", back: "When three horses are known to be faster than it, directly or through other horses." },
            { front: "What is the 7-race plan?", back: "5 group races, 1 race of the 5 winners, 1 race of A2, A3, B1, B2, C1." },
            { front: "Fewest races for only the fastest of n horses, m per race?", back: "(n − 1) ÷ (m − 1), rounded up. For 25 and 5: 24 ÷ 4 = 6." },
            { front: "Why are 5 races not enough for 25 horses?", back: "Each horse runs once, so no race links one group to another." },
            { front: "Why does A1 need no more racing?", back: "It beat its own group and the four other winners, so it is faster than all 24 others." },
            { front: "A horse came 3rd in its group. Is it out of the top 3?", back: "Not always. A3 can still be 3rd overall: only A1 and A2 are known to be faster." },
            { front: "Does “13,800 possible answers” prove that 6 races are too few?", back: "No. Six races have far more possible result lists. The limit is that a race compares only its own 5 horses." },
            { front: "9 runners, 3 lanes, best 2: how many races?", back: "5. Three groups, one race of winners, then A2 against B1." },
          ]}
        />
        <Connections
          items={[
            { href: "/puzzles/two-eggs", title: "Two eggs", why: "Again you plan for the worst case." },
            { href: "/puzzles/poisoned-wine", title: "Poisoned wine", why: "Count what your tests can tell you." },
            { href: "/dsa/binary-search", title: "Binary search", why: "Throw away what cannot be the answer." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Collect proofs", body: "A race gives a chain of “faster than” facts. Chains join into more facts." },
            { title: "Out at three", body: "For the top 3, drop a horse with three faster horses." },
            { title: "r + c", body: "Order the rows by their winners. Then row r, place c (from 0) has at least r + c faster horses." },
            { title: "Candidates", body: "A1 is 1st. A2, A3, B1, B2, C1 race for 2nd and 3rd." },
            { title: "Seven races", body: "5 groups + 1 of winners + 1 final. The fastest alone needs 6." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the fastest way to find the single fastest of 25 horses with tracks of 5?",
            a: (
              <>
                <strong>In short:</strong> 6 races. Race the five groups, then the five winners. Nobody can do better: 24
                horses must each lose, and a race has only 4 losers.
              </>
            ),
          },
          {
            level: "Easy",
            q: "In the 7-race solution, why is A1 the fastest overall?",
            a: (
              <>
                <strong>In short:</strong> it won its group and then beat the other four winners. Every other horse is no
                faster than its own group winner. By transitivity, A1 is faster than all of them.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why can't B3 be in the top three?",
            a: (
              <>
                <strong>In short:</strong> three horses are faster. B1 and B2 beat it in their group. A1 beat B1 in race 6.
                So B3 is 4th at best.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why not race D1 against the candidates in race 7?",
            a: (
              <>
                <strong>In short:</strong> D1 is already out. A1, B1 and C1 are all faster, so it would waste a lane.
              </>
            ),
          },
          {
            level: "Hard",
            q: "How do you know no six-race plan exists?",
            a: (
              <>
                <strong>In short:</strong> I can show part of it. At least five races are needed to see every horse. Say
                those five are separate groups. Then, for any choice of race 6, some finishing order leaves at least six
                horses possible (A1 included). Plans whose early races share horses need a longer case analysis. 7 is the
                known best.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Generalize: n = m² horses on tracks of m, find the top 3. How many races?",
            a: (
              <>
                <strong>In short:</strong> with this plan, m + 2 races, if m is at least 5. That is m group races, one race
                of winners, and one race of A2, A3, B1, B2, C1. For smaller m the five candidates do not fit in one race, so
                you need more.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
