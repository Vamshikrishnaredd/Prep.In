import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import Link from "next/link";
import { ArrangementCollapse, CountingGrid, InclusionExclusion, PascalTriangle, PokerLab, StarsAndBars } from "./widgets/counting";

/** Four friends as circles, one line for each possible pair. */
function FourFriendsPicture() {
  const pts = [[60, 46], [180, 46], [60, 138], [180, 138]];
  const names = ["Asha", "Ben", "Chen", "Dev"];
  return (
    <svg viewBox="0 0 240 200" className="h-auto w-full max-w-sm" role="img" aria-label="Four friends joined by lines, one line for each pair">
      {pts.flatMap(([x1, y1], i) =>
        pts.slice(i + 1).map(([x2, y2]) => <line key={`${x1}-${y1}-${x2}-${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#4f46e5" strokeWidth={2.5} />),
      )}
      {pts.map(([x, y], i) => (
        <g key={names[i]}>
          <circle cx={x} cy={y} r={16} fill="#ffffff" stroke="#18181b" strokeWidth={2} />
          <text x={x} y={y + 5} fontSize={14} fontWeight={700} textAnchor="middle" fill="#18181b">
            {names[i][0]}
          </text>
          <text x={x} y={i < 2 ? 20 : 172} fontSize={11} textAnchor="middle" fill="#52525b">
            {names[i]}
          </text>
        </g>
      ))}
      <text x={120} y={193} fontSize={13} fontWeight={700} textAnchor="middle" fill="#4338ca">
        One line = one pair
      </text>
    </svg>
  );
}

export default function Counting() {
  return (
    <>
      <Lead>
        <p>
          Four friends want two of them to carry a table. How many different pairs could go? If each pair is equally likely, what is the chance that
          one friend is picked?
        </p>
        <p>
          To answer, you count. When all results are equally likely, a chance is the results you want divided by all the results. This lesson teaches
          you to count big lists without writing them out.
        </p>
      </Lead>

      <BigIdea
        hook="Build each choice one step at a time and multiply. If you counted the same thing several times, divide."
        because="Every first choice can be followed by every second choice, so the counts multiply. If each group shows up the same number of times, dividing leaves it once."
      >
        <FourFriendsPicture />
      </BigIdea>

      <Section id="by-hand" title="Four friends, two jobs" eyebrow="Start here">
        <p>
          The friends are Asha (A), Ben (B), Chen (C) and Dev (D). First, pick a captain and then a vice-captain. There are 4 choices for captain.
          After that, 3 friends are left for vice-captain. So there are 4 × 3 = <strong>12 ways</strong>.
        </p>
        <QuickCheck
          kind="predict"
          question="Now you need two people to carry a table. They have the same job. How many different pairs are there?"
          options={["12", "6", "8", "4"]}
          answer={1}
          explanation="6. “Asha and Ben” is the same pair as “Ben and Asha”. The 12 ways counted every pair twice, so 12 ÷ 2 = 6."
        />
        <CompareTable
          head={["Pair", "In the 12"]}
          rows={[
            ["A and B", "AB, BA"],
            ["A and C", "AC, CA"],
            ["A and D", "AD, DA"],
            ["B and C", "BC, CB"],
            ["B and D", "BD, DB"],
            ["C and D", "CD, DC"],
          ]}
        />
        <p>
          Now the chance. Pick one of the 6 pairs at random. Asha is in 3 of them (AB, AC, AD). So the chance that Asha carries the table is 3 ÷ 6 ={" "}
          <strong>0.5</strong>.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["4 choices, then 3, so multiply", "multiplication principle", "4 × 3"],
            ["Captain and vice: order matters", "permutation", "P(4, 2) = 12"],
            ["The 2 orders of one pair", "factorial", "2! = 2"],
            ["A pair: order does not matter", "combination", "C(4, 2) = 6"],
          ]}
          caption="Say C(4, 2) as “4 choose 2”. The ! means multiply the whole numbers down to 1."
        />
      </Section>

      <Section id="multiplication" title="Count by building: the multiplication principle" eyebrow="Basics">
        <p>
          Think of a choice made in steps. Say step one has <Tex>a</Tex> options and step two has <Tex>b</Tex> options. The number <Tex>b</Tex> must
          be the same whatever you picked first. Then there are <Tex>a \times b</Tex> results. This is the <strong>multiplication principle</strong>.
        </p>
        <p>
          Line up 5 people. You have 5 choices for the first spot, then 4, then 3, and so on. That gives 5! = 5 × 4 × 3 × 2 × 1 = 120 orders. To fill
          only <Tex>k</Tex> spots, stop early. An ordered pick with no repeats is called a <strong>permutation</strong>.
        </p>
        <Formula
          label="Permutations: order matters, no repeats"
          tex={String.raw`P(n,k) = n\,(n-1)\cdots(n-k+1) = \frac{n!}{(n-k)!}`}
          where={[
            [String.raw`n`, "how many different items you have"],
            [String.raw`k`, "how many spots you fill, in order"],
            [String.raw`P(n,k)`, "the number of ordered picks"],
            [String.raw`n!`, "“n factorial”: n × (n − 1) × … × 1, and 0! = 1"],
          ]}
        >
          <strong>In words:</strong> start at n and multiply downwards, k numbers in all. For captain and vice-captain: P(4, 2) = 4 × 3 = 12. The
          fraction gives the same: 24 ÷ 2 = 12.
        </Formula>
        <p>
          Often order does not matter. A committee of Asha, Ben and Chen is one committee, whoever you name first. An ordered count lists it once for
          every order of its names. In the figure, press Play. Watch the ordered cards group together, then shrink to one card per group.
        </p>
        <ArrangementCollapse />
        <p>A pick where order does not matter is a <strong>combination</strong>.</p>
        <Formula
          label="Combinations: order ignored, no repeats"
          tex={String.raw`\binom{n}{k} = \frac{P(n,k)}{k!} = \frac{n!}{k!\,(n-k)!}`}
          where={[
            [String.raw`\binom{n}{k}`, "“n choose k”, the same as C(n, k)"],
            [String.raw`P(n,k)`, "the ordered count"],
            [String.raw`k!`, "the number of orders of one group of k"],
            [String.raw`n,\ k`, "you choose k items out of n"],
          ]}
        >
          <strong>In words:</strong> count the ordered picks, then divide by the orders of one group. For the table: C(4, 2) = 12 ÷ 2 = 6.
        </Formula>
        <p>
          Dividing by repeats works when every group was counted equally often.
        </p>
        <QuickCheck
          question="A club of 7 people elects a president, a vice-president and a treasurer (three different people). It also forms a 3-person social committee. How many ways for each?"
          options={["210 officer teams and 35 committees", "35 officer teams and 210 committees", "343 officer teams and 35 committees", "210 of each"]}
          answer={0}
          explanation={
            <>
              Officers have different jobs, so order matters: 7 × 6 × 5 = 210. A committee has no jobs. Each group of 3 was counted 3! = 6 times, so
              210 ÷ 6 = 35. (343 = 7³ would let one person hold all three jobs.)
            </>
          }
        />
      </Section>

      <Section id="four-cases" title="Two questions decide the formula" eyebrow="Core">
        <p>
          Most “pick k from n” problems ask two things. <strong>Does order matter?</strong> <strong>Can you pick the same item twice?</strong>{" "}
          That gives four boxes.
        </p>
        <p>Click each box below. It starts with 4 items and 2 picks, like our friends.</p>
        <CountingGrid />
        <p>
          A group where repeats are allowed and order is ignored is called a <strong>multiset</strong>.
        </p>
        <QuickCheck
          question="You pick 2 fruits from apple and banana. Repeats are allowed and order is ignored. A classmate says: “2² = 4 ordered picks, divided by 2!, so 2.” How many are there really?"
          options={["2", "3", "4", "1"]}
          answer={1}
          explanation={
            <>
              Three: apple + apple, apple + banana, banana + banana. Dividing by k! works only if every group appears k! times in the ordered list.
              “Apple, apple” appears once. So this box needs another idea, called stars and bars (below). It gives C(2 + 2 − 1, 2) = 3.
            </>
          }
        />
      </Section>

      <Section id="pascal" title="Pascal's triangle and binomial identities" eyebrow="Core">
        <p>
          From our four friends you can pick 0, 1, 2, 3 or 4 of them. The counts are 1, 4, 6, 4, 1. Write such rows under each other, starting with 0
          friends. You get <strong>Pascal&apos;s triangle</strong>.
        </p>
        <p>
          Each number <Tex>{String.raw`\binom{n}{k}`}</Tex> in it is called a <strong>binomial coefficient</strong>. An <strong>identity</strong> is an
          equation that always holds.
        </p>
        <Formula
          label="Three identities"
          tex={String.raw`\binom{n}{k} = \binom{n-1}{k-1} + \binom{n-1}{k}, \qquad \binom{n}{k} = \binom{n}{n-k}, \qquad \sum_{k=0}^{n}\binom{n}{k} = 2^n`}
          where={[
            [String.raw`\binom{n}{k}`, "“n choose k”"],
            [String.raw`n,\ k`, "n items, k chosen; the first fact needs 0 < k < n"],
            [String.raw`\sum_{k=0}^{n}`, "“sigma”: add up for k = 0, 1, …, n"],
            [String.raw`2^n`, "2 multiplied by itself n times"],
          ]}
        >
          <strong>In words:</strong> C(4, 2) = C(3, 1) + C(3, 2) = 3 + 3 = 6. C(4, 1) = C(4, 3) = 4. And 1 + 4 + 6 + 4 + 1 = 16 = 2⁴.
        </Formula>
        <p>Why they hold:</p>
        <ul>
          <li>
            <strong>Pascal&apos;s rule:</strong> look at Asha. A pair either has Asha (3 such pairs) or does not (3 more).
          </li>
          <li>
            <strong>Symmetry:</strong> choosing who goes in is the same as choosing who stays out.
          </li>
          <li>
            <strong>Row sum:</strong> each friend is in or out, so there are 2⁴ = 16 groups, counting the empty one.
          </li>
        </ul>
        <p>Click any number below. Look for the two numbers above it that add up to it.</p>
        <PascalTriangle />
        <Callout kind="note" title="Going deeper: why “binomial”?">
          <p>
            A binomial is a sum of two things, like <Tex>x + y</Tex>. Multiply out <Tex>{String.raw`(x+y)^n = \sum_k \binom{n}{k} x^k y^{n-k}`}</Tex>.
            To get <Tex>{String.raw`x^k y^{n-k}`}</Tex>, you take <Tex>x</Tex> from exactly <Tex>k</Tex> of the <Tex>n</Tex> brackets. Now set{" "}
            <Tex>x = p</Tex> (a chance of success) and <Tex>y = 1 - p</Tex>. The terms become the{" "}
            <Link href="/probability/discrete-distributions" className="text-indigo-700 underline">
              binomial distribution
            </Link>
            : the chance of each number of successes.
          </p>
        </Callout>
      </Section>

      <Section id="stars-and-bars" title="Stars and bars: identical items into distinct bins" eyebrow="Core">
        <p>
          You buy two scoops of ice cream. The flavours are vanilla (V), chocolate (C) and mango (M). You may repeat a flavour, and order does not
          matter. The choices are VV, VC, VM, CC, CM, MM: <strong>6 ways</strong>.
        </p>
        <p>
          Here is a trick to count them. Draw each scoop as a star. Use 2 bars to split the row into three parts, one per flavour. Then ★|★| means one
          vanilla and one chocolate. A row has 4 places, and you choose 2 of them for the bars: C(4, 2) = 6.
        </p>
        <p>
          This also shares 7 identical cookies among 3 kids. The row ★★|★|★★★★ means 2, 1 and 4 cookies. So you count rows. This method is called <strong>stars and bars</strong>. A <strong>bin</strong> is whoever or whatever receives items: a kid, or a
          flavour.
        </p>
        <Formula
          label="Stars and bars"
          tex={String.raw`\#\{x_1+\cdots+x_k = n,\ x_i \ge 0\} = \binom{n+k-1}{k-1}, \qquad \#\{\ldots,\ x_i \ge 1\} = \binom{n-1}{k-1}`}
          where={[
            [String.raw`n`, "identical items (the stars)"],
            [String.raw`k`, "different bins, so k − 1 bars"],
            [String.raw`x_i`, "how many items bin number i gets (a whole number)"],
            [String.raw`\#\{\ldots\}`, "“the number of solutions of”"],
          ]}
        >
          <strong>In words:</strong> there are n + k − 1 symbols in the row, and you choose which k − 1 are bars. For 7 cookies and 3 kids: C(9, 2) =
          36. If each kid must get at least one, hand those out first. Then share the other 4: C(6, 2) = 15.
        </Formula>
        <p>Drag the bars below. Watch the stars change colour as they move to another bin.</p>
        <StarsAndBars />
        <Callout kind="pitfall">
          <p>
            Watch which letter is which. The grid picks k items from n types, with repeats. There the <strong>k picks are the stars</strong> and the{" "}
            <strong>n types are the bins</strong>. So the count is <Tex>{String.raw`\binom{n+k-1}{k}`}</Tex>. For the ice cream, n = 3 and k = 2: C(4,
            2) = 6. Always ask: what is identical (stars) and what is different (bins)?
          </p>
        </Callout>
        <QuickCheck
          question="A shop sells 4 kinds of donuts. How many different boxes of 6 donuts can you buy? A box is described by how many of each kind it holds."
          options={["4⁶ = 4,096", "C(9,3) = 84", "C(10,4) = 210", "6⁴ = 1,296"]}
          answer={1}
          explanation={
            <>
              The 6 donuts are the stars and the 4 kinds are the bins, so you need 3 bars. Choose 3 places among 9: C(9, 3) = 84. The answer 4⁶ counts
              ordered lines of donuts, so “glazed then jam” and “jam then glazed” would be two boxes.
            </>
          }
        />
      </Section>

      <Section id="inclusion-exclusion" title="Inclusion–exclusion" eyebrow="Advanced">
        <p>
          Ten people are asked about drinks. 6 drink tea, 5 drink coffee, and 3 drink both. How many drink at least one? Adding 6 + 5 = 11 counts the
          3 “both” people twice. So take them off once: 6 + 5 − 3 = <strong>8</strong>.
        </p>
        <p>
          That is <strong>inclusion–exclusion</strong>: add the groups, then take off the overlaps. A <strong>set</strong> is a group of things.{" "}
          <Tex>{String.raw`|A|`}</Tex> is how many are in set A. With three sets, taking off the pairs removes the middle once too often, so you add it
          back.
        </p>
        <Formula
          label="Inclusion–exclusion for three sets"
          tex={String.raw`|A\cup B\cup C| = |A|+|B|+|C| - |A\cap B| - |A\cap C| - |B\cap C| + |A\cap B\cap C|`}
          where={[
            [String.raw`A,\ B,\ C`, "three sets"],
            [String.raw`|A|`, "the number of things in A"],
            [String.raw`A\cup B`, "in A or B or both (at least one)"],
            [String.raw`A\cap B`, "in both A and B"],
          ]}
        >
          <strong>In words:</strong> add the singles, take off the pairs, add the triple. Among 1 to 100, count the numbers that 2, 3 or 5 divides: 50
          + 33 + 20 − 16 − 10 − 6 + 3 = 74.
        </Formula>
        <p>Step through the figure. The goal is that every region ends up counted exactly once (green).</p>
        <InclusionExclusion />
        <Callout kind="note" title="Going deeper: why the signs alternate">
          <p>
            With more sets, keep going: add singles, subtract pairs, add triples, and so on. Take a thing that is in exactly <Tex>m</Tex> sets. It is
            counted <Tex>{String.raw`\binom{m}{1}-\binom{m}{2}+\cdots \pm \binom{m}{m} = 1`}</Tex> time. That is the whole proof.
          </p>
        </Callout>

        <SubHeading>Count the opposite: the complement</SubHeading>
        <p>
          In the drinks group, 2 people drink neither. So “at least one” is 10 − 2 = 8. The opposite of an event is its <strong>complement</strong>.
          “At least one” is usually easier as everything minus “none”. Use inclusion–exclusion when “none” is hard to count.
        </p>
        <Trap
          title="“4 dice, so the chance of a six is 4 × 1/6”"
          wrong="4 × 1/6 ≈ 0.667."
          right="No six on one die has chance 5/6. So the chance of at least one six is 1 − (5/6)⁴ ≈ 0.518."
          why="Adding the four chances counts rolls with two or more sixes more than once."
        />

        <SubHeading>Worked example: derangements</SubHeading>
        <p>
          Three people each take one umbrella at random. What is the chance that nobody gets their own? The 6 possible orders
          are ABC, ACB, BAC, BCA, CAB, CBA. Only BCA and CAB give nobody their own. So the chance is 2 ÷ 6 = 1/3.
        </p>
        <p>
          That is a <strong>derangement</strong>: nobody keeps their own item.
        </p>
        <Formula
          label="Derangements"
          tex={String.raw`D_n = n!\sum_{j=0}^{n}\frac{(-1)^j}{j!}, \qquad \frac{D_n}{n!} \to e^{-1} \approx 0.368`}
          where={[
            [String.raw`n`, "the number of people"],
            [String.raw`D_n`, "the number of orders with nobody matched"],
            [String.raw`\sum_{j=0}^{n},\ j`, "add up for j = 0, 1, …, n"],
            [String.raw`\to`, "“gets closer and closer to” as n grows"],
            [String.raw`e`, "a fixed number, about 2.718"],
          ]}
        >
          <strong>In words:</strong> for 3 people, 6 × (1 − 1 + 1/2 − 1/6) = 2. For 4 people, 24 × (1 − 1 + 1/2 − 1/6 + 1/24) = 9. The chance is
          9 ÷ 24 = 0.375. From n = 4 on, the chance hardly changes.
        </Formula>
        <Callout kind="note" title="Going deeper: where the formula comes from">
          <p>
            Let <Tex>{String.raw`A_i`}</Tex> be “person <Tex>i</Tex> gets their own”. Fix any <Tex>j</Tex> people as matched. The rest can be ordered
            in <Tex>{String.raw`(n-j)!`}</Tex> ways. There are <Tex>{String.raw`\binom{n}{j}`}</Tex> ways to choose those people. Use
            inclusion–exclusion to count “at least one matched”, then take it from <Tex>n!</Tex>.
          </p>
        </Callout>
      </Section>

      <Section id="interview-problems" title="Interview problems, end to end" eyebrow="In practice">
        <p>
          Card hands are a classic test. A hand of 5 cards from 52 has no order. There are <Tex>{String.raw`\binom{52}{5} = 2{,}598{,}960`}</Tex>{" "}
          hands. The top of your fraction must ignore order too. Click a row below, then deal.
        </p>
        <PokerLab />
        <Trap
          title="“from 6 men and 4 women, pick a woman first, then any 2 others”"
          wrong="3-person committees with at least one woman: 4 × C(9, 2) = 144."
          right="All committees minus all-men ones: C(10, 3) − C(6, 3) = 120 − 20 = 100."
          why="A committee with two women gets counted twice, once for each woman picked “first”. With three women it gets counted three times."
        />
        <Callout kind="example" title="Repeated letters and seating rules">
          <p>
            MISSISSIPPI has 11 letters: four I, four S, two P and one M. Swapping equal letters changes nothing, so divide:{" "}
            <Tex>{String.raw`\frac{11!}{4!\,4!\,2!} = 34{,}650`}</Tex>.
          </p>
          <p>
            Two friends must sit together in a row of <Tex>n</Tex>. Glue them into one block, giving <Tex>{String.raw`(n-1)!`}</Tex> orders. The block
            can face either way, so <Tex>{String.raw`2\,(n-1)!`}</Tex>.
          </p>
          <p>
            At a round table, turning everyone by one seat gives the same seating. So <Tex>n</Tex> people give <Tex>{String.raw`n!/n = (n-1)!`}</Tex>.
          </p>
        </Callout>
        <p>If unsure, let the computer list a small example:</p>
        <CodeBlock
          title="Check the formulas by listing every case"
          code={`from itertools import combinations, permutations, product, combinations_with_replacement
from math import comb, perm

friends, k = "ABCD", 2
n = len(friends)
print(len(list(permutations(friends, k))), perm(n, k))        # ordered, no repeats
print(len(list(combinations(friends, k))), comb(n, k))        # unordered, no repeats
print(len(list(product(friends, repeat=k))), n**k)            # ordered, repeats
print(len(list(combinations_with_replacement(friends, k))),   # unordered, repeats
      comb(n + k - 1, k))
print(["".join(p) for p in combinations(friends, k)])         # the six pairs

# 3-person committees from 6 men + 4 women with at least one woman
people = ["M"] * 6 + ["W"] * 4
print(sum(any(people[i] == "W" for i in c) for c in combinations(range(10), 3)))`}
          output={`12 12
6 6
16 16
10 10
['AB', 'AC', 'AD', 'BC', 'BD', 'CD']
100`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer before you flip.</p>
        <RecallCards
          cards={[
            { front: "How many ordered picks of k from n, with no repeats?", back: "n! ÷ (n − k)!\nStart at n and multiply downwards, k numbers in all." },
            { front: "How many groups of k from n, order ignored, no repeats?", back: "C(n, k) = n! ÷ (k! × (n − k)!)" },
            { front: "n identical items into k bins. How many ways?", back: "C(n + k − 1, k − 1)\nIf every bin needs at least one: C(n − 1, k − 1)." },
            { front: "Why do you divide by k! for a combination?", back: "The ordered count lists each group of k once for every order of its members, which is k! times." },
            {
              front: "Why take off the overlap when you count “tea or coffee”?",
              back: "People who drink both were counted in tea and again in coffee. Subtracting the overlap once counts them once.",
            },
            {
              front: "Repeats allowed, order ignored: can you divide nᵏ by k!?",
              back: "No. Groups with repeats show up fewer than k! times in the ordered list. Use stars and bars: C(n + k − 1, k).",
            },
            {
              front: "“At least one woman”: can you pick a woman first, then fill the rest?",
              back: "No. Committees with several women get counted several times. Use all committees minus the all-men ones.",
            },
            { front: "4 friends: captain and vice-captain, or just a pair?", back: "Captain and vice: 4 × 3 = 12 ways.\nPair: 12 ÷ 2 = 6 ways." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/conditional-probability", title: "Conditional probability", why: "Count again, but only among the cases where something already happened." },
            { href: "/probability/discrete-distributions", title: "Discrete distributions", why: "C(n, k) counts the ways to get k successes in n tries." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Multiply steps", body: "a ways, then b ways each time, gives a × b. All orders of n different items: n!." },
            {
              title: "Two questions, four formulas",
              body: "Ordered, no repeats: n!/(n−k)!. Ordered, repeats: nᵏ. Unordered, no repeats: C(n,k). Unordered, repeats: C(n+k−1,k).",
            },
            { title: "Divide the repeats away", body: "Count ordered, then divide by how often each result was counted: k! for groups, 4!4!2! for MISSISSIPPI, n for round tables." },
            { title: "Stars and bars", body: "n identical items into k bins: C(n+k−1, k−1). At least one per bin: C(n−1, k−1)." },
            { title: "Overlaps and opposites", body: "“At least one” = total − “none”. For overlapping sets: add singles, subtract pairs, add triples." },
            { title: "Same rule top and bottom", body: "In wanted ÷ total, count both ordered or both unordered. Mixing them is a very common mistake." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How many different arrangements of the letters in MISSISSIPPI are there?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 34,650, because swapping equal letters does not make a new word.
                </p>
                <p>
                  With 11 different letters there would be 11! orders. The four I&apos;s can be swapped in 4! ways, the four S&apos;s in 4!, the two P&apos;s
                  in 2!. So <Tex>{String.raw`11!/(4!\,4!\,2!) = 34{,}650`}</Tex>. This is called the <strong>multinomial coefficient</strong>.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "From 6 men and 4 women, how many 3-person committees have at least one woman? A candidate answers 4·C(9,2) = 144. What's wrong?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it counts some committees more than once; the right answer is 100.
                </p>
                <p>
                  It is <Tex>{String.raw`\binom{10}{3}-\binom{6}{3} = 100`}</Tex>. “Choose a woman, then any two others” makes one woman special. A
                  committee with two women is counted twice, and one with three women three times.
                </p>
                <p>
                  Check: committees with 1, 2, 3 women number 4·15 = 60, 6·6 = 36 and 4. Then 60 + 2·36 + 3·4 = 144, while 60 + 36 + 4 = 100.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What's the probability of being dealt a full house in 5-card poker?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 0.00144, or 1 hand in 694.
                </p>
                <p>
                  A full house is three cards of one rank and two of another. Pick the rank of the three (13) and their suits (
                  <Tex>{String.raw`\binom{4}{3}=4`}</Tex>). Then pick the rank of the pair (12 left) and its suits (<Tex>{String.raw`\binom{4}{2}=6`}</Tex>
                  ). That is 13·4·12·6 = 3,744. Divide by <Tex>{String.raw`\binom{52}{5} = 2{,}598{,}960`}</Tex>.
                </p>
                <p>
                  Order of the two ranks matters here (13 then 12), since the three and the pair play different roles. In two pair the roles are the
                  same, so you use <Tex>{String.raw`\binom{13}{2}`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How many ways can n people sit around a round table if two particular people refuse to sit next to each other?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> count all seatings, then take off the ones where the two sit together.
                </p>
                <p>
                  Seatings that differ only by turning the table are the same, so there are <Tex>{String.raw`(n-1)!`}</Tex>. Glue the two into one block:{" "}
                  <Tex>{String.raw`(n-2)!`}</Tex> circular orders, times 2 for the order inside the block.
                </p>
                <p>
                  Answer, for n at least 3: <Tex>{String.raw`(n-1)! - 2(n-2)! = (n-2)!\,(n-3)`}</Tex>. For n = 5: 24 − 12 = 12.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How many solutions does x₁ + x₂ + x₃ + x₄ = 10 have in non-negative integers? In positive integers?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 286 if zero is allowed, 84 if each must be at least 1.
                </p>
                <p>
                  Stars and bars: 10 stars and 3 bars make 13 symbols, so <Tex>{String.raw`\binom{13}{3} = 286`}</Tex>. For positive integers, give each
                  bin one star first and share the other 6: <Tex>{String.raw`\binom{9}{3} = 84`}</Tex>.
                </p>
                <p>
                  For an upper limit such as <Tex>{String.raw`x_1 \le 3`}</Tex> (with zero allowed), take off the solutions with{" "}
                  <Tex>{String.raw`x_1 \ge 4`}</Tex>. There are <Tex>{String.raw`\binom{9}{3} = 84`}</Tex> of them, giving 286 − 84 = 202. Several limits
                  need inclusion–exclusion.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "n people line up in random order. What is the probability two specific people end up next to each other?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 2/n.
                </p>
                <p>
                  Treat the two as one block: <Tex>{String.raw`2\,(n-1)!`}</Tex> good orders out of <Tex>n!</Tex>, which is <Tex>{String.raw`2/n`}</Tex>.
                </p>
                <p>
                  A quicker check: the two people get a random pair of places. Of the <Tex>{String.raw`\binom{n}{2}`}</Tex> pairs of places,{" "}
                  <Tex>n - 1</Tex> are side by side. And <Tex>{String.raw`(n-1)/\binom{n}{2} = 2/n`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A secretary stuffs n letters into n addressed envelopes at random. What's the probability no letter is in the right envelope, for large n?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 1/e, which is 0.368.
                </p>
                <p>
                  Use inclusion–exclusion on the events “letter i is correct”. Any <Tex>j</Tex> chosen letters can be correct in{" "}
                  <Tex>{String.raw`(n-j)!`}</Tex> ways. So <Tex>{String.raw`P(\text{none}) = \sum_{j=0}^{n} (-1)^j/j!`}</Tex>.
                </p>
                <p>
                  This is the start of the endless sum for <Tex>{String.raw`e^{-1}`}</Tex> (its Taylor series). It closes in very fast: 0.375 at n = 4
                  and 0.3679 by n = 7. Bonus: the average number of correct letters is exactly 1 for every n (by linearity of expectation: averages
                  add).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How many monotone lattice paths go from (0,0) to (n,n) without ever going above the diagonal?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the Catalan number, C(2n, n) ÷ (n + 1).
                </p>
                <p>
                  A path moves only right or up, one grid step at a time. There are <Tex>{String.raw`\binom{2n}{n}`}</Tex> paths in all. A bad path
                  touches the line <Tex>y = x + 1</Tex> at some point.
                </p>
                <p>
                  Take the part before the first touch and flip it across that line. You get a path from (−1, 1) to (n, n), with <Tex>n+1</Tex> right
                  steps and <Tex>n-1</Tex> up steps. Each bad path matches exactly one such path.
                </p>
                <p>
                  So there are <Tex>{String.raw`\binom{2n}{n+1}`}</Tex> bad paths and{" "}
                  <Tex>{String.raw`\binom{2n}{n} - \binom{2n}{n+1} = \frac{1}{n+1}\binom{2n}{n}`}</Tex> good ones. For n = 5 that is 42.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
