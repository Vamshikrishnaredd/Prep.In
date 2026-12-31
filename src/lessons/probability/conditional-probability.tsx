import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ConditionZoom, DiceConditioning, PairwiseNotMutual, ProbabilityTree } from "./widgets/conditional-probability";

/** Meera's 30 days: 10 rainy (blue), 20 dry. A dot is an umbrella. Below: only the 12 umbrella days. */
function UmbrellaDaysPicture() {
  const all = Array.from({ length: 30 }, (_, i) => ({
    x: 21 + (i % 10) * 22,
    y: 24 + Math.floor(i / 10) * 22,
    rain: i < 10,
    umbrella: i < 8 || (i >= 10 && i < 14),
  }));
  const kept = all.filter((d) => d.umbrella);
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Thirty squares for thirty days, ten blue rainy days and twenty pale dry days. Dots mark the umbrella days. Below, only the umbrella days are kept, and most of them are blue."
    >
      <text x={130} y={14} fontSize={11} textAnchor="middle" fill="#3f3f46">
        30 days: blue = rain, dot = umbrella
      </text>
      {all.map((d, i) => (
        <g key={i}>
          <rect x={d.x} y={d.y} width={18} height={18} rx={3} fill={d.rain ? "#2563eb" : "#e4e4e7"} />
          {d.umbrella && <circle cx={d.x + 9} cy={d.y + 9} r={4} fill={d.rain ? "#ffffff" : "#18181b"} />}
        </g>
      ))}
      <text x={130} y={104} fontSize={11} textAnchor="middle" fill="#4338ca">
        keep only the umbrella days ↓
      </text>
      <rect x={7} y={111} width={246} height={28} rx={6} fill="none" stroke="#4f46e5" strokeWidth={2} />
      {kept.map((d, i) => (
        <g key={i}>
          <rect x={11 + i * 20} y={116} width={18} height={18} rx={3} fill={d.rain ? "#2563eb" : "#e4e4e7"} />
          <circle cx={20 + i * 20} cy={125} r={4} fill={d.rain ? "#ffffff" : "#18181b"} />
        </g>
      ))}
    </svg>
  );
}

