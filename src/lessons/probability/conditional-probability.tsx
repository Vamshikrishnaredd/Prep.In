import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ConditionZoom, DiceConditioning, PairwiseNotMutual, ProbabilityTree } from "./widgets/conditional-probability";

export default function ConditionalProbability() {
  return (
    <>
      <Lead>
        <p>
          Most &quot;trick&quot; probability questions (two children, false positives, Monty Hall) are conditioning questions in disguise. The whole
          idea fits in one sentence: <strong>once you learn that B happened, B is your new universe</strong>. This lesson makes that sentence literal,
          then builds independence, the multiplication rule and the law of total probability on top of it, so you can draw the tree and get the
          answer instead of trusting your gut.
        </p>
      </Lead>

      <Section id="definition" title="Conditioning shrinks the sample space" eyebrow="Basics">
        <p>
          Before you know anything, probabilities are areas inside the whole sample space Ω, which has area 1. Learning that B occurred deletes
          everything outside B. What&apos;s left must again have total probability 1, so we divide every surviving area by P(B):
        </p>
        <Formula
          label="Conditional probability"
          tex={String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)}, \qquad P(B) > 0`}
          where={[
            [String.raw`A \cap B`, "the part of A that survives (it's inside B)"],
            [String.raw`P(B)`, "the size of the new universe, used to renormalize"],
          ]}
        >
          Read <Tex>{String.raw`P(A \mid B)`}</Tex> as &quot;the fraction of B that is also A&quot;. It is undefined when P(B) = 0: you can&apos;t
          condition on something impossible.
        </Formula>
        <ConditionZoom />
        <Callout kind="pitfall" title="P(A | B) is not P(B | A)">
          <p>
            Almost everyone with measles has spots, so P(spots | measles) ≈ 1. But most people with spots don&apos;t have measles, so P(measles |
            spots) is small. The two share a numerator, <Tex>{String.raw`P(A \cap B)`}</Tex>, but divide by different universes. Confusing them is called
            the <em>prosecutor&apos;s fallacy</em>, and Bayes&apos; theorem is the tool that converts one into the other.
          </p>
        </Callout>
      </Section>

      <Section id="counting" title="Equally likely outcomes: just recount" eyebrow="Basics">
        <p>
          When all outcomes are equally likely, areas are counts, and conditioning means: <strong>cross out the outcomes that B rules out, then count
          again</strong>.
        </p>
        <Formula label="Counting form" tex={String.raw`P(A \mid B) = \frac{|A \cap B|}{|B|}`} />
        <DiceConditioning />
        <QuickCheck
          question="Two fair dice are rolled. Someone peeks and tells you at least one of them shows a 6. What is the probability that both show 6?"
          options={["1/6", "1/11", "1/36", "1/12"]}
          answer={1}
          explanation={
            <>
              &quot;At least one 6&quot; leaves 11 outcomes: six with the first die a 6, six with the second a 6, minus (6,6) counted twice. Only (6,6)
              is in A, so 1/11. The answer 1/6 belongs to a different question, &quot;the <em>first</em> die is a 6&quot;, which leaves 6 outcomes.
              What exactly you were told matters.
            </>
          }
        />
      </Section>

      <Section id="independence" title="Independence" eyebrow="Core">
        <p>
          A and B are independent when learning B doesn&apos;t change the probability of A. In the area picture: B takes up the same fraction of A
          as it does of the whole space. The product form is the official definition because it is symmetric and still works when P(B) = 0:
        </p>
        <Formula
          label="Independence"
          tex={String.raw`P(A \cap B) = P(A)\,P(B) \iff P(A \mid B) = P(A) \iff P(B \mid A) = P(B)`}
        >
          If A and B are independent, so are A and <Tex>{String.raw`B^c`}</Tex>, <Tex>{String.raw`A^c`}</Tex> and B, and the two complements: knowing
          that B <em>didn&apos;t</em> happen is just as uninformative.
        </Formula>
        <CompareTable
          head={["", "Disjoint (mutually exclusive)", "Independent"]}
          rows={[
            ["Definition", <Tex key="d">{String.raw`P(A\cap B) = 0`}</Tex>, <Tex key="i">{String.raw`P(A\cap B) = P(A)P(B)`}</Tex>],
            ["Picture", "No overlap at all", "Overlap exactly proportional to both"],
            ["If B happens…", "A becomes impossible", "A's chance is unchanged"],
            ["Two-dice example", "First die is 1 / first die is 2", "First die is 1 / second die is 1"],
          ]}
          caption="Disjoint events with positive probability are always dependent: knowing one happened tells you the other didn't."
        />
        <p>
          For three or more events, <strong>mutual independence</strong> requires the product rule for every sub-collection: every pair, every
          triple, and so on. Checking pairs is not enough:
        </p>
        <PairwiseNotMutual />
      </Section>

      <Section id="trees" title="The multiplication rule and probability trees" eyebrow="Core">
        <p>
          Rearranging the definition gives the <strong>multiplication rule</strong>, and chaining it gives probabilities of sequences of events.
          Each factor is conditioned on everything before it:
        </p>
        <Formula
          label="Multiplication (chain) rule"
          tex={String.raw`P(A \cap B) = P(A)\,P(B \mid A), \qquad P(A_1 \cap \cdots \cap A_n) = P(A_1)\,P(A_2 \mid A_1)\cdots P(A_n \mid A_1 \cap \cdots \cap A_{n-1})`}
        />
        <p>
          When B can happen via several mutually exclusive routes <Tex>{String.raw`A_1, \dots, A_m`}</Tex> that together cover everything (a
          partition), add up the routes:
        </p>
        <Formula
          label="Law of total probability"
          tex={String.raw`P(B) = \sum_{i=1}^{m} P(B \mid A_i)\,P(A_i)`}
          where={[
            [String.raw`P(A_i)`, "how likely each route is"],
            [String.raw`P(B \mid A_i)`, "how likely B is along that route"],
          ]}
        >
          On a tree: multiply along each branch to get a leaf, then add the leaves where B happened. Dividing one of those leaves by the total is
          Bayes&apos; theorem, the subject of a later lesson.
        </Formula>
        <ProbabilityTree />
        <QuickCheck
          question="You draw two cards from a shuffled deck without replacement and don't look at the first. What is the probability that the second card is an ace?"
          options={["3/51", "4/51", "1/13", "4/52 × 3/51"]}
          answer={2}
          explanation={
            <>
              Total probability over the first card: (4/52)(3/51) + (48/52)(4/51) = (12 + 192)/2652 = 1/13. That&apos;s also clear by symmetry: before
              you look at anything, every position in a shuffled deck is equally likely to hold any given card. Unseen information doesn&apos;t
              change probabilities.
            </>
          }
        />
      </Section>

      <Section id="traps" title="Classic traps" eyebrow="In practice">
        <SubHeading>Be exact about what you were told</SubHeading>
        <p>
          A family has two children. &quot;At least one is a boy&quot; and &quot;the older child is a boy&quot; sound alike but condition on different
          sets. With (older, younger) outcomes BB, BG, GB, GG equally likely, the first leaves 3 outcomes (answer 1/3 for two boys), the second
          leaves 2 (answer 1/2). A simulation settles any argument:
        </p>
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
        <Callout kind="tip" title="A reliable recipe">
          <p>
            (1) Write the sample space with equally likely outcomes, keeping objects labeled (first/second die, older/younger child). (2) Write B
            as a set, exactly as stated. (3) Count <Tex>{String.raw`A \cap B`}</Tex> inside it. If outcomes aren&apos;t equally likely or there are
            stages, draw a tree instead. Most wrong answers come from skipping step 1.
          </p>
        </Callout>
        <SubHeading>How the information was produced matters too</SubHeading>
        <p>
          In Monty Hall, the host <em>knowingly</em> opens a goat door. That behavior is part of the conditioning event: the door he opens is more
          likely to be the one he was forced to open. Conditioning on &quot;door 3 has a goat&quot; (as if it had been opened at random) gives a
          different, wrong answer. Always ask: what is the probability of observing exactly this, under each hypothesis?
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Restrict and renormalize", body: "P(A | B) = P(A∩B) / P(B): keep only B, then rescale it to total probability 1." },
            { title: "Direction matters", body: "P(A | B) and P(B | A) share the numerator P(A∩B) but divide by different things. Bayes converts one into the other." },
            { title: "Independence", body: "P(A∩B) = P(A)P(B), equivalently P(A | B) = P(A). Disjoint events (with positive probability) are dependent." },
            { title: "Mutual ≠ pairwise", body: "Mutual independence needs the product rule for every sub-collection. Two fair coins + 'coins match' is the counterexample." },
            { title: "Trees", body: "Multiply along branches (chain rule), add across leaves (law of total probability)." },
            { title: "Label everything", body: "Keep dice, children and cards distinguishable so outcomes are equally likely; condition on exactly what was observed." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Two cards are drawn without replacement. What's the probability both are aces?",
            a: (
              <p>
                Multiplication rule: <Tex>{String.raw`P(A_1)\,P(A_2 \mid A_1) = \frac{4}{52}\cdot\frac{3}{51} = \frac{12}{2652} = \frac{1}{221}`}</Tex>.
                Check by counting: <Tex>{String.raw`\binom{4}{2}/\binom{52}{2} = 6/1326 = 1/221`}</Tex>.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Can two mutually exclusive events be independent?",
            a: (
              <p>
                Only if one of them has probability 0. Disjoint means <Tex>{String.raw`P(A\cap B) = 0`}</Tex>; independence needs{" "}
                <Tex>{String.raw`P(A\cap B) = P(A)P(B)`}</Tex>, which is positive when both are possible. Intuitively, learning B happened tells you A
                definitely didn&apos;t: that&apos;s maximal dependence, not independence.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A family has two children and at least one is a boy. What's the probability both are boys? What if instead you know the older child is a boy?",
            a: (
              <p>
                Ordered outcomes BB, BG, GB, GG are equally likely. &quot;At least one boy&quot; keeps BB, BG, GB, so 1/3. &quot;Older is a boy&quot; keeps BB,
                BG, so 1/2. Follow-up you may get: &quot;at least one is a boy born on a Tuesday&quot; gives 13/27, because the extra detail makes the
                condition closer to identifying a specific child (14 × 14 equally likely types per family; 27 contain a Tuesday boy, 13 of those are
                two boys).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Three cards: one red on both sides, one white on both sides, one red/white. A random card is placed on the table showing red. What's the probability the other side is red?",
            a: (
              <p>
                Count faces, not cards. There are 3 red faces, all equally likely to be the one showing; 2 of them belong to the red/red card. So 2/3,
                not 1/2. With Bayes: <Tex>{String.raw`P(RR \mid \text{red up}) = \frac{1 \cdot \frac13}{1\cdot\frac13 + \frac12\cdot\frac13 + 0} = \frac23`}</Tex>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Prove that if A and B are independent, then A and Bᶜ are independent. Also: if P(A | B) > P(A), must P(B | A) > P(B)?",
            a: (
              <p>
                <Tex>{String.raw`P(A \cap B^c) = P(A) - P(A\cap B) = P(A) - P(A)P(B) = P(A)\,(1 - P(B)) = P(A)P(B^c)`}</Tex>. For the second part, yes:
                both inequalities are equivalent to <Tex>{String.raw`P(A \cap B) > P(A)P(B)`}</Tex> (multiply through by P(B) or by P(A)). Positive
                association is symmetric.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Two dice are rolled and the sum is 8. What's the probability at least one die shows a 6?",
            a: (
              <p>
                Sum 8 leaves (2,6), (3,5), (4,4), (5,3), (6,2): 5 equally likely outcomes, 2 of which contain a 6. Answer 2/5, compared with an
                unconditional 11/36 ≈ 0.31. Conditioning raised it.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A DNA profile occurs in 1 in a million people. A suspect from a city of 10 million matches, with no other evidence. A prosecutor says there's a one-in-a-million chance he's innocent. What's wrong?",
            a: (
              <p>
                One in a million is <Tex>{String.raw`P(\text{match} \mid \text{innocent})`}</Tex>, not <Tex>{String.raw`P(\text{innocent} \mid \text{match})`}</Tex>.
                Among 10 million people about 10 innocent people match, plus the culprit. If the suspect was found by trawling the database and is
                otherwise like everyone else, <Tex>{String.raw`P(\text{guilty} \mid \text{match}) \approx 1/11`}</Tex>. The match is strong evidence
                (it multiplies the odds by a million) but the prior odds were 1 in 10 million.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Monty Hall: you pick door 1; the host, who knows where the car is, opens door 3 to reveal a goat. Should you switch to door 2?",
            a: (
              <p>
                Yes, switching wins with probability 2/3. Condition on the host&apos;s action: P(opens 3 | car at 1) = 1/2, P(opens 3 | car at 2) = 1
                (forced), P(opens 3 | car at 3) = 0. Total probability P(opens 3) = (1/2 + 1 + 0)/3 = 1/2, so{" "}
                <Tex>{String.raw`P(\text{car at } 2 \mid \text{opens } 3) = \frac{1 \cdot \frac13}{\frac12} = \frac23`}</Tex>. If the host opened a door at
                random and it happened to show a goat, it would be 1/2: the host&apos;s knowledge is the information.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
