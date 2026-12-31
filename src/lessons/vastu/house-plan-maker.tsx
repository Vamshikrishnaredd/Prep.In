import { Callout, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { DEFAULT_INPUT, makePlan } from "@/lib/vastu";
import { FLOOR_HEIGHT } from "@/lib/vastu/geom";
import { DOOR_CHOICE, SOURCES, STEP_IN, ftIn, stairSteps } from "@/lib/vastu/rules";
import type { PlanInput } from "@/lib/vastu/types";
import { PlanMaker } from "./widgets/house-plan-maker";

/** The worked example for the car inside the ground floor, on this page and its Telugu version: the figures come from the plan maker itself. */
export function carInsideExamples() {
  const input: PlanInput = { ...DEFAULT_INPUT, frontage: 30, depth: 40, facing: "N", upper: 1, parking: "car", carInside: true, bayWidth: 11, floorBhk: [1, 2] };
  // wide: the same plot with smaller open spaces on the two sides, where a town allows them.
  return { sample: makePlan(input), wide: makePlan({ ...input, setbacks: { N: 5, E: 2.75, S: 3.25, W: 2 } }) };
}

export default function Lesson() {
  const steps = stairSteps(FLOOR_HEIGHT);
  const { sample, wide } = carInsideExamples();
  const bayText = sample.bay
    ? `On a 30 × 40 north-facing plot the house is ${ftIn(sample.house.w)} wide, and the bay comes to ${ftIn(sample.bay.width)} wide and ${ftIn(sample.bay.depth)} long inside its walls when you ask for 11 ft.`
    : "On a small plot the bay comes out narrower than the width you ask for.";
  const wideText =
    wide.bay && wide.bay.width >= 11
      ? ` With open spaces of ${ftIn(wide.setbacks.W)} on the west and ${ftIn(wide.setbacks.E)} on the east, where a town allows them, the house is ${ftIn(wide.house.w)} wide and the bay comes to ${ftIn(wide.bay.width)}.`
      : "";
  return (
    <>
      <Lead>
        This page puts the whole track to work. Give it the size of your plot, the side the road is on and the house you want. It draws the plan:
        rooms, doors, windows, staircase, gate, sump, borewell, septic tank and parking. Then it checks that drawing against every rule from the
        earlier lessons and shows the result, rule by rule.
      </Lead>

      <BigIdea
        hook="A good plan is not one rule followed perfectly. It is every rule checked, with every clash between rules shown openly."
        because="On a small plot the rules compete for the same few feet. The plan maker keeps the strongest rules first and tells you which lesser ones it had to give up, and why."
        mnemonic="Draw it. Then check all of it."
      />

      <Section id="make-a-plan" title="Make a plan" eyebrow="The tool">
        <p>
          Start with the plot. Pick a common size or type your own, then choose the side the road is on. Everything below the controls redraws as you
          change them.
        </p>
        <PlanMaker />
      </Section>

      <Section id="reading-the-drawing" title="How to read the drawing">
        <KeyIdeas
          title="What the marks mean"
          items={[
            { title: "North is at the top", body: "Always. The grey band is the road, and the gap in the plot line is the gate." },
            {
              title: "Dark bands are walls",
              body: "Outside walls are drawn 9 in thick and walls inside 4.5 in thick. The size written in a room is its inside size, east–west first.",
            },
            {
              title: "The dashed amber square is the centre",
              body: "It is the middle ninth of the house, the Brahmasthan. The plan keeps it as open floor wherever it can.",
            },
            {
              title: "Doors show which way they swing",
              body: "A door is drawn as its leaf with a dotted arc. The main door is brown, with an arrow pointing into the house.",
            },
            {
              title: "Blue, brown and purple",
              body: "Blue is water: the sump, the borewell and the roof tank. Brown is the septic tank. Purple is the staircase, and its arrow points up the stairs.",
            },
            {
              title: "Every floor has its own drawing",
              body: "Use the floor buttons above the drawing. The last one is the terrace, with the tank and the room over the staircase.",
            },
          ]}
        />
      </Section>

      <Section id="the-order" title="What it decides, and in what order">
        <p>The order matters, because an early choice limits every later one. This is the order the plan maker works in.</p>
        <StepsList
          items={[
            {
              title: "Open space around the house",
              body: "It leaves the open spaces a plot of your size usually needs, then adds a little more on the north than on the south and on the east than on the west. The house ends up towards the south-west. If the plot is too small for that, it says so and uses the smallest sizes.",
            },
            {
              title: "A layout with every room in an allowed zone",
              body: "It tries its layouts and keeps only those with no room in a zone marked Avoid or Never, with no toilet or staircase in the centre, and with the kitchen and stores kept out of the centre.",
            },
            {
              title: "The main door",
              body: `The door goes where the old text and the present-day guides agree. On a north wall that is ${DOOR_CHOICE.N.where}. It is also made the widest door of the house.`,
            },
            {
              title: "The staircase",
              body: `Inside the house for a duplex, outside for a home on each floor, behind the car bay when the car stands inside the ground floor, and never in the north-east. It is drawn with ${steps.risers} steps of ${STEP_IN} in for a floor ${ftIn(FLOOR_HEIGHT)} high.`,
            },
            {
              title: "The plot outside the house",
              body: "The gate goes in the good half of the road side. The sump and the borewell go in the north-east, or the north or east if the corner is taken. The septic tank goes as near the north-west as the plot allows; a check gives its distance from the water. Then parking and the tulsi.",
            },
            {
              title: "Inside the rooms",
              body: "Beds with the head to the south where the room allows, the stove in the south-east of the kitchen with the cook facing east, WC seats facing north or south, the idols on the east side, heavy seating on the south or west wall. Doors and windows are then counted.",
            },
            {
              title: "The check",
              body: "Every rule is checked on the finished drawing. Each line says Met, Note, Look again or Broken, gives the measurement, and names where the rule comes from.",
            },
          ]}
        />
        <Callout kind="note" title="When it changes your request">
          Sometimes the house you asked for does not fit with the rules kept: three bedrooms on a small plot, or a car where there is no room
          for it. The plan maker then draws the nearest house that does fit and lists what it changed in an amber box above the drawing. It never
          breaks a rule quietly to give you what you typed.
        </Callout>
      </Section>

      <Section id="floors-and-car" title="A different home on each floor, and the car inside">
        <p>
          People often want the floors to differ: a one-bedroom home on the ground floor, say, and two bedrooms on each floor above. For a house of
          two floors or more, switch on <strong>A different home on each floor</strong> and choose the bedrooms floor by floor.
        </p>
        <KeyIdeas
          title="What stays the same on every floor"
          items={[
            { title: "One outline", body: "The largest home sets the size of the house. A smaller home on another floor gets larger rooms, not a smaller floor." },
            { title: "One door line", body: "With the staircase outside, each upper home is entered from the stair landing, through a door that stands over the main door of the ground floor. That keeps the good door position on every floor, but it also puts a door above a door, which two old texts count as a fault. The list of checks marks it Look again and says how far the upper door would have to move." },
            { title: "No toilet over a kitchen or a pooja", body: "Each floor is checked against the floor above it. A mix of homes that would put a toilet over a kitchen or a pooja is not drawn; the nearest mix that keeps the rule is drawn, and the amber box says what changed." },
          ]}
        />
        <p>
          Many families also keep the car inside the building, in a covered bay on the ground floor, with a small home beside it and the larger homes
          above. Choose <strong>Car</strong>, then <strong>Inside the ground floor</strong>, and type the width you want for the bay. The plan maker
          puts the bay in the north-west corner, which is the first choice for vehicles, the common staircase behind it in the south-west, and a
          one-bedroom home on the east side with its main door in the good part of the north wall. The homes above are entered from the stair lobby.
        </p>
        <KeyIdeas
          title="What the car inside costs, said plainly"
          items={[
            {
              title: "The bay can be narrower than you asked",
              body: `The main door must stay in the good part of the north wall, just east of the middle, and the bay cannot cross it. ${bayText}${wideText} The amber box tells you how wide the house must be for the full width.`,
            },
            {
              title: "A second gate, in the weaker half",
              body: "The car needs a gate straight in front of its bay, and that falls in the north-west part of the road side. The gate rule wants every gate in the exalted half and a second gate smaller than the main one. No guide that was read allows this, so the check marks it Look again. The walking gate stays in the good part as the main gate.",
            },
            {
              title: "A strip of the bay on the centre",
              body: "On a house of ordinary width the walkway beside the car reaches the central ninth. The car itself stands against the outer wall, clear of the centre. The check shows how much.",
            },
            {
              title: "One bedroom on the ground floor",
              body: "The bay and the staircase take the west side, so the home beside them has one bedroom. Its kitchen is on the east and its toilet in the south-east: both are allowed places, not the best ones.",
            },
            {
              title: "North-facing plots only, so far",
              body: "On east, south and west facing plots the bay would take the south-east or the south-west, the first places for the kitchen and for the owner's bedroom. No layout that keeps every room rule beside it has been worked out yet, so the plan maker says so and places the car outside. A stilt floor keeps the car under the house on those plots.",
            },
            {
              title: "No guide speaks of it",
              body: "The pages on car porches that were read agree on avoiding the north-east and disagree on the south-west. None of them covers a bay inside the house with rooms above it. The plan maker applies the porch rule to the bay and says that in the check.",
            },
          ]}
        />
      </Section>

      <Section id="limits" title="What it cannot do for you">
        <Trap
          title="Handing this drawing to the mason"
          wrong="The plan maker gave me a plan, so building can start."
          right="Take the plan to a licensed engineer or architect. They decide the columns, beams, slab and foundation for your soil, the plumbing and electrical lines, and the drawing your local authority approves."
          why="Vastu says where things go. It does not say whether the building will stand, or whether your town will pass it."
        />
        <KeyIdeas
          title="Know the limits"
          items={[
            {
              title: "Rectangular plots with one road",
              body: "Corner plots with two roads, plots that are not rectangles, and plots whose sides do not run north–south and east–west are not drawn here.",
            },
            {
              title: "Your local rules come first",
              body: "The open spaces used here are only an example of what authorities ask for. Find your own town's figures and type them in.",
            },
            {
              title: "The site itself",
              body: "Slope, neighbouring buildings, the level of the road and a street that points at the plot all matter, and none of them can be typed in here. The lesson on choosing a plot covers them.",
            },
            {
              title: "The owner's star",
              body: "The Ayadi sum is shown for the outer size of the house, but a pandit also matches it to the owner's birth star. That part is not done here.",
            },
            {
              title: "Guides that disagree",
              body: "Where the schools differ, the check says so in its text. The plan follows the position most guides share and does not hide the others.",
            },
            {
              title: "Old texts that say something else",
              body: "Each room card and many checks carry a line, What the old texts say. Where the old texts differ from today's guides, as with the bed in the south and not the south-west, the plan follows today's practice and shows the old reading beside it.",
            },
            {
              title: "A door above a door",
              body: "Where every floor is a home of its own, the plan maker keeps each entrance at the same place, so the doors stand one above the other. Two old texts count that as a fault. The check says so, but the plan maker does not move the upper door.",
            },
            {
              title: "What the tradition promises",
              body: "Results such as wealth or health are the tradition's own claims. The plan maker checks positions and sizes, not outcomes.",
            },
          ]}
        />
      </Section>

      <Section id="lock-it-in" title="Use it well">
        <StepsList
          items={[
            { title: "Measure the plot yourself", body: "Use the sale deed or a tape, and stand on the plot with a compass to be sure which side the road is on." },
            { title: "Read the amber box first", body: "It lists everything that is different from what you asked for." },
            { title: "Open every floor", body: "The upper floors and the terrace have their own drawings and their own checks." },
            { title: "Read every “Look again”", body: "Each one names the rule, the measurement and the reason the plot could not keep it. Decide with your pandit whether it matters to you." },
            { title: "Change one thing at a time", body: "Try another facing, one bedroom fewer, or a stilt floor, and watch which checks change." },
          ]}
        />
        <Connections
          title="The lessons behind each part of the plan"
          items={[
            { href: "/vastu/main-door-and-gate", title: "Main door and gate", why: "Why the door and the gate sit exactly where they are drawn." },
            { href: "/vastu/site-layout", title: "Placing the house on the plot", why: "Why the house sits towards the south-west with more open ground on the north and east." },
            { href: "/vastu/room-placement", title: "Rooms by zone", why: "The table the plan maker uses to judge each room." },
            { href: "/vastu/water-and-drainage", title: "Water: borewell, sump, tanks and drains", why: "Where the sump, borewell, roof tank and septic tank go." },
            { href: "/vastu/staircases-and-floors", title: "Staircases and upper floors", why: "The place, the climb, the turn and the count of steps." },
            { href: "/vastu/interiors", title: "Inside each room", why: "Bed heads, the stove, WC seats and seating." },
            { href: "/vastu/ayadi-calculation", title: "Ayadi: the sums for house size", why: "What the Ayam note on the outer size means." },
            { href: "/vastu/defects-and-remedies", title: "Defects and what can be done", why: "What to do about a “Look again” that cannot be designed away." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          {
            level: "Easy",
            q: "The house in the drawing is not in the middle of the plot. It sits towards the south and west. Is that a mistake?",
            a: "No. The rule asks for more open ground on the north than on the south and on the east than on the west, so the house is pushed towards the south-west on purpose.",
          },
          {
            level: "Easy",
            q: "Why does a duplex get its staircase inside, and a home on each floor get it outside?",
            a: "A duplex is one home on two floors, so the family climbs inside it. With a home on each floor, the upper family must reach its door without walking through the home below, so the staircase stands outside.",
          },
          {
            level: "Medium",
            q: `The check says ${steps.risers} steps. Your floor is exactly 10 ft from floor to floor. What changes?`,
            a: `At ${STEP_IN} in a step, 10 ft is 20 steps, an even count, which the tradition avoids. Raise the floor to ${ftIn(FLOOR_HEIGHT)} for ${steps.risers} steps, or keep 10 ft and use ${stairSteps(10).risers} slightly shorter steps.`,
          },
          {
            level: "Medium",
            q: "On a small plot the check on open space says “Look again”. Should you reject the plan?",
            a: "Not by itself. It means the plot cannot keep the north and east more open than the south and west and still fit the home. The rooms can still be in their right zones. Read what was given up and decide with your pandit.",
          },
          {
            level: "Hard",
            q: "You asked for a car and the plan shows two-wheelers. What are your choices?",
            a: "A car on the ground needs a bay just inside the gate and space to walk past it, which a small plot cannot spare. You can accept two-wheelers, choose a stilt floor so the car stands under the house, or give up a bedroom to shorten the house.",
          },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The rules are the ones taught in this track. Where a rule could not be confirmed in a source that was opened and read, its check says so.
        The main sources:
        <ul>
          {SOURCES.map((s) => (
            <li key={s.key}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        Room sizes and staircase sizes follow summaries of the National Building Code of India. The {STEP_IN} in step is the working size this site
        uses, not a Vastu rule. The layouts themselves are this site&rsquo;s own; they are built to satisfy the rules and are not copied from any
        book.
      </Callout>
    </>
  );
}
