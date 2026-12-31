import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { MakeYourGuess } from "./widgets/_shared-b";
import { BreakTheStick, MonteCarloSquare, VariantLab, VivianiProof } from "./widgets/broken-stick";

/** A 10 cm stick (1 cm = 20 units), first break at 3, good places for the second break from 5 to 8. */
function GoodZonePicture() {
  return (
    <svg
      viewBox="0 0 240 104"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A 10 cm stick broken first at 3 cm. A triangle is possible only if the second break falls between 5 and 8 cm."
    >
      <line x1={20} y1={50} x2={220} y2={50} stroke="#a1a1aa" strokeWidth={10} />
      <line x1={120} y1={50} x2={180} y2={50} stroke="#16a34a" strokeWidth={10} />
      <line x1={80} y1={34} x2={80} y2={62} stroke="#18181b" strokeWidth={3} />
      <text x={80} y={26} fontSize={11} textAnchor="middle" fill="#18181b">
        first break
      </text>
      <text x={20} y={76} fontSize={10} textAnchor="middle" fill="#52525b">
        0
      </text>
      <text x={80} y={76} fontSize={10} textAnchor="middle" fill="#52525b">
        3
      </text>
      <text x={120} y={76} fontSize={10} textAnchor="middle" fill="#52525b">
        5
      </text>
      <text x={180} y={76} fontSize={10} textAnchor="middle" fill="#52525b">
        8
      </text>
      <text x={220} y={76} fontSize={10} textAnchor="middle" fill="#52525b">
        10
      </text>
      <text x={150} y={96} fontSize={11} textAnchor="middle" fill="#15803d">
        good second breaks
      </text>
    </svg>
  );
}

