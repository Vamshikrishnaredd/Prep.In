import Link from "next/link";
import { HouseSection, SECTION_LAST } from "@/components/build/house-section";
import { EngRules, SourceKey, VastuRules } from "@/components/build/sources";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { COST_SHARE, FINISH_RULES, PLASTER, plumbingRules, STAGES, STAGE_NOTE } from "@/lib/build/rules";
import { STRUCT_NOTE } from "@/lib/build/sample";
import { PaintWait, PlasterCalc, TileCalc, TradeOrder } from "./widgets/finishes";

const FINISH_STAGE = STAGES.find((s) => s.id === "finish") ?? STAGES[0];
const FINISH_COSTS = COST_SHARE.filter((c) => ["Brickwork and plaster", "Flooring and tiles", "Doors, windows and woodwork", "Painting"].includes(c.part));

export default function Lesson() {
  return (
    <>
      <Lead>
        The frame stands, the walls are up, and the pipes and conduits are in. The house looks nearly ready, but {FINISH_STAGE.weeks[0]} to {FINISH_STAGE.weeks[1]} rough weeks of work are still left.
        This lesson is about the finishes: plaster, floors, doors, windows and paint. The order of these jobs matters more than anything else.
      </Lead>

      <BigIdea
        hook="Finish from hidden to visible, and from wet and dusty to clean."
        because="Each job covers or dirties something. If it comes at the wrong time, you break or repaint what was already done."
      >
        <HouseSection upTo={SECTION_LAST} highlight={["walls", "floor"]} ariaLabel="The sample house cut from west to east, with walls and floors highlighted for the finishing stage" />
      </BigIdea>
      <p className="text-sm opacity-75">
        Where we are: the last building stage, on the same sample house. {STRUCT_NOTE}
      </p>

      <Callout kind="note" title="Who decides what">
        The structural engineer designs the structure. Sizes, steel and depths come from the drawings, not from this lesson. Local building rules come first.
      </Callout>

      <Section id="order" title="The order of the trades" eyebrow="Start here">
        <p>
          A <strong>trade</strong> is one kind of skilled work, with its own workers: the mason (మేస్త్రీ), the tiler, the carpenter, the painter. On your site they must come one after another. Two words you
          will hear: <strong>waterproofing</strong> is a layer that stops water going through, and a <strong>conduit</strong> is the pipe that electric wires run inside.
        </p>
        <p>Try to build the order yourself. Tap a job that can be done now. More than one order is right.</p>
        <TradeOrder />
        <p>Finishing also takes a large part of the money. These shares of the total house cost are estimates from one builders&apos; guide, not prices for your house. The first row also counts the brickwork.</p>
        <CompareTable head={["Part", "Share of total"]} rows={FINISH_COSTS.map((c) => [c.part, `${c.low} to ${c.high}%`])} />
        <p className="text-sm opacity-75">About the weeks at the top of this page: {STAGE_NOTE}</p>
      </Section>

      <Section id="vastu" title="What Vastu says at this stage" eyebrow="Vastu">
        <p>There are only a few Vastu rules for this stage here. Each one in this list comes from a single present-day source. None of them is quoted from an old text.</p>
        <SourceKey kind="vastu" />
        <VastuRules lesson="finishes" />
        <p>
          <strong>Floors:</strong> one present-day book asks for a fall from the south-west to the north-east. No other guide that was read asks for sloped room floors. A <strong>fall</strong> is a gentle slope, so that water runs one way. A toilet floor has
          its own job: its water must reach the <strong>floor trap</strong>, the drain opening in the floor. The builders&apos; rule is that a wet floor falls to its floor trap, wherever the trap is.
        </p>
        <p>
          <strong>Our own note, not a rule from any source:</strong> these two rules can pull apart, and no source that was opened reconciles them. A wet floor has to drain, so its fall goes to the trap.
          Where the plan lets the trap sit on the north or east side of the wet floor, both are kept.
        </p>
        <p>
          <strong>Ceilings and cupboards:</strong> a Telugu page says ceilings are painted white. A Telugu newspaper column puts built-in cupboards into the south and west walls. Colours and interiors are
          taught in the Vastu lesson <Link className="font-medium text-indigo-700 underline" href="/vastu/interiors">Inside each room</Link>.
        </p>
        <p>
          <strong>Before the house-warming:</strong> one present-day guide asks for paint and electrical fittings to be finished before it.
        </p>
      </Section>

      <Section id="plaster" title="Plaster" eyebrow="Walls and ceilings">
        <p>
          <strong>Plaster</strong> is a thin layer of cement mortar (cement, sand and water) spread on a wall (గోడ) or ceiling. It gives a flat face and protects the brick. A{" "}
          <strong>coat</strong> is one layer.
        </p>
        <p>Before the first coat, the mason prepares the wall:</p>
        <StepsList
          items={[
            { title: "Rake the joints", body: "Scrape the mortar lines between bricks a little, so the plaster can grip." },
            { title: "Clean and wet the wall", body: "Dust stops the grip. A dry wall sucks water out of the mortar." },
            { title: "Fix mesh where brick meets concrete", body: "A strip of wire mesh over every such joint, so a crack does not show there later." },
            { title: "Make level dots", body: "Small spots of mortar set at the right depth. The mason fills up to them, so the face comes out flat." },
            { title: "Ceiling first, then walls", body: "Two builders' guides say so, without giving a reason. A likely one: mortar dropping from the ceiling would spoil a finished wall." },
          ]}
        />
        <EngRules title="Plaster: the standard and the guides" rules={PLASTER.rules.map((r) => (r.src === "IS" ? { ...r, cite: PLASTER.cite } : r))} />
        <p>Now try the numbers. Make the plaster thicker than the limit and watch the verdict. Change the mix and watch the bags of cement.</p>
        <PlasterCalc />
        <Trap
          title="a thick coat of plaster can put a crooked wall right"
          wrong="The wall leans, so the mason puts on far more than 20 mm to make the face straight."
          right="Check the wall is straight while it is being built. Keep two coats to about 20 mm in all."
          why="One guide counts thick coats, put on to hide an uneven wall, among the causes of cracks in plaster."
        />
        <QuickCheck
          question="The mason wants 20 mm of plaster on a concrete ceiling, the same as on the walls. What do you say?"
          options={["Fine, the same figure everywhere", `No, keep a concrete ceiling to ${PLASTER.soffitMaxMm} mm or less`, "No, make it thicker, about 25 mm", "Only the mix matters, not the thickness"]}
          answer={1}
          explanation={`${PLASTER.cite} limits plaster on a concrete ceiling to ${PLASTER.soffitMaxMm} mm. The ${PLASTER.threeCoatMaxMm} mm figure is the limit for three coats.`}
        />
      </Section>

      <Section id="floors" title="Floors and tiles" eyebrow="Wet rooms first">
        <p>
          Start with the toilets. The <strong>flood test</strong> means filling the waterproofed toilet floor with water and watching the ceiling below. No tile is laid until nothing shows damp below.
          The plumbing lesson explains the pipes under this floor.
        </p>
        <EngRules title="Before and during tiling" rules={[...plumbingRules("toilet").filter((r) => r.rule.startsWith("Each toilet floor")), ...FINISH_RULES.filter((r) => /floor|tiles/i.test(r.rule))]} />
        <p>
          Tiles are laid on a <strong>screed</strong>, a bed of mortar. One guide lays the screed to the slope and tests the slope by pouring water on it, before the tiles. Now count the tiles for a room of the sample house.
          Change the tile size and see how many places need cutting.
        </p>
        <TileCalc />
        <p>Our own tip, not from a source: buy the spare tiles with the main lot, so that you have them for cutting, breakage and later repairs.</p>
        <Trap
          title="we can tile now and test the toilet for leaks later"
          wrong="Lay the tiles to save a few days. Flood the floor afterwards."
          right="Waterproof, flood 25 to 50 mm deep for 24 to 48 hours (builders' guides; one asks for 48 to 72), check below, then tile."
          why="A leak found after tiling can only be reached by breaking the tiles."
        />
      </Section>

      <Section id="woodwork" title="Doors and windows" eyebrow="Woodwork">
        <p>
          The <strong>frame</strong> is the fixed part built into the wall. The <strong>shutter</strong> is the part that swings. Frames of the door (తలుపు) and window (కిటికీ) went in with the walls.
          Shutters come now: one builders&apos; guide fits the door and window shutters after the plaster.
        </p>
        <p>
          Most present-day guides prefer <strong>teak</strong> for doors. The old text asks that no door of the house be finer or larger than the main door (Matsya
          Purana 255.18). Its rules on which trees to use are in the <Link className="font-medium text-indigo-700 underline" href="/house-construction/materials">materials lesson</Link>.
        </p>
        <p>
          When a shutter is hung, open and close it fully. It should not rub the frame or the new floor, and it should stay where you leave it. The old text counts a door that swings by itself as a fault
          (Matsya Purana 255.15–16).
        </p>
        <Trap
          title="hang the shutters early, so the house can be locked"
          wrong="Fix the polished shutters, then plaster around them."
          right="Fix frames with the walls. Hang the shutters after the plaster, as one builders' guide does."
          why="Plastering is wet work that splashes. A finished shutter in the room takes the splashes."
        />
      </Section>

      <Section id="paint" title="Putty and paint" eyebrow="Patience">
        <p>
          <strong>Putty</strong> is a smooth paste that fills tiny pits in the plaster. <strong>Primer</strong> is the first liquid coat that helps the paint hold. Then come two coats of paint. Both
          builders&apos; guides fix the fittings, such as taps, switches and lights, after the plaster. They do not say where the fittings come against the last coat of paint: ask your contractor, and
          see that finished walls are protected while the fitters work.
        </p>
        <EngRules title="Before the paint" rules={FINISH_RULES.filter((r) => /plaster|Putty/.test(r.rule))} />
        <QuickCheck
          kind="predict"
          question="Plastering ends today. What is the earliest day this lesson would let putty go on?"
          options={["Tomorrow, when it feels hard", `After ${PLASTER.wetDays} days`, "After two weeks", "After about five weeks"]}
          answer={3}
          explanation={`First ${PLASTER.wetDays} days of keeping it wet, then 28 days of drying (one paint maker's page; another guide asks for three to six months at the least). The sources do not say whether the wet week counts inside the 28 days. Adding them is this lesson's own cautious reading. Hard is not the same as dry. The figure below shows the dates.`}
        />
        <PaintWait />
      </Section>

      <Section id="checks" title="What you can check yourself" eyebrow="Owner's checks">
        <KeyIdeas
          items={[
            { title: "Flood test before tiles", body: "See the water standing in each toilet and look at the ceiling below. Do this before the tiles arrive." },
            { title: "Plaster wet for a week", body: "Visit and touch the wall. It should be damp for at least seven days, on holidays too." },
            { title: "A straight edge on the plaster", body: "Hold a long, straight bar flat on the wall in several directions. Look for gaps behind it." },
            { title: "A bucket of water on every wet floor", body: "All of it should run to the floor trap. A pool that stays means the fall is wrong." },
            { title: "Paint only on dry walls", body: "Note the date plastering ended. Look for damp patches before putty." },
            { title: "Every door closes freely", body: "No rubbing on the frame or floor, and locks that turn." },
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card aloud before you turn it.</p>
        <RecallCards
          cards={[
            { front: "What is the one rule behind the order of finishing work?", back: "Hidden work first, then wet and dusty work, then clean work. Nothing done should need breaking or redoing." },
            { front: "Most thickness for two coats of plaster? On a concrete ceiling?", back: "About 20 mm and not more for two coats. 15 mm on a concrete ceiling. (IS 1661:1972)" },
            { front: "How long is new plaster kept wet?", back: "At least seven days after the last coat, protected from extremes of temperature and weather. (IS 1661:1972 cl. 16.2)" },
            { front: "Which is plastered first, the ceiling or the walls?", back: "The ceiling. Two builders' guides say so, without a reason. A likely one: mortar falling from the ceiling would spoil finished walls." },
            { front: "Why is the toilet flood test done before tiles?", back: "A leak found after tiling can only be reached by breaking the tiles. No tile is laid until nothing shows damp below." },
            { front: "Is it fine to hide a crooked wall with thick plaster?", back: "No. One guide counts such thick coats among the causes of cracks. Get the wall straight while it is built." },
            { front: "How long does new plaster dry before putty and paint?", back: "One paint maker's page says 28 days. Another guide asks for three to six months at the least." },
            { front: "A toilet floor falls 1 in 100 over 2 m. What is the drop?", back: "2,000 mm ÷ 100 = 20 mm." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/walls-and-doors", title: "Walls, door frames and windows", why: "Straight walls and well-fixed frames decide how good the finishes can be." },
            { href: "/house-construction/plumbing-and-drainage", title: "Plumbing and drainage", why: "The pipes, traps and waterproofing that the tiles will cover." },
            { href: "/house-construction/griha-pravesha", title: "Final checks and griha pravesha", why: "The next stage: walk every room and close the defects." },
            { href: "/vastu/interiors", title: "Inside each room", why: "Where the bed, stove, pooja shelf and wardrobes go by Vastu." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Order", body: "Pipes and conduits tested, then plaster. Toilet floors flood-tested, then tiles: walls before floors. Paint after the tiles. Shutters and fittings after the plaster." },
            { title: "Plaster", body: "Mesh at concrete joints. Ceiling first. Two coats about 20 mm at most, 15 mm on a concrete ceiling, wet for seven days." },
            { title: "Floors", body: "Flood test first. The fall is made in the screed (one guide). Wet floors fall to the trap, at about 1 in 80 to 1 in 100 (one guide)." },
            { title: "Wood", body: "Frames with the walls, shutters after the plaster (one guide). Most guides prefer teak for doors." },
            { title: "Paint", body: "Plaster dries first: 28 days on one paint maker's page, three to six months in another guide. Thin putty coats, primer, two coats." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "Which work must be finished and tested before the plaster goes on?", a: "The pipes and conduits inside the walls. The water lines are pressure-tested first, because the plaster hides them." },
          { level: "Easy", q: "What do you do to a brick wall before plastering it?", a: "Rake the joints, clean and wet the wall, fix mesh at every joint with concrete, and make level dots. Check that pipes and conduits are in and tested." },
          { level: "Medium", q: "The mason stops watering the plaster after three days because it looks hard. Is that all right?", a: "No. IS 1661:1972 (cl. 16.2) asks for at least seven days of keeping it wet after the last coat, protected from extremes of temperature and weather. Looking hard does not mean the job is done." },
          { level: "Medium", q: "How do you check a finished toilet floor?", a: "Pour water on it. All of it should run to the floor trap. One guide gives a fall of about 1 in 80 to 1 in 100, and tests the slope by pouring water on the screed before the tiles." },
          { level: "Hard", q: "The contractor wants to paint two weeks after plastering, to finish before the house-warming date. What do you say?", a: "Plaster needs seven wet days and then drying time before putty and paint: 28 days on one paint maker's page, three to six months in another guide (counting the 28 days after the wet week is this lesson's own cautious reading). Vastu guidance from one source asks for paint to be done before the house-warming, so plan the date around the drying time. Do not cut the drying time to fit the date." },
          { level: "Hard", q: "Why can a wrong order of work cost money even if each worker does good work?", a: "Each job hides or damages another. Tiles laid before the flood test may have to be broken. Shutters hung before the plaster take its splashes. Paint on plaster that has not dried is put on too early. The order protects finished work." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Engineering: IS 1661:1972 (cl. 7.3.2 and 16.2), read in the edition published online, for plaster thickness and curing; builders&apos; guides for the order of work, the preparation and the flood
        test; a single guide or maker&apos;s page each, and marked so, for the plaster mix, the single-coat limit, the falls, the putty, the order of the paint coats, the 28 days and the cost shares. Parts
        of the order of work are fixed by no page that was opened, and the lesson says where. Vastu: a present-day book, a present-day guide, a Telugu page and a Telugu newspaper column for the finishing rules; most present-day guides for teak; the Matsya Purana (255.15–16 and 255.18)
        for the doors, read in the Sanskrit, in our own translation. Quantities are estimates by arithmetic. No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
