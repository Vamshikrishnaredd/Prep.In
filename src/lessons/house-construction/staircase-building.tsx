import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { RecallCards } from "@/components/lesson/recall-cards";
import { QuickCheck } from "@/components/lesson/quick-check";
import { EngRules, VastuRules } from "@/components/build/sources";
import { HousePlan } from "@/components/build/house-plan";
import { FLOOR_TO_FLOOR, STAIR, STAIR_RUNS } from "@/lib/build/sample";
import { CURING, FT_PER_M, STAIRS, STAIR_BUILD, STRIP_NOTE, STRIP_TIMES, curingDays, inToMm, stairSteps } from "@/lib/build/rules";
import { ftIn } from "@/lib/vastu/rules";
import { FlightSide, OddStep, StepCounter, TurnFigure } from "./widgets/staircase-building";

const CODE = STAIRS.code;
const [FIRST, SECOND] = STAIR.flights;
const STEP_MM = inToMm(STAIR.riserIn);
const TREAD_MM = inToMm(STAIR.treadIn);
const GOING_FT = ((FIRST - 1) * STAIR.treadIn) / 12;
const RISE_FT = (FIRST * STAIR.riserIn) / 12;
const SLAB_FT = Math.hypot((FIRST - 1) * STAIR.treadIn, (FIRST - 1) * STAIR.riserIn) / 12;
const ANGLE = Math.round((Math.atan2(STAIR.riserIn, STAIR.treadIn) * 180) / Math.PI);
const WIDTH_IN = STAIR.widthFt * 12;
const WIDTH = `${Math.floor(WIDTH_IN / 12)} ft ${WIDTH_IN % 12 === 4.5 ? "4½" : WIDTH_IN % 12} in`;
const WIDTH_M = (STAIR.widthFt / FT_PER_M).toFixed(2);
const TEN = stairSteps(10);
const SLAB_PROPS = STRIP_TIMES.find((t) => t.key === "slab-props-short")?.days;

