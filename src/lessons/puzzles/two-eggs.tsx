import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { EggDP, EggDropGame, IntervalStrategy, Staircase } from "./widgets/two-eggs";

export default function Lesson() {
  return (
    <>
      <Lead>
        A 100-floor building, two identical eggs. There is a critical floor: eggs survive drops from it or below, and break above it. Find it with the fewest
        drops in the <em>worst</em> case. The answer, 14, comes from a one-line inequality, and the general version is a classic dynamic program.
      </Lead>

      <Section id="game" title="Play against the building" eyebrow="Try it first">
        <p>
          Worst case means you cannot rely on luck: assume the building answers every drop so that you suffer most. Play a few rounds and notice the trade-off. Big
          jumps with egg 1 save drops, but once it breaks, egg 2 must crawl floor by floor.
        </p>
        <EggDropGame />
        <QuickCheck
          question="Before the reveal: with two eggs, what is the best guaranteed worst case for 100 floors?"
          options={["10 (drop every 10 floors)", "14", "50 (binary search with a spare egg)", "19"]}
          answer={1}
          explanation={
            <>
              Every 10 floors gives 10 + 9 = 19 in the worst case. Binary search fails: after egg 1 breaks at floor 50 you have one egg for 49 floors, which can cost 49
              drops. The optimum is 14.
            </>
          }
        />
      </Section>

      <Section id="decreasing" title="Shrinking gaps" eyebrow="The key idea">
        <p>
          With a fixed step k, the worst case is when the critical floor is near the top: you spend many egg-1 drops, then still need up to k − 1 with egg 2. Fix this by
          making each later gap one floor shorter. Every extra egg-1 drop already cost you one, so you can afford one fewer egg-2 drop. Then all answers cost about the
          same, and no answer is a bad one.
        </p>
        <IntervalStrategy />
        <Callout kind="intuition" title="Equalize the worst cases">
          This is a classic minimax move: choose the strategy so that every branch of the adversary costs the same. If one branch were cheaper, you could shift effort
          from the expensive branches to it.
        </Callout>
      </Section>

      <Section id="why-14" title="Why 14?" eyebrow="The argument">
        <p>
          Suppose a budget of d drops. Drop egg 1 from floor d. If it breaks, egg 2 checks floors 1 to d − 1: that is d − 1 more drops, total d. If it survives, you
          have d − 1 drops left, so the next gap can be d − 1 floors, and so on. The floors covered are:
        </p>
        <Formula tex={String.raw`d + (d-1) + \dots + 1 = \frac{d(d+1)}{2} \ge 100`} label="Smallest d that works" />
        <p>
          <Tex>{String.raw`13\cdot 14/2 = 91 < 100`}</Tex> and <Tex>{String.raw`14\cdot 15/2 = 105 \ge 100`}</Tex>, so 14 drops suffice and 13 cannot. The schedule is
          14, 27, 39, 50, 60, 69, 77, 84, 90, 95, 99, 100. The last gaps are cut short because the building ends at 100.
        </p>
        <Staircase />
        <Callout kind="pitfall" title="Lower bound matters too">
          Showing a strategy that uses 14 is half the answer. The other half: with 13 drops, the first-egg gaps can sum to at most 91 floors, so 100 is impossible. In an
          interview, say both.
        </Callout>
      </Section>

      <Section id="dp" title="Any number of eggs and floors" eyebrow="Advanced">
        <p>
          Let F(d, k) be the most floors you can fully resolve with d drops and k eggs. Drop one egg from some floor. If it breaks, the floors below need F(d−1, k−1). If it
          survives, the floors above need F(d−1, k). Plus the floor you tested:
        </p>
        <Formula
          tex={String.raw`F(d,k) = F(d-1,k-1) + F(d-1,k) + 1,\qquad F(0,k)=F(d,0)=0`}
          where={[
            ["F(d,k)", "max floors resolvable"],
            ["d", "drops allowed (worst case)"],
            ["k", "eggs available"],
          ]}
        />
        <p>
          Unrolling gives <Tex>{String.raw`F(d,k)=\sum_{i=1}^{k}\binom{d}{i}`}</Tex>. For k = 2 that is d(d+1)/2, matching the staircase. With many eggs it reaches
          2<sup>d</sup> − 1, which is binary search. Find the smallest d with F(d, k) ≥ n.
        </p>
        <EggDP />
        <QuickCheck
          question="With 3 eggs and 100 floors, the minimum worst-case number of drops is closest to:"
          options={["9", "14", "7", "5"]}
          answer={0}
          explanation={<>F(9,3) = 9 + 36 + 84 = 129 ≥ 100, while F(8,3) = 8 + 28 + 56 = 92 &lt; 100. So 9 drops.</>}
        />
        <CodeBlock
          lang="python"
          title="Egg drop: smallest d with F(d, k) >= n"
          code={`def min_drops(eggs, floors):
    # f[k] = most floors resolvable with k eggs and the current number of drops
    f = [0] * (eggs + 1)
    drops = 0
    while f[eggs] < floors:
        drops += 1
        for k in range(eggs, 0, -1):   # go downward so f[k-1] is still last round's value
            f[k] = f[k] + f[k - 1] + 1
    return drops

print(min_drops(2, 100))  # 14
print(min_drops(3, 100))  # 9
print(min_drops(1, 100))  # 100`}
          output={"14\n9\n100"}
        />
        <p>
          The textbook O(k n²) DP, <code>dp[e][n] = 1 + min over x of max(dp[e-1][x-1], dp[e][n-x])</code>, is correct but slow. The drops-based recurrence above is O(k d).
        </p>
      </Section>

      <Section id="interview" title="How to talk through it" eyebrow="Interview">
        <p>
          Start by restating the goal (minimize the worst case, not the average). Note that one egg forces a linear scan, so egg 1 must take big steps and egg 2 does the
          scan. Then say the shrinking-gap idea out loud, derive d(d+1)/2 ≥ 100, and give the answer 14 with the first drop at floor 14. Finish by offering the lower bound and
          the generalization to k eggs.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Answer", body: "14 drops, starting at floor 14, then 27, 39, 50, ... (gaps 14, 13, 12, ...)." },
            { title: "Why shrinking gaps", body: "Each egg-1 survival uses a drop, so the next egg-2 scan can be one floor shorter. All branches cost the same." },
            { title: "The inequality", body: "Smallest d with d(d+1)/2 ≥ n; this is about √(2n)." },
            { title: "General recurrence", body: "F(d,k) = F(d-1,k-1) + F(d-1,k) + 1; smallest d with F(d,k) ≥ n." },
            { title: "Limits", body: "1 egg: n drops. Unlimited eggs: ⌈log₂(n+1)⌉ (binary search)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "Why not just drop every 10 floors?", a: "Worst case is 10 (egg 1) + 9 (egg 2) = 19. The fixed step wastes slack on early floors, where egg 1 has made few drops." },
          { level: "Easy", q: "Why can't you binary search with two eggs?", a: "If egg 1 breaks at floor 50 you have one egg for 49 unknown floors, which needs up to 49 drops. Binary search needs spare eggs." },
          { level: "Medium", q: "Derive the answer for two eggs and n floors.", a: "A budget of d drops covers d + (d-1) + ... + 1 = d(d+1)/2 floors. The answer is the smallest d with d(d+1)/2 ≥ n, which is 14 for n = 100." },
          { level: "Medium", q: "What are the answers for 3 eggs and 100 floors, and how do you compute them?", a: "Use F(d,3) = d + C(d,2) + C(d,3): F(8,3) = 92, F(9,3) = 129, so 9 drops." },
          { level: "Hard", q: "Write the DP and give its complexity.", a: "Flip the question: F(d,k) = F(d-1,k-1) + F(d-1,k) + 1, increase d until F(d,k) ≥ n. Time O(k d), space O(k). The classic dp[e][n] with a min over x is O(e n²), or O(e n log n) with binary search over x." },
          { level: "Hard", q: "What if you must minimize the expected number of drops, with a uniform critical floor, not the worst case?", a: "That is a different optimization. The minimax schedule is not optimal for the average: bigger first steps help, since early answers are not penalized by a worst case. It needs its own DP over expected cost." },
        ]}
      />
    </>
  );
}
