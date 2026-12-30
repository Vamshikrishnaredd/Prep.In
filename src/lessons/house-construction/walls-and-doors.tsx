import { HouseSection } from "@/components/build/house-section";
import { EngRules, SourceKey, VastuRules } from "@/components/build/sources";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { BRICKWORK, RITES, WALL_PRACTICE, brickCount, oldDoorPostIn, oldWallThicknessIn, round } from "@/lib/build/rules";
import { DOORS, DOOR_COUNT, FLOOR_TO_FLOOR, HOUSE, INNER_WALL_FT, LEVELS, MAIN_DOOR, OUTER_WALL_FT, STRUCT, STRUCT_NOTE, WINDOW_COUNT } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";
import { BrickCounter, CountThem, OldDoorMeasure, WallGoesUp } from "./widgets/walls-and-doors";

const wallH = FLOOR_TO_FLOOR - STRUCT.beamIn / 12;
const sill = LEVELS.sill - LEVELS.floor;
const lintel = LEVELS.lintel - LEVELS.floor;
const doors = DOOR_COUNT.main + DOOR_COUNT.inner;
const nextWidest = Math.max(...DOORS.filter((d) => d.kind === "door").map((d) => d.to - d.from));
const nine = brickCount(100, 2);
const half = brickCount(100, 1);
const doorRite = RITES.find((r) => r.key === "door")!;

