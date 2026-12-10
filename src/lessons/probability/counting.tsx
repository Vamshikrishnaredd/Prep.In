import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ArrangementCollapse, CountingGrid, InclusionExclusion, PascalTriangle, PokerLab, StarsAndBars } from "./widgets/counting";

export default function Counting() {
  return (
    <>
      <Lead>
        <p>
          With equally likely outcomes, probability is just counting: favorable outcomes over total outcomes. Interviewers use counting questions
          (committees, card hands, seatings) to see whether you can pick the right model on the spot: does order matter, can things repeat, what is
          being overcounted? By the end you&apos;ll answer those questions on reflex and have four tools for the hard cases: division by symmetry,
          stars and bars, the complement, and inclusion–exclusion.
        </p>
      </Lead>

      <Section id="multiplication" title="Count by building: the multiplication principle" eyebrow="Basics">
        <p>
          If you build an outcome in stages, with <Tex>a</Tex> options at the first stage and <Tex>b</Tex> at the second (no matter what you picked
          first), there are <Tex>a \times b</Tex> outcomes in total. Line up 5 people: 5 choices for the first spot, 4 for the second, and so on, so{" "}
          <Tex>{String.raw`5! = 120`}</Tex> orders. Fill only <Tex>k</Tex> of the slots and you stop the product early:
        </p>
        <Formula
          label="k-permutations: ordered, no repetition"
          tex={String.raw`P(n,k) = n\,(n-1)\cdots(n-k+1) = \frac{n!}{(n-k)!}`}
          where={[
            [String.raw`n`, "distinct items available"],
            [String.raw`k`, "slots to fill, in order"],
          ]}
        />
        <p>
          Often order is irrelevant: a committee of Ann, Bo and Cy is the same committee whichever name you wrote first. The ordered count then lists
          every committee several times, once per ordering of its members. Watch that overcount happen, and get divided away:
        </p>
        <ArrangementCollapse />
        <Formula label="Combinations: unordered, no repetition" tex={String.raw`\binom{n}{k} = \frac{P(n,k)}{k!} = \frac{n!}{k!\,(n-k)!}`}>
          Read it as: count ordered selections, then divide by the <Tex>k!</Tex> orderings of each selection, because each set of <Tex>k</Tex> items was
          counted once per ordering. &quot;Divide by the size of the symmetry&quot; is the single most useful idea in counting.
        </Formula>
        <QuickCheck
          question="A club of 7 people elects a president, a vice-president and a treasurer (three different people). Separately, it forms a 3-person social committee. How many ways for each?"
          options={["210 officer slates and 35 committees", "35 officer slates and 210 committees", "343 officer slates and 35 committees", "210 of each"]}
          answer={0}
          explanation={
            <>
              Officers are ordered roles: 7 × 6 × 5 = 210. A committee is a set, and each set of 3 people was counted 3! = 6 times among the slates:
              210 / 6 = 35. (343 = 7³ would allow one person to hold all three offices.)
            </>
          }
        />
      </Section>

      <Section id="four-cases" title="Two questions decide the formula" eyebrow="Core">
        <p>
          Almost every &quot;choose k from n&quot; problem lands in one of four cells, decided by two questions: <strong>does order matter?</strong> and{" "}
          <strong>can an item be chosen more than once?</strong> Getting this classification right is most of the work; the arithmetic is easy.
        </p>
        <CountingGrid />
        <QuickCheck
          question="You pick 2 fruits from {apple, banana}, repeats allowed, order ignored. A classmate reasons: 'ordered count is 2² = 4, divide by 2! for order, so 2.' How many are there really?"
          options={["2", "3", "4", "1"]}
          answer={1}
          explanation={
            <>
              The outcomes are {"{"}apple, apple{"}"}, {"{"}apple, banana{"}"}, {"{"}banana, banana{"}"}: three. Dividing by k! assumes every unordered
              outcome appears exactly k! times in the ordered list, but &quot;apple, apple&quot; appears only once. With repetition the symmetry is uneven,
              which is why the multiset cell needs a different idea (stars and bars, below) and gives C(2+2−1, 2) = 3.
            </>
          }
        />
      </Section>

      <Section id="pascal" title="Pascal's triangle and binomial identities" eyebrow="Core">
        <p>
          Stack the values of <Tex>{String.raw`\binom{n}{k}`}</Tex> row by row and you get Pascal&apos;s triangle. Every identity in it has a one-line
          &quot;story proof&quot;, and interviewers love those more than algebra:
        </p>
        <Formula
          label="Three identities worth knowing cold"
          tex={String.raw`\binom{n}{k} = \binom{n-1}{k-1} + \binom{n-1}{k}, \qquad \binom{n}{k} = \binom{n}{n-k}, \qquad \sum_{k=0}^{n}\binom{n}{k} = 2^n`}
        >
          Pascal&apos;s rule: single out one item; groups either contain it or don&apos;t. Symmetry: choosing who&apos;s in is the same as choosing who&apos;s
          out. Row sum: each of the <Tex>n</Tex> items is either in or out of a subset, so there are <Tex>2^n</Tex> subsets in all.
        </Formula>
        <PascalTriangle />
        <p>
          The name &quot;binomial coefficient&quot; comes from expanding <Tex>{String.raw`(x+y)^n = \sum_k \binom{n}{k} x^k y^{n-k}`}</Tex>: to get{" "}
          <Tex>{String.raw`x^k y^{n-k}`}</Tex> you pick <Tex>x</Tex> from exactly <Tex>k</Tex> of the <Tex>n</Tex> factors. Set <Tex>x = p</Tex> and{" "}
          <Tex>y = 1 - p</Tex> and the terms become the binomial distribution, which is where this lesson meets the rest of the track.
        </p>
      </Section>

      <Section id="stars-and-bars" title="Stars and bars: identical items into distinct bins" eyebrow="Core">
        <p>
          How many ways can 7 identical cookies go to 3 kids? Equivalently, how many non-negative integer solutions does{" "}
          <Tex>{String.raw`x_1 + x_2 + x_3 = 7`}</Tex> have? Write the cookies as stars and separate the kids&apos; shares with 2 bars:{" "}
          <code>★★|★|★★★★</code> means 2, 1, 4. Every distribution is one such string and vice versa, so count the strings.
        </p>
        <Formula
          label="Stars and bars"
          tex={String.raw`\#\{x_1+\cdots+x_k = n,\ x_i \ge 0\} = \binom{n+k-1}{k-1}, \qquad \#\{\ldots,\ x_i \ge 1\} = \binom{n-1}{k-1}`}
          where={[
            [String.raw`n`, "identical items (stars)"],
            [String.raw`k`, "distinct bins, so k − 1 bars"],
          ]}
        >
          There are <Tex>n + k - 1</Tex> symbols in the string and you choose which <Tex>k - 1</Tex> are bars. For &quot;at least one each&quot;, hand
          out one item per bin first and distribute the remaining <Tex>n - k</Tex> freely.
        </Formula>
        <StarsAndBars />
        <Callout kind="pitfall">
          <p>
            Watch which letter is which. In the multiset cell of the grid, &quot;choose k items from n types with repetition&quot; puts{" "}
            <strong>k stars into n bins</strong>, giving <Tex>{String.raw`\binom{n+k-1}{k}`}</Tex>. Same formula as above with the roles of the
            letters swapped. Always ask: what is identical (the stars) and what is distinct (the bins)?
          </p>
        </Callout>
        <QuickCheck
          question="A shop sells 4 kinds of donuts. How many different boxes of 6 donuts can you buy (a box is described by how many of each kind it holds)?"
          options={["4⁶ = 4,096", "C(9,3) = 84", "C(10,4) = 210", "6⁴ = 1,296"]}
          answer={1}
          explanation={
            <>
              The 6 donuts are the identical stars, the 4 kinds are bins, so 3 bars: choose 3 bar positions among 9 symbols, C(9,3) = 84. 4⁶ would
              count ordered sequences of donuts, treating &quot;glazed then jam&quot; and &quot;jam then glazed&quot; as different boxes.
            </>
          }
        />
      </Section>

      <Section id="inclusion-exclusion" title="Inclusion–exclusion" eyebrow="Advanced">
        <p>
          To count a union, adding the sizes overcounts anything in an overlap. Subtracting the pairwise overlaps fixes the pairs but over-corrects
          the triple overlap, so you add it back. The signs alternate with the number of sets intersected:
        </p>
        <Formula
          label="Inclusion–exclusion for three sets"
          tex={String.raw`|A\cup B\cup C| = |A|+|B|+|C| - |A\cap B| - |A\cap C| - |B\cap C| + |A\cap B\cap C|`}
        >
          In general, add all single sets, subtract all pairs, add all triples, and so on. An element in exactly <Tex>m</Tex> of the sets is counted{" "}
          <Tex>{String.raw`\binom{m}{1}-\binom{m}{2}+\cdots \pm \binom{m}{m} = 1`}</Tex> time, which is the whole proof.
        </Formula>
        <InclusionExclusion />
        <Callout kind="tip" title="The complement is inclusion–exclusion's lazy cousin">
          <p>
            &quot;At least one&quot; is almost always easier as 1 minus &quot;none&quot;. The probability that at least one of 4 dice shows a six is{" "}
            <Tex>{String.raw`1 - (5/6)^4 \approx 0.518`}</Tex>, not <Tex>{String.raw`4 \times 1/6`}</Tex>. Reach for inclusion–exclusion when
            &quot;none&quot; is itself hard to count.
          </p>
        </Callout>
        <SubHeading>Worked example: derangements</SubHeading>
        <p>
          <Tex>n</Tex> people drop their hats in a pile and each grabs one at random. What&apos;s the chance nobody gets their own hat? Let{" "}
          <Tex>{String.raw`A_i`}</Tex> be &quot;person <Tex>i</Tex> gets their own hat&quot;. Any <Tex>j</Tex> specific people matching leaves{" "}
          <Tex>{String.raw`(n-j)!`}</Tex> permutations, and there are <Tex>{String.raw`\binom{n}{j}`}</Tex> ways to pick them, so
        </p>
        <Formula
          label="Derangements"
          tex={String.raw`D_n = n!\sum_{j=0}^{n}\frac{(-1)^j}{j!}, \qquad \frac{D_n}{n!} \to e^{-1} \approx 0.368`}
        >
          For 4 people: <Tex>{String.raw`D_4 = 24\,(1 - 1 + \tfrac12 - \tfrac16 + \tfrac1{24}) = 9`}</Tex>, so the chance is 9/24 = 0.375. Remarkably,
          the answer barely depends on <Tex>n</Tex> once <Tex>{String.raw`n \ge 4`}</Tex>.
        </Formula>
      </Section>

      <Section id="interview-problems" title="Interview problems, end to end" eyebrow="In practice">
        <p>
          Card hands are the classic test of whether you count unordered outcomes consistently. The denominator is{" "}
          <Tex>{String.raw`\binom{52}{5} = 2{,}598{,}960`}</Tex> unordered hands, so the numerator must count unordered hands too.
        </p>
        <PokerLab />
        <Callout kind="example" title="Committees with a constraint">
          <p>
            From 6 men and 4 women, how many 3-person committees include at least one woman? Complement: all committees minus all-men committees,{" "}
            <Tex>{String.raw`\binom{10}{3} - \binom{6}{3} = 120 - 20 = 100`}</Tex>. The tempting &quot;pick a woman, then any 2 others&quot;,{" "}
            <Tex>{String.raw`4 \cdot \binom{9}{2} = 144`}</Tex>, counts a committee with two women twice (once per choice of &quot;the&quot; woman).
          </p>
        </Callout>
        <Callout kind="example" title="Repeated letters and seating constraints">
          <p>
            Arrangements of MISSISSIPPI: 11 letters with I×4, S×4, P×2, so divide by the orderings within each group:{" "}
            <Tex>{String.raw`\frac{11!}{4!\,4!\,2!} = 34{,}650`}</Tex>. Two friends must sit together in a row of <Tex>n</Tex>: glue them into one block
            (<Tex>{String.raw`(n-1)!`}</Tex> arrangements) that can face either way (×2), so <Tex>{String.raw`2\,(n-1)!`}</Tex>. Around a round table,
            rotations are the same seating, so <Tex>n</Tex> people give <Tex>{String.raw`n!/n = (n-1)!`}</Tex>.
          </p>
        </Callout>
        <p>When in doubt, brute-force a small case in code and check your formula against it:</p>
        <CodeBlock
          title="Verify counting formulas by enumeration"
          code={`from itertools import combinations, permutations, product, combinations_with_replacement
from math import comb, perm

n, k = 5, 3
print(len(list(permutations(range(n), k))), perm(n, k))       # ordered, no repeats
print(len(list(combinations(range(n), k))), comb(n, k))       # unordered, no repeats
print(len(list(product(range(n), repeat=k))), n**k)           # ordered, repeats
print(len(list(combinations_with_replacement(range(n), k))),  # unordered, repeats
      comb(n + k - 1, k))

# 3-person committees from 6 men + 4 women with at least one woman
people = ["M"] * 6 + ["W"] * 4
print(sum(any(people[i] == "W" for i in c) for c in combinations(range(10), 3)))`}
          output={`60 60
10 10
125 125
35 35
100`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Multiply stages", body: "Independent stages multiply: a ways then b ways gives a·b. Arrange n distinct items: n!." },
            {
              title: "Two questions, four formulas",
              body: "Ordered & no repeats: n!/(n−k)!. Ordered & repeats: nᵏ. Unordered & no repeats: C(n,k). Unordered & repeats: C(n+k−1,k).",
            },
            { title: "Divide by the symmetry", body: "Count ordered, then divide by how many times each outcome was counted: k! for sets, 4!4!2! for MISSISSIPPI, n for rotations." },
            { title: "Stars and bars", body: "n identical items into k bins: C(n+k−1, k−1). At least one per bin: C(n−1, k−1)." },
            { title: "Complement, then inclusion–exclusion", body: "'At least one' = total − 'none'. For unions, alternate signs: +singles − pairs + triples …" },
            { title: "Same model top and bottom", body: "In favorable/total, count both ordered or both unordered. Mixing them is the #1 source of wrong answers." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How many distinct arrangements of the letters in MISSISSIPPI are there?",
            a: (
              <p>
                If all 11 letters were distinct there would be 11! orders. Swapping the four I&apos;s among themselves changes nothing, and likewise the
                four S&apos;s and two P&apos;s, so each distinct word was counted 4!·4!·2! times: <Tex>{String.raw`11!/(4!\,4!\,2!) = 34{,}650`}</Tex>. This is
                the multinomial coefficient.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "From 6 men and 4 women, how many 3-person committees have at least one woman? A candidate answers 4·C(9,2) = 144. What's wrong?",
            a: (
              <p>
                The right answer is <Tex>{String.raw`\binom{10}{3}-\binom{6}{3} = 100`}</Tex>. &quot;Choose a woman, then any two others&quot; designates
                one woman as special, so a committee with two women is counted twice and one with three women three times. Check: committees with
                exactly 1, 2, 3 women number 4·15 = 60, 6·6 = 36 and 4; 60 + 2·36 + 3·4 = 144, while 60 + 36 + 4 = 100.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What's the probability of being dealt a full house in 5-card poker?",
            a: (
              <p>
                Choose the rank of the triple (13) and its suits (<Tex>{String.raw`\binom{4}{3}=4`}</Tex>), then the rank of the pair (12 remaining) and its
                suits (<Tex>{String.raw`\binom{4}{2}=6`}</Tex>): 13·4·12·6 = 3,744. Divide by <Tex>{String.raw`\binom{52}{5} = 2{,}598{,}960`}</Tex>:{" "}
                ≈ 0.00144, about 1 in 694. Ordering the two ranks (13 then 12) is correct here because the triple and the pair play different roles;
                for two pair the roles are symmetric, so you use <Tex>{String.raw`\binom{13}{2}`}</Tex> instead.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How many ways can n people sit around a round table if two particular people refuse to sit next to each other?",
            a: (
              <p>
                Round-table seatings are counted up to rotation: <Tex>{String.raw`(n-1)!`}</Tex>. Seatings with the two together: glue them into a block,
                giving <Tex>{String.raw`(n-2)!`}</Tex> circular arrangements of <Tex>n-1</Tex> units, times 2 for the order inside the block. Answer:{" "}
                <Tex>{String.raw`(n-1)! - 2(n-2)! = (n-2)!\,(n-3)`}</Tex>. For <Tex>n = 5</Tex>: 24 − 12 = 12.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How many solutions does x₁ + x₂ + x₃ + x₄ = 10 have in non-negative integers? In positive integers?",
            a: (
              <p>
                Stars and bars: 10 stars, 3 bars, 13 symbols, so <Tex>{String.raw`\binom{13}{3} = 286`}</Tex>. For positive integers, pre-place one star in
                each bin and distribute the other 6: <Tex>{String.raw`\binom{9}{3} = 84`}</Tex>. Upper bounds (say <Tex>{String.raw`x_1 \le 3`}</Tex>) are
                handled by complement plus inclusion–exclusion: subtract solutions with <Tex>{String.raw`x_1 \ge 4`}</Tex>, i.e.{" "}
                <Tex>{String.raw`\binom{9}{3}`}</Tex>, giving 286 − 84 = 202.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "n people line up in random order. What is the probability two specific people end up next to each other?",
            a: (
              <p>
                Favorable orders: treat the pair as a block, <Tex>{String.raw`2\,(n-1)!`}</Tex>. Total: <Tex>n!</Tex>. Probability <Tex>{String.raw`2/n`}</Tex>.
                Sanity check with a quicker argument: there are <Tex>n - 1</Tex> adjacent pairs of positions out of <Tex>{String.raw`\binom{n}{2}`}</Tex>{" "}
                pairs, and the two people occupy a uniformly random pair: <Tex>{String.raw`(n-1)/\binom{n}{2} = 2/n`}</Tex>.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A secretary stuffs n letters into n addressed envelopes at random. What's the probability no letter is in the right envelope, for large n?",
            a: (
              <p>
                Inclusion–exclusion over the events &quot;letter i is correct&quot;: any <Tex>j</Tex> fixed letters can be correct in{" "}
                <Tex>{String.raw`(n-j)!`}</Tex> ways, so <Tex>{String.raw`P(\text{none}) = \sum_{j=0}^{n} (-1)^j/j!`}</Tex>, the Taylor series of{" "}
                <Tex>{String.raw`e^{-1}`}</Tex> truncated. It converges extremely fast: already 0.375 at n = 4 and 0.3679 by n = 7. Bonus: the expected
                number of correct letters is exactly 1 for every n (linearity of expectation).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How many monotone lattice paths go from (0,0) to (n,n) without ever going above the diagonal?",
            a: (
              <p>
                All paths: <Tex>{String.raw`\binom{2n}{n}`}</Tex>. A bad path first touches the line <Tex>y = x + 1</Tex>; reflect its part before that touch
                across the line and you get a path from (−1, 1) to (n, n), with <Tex>n+1</Tex> right-steps and <Tex>n-1</Tex> up-steps. That reflection is a
                bijection, so there are <Tex>{String.raw`\binom{2n}{n+1}`}</Tex> bad paths and{" "}
                <Tex>{String.raw`\binom{2n}{n} - \binom{2n}{n+1} = \frac{1}{n+1}\binom{2n}{n}`}</Tex> good ones, the Catalan numbers (42 for n = 5).
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