export default function BrokenStick() {
  return (
    <>
      <Lead>
        <p>
          You break a stick at two random places, so you get three pieces. Each place on the stick is equally likely for each break. The second
          break does not care where the first one is.
        </p>
        <p>Can you join the three pieces, end to end, into a triangle? What is the chance of that?</p>
      </Lead>

      <BigIdea
        hook="A triangle needs every piece to be shorter than half the stick. So mark where the breaks may land, and measure how much room that is."
        because="A piece of half the stick or more is at least as long as the other two together. They cannot meet above it."
      >
        <GoodZonePicture />
      </BigIdea>

      <Section id="by-hand" title="A 10 cm stick, first break known" eyebrow="Start here">
        <p>
          Take a 10 cm stick. Three pieces make a triangle only if every piece is shorter than 5 cm. The two short ones must be able to reach each
          other. Pieces of 3, 3 and 4 cm work. Pieces of 3, 6 and 1 cm do not, because 3 + 1 is less than 6.
        </p>
        <QuickCheck
          kind="predict"
          question="You make the first break at 3 cm. Then the second break lands anywhere on the 10 cm stick, each place equally likely. What is the chance of a triangle?"
          options={["70%", "50%", "30%", "0%: the 7 cm side is too long"]}
          answer={2}
          explanation="30%. The second break must cut the 7 cm side so that both new pieces are shorter than 5 cm. That happens between 5 cm and 8 cm, which is 3 cm of the 10."
        />
        <p>Check the two edges of that zone:</p>
        <ul>
          <li>Second break at 5: the pieces are 3, 2, 5. The 5 is not shorter than 5, so it fails.</li>
          <li>Second break at 8: the pieces are 3, 5, 2. It fails again.</li>
        </ul>
        <p>Now move the first break and count the good room in the same way:</p>
        <CompareTable
          head={["First break", "Good second", "Chance"]}
          rows={[
            ["1 cm", "5 to 6 cm", "10%"],
            ["2 cm", "5 to 7 cm", "20%"],
            ["3 cm", "5 to 8 cm", "30%"],
            ["4 cm", "5 to 9 cm", "40%"],
          ]}
          caption="From the other end it is the same: 9 cm is like 1 cm, 8 cm like 2 cm, and so on."
        />
        <p>
          So a first break nearer the middle is better. Exactly at 5 cm is the one exception: a 5 cm piece always fails. In the real puzzle the
          first break is random too. You will need the average over all first breaks.
        </p>
        <p>The next code counts the same thing. It tries 100 places for the second break, spread evenly.</p>
        <CodeBlock
          title="Count the good second breaks"
          code={`for first in [1, 2, 3, 4]:
    good = 0
    for k in range(100):              # k runs 0, 1, ..., 99
        second = (k + 0.5) / 10       # 0.05 cm up to 9.95 cm
        a, b = sorted([first, second])
        pieces = [a, b - a, 10 - b]
        if max(pieces) < 5:           # longest under half
            good += 1
    print(first, good, "of 100")`}
          output={`1 10 of 100
2 20 of 100
3 30 of 100
4 40 of 100`}
        />
        <p>
          <strong>In words:</strong> for the first break at 3, <code>sorted</code> puts the two breaks in order. <code>max</code> picks the longest
          piece. 30 of the 100 places pass.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Every piece shorter than half", "triangle inequality"],
            ["Every place equally likely", "uniform"],
            ["2nd break ignores the 1st", "independent"],
            ["Chance when break 1 is known", "conditional probability"],
          ]}
        />
      </Section>

      <Section id="the-puzzle" title="The puzzle" eyebrow="Basics">
        <p>
          Now both breaks are random. Call the length of the stick 1, so “half” means 1/2. Guess the chance before you read on.
        </p>
        <MakeYourGuess
          question="Two random breaks. What is the chance that the three pieces form a triangle?"
          min={0}
          max={1}
          step={0.01}
          initial={0.5}
          answer={0.25}
          format="pct"
          tolerance={0.02}
          typical={<>Many people guess 1/2 or 1/3.</>}
          reveal={
            <>
              <strong>Exactly 1/4.</strong> It fails three times as often as it works. Below you will see the 1/4 in several ways.
            </>
          }
        />
        <p>
          It is the 10 cm trick, only bigger. With the first break known, the chance was its distance to the nearer end, out of 10. That distance is
          anything from 0 to 5 cm, all equally likely. Its average is 2.5 cm, and 2.5 out of 10 is 1/4.
        </p>
        <p>
          The rule for any three lengths is this: each side must be shorter than the other two together. This is the{" "}
          <strong>triangle inequality</strong>. Our pieces a, b and c add up to 1. So “a is shorter than b + c” means “a is shorter than 1 − a”,
          which means a is under 1/2.
        </p>
        <Formula
          label="The whole condition"
          tex={String.raw`a < b + c,\;\; b < a + c,\;\; c < a + b \quad\Longleftrightarrow\quad \max(a, b, c) < \tfrac12 \qquad (a+b+c=1)`}
          where={[
            [String.raw`a, b, c`, "the three piece lengths"],
            [String.raw`\max`, "the largest of them"],
            [String.raw`\Longleftrightarrow`, "both sides say the same thing"],
          ]}
        >
          <strong>In words:</strong> each side is shorter than the other two together. That means the longest piece is shorter than half. Pieces 0.3, 0.3, 0.4 pass. Pieces 0.3, 0.6, 0.1 fail.
        </Formula>
        <p>
          In the figure, drag the two break points and watch the pieces try to meet. The square next to the stick shows both breaks as one dot.
        </p>
        <BreakTheStick />
      </Section>

      <Section id="simulate" title="Throw ten thousand sticks" eyebrow="See it">
        <p>
          Call the first break X and the second break Y. Each pair (X, Y) is one point in a square with side 1. Every point of the square is equally
          likely. So the chance is the share of the square&apos;s area where a triangle forms.
        </p>
        <p>
          Before we measure that area, let the computer try many sticks. This is a <strong>simulation</strong>. Press +10,000 and watch where the
          green dots land.
        </p>
        <MonteCarloSquare />
        <p>The next code tries a million sticks twice: with two random breaks, and by breaking the longer piece again.</p>
        <CodeBlock
          title="A million sticks at once"
          code={`import numpy as np
rng = np.random.default_rng(0)
u, v = rng.random((2, 1_000_000))
lo, hi = np.minimum(u, v), np.maximum(u, v)
pieces = np.stack([lo, hi - lo, 1 - hi])
print((pieces.max(axis=0) < 0.5).mean())            # two random breaks

x = rng.random(1_000_000)
L = np.maximum(x, 1 - x)                             # break the longer piece again
y = rng.random(1_000_000) * L
print(((y < 0.5) & (L - y < 0.5)).mean(), 2 * np.log(2) - 1)`}
          highlightLines={[6]}
          output={`0.24984
0.38694 0.3862943611198906`}
        />
        <p>
          <strong>In words:</strong> <code>rng</code> makes random numbers from 0 to 1, and the seed 0 repeats them. <code>lo</code> and{" "}
          <code>hi</code> are the two breaks in order. <code>max(axis=0)</code> takes the longest piece of each stick. The{" "}
          <code>.mean()</code> of True and False is the share of True: 0.24984, close to 1/4. The second share, 0.38694, matches a formula you will
          meet under Variants.
        </p>
      </Section>

      <Section id="proof" title="Three proofs of 1/4" eyebrow="The math">
        <p>
          <strong>Proof 1: area in the square.</strong> Say X is the smaller break. The pieces are X, Y − X and 1 − Y. All three are under 1/2 when{" "}
          <Tex>{String.raw`X < \tfrac12`}</Tex>, <Tex>{String.raw`Y > \tfrac12`}</Tex> and <Tex>{String.raw`Y - X < \tfrac12`}</Tex>.
        </p>
        <p>
          Those points make a small triangle with corners (0, ½), (½, ½) and (½, 1). Its area is 1/8. When Y is the smaller break, you get its mirror
          image, another 1/8.
        </p>
        <Formula
          label="Chance as an area"
          tex={String.raw`P(\text{triangle}) = \frac{\text{area of valid region}}{\text{area of square}} = \frac{\tfrac18 + \tfrac18}{1} = \frac14`}
          where={[[String.raw`P(\ldots)`, "the chance of what is inside the brackets"]]}
        >
          <strong>In words:</strong> the valid (good) region is two triangles of 1/8 each. The square has area 1.
        </Formula>
        <p>
          This method is called <strong>geometric probability</strong>: turn each try into a point, and the chance into an area.
        </p>
        <p>
          <strong>Proof 2: one triangle with equal sides.</strong> The square shows each stick twice, as (X, Y) and as (Y, X). We can draw the three
          lengths themselves instead. Take a triangle with equal sides and height 1. From any point inside, the distances to the three sides add up
          to 1. This fact is <strong>Viviani&apos;s theorem</strong>. So each point is one broken stick. Drag the point and watch the three lengths.
        </p>
        <VivianiProof />
        <Callout kind="tip" title="Proof 3: the 30-second interview version">
          <p>
            Only one piece can be more than half. So “the left piece is too long”, “the middle is” and “the right is” never happen together. The left
            piece is too long only if both breaks land in the right half: 1/2 × 1/2 = 1/4. Each piece has the same chance. So{" "}
            <Tex>{String.raw`P(\text{no triangle}) = 3 \times \tfrac14 = \tfrac34`}</Tex>, and <Tex>{String.raw`P(\text{triangle}) = \tfrac14`}</Tex>.
            The same idea works for more pieces.
          </p>
        </Callout>
      </Section>

      <Section id="variants" title="Variants: change how you break it" eyebrow="Advanced">
        <p>
          A common follow-up changes the method. Break the stick once. Then pick one of the two pieces and break that. It sounds like two random
          breaks. But the second break can now land only inside one piece.
        </p>
        <QuickCheck
          kind="predict"
          question="You break the stick at a random place. Then you break the right-hand piece at a random place. Compared with two random breaks, the chance of a triangle is…"
          options={["The same, 1/4", "Lower, about 0.19", "Higher, about 0.39", "Exactly 1/2"]}
          answer={1}
          explanation={
            <>
              Lower. Half the time the right piece is the shorter one. Then the longer piece stays whole, at 1/2 or more, and no triangle is possible.
              In all the chance is <Tex>{String.raw`\ln 2 - \tfrac12 \approx 0.193`}</Tex>, where ln is the natural logarithm (ln 2 ≈ 0.693).
            </>
          }
        />
        <p>Press Run 50,000 and compare the four bars with their black ticks.</p>
        <VariantLab />
        <p>
          Now break the <em>longer</em> piece each time. Call its length L. It is anywhere from 1/2 to 1, all equally likely. The other piece, 1 − L,
          is already short enough.
        </p>
        <p>
          Break L at distance Y. You need both Y and L − Y under 1/2. So Y must be between L − ½ and ½. That zone is 1 − L long, out of L. For L =
          0.7 the chance is 0.3 ÷ 0.7 ≈ 0.43.
        </p>
        <p>
          Then average this over every L. The sign <Tex>{String.raw`\int`}</Tex> (an <strong>integral</strong>) does that adding up.
        </p>
        <Formula
          label="Breaking a piece again"
          tex={String.raw`P_{\text{longer}} = \int_{1/2}^{1} \frac{1-L}{L}\cdot 2\,dL = 2\ln 2 - 1 \approx 0.386`}
          where={[
            [String.raw`L`, "the length of the longer piece"],
            [String.raw`\tfrac{1-L}{L}`, "the chance once L is known"],
            [String.raw`2`, "L lives in a range only 1/2 wide, so it gets weight 2"],
            [String.raw`dL`, "one tiny step of L"],
          ]}
        >
          <strong>In words:</strong> average (1 − L) ÷ L over all L from 1/2 to 1. The average is about 0.386.
        </Formula>
        <p>Now let a coin choose the piece. Half the time you pick the short one and always fail.</p>
        <Formula
          label="A coin picks the piece"
          tex={String.raw`P_{\text{random piece}} = \tfrac12\,(2\ln 2 - 1) = \ln 2 - \tfrac12 \approx 0.193`}
        >
          <strong>In words:</strong> half of 0.386 is 0.193.
        </Formula>
        <p>
          More answers are below. An <strong>acute</strong> triangle has all angles under 90°; an <strong>obtuse</strong> one has an angle over 90°.
          An <strong>n-gon</strong> is a shape with n sides. <strong>Expected</strong> means the average over very many sticks.
        </p>
        <CompareTable
          head={["Procedure / question", "Answer", "Value"]}
          rows={[
            ["Two independent random breaks", "1/4", "0.250"],
            ["Break, then break a randomly chosen piece", "ln 2 − 1/2", "0.193"],
            ["Break, then break the longer piece", "2 ln 2 − 1", "0.386"],
            ["Two random breaks, triangle is acute", "3 ln 2 − 2", "0.079"],
            ["Two random breaks, triangle is obtuse", "9/4 − 3 ln 2", "0.171"],
            ["n − 1 random breaks, pieces form an n-gon", "1 − n/2ⁿ⁻¹", "1/4, 1/2, 11/16, …"],
            ["Expected longest / middle / shortest piece", "11/18, 5/18, 1/9", "0.611, 0.278, 0.111"],
          ]}
          caption="The values agree with simulations of millions of sticks."
        />
      </Section>

      <Section id="under-pressure" title="Talking through it under pressure" eyebrow="In practice">
        <StepsList
          items={[
            { title: "Ask how the stick is broken", body: "Two random points? Or break, then break a piece? Which piece? The answer depends on it." },
            { title: "Say the triangle rule aloud", body: "The pieces add up to 1, so every piece must be under 1/2." },
            { title: "Choose a picture where all points are equally likely", body: "Two random breaks are one random point in a square." },
            { title: "Measure the good area", body: "Shade two triangles of 1/8 each: 1/4." },
            { title: "Or use the one-long-piece shortcut", body: "Only one piece can be too long, each with chance 1/4. So 1 − 3/4." },
            { title: "Check an extreme case", body: "A break at 0.1 leaves only a 10% chance. A break near an end leaves almost none." },
          ]}
        />
        <Trap
          title="“break again is the same as two random breaks”"
          wrong="Break once, then break one piece. That is still two random points, so the answer is 1/4."
          right="The second point lies inside one piece. Longer piece: about 0.386. A coin picks the piece: about 0.193."
          why="Before you compute, ask where each break may land under this method."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "When do three pieces of a stick of length 1 form a triangle?", back: "When every piece is shorter than 1/2." },
            { front: "Two random breaks: chance of a triangle?", back: "1/4. Each piece is too long with chance 1/4, so 1 − 3 × 1/4." },
            { front: "n − 1 random breaks: chance the n pieces form a shape with n sides?", back: "1 − n/2ⁿ⁻¹. For n = 4 that is 1/2." },
            { front: "Why can the “too long” chances be added?", back: "Two pieces cannot both be more than half the stick, so the cases do not happen together (ties have chance 0)." },
            { front: "Why is break-again with a coin so low?", back: "Half the time the coin picks the short piece. The long piece stays whole, so it always fails." },
            { front: "Is break, then break the longer piece, still 1/4?", back: "No. It is 2 ln 2 − 1 ≈ 0.386, because the second break is not anywhere on the stick." },
            { front: "When the pieces do form a triangle, is it usually acute?", back: "No. Acute has chance 3 ln 2 − 2 ≈ 0.079, less than a third of the 0.25 that are triangles." },
            { front: "10 cm stick, first break at 3 cm: chance of a triangle?", back: "30%. The second break must land between 5 and 8 cm." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/conditional-probability", title: "Conditional probability", why: "Fix one break first, then average over it." },
            { href: "/probability/continuous-distributions", title: "Continuous distributions", why: "Random points on a line, and areas as chances." },
            { href: "/puzzles/monty-hall", title: "Monty Hall", why: "Again the method of choosing changes the answer." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Condition", body: "Pieces adding to 1 form a triangle exactly when every piece is under 1/2." },
            { title: "Answer", body: "1/4: two triangles of area 1/8 in the square of break points." },
            { title: "Shortcut", body: "Only one piece can be too long, each with chance 1/4: 1 − 3 × 1/4." },
            { title: "Equal-sided triangle", body: "Each point is one stick (a, b, c), all equally likely. The middle quarter works." },
            { title: "Break again", body: "Longer piece: 2 ln 2 − 1 ≈ 0.386. Random piece: ln 2 − 1/2 ≈ 0.193." },
            { title: "n pieces", body: "A shape with n sides has chance 1 − n/2ⁿ⁻¹. It nears 1 as n grows." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is 'every piece shorter than 1/2' the right condition?",
            a: (
              <p>
                <strong>In short:</strong> a piece of half or more cannot be bridged by the rest. Three lengths form a triangle exactly when each is less
                than the sum of the other two. With a + b + c = 1, the rule a &lt; b + c becomes a &lt; 1 − a, so a &lt; 1/2. The same holds for b and
                c. A piece of exactly 1/2 gives a flat triangle, which has chance 0 anyway.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Give the fastest proof that the answer is 1/4.",
            a: (
              <p>
                <strong>In short:</strong> each of the three pieces is too long with chance 1/4. At most one piece can be 1/2 or more (ties have chance
                0), so these failures do not overlap. The left piece is too long exactly when both breaks fall in the right half: (1/2)² = 1/4. All
                three pieces have the same chance. So P(fail) = 3/4 and P(triangle) = 1/4.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Break the stick at one random point, then break the longer piece at a random point. Probability of a triangle?",
            a: (
              <p>
                <strong>In short:</strong> about 0.386. Let L be the longer piece, equally likely anywhere from 1/2 to 1. The short piece 1 − L is
                fine. Break L at distance Y. It works when Y &lt; 1/2 and L − Y &lt; 1/2, a zone of length 1 − L. So the chance is (1 − L)/L. Average it
                with weight 2:{" "}
                <Tex>{String.raw`2\int_{1/2}^{1}\frac{1-L}{L}\,dL = 2\ln 2 - 1 \approx 0.386`}</Tex>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Same, but you break one of the two pieces chosen by a fair coin.",
            a: (
              <p>
                <strong>In short:</strong> about 0.193, less than 1/4. Half the time you break the shorter piece. The longer one stays whole, so you
                fail. The other half you break the longer piece and succeed with chance 2 ln 2 − 1. The total is{" "}
                <Tex>{String.raw`\ln 2 - \tfrac12 \approx 0.193`}</Tex>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Break the stick at n − 1 random points. What's the probability the n pieces form a polygon?",
            a: (
              <p>
                <strong>In short:</strong> 1 − n/2ⁿ⁻¹. A polygon (a closed shape with straight sides) exists when no piece is 1/2 or more. The first
                piece is that long when all n − 1 breaks fall in the right half: chance (1/2)ⁿ⁻¹. Every piece has the same chance, and only one can be
                too long. So <Tex>{String.raw`P = 1 - \frac{n}{2^{n-1}}`}</Tex>: 1/4 for n = 3, 1/2 for n = 4, 11/16 for n = 5.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the expected length of the longest piece? The shortest?",
            a: (
              <p>
                <strong>In short:</strong> on average 11/18 for the longest and 1/9 for the shortest. All three pieces are longer than t with chance
                (1 − 3t)², for t under 1/3. (Set aside t for each piece, and both breaks must land in the 1 − 3t that is left.) Adding up these chances
                gives the average shortest piece, written E[min]:{" "}
                <Tex>{String.raw`E[\min] = \int_0^{1/3} (1-3t)^2\,dt = \tfrac19`}</Tex>. A general rule: with n pieces, the k-th largest averages{" "}
                <Tex>{String.raw`\frac1n\sum_{i=k}^{n}\frac1i`}</Tex>, where Σ means add up. So the longest of 3 is (1/3)(1 + 1/2 + 1/3) = 11/18 ≈
                0.611, and the middle one is 5/18.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the probability the pieces form an acute triangle?",
            a: (
              <p>
                <strong>In short:</strong> about 0.079. The triangle is obtuse opposite its longest side c when{" "}
                <Tex>{String.raw`c^2 > a^2 + b^2`}</Tex>. Put c = 1 − a − b. You get the region{" "}
                <Tex>{String.raw`b < \frac{1-2a}{2-2a}`}</Tex>, under a curve inside the middle triangle. Integrating, for all three choices of longest
                side, gives P(obtuse) = 9/4 − 3 ln 2 ≈ 0.171. So P(acute) = 1/4 − 0.171 = 3 ln 2 − 2 ≈ 0.079. Fewer than a third of your triangles are
                acute.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