export default function Lesson() {
  return (
    <>
      <Lead>
        The frame of columns, beams and slabs is standing, but you cannot yet tell one room from another. Now the mason fills the frame
        with brick walls, and the frames of the doors and windows go in as the walls rise. This lesson shows how to judge that work, and
        what Vastu says on the day the main door frame is fixed.
      </Lead>

      <BigIdea
        hook="A good wall rises evenly, stays wet, and grows around its frames: nothing is broken open later to fit them."
        because="The code for brickwork limits how far one part may stand above the rest. A frame held by metal straps built into the brickwork needs no cutting afterwards."
      >
        <HouseSection width={300} upTo={9} highlight={["walls"]} ariaLabel="Where we are: the sample house cut from west to east, with walls, sills and lintels going in" />
        <p className="mt-2 text-xs text-zinc-500">Where we are: the walls, sills and lintels. {STRUCT_NOTE}</p>
      </BigIdea>

      <Callout kind="note" title="Before you start">
        The structural engineer designs the structure. Sizes, steel and depths come from your drawings, not from this lesson. Local
        building rules come first.
      </Callout>

      <Section id="bricks" title="Bricks into a wall" eyebrow="Basics">
        <p>
          A <strong>wall</strong> (గోడ) is built of <strong>bricks</strong> (ఇటుక) joined with <strong>mortar</strong>, a paste of cement,
          sand and water. One row of bricks is a <strong>course</strong>. The layer of mortar under a brick is its <strong>bed</strong>. The{" "}
          <strong>frog</strong> is the hollow pressed into one face of a brick. The <strong>mason</strong> (మేస్త్రీ) lays it all.
        </p>
        <p>
          In the sample house the outer walls are 9 inches thick and the inner walls 4½ inches. In a house with a concrete frame, the walls
          are built after the frame.
        </p>

        <EngRules title="The Indian code for brickwork" standard="IS 2212:1991" src="IS" rules={BRICKWORK} />
        <EngRules title="What builders' guides add" rules={WALL_PRACTICE} />

        <p>
          Now build the wall yourself. Add a lot of height to one part and watch what happens. Where work stops, the end is left in steps (
          <strong>racked back</strong>). Bricks left sticking out like teeth (<strong>toothing</strong>) are only for a future extension.
        </p>
        <WallGoesUp />

        <Trap
          title="“Raise it 6 ft today and finish the room”"
          wrong="The mason builds one wall 6 ft high in a day while the other walls have not started."
          right="Raise the walls together, so that no part of a wall stands more than a metre above the rest of the work."
          why="IS 2212:1991 cl. 11.1.4 limits how far one part may stand above the rest of the work."
        />
      </Section>

      <Section id="openings" title="Sills, lintels and openings" eyebrow="Openings">
        <p>
          An <strong>opening</strong> is the gap left for a door or a <strong>window</strong> (కిటికీ). The <strong>sill</strong> is the
          bottom edge of a window. The <strong>lintel</strong> is a short beam over an opening, which carries the brickwork above it. A{" "}
          <strong>sunshade</strong> is a thin ledge that sticks out over a window on the outside.
        </p>
        <CompareTable
          head={["In the sample house", "Height"]}
          rows={[
            ["Sill above floor", ftIn(sill)],
            ["Lintel above floor", ftIn(lintel)],
            ["Wall under beam", ftIn(wallH)],
          ]}
          caption="The sill and lintel heights are chosen for the sample house. Yours come from your drawings."
        />
        <Callout kind="tip" title="A lintel figure to check">
          A lintel rests about 150 mm on the wall at each end. This figure is from one guide.
        </Callout>
        <p>
          Two more things are done while the wall is going up. Pieces of pipe (<strong>sleeves</strong>) and grooves (<strong>chases</strong>)
          are left for pipes, so that finished work is not cut later. Where the wall meets a column or a beam, builders&apos; guides fix chicken
          mesh along the whole joint before plaster.
        </p>
      </Section>

      <Section id="frames" title="The door frame and the third rite" eyebrow="Frames">
        <p>
          The <strong>door frame</strong> is the fixed border of wood or steel on which a <strong>door</strong> (తలుపు) hangs. The{" "}
          <strong>threshold</strong> (గడప) is its bottom piece, the one you step over. A <strong>hold-fast</strong> is a metal strap fixed to
          the frame and built into the brickwork.
        </p>
        <p>
          IS 2212:1991 (cl. 11.7) says frames are best fixed as the wall rises. A wooden frame is held by hold-fasts set firmly in the
          brickwork. Iron hold-fasts get a coat of bitumen, a black tar-like layer. Wood that touches the wall gets a preservative.
        </p>
        <Trap
          title="“Finish the walls now, fit the frames later”"
          wrong="The wall is closed up, and later it is broken open to push in the hold-fasts."
          right="Stand the frame upright and square, then build the wall around it with the hold-fasts inside the brickwork."
          why="The standard prefers frames fixed as the wall rises, because wall and frame then bond without gaps (IS 2212:1991 cl. 11.7.4). It also allows hold-fasts set in slots that are filled up afterwards with cement mortar or concrete (cl. 11.7.1)."
        />
        <p>
          The Matsya Purana (256.10–11) names five times for the Vastu worship. The third is raising the door and the roof beam. Today: {doorRite.today} The old texts ask for the same care and worship as for raising the pillar
          (Brihat Samhita 53.113, Matsya Purana 256.10).
        </p>
      </Section>

      <Section id="vastu" title="The main door in the old texts" eyebrow="Vastu">
        <SourceKey kind="vastu" />
        <VastuRules lesson="walls-and-doors" />

        <p>
          <strong>The main door leads.</strong> The old text says no door of the house is finer or larger than it (Matsya Purana 255.18). It
          asks for the main door to be decorated with pots, leaves and creepers, and honoured daily with unbroken rice and water (255.19).
          In the sample house the main door is {ftIn(MAIN_DOOR.width)} wide and the widest inner door is {ftIn(nextWidest)}. Where the main
          door sits on the plan is taught in the Vastu lesson on the main door and gate.
        </p>
        <p>
          <strong>Faults of a door.</strong> The same text counts it a fault when a door opens or shuts by itself, or is larger or smaller
          than its measure (255.15–16). That is what the text says.
        </p>
        <Callout kind="note" title="A real disagreement: a door above a door">
          The Matsya Purana (255.16) calls a door above a door the mouth of Death. A Telugu column advises the opposite: keep upper-floor
          doors in the same place as those below. You cannot follow both for one door. The sample house has this: both homes are entered
          one above the other, and our plan maker flags it. Decide with your consultant before the frames are ordered.
        </Callout>
        <p>
          <strong>The threshold.</strong> Two present-day guides give the main door a raised threshold (gadapa), and a Telugu page says
          the same. One Telugu page adds a puja when the main door is fixed, with nine gems and five-metal pieces placed under the
          threshold. The page calls it custom.
        </p>
        <p>
          <strong>The walls.</strong> One Telugu newspaper column starts the walls from the south or the west, finishes the south-west
          corner first, then the north-west and the south-east, and the north-east last. Two sources, a present-day book and a Telugu
          newspaper column, want the south and west walls at least as thick as the north and east walls; the column makes them a little
          thicker and higher. Change wall thickness only through your drawings.
        </p>
        <p>
          <strong>Windows.</strong> Telugu columns say no window in the south-west. One present-day guide wants windows long and wide on
          the north and east, and few in the south-west. Another guide says the opposite: large on the south and west, small on the east
          and north. Do not give up light and air in a room.
        </p>

        <SubHeading>The old measures, as history</SubHeading>
        <p>
          The Brihat Samhita gives sizes. A burnt-brick wall is one sixteenth of the house&apos;s breadth (53.23). For the sample&apos;s{" "}
          {ftIn(HOUSE.w)} breadth that is {round(oldWallThicknessIn(HOUSE.w), 2)} inches. Today the concrete frame carries the load and the
          wall is 9 inches. Each side post of a door frame is as many <em>angulas</em> thick as the door is <em>hastas</em>{" "}
          high (53.26). These are old units of length: these lessons take a hasta as 24 angulas, or 18 inches. A 7 ft door gives {round(oldDoorPostIn(7), 2)} inch posts. Slide the height to see it.
        </p>
        <OldDoorMeasure />
      </Section>

      <Section id="counting" title="Counting doors, windows and bricks" eyebrow="Counting">
        <p>
          Present-day guides and Telugu columns ask for an even number of doors and an even number of windows, counted separately, and a count
          that does not end in zero. No old text that was read says this. One home of the sample house has {doors} doors with shutters and{" "}
          {WINDOW_COUNT.windows} windows. The sources do not say whether an open doorway or a small ventilator counts, so those are left out. Add or
          remove one and watch the verdict.
        </p>
        <CountThem />

        <p>Next, the bricks. Guess before you use the calculator.</p>
        <QuickCheck
          kind="predict"
          question="A 9 inch wall has 100 square feet of face. About how many bricks does it need, with a 230 × 70 mm face and 10 mm joints?"
          options={["About 500", "About 1,000", "About 2,000"]}
          answer={1}
          explanation={`About ${Math.round(nine.bricks)}, or ${Math.round(nine.withWaste)} with the calculator's allowance for wastage. A 4½ inch wall of the same face takes half: about ${Math.round(half.bricks)}. Try it below.`}
        />
        <p>
          A 4½ inch wall takes about {round(half.perSqFt, 1)} bricks a square foot, and a 9 inch wall about {round(nine.perSqFt, 1)}. One
          floor of the sample has {ftIn(OUTER_WALL_FT)} of outer wall and {ftIn(INNER_WALL_FT)} of inner wall.
        </p>
        <BrickCounter />
      </Section>

      <Section id="check" title="What you can check yourself" eyebrow="Owner">
        <StepsList
          items={[
            { title: "Plumb on every wall", body: "A plumb line is a weight on a string. Hang it beside the wall: the gap should be the same at the top and the bottom." },
            { title: "No part far above the rest", body: "Compare the wall heights in the evening. No part should stand more than a metre above the rest of the work (IS 2212:1991 cl. 11.1.4)." },
            { title: "Wet for seven days", body: "In hot, dry weather the standard asks for brickwork to be kept wet all the time for at least seven days (IS 2212:1991 cl. 11.10). Note the date each wall was built." },
            { title: "Frames square and upright, hold-fasts in", body: "Measure both diagonals of the frame: in a square frame with equal sides opposite, they match. See the hold-fasts before they are covered." },
            { title: "Main door frame the largest", body: "Compare it with every other frame before it is fixed." },
            { title: "Lintels long enough", body: "About 150 mm resting on the wall at each end (one guide)." },
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "How far may one part of a wall rise above the rest?", back: "One metre (IS 2212:1991 cl. 11.1.4)." },
            { front: "How long is brickwork kept wet?", back: "In hot, dry weather, all the time for at least seven days. Brickwork in mud mortar is not cured (IS 2212:1991 cl. 11.10)." },
            { front: "How much does a lintel rest on the wall?", back: "About 150 mm at each end (one guide)." },
            { front: "Why are frames fixed as the wall rises?", back: "The hold-fasts get built into the brickwork, so nothing finished is broken open later." },
            { front: "Why soak a few bricks and break them?", back: "To find the shortest time in which water gets right through the brick. Bricks are laid with a dry skin and a damp inside." },
            { front: "Trap: may any inner door be bigger than the main door?", back: "No. Matsya Purana 255.18: no door is finer or larger than the main door." },
            { front: "Trap: is the even count of doors from the old texts?", back: "No old text that was read gives it. It comes from present-day guides and Telugu columns." },
            { front: "About how many bricks in 100 sq ft of 9 inch wall?", back: `About ${Math.round(nine.bricks)} without spare, with 230 × 70 mm faces and 10 mm joints. Measure your own bricks.` },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/upper-floors-and-terrace", title: "Upper floors, terrace and water tank", why: "The stage before: the frame these walls fill." },
            { href: "/house-construction/plumbing-and-drainage", title: "Plumbing and drainage", why: "The stage after: pipes go into the sleeves and chases left now." },
            { href: "/vastu/main-door-and-gate", title: "Main door and gate", why: "Where on the plan the main door goes." },
            { href: "/house-construction/materials", title: "Cement, steel, sand, bricks and water", why: "How to check the bricks before they go into the wall." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Summary">
        <KeyIdeas
          items={[
            { title: "Even and level", body: "Full mortar beds, filled joints, no part more than a metre above the rest, ends stepped back." },
            { title: "Wet for a week", body: "In hot, dry weather brickwork is kept wet for at least seven days. How long bricks soak is found by a test on site." },
            { title: "Frames first", body: "Frames stand upright and square before the wall closes around them. Iron hold-fasts are coated and built in." },
            { title: "Main door", body: "The old texts ask for care at the third rite, raising the door, and let no door be finer or larger than the main door. A door above a door is disputed." },
            { title: "Sources differ", body: "Window size: two present-day guides say opposite things. Even counts: present-day guides and Telugu columns, not an old text." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          {
            level: "Easy",
            q: "Your mason wants to raise one wall to window-lintel height today, before the others are started. What do you say?",
            a: `No. The lintel is ${ftIn(lintel)} above the floor, so that wall would stand more than a metre above the rest. Raise the walls together and step back the ends where work stops.`,
          },
          {
            level: "Easy",
            q: "Which door of the house should be the largest, and who says so?",
            a: "The main door. The Matsya Purana (255.18) says no door is finer or larger than it.",
          },
          {
            level: "Medium",
            q: "Your mason asks how many hours to soak the bricks. What do you say?",
            a: "A note in IS 2212:1991 (cl. 10) gives a way to find the time on site: soak bricks for different times, break them and see how far the water went. Soak just long enough for water to get right through, and lay the bricks dry on the skin.",
          },
          {
            level: "Medium",
            q: "A home has 10 windows. Does it pass the count rule?",
            a: "Ten is even, but it ends in zero, so it does not pass. The rule comes from present-day guides and Telugu columns. No old text that was read gives it.",
          },
          {
            level: "Medium",
            q: "What must be ready before the wall reaches the lintel level?",
            a: "The door and window frames, upright and square with their hold-fasts built in, and lintels long enough to rest about 150 mm on the wall at each end (one guide).",
          },
          {
            level: "Hard",
            q: "Your upper-floor front door will sit exactly above the ground-floor one. Is that a Vastu fault?",
            a: "Sources disagree. The Matsya Purana (255.16) calls a door above a door the mouth of Death. A Telugu column advises keeping upper doors where the lower ones are. Both cannot be kept for one door, so decide with your consultant before the frames are made.",
          },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Old texts, read in the Sanskrit: Brihat Samhita of Varahamihira, chapter 53, and the Matsya Purana chapters 255 and 256. Brickwork: IS 2212:1991 (cl. 10, 11.1.1,
        11.1.2, 11.1.4, 11.1.6, 11.7, 11.8, 11.10 and 11.11), read in the edition published online; the engineer follows the edition in
        force. The brick size used for counting is the non-modular one that IS 1077:1992 also allows (cl. 6.1.2). The mortar mix, the joint thickness
        and the mesh are from builders&apos; guides; the grout under a beam and the lintel bearing are each from one guide. Vastu:
        present-day guides, a present-day book, Telugu-language Vastu columns and pages. No practising pandit and no structural engineer
        has reviewed this lesson.
      </Callout>
    </>
  );
}
