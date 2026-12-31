import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ROOM_RULE } from "@/lib/vastu/rules";
import { BedHeadDial, FacingPicker, FindTheFaults, KitchenPlacer } from "./widgets/interiors";

/** The drawing below is shared with the Telugu lesson, which passes its own words. */
type Words = { t?: (text: string) => string };
const same = (text: string) => text;

export function SleepPicture({ t = same }: Words) {
  return (
    <svg viewBox="0 0 220 200" className="h-auto w-full max-w-sm" role="img" aria-label={t("A bedroom seen from above, north at the top. The head of the bed is at the south wall and the feet point north.")}>
      <text x={110} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">{t("N ↑")}</text>
      <rect x={40} y={26} width={140} height={150} fill="none" stroke="currentColor" strokeWidth={3} />
      <rect x={44} y={70} width={60} height={104} rx={6} fill="#ffffff" stroke="#27272a" strokeWidth={2} />
      <rect x={53} y={148} width={42} height={20} rx={8} fill="#008a17" />
      <circle cx={74} cy={135} r={9} fill="#e4e4e7" stroke="#27272a" />
      <line x1={74} y1={124} x2={74} y2={84} stroke="#27272a" strokeWidth={5} strokeLinecap="round" />
      <path d="M74 62 L74 36 M67 45 L74 35 L81 45" fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={86} y={52} fontSize={t === same ? 11 : 12} fill="currentColor">{t("feet")}</text>
      <text x={110} y={192} textAnchor="middle" fontSize={t === same ? 11 : 12} fill="currentColor">{t("head at the south wall")}</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        The right room in the right part of the house is only half the job. Vastu (వాస్తు) also says where things stand inside each
        room and which way you face when you use them. These are a tradition&apos;s rules, so this lesson tells you what the old text
        and the present-day guides say, and where they disagree.
      </Lead>

      <BigIdea
        hook="Sleep with your head to the south, look east when you cook, pray, eat or study, and keep the heavy things on the south and west."
        because="One way to remember it: Vastu treats the south and west as the heavy, closed sides, and the north and east as the light, open ones."
        mnemonic="Heavy goes south and west. Faces look east. The toilet seat is the odd one out: north or south."
      >
        <SleepPicture />
      </BigIdea>

      <Section id="bed" title="The bed" eyebrow="Bedroom">
        <p>
          &quot;Head to the south&quot; means this: <strong>the head end of the bed is at the south wall, so the sleeper&apos;s feet
          point north</strong>. That is the best position. East is the second choice. North is never used. A second old text
          agrees on the first two: the Vishnu Purana (3.11.112) commends the head to the east or the south and says the reverse
          brings illness.
        </p>
        <p>The bedroom ({ROOM_RULE.bed.telugu}) has a few more rules that present-day guides give:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Put the bed in the south-west part of the room.</li>
          <li>Do not put it under a beam (a thick support that shows below the ceiling).</li>
          <li>Do not put it in line with the door.</li>
          <li>No mirror should face it.</li>
          <li>Put the wardrobe on the south, south-west or west wall.</li>
        </ul>
        <QuickCheck
          kind="predict"
          question="North is ruled out for the head of the bed. What about west?"
          options={["Every source calls it the best", "Every source forbids it", "The sources disagree", "No source mentions it"]}
          answer={2}
          explanation="The old text (Brihat Samhita 53.124) forbids west along with north. Several present-day guides allow it. South or east keeps both happy. Try it in the figure below."
        />
        <BedHeadDial />
        <Trap
          title="'Head to the south' means the feet point south"
          wrong="The person lies with the feet towards the south wall. That puts the head to the north, the one position that is never used."
          right="The head end of the bed touches the south wall. The sleeper's feet point north."
          why="The rule always names where the head is, not where the feet or the eyes point."
        />
      </Section>

      <Section id="kitchen" title="Stove, sink and water" eyebrow="Kitchen">
        <p>
          Read the kitchen ({ROOM_RULE.kitchen.telugu}) as its own small 3 × 3 grid. The stove is fire, so it takes the south-east of
          the room. The cook faces east. Two guides also allow west, and south is avoided.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Sink: north or north-east, away from the stove.</li>
          <li>Drinking water: north-east.</li>
          <li>Heavy storage: south and west.</li>
          <li>Kitchen door: on the north, east or west.</li>
          <li>Fridge: the guides contradict each other. They share only one point: not the north-east.</li>
        </ul>
        <KitchenPlacer />
        <p>
          Which part of the house the kitchen itself should be in is a different question. See the lesson on rooms by zone.
        </p>
      </Section>

      <Section id="pooja" title="The pooja room" eyebrow="Worship">
        <p>Inside the pooja room ({ROOM_RULE.pooja.telugu}), the rules are about direction and space:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>The person praying faces east or north.</li>
          <li>Idols stand a little away from the wall.</li>
          <li>Idols do not face each other, and do not face the door.</li>
          <li>The door has two shutters (two panels that open from the middle).</li>
        </ul>
      </Section>

      <Section id="toilet" title="Toilet and bath" eyebrow="Bathroom">
        <p>
          The toilet ({ROOM_RULE.toilet.telugu}) breaks the usual &quot;east or north&quot; habit. The seat is set so that you face
          <strong> north or south</strong>, not east or west. Decide this before the plumbing is laid, because the drain pipe fixes
          the seat.
        </p>
        <CompareTable
          head={["Thing", "Where the guides put it"]}
          rows={[
            ["Wash basin", "North or east"],
            ["Shower", "North, north-east or east"],
            ["Floor slope", "Down towards the north or east"],
            ["Geyser (water heater)", "South-east"],
          ]}
        />
        <p>Use the figure below to check the seat. You can also switch it to cooking, worship, dining, study or the sofa.</p>
        <FacingPicker />
      </Section>

      <Section id="other-rooms" title="Hall, dining, study and small things" eyebrow="Rest of the house">
        <SubHeading>Where you sit</SubHeading>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Hall ({ROOM_RULE.living.telugu}): the sofa and heavy furniture go on the south and west walls, so people face north or
            east. The TV goes in the south-east or on the east wall.
          </li>
          <li>
            Dining: people face east or north. The Manu Smriti (2.52) names a result for every side when eating and forbids none:
            east long life, south fame, west wealth, north truth.
          </li>
          <li>Study ({ROOM_RULE.study.telugu}): the reader faces east or north.</li>
        </ul>
        <SubHeading>Locker, mirrors and clocks</SubHeading>
        <ul className="list-disc space-y-1 pl-5">
          <li>Locker or safe: its back to the south wall, so its door opens to the north. Two guides give this rule.</li>
          <li>Mirrors: on the north and east walls, but never facing the bed or the main door.</li>
          <li>Clocks: on the north or east wall.</li>
        </ul>
        <Trap
          title="any mirror on a north or east wall is fine"
          wrong="A mirror goes on the east wall, straight across from the bed."
          right="Pick a place on the north or east wall where the mirror does not face the bed or the main door."
          why="There are two separate rules. The mirror has to pass both."
        />
        <QuickCheck
          question="A locker stands with its back to the south wall. Which way does its door open?"
          options={["North", "South", "East", "West"]}
          answer={0}
          explanation="With the back to the south wall, the door looks the opposite way: north."
        />
      </Section>

      <Section id="faults" title="Fix this room" eyebrow="Practice">
        <p>Now check two drawn rooms yourself. Tap each thing and see whether it breaks a rule, and which one.</p>
        <FindTheFaults />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "Which way should the head of a bed be? Best and second best.", back: "Best: south (head at the south wall, feet pointing north). Second: east." },
            { front: "Which bed-head direction is never used, and which is disputed?", back: "Never: north. Disputed: west. The old text forbids both (Brihat Samhita 53.124); several present-day guides allow west." },
            { front: "Where do the stove, sink and drinking water go inside a kitchen?", back: "Stove: south-east. Sink: north or north-east, away from the stove. Drinking water: north-east." },
            { front: "Which way does the cook face?", back: "East. Two guides also allow west. South is avoided." },
            { front: "Which way should you face on a toilet seat?", back: "North or south. Not east or west." },
            { front: "Do the guides agree where the fridge goes?", back: "No. They contradict each other. The only shared point is: not the north-east." },
            { front: "Is any mirror on a north wall acceptable?", back: "No. It must also not face the bed or the main door." },
            { front: "Pooja room: which way do you face, and where do idols stand?", back: "Face east or north. Idols stand a little away from the wall, not facing each other or the door." },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/room-placement", title: "Rooms by zone", why: "Which part of the house each room belongs in." },
            { href: "/vastu/directions-and-elements", title: "Directions and elements", why: "Why the south-west is heavy and the north-east is light." },
            { href: "/vastu/defects-and-remedies", title: "Defects and remedies", why: "What to do when something is already in the wrong place." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See these rules applied to your own plot." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Bed", body: "Head south (best) or east. Never north. West is disputed. Bed in the south-west part of the room, not under a beam or in line with the door." },
            { title: "Kitchen", body: "Stove south-east, cook facing east. Sink north or north-east, drinking water north-east, heavy storage south and west." },
            { title: "Facing", body: "East or north for worship, dining and study. North or south on the toilet seat." },
            { title: "Heavy things", body: "Wardrobe and sofa on the south and west side. Locker back to the south wall, opening north." },
            { title: "Mirrors and clocks", body: "North or east walls. No mirror facing the bed or the main door." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What exactly does 'sleep with your head to the south' mean?", a: "The head end of the bed is at the south wall, so the sleeper's feet point north." },
          { level: "Easy", q: "Where does the stove go inside the kitchen, and which way does the cook face?", a: "The stove goes in the south-east of the room and the cook faces east. Two guides also allow west; south is avoided." },
          { level: "Medium", q: "A room only allows the bed head to the west or the north. What would you say?", a: "North is never used. West is disputed: the old text forbids it, while several present-day guides allow it. So west is the one some schools accept. If the bed can be turned to south or east, that satisfies everyone." },
          { level: "Medium", q: "A plan shows the sink right next to the stove on the south wall. What would you change?", a: "Keep the stove in the south-east and move the sink to the north or north-east, so the two are apart." },
          { level: "Medium", q: "A toilet seat is planned so that the user faces east. Is that right?", a: "No. The guides set the seat so that you face north or south. It is easier to turn it on paper, before the drain pipe is laid." },
          { level: "Hard", q: "In a bedroom the bed head is south, a mirror on the north wall faces the bed, and the wardrobe is on the east wall. List the faults.", a: "The bed head is right. The mirror is on an allowed wall but faces the bed, so it breaks a rule. The wardrobe belongs on the south, south-west or west wall, so the east wall is wrong too: two faults." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The bed-head ban on north and west is from the Brihat Samhita, chapter 53, verse 124, in N. C. Iyer&apos;s translation. The
        Vishnu Purana (3.11.112) and the Manu Smriti (2.52) were read in Sanskrit. The
        other rules here come from present-day Vastu guides, and some rest on only one or two of them. They are a tradition&apos;s
        rules, not proven science. They do not cover structure or safety: an engineer designs the building, and local building
        rules come first.
      </Callout>
    </>
  );
}
