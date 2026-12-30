import { EngRules, VastuRules } from "@/components/build/sources";
import { HouseSection } from "@/components/build/house-section";
import { Callout, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ANTI_TERMITE_NOTE, COLUMN_NOTE, COLUMN_RULES, CURING, curingDays, inToMm, LAP_RULES, PLINTH_RULES, POUR_RULES, SEISMIC_NOTE, SEISMIC_NOTE_SHORT, STRIP_TIMES } from "@/lib/build/rules";
import { CARELESS_COLUMNS, COLUMNS, columnVerdict, LEVELS, PLINTH_STEPS, STRUCT, STRUCT_NOTE } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";
import { ColumnChecker, LapPlacer, LinkSpacing, PitToFloor } from "./widgets/columns-and-plinth";

const SAMPLE = columnVerdict(COLUMNS);
const CARELESS = columnVerdict(CARELESS_COLUMNS);
const [WIDE_IN, DEEP_IN] = STRUCT.columnIn;
const SIDE_MM = 230;
const LIMIT_12 = Math.min(SIDE_MM, 16 * 12, 300);
const CLEAR_FT = LEVELS.firstFloor - STRUCT.beamIn / 12 - LEVELS.floor;
const CLEAR_M = inToMm(CLEAR_FT * 12) / 1000;
const LIFTS = Math.ceil(CLEAR_M / 1.5);
const PLINTH_MM = Math.round(inToMm(LEVELS.floor * 12));

