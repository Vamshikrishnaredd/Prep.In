import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { EggDP, EggDropGame, IntervalStrategy, Staircase } from "./widgets/two-eggs";

/** A 10-floor tower. The first egg is dropped at floors 4, 7, 9 and 10. One floor = 20 px. */
function TowerPicture() {
  const floors = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const marks = [4, 7, 9, 10];
  // [from floor, to floor, size of the jump]
  const jumps = [
    [0, 4, 4],
    [4, 7, 3],
    [7, 9, 2],
    [9, 10, 1],
  ];
  return (
    <svg
      viewBox="0 0 220 226"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A tower of 10 floors. The first egg is dropped at floors 4, 7, 9 and 10, so the jumps are 4, 3, 2 and 1"
    >
      {floors.map((f) => (
        <g key={f}>
          <rect x={40} y={210 - f * 20} width={70} height={18} rx={2} fill={marks.includes(f) ? "#4f46e5" : "#e4e4e7"} />
          <text x={34} y={223 - f * 20} fontSize={11} textAnchor="end" fill="#52525b">
            {f}
          </text>
        </g>
      ))}
      {jumps.map(([from, to, size]) => (
        <g key={to}>
          <path d={`M118,${208 - from * 20}h8V${212 - to * 20}h-8`} fill="none" stroke="#ea580c" strokeWidth={2} />
          <text x={134} y={214 - (from + to) * 10} fontSize={11} fill="#c2410c">
            jump {size}
          </text>
        </g>
      ))}
      <text x={75} y={222} fontSize={10} textAnchor="middle" fill="#52525b">
        ground
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You have two identical eggs and a building with 100 floors. There is a highest safe floor: an egg survives a drop from it or from below, and
          breaks from any floor above it. A broken egg is gone, but an egg that survived is as good as new.
        </p>
        <p>
          The highest safe floor could be anything from 0 (breaks even at floor 1) to 100 (never breaks). How many drops do you need to find it for
          certain, even with the worst luck?
        </p>
      </Lead>

      <BigIdea
        hook="Make big jumps with the first egg, and make each jump one floor shorter than the last."
        because="Every jump uses up one drop. So after each jump you can afford one floor less of slow testing with the second egg."
        mnemonic="One drop spent, one floor less."
      >
        <TowerPicture />
      </BigIdea>

      <Section id="by-hand" title="The same puzzle with 10 floors" eyebrow="Start here">
        <p>Shrink the building to 10 floors. You still have two eggs.</p>
        <p>
          With <strong>one</strong> egg you try floor 1, then 2, then 3, which can take 10 drops. With two eggs, the first one can jump ahead. When it
          breaks, the second egg walks up from the last safe floor.
        </p>
        <QuickCheck
          kind="predict"
          question="10 floors, two eggs. What is the smallest number of drops that is always enough?"
          options={["10", "6", "4", "3"]}
          answer={2}
          explanation="4. The work below shows how, and why 3 is not enough."
        />
        <p>
          <strong>First try:</strong> drop the first egg at floor 5, then at floor 10. Suppose it survives 5 and breaks at 10. You have used 2 drops.
          Now floors 6, 7, 8 and 9 may need testing, which makes <strong>6 drops</strong> in all.
        </p>
        <p>
          <strong>Second try:</strong> drop the first egg at floors 4, 7, 9 and 10. Each column below shows the worst that can happen if it breaks
          there.
        </p>
        <CompareTable
          head={["Breaks at floor", "4", "7", "9", "10"]}
          rows={[
            ["Drops so far", "1", "2", "3", "4"],
            ["Still to test", "1, 2, 3", "5, 6", "8", "none"],
            ["Most drops", "4", "4", "4", "4"],
          ]}
          caption="If the first egg never breaks, you also used 4 drops."
        />
        <p>
          Never more than <strong>4</strong>. Look at the jumps: 4, 3, 2, 1. They add up to 4 + 3 + 2 + 1 = 10, exactly the height of the building.
          With only 3 drops the jumps would be 3 + 2 + 1 = 6 floors, which is too short.
        </p>
        <p>This code checks the plan against all 11 possible answers and counts the drops for each.</p>
        <CodeBlock
          lang="python"
          title="Check the 10-floor plan"
          code={`plan = [4, 7, 9, 10]          # floors for the first egg

def drops(top):               # top = highest safe floor
    used, safe = 0, 0
    for floor in plan:
        used += 1
        if floor > top:       # the first egg breaks
            # second egg: walk up from safe + 1
            return used + len(range(safe + 1, min(top + 2, floor)))
        safe = floor
    return used

counts = [drops(top) for top in range(11)]
print(counts)
print(max(counts))`}
          output={"[2, 3, 4, 4, 3, 4, 4, 4, 4, 4, 4]\n4"}
        />
        <p>
          <strong>In words:</strong> <code>range(11)</code> means the numbers 0 to 10. <code>len(range(a, b))</code> counts the floors from a up to b −
          1. If the highest safe floor is 2, the first egg breaks at 4, and the second egg tries 1, 2 and 3. That is 4 drops. The largest count is 4.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["“At most 4 drops, however unlucky I am”", "worst case"],
            ["“I allow myself 4 drops”", "budget"],
            ["A rule that says where to drop next", "strategy"],
            ["4 + 3 + 2 + 1 = 10", "triangular number (a sum that counts down to 1)"],
            ["“3 drops cannot work”", "lower bound (why nobody can do better)"],
          ]}
        />
      </Section>

      <Section id="game" title="Play against the building" eyebrow="Try it first">
        <p>
          Now back to 100 floors. “Worst case” means you cannot count on luck. So imagine a building that picks each answer (break or survive) to make
          things as hard as possible for you. Such an opponent is called an <strong>adversary</strong>.
        </p>
        <p>First make your guess.</p>
        <QuickCheck
          kind="predict"
          question="Before the reveal: with two eggs, what is the best guaranteed worst case for 100 floors?"
          options={["10 (drop every 10 floors)", "14", "50 (binary search with a spare egg)", "19"]}
          answer={1}
          explanation={
            <>
              14. Dropping every 10 floors can take 19. Binary search (always testing the middle floor) is far worse. Try to reach 14 below.
            </>
          }
        />
        <p>Click a floor to drop an egg. Watch what happens to your second egg after big jumps.</p>
        <EggDropGame />
        <Trap
          title="“Two eggs, so use binary search”"
          wrong="Drop at floor 50. If the egg breaks, one egg must test 49 floors: 50 drops in all."
          right="Drop at floor 14. If the egg breaks, the second egg tests only 13 floors: 14 drops in all."
          why="With two eggs you can afford one break only. After it you must walk."
        />
      </Section>

      <Section id="decreasing" title="Shrinking gaps" eyebrow="The key idea">
        <p>
          Say the first egg jumps 10 floors each time: 10, 20, 30, up to 100. If it breaks at floor 10, you need at most 10 drops. If it breaks at floor
          100, you have already used 10 drops, and 9 floors remain: 19 drops. High answers pay for all the earlier jumps.
        </p>
        <p>The fix is the one from the 10-floor tower. Make each jump one floor shorter than the one before.</p>
        <p>
          In the figure, each bar is one possible answer, and its height is the number of drops needed. Compare the two strategies and look at the
          tallest bar.
        </p>
        <IntervalStrategy />
        <Callout kind="intuition" title="Make all the bad cases equal">
          <p>
            A good plan makes every outcome cost about the same. Then the adversary has nothing to choose. This idea is called{" "}
            <strong>minimax</strong>: make the largest cost as small as possible.
          </p>
        </Callout>
      </Section>

      <Section id="why-14" title="Why 14?" eyebrow="The argument">
        <p>
          Say you allow yourself d drops. Drop the first egg at floor d. If it breaks, the second egg tests floors 1 to d − 1. That is d − 1 more drops,
          so d in all.
        </p>
        <p>
          If it survives, you have d − 1 drops left, so the next jump can be d − 1 floors. Then d − 2, and so on down to 1. Add up the jumps to see how
          tall a building you can handle.
        </p>
        <Formula label="Smallest d that works" tex={String.raw`d + (d-1) + \dots + 1 = \frac{d(d+1)}{2} \ge 100`}>
          <strong>In words:</strong> add the jumps d, d − 1, down to 1. The shortcut for that sum is d times (d + 1), halved. With d = 4 it gives 4 × 5
          ÷ 2 = 10, our small tower. Here it must reach 100.
        </Formula>
        <p>
          13 drops give <Tex>{String.raw`13\cdot 14/2 = 91 < 100`}</Tex>, which is too few. 14 drops give <Tex>{String.raw`14\cdot 15/2 = 105 \ge 100`}</Tex>,
          which is enough. So the answer is <strong>14</strong>.
        </p>
        <p>
          The first egg goes to floors 14, 27, 39, 50, 60, 69, 77, 84, 90, 95, 99 and 100. The last jumps are cut short because the building ends at
          100. Same trick, only bigger.
        </p>
        <p>Move the slider to the first budget that covers the building.</p>
        <Staircase />
        <Trap
          title="“My plan uses 14 drops, so the answer is 14”"
          wrong="Show the plan 14, 27, 39, … and stop. This proves only that 14 is enough."
          right="Also say why 13 is not enough: with 13 drops the jumps cover at most 13 + 12 + … + 1 = 91 floors, fewer than 100."
          why="A smallest number needs two proofs: a plan that reaches it, and a lower bound that nobody can beat."
        />
        <Callout kind="note" title="Going deeper: what the answer assumes">
          <p>Both eggs break from the same floors. A drop that does not break an egg does no damage.</p>
        </Callout>
      </Section>

      <Section id="dp" title="Any number of eggs and floors" eyebrow="Advanced">
        <p>
          Turn the question around. Do not ask “how many drops for n floors?”. Ask “how many floors can I handle with d drops and k eggs?”. Call that
          number F(d, k).
        </p>
        <p>
          Drop one egg from a well chosen floor. If it breaks, you have d − 1 drops and k − 1 eggs for the floors below. If it survives, you have d − 1
          drops and k eggs for the floors above. The tested floor itself is one more.
        </p>
        <Formula
          label="Floors you can handle"
          tex={String.raw`F(d,k) = F(d-1,k-1) + F(d-1,k) + 1,\qquad F(0,k)=F(d,0)=0`}
          where={[
            ["F(d,k)", "the most floors you can fully solve"],
            ["d", "drops allowed, even with the worst luck"],
            ["k", "eggs you have"],
          ]}
        >
          <strong>In words:</strong> floors below + floors above + the one you tested. With no drops or no eggs you can handle no floors. With 2 eggs,
          d = 1, 2, 3, 4 gives 1, 3, 6, 10 floors. The 10 is our small tower.
        </Formula>
        <p>
          Solving a big question from the saved answers of smaller ones is called <strong>dynamic programming</strong> (DP). In the table below, click a
          cell to see the two cells it is built from.
        </p>
        <EggDP />
        <QuickCheck
          question="With 3 eggs and 100 floors, the minimum worst-case number of drops is closest to:"
          options={["9", "14", "7", "5"]}
          answer={0}
          explanation={<>9 drops handle 129 floors, which is at least 100. 8 drops handle only 92 floors, which is too few.</>}
        />
        <p>This code adds one drop at a time until the floors handled reach the height of the building.</p>
        <CodeBlock
          lang="python"
          title="Egg drop: smallest d with F(d, k) >= n"
          code={`def min_drops(eggs, floors):
    # f[k] = floors handled with k eggs and the current number of drops
    f = [0] * (eggs + 1)             # a list of zeros
    drops = 0
    while f[eggs] < floors:
        drops += 1
        for k in range(eggs, 0, -1):  # count down: eggs, ..., 2, 1
            f[k] = f[k] + f[k - 1] + 1
    return drops

print(min_drops(2, 10))   # the small tower
print(min_drops(2, 100))
print(min_drops(3, 100))
print(min_drops(1, 100))`}
          output={"4\n14\n9\n100"}
        />
        <p>
          <strong>In words:</strong> for 2 eggs and 10 floors, <code>f[2]</code> grows 1, 3, 6, 10 as the drops go 1, 2, 3, 4. It reaches 10, so the
          answer is 4. Counting k downward matters: <code>f[k - 1]</code> must still hold the value from one drop earlier.
        </p>
        <Callout kind="note" title="Going deeper: a shortcut formula and a slower method">
          <p>
            Repeating the rule gives <Tex>{String.raw`F(d,k)=\sum_{i=1}^{k}\binom{d}{i}`}</Tex>. Here <Tex>{String.raw`\binom{d}{i}`}</Tex> is the number
            of ways to pick i things from d, and <Tex>{String.raw`\sum`}</Tex> means “add these up”. For 2 eggs this is d(d+1)/2. With many eggs it
            reaches 2<sup>d</sup> − 1, which is what binary search can handle. Find the smallest d with F(d, k) ≥ n.
          </p>
          <p>
            The textbook DP is{" "}
            <code>dp[e][n] = 1 + min over x of max(dp[e-1][x-1], dp[e][n-x])</code>: try every first floor x, take the worse of the two results, and keep
            the best x. It is correct but slow, about k × n² steps. The rule above needs about k × d steps.
          </p>
        </Callout>
      </Section>

      <Section id="interview" title="How to talk through it" eyebrow="Interview">
        <p>Say these steps out loud, in this order:</p>
        <ol>
          <li>The goal is the smallest worst case, not the smallest average.</li>
          <li>The first egg takes big jumps. The second one walks.</li>
          <li>The jumps shrink by one each time.</li>
          <li>Solve d(d+1)/2 ≥ 100: the answer is 14.</li>
          <li>Show why 13 fails, then offer the version with k eggs.</li>
        </ol>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "10 floors, 2 eggs: where does the first egg go?", back: "Floors 4, 7, 9, 10 (jumps 4, 3, 2, 1). Never more than 4 drops." },
            { front: "Floors covered by d drops with 2 eggs?", back: "d + (d − 1) + … + 1 = d(d + 1) ÷ 2" },
            { front: "F(d, k): the rule?", back: "F(d, k) = F(d − 1, k − 1) + F(d − 1, k) + 1\nBroke + survived + the floor tested. F = 0 with no drops or no eggs." },
            { front: "Why does each jump shrink by one floor?", back: "Each jump uses one drop, so the second egg has one drop less for walking." },
            { front: "Why is 13 drops not enough for 100 floors?", back: "13 + 12 + … + 1 = 91, so 13 drops can handle at most 91 floors." },
            { front: "Two eggs: is binary search best?", back: "No. A break at floor 50 leaves one egg and 49 floors: 50 drops in the worst case." },
            { front: "Is dropping every 10 floors best?", back: "No. It can take 10 + 9 = 19 drops." },
            { front: "100 floors, 3 eggs: how many drops?", back: "9. F(9, 3) = 9 + 36 + 84 = 129, while F(8, 3) = 92." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/binary-search", title: "Binary search", why: "What you would do with plenty of eggs: halve the range each time." },
            { href: "/dsa/dynamic-programming", title: "Dynamic programming", why: "F(d, k) is built from smaller saved answers." },
            { href: "/puzzles/poisoned-wine", title: "Poisoned wine", why: "Again, count what your tests can tell apart before you choose a plan." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Answer", body: "100 floors, 2 eggs: 14 drops. First egg at 14, then 27, 39, 50, … (jumps 14, 13, 12, …)." },
            { title: "Why shrinking jumps", body: "All outcomes cost about the same." },
            { title: "The inequality", body: "Smallest d with d(d+1)/2 ≥ n. It is about √(2n), the square root of 2n." },
            { title: "General rule", body: "F(d,k) = F(d−1,k−1) + F(d−1,k) + 1. Take the smallest d with F(d,k) ≥ n." },
            { title: "Limits", body: "1 egg: n drops. Unlimited eggs: log₂(n+1) rounded up (binary search)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why not drop every 10 floors?",
            a: (
              <p>
                <strong>In short:</strong> a high answer can cost 10 + 9 = 19 drops. With a fixed step, low answers leave drops unused and high answers
                need extra ones.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why can't you binary search with two eggs?",
            a: (
              <p>
                <strong>In short:</strong> binary search needs spare eggs. If the first egg breaks at floor 50, one egg is left for 49 unknown floors, and
                that can take 49 more drops.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive the answer for two eggs and n floors.",
            a: (
              <p>
                <strong>In short:</strong> find the smallest d with d(d+1)/2 ≥ n. With d drops the jumps d, d − 1, …, 1 cover d(d+1)/2 floors, and no
                plan covers more. For n = 100 this gives 14.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What are the answers for 3 eggs and 100 floors, and how do you compute them?",
            a: (
              <p>
                <strong>In short:</strong> 9 drops. Use F(d, 3) = d + C(d,2) + C(d,3), where C(d,i) counts the ways to pick i things from d. F(8,3) = 92
                is too small and F(9,3) = 129 is enough.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Write the DP and give its complexity.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> flip the question and count floors: F(d,k) = F(d−1,k−1) + F(d−1,k) + 1. Raise d until F(d,k) ≥ n.
                </p>
                <p>
                  This takes O(k d) time and O(k) memory (O(…) says how the work grows with size). The classic dp[e][n], with a minimum over every floor
                  x, takes O(e n²), or O(e n log n) if you binary search for x.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What if you must minimize the expected number of drops, with a uniform critical floor, not the worst case?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is a different goal (the average over all answers, each equally likely), so it needs its own DP.
                </p>
                <p>
                  Minimize the total drops over all 101 answers. For 100 floors and 2 eggs, the best average is about 10.35 drops, starting at floor 13
                  or 14 (a tie). The worst-case plan 14, 27, 39, … averages about 10.37. So here the two plans are close, but they are not the same.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