export default function ConditionalProbability() {
  return (
    <>
      <Lead>
        <p>
          You see your friend Meera walking with an umbrella. You have not looked outside. How likely is it that the day is rainy? You know something
          now that you did not know before, so your answer should change.
        </p>
        <p>
          The method is short. Keep only the cases that match what you learned. Then count again among those. This is called{" "}
          <strong>conditional probability</strong>: a chance worked out after you are told something.
        </p>
      </Lead>

      <BigIdea
        hook="Once you learn that B happened, B is your whole world. Count only inside it."
        because="The cases where B did not happen are ruled out. The cases that are left must now share the whole chance of 1."
      >
        <UmbrellaDaysPicture />
      </BigIdea>

      <Section id="by-hand" title="Meera, 30 days and an umbrella" eyebrow="Start here">
        <p>You noted Meera&apos;s last 30 days. 10 were rainy and 20 were dry. Here is when she carried an umbrella:</p>
        <CompareTable
          head={["Day", "Umbrella", "No umbrella", "All"]}
          rows={[
            ["Rainy", "8", "2", "10"],
            ["Dry", "4", "16", "20"],
            ["All", "12", "18", "30"],
          ]}
          caption="Each number is a count of days."
        />
        <QuickCheck
          kind="predict"
          question="Pick one of these days. You see Meera with an umbrella. How likely is it that the day is rainy?"
          options={["80%", "67%", "40%", "27%"]}
          answer={1}
          explanation="67%. Look only at the 12 umbrella days. 8 of them were rainy, and 8 ÷ 12 is about 67%. The 18 days without an umbrella no longer count."
        />
        <p>Ask three questions. First decide which days you are looking at.</p>
        <CompareTable
          head={["Question", "Look at", "Count", "Chance"]}
          rows={[
            ["Umbrella?", "all 30 days", "12 of 30", "40%"],
            ["Umbrella, if rain?", "10 rainy days", "8 of 10", "80%"],
            ["Rain, if umbrella?", "12 such days", "8 of 12", "67%"],
          ]}
        />
        <p>The last two rows use the same 8 days. They differ because you divide by a different group.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["All 30 days: everything that can happen", "sample space", "Ω (“omega”)"],
            ["A group of days, such as the rainy ones", "event", "A, B"],
            ["40%: the share of all days with an umbrella", "probability", "P(umbrella)"],
            ["80%: umbrella, looking only at rainy days", "conditional probability", "P(umbrella | rain). Read | as “given”"],
            ["8 days with both rain and umbrella", "intersection: both happen", "rain ∩ umbrella"],
          ]}
        />
      </Section>

      <Section id="definition" title="The rule: shrink, then rescale" eyebrow="Basics">
        <p>
          Draw everything that can happen as a square with area 1. Each event is a part of the square, and its area is its chance. Now you learn that B
          happened. Rub out everything outside B.
        </p>
        <p>
          What is left has area P(B), but it must add up to 1 again. So you divide each surviving area by P(B). This step is called{" "}
          <strong>renormalising</strong>.
        </p>
        <Formula
          label="Conditional probability"
          tex={String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)}, \qquad P(B) > 0`}
          where={[
            [String.raw`A,\ B`, "two events (here: A = rain, B = umbrella)"],
            [String.raw`P(\ )`, "chance, from 0 to 1"],
            [String.raw`P(A \mid B)`, "the chance of A given B"],
            [String.raw`A \cap B`, "A and B both happen: the part of A inside B"],
            [String.raw`P(B) > 0`, "B must be possible"],
          ]}
        >
          <strong>In words:</strong> the chance of both, divided by the chance of what you were told. For Meera: P(rain | umbrella) = (8/30) ÷ (12/30)
          = 8/12, about 67%. If P(B) = 0, this formula gives no answer, because you cannot divide by 0.
        </Formula>
        <p>
          In the figure, A is the left column and B is the floor. Press <strong>Condition on B</strong> and watch B grow to fill the square.
        </p>
        <ConditionZoom />
        <Trap
          title="“P(A given B) is the same as P(B given A)”"
          wrong="80% of rainy days bring an umbrella. So an umbrella means an 80% chance of rain."
          right="Of the 10 rainy days, 8 had an umbrella: 80%. Of the 12 umbrella days, 8 were rainy: 67%."
          why="Each divides by a different group. Almost everyone with measles has spots, yet most people with spots do not have measles."
        />
        <p>
          Mixing up the two directions is called the <strong>prosecutor&apos;s fallacy</strong>. <strong>Bayes&apos; theorem</strong> is the rule that
          turns one direction into the other.
        </p>
      </Section>

      <Section id="counting" title="Equally likely outcomes: count again" eyebrow="Basics">
        <p>
          An <strong>outcome</strong> is one thing that can happen. Sometimes all outcomes are equally likely, like the 36 results of two dice. Then you
          need no areas. <strong>Cross out the outcomes that B rules out, and count what is left.</strong>
        </p>
        <Formula
          label="Counting form"
          tex={String.raw`P(A \mid B) = \frac{|A \cap B|}{|B|}`}
          where={[
            [String.raw`|B|`, "the number of outcomes in B"],
            [String.raw`|A \cap B|`, "the number of outcomes in both A and B"],
          ]}
        >
          <strong>In words:</strong> how many are in both, divided by how many are in B. For Meera, with days as outcomes: 8 ÷ 12, about 67%.
        </Formula>
        <QuickCheck
          kind="predict"
          question="Two fair dice are rolled. Someone peeks and tells you that at least one shows a 6. What is the chance that both show 6?"
          options={["1/6", "1/11", "1/36", "1/12"]}
          answer={1}
          explanation={
            <>
              1/11. “At least one 6” leaves 11 outcomes: six with the first die a 6, plus six with the second a 6, minus (6, 6), which was counted
              twice. Only (6, 6) has both. The answer 1/6 belongs to a different clue, “the <em>first</em> die is a 6”, which leaves 6 outcomes. The
              figure below shows it.
            </>
          }
        />
        <p>Pick an event and a clue below. Faded squares are ruled out. Count what is left.</p>
        <DiceConditioning />
      </Section>

      <Section id="independence" title="Independence: the news changes nothing" eyebrow="Core">
        <p>
          Toss a coin and roll a die. Hearing that the coin shows heads tells you nothing about the die. Two events are <strong>independent</strong> when
          learning B does not change the chance of A.
        </p>
        <p>
          Is Meera&apos;s umbrella independent of rain? No: it is 80% on rainy days, but 40% over all days. It would be independent if she carried it on
          4 of the 10 rainy days and 8 of the 20 dry days. That is 40% in both groups.
        </p>
        <Formula
          label="Independence"
          tex={String.raw`P(A \cap B) = P(A)\,P(B) \iff P(A \mid B) = P(A) \iff P(B \mid A) = P(B)`}
          where={[
            [String.raw`A,\ B`, "two events"],
            [String.raw`\iff`, "means “is true exactly when” (the last two forms need P(A) > 0 and P(B) > 0)"],
          ]}
        >
          <strong>In words:</strong> the chance of both is the two chances multiplied. For Meera: rain × umbrella = 10/30 × 12/30, about 13%. But both
          happen on 8/30, about 27% of days. The numbers differ, so the two are dependent.
        </Formula>
        <p>
          <strong>Disjoint</strong> (or <strong>mutually exclusive</strong>) events can never both happen. If both are possible, they are always dependent: once one happens, the other cannot.
        </p>
        <CompareTable
          head={["", "Disjoint (mutually exclusive)", "Independent"]}
          rows={[
            ["Definition", <Tex key="d">{String.raw`P(A\cap B) = 0`}</Tex>, <Tex key="i">{String.raw`P(A\cap B) = P(A)P(B)`}</Tex>],
            ["Picture", "No overlap at all", "B takes the same share of A as of everything"],
            ["If B happens…", "A becomes impossible", "A's chance is unchanged"],
            ["Two-dice example", "First die is 1 / first die is 2", "First die is 1 / second die is 1"],
          ]}
        />
        <p>
          With three or more events, pairs are not enough. <strong>Mutual independence</strong> means the multiply rule works for every group: each
          pair, the three together, and so on. In the figure, click each row and see which one fails.
        </p>
        <PairwiseNotMutual />
        <Callout kind="note" title="Going deeper: the definition and “not B”">
          <p>
            The first form in the formula is the official definition. It treats A and B the same way, and it still works when P(B) = 0. If A and B are independent,
            knowing that B did <em>not</em> happen tells you nothing either. In symbols: A and <Tex>{String.raw`B^c`}</Tex> (“not B”, the{" "}
            <strong>complement</strong>) are independent too. So are <Tex>{String.raw`A^c`}</Tex> and B, and the two complements.
          </p>
        </Callout>
      </Section>

      <Section id="trees" title="Multiply along a path: probability trees" eyebrow="Core">
        <p>
          How often is it rainy <em>and</em> Meera has an umbrella? First it must rain: 10 days in 30. Then, among those days, she takes the umbrella: 8
          in 10. Multiply the two. This is the <strong>multiplication rule</strong>. With more steps it is the <strong>chain rule</strong>: each chance
          assumes that all the earlier steps happened.
        </p>
        <Formula
          label="Multiplication (chain) rule"
          tex={String.raw`P(A \cap B) = P(A)\,P(B \mid A), \qquad P(A_1 \cap \cdots \cap A_n) = P(A_1)\,P(A_2 \mid A_1)\cdots P(A_n \mid A_1 \cap \cdots \cap A_{n-1})`}
          phoneTex={String.raw`\begin{aligned} &P(A \cap B) = P(A)\,P(B \mid A) \\ &P(A_1 \cap \cdots \cap A_n) \\ &\quad = P(A_1)\,P(A_2 \mid A_1)\cdots \\ &\qquad P(A_n \mid A_1 \cap \cdots \cap A_{n-1}) \end{aligned}`}
          where={[
            [String.raw`A,\ B`, "two events"],
            [String.raw`A_1, \dots, A_n`, "n events in order: first, second, up to the n-th"],
            [String.raw`\cap,\ \cdots`, "“and”, and “carry on the same way”"],
          ]}
        >
          <strong>In words:</strong> P(rain and umbrella) = 10/30 × 8/10 = 8/30.
        </Formula>
        <p>
          An umbrella day can come about in two ways: rain then umbrella, or dry then umbrella. Work out each route and add them. The routes must not
          overlap, and together they must cover everything. Such a set is called a <strong>partition</strong>.
        </p>
        <Formula
          label="Law of total probability"
          tex={String.raw`P(B) = \sum_{i=1}^{m} P(B \mid A_i)\,P(A_i)`}
          where={[
            [String.raw`B`, "what you want the chance of"],
            [String.raw`A_1, \dots, A_m`, "the m routes (a partition)"],
            [String.raw`i`, "the number of the route, from 1 to m"],
            [String.raw`\textstyle\sum`, "“sigma”: add up over all routes"],
            [String.raw`P(A_i)`, "how likely route i is"],
            [String.raw`P(B \mid A_i)`, "how likely B is along route i"],
          ]}
        >
          <strong>In words:</strong> P(umbrella) = 80% × 1/3 (rain) + 20% × 2/3 (dry) = 40%. That matches 12 days out of 30.
        </Formula>
        <p>
          A <strong>probability tree</strong> draws this. Multiply along each path to reach its end, called a leaf. Then add the leaves where B
          happened. One such leaf divided by that total is Bayes&apos; theorem. In the figure, click a leaf and send some tries through.
        </p>
        <ProbabilityTree />
        <QuickCheck
          question="You draw two cards from a shuffled deck, keep the first one out, and do not look at it. What is the chance that the second is an ace?"
          options={["3/51", "4/51", "1/13", "4/52 × 3/51"]}
          answer={2}
          explanation={
            <>
              Two routes, by what the first card was: (4/52)(3/51) + (48/52)(4/51) = (12 + 192)/2652 = 1/13. You can also see it without sums. Before
              you look at anything, each place in a shuffled deck is equally likely to hold any card. A card you have not seen changes nothing.
            </>
          }
        />
      </Section>

      <Section id="traps" title="Classic traps" eyebrow="In practice">
        <SubHeading>Be exact about what you were told</SubHeading>
        <p>
          A family has two children. “At least one is a boy” and “the older child is a boy” sound alike. They keep different cases. Write the older
          child first: BB, BG, GB, GG, all equally likely. The first clue leaves 3 cases, so two boys has chance 1/3. The second leaves 2, so the chance
          is 1/2.
        </p>
        <p>A computer experiment, or <strong>simulation</strong>, can check this with 200,000 random families.</p>
        <CodeBlock
          title="The two-children problem, simulated"
          code={`import random