export default function Lesson() {
  return (
    <>
      <Lead>
        The footings are in the ground. Now the house comes up: short columns, a beam that links them at floor level, and earth filled between them. A mistake here is hidden for good within a few weeks.
      </Lead>
      <Lead>
        This lesson shows how to check a column before it is cast. It also shows what Vastu asks about where the columns stand and how many there are.
      </Lead>

      <BigIdea
        hook="Columns carry the house, links hold the column bars, and the plinth beam links the columns at floor level."
        because="In a concrete frame the walls carry no load. So the columns must be right before anything stands on them."
      >
        <HouseSection width={320} upTo={3} highlight={["stub", "plinthBeam"]} ghost ariaLabel="Where we are: short columns and the plinth beam, the rest of the house still to come" />
      </BigIdea>

      <Callout kind="note" title="Who decides the sizes">
        The structural engineer designs the structure. Column sizes, steel and depths come from the drawings, not from this lesson. Local building rules come first. {STRUCT_NOTE}
      </Callout>

      <Section id="column" title="What a column does" eyebrow="Basics">
        <p>
          A <strong>column</strong>, or pillar (స్తంభం), is an upright post of concrete with steel bars inside. It stands on a footing, the wide pad at the bottom of the pit. A <strong>beam</strong> (దూలం) is a level member that joins columns. Columns and beams together are the <strong>frame</strong> of the house.
        </p>
        <p>
          Our sample house has {SAMPLE.count} columns of {WIDE_IN} × {DEEP_IN} inches, on three lines from west to east: A, B and C. The <strong>plinth</strong> is the raised base of the house. Its top is the ground floor, {ftIn(LEVELS.floor)} above the ground outside.
        </p>
        <p>
          The <strong>column schedule</strong> is a table in the structural drawing. It gives the size of each column, the number and size of its bars, and the spacing of its links. Ask for your copy before the steel work starts.
        </p>
      </Section>

      <Section id="steel" title="Its steel and its box" eyebrow="Before the pour">
        <p>
          A column has two kinds of steel. <strong>Main bars</strong> stand upright. <strong>Links</strong> (also called ties or rings) are thin closed loops tied around the main bars at regular gaps. <strong>Cover</strong> is the thickness of concrete between the steel and the outside face. Small concrete <strong>cover blocks</strong> hold the steel at that distance.
        </p>
        <EngRules title="Column steel: the rules to build by" rules={COLUMN_RULES} foot={COLUMN_NOTE} />
        <Callout kind="note" title="Does the earthquake code apply to your house?">
          {SEISMIC_NOTE}
        </Callout>
        <QuickCheck
          kind="predict"
          question={`A ${SIDE_MM} × 300 mm column has 12 mm main bars. What is the widest gap allowed between links?`}
          options={["300 mm", `${SIDE_MM} mm`, `${LIMIT_12} mm`, "400 mm"]}
          answer={2}
          explanation={`Take the least of three: the smaller side (${SIDE_MM} mm), 16 times the bar (${16 * 12} mm) and 300 mm. The answer is ${LIMIT_12} mm. That is the general rule of IS 456. Where the earthquake code applies, links are closer still. Change the bar size in the figure below to see the limit move.`}
        />
        <p>Choose a column, bars and hooks, then slide the gap. Each line shows whether that choice passes.</p>
        <LinkSpacing />
        <Trap
          title="A link with 90° hooks is good enough"
          wrong="The two ends of the link are bent at a right angle, because it is quicker to bend."
          right="Where the earthquake code applies, both ends are bent 135°, into the core of the column. Each end is at least 10 link diameters long and not under 75 mm (IS 13920:1993)."
          why="The core is the concrete inside the links. A hook turned into it has a grip there. A 2016 edition is in force: the engineer&apos;s drawing follows the current code and settles it."
        />

        <SubHeading>Lapping the bars</SubHeading>
        <p>
          Column bars are joined as the house goes up. A <strong>lap</strong> joins two bars by tying them side by side for some length. A lap is the weak spot of a bar, so its place matters. Move the lap below and watch the two checks.
        </p>
        <LapPlacer />
        <Trap
          title="Lap all the bars just above the floor"
          wrong="Every bar stops a little above the floor slab, and all the new bars are tied there."
          right="Where the earthquake code applies, laps sit in the middle half of the column height, and not more than half the bars are lapped at one level. Everywhere, laps are staggered and kept away from the most stressed places as far as possible."
          why="IS 13920:1993 cl. 7.2.1 and IS 456 cl. 26.2.5. Just above the floor is the easiest place for the worker, so you must look for it."
        />
        <EngRules title="Lap rules" rules={LAP_RULES} src="IS" foot={SEISMIC_NOTE_SHORT} />

        <SubHeading>The box and the pour</SubHeading>
        <p>
          <strong>Shuttering</strong> is the box that holds wet concrete in shape. Check that it stands <strong>plumb</strong>, which means truly upright: hang a weight on a string beside it. From floor to beam our ground-floor column is about {ftIn(CLEAR_FT)} ({CLEAR_M.toFixed(2)} m). As a general guide, concrete is not dropped more than 1.5 m (IS 456 cl. 13.2), so such a column is filled in at least {LIFTS} <strong>lifts</strong> (parts, one after another), each one vibrated.
        </p>
        <EngRules title="Pouring and compacting" rules={POUR_RULES} src="IS" />
        <p>
          The side forms of a column may come off after {STRIP_TIMES[0].time} (IS 456 cl. 11.3.1, ordinary Portland cement, 15°C or warmer). Then the column is <strong>cured</strong>, kept wet so the concrete gains strength: at least {curingDays("OPC")} days with OPC cement and {curingDays("PPC")} days with PPC or PSC ({CURING.cite}). {CURING.how}
        </p>
      </Section>

      <Section id="vastu" title="The first pillar and the Vastu of pillars" eyebrow="Vastu">
        <p>
          The Matsya Purana (256.10–11) asks for a Vastu worship at five times. The second is <strong>raising the pillar</strong>: today, starting the first column.
        </p>
        <VastuRules lesson="columns-and-plinth" />
        <p>
          <strong>The rite.</strong> The Matsya Purana (256.11) and the Brihat Samhita (53.112–113) place the first pillar at the south-east, decked with garlands and cloth, with worship. In our sample house that is column C4. Naming C4 is our own reading of the plan. A priest names the day and the muhurtham (ముహూర్తం, the auspicious time).
        </p>
        <p>
          <strong>Number.</strong> The Narada Purana (1.56.592) asks for an even number of pillars. Guides and a Telugu page say the same, and one adds that the count should not end in zero. Our {SAMPLE.count} keeps all of this.
        </p>
        <p>
          <strong>Place.</strong> A <strong>marma</strong> is a vital point of the site. To find them, the house is divided into 81 squares, 9 × 9. The Brihat Samhita (53.57–66) names six slanting lines across this grid, and their nine meeting points are the most vital. The exact middle of each square is a vital point too. Each point is one eighth of a square in size. We draw every line from the middle of one deity&apos;s square to the middle of the other&apos;s; that way of drawing it is the lesson&apos;s working.
        </p>
        <p>
          <strong>Brahma&apos;s place</strong> is the middle ninth of the house. The old text asks that Brahma at the centre be guarded and kept clean (Brihat Samhita 53.57–66). The plain rule &quot;no pillar inside it&quot; comes from present-day guides and a Telugu page. One of the guides allows a structural column there, but not a full wall. In the sample, columns B2 and B3 stand beside Brahma&apos;s place, at the corners of the lobby. On their wall lines their faces would reach 4 in into it. So each is set 6 in off its line, away from the centre, and stands 2 in clear. An owner can ask for a small change like this while the column drawing is still on paper. Ask for it then, not after the pits are dug.
        </p>
        <p>
          <strong>Door and shape.</strong> No pillar stands in front of the main door (Matsya Purana 255.12). In our house the B line of columns is moved 3 inches west so that the column clears the door frame: the door keeps its Vastu place. The old texts name square, eight-sided, sixteen-sided, thirty-two-sided and round pillars, square first (Brihat Samhita 53.28; Matsya Purana 255.2–3). A {WIDE_IN} × {DEEP_IN} column is an oblong, which that list does not name. The rules gathered for this lesson do not rule on it, so ask your consultant if it matters to you.
        </p>
        <QuickCheck
          kind="predict"
          question="A mason sets 15 columns on a neat grid: 3 lines one way and 5 the other, evenly spaced. What is wrong by Vastu?"
          options={["Nothing: an even grid is a balanced grid", "Only that 15 is odd", "15 is odd, and one column stands on the exact centre: Brahma's place and a vital point", "There are too few columns"]}
          answer={2}
          explanation={`The careless grid has ${CARELESS.count} columns, an odd number, and the old text asks for even. ${CARELESS.inBrahma.join(", ")} stands in Brahma's place (present-day guides), and ${CARELESS.onMarma.join(", ")} on a vital point (Brihat Samhita). B1 also stands in front of the main door (Matsya Purana 255.12). Switch to "Careless" in the figure below to see it.`}
        />
        <ColumnChecker />
        <Callout kind="note" title="When to check this">
          Check the column positions on the drawing, before any pit is dug. After the columns are cast it is too late. Safety stays first: a column is never moved or removed on site without the structural engineer.
        </Callout>
      </Section>

      <Section id="plinth" title="Plinth beam and damp-proof course" eyebrow="Floor level">
        <p>
          The <strong>plinth beam</strong> runs from column to column at floor level. Builders&apos; guides say it links the columns and spreads the load of the ground-floor walls, which limits cracks from uneven settlement. In the sample house it is {STRUCT.plinthBeamIn[0]} × {STRUCT.plinthBeamIn[1]} inches, an illustration only.
        </p>
        <p>
          Before it is cast, mark the floor level on every column with a <strong>water level</strong>: a clear tube filled with water, whose two ends always show the same height.
        </p>
        <p>
          The <strong>damp-proof course</strong> (DPC) is a layer on top of the plinth that stops damp from the ground climbing into the walls. It is laid before the walls start.
        </p>
        <EngRules title="Plinth rules" rules={PLINTH_RULES} />
      </Section>

      <Section id="filling" title="Filling and floor level" eyebrow="Up to the floor">
        <p>
          The space inside the plinth is filled with earth in layers of not more than 250 mm (one guide). Each layer is watered and <strong>rammed</strong>, which means beaten down hard. The top of the filling is then treated against termites, before the base of the floor is laid (IS 6313 part 2:2001 cl. 7.4; the standard calls that base the sand bed or sub-grade).
        </p>
        <p>
          The sample floor is {PLINTH_STEPS} steps (మెట్లు) of 6 inches: {ftIn(LEVELS.floor)}, or {PLINTH_MM} mm, just over the 450 mm that one guide quotes from the National Building Code. Another guide gives 300 mm as the least and 450 to 600 mm as better. {PLINTH_STEPS} is odd. The Mayamata (21.94–95) asks for an odd number of steps in a staircase. We apply that staircase rule here to the entry steps.
        </p>
        <p>
          The old texts say a house raised at the north-east brings loss of wealth and of sons, and the ground is made to fall towards the north-east (Brihat Samhita 53.115; Matsya Purana 256.27). One present-day book wants the floor itself to slope from the south-west down to the north-east. One present-day guide wants the thresholds on the south and west higher than those on the east and north. A floor cast level, with the ground outside falling towards the north-east, is not raised at the north-east, but it does not give the slope that book asks for. Settle that with your consultant.
        </p>
        <PitToFloor />
        <Callout kind="note" title="Going deeper: the termite standard">
          {ANTI_TERMITE_NOTE}
        </Callout>
      </Section>

      <Section id="checks" title="What you can check yourself" eyebrow="On site">
        <StepsList
          items={[
            { title: "Count and size the bars", body: "Compare with the column schedule, column by column." },
            { title: "Measure the link spacing", body: "Use a tape, and compare with the drawing. Where the earthquake code applies, links along a lap are no more than 150 mm apart." },
            { title: "Look at the hooks", body: "Both ends bent 135° into the core, not at a right angle." },
            { title: "Find the cover blocks", body: "They should be on all four sides, so the steel cannot touch the box." },
            { title: "Hang a plumb line", body: "Check that the box is truly upright before the pour." },
            { title: "Look where the bars are lapped", body: "Staggered, as the drawing shows. Where the earthquake code applies: in the middle half of the height, with not more than half the bars at one level." },
            { title: "Mark the floor level", body: "On every column, with a water level, before the plinth beam is cast." },
            { title: "Watch the filling", body: "Layers of not more than 250 mm (one guide), each watered and rammed. No black cotton soil." },
          ]}
        />
        <p>The hook and lap figures are from IS 13920:1993. A 2016 edition is in force: the engineer&apos;s drawing follows the current code and settles it.</p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Cover the back of each card, answer aloud, then turn it.</p>
        <RecallCards
          cards={[
            { front: "Widest gap between column links?", back: "The least of: the smaller side of the column, 16 × the thinnest main bar, or 300 mm (IS 456)." },
            { front: "Fewest and thinnest main bars in a rectangular column?", back: "Four bars, each at least 12 mm. The steel must also be 0.8% to 6% of the cross-section." },
            { front: "230 × 300 column, 12 mm bars: link gap limit?", back: "192 mm, because 16 × 12 = 192 is less than 230 and 300." },
            { front: "Why are link hooks bent 135°?", back: "So both ends go into the concrete core and have a grip there (IS 13920:1993)." },
            { front: "Where may column bars be lapped?", back: "Under the earthquake code (seismic zones III, IV and V): in the middle half of the height, with not more than half the bars at one level (IS 13920:1993 cl. 7.2.1)." },
            { front: "Are 90° hooks and laps at the floor all right?", back: "Not where the earthquake code applies. It asks for 135° hooks, and for laps in the middle half of the column." },
            { front: "How high does the floor stand above the ground?", back: "At least 450 mm (National Building Code, as one guide quotes it; another guide gives 300 mm as the least). Sample house: 1'6\", three steps." },
            { front: "What does Vastu ask of pillars?", back: "Even number, none on a vital point (old texts). None in Brahma's place (present-day guides)." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/foundation", title: "Digging and the foundation", why: "The footings that these columns rise from, and the bars cast into them." },
            { href: "/house-construction/slab-and-beams", title: "Beams and the roof slab", why: "The next stage: columns to roof height, then beams and slab." },
            { href: "/vastu/vastu-purusha-mandala", title: "Vastu Purusha Mandala", why: "The grid of squares behind the vital points and Brahma's place." },
            { href: "/vastu/main-door-and-gate", title: "Main door and gate", why: "Why the door keeps its place and the column moves." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Steel", body: "At least 4 bars of 12 mm or more. Links at least 6 mm, 40 mm cover, hooks at 135°." },
            { title: "Spacing and laps", body: "Link gap: least of the smaller side, 16 bar diameters, 300 mm. Under the earthquake code links are closer, and laps sit in the middle half with not more than half the bars at one level." },
            { title: "Casting", body: `Box plumb, concrete not dropped more than about 1.5 m, vibrated, cured at least ${curingDays("OPC")} days (OPC) or ${curingDays("PPC")} (PPC).` },
            { title: "Plinth", body: "Plinth beam links the columns; floor at least 450 mm up (National Building Code, as one guide quotes it); damp-proof course; rammed layers of not more than 250 mm (one guide); termite treatment on top of the filling, before the base of the floor is laid." },
            { title: "Vastu", body: "Old texts: first pillar at the south-east, an even count, none on a marma or before the main door. Present-day guides: none in Brahma's place." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What does the plinth beam do?", a: "It links the columns at floor level and spreads the load of the ground-floor walls, which limits cracks from uneven settlement." },
          { level: "Easy", q: "How many pillars should a house have by the old text?", a: "An even number (Narada Purana 1.56.592). One present-day source adds that the count should not end in zero." },
          { level: "Medium", q: "A column is 230 × 300 mm with 16 mm bars. What link gap may the mason use?", a: "By the general rule of IS 456, no more than 230 mm: 16 × 16 = 256 mm and 300 mm are larger, so the smaller side decides. Where the earthquake code applies (IS 13920:1993), no more than half the smaller side, 115 mm, and closer still near each beam joint. Along a lap the links are then no more than 150 mm apart. The drawing gives the figure." },
          { level: "Medium", q: "Is four bars of 12 mm enough for a 9 × 12 inch column?", a: "It meets the minimum number and size, but by our arithmetic it gives about 0.66% steel in a 230 × 300 mm section. That is under the 0.8% of IS 456 (cl. 26.5.3.1). Ask the engineer to check the schedule." },
          { level: "Medium", q: "Why is a tall column not filled in one drop?", a: "Concrete that falls too far can separate: the stone leaves the mortar. As a general guide the standard takes 1.5 m as the most it may drop (IS 456 cl. 13.2). So it is placed in lifts and vibrated." },
          { level: "Hard", q: "Your plan shows a column near the middle of the house. How do you judge it by Vastu?", a: "See if any part of it is inside the middle ninth (Brahma's place, present-day guides). Then see if it covers a point where the named lines meet, or the middle of a square (vital points, Brihat Samhita). Change it only on the drawing, with the structural engineer." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Old texts, read in the Sanskrit: Brihat Samhita ch. 53, Matsya Purana ch. 255 and 256, Narada Purana 1.56 and Mayamata 21.94–95. Also present-day Vastu guides and a Telugu page; the floor slope is from one present-day book, and the thresholds and the north-east pillar shapes are each from one guide. Engineering: IS 456:2000 (cl. 10.3, 10.3.1, 11.3.1, 13.2, 13.3, 13.4, 13.5.1, 26.2.1.1, 26.2.5, 26.2.5.1, 26.4.2.1, 26.5.3.1 and 26.5.3.2), IS 13920:1993 with its amendment (cl. 1.1.1, 3, 7.1.1, 7.1.2, 7.2.1, 7.3.3, 7.4.1 and 7.4.6), IS 1893 (part 1):2002 (Annex E, the list of towns) and IS 6313 (part 2):2001 (cl. 7.4). The plinth beam&apos;s work and the damp-proof course are from builders&apos; guides. The filling layers and black cotton soil are from one guide. The 450 mm floor height is a National Building Code figure as one guide quotes it, and the 300 mm figure is another guide&apos;s. Newer editions of some standards exist. No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
