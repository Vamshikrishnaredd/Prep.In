import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { Connections, BigIdea, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { FitLegend, ZoneMap } from "@/components/vastu/zone-map";
import { ROOM_RULE, SITE_RULE, STAIRS, STEP_IN } from "@/lib/vastu/rules";
import { ClimbAndTurn, OutsideStair, StepCalculator, UpperFloorQuarters } from "./widgets/staircases-and-floors";

/** The drawing is shared with the Telugu lesson, which passes its own words. */
const same = (text: string) => text;

export function StairPicture({ t = same }: { t?: (text: string) => string }) {
  return (
    <svg
      viewBox="0 0 240 230"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label={t("North-up house plan: stairs on the middle of the west side, climbing south and turning right, with the north-east corner kept open")}
    >
      <text x="120" y="16" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">{t("N ↑")}</text>
      <rect x="30" y="28" width="180" height="180" fill="none" stroke="#64748b" strokeWidth="2" />
      <rect x="146" y="32" width="60" height="50" fill="#e8f5e9" stroke="#008a17" strokeDasharray="4 3" />
      <text x="176" y="54" textAnchor="middle" fontSize="11" fill="#166534">{t("North-east")}</text>
      <text x="176" y="69" textAnchor="middle" fontSize="11" fill="#166534">{t("no stairs")}</text>
      <rect x="34" y="68" width="80" height="100" fill="#e2e8f0" stroke="#64748b" />
      <path d="M94 80 L94 152 L54 152 L54 96" fill="none" stroke="#008a17" strokeWidth="5" />
      <path d="M54 82 L46 98 L62 98 Z" fill="#008a17" />
      <text x="94" y="76" textAnchor="middle" fontSize="11" fill="#0f172a">{t("start")}</text>
      <text x="160" y="112" textAnchor="middle" fontSize="11" fill="currentColor">{t("climb south,")}</text>
      <text x="160" y="127" textAnchor="middle" fontSize="11" fill="currentColor">{t("turn right")}</text>
      <text x="120" y="224" textAnchor="middle" fontSize="11" fill="currentColor">{t("S")}</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A staircase (<strong>{ROOM_RULE.stair.telugu}</strong>, metlu) is a heavy part of the house, and Vastu has clear wishes for it. You will
        learn where it goes, how it climbs, how to count its steps, and what the guides say about upper floors, balconies and the roof.
      </Lead>

      <BigIdea
        hook="Put the stairs on the south or west side, climb towards the south or the west, turn to your right, and finish with an odd number of steps."
        because="The tradition keeps the south-west heavy and closed, and the north-east (ఈశాన్యం) light and open. A staircase belongs on the heavy side."
        mnemonic="Heavy side, right turn, odd count."
      >
        <StairPicture />
      </BigIdea>

      <Section id="floor-names" title="First, the floor names" eyebrow="Basics">
        <CompareTable
          head={["Name", "Meaning"]}
          rows={[
            ["G", "The ground floor alone."],
            ["G+1", "The ground floor plus one floor above it."],
            ["G+2, G+3", "The ground floor plus two or three floors above it."],
            ["Duplex", "One home on two floors, joined by a staircase inside the home."],
            ["Stilt floor", "An open ground level used for parking, with the home above."],
          ]}
        />
        <p>
          Vastu is a tradition. It does not check strength, safety or the law. A licensed engineer must design the structure and the stairs, and the
          local authority&apos;s setback and height rules come first.
        </p>
      </Section>

      <Section id="inside" title="The inside staircase: where it goes" eyebrow="Stairs">
        <p>
          Keep it on the <strong>south or west</strong> side. Never put it in the north-east or in the centre (బ్రహ్మస్థానం, the Brahmasthana). It
          should not touch the north or east outer walls, and it should not face the main door.
        </p>
        <ZoneMap fit={ROOM_RULE.stair.fit} size={280} ariaLabel="How well each zone suits an inside staircase, north at the top" />
        <FitLegend />
        <p>The sources disagree about the exact south-west corner:</p>
        <CompareTable
          head={["View", "Good places", "South-west corner"]}
          rows={[
            ["Most guides", "South-west first, then the west and south sides", "Best"],
            [
              "A Telugu guide",
              "Middle of the west, west part of the north-west, middle of the south, south part of the south-east",
              "The exact corner (నైరుతి) is bad",
            ],
          ]}
          caption="The middle of the west side or of the south side satisfies both views. That is why the map above rates the south and the west Best and the south-west corner only Good."
        />
        <p>
          The old texts do not settle this. None that was read says on which side of the house a staircase stands. The south and west sides come
          from present-day guides and Telugu practice.
        </p>
        <Callout kind="tip" title="Under the stairs">
          {STAIRS.under}
        </Callout>
      </Section>

      <Section id="climb-count" title="Climb, turn and step count" eyebrow="Stairs">
        <p>
          {STAIRS.climb} <em>Clockwise</em> here means as seen from above: you turn to your right as you go up. Spiral stairs are avoided.
        </p>
        <p>
          Two stair rules have an old text behind them. The Mayamata, the main South Indian text on building, says the steps are odd in number
          (21.94) and that the climb turns clockwise; the reverse, it says, brings ruin (21.95).
        </p>
        <ClimbAndTurn />
        <QuickCheck
          question="You start at the east end of a staircase and climb. At the landing you make one clockwise quarter turn. Which way do you walk now?"
          options={["North", "South", "East"]}
          answer={0}
          explanation="Starting at the east end, you climb towards the west. Facing west, your right hand points north. So a right turn takes you north."
        />
        <SubHeading>Counting the steps</SubHeading>
        <p>
          The <strong>riser</strong> is the height of one step. The <strong>tread</strong> is the flat part your foot stands on. The Vastu rule is
          about the count. Make it an <strong>odd</strong> number. An odd number never ends in zero, which the guides also ask for. One tradition
          adds: divided by three it should leave two, counting each floor on its own. That extra rule is in no old text that was read: the Mayamata
          asks only for an odd number.
        </p>
        <p>The sources do not fully agree. {STAIRS.conflict}</p>
        <p>
          These lessons and the plan maker work with a step <strong>{STEP_IN} inches</strong> high. The count then follows from the height of the
          floor. Take the height from one floor to the next in inches and divide it by {STEP_IN}.
        </p>
        <CompareTable
          head={["Floor to floor", "Steps of 6 in", "Odd?", "Leaves 2 when divided by 3?"]}
          rows={[
            ["9 ft 6 in", "19", "Yes", "No, it leaves 1"],
            ["10 ft", "20", "No: even, and it ends in zero", "Yes"],
            ["10 ft 6 in", "21", "Yes", "No, it leaves 0. Several guides name 21 all the same"],
            ["11 ft 6 in", "23", "Yes", "Yes"],
          ]}
          caption="With 6 in steps a floor of exactly 10 ft gives 20 steps, which fails the first rule. Make the floor 9 ft 6 in, 10 ft 6 in or 11 ft 6 in from floor to floor. The plan maker uses 10 ft 6 in: a room 10 ft high and the slab over it."
        />
        <QuickCheck
          kind="predict"
          question="Each step is 6 in high. Which floor gives a count that passes all three checks: odd, not ending in zero, and remainder 2 when divided by 3?"
          options={["9 ft 6 in: 19 steps", "10 ft: 20 steps", "10 ft 6 in: 21 steps", "11 ft 6 in: 23 steps"]}
          answer={3}
          explanation="23 is odd and 23 ÷ 3 leaves 2. 19 leaves 1 and 21 leaves 0. 20 is even. The calculator below shows why; try each count."
        />
        <StepCalculator />
        <Trap
          title="Any odd number of steps satisfies everyone"
          wrong={<p>“21 is odd, so 21 steps satisfy every guide.” 21 ÷ 3 leaves 0, so the tradition that wants a remainder of 2 does not accept it.</p>}
          right={
            <p>
              21 steps of 6 in suit a floor of 10 ft 6 in. They pass the odd rule, and several guides name 21. To pass the remainder rule as well,
              use 23 steps: a floor of 11 ft 6 in at 6 in a step.
            </p>
          }
        />
        <Trap
          title="Add up all the steps of the building, then check the number"
          wrong={<p>A G+2 house with 23 steps to each upper floor has 46 steps. “46 is even, so it is bad.”</p>}
          right={<p>The tradition that uses remainder 2 counts each floor on its own. Each floor has 23, which passes.</p>}
        />
        <Callout kind="note" title="Engineering, not Vastu">
          Figures quoted from summaries of the National Building Code: riser at most {STAIRS.code.maxRiserMm} mm, tread at least{" "}
          {STAIRS.code.minTreadMm} mm, width {STAIRS.code.minWidthM.toFixed(1)} m, at most {STAIRS.code.maxRisersPerFlight} risers in one flight, and
          headroom {STAIRS.code.headroomM} m. Check the current code with your engineer.
        </Callout>
      </Section>

      <Section id="outside" title="Outside stairs, and a word on lifts" eyebrow="Stairs">
        <p>
          An outside staircase reaches the upper floor without entering the ground floor home. Its corner depends on the facing, which is the side of
          the plot with the road. It is never in the north-east, and stairs that wrap round the building are avoided.
        </p>
        <OutsideStair />
        <Callout kind="note" title="Lift: little was found">
          Only two pages were found on lifts. They favour the north or east, accept the south-east and north-west, and avoid the south-west and the
          centre. The north-east is disputed. Treat this as thin advice.
        </Callout>
      </Section>

      <Section id="upper" title="Upper floors and duplex homes" eyebrow="Floors">
        <ul className="list-disc space-y-1 pl-5">
          <li>If you build only part of an upper floor, build it over the south-west. Leave the north and east open as terrace.</li>
          <li>Upper rooms should not be taller than the ground floor rooms.</li>
          <li>Bedrooms and study go upstairs. Living, dining and kitchen stay on the ground floor.</li>
          <li>In a duplex, the owner&apos;s bedroom is in the upper south-west. The pooja room stays on the ground floor.</li>
          <li>
            Do not place a toilet above or below the kitchen or pooja room.
          </li>
          <li>
            No rule was found for where an upper floor&apos;s own entrance door should be, with one exception. The old texts count a
            door directly above a door as a fault (Brihat Samhita 53.80; Matsya Purana 255.16). So where each floor is a home
            of its own, the upper entrance should not stand over the entrance below.
          </li>
        </ul>
        <UpperFloorQuarters />
        <Callout kind="note" title="Flats">
          The same room zones apply to a flat. The facing is said to be read standing inside the main door and looking out, but this could not be
          confirmed.
        </Callout>
      </Section>

      <Section id="balcony-roof" title="Balconies, terrace and roof" eyebrow="Floors">
        <CompareTable
          head={["Side", "Balcony or open terrace"]}
          rows={[
            ["North, east, north-east", "Good"],
            ["South and west", "Disputed. Some allow them if shaded."],
            ["South-west", "Avoid"],
          ]}
          caption="Keep the shape rectangular, with no cut corners."
        />
        <ul className="list-disc space-y-1 pl-5">
          <li>A sloping roof falls to the north or east and is highest at the south-west.</li>
          <li>A flat terrace drains from the south-west to the north-east, and the parapet (the low wall round the roof) is higher on the south and west. Both points come from one book only.</li>
          <li>
            The stair-head room (the small room over the top of the stairs) and the water tank go to the south, west or south-west. One book lists a
            stair cover in the south-west as a defect, so this is disputed.
          </li>
        </ul>
        <p>
          <strong>Overhead tank ({SITE_RULE.tank.telugu}).</strong> {SITE_RULE.tank.rule} Never the north-east. Avoid the south-east and the centre.{" "}
          {SITE_RULE.tank.conflict}
        </p>
      </Section>

      <Section id="stilt-basement" title="Stilt floor and basement" eyebrow="Floors">
        <Callout kind="note" title="Stilt: no rule was found">
          No Vastu rule for a stilt floor turned up. Use the parking rules instead. {SITE_RULE.parking.rule}
        </Callout>
        <Callout kind="note" title="Basement: little was found">
          Only two pages covered it. They put a basement under the north, east or north-east part only, never under the whole house, and do not use it
          for living. Ask your engineer about water and safety first.
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say the answer before you turn each card.</p>
        <RecallCards
          cards={[
            { front: "Which sides suit an inside staircase?", back: "South or west. Never the north-east or the centre. It should not touch the north or east outer walls." },
            { front: "Which way should the stairs climb and turn?", back: "Climb towards the south or west (start at the north or east end), and turn clockwise: to your right." },
            { front: "What is the step-count rule?", back: "An odd number, which also means it never ends in zero. One tradition also wants remainder 2 when divided by 3: 11, 17, 23." },
            { front: "Which stair rules are in an old text?", back: "Two, both in the Mayamata (21.94–95): an odd number of steps and a clockwise climb. The side of the house and the divide-by-three rule are not." },
            { front: "How many 6 in steps does a floor of 10 ft 6 in need?", back: "10 ft 6 in = 126 in. 126 ÷ 6 = 21 steps: an odd count. A 6 in step is well within the code figure of 190 mm (about 7.48 in)." },
            { front: "Why not a floor of exactly 10 ft with 6 in steps?", back: "120 ÷ 6 = 20 steps: even, and it ends in zero. Use 9 ft 6 in (19 steps), 10 ft 6 in (21) or 11 ft 6 in (23)." },
            { front: "Is every odd count accepted by all traditions?", back: "No. 15 and 21 are odd and some guides suggest them, but they leave no remainder when divided by 3." },
            { front: "Is the exact south-west corner good for stairs?", back: "Disputed. Most guides name south-west first; a Telugu guide calls the exact corner bad. Middle of west or south suits both." },
            { front: "Why build a partial upper floor over the south-west?", back: "The tradition wants the south-west heavy and high, and the north and east open and low. So leave terrace on the north and east." },
            { front: "What may go under a staircase?", back: "Ordinary storage only. No pooja, kitchen, toilet or locker." },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/room-placement", title: "Rooms by zone", why: "The staircase is one row of the same fit table as every room." },
            { href: "/vastu/site-layout", title: "Placing the house on the plot", why: "The same idea, open on the north and east, heavy on the south and west." },
            { href: "/vastu/construction-sequence", title: "Order of construction", why: "In present-day practice the south-west also rises first while you build. The old text lays its first stone at the south-east." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See the staircase rule applied to your own plot." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Place", body: "Inside stairs on the south or west. Never north-east or centre. The south-west corner is disputed." },
            { title: "Climb and count", body: "Rise towards south or west, turn right. Odd count; one tradition: 11, 17, 23. At 6 in a step: 19, 21 or 23 steps for floors of 9 ft 6 in, 10 ft 6 in or 11 ft 6 in." },
            { title: "Outside stairs", body: "North facing: north-west. East: south-east (or north-west). South and west: south-west. Never north-east." },
            { title: "Upper floors", body: "Partial floor over the south-west. Balconies north, east, north-east; avoid south-west." },
            { title: "Below", body: "Basement only under north, east or north-east (thin advice). No rule found for stilt floors." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What does G+2 mean?", a: "A ground floor plus two floors above it: three levels in all." },
          { level: "Easy", q: "Name two places where an inside staircase should never go.", a: "The north-east corner and the centre of the house." },
          {
            level: "Medium",
            q: "A plan shows stairs that start at the west end, climb east and turn left. What would you change?",
            a: "Start at the east (or north) end so the flight climbs west (or south), and turn clockwise, to the right, at the landing.",
          },
          {
            level: "Medium",
            q: "Your house faces south and you want outside stairs. Which corner do three guides agree on?",
            a: "The south-west corner of the front. One other guide says south-east or north-west for every house, so the two views differ here.",
          },
          {
            level: "Hard",
            q: "A floor is 11 ft high. A builder offers 17 steps. Is that fine?",
            a: "17 passes the counting rules, but each riser is 132 ÷ 17 ≈ 7.76 in, above the code figure of about 7.48 in. 23 steps give about 5.74 in and also pass the counting rules. Let the engineer check the space.",
          },
          {
            level: "Hard",
            q: "Where can you put a staircase so that both the Telugu guide and most other guides accept it?",
            a: "At the middle of the west side or the middle of the south side. These avoid the disputed south-west corner.",
          },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The stair, floor and balcony rules come from present-day Indian building and Vastu guides and a Telugu-language guide on stairs (TeluguOne).
        Some roof points come from a single book, and the sizes from summaries of the National Building Code of India. The Brihat Samhita, the
        oldest text these lessons use, has no stair rule. The odd count and the clockwise climb are in the Mayamata (21.94–95), which was read in
        Sanskrit; no old text that was read gives the side of the house or the divide-by-three rule. The 6 in step is the working size this site uses, not a Vastu
        rule. Results that the tradition promises are its own claims, not proven science.
      </Callout>
    </>
  );
}