random.seed(0)
N = 200_000
families = [(random.choice("BG"), random.choice("BG")) for _ in range(N)]  # (older, younger)

at_least_one_boy = [f for f in families if "B" in f]
older_is_boy = [f for f in families if f[0] == "B"]
share_bb = lambda fs: sum(f == ("B", "B") for f in fs) / len(fs)
print(f"P(BB | at least one boy) = {share_bb(at_least_one_boy):.3f}")
print(f"P(BB | older is a boy)   = {share_bb(older_is_boy):.3f}")`}
          output={`P(BB | at least one boy) = 0.334
P(BB | older is a boy)   = 0.501`}
        />
        <Callout kind="tip" title="A recipe that works">
          <p>
            (1) List all the outcomes so that they are equally likely. Keep things labelled: first and second die, older and younger child. (2) Mark
            the outcomes that fit the clue B, exactly as it was said. (3) Among them, count those that also fit A.
          </p>
          <p>
            If the outcomes are not equally likely, or things happen in stages, draw a tree instead. Many wrong answers come from skipping step 1.
          </p>
        </Callout>
        <SubHeading>How you got the news matters too</SubHeading>
        <p>
          <strong>Monty Hall</strong> is a game show with three doors: one hides a car, two hide goats. You pick a door. The host knows where the car is,
          and always opens another door with a goat. Which door the host opens is part of what you learned.
        </p>
        <p>
          If you only note “door 3 has a goat”, as if it were opened by chance, you get the wrong answer. Always ask: under each possibility, how likely
          was I to see exactly this? The last interview question works it out.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Formula for P(A | B)?", back: "P(A ∩ B) ÷ P(B), when P(B) > 0.\nThe chance of both, divided by the chance of what you were told." },
            { front: "The multiplication rule?", back: "P(A ∩ B) = P(A) × P(B | A).\nMultiply along the path of a tree." },
            { front: "The law of total probability?", back: "P(B) = the sum of P(B | route) × P(route), over routes that do not overlap and cover everything." },
            { front: "Why do you divide by P(B)?", back: "Only the cases in B are left. Dividing rescales them so that their chances add up to 1." },
            { front: "Why are two possible, disjoint events never independent?", back: "Once one happens, the other cannot. Its chance drops to 0, so the news changed something." },
            { front: "80% of rainy days bring an umbrella. So umbrella means 80% rain?", back: "No. That swaps the two directions. In Meera's 30 days, P(umbrella | rain) = 80% but P(rain | umbrella) = 67%." },
            { front: "Every pair of three events is independent. Are all three together?", back: "Not always. Two fair coins: first is heads, second is heads, both match. Each pair passes, the three fail." },
            { front: "8 rainy and 4 dry umbrella days. P(rain | umbrella)?", back: "8 ÷ (8 + 4) = 2/3, about 67%." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/bayes-theorem", title: "Bayes' theorem", why: "Turns P(B | A) into P(A | B), using the same tree." },
            { href: "/probability/markov-chains", title: "Markov chains", why: "The next step depends only on where you are now: conditional chances, repeated." },
            { href: "/machine-learning/naive-bayes", title: "Naive Bayes", why: "Treats clues as independent within each class, then multiplies their chances." },
            { href: "/puzzles/monty-hall", title: "Monty Hall", why: "Play the game and see why the way you got the news matters." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Shrink, then rescale", body: "P(A | B) = P(A∩B) / P(B): keep only B, then rescale it to a total chance of 1." },
            { title: "Direction matters", body: "P(A | B) and P(B | A) have the same top, P(A∩B), but divide by different things. Bayes turns one into the other." },
            { title: "Independence", body: "P(A∩B) = P(A)P(B), or P(A | B) = P(A) when P(B) > 0. Disjoint events that are both possible are dependent." },
            { title: "Mutual ≠ pairwise", body: "Mutual independence needs the multiply rule for every group. Two fair coins plus “the coins match” shows why." },
            { title: "Trees", body: "Multiply along branches (chain rule), add the leaves you want (law of total probability)." },
            { title: "Label everything", body: "Keep dice, children and cards apart so outcomes are equally likely. Use exactly what was seen." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Two cards are drawn without replacement. What's the probability both are aces?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 1/221, the first ace times the second ace.
                </p>
                <p>
                  “Without replacement” means the first card stays out. By the multiplication rule:{" "}
                  <Tex>{String.raw`P(A_1)\,P(A_2 \mid A_1) = \frac{4}{52}\cdot\frac{3}{51} = \frac{12}{2652} = \frac{1}{221}`}</Tex>.
                </p>
                <p>
                  Check by counting pairs, where <Tex>{String.raw`\binom{n}{k}`}</Tex> is the number of ways to choose k things from n:{" "}
                  <Tex>{String.raw`\binom{4}{2}/\binom{52}{2} = 6/1326 = 1/221`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Can two mutually exclusive events be independent?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> only if one of them has probability 0.
                </p>
                <p>
                  Disjoint means <Tex>{String.raw`P(A\cap B) = 0`}</Tex>. Independent means <Tex>{String.raw`P(A\cap B) = P(A)P(B)`}</Tex>, which is
                  above 0 when both are possible. Learning that B happened tells you A did not. That is strong dependence.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A family has two children and at least one is a boy. What's the probability both are boys? What if instead you know the older child is a boy?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 1/3 for the first clue, 1/2 for the second.
                </p>
                <p>
                  Ordered outcomes BB, BG, GB, GG are equally likely. “At least one boy” keeps BB, BG, GB. “Older is a boy” keeps BB, BG.
                </p>
                <p>
                  A follow-up you may get: “at least one is a boy born on a Tuesday” gives 13/27. Each child is one of 14 equally likely types (boy or
                  girl, 7 days), so a family is one of 14 × 14. Of these, 27 have a Tuesday boy, and 13 of those have two boys. The extra detail comes
                  close to pointing at one particular child.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Three cards: one red on both sides, one white on both sides, one red/white. A random card is placed on the table showing red. What's the probability the other side is red?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 2/3, because you should count faces, not cards.
                </p>
                <p>
                  There are 3 red faces, all equally likely to be the one showing. 2 of them belong to the red/red card. So the answer is not 1/2. With
                  Bayes, writing RR for the red/red card:{" "}
                  <Tex>{String.raw`P(RR \mid \text{red up}) = \frac{1 \cdot \frac13}{1\cdot\frac13 + \frac12\cdot\frac13 + 0} = \frac23`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Prove that if A and B are independent, then A and Bᶜ are independent. Also: if P(A | B) > P(A), must P(B | A) > P(B)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> take the overlap away from A for the first part. The answer to the second is yes.
                </p>
                <p>
                  <Tex>{String.raw`P(A \cap B^c) = P(A) - P(A\cap B) = P(A) - P(A)P(B) = P(A)\,(1 - P(B)) = P(A)P(B^c)`}</Tex>.
                </p>
                <p>
                  For the second part (with both events possible), each inequality says the same as <Tex>{String.raw`P(A \cap B) > P(A)P(B)`}</Tex>:
                  multiply through by P(B) or by P(A). So if B makes A more likely, A makes B more likely.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Two dice are rolled and the sum is 8. What's the probability at least one die shows a 6?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 2/5.
                </p>
                <p>
                  A sum of 8 leaves (2,6), (3,5), (4,4), (5,3), (6,2): 5 equally likely outcomes, and 2 of them contain a 6. With no clue the chance is
                  11/36 ≈ 0.31, so the clue raised it.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A DNA profile occurs in 1 in a million people. A suspect from a city of 10 million matches, with no other evidence. A prosecutor says there's a one-in-a-million chance he's innocent. What's wrong?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the prosecutor swapped the two directions.
                </p>
                <p>
                  One in a million is <Tex>{String.raw`P(\text{match} \mid \text{innocent})`}</Tex>, not{" "}
                  <Tex>{String.raw`P(\text{innocent} \mid \text{match})`}</Tex>. Among 10 million people, about 10 innocent people match, plus the
                  culprit. Suppose the suspect was found by searching a database and is otherwise like everyone else. Then{" "}
                  <Tex>{String.raw`P(\text{guilty} \mid \text{match}) \approx 1/11`}</Tex>.
                </p>
                <p>
                  The match is still strong evidence. It multiplies the odds (chance for ÷ chance against) by a million. But the odds before the match,
                  the <em>prior odds</em>, were about 1 to 10 million.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Monty Hall: you pick door 1; the host, who knows where the car is, opens door 3 to reveal a goat. Should you switch to door 2?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> yes, switching wins with probability 2/3.
                </p>
                <p>
                  Ask how likely the host was to open door 3. Car at 1: 1/2 (the host picks door 2 or 3 at random). Car at 2: 1 (forced). Car at 3: 0. So
                  P(opens 3) = (1/2 + 1 + 0)/3 = 1/2, and{" "}
                  <Tex>{String.raw`P(\text{car at } 2 \mid \text{opens } 3) = \frac{1 \cdot \frac13}{\frac12} = \frac23`}</Tex>.
                </p>
                <p>
                  If the host opened a door at random and it happened to show a goat, the answer would be 1/2. The host&apos;s knowledge is what tells
                  you something.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
