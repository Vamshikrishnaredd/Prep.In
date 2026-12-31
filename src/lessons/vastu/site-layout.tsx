import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DIRECTION, FACING_NAME, OPEN_SPACE_OLD, OUTSIDE_STAIR, SITE_RULE, ftIn } from "@/lib/vastu/rules";
import type { Side } from "@/lib/vastu/types";
import { GatePicker, ParkingPicker, SetbackPlanner, WallHeights } from "./widgets/site-layout";

/** The drawing is shared with the Telugu lesson, which passes its own words. */
type Words = { t?: (text: string) => string };
const same = (text: string) => text;

export function PlotPicture({ t = same }: Words) {
  return (
    <svg viewBox="0 0 240 230" className="h-auto w-full max-w-sm" role="img" aria-label={t("A plot with north at the top. The house sits towards the south-west, leaving more open space on the north and east.")}>
      <text x={120} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">{t("N ↑")}</text>
      <rect x={30} y={28} width={180} height={188} fill="#dcefd9" stroke="#1f2937" strokeWidth={2} />
      <rect x={46} y={92} width={112} height={108} fill="#c9d0da" stroke="#1f2937" />
      <text x={102} y={150} textAnchor="middle" fontSize={13} fontWeight={700} fill="#111827">{t("House")}</text>
      <text x={120} y={66} textAnchor="middle" fontSize={12} fill="#111827">{t("more open")}</text>
      <text x={184} y={146} textAnchor="middle" fontSize={12} fill="#111827" transform="rotate(-90 184 146)">{t("more open")}</text>
      <text x={204} y={44} textAnchor="end" fontSize={12} fontWeight={700} fill="#111827">{t("NE: light")}</text>
      <text x={36} y={212} fontSize={12} fontWeight={700} fill="#111827">{t("SW: heavy")}</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Before you draw a single room, you decide where the house stands on the plot. Vastu (వాస్తు శాస్త్రం, India&apos;s traditional rules of
        building) has one main idea for this. This lesson shows you how to apply it and check your own layout.
      </Lead>
      <BigIdea
        hook="Keep the north-east light and open, and put the weight in the south-west."
        because="The tradition treats the north-east as the lowest and most open corner and the south-west as the highest and most closed one. Open space, walls and trees all follow from that, and parking keeps the north-east clear."
        mnemonic="North beats south, east beats west: that is where the open ground goes."
      >
        <PlotPicture />
      </BigIdea>

      <Section id="open-space" title="Open space around the house" eyebrow="Basics">
        <p>
          A <strong>setback</strong> is the open strip between your house and the edge of the plot. Guides and Telugu practice agree on two
          comparisons:
        </p>
        <ul className="list-disc pl-5">
          <li>Leave more open space on the <strong>north</strong> than on the south.</li>
          <li>Leave more open space on the <strong>east</strong> than on the west.</li>
        </ul>
        <p>
          So the house sits towards the south-west. No fixed ratio was found in the sources, so do not believe that there is one magic number. Some
          guides allow the house to touch the compound wall on the south and west. Keep a gap on the north and east.
        </p>
        <Callout kind="note" title="What the old text says">
          <p>{OPEN_SPACE_OLD}</p>
          <p>
            So the old rule keeps a strip open on every side, the south and west included. On a 30 × 40 ft plot one square is{" "}
            {ftIn(30 / 9)} wide and {ftIn(40 / 9)} deep. Present-day guides do not ask for this ring; they ask only for more space on the
            north and east than on the south and west.
          </p>
        </Callout>
        <Callout kind="definition" title="The law comes first">
          The local authority fixes <strong>minimum setbacks</strong>, and they change. Meet those first, then apply Vastu to the space that is
          left. A licensed engineer designs the structure. As an example only, the Telangana building rules of 2012 (an uploaded copy, amended
          since) ask plots of 100–200 sq m for about 1.5 m in front on roads up to 12 m wide (3 m on wider roads) and 1.0 m on the other sides.
          Andhra Pradesh has its own table. Always check the current rule.
        </Callout>
        <p>
          Plot sizes are often given in square yards (గజాలు). One square yard is 9 square feet. Move the four sliders and watch the verdict.
        </p>
        <SetbackPlanner />
        <QuickCheck
          question="Which layout follows the open-space rule?"
          options={["North 3', south 5', east 3', west 5'", "North 5', south 3', east 4', west 2'", "3' on all four sides", "North 5', south 3', east 2', west 4'"]}
          answer={1}
          explanation="North (5') is more than south (3') and east (4') is more than west (2'). Equal gaps do not follow the rule, and the last layout has more open ground on the west than on the east."
        />
        <Trap
          title="Vastu lets me build right up to the south and west walls"
          wrong="Leave 0' on the south and west because some guides allow the house to touch the wall there."
          right="Keep at least the legal setback on every side. Then give the north more than the south and the east more than the west."
          why="The guides' permission is about Vastu only. It cannot cancel a building rule."
        />
      </Section>

      <Section id="weight" title="Weight, height and ground level" eyebrow="The main idea">
        <p>
          The north-east (ఈశాన్యం) is the lightest, lowest and most open corner. The south-west (నైరుతి) is the heaviest, highest and most
          closed. On a plot this means:
        </p>
        <CompareTable
          head={["On your plot", "North and east", "South and west"]}
          rows={[
            ["Open ground", "More", "Less"],
            ["Ground level", "Low", "High"],
            ["Compound wall", "Lower", "Higher and thicker"],
            ["Trees", "Tulsi (north or east)", "Tall trees, away from the house"],
          ]}
        />
        <p>
          Present-day practice lets water leave the plot by the north, east or north-east, which also matches drainage down the slope. The old
          text, the Brihat Samhita, warns against one thing: ground that is raised at the north-east means loss of wealth and sons (verse 115).
          The 1884 translation reads the next two verses as raising the ground evenly; the Sanskrit words there are about a house growing
          equally on all sides.
        </p>
        <p>
          Water below and above ground, and the septic tank, have their own places. They are covered in the water and drainage lesson.
        </p>
      </Section>

      <Section id="wall-gate" title="Compound wall and gates" eyebrow="The boundary">
        <p>
          Build the compound wall before the house. Most guides want it higher and thicker on the south and west, and lower on the north and east.
          One guide suggests about 12 in lower. A Telugu column disagrees and wants the wall level all round.
        </p>
        <WallHeights />
        <p>
          For gates, cut each side of the plot at its middle. One half is <strong>uccha</strong> (ఉచ్చ, exalted: good) and the other is{" "}
          <strong>neecha</strong> (నీచ, debilitated: avoid). The south-east is ఆగ్నేయం and the north-west is వాయవ్యం.
        </p>
        <QuickCheck
          kind="predict"
          question="Your plot's road is on the south. Towards which corner should the gate be?"
          options={["South-west", "South-east", "Exactly in the middle", "Any place on the south side"]}
          answer={1}
          explanation="On the south side the exalted half is the east half, towards the south-east. The south-west half is the one to avoid. The figure below shows why the answer changes from side to side: try all four."
        />
        <GatePicker />
        <ul className="list-disc pl-5">
          <li>Two gates are fine. Make the main one larger.</li>
          <li>A gate opens inwards and should not stand higher than the wall.</li>
          <li>Guides give slightly different gate positions (padas, the eight parts of a side). The half rule is the simple common ground.</li>
          <li>A car gate is usually 10–12 ft wide. That is a practical size, not Vastu.</li>
        </ul>
        <Trap
          title="on a south or west road the gate goes at the south-west end"
          wrong="Road on the west, so push the gate to the south end of the west side, or road on the south, so push it to the south-west end."
          right="Each side has its own good half: north side towards north-east, east side towards north-east, south side towards south-east, west side towards north-west."
          why="The south-west ends are the debilitated halves (దక్షిణ నైరుతి, పశ్చిమ నైరుతి)."
        />
      </Section>

      <Section id="parking" title="Car parking" eyebrow="Daily use">
        <p>
          Parking ({SITE_RULE.parking.telugu}) is best in the north-west, then the south-east. Keep the north-east free of vehicles. For a garage,
          keep it clear of the compound wall and slope its floor to the north or east. A car bay is about 9 × 18 ft (8 × 15 ft at the least), a
          two-wheeler about 3 × 6 ft.
        </p>
        <ParkingPicker />
      </Section>

      <Section id="trees-stairs" title="Trees and the outside staircase" eyebrow="Finishing the plot">
        <p>
          Plant tall trees on the south, west and south-west, away from the house. Keep tulsi in the north, north-east or east. The old text names
          good trees by side and warns against thorny and milky-sap trees near the house (Brihat Samhita 53.85–87). The Matsya Purana
          (255.20–21) and the Agni Purana (246.24) name the same four trees on the same sides.
        </p>
        <CompareTable
          head={["Side of the house", "Tree the old text calls good"]}
          rows={[
            ["East", "Banyan"],
            ["West", "Peepal"],
            ["South", "Udumbara (a fig)"],
            ["North", "Another kind of fig"],
          ]}
          caption="This is what the text names. Present-day guides keep tall trees away from the house; ask your engineer before planting a large tree near any structure."
        />
        <p>
          If your house has an outside staircase, its corner depends on the facing (the side the road is on). Three guides agree on the table
          below; one guide says south-east or north-west for every house. It never goes in the north-east, and stairs wrapping round the building
          are avoided.
        </p>
        <CompareTable
          head={["Facing", "Outside staircase"]}
          rows={(["N", "E", "S", "W"] as Side[]).map((s) => [
            FACING_NAME[s],
            `${OUTSIDE_STAIR[s].text}${OUTSIDE_STAIR[s].second ? ` (${DIRECTION[OUTSIDE_STAIR[s].second!].name.toLowerCase()} is the other choice)` : ""}`,
          ])}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "Which sides of the plot get more open space?", back: "North more than south, and east more than west." },
            { front: "Where does the house sit on the plot?", back: "Towards the south-west, with a gap kept on the north and east." },
            { front: "What comes before any Vastu setback rule?", back: "The local authority's legal minimum setbacks. Check the current rule." },
            { front: "Compound wall: which sides are higher?", back: "South and west (most guides). A Telugu column wants it level all round." },
            { front: "Gate on the north side or the east side: which half?", back: "On both sides, the half towards the north-east." },
            { front: "Gate on the south side or the west side: which half?", back: "South side: towards the south-east. West side: towards the north-west." },
            { front: "Best and second-best place for the car?", back: "North-west first, south-east second. Never the north-east. The car faces north or east." },
            { front: "A 30 × 40 ft plot is how many square yards?", back: "30 × 40 = 1200 sq ft, and 1200 ÷ 9 ≈ 133 sq yd." },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/main-door-and-gate", title: "Main door and gate", why: "The same exalted halves decide the door, with the pada rule added." },
            { href: "/vastu/water-and-drainage", title: "Water and drainage", why: "Where the borewell, sump, overhead tank and septic tank go." },
            { href: "/vastu/choosing-a-plot", title: "Choosing a plot", why: "Shape, slope and roads decide what you can do with the layout." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See this rule applied to your own plot." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Law first", body: "Meet the current legal setbacks. An engineer designs the structure." },
            { title: "Open space", body: "North more than south, east more than west. The house leans to the south-west." },
            { title: "Height", body: "Ground and wall higher on the south and west (a Telugu column wants the wall level)." },
            { title: "Gate", body: "North and east sides: towards north-east. South side: towards south-east. West side: towards north-west." },
            { title: "Parking and trees", body: "Car in the north-west or south-east. Tall trees south and west. Tulsi north to east." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "Which corner of the plot should be the most open?", a: "The north-east. The south-west is the heaviest and most closed corner." },
          { level: "Easy", q: "Should you build the compound wall before or after the house?", a: "Before the house." },
          {
            level: "Medium",
            q: "A 30 ft wide plot has 3 ft open on the west. The house is 23 ft wide. Does east and west follow the rule?",
            a: "The east gap is 30 − 3 − 23 = 4 ft. East (4 ft) is more than west (3 ft), so it follows the rule, if both gaps also meet the legal minimum.",
          },
          {
            level: "Medium",
            q: "The road is on the west. Where does the gate go, and where can the outside staircase go?",
            a: `The gate goes in the north half of the west side, towards the north-west. The usual choice for the staircase is the ${OUTSIDE_STAIR.W.text} (one guide says south-east or north-west for every house).`,
          },
          {
            level: "Hard",
            q: "Your neighbour says the wall must be higher on the south. A Telugu column you read says level. What do you do?",
            a: "Both views exist. Most guides want the south and west higher; the column wants it level all round. No single height satisfies both, so choose one knowingly and follow local height limits.",
          },
          {
            level: "Hard",
            q: "A plan shows the car in the north-east because the road is there. How can you improve it?",
            a: "Move the parking to the north-west (best) or south-east (second), keep the north-east free, and let the car face north or east. The gate can still be in the good half of the road side, but check that the car can reach the new bay.",
          },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The Brihat Samhita, chapter 53 (Varahamihira, 6th century, in N. C. Iyer&apos;s 1884 translation), for ground level and trees;
        the Narada Purana (1.56.554–556), the Matsya Purana (255.20–21) and the Agni Purana (246.24), read in Sanskrit, for the open ring
        and the trees;
        present-day Vastu guides for open space, walls, gates, parking and stairs; Telugu newspaper and web columns for the exalted
        and debilitated halves and the level-wall view; the Telangana rules of 2012 for the setback example. The parking and gate sizes are practical sizes, not from a code.
        These are a tradition&apos;s rules, not proven science.
      </Callout>
    </>
  );
}
