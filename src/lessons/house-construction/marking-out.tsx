import Link from "next/link";
import { HousePlan, PlanKey } from "@/components/build/house-plan";
import { EngRules, SourceKey, VastuRules } from "@/components/build/sources";
import { Callout, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { RITES, SETTING_OUT, diagonal } from "@/lib/build/rules";
import { GRID_SIZE, HOUSE, LINE_X, LINE_Y, OPEN_SPACE, STRUCT_NOTE } from "@/lib/build/sample";
import { DiagonalCheck, FirstAct, GroundLines, SquareCorner } from "./widgets/marking-out";

/** Feet and inches, keeping half inches (3'7½"). */
function feet(v: number): string {
  const total = Math.round(v * 24) / 2;
  const f = Math.floor(total / 12);
  const i = total - f * 12;
  const inches = `${Math.floor(i) || ""}${i % 1 ? "½" : ""}`;
  return inches ? `${f}'${inches}"` : `${f}'`;
}

const W = feet(GRID_SIZE.w);
const D = feet(GRID_SIZE.d);
const DIAG = feet(diagonal(GRID_SIZE.w, GRID_SIZE.d));
const LINE_A = feet(HOUSE.x + LINE_X.A);
const LINE_1 = feet(HOUSE.y + LINE_Y["1"]);
const CORD = RITES[0];
/** Trap example: a compound wall standing 6 in inside the true boundary. */
const WALL_IN_FT = 0.5;

export default function Lesson() {
  return (
    <>
      <Lead>
        Your plan is on paper and your plot is bare ground. Where exactly will the first wall stand, and is the corner really square? First comes the worship, <strong>bhoomi puja</strong> (భూమి పూజ), the ground-breaking worship.
        Then come the lines: <strong>marking out</strong>, or setting out, which means drawing the house on the ground at full size with pegs, string and lime.
      </Lead>

      <BigIdea
        hook="Right place, square corners, true directions: check all three on the ground before anyone digs."
        because="Everything built later stands on these lines. A peg is moved in a minute; a cast column is not moved."
      >
        <HousePlan width={260} rooms={false} lines columns ariaLabel="Column lines of the sample house, north up: this is what gets pegged" />
      </BigIdea>
      <PlanKey items={["column", "line"]} />
      <p className="text-sm text-zinc-500">{STRUCT_NOTE}</p>
      <Callout kind="note">
        Your structural engineer designs the structure. Sizes, steel and depths come from the drawings, not from this lesson. Local building rules come first.
      </Callout>

      <Section id="before" title="Before the first line" eyebrow="Start here">
        <p>Four things are done before the mason (మేస్త్రీ, mestri) stretches any string:</p>
        <StepsList
          items={[
            { title: "Confirm the boundary", body: "Know where your land truly ends. Every distance starts from there." },
            { title: "Clear the plot", body: "Make the ground ready for pegs and string." },
            { title: "Level it", body: "Do this before any line is drawn." },
            {
              title: "Find north",
              body: (
                <>
                  See <Link className="font-medium text-indigo-700 underline" href="/vastu/directions-and-elements">directions and elements</Link> for how Vastu reads the directions.
                </>
              ),
            },
          ]}
        />
        <p>
          You also need the <strong>centre-line drawing</strong>. It shows the grid of column centres (a column is an upright concrete post), with each distance written on it. In the sample house the outer lines make a
          rectangle {W} wide and {D} long.
        </p>
      </Section>

      <Section id="worship" title="The worship and the cord" eyebrow="Vastu at this stage">
        <SourceKey kind="vastu" />
        <VastuRules lesson="marking-out" />
        <SubHeading>What the old text asks before the line is drawn</SubHeading>
        <p>
          The old text (Brihat Samhita 53.98–100) asks for the ground to be ploughed and sown, and for cows to have stayed on it. Then the gods are worshipped with food, curds, unbroken rice, flowers and incense, and the builders are honoured.
          The <strong>muhurtham</strong> (ముహూర్తం) is the auspicious time for a rite. A priest or astrologer names it.
        </p>
        <SubHeading>The first rite: laying the cord</SubHeading>
        <p>
          The Matsya Purana (256.10–11) names five times for the Vastu worship. The first is <strong>{CORD.sanskrit}</strong>, {CORD.name.toLowerCase()}. Today that is marking the house on the ground. The old text (Matsya Purana 256.11) starts the cord at the
          north-east. The lines then go round <strong>clockwise</strong>, the way a clock&apos;s hands turn (Brihat Samhita 53.101–104; Matsya Purana 256.12). Anticlockwise is taken as a sign of enmity.
        </p>
        <p>
          The old texts also say the house must sit square to north, south, east and west. They call a house set off the directions <em>dig-mūḍha</em> and say no children are born in it; a crooked house, they say, loses its kin (Brihat Samhita 53.115;
          Matsya Purana 256.27–28). These are the tradition&apos;s claims.
        </p>
        <SubHeading>Where does the first act go? The sources disagree</SubHeading>
        <p>
          The old Matsya Purana (256.11) starts the cord at the north-east. The old Brihat Samhita (53.112) puts the first stone at the south-east, as the Sanskrit reads. The old Narada Purana (1.56.572–578) plants a peg near the navel of the site, at half its length: this is <strong>shankusthapana</strong> (శంకుస్థాపన),
          peg-laying. Most present-day guides put bhoomi puja at the north-east. Tap each spot to compare.
        </p>
        <FirstAct />
        <p>
          <strong>Your family priest decides.</strong> Whichever spot is used for the worship, the measuring checks below stay the same.
        </p>
        <QuickCheck
          question="Which old-text direction of travel do the lines follow when they are drawn?"
          options={["Clockwise", "Anticlockwise", "Any direction: the old texts say nothing"]}
          answer={0}
          explanation="Brihat Samhita 53.101–104 and Matsya Purana 256.12 say the lines go round clockwise."
        />
      </Section>

      <Section id="lines" title="Marking the lines" eyebrow="The method">
        <p>
          A <strong>peg</strong> is a short stake driven into the ground. A <strong>string</strong> between two pegs is your line. The order is: two base lines first, the front setback line and one side boundary line (as one guide gives it), then a square corner, then the rest.
        </p>
        <EngRules
          title="Setting out: the site rule"
          rules={SETTING_OUT.map((s) => ({ rule: s.step, src: s.src }))}
          foot="These come from builders' guides, several of them from one guide only, and from plain arithmetic. No clause of an Indian Standard is quoted for them."
        />
        <p>
          In the sample, line A (the west column line) is {LINE_A} from the west boundary. Line 1 (the north column line) is {LINE_1} from the north boundary. The outer face of the wall is {feet(OPEN_SPACE.W)} and {feet(OPEN_SPACE.N)} from those
          boundaries. The difference is half the 9 in outer wall.
        </p>
        <GroundLines />
        <Trap
          title="I can measure the open space from the compound wall"
          wrong={
            <>
              The wall stands 6 in inside your true boundary. You measure {LINE_A} from the wall. The house moves 6 in east, and the east open space shrinks from {feet(OPEN_SPACE.E)} to {feet(OPEN_SPACE.E - WALL_IN_FT)}.
            </>
          }
          right="Confirm the true boundary first. Measure every open space from it, not from a neighbour's wall."
        />
        <Trap
          title="the figure on the drawing is for the outer face of the wall"
          wrong={
            <>
              The centre-line drawing says {LINE_A} to line A. You set the wall&apos;s outer face there. The whole house moves {feet(LINE_X.A)} east, and the east open space becomes {feet(OPEN_SPACE.E - LINE_X.A)}.
            </>
          }
          right={
            <>
              Centre-line figures go to the middle of the columns. The outer face is {feet(OPEN_SPACE.W)} from the west boundary.
            </>
          }
        />
      </Section>

      <Section id="square" title="Checking that it is square" eyebrow="The test">
        <p>
          A <strong>right angle</strong> is a true square corner. Masons make it with the <strong>3-4-5 rule</strong>: measure 3 units along one side and 4 along the other. If the third side between the two marks is exactly 5, the corner is a right
          angle. Try it, then try the bigger triangles.
        </p>
        <SquareCorner />
        <p>
          Then check the whole rectangle. A <strong>diagonal</strong> is the line from one corner to the opposite corner. In a true rectangle both diagonals are equal. For {W} by {D}, each is {DIAG}. But equal diagonals alone do not prove square corners. First check that opposite sides are equal. Equal opposite sides and equal diagonals together mean every corner is square.
        </p>
        <QuickCheck
          kind="predict"
          question={`A marked shape has sides ${W} and ${D}, and the opposite sides are equal. One diagonal is 3 in longer than the other. Is it square?`}
          options={["Yes, the sides are right, so it is square", "No, the corners are not right angles", "Yes, 3 in cannot matter on a house"]}
          answer={1}
          explanation="Equal opposite sides alone can make a slanted shape. In a true rectangle the diagonals are equal too. In the figure below, push a corner and watch both diagonals."
        />
        <DiagonalCheck />
      </Section>

      <Section id="pegs" title="Pegs, lime and levels" eyebrow="Keep the lines">
        <p>
          Digging removes the pegs at the corners. So one guide carries each line out to <strong>reference pegs</strong> about 2 m beyond the digging. They let you stretch the same string again. One guide marks the width of each pit with{" "}
          <strong>lime</strong>, a white powder, along a stretched thread. Heights start from a <strong>benchmark</strong>, a fixed level mark: one guide sets it on a masonry pillar. A <strong>water-level tube</strong> is a clear hose filled with water. Another guide carries levels from a fixed mark with it.
          It works because water stands level at both ends.
        </p>
        <Callout kind="note" title="On a narrow plot">
          The sample has only {feet(OPEN_SPACE.W)} on the west and {feet(OPEN_SPACE.E)} and {feet(OPEN_SPACE.S)} on the east and south. Pegs 2 m beyond the pits do not fit there. Ask your engineer or mason, before digging, how those lines will be kept.
        </Callout>
        <SubHeading>What you can check yourself</SubHeading>
        <StepsList
          items={[
            { title: "North is checked before the first peg", body: "Ask how it was found." },
            { title: "Open spaces from the true boundary", body: `Line A at ${LINE_A} from the west, line 1 at ${LINE_1} from the north in the sample. Use your own drawing's figures.` },
            { title: "Opposite sides and both diagonals measured in front of you", body: `Opposite sides must be equal. Sample target for each diagonal: ${DIAG}.` },
            { title: "Reference pegs outside the dig", body: "A peg inside a pit will be lost." },
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "What is the 3-4-5 rule?", back: "Sides of 3 and 4 units with a third side of exactly 5 make a right angle. 6-8-10 and 9-12-15 are the same shape and may be used. One guide scales the triangle up on long walls." },
            { front: "How do you check that a marked rectangle is true?", back: "Opposite sides are equal and match the drawing, and both diagonals are equal. Equal diagonals alone are not enough." },
            { front: "Sample diagonals for 22'3\" × 36'6\"?", back: "42'9\" each." },
            { front: "Why carry lines out to reference pegs?", back: "So the lines survive the digging of the pits. One guide puts them about 2 m beyond the digging." },
            { front: "Why measure from the true boundary, not a wall?", back: "A wall may not stand on the boundary. Then the whole house moves and an open space shrinks." },
            { front: "Do centre-line figures mark the outer face of the wall?", back: "No. They mark the middle of the columns." },
            { front: "Where does the old Matsya Purana start the cord?", back: "At the north-east (256.11). The lines go round clockwise (256.12)." },
            { front: "Where does the old Brihat Samhita put the first stone?", back: "At the south-east (53.112), as the Sanskrit reads. Guides differ, and the family priest decides." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/concrete-and-steel", title: "Concrete and steel", why: "The lesson before: the material of the columns on these lines." },
            { href: "/house-construction/water-and-boundary-first", title: "Water, site yard and compound wall", why: "The next stage on site." },
            { href: "/house-construction/foundation", title: "Digging and the foundation", why: "The pits are dug on the lines and lime marks you set." },
            { href: "/vastu/directions-and-elements", title: "Directions and elements", why: "Finding north and what each direction means." },
            { href: "/vastu/vastu-purusha-mandala", title: "Vastu Purusha mandala", why: "The grid of squares laid over the site." },
            { href: "/vastu/construction-sequence", title: "Construction sequence", why: "The rites in the order of the build." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Before", body: "Boundary confirmed, plot cleared and levelled, north found, centre-line drawing in hand." },
            { title: "Order", body: "Two base lines (front setback line and one side boundary line: one guide), a square corner, four corners, opposite sides and diagonals, inner lines." },
            { title: "Square", body: "3-4-5 at the corner. For the whole rectangle: equal opposite sides and equal diagonals, with sides matching the drawing." },
            { title: "Keep", body: "Reference pegs beyond the digging, lime to mark pit widths, a fixed level mark for heights. Each of these is from one guide." },
            { title: "Vastu", body: "Old texts: cord from the north-east, lines clockwise, house square to the directions. The spot of the first act differs between sources." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What is marking out?", a: "Drawing the house on the ground at full size, with pegs, string and lime, from the centre-line drawing." },
          { level: "Easy", q: "Why use a 9-12-15 triangle instead of 3-4-5?", a: "It has the same shape, so it also gives a right angle. One guide scales the triangle up on long walls, where a small tape error matters less." },
          { level: "Medium", q: "Both diagonals are equal. Is the marking certainly correct?", a: "No. Equal diagonals alone do not prove square corners. Check that opposite sides are equal and match the drawing, and check the distance from the boundary and the direction." },
          { level: "Medium", q: "What does the old text ask before the line is drawn?", a: "The ground is ploughed and sown, cows have stayed on it, the gods are worshipped, and the builders are honoured (Brihat Samhita 53.98–100)." },
          { level: "Hard", q: "Your priest says the peg goes in the middle and a relative says north-east. Who is right?", a: "The sources differ. The Narada Purana (1.56.572–578) puts the peg near the navel of the site; most present-day guides put bhoomi puja at the north-east. The family priest decides." },
          { level: "Hard", q: "Line 1 is at the right distance, but the wall's outer face was set on the line A figure. What goes wrong?", a: `Line A figures are for the column middle. The house shifts ${feet(LINE_X.A)} east, and the east open space falls from ${feet(OPEN_SPACE.E)} to ${feet(OPEN_SPACE.E - LINE_X.A)}. Move the pegs before digging.` },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The old texts: Brihat Samhita of Varahamihira, chapter 53 (chapter 52 in the GRETIL e-text; verse numbers follow the 1884 English translation); Matsya Purana chapter 256; Narada Purana 1.56, read in the Sanskrit (the translations are ours). Present-day practice comes from Vastu guides in English and Telugu newspaper columns; fixing the true directions before building is from one Telugu column. The setting-out
        method comes from builders&apos; guides and arithmetic. The two base lines, the reference pegs, the lime marks and both ways of fixing and carrying levels are each from one guide. No Indian Standard is quoted for any of it. No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