function PartsPicture() {
  return (
    <svg viewBox="0 0 260 190" className="mx-auto my-5 h-auto w-full max-w-sm" role="img" aria-label="A flight of steps on a sloping slab, with a landing at the top">
      <polygon points="20,170 20,142 55,142 55,114 90,114 90,86 125,86 125,58 160,58 160,30 250,30 250,78 160,78 45,170" fill="#d4d8de" stroke="#27272a" strokeWidth="1.5" strokeLinejoin="round" />
      <text x="203" y="22" textAnchor="middle" fontSize="12" fill="#27272a">
        Landing
      </text>
      <line x1="90" y1="86" x2="90" y2="114" stroke="#f97316" strokeWidth="4" />
      <text x="82" y="100" textAnchor="end" fontSize="12" fill="#27272a">
        Riser
      </text>
      <line x1="90" y1="86" x2="125" y2="86" stroke="#2563eb" strokeWidth="4" />
      <text x="104" y="76" textAnchor="middle" fontSize="12" fill="#27272a">
        Tread
      </text>
      <text x="150" y="128" fontSize="12" fill="#27272a">
        Waist slab
      </text>
      <line x1="147" y1="122" x2="108" y2="108" stroke="#71717a" strokeWidth="1" />
      <text x="24" y="186" fontSize="11" fill="#71717a">
        One flight: the steps from floor to landing
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Your family will climb these stairs every day, often in the dark and with something in their hands. A staircase is a sloping concrete slab with steps on it. In this lesson you check its count, its turn and its steel.
      </Lead>

      <BigIdea
        hook="A staircase is a slab laid on a slope: count the upright faces, keep every one the same, and turn right as you climb, as the old text asks."
        because="The slab carries the load, so its bars matter like any slab's. The foot expects the same height each time, so one different step can trip you."
      >
        <HousePlan width={220} plot rooms={false} site={["stair", "gate"]} ariaLabel="Where we are: the outside staircase in the front open space of the sample plot, on the west" />
      </BigIdea>

      <Section id="parts" title="The parts of a stair" eyebrow="Basics">
        <p>Learn these words first. You will hear them from the engineer and the mason (మేస్త్రీ).</p>
        <PartsPicture />
        <CompareTable
          head={["Word", "What it means"]}
          rows={[
            ["Step (మెట్లు, steps)", "One climb: up once, then forward."],
            ["Riser", "The upright face of a step. Its height is how far you climb."],
            ["Tread", "The flat part you put your foot on. Its depth is how far you move forward."],
            ["Flight", "A run of steps with no rest in between."],
            ["Landing", "The flat platform between two flights. You rest and turn there."],
            ["Waist slab", "The sloping slab under the steps. It holds them up."],
            ["Headroom", "The clear height above a step to whatever is over your head."],
          ]}
        />
      </Section>

      <Section id="count" title="The count and the code" eyebrow="Arithmetic first">
        <p>
          These lessons fix one rule: each step is <strong>{STAIR.riserIn} inches</strong> high ({Math.round(STEP_MM)} mm). So the number of steps is the floor-to-floor height divided by {STAIR.riserIn} inches. <strong>Floor to floor</strong> means from the top of one finished floor to the top of the next.
        </p>
        <p>
          The sample house: {ftIn(FLOOR_TO_FLOOR)} is {FLOOR_TO_FLOOR * 12} inches. {FLOOR_TO_FLOOR * 12} ÷ {STAIR.riserIn} = {(FLOOR_TO_FLOOR * 12) / STAIR.riserIn} steps. The number is odd, which the old text asks for.
        </p>

        <QuickCheck
          kind="predict"
          question="Floor to floor is 10 ft, and every step must be exactly 6 in. How many steps, and does the count keep the old text's rule of an odd number?"
          options={["20 steps, and it keeps the rule", "20 steps, but an even count breaks the rule", "21 steps of exactly 6 in"]}
          answer={1}
          explanation={`120 ÷ 6 = 20, which is even. ${TEN.risers} steps would be about ${TEN.riserIn.toFixed(2)} in each, not 6 in. To keep 6 in, change the floor height, for example to ${ftIn(FLOOR_TO_FLOOR)}. Try it in the figure below.`}
        />

        <StepCounter />

        <Trap
          title="the landing is one more step"
          wrong={`${FIRST} steps, then the landing as one more, then ${SECOND} steps: ${FIRST + 1 + SECOND} steps, an even number.`}
          right={`Count the risers, the upright faces: ${FIRST} up to the landing and ${SECOND} from the landing to the floor. Total ${FIRST + SECOND}.`}
          why="The last riser of the first flight brings you onto the landing. The landing is already counted by that riser."
        />

        <SubHeading>What the building code asks</SubHeading>
        <EngRules
          title="Stair figures for a home"
          src="IS2"
          rules={[
            { rule: `Riser at most ${CODE.maxRiserMm} mm. Our ${STAIR.riserIn} in step is ${Math.round(STEP_MM)} mm.` },
            { rule: `Tread at least ${CODE.minTreadMm} mm. Our ${STAIR.treadIn} in tread is ${Math.round(TREAD_MM)} mm.` },
            { rule: `Width at least ${CODE.minWidthM.toFixed(1)} m. Our stair is ${WIDTH} (${WIDTH_M} m).` },
            { rule: `At most ${CODE.maxRisersPerFlight} risers in one flight. Ours have ${FIRST} and ${SECOND}.` },
            { rule: `Headroom ${CODE.headroomM} m. Ask the engineer to check it on the drawing, and measure it on site.` },
          ]}
          foot="These are National Building Code figures as construction guides quote them. The code text was not read for this lesson: check the current code with your engineer."
        />
        <p>Now change the step itself. See what happens to the slope, the slab and the two code checks.</p>
        <FlightSide />
      </Section>

      <Section id="build" title="How it is built" eyebrow="On site">
        <p>
          The mason and the carpenter make a sloping mould, the bar bender ties the steel, and the concrete is poured. The staircase is part of the ground-floor work, along with the beams (దూలం) and the roof slab. Here is the order to watch:
        </p>
        <StepsList
          items={[
            { title: "Sloping mould and props", body: "Sheets carry the waist slab. Props hold the sheets up." },
            { title: "Steel", body: "The main bars run up along the slope. At the bend into the landing they are crossed and anchored (fixed well past the bend)." },
            { title: "Pour, cure, wait", body: "Concrete goes in, then stays wet. Ask the engineer when the props under the flight may go." },
          ]}
        />
        <Callout kind="definition" title="Why cross the bars at the bend?">
          A bar in tension (being pulled) tries to become straight. At an inside bend, a single bent bar can pull straight and burst out of the concrete. Crossed bars, each anchored, cannot do that. This detail comes from one builders&apos; guide. The engineer&apos;s drawing shows it for your stair.
        </Callout>

        <EngRules title="Building rules for the flight" rules={STAIR_BUILD} />

        <p>
          <strong>Curing</strong> means keeping new concrete wet so it gains strength. {CURING.cite} asks for at least {curingDays("OPC")} days with ordinary cement (OPC) and {curingDays("PPC")} days with blended cement such as PPC. For props, its table of stripping times (cl. 11.3.1) names columns, walls, slabs, beams and arches, not staircases. Under a slab spanning up to 4.5 m it gives {SLAB_PROPS} days. {STRIP_NOTE} For the stair itself, two builders&apos; pages, which are not independent of each other, keep the formwork for 21 days. Ask your engineer when the props under the flight may go.
        </p>

        <QuickCheck
          question="Where the flight meets the landing, what should the main bars do?"
          options={["Bend smoothly as one bar and carry on", "Stop exactly at the bend", "Cross each other and be anchored past the bend"]}
          answer={2}
          explanation="Crossed and anchored bars cannot straighten and burst out of the concrete. Check this before the pour, because nobody can see it after."
        />

        <SubHeading>The floor finish changes two steps</SubHeading>
        <p>Tiles or stone add height. They change the first and last riser of a flight. Set three thicknesses and see.</p>
        <OddStep />

        <Trap
          title="if the concrete steps are equal, the finished steps are equal"
          wrong={`Cast every riser at ${Math.round(STEP_MM)} mm, then lay 25 mm of finish on the upper floor only. The last riser is now ${Math.round(STEP_MM + 25)} mm.`}
          right="Tell the engineer the finish thickness of both floors and of the steps before the mould is made. After tiling, measure every riser again."
          why="A finish on a floor or a step moves its top surface up. A riser is the gap between two finished surfaces."
        />
      </Section>

      <Section id="vastu" title="What Vastu says about the stair" eyebrow="Vastu">
        <VastuRules lesson="staircase-building" />
        <p>
          <strong>The old text.</strong> {STAIRS.old}
        </p>
        <p>
          <strong>The count.</strong> An odd count is from the old text. A further rule, that the count divided by 3 should leave 2 (11, 17, 23), is one tradition&apos;s addition. Present-day guides disagree: several suggest 9, 15 or 21, and one guide says the count should be even. The sample&apos;s {STAIR.risers} is odd, so it keeps the old text and the guides that name 21. It does not keep the divide-by-3 tradition. At {STAIR.riserIn} in a step, 17 steps would mean a floor height of {ftIn((17 * STAIR.riserIn) / 12)} and 23 steps {ftIn((23 * STAIR.riserIn) / 12)}.
        </p>
        <p>
          <strong>The turn.</strong> Clockwise means you turn to your right as you climb. The clockwise climb is from the old text, the Mayamata.
        </p>
        <p>
          <strong>The side.</strong> Most present-day guides and Telugu columns place a staircase <em>inside</em> the house in the south, west or south-west part, never in the north-east or at the centre. For a staircase <em>outside</em> the house, three present-day guides give a corner of the front that depends on the facing. For a north-facing house it is the north-west corner of the front. One guide says south-east or north-west for every house. No old text that was read names a side.
        </p>
        <p>
          <strong>The climb.</strong> Most present-day guides also ask that the climb rise towards the south or the west, so it starts from the north or the east end. The old text gives only the turn.
        </p>
        <p>
          <strong>The space below.</strong> Most present-day guides allow ordinary storage only: no pooja, kitchen, toilet or locker. Two Telugu columns, probably by one writer, add that where a wide, double-height stair leaves a void (an opening in the slab) on the south or west, a cut-out of the slab on the opposite side balances it. Any cut in a slab is the engineer&apos;s decision first.
        </p>
        <p>The outcomes that Vastu attaches to these rules are the tradition&apos;s claims, not findings of science. Where to put the stair on the plan is taught in the Vastu lesson on staircases. Now check the turn:</p>
        <TurnFigure />
      </Section>

      <Section id="sample" title="The sample house&apos;s stair" eyebrow="Putting it together">
        <p>
          The stair is outside the house, in the front open space on the west. This house faces north, and the north-west corner of the front is where three present-day guides put an outside staircase for such a house. It stays out of the north-east.
        </p>
        <p>
          The first flight climbs west beside the house, you turn right at the landing, and the second flight comes back east. That is clockwise, as the old text asks. The first flight rises towards the west, as most present-day guides ask. The second flight has to come back towards the east, as in any staircase whose two flights double back.
        </p>
        <p>
          The same two flights are climbed a second time, from the first floor to the terrace: {STAIR.risers} more steps, built with the upper floor in the same way. A small stair-head room covers the top, where the stair opens on to the roof.
        </p>
        <CompareTable
          head={["Item", "Figure"]}
          rows={[
            ["Floor to floor", ftIn(FLOOR_TO_FLOOR)],
            ["Climbed", `${STAIR_RUNS} times: ground to first floor, then first floor to the terrace`],
            ["Steps (risers)", `${STAIR.risers} of ${STAIR.riserIn} in`],
            ["Flights", `${FIRST} and ${SECOND}`],
            ["Tread", `${STAIR.treadIn} in`],
            ["Width", WIDTH],
            ["Flight 1: risers, treads", `${FIRST} and ${FIRST - 1}`],
            ["Flight 1: going (length flat)", ftIn(GOING_FT)],
            ["Flight 1: rise", ftIn(RISE_FT)],
            ["Slope", `about ${ANGLE}°`],
            ["Sloping slab under the treads", `about ${ftIn(SLAB_FT)}`],
          ]}
        />
        <SubHeading>What you can check yourself</SubHeading>
        <StepsList
          items={[
            { title: "Before the mould is made", body: "Count the steps on the drawing. The count should be odd, with each step 6 in." },
            { title: "On the drawing and on site", body: "Climbing it, you turn right: clockwise." },
            { title: "Before the pour", body: "Ask the engineer to show the crossed bars at the bend." },
            { title: "After the pour", body: "Curing every day. Ask the engineer before any prop under the flight is removed." },
            { title: "After the tiles", body: "Measure every riser with a tape, the first and last most carefully." },
          ]}
        />
        <Callout kind="note" title="The engineer designs the stair">
          The structural engineer designs the staircase. Slab thickness, bar sizes and spacing come from the drawings, not from this lesson. Local building rules come first.
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say the answer before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "How do you count the steps from floor to floor?", back: "Floor-to-floor height ÷ riser height. Count risers, the upright faces." },
            { front: "10 ft 6 in at 6 in a step: how many steps?", back: "126 ÷ 6 = 21 steps." },
            { front: "What does the Mayamata ask of a stair?", back: "An odd number of steps and a clockwise climb (21.94–95)." },
            { front: "Code figures: riser and tread?", back: "Riser at most 190 mm, tread at least 250 mm (National Building Code, as guides quote it)." },
            { front: "Why are the bars crossed at the bend into the landing?", back: "So they cannot straighten under pull and burst out of the concrete." },
            { front: "Why measure the risers again after tiling?", back: "Floor finishes change the first and last riser, and an uneven step trips people." },
            { front: "Is the landing an extra step in the count?", back: "No. The riser that brings you onto the landing already counts it." },
            { front: "Do 20 steps of exactly 6 in keep the old rule?", back: "No, 20 is even. Change the floor height, for example to 10 ft 6 in (21 steps)." },
            { front: "Where do three present-day guides put the outside stair of a north-facing house?", back: "At the north-west corner of the front. Never in the north-east. No old text names a side." },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/staircases-and-floors", title: "Staircases and floors (Vastu)", why: "Where the stair goes on the plan." },
            { href: "/house-construction/slab-and-beams", title: "Beams and the roof slab", why: "The stage before: the staircase is built as part of that work." },
            { href: "/house-construction/upper-floors-and-terrace", title: "Upper floors, terrace and water tank", why: "The next stage, where the stair leads." },
            { href: "/house-construction/finishes", title: "Plaster, floors, woodwork and paint", why: "Tiles change the first and last riser." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Count", body: `Height ÷ ${STAIR.riserIn} in, and the answer should be odd. Sample: ${STAIR.risers} steps in flights of ${FIRST} and ${SECOND}.` },
            { title: "Code", body: `Riser ≤ ${CODE.maxRiserMm} mm, tread ≥ ${CODE.minTreadMm} mm, width ≥ ${CODE.minWidthM.toFixed(1)} m, ≤ ${CODE.maxRisersPerFlight} risers a flight, headroom ${CODE.headroomM} m (National Building Code, as guides quote it).` },
            { title: "Steel", body: "Main bars along the slope, crossed and anchored at the bend (one guide). The drawing decides sizes." },
            { title: "Equal steps", body: "Allow for floor finishes, then measure every riser after tiling." },
            { title: "Vastu", body: "Odd and clockwise (old text). Inside stair: south, west or south-west. Outside stair: a corner of the front that depends on the facing. Storage only below (most guides)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What is the difference between a riser and a tread?", a: "The riser is the upright face of a step, its height. The tread is the flat part you stand on, its depth." },
          { level: "Easy", q: "What holds the steps up?", a: "The waist slab, a sloping reinforced concrete slab under the steps. Its thickness and steel come from the structural drawing." },
          { level: "Medium", q: `Floor to floor is ${ftIn(FLOOR_TO_FLOOR)}. How many 6 in steps, and why two flights?`, a: `${FLOOR_TO_FLOOR * 12} ÷ 6 = ${STAIR.risers}. A flight has at most ${CODE.maxRisersPerFlight} risers (building code as guides quote it), so the sample uses ${FIRST} and ${SECOND} with a landing.` },
          { level: "Medium", q: "Why should all risers be equal?", a: "Your foot expects the same height each time, so a step that differs can trip you. Floor finishes can make the first and last riser uneven, so measure after tiling." },
          { level: "Hard", q: `A mason says ${STAIR.risers} steps is wrong because divided by 3 it leaves 0. What do you say?`, a: `It is odd, which the old text (Mayamata 21.94–95) asks for, and several guides name 21. The rule of leaving 2 is one tradition's addition; the old text does not have it. A family that holds it must change the floor height, for example ${ftIn((23 * STAIR.riserIn) / 12)} for 23 steps of 6 in, before the design is fixed. 23 steps also need two flights within the limit: ${Math.ceil(23 / 2)} and ${Math.floor(23 / 2)}.` },
          { level: "Hard", q: `Flight 1 has ${FIRST} risers of ${STAIR.riserIn} in and treads of ${STAIR.treadIn} in. What are its going and the sloping length under the treads?`, a: `It has ${FIRST - 1} treads: going ${(FIRST - 1) * STAIR.treadIn} in = ${ftIn(GOING_FT)}. Over those treads it rises ${(FIRST - 1) * STAIR.riserIn} in. Sloping length = √(${(FIRST - 1) * STAIR.treadIn}² + ${(FIRST - 1) * STAIR.riserIn}²) ≈ ${ftIn(SLAB_FT)}.` },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Old text: the Mayamata (21.94–95), read in the Sanskrit; the translation is our own. Stair sizes: the National Building Code as construction guides quote it, not read in its own text. Curing and prop times: IS 456:2000 with its amendments, cl. 13.5.1, 11.3, 11.3.1 and 11.3.2, in the edition published online. The waist slab and the crossed bars: a single builders&apos; guide. Pouring with the floor slab and 21 days of formwork: two builders&apos; pages that are not independent of each other. The rest of the Vastu: present-day guides and Telugu-language Vastu columns; the point about a void comes from two Telugu columns, probably by one writer. No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
