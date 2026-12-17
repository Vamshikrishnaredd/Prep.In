import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CubesDrill, DiceViews, NetFold, PaintedCube, StandardDie } from "./widgets/cubes-dice";

export default function Lesson() {
  return (
    <>
      <Lead>
        Cube questions look hard, but they use only a few ideas. A painted cube is cut into small cubes, and you count by
        position: corner, edge, face or inside. For nets and dice you only need to find which faces are opposite. This
        lesson builds each idea with a figure you can move.
      </Lead>

      <Section id="painted" title="Painted cubes: count by position" eyebrow="Basics">
        <p>
          Take a cube of side <Tex>n</Tex>, paint all six faces, and cut it into <Tex>n^3</Tex> small cubes. Every small
          cube sits in one of four places. Its place tells you how many painted faces it has.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-6">
          <li>Corner: 3 painted faces. There are always 8 corners.</li>
          <li>Edge (not a corner): 2 painted faces. Each of the 12 edges has <Tex>n-2</Tex> of them.</li>
          <li>Middle of a face: 1 painted face. Each face has <Tex>{String.raw`(n-2)^2`}</Tex> of them.</li>
          <li>Inside: no paint. Remove one layer from every side and a cube of side <Tex>n-2</Tex> is left.</li>
        </ul>
        <PaintedCube />
        <Formula
          tex={String.raw`3\text{ faces}=8,\quad 2\text{ faces}=12(n-2),\quad 1\text{ face}=6(n-2)^2,\quad 0\text{ faces}=(n-2)^3`}
          label="Painted cube, all six faces painted"
          where={[
            ["n", "number of small cubes along one edge"],
            ["8 + 12(n-2) + 6(n-2)^2 + (n-2)^3", "always equals n^3"],
          ]}
        />
        <Callout kind="pitfall" title="Only some faces painted">
          The formulas above fail if some faces are not painted. Try it in the figure: switch off faces and watch the
          counts change. With two opposite faces painted, no small cube can touch both, so every painted cube has exactly
          one painted face. Count the painted layers instead of using the formula.
        </Callout>
      </Section>

      <Section id="nets" title="Nets: find the opposite face" eyebrow="Method">
        <p>
          A net is a flat shape that folds into a cube. In an exam you rarely need to fold it. Use two rules on the flat
          picture:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-6">
          <li>
            <b>Straight line rule.</b> In a straight row (or column), two squares with exactly one square between them are
            opposite.
          </li>
          <li>
            <b>Z rule.</b> If four squares make a Z or S shape, the two end squares are opposite.
          </li>
        </ul>
        <p className="mt-2">
          If a row has four squares, they wrap around the cube like a belt. The two extra squares are the lid and the
          base, so they are opposite each other. Net H is a trap: it has a 2 × 2 block, so two squares land on the same
          face and it cannot be a net.
        </p>
        <NetFold />
        <Callout kind="tip" title="Exam shortcut">
          Never trust a square that touches another one by an edge: touching squares in a net are usually next to each
          other on the cube. Opposite faces are always <i>apart</i> in the net.
        </Callout>
      </Section>

      <Section id="dice-views" title="Dice: two views of one die" eyebrow="Core idea">
        <p>
          Each picture of a die shows three faces that meet at one corner. When two pictures share one number, use the
          common face rule:
        </p>
        <ol className="mt-2 list-decimal space-y-1 pl-6">
          <li>Find the number that is in both views. This is the common face.</li>
          <li>In each view, read the other two numbers clockwise, starting just after the common face.</li>
          <li>The first number of view 1 is opposite the first number of view 2. The second is opposite the second.</li>
          <li>The number you have not seen next to the common face is opposite the common face.</li>
        </ol>
        <DiceViews />
        <Callout kind="note" title="Why it works">
          The four faces around the common face form a ring. Each view gives two neighbours that are side by side in that
          ring, so together the two views give the whole ring. In a ring of four, opposite faces are two steps apart. The
          figure also checks all 30 different dice by computer: only one fits both views.
        </Callout>
        <Callout kind="pitfall" title="Two common faces">
          If two views share two numbers, the common face rule does not apply. Use the turning method instead: rotate one
          die in your head until the two shared faces are in the same place.
        </Callout>
      </Section>

      <Section id="rolling" title="A standard die and rolling" eyebrow="Advanced">
        <p>
          On a standard die, opposite faces add up to 7: 1–6, 2–5, 3–4. When a die rolls, the top face goes to the side you
          roll toward, and the face on the other side comes up. So the new top face is always the <i>opposite</i> of the
          face you rolled onto.
        </p>
        <StandardDie />
        <p className="mt-3">
          Cutting a cube with planes is simple too. If you make <Tex>a</Tex>, <Tex>b</Tex> and <Tex>c</Tex> cuts in the
          three directions, you get a stack of slices in each direction.
        </p>
        <Formula
          tex={String.raw`\text{pieces}=(a+1)(b+1)(c+1)`}
          label="Cuts and pieces"
          where={[
            ["a, b, c", "cuts parallel to each pair of faces"],
            ["m = side ÷ small side", "pieces per edge; cuts needed = 3(m − 1), pieces = m^3"],
          ]}
        />
      </Section>

      <Section id="practice" title="Practice" eyebrow="Your turn">
        <p>
          Mixed questions: painted cubes, nets, two views of a die and cuts. Answer each one before you open the
          working.
        </p>
        <CubesDrill />
        <QuickCheck
          question="A cube of side 3 cm is painted on all faces and cut into 1 cm cubes. How many small cubes have no paint?"
          options={["0", "1", "6", "8"]}
          answer={1}
          explanation="(3 − 2)³ = 1. Only the single cube in the very middle is untouched. The 8 corners are the ones with three painted faces."
        />
        <QuickCheck
          question="In a net, four squares in a row are marked 1, 2, 3, 4 from left to right. Which two faces are opposite?"
          options={["1 and 2", "1 and 3", "1 and 4", "2 and 3"]}
          answer={1}
          explanation="Faces with exactly one square between them in a straight line are opposite: 1 and 3 (and also 2 and 4)."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            {
              title: "Painted cube (n × n × n)",
              body: "Corners 8, edges 12(n−2), face middles 6(n−2)², inside (n−2)³. They add up to n³. If only some faces are painted, count layers.",
            },
            {
              title: "Nets",
              body: "One square between them in a straight line: opposite. Ends of a Z: opposite. Row of four: the two extra squares are opposite. 2 × 2 block: not a net.",
            },
            {
              title: "Two dice views",
              body: "Common face, read clockwise after it, pair first with first and second with second. The unseen number is opposite the common face.",
            },
            {
              title: "Standard die and rolling",
              body: "Opposite faces add to 7. After a roll, the new top is the opposite of the face the die rolled onto.",
            },
            {
              title: "Cutting",
              body: "(a+1)(b+1)(c+1) pieces from a, b, c cuts. Side cut into small cubes: m³ pieces, 3(m−1) cuts.",
            },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "A net has four squares in a row marked 1, 2, 3, 4 (left to right). Square 5 is above 2 and square 6 is below 3. Which face is opposite 2?",
            a: "Faces 2 and 4 are in the same row with one square (3) between them, so they are opposite. Answer: 4. (Also 1 is opposite 3, and 5 is opposite 6.)",
          },
          {
            level: "Easy",
            q: "A cube of side 6 cm is painted on all faces and cut into 1 cm cubes. How many small cubes have exactly two faces painted?",
            a: "Edge cubes: 12 × (6 − 2) = 12 × 4 = 48.",
          },
          {
            level: "Medium",
            q: "On a standard die, 1 is on top and 2 is on the front. The die is rolled once toward you, so the top face goes to the front. What is on top now?",
            a: "Rolling toward you brings the back face to the top. The back face is opposite the front face 2, so it is 7 − 2 = 5. Answer: 5.",
          },
          {
            level: "Medium",
            q: "Two views of one die are (top 1, left 2, right 3) and (top 4, left 2, right 5). Which number is opposite 3?",
            a: "The common face is 2. View 1 clockwise after 2 (order: top, right, left): 1 then 3. View 2: 4 then 5. So 1 is opposite 4 and 3 is opposite 5. Answer: 5. Then 2 is opposite 6.",
          },
          {
            level: "Medium",
            q: "A cube of side 12 cm is cut into cubes of side 3 cm. How many small cubes are there, and how many cuts are needed at least?",
            a: "Each edge holds 12 ÷ 3 = 4 small cubes. Cubes: 4³ = 64. Cuts: 3 in each of 3 directions = 3 × 3 = 9.",
          },
          {
            level: "Hard",
            q: "A cube of side 5 cm is painted on its four side faces only (top and bottom are left plain), then cut into 1 cm cubes. How many small cubes have no paint?",
            a: "A cube has no paint if it is away from all four side faces. Looking from above, the inner part is 3 × 3 (side 5 − 2). It runs through all 5 layers, because top and bottom are not painted. So 3 × 3 × 5 = 45. Do not use (5 − 2)³ = 27 here.",
          },
        ]}
      />
    </>
  );
}
