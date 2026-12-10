import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { MakeYourGuess } from "./widgets/_shared-b";
import { BreakTheStick, MonteCarloSquare, VariantLab, VivianiProof } from "./widgets/broken-stick";

export default function BrokenStick() {
  return (
    <>
      <Lead>
        <p>
          &quot;Break a stick at two random points: what&apos;s the chance the pieces form a triangle?&quot; is the gateway to{" "}
          <strong>geometric probability</strong>: turn the randomness into a point in a shape, turn the event into a region, and the answer is an area
          ratio. Interviewers use it to see whether you can set up a sample space cleanly, and then they change the breaking procedure to see whether you
          notice that the sample space changed too.
        </p>
      </Lead>

      <Section id="the-puzzle" title="The puzzle" eyebrow="Basics">
        <p>
          Take a stick of length 1. Choose two points independently and uniformly along it and break the stick at both. What is the probability that the
          three pieces can be arranged into a triangle?
        </p>
        <MakeYourGuess
          question="Two uniform random breaks. What's the probability the three pieces form a triangle?"
          min={0}
          max={1}
          step={0.01}
          initial={0.5}
          answer={0.25}
          format="pct"
          tolerance={0.02}
          typical={<>Most people guess 1/2 or 1/3.</>}
          reveal={
            <>
              <strong>Exactly 1/4.</strong> The pieces fail whenever one of them is at least half the stick, and that happens three times as often as it
              doesn&apos;t. You&apos;ll see the 1/4 appear as an area in two different pictures.
            </>
          }
        />
        <p>
          First, when do three lengths make a triangle? The triangle inequality says each side must be shorter than the other two combined. Here the
          pieces sum to 1, so &quot;a &lt; b + c&quot; is the same as &quot;a &lt; 1 − a&quot;, i.e. a &lt; 1/2:
        </p>
        <Formula
          label="The whole condition"
          tex={String.raw`a < b + c,\;\; b < a + c,\;\; c < a + b \quad\Longleftrightarrow\quad \max(a, b, c) < \tfrac12 \qquad (a+b+c=1)`}
        >
          A piece of length ≥ 1/2 is at least as long as the other two together, so they can&apos;t meet across it. Every other configuration works.
        </Formula>
        <BreakTheStick />
      </Section>

      <Section id="simulate" title="Throw ten thousand sticks" eyebrow="See it">
        <p>
          A break-point pair (X, Y) is a point in the unit square, and uniform breaks mean a uniform point. So the probability is just the fraction of the
          square&apos;s area where the pieces form a triangle. Before computing that area, let a simulation estimate it:
        </p>
        <MonteCarloSquare />
        <CodeBlock
          title="Vectorized Monte Carlo"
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
      </Section>

      <Section id="proof" title="Three proofs of 1/4" eyebrow="The math">
        <p>
          <strong>Proof 1: area in the square.</strong> Suppose X &lt; Y. The pieces are X, Y − X and 1 − Y, and all three are below 1/2 exactly when{" "}
          <Tex>{String.raw`X < \tfrac12`}</Tex>, <Tex>{String.raw`Y > \tfrac12`}</Tex> and <Tex>{String.raw`Y - X < \tfrac12`}</Tex>. That is the triangle
          with corners (0, ½), (½, ½), (½, 1), of area 1/8. The case Y &lt; X is its mirror image across the diagonal, another 1/8.
        </p>
        <Formula
          label="Geometric probability"
          tex={String.raw`P(\text{triangle}) = \frac{\text{area of valid region}}{\text{area of square}} = \frac{\tfrac18 + \tfrac18}{1} = \frac14`}
        />
        <p>
          <strong>Proof 2: the equilateral triangle.</strong> The square double-counts (X, Y) and (Y, X). A cleaner sample space is the triple of piece
          lengths (a, b, c) itself, which is uniform on the set a + b + c = 1. Viviani&apos;s theorem draws that set as an equilateral triangle:
        </p>
        <VivianiProof />
        <Callout kind="tip" title="Proof 3: the 30-second interview version">
          <p>
            At most one piece can be ≥ 1/2, so the three events &quot;piece i is too long&quot; are disjoint. The left piece is ≥ 1/2 only if both points
            land in the right half: probability 1/4. By symmetry each piece has the same chance, so{" "}
            <Tex>{String.raw`P(\text{no triangle}) = 3 \times \tfrac14 = \tfrac34`}</Tex> and <Tex>{String.raw`P(\text{triangle}) = \tfrac14`}</Tex>. This
            argument generalizes instantly to n pieces.
          </p>
        </Callout>
      </Section>

      <Section id="variants" title="Variants: change how you break it" eyebrow="Advanced">
        <p>
          The classic follow-up changes the procedure: break the stick once, then break one of the two pieces again. It sounds like &quot;two random
          breaks&quot;, but the second break is no longer uniform on the whole stick.
        </p>
        <QuickCheck
          question="You break the stick at a uniform point, then break the right-hand piece at a uniform point along it. Compared with two independent uniform breaks, the chance of a triangle is…"
          options={["The same, 1/4", "Lower, about 0.19", "Higher, about 0.39", "Exactly 1/2"]}
          answer={1}
          explanation={
            <>
              The right-hand piece is a random choice unrelated to length, so half the time it is the shorter piece. Then the longer piece (≥ 1/2) survives
              intact and no triangle is possible. Overall <Tex>{String.raw`\ln 2 - \tfrac12 \approx 0.193`}</Tex>.
            </>
          }
        />
        <VariantLab />
        <p>
          For &quot;break the longer piece&quot;, condition on its length L, uniform on [1/2, 1]. The short piece 1 − L is already below 1/2, and breaking L
          at Y leaves pieces Y and L − Y, both below 1/2 when Y ∈ (L − ½, ½). That interval has length 1 − L, so the conditional chance is (1 − L)/L:
        </p>
        <Formula
          label="Breaking a piece again"
          tex={String.raw`P_{\text{longer}} = \int_{1/2}^{1} \frac{1-L}{L}\cdot 2\,dL = 2\ln 2 - 1 \approx 0.386, \qquad P_{\text{random piece}} = \tfrac12\,(2\ln 2 - 1) = \ln 2 - \tfrac12 \approx 0.193`}
        >
          The factor 2 is the density of L on [1/2, 1]. Choosing a piece at random halves the answer, because picking the short piece always fails.
        </Formula>
        <CompareTable
          head={["Procedure / question", "Answer", "Value"]}
          rows={[
            ["Two independent uniform breaks", "1/4", "0.250"],
            ["Break, then break a randomly chosen piece", "ln 2 − 1/2", "0.193"],
            ["Break, then break the longer piece", "2 ln 2 − 1", "0.386"],
            ["Two uniform breaks, triangle is acute", "3 ln 2 − 2", "0.079"],
            ["Two uniform breaks, triangle is obtuse", "9/4 − 3 ln 2", "0.171"],
            ["n − 1 uniform breaks, pieces form an n-gon", "1 − n/2ⁿ⁻¹", "1/4, 1/2, 11/16, …"],
            ["Expected longest / middle / shortest piece", "11/18, 5/18, 1/9", "0.611, 0.278, 0.111"],
          ]}
          caption="Every row was checked against a Monte Carlo simulation of a few million sticks."
        />
      </Section>

      <Section id="under-pressure" title="Talking through it under pressure" eyebrow="In practice">
        <StepsList
          items={[
            { title: "Pin down the procedure", body: "Two independent uniform points? Or break, then break a piece? Which piece? The answer depends on it." },
            { title: "Translate the event", body: "Triangle inequality + sum to 1 ⇒ every piece < 1/2. Say this out loud; it's half the problem." },
            { title: "Pick a sample space where 'uniform' is obvious", body: "Two uniform points = uniform point in the unit square." },
            { title: "Compute the area", body: "Draw the square, shade the two triangles of area 1/8 each: 1/4." },
            { title: "Or use the disjoint-events shortcut", body: "Only one piece can be ≥ 1/2; each has chance 1/4; so 1 − 3/4." },
            { title: "Sanity-check with an extreme", body: "If one break lands near an end, one piece is nearly the whole stick: clearly no triangle." },
          ]}
        />
        <Callout kind="pitfall">
          <p>
            The most common mistake in the variant is assuming the second break is still uniform on [0, 1]. Always ask: what is the joint distribution of my
            random variables under <em>this</em> procedure?
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Condition", body: "Pieces summing to 1 form a triangle ⇔ every piece < 1/2." },
            { title: "Answer", body: "1/4: two triangles of area 1/8 in the unit square of break points." },
            { title: "Shortcut", body: "Events 'piece i ≥ 1/2' are disjoint with probability 1/4 each: 1 − 3·(1/4)." },
            { title: "Simplex picture", body: "(a, b, c) is uniform on an equilateral triangle; the middle quarter works." },
            { title: "Break again", body: "Longer piece: 2 ln 2 − 1 ≈ 0.386. Random piece: ln 2 − 1/2 ≈ 0.193." },
            { title: "n pieces", body: "Polygon with probability 1 − n/2ⁿ⁻¹: tends to 1 as pieces get small." },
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
                Three lengths form a triangle iff each is less than the sum of the other two. With a + b + c = 1, the inequality a &lt; b + c becomes a &lt; 1 −
                a, i.e. a &lt; 1/2; same for b and c. (Equality gives a degenerate flat triangle, which has probability zero anyway.)
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Give the fastest proof that the answer is 1/4.",
            a: (
              <p>
                At most one piece can be at least 1/2, so the failure events are disjoint. The leftmost piece is ≥ 1/2 iff both points fall in the right half:
                probability (1/2)² = 1/4. The three pieces are exchangeable, so P(fail) = 3/4 and P(triangle) = 1/4.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Break the stick at one uniform point, then break the longer piece at a uniform point. Probability of a triangle?",
            a: (
              <p>
                Let L ~ U(1/2, 1) be the longer piece. The short piece 1 − L &lt; 1/2 is fine. Breaking L at Y ~ U(0, L) works iff Y &lt; 1/2 and L − Y &lt;
                1/2, an interval of length 1 − L, so P = (1 − L)/L. Averaging with density 2:{" "}
                <Tex>{String.raw`2\int_{1/2}^{1}\frac{1-L}{L}\,dL = 2\ln 2 - 1 \approx 0.386`}</Tex>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Same, but you break one of the two pieces chosen by a fair coin.",
            a: (
              <p>
                With probability 1/2 you break the shorter piece; the longer one (≥ 1/2) stays whole and a triangle is impossible. With probability 1/2 you
                break the longer piece and succeed with probability 2 ln 2 − 1. Total <Tex>{String.raw`\ln 2 - \tfrac12 \approx 0.193`}</Tex>, less than the
                1/4 of two independent breaks.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Break the stick at n − 1 uniform points. What's the probability the n pieces form a polygon?",
            a: (
              <p>
                A polygon exists iff no piece is ≥ 1/2 (the same inequality argument). A given piece is ≥ 1/2 with probability (1/2)ⁿ⁻¹ (for the first piece:
                all n − 1 points in the right half), at most one piece can be that long, and the pieces are exchangeable. So{" "}
                <Tex>{String.raw`P = 1 - \frac{n}{2^{n-1}}`}</Tex>: 1/4 for n = 3, 1/2 for n = 4, 11/16 for n = 5.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the expected length of the longest piece? The shortest?",
            a: (
              <p>
                Shortest: P(min &gt; t) = (1 − 3t)² for t &lt; 1/3 (shrink the stick by 3t and require both points to land in it), so{" "}
                <Tex>{String.raw`E[\min] = \int_0^{1/3} (1-3t)^2\,dt = \tfrac19`}</Tex>. In general the k-th largest of n uniform spacings has mean{" "}
                <Tex>{String.raw`\frac1n\sum_{i=k}^{n}\frac1i`}</Tex>, so the longest of 3 is (1/3)(1 + 1/2 + 1/3) = 11/18 ≈ 0.611 and the middle one 5/18.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the probability the pieces form an acute triangle?",
            a: (
              <p>
                In the simplex, the triangle is obtuse at the longest side c when <Tex>{String.raw`c^2 > a^2 + b^2`}</Tex>, which with c = 1 − a − b is the
                region under the hyperbola <Tex>{String.raw`b < \frac{1-2a}{2-2a}`}</Tex> inside the middle triangle. Integrating gives P(obtuse) = 9/4 − 3 ln 2 ≈
                0.171, so P(acute) = 1/4 − 0.171 = 3 ln 2 − 2 ≈ 0.079. Fewer than a third of the triangles you get are acute.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
