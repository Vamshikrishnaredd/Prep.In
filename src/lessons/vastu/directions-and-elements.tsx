import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Figure } from "@/components/viz/figure";
import { DIRECTION, DIRECTIONS, ZONE_GRID } from "@/lib/vastu/rules";
import type { Zone } from "@/lib/vastu/types";
import { CompassTurn, FacingPicker, LevelsBoard, ZoneExplorer } from "./widgets/directions-and-elements";

const ELEMENT_ZONES: Zone[] = ["NE", "SE", "SW", "NW", "C"];

/** The drawings below are shared with the Telugu lesson, which passes its own words. */
type Words = { t?: (text: string) => string };
const same = (text: string) => text;

export function WeightPicture({ t = same }: Words) {
  const shade: Record<Zone, string> = {
    NE: "#ffffff", N: "#f3ead6", E: "#f3ead6",
    NW: "#dcc59b", C: "#ffffff", SE: "#dcc59b",
    W: "#a98147", S: "#a98147", SW: "#6b4718",
  };
  return (
    <svg viewBox="0 0 220 220" className="h-auto w-full max-w-sm" role="img" aria-label={t("Nine zones with north at the top: the north-east is the lightest and the south-west is the heaviest")}>
      <text x={110} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill="#18181b">{t("N ↑")}</text>
      {ZONE_GRID.map((row, r) =>
        row.map((z, c) => (
          <g key={z}>
            <rect x={20 + c * 60} y={26 + r * 60} width={60} height={60} fill={shade[z]} stroke="#71717a" />
            <text x={50 + c * 60} y={53 + r * 60} textAnchor="middle" fontSize={12} fontWeight={700} fill={z === "SW" || z === "S" || z === "W" ? "#ffffff" : "#18181b"}>
              {t === same && z !== "C" ? z : t(DIRECTION[z].name)}
            </text>
            {z === "NE" || z === "SW" || z === "C" ? (
              <text x={50 + c * 60} y={70 + r * 60} textAnchor="middle" fontSize={11} fill={z === "SW" ? "#ffffff" : "#18181b"}>
                {t(z === "NE" ? "light" : z === "SW" ? "heavy" : "open")}
              </text>
            ) : null}
          </g>
        )),
      )}
      <text x={110} y={218} textAnchor="middle" fontSize={11} fill="#52525b">S</text>
    </svg>
  );
}

/** An arrow for a drawing: a line with a filled head at `to`. */
function Arrow({ from, to, color }: { from: [number, number]; to: [number, number]; color: string }) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const r = (v: number) => Math.round(v * 10) / 10;
  const bx = x2 - ux * 8;
  const by = y2 - uy * 8;
  return (
    <g fill={color} stroke={color}>
      <line x1={x1} y1={y1} x2={r(bx)} y2={r(by)} strokeWidth={2} strokeLinecap="round" />
      <polygon points={`${x2},${y2} ${r(bx - uy * 4)},${r(by + ux * 4)} ${r(bx + uy * 4)},${r(by - ux * 4)}`} stroke="none" />
    </g>
  );
}

/**
 * A side view cut from the south-west corner (left) to the north-east corner (right): the soil, the level floor
 * and the terrace on the roof slab. The falls are drawn far steeper than they are built.
 */
export function LevelsPicture({ t = same }: Words) {
  const ink = "#18181b";
  const soft = "#52525b";
  const water = "#1d4ed8";
  return (
    <svg
      viewBox="0 0 360 236"
      className="mx-auto block h-auto w-full max-w-xl"
      role="img"
      aria-label={t(
        "Side view of a house from the south-west corner to the north-east corner. The soil of the plot and the top of the terrace both fall towards the north-east. The floor of the room is level.",
      )}
    >
      <text x={8} y={15} fontSize={12} fontWeight={700} fill={ink}>{t("South-west")}</text>
      <text x={8} y={30} fontSize={11} fill={soft}>{t("higher side")}</text>
      <text x={352} y={15} textAnchor="end" fontSize={12} fontWeight={700} fill={ink}>{t("North-east")}</text>
      <text x={352} y={30} textAnchor="end" fontSize={11} fill={soft}>{t("lower side")}</text>

      {/* 1. The soil of the plot. */}
      <polygon points="8,166 352,190 352,228 8,228" fill="#d8bf94" stroke="#7a5524" strokeWidth={1.5} />
      {/* The plinth: the soil under it slopes, its top is level. */}
      <polygon points="92,152 268,152 268,184.1 92,171.9" fill="#b8bec8" stroke={ink} />
      <text x={180} y={169} textAnchor="middle" fontSize={10.5} fill={ink}>{t("plinth")}</text>
      {/* 2. The room and its level floor. */}
      <rect x={96} y={86} width={168} height={66} fill="#ffffff" stroke={ink} />
      <rect x={96} y={86} width={8} height={66} fill="#e4e4e7" stroke={ink} />
      <rect x={256} y={86} width={8} height={66} fill="#e4e4e7" stroke={ink} />
      <line x1={104} y1={152} x2={256} y2={152} stroke={ink} strokeWidth={2.5} />
      <text x={180} y={102} textAnchor="middle" fontSize={10.5} fill={soft}>{t("roof slab above")}</text>
      <text x={180} y={142} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={ink}>{t("2. Room floor: level")}</text>
      {/* 3. The roof slab: level underneath, and the terrace on top falls to the north-east. */}
      <polygon points="88,66 272,77 272,86 88,86" fill="#c9d0da" stroke={ink} />
      <polygon points="88,52 94,52 94,66.4 88,66" fill="#c9d0da" stroke={ink} />
      <polygon points="266,62.6 272,62.6 272,77 266,76.6" fill="#c9d0da" stroke={ink} />
      <text x={180} y={46} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={ink}>{t("3. Terrace: falls to the north-east")}</text>
      <Arrow from={[118, 60.8]} to={[238, 68]} color={water} />
      {/* The rain water pipe at the north-east end. */}
      <path d="M 272 81 L 276 81 L 276 176" fill="none" stroke={water} strokeWidth={2} />
      <polygon points="272,174 280,174 276,182" fill={water} />
      <Arrow from={[16, 158.6]} to={[80, 163]} color={water} />
      <Arrow from={[288, 177.6]} to={[342, 181.3]} color={water} />
      <text x={180} y={213} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="#3b2607">{t("1. Soil of the plot: falls to the north-east")}</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Before you judge any house plan, you need the map that Vastu reads it with. It has eight directions, one centre and five
        elements. Learn this map once, and most later rules become easy to follow.
      </Lead>

      <BigIdea
        hook="Keep the north-east light, low and open, and keep the south-west heavy, high and closed."
        because="This is the one idea behind most Vastu rules: the tradition wants the north and east open and low, and the south and west closed and high."
        mnemonic="North-east: feather. South-west: rock."
      >
        <WeightPicture />
      </BigIdea>

      <Section id="what-is-vastu" title="What Vastu is, and what it is not" eyebrow="Basics">
        <p>
          <b>Vastu Shastra</b> (<span lang="te">వాస్తు శాస్త్రం</span>) is India&apos;s traditional set of rules for choosing a site
          and planning a building. The oldest text used in these lessons is the Brihat Samhita, chapter 53. Other texts that
          writers name are the Manasara, the Mayamata and the Matsya Purana. Regions add their own customs. Telugu practice,
          for example, has a rule about the good and bad halves of each side.
        </p>
        <CompareTable
          head={["Vastu is", "Vastu is not"]}
          rows={[
            ["A tradition with its own texts, customs and schools", "Proven science. Claims about wealth or health are the tradition's own claims"],
            ["A way to decide where rooms, water and weight go", "Structural design. A licensed engineer designs the structure"],
            ["Guidance that differs between schools", "The law. The local authority's setback and height rules come first"],
          ]}
        />
        <p>
          Some rules also make plain building sense, such as letting morning light in from the east. That is one way to read
          them, not a proof. Some old passages give different rules for the four varnas (the old social classes). They are
          history, not rules to follow.
        </p>
      </Section>

      <Section id="directions" title="The eight directions and the centre" eyebrow="The map">
        <p>
          A plot or a house is cut into a 3 × 3 grid. The nine parts are called <b>zones</b>: eight directions and the centre.
          Each direction has a guardian. Together the eight guardians are called the <b>ashta-dikpalas</b>. The centre belongs
          to Brahma and is called the Brahmasthana (<span lang="te">బ్రహ్మస్థానం</span>).
        </p>
        <CompareTable
          head={["Direction", "Telugu", "Guardian"]}
          rows={DIRECTIONS.map((d) => [
            d.name,
            <span key={d.key} lang="te">{d.telugu}</span>,
            d.lord,
          ])}
        />
        <ZoneExplorer />
      </Section>

      <Section id="elements" title="The five elements" eyebrow="Pancha bhuta">
        <p>
          <b>Pancha bhuta</b> means the five elements: water, fire, earth, air and space. Four of them sit in the four corners,
          and space sits in the centre. Most present-day guides agree on this placing.
        </p>
        <CompareTable
          head={["Element", "Zone", "What this suggests"]}
          rows={ELEMENT_ZONES.map((z) => [DIRECTION[z].element, DIRECTION[z].name, DIRECTION[z].nature])}
        />
        <QuickCheck
          question="A family wants to know the best corner for the kitchen. Which element helps you remember it?"
          options={["Water, in the north-east", "Fire, in the south-east", "Earth, in the south-west", "Air, in the north-west"]}
          answer={1}
          explanation="The south-east is the fire corner, guarded by Agni, so the kitchen goes there. The north-west is the usual second choice. The north-east, the water corner, is never used for a kitchen."
        />
      </Section>

      <Section id="weight" title="Light north-east, heavy south-west" eyebrow="The key idea">
        <p>
          The north-east (<span lang="te">ఈశాన్యం</span>) should be the lightest, lowest and most open corner. The south-west (
          <span lang="te">నైరుతి</span>) should be the heaviest, highest and most closed. So pooja and underground water go to
          the north-east. The overhead tank and the store room go to the south-west.
        </p>
        <SubHeading>What raising and lowering the ground means</SubHeading>
        <p>
          <b>Ground level</b> is how high the top of the soil is. It is not the height of the house. Pour a bucket of water
          on the plot and watch it. The side it runs towards is the <b>low</b> side. The side it runs away from is the{" "}
          <b>high</b> side.
        </p>
        <ul className="list-disc pl-5">
          <li>
            To <b>raise</b> a part of the plot is to add soil there, so that its top stands higher.
          </li>
          <li>
            To <b>lower</b> a part is to cut soil away, so that its top sits lower.
          </li>
        </ul>
        <p>
          Present-day practice, including Telugu practice, asks for the soil to be <b>lowest at the north-east</b> and{" "}
          <b>highest at the south-west</b>. The north and east sides stay low, and the south and west sides stay high. Rain
          water then crosses the plot and leaves by the north, east or north-east. A flat plot is also accepted.
        </p>
        <StepsList
          items={[
            {
              title: "Find out which way your plot falls now",
              body: "Watch where rain water runs and where it stands. A mason can also check it from the south-west corner to the north-east corner with a level tube, a long clear pipe filled with water.",
            },
            {
              title: "If the north-east is the high corner, correct it",
              body: "The guides give one fix: raise the soil on the south and west until the north-east is the lowest part. One architect's guide puts it as digging soil out of the raised north-east and placing it on the south and west.",
            },
            {
              title: "Keep the fall gentle",
              body: "No guide read for these lessons fixes a figure for the plot. One architect suggests that, in the open space round a finished house, the north-east be at least 6 inches lower than the south-west.",
            },
            {
              title: "Ask an engineer before moving a lot of soil",
              body: "Filling and cutting change how water drains and how the ground carries the house. The same architect advises against fighting the natural slope of a site, and says the site should stay higher than the road.",
            },
          ]}
        />

        <SubHeading>Is this the slope of the slab?</SubHeading>
        <p>
          No. The ground is the soil of the plot. The slab is the concrete roof over the rooms. They are two different
          surfaces, and the board further down is only about the soil.
        </p>
        <p>
          The two are related, though. The guides give the terrace on top of the slab <b>the same direction</b> as the soil:
          high at the south-west, low at the north-east. One architect&apos;s guide says the rule covers the plot, the land
          round the house, the roofs and the floor levels alike.
        </p>
        <Figure
          title="One direction, three surfaces"
          tag="Picture"
          caption="A side view cut from the south-west corner to the north-east corner. The soil (1) and the terrace (3) fall the same way, and the blue arrows show where rain water runs. The room floor (2) is level. The falls are drawn far steeper than they are built."
        >
          <LevelsPicture />
        </Figure>
        <CompareTable
          head={["Surface", "What the guides ask", "How widely it is said"]}
          rows={[
            ["Soil of the plot", "Lowest at the north-east, highest at the south-west. Flat is accepted.", "Most guides, and Telugu practice"],
            ["Open yard round the house", "Rain water leaves by the north, east or north-east.", "Most guides"],
            [
              "Floors of the rooms",
              "Builders lay them level. One book asks for the flooring to fall from the south-west to the north-east.",
              "One book only",
            ],
            ["Bathroom and parking floors", "The fall that carries wash water goes to the north or east.", "Present-day guides"],
            [
              "Terrace: the top of the roof slab",
              "Falls from the south-west down to the north-east, so rain water leaves by the north, east or north-east.",
              "The books that speak of it. One online answer says the opposite",
            ],
            ["Sloping roof of tiles or sheets", "Highest at the south-west, falling to the north or east.", "Present-day guides"],
          ]}
        />
        <p>
          On the slab itself, one book says two things. The terrace should fall from the south-west to the north-east. The
          roof slab should be even, with no slope. Read together, that leaves the slab level and puts the fall on the terrace
          surface that the rain runs on. The book does not explain it further.
        </p>
        <p>
          How much fall the terrace needs, and whether your builder makes it in the slab or in the waterproofing layer over
          it, is for your engineer to decide. Vastu speaks only about the direction.
        </p>
        <Callout kind="intuition" title="In one line">
          “Raise and lower the ground” is about earth: which part of the plot has its soil higher. The fall of the terrace is
          a separate job, done to carry rain off the roof. It follows the same direction.
        </Callout>

        <Callout kind="note" title="What the old text says about level">
          <p>
            The Brihat Samhita is firm on one point. Ground that is raised at the north-east brings loss of wealth and sons
            (verse 115). The 1884 translation and the Sanskrit agree on this.
          </p>
          <p>
            The translation then reads verses 116–117 as “raise the house-ground equally on all sides”. The Sanskrit words
            there are <i lang="sa">gṛha-vṛddhi</i>, the growth of the house, made equal on all sides. They do not use the
            word for “raised” that verse 115 uses. So these lessons read those two verses as being about extending a house,
            not about levelling its ground.
          </p>
          <p>
            The text also names a slope for each varna (verse 91), which is history. A flat plot whose north-east is not
            raised fits the old text, the translation and present-day guides alike. A plot that falls to the north-east
            fits present-day practice and the Sanskrit as read here, but not the translation, which wants one level
            throughout.
          </p>
        </Callout>
        <SubHeading>The slope in four more old texts</SubHeading>
        <p>
          Four more old texts were read on the slope of the ground: the Narada Samhita, the Matsya Purana, a verse of
          Vishvakarma and the Samarangana Sutradhara. They agree with present-day practice. A fall to the north, the east or
          the north-east is good (the Matsya Purana names the north-east), and a fall to any other side is bad.
        </p>
        <CompareTable
          head={["Ground falls towards", "Verse of Vishvakarma", "Samarangana Sutradhara"]}
          rows={[
            ["East", "Prosperity", "Good"],
            ["South-east", "Sorrow", "Fear of fire"],
            ["South", "Death", "Death"],
            ["South-west", "Great fear", "Illness"],
            ["West", "Quarrels", "Loss of grain and wealth"],
            ["North-west", "Death", "Quarrels, exile, illness"],
            ["North", "Growth of the family", "Good"],
            ["North-east", "A store of jewels", "Good"],
          ]}
          caption="These are the tradition's own claims, in the words of its time. Samarangana Sutradhara 8.65–66, 35.35 and 48.2–4."
        />
        <p>
          The Samarangana adds that ground which falls towards its own middle brings total ruin. The Manasara (4.2–3, read in
          English) says the same thing from the other side: the ground should stand higher towards the south and the west.
        </p>
        <LevelsBoard />
        <Trap
          title="The north-east is the best corner, so the big things should go there"
          wrong="Put the overhead tank and the store room in the north-east, because it is the most sacred corner."
          right="Keep the north-east light and open: pooja, underground water, an entrance or open space. Put the overhead tank over the south-west or west."
          why="The north-east is honoured by keeping weight off it, not by filling it."
        />
      </Section>

      <Section id="north" title="Finding north, and turned plots" eyebrow="On your own plot">
        <p>
          Stand at the centre of the plot with a compass. Keep away from steel and vehicles, and take several readings. Some
          guides also correct for magnetic declination, the small gap between compass north and true north. In India that gap
          is small in practice.
        </p>
        <p>
          A plot is named by its <b>facing</b>: the side the road is on. It is also the way you look when you step out of the
          main door.
        </p>
        <QuickCheck
          kind="predict"
          question="A plot has its only road on the south side. What does the tradition say about it?"
          options={[
            "It is forbidden to build a house on it",
            "It is the least preferred of the four, but not forbidden",
            "It is as good as a north-facing plot",
          ]}
          answer={1}
          explanation="South comes last in the order of preference. Yet the old text names a good door position on every side, including the south. Pick the south road in the figure below to see why."
        />
        <FacingPicker />
        <Trap
          title="A south-facing plot cannot be Vastu-friendly"
          wrong="Reject every plot with the road on the south."
          right="Plan it with care: the door just east of the middle, and the open space kept at the back, on the north."
          why="The facing only says where the road is. The inside of the plot can still keep the south heavy and the north open."
        />
        <p>
          Some plots are not straight to the compass. A plot turned away from the directions is
          called a <b>vidisha</b> (diagonal) plot, and guides disagree on how much turn counts. These lessons and the house
          plan maker cover only plots whose sides run within about 10° of the directions.
        </p>
        <CompassTurn />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "What is the one idea behind most Vastu rules?", back: "North-east light, low and open. South-west heavy, high and closed." },
            { front: "What does it mean to raise or lower the ground?", back: "To add soil to a part of the plot, or to cut soil away, so that the top of the soil stands higher or lower. The north-east should be the lowest part and the south-west the highest." },
            { front: "Is the level of the ground the same thing as the slope of the roof slab?", back: "No. The ground is the soil of the plot. The terrace on the slab gets its own fall, in the same direction: from the south-west down to the north-east." },
            { front: "Do other old texts agree that the ground should fall to the north-east?", back: "Yes. The Narada Samhita, the Matsya Purana, a verse of Vishvakarma and the Samarangana Sutradhara all count a fall to the north, east or north-east as good, and the other sides as bad." },
            { front: "Which five elements sit where?", back: "Water: north-east. Fire: south-east. Earth: south-west. Air: north-west. Space: centre." },
            { front: "Guardians of north, east, south and west?", back: "North: Kubera. East: Indra. South: Yama. West: Varuna." },
            { front: "Guardians of the four corners and the centre?", back: "North-east: Ishana. South-east: Agni. South-west: Nirriti. North-west: Vayu. Centre: Brahma." },
            { front: "Why are the north and east kept open and low?", back: "The tradition wants the light side there. In the east, openness also lets the morning sun reach the house." },
            { front: "Is the overhead tank good in the north-east, the holiest corner?", back: "No. It is heavy. Put it over the south-west or west. South is the second choice." },
            { front: "Is a south-facing plot forbidden?", back: "No. It is the least preferred, but the old text gives a good door position on the south side too." },
            { front: "A plot is turned 20° from north. Do these lessons cover it?", back: "No. They cover sides within about 10° of the directions. Guides disagree on the exact limit." },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/vastu-purusha-mandala", title: "The Vastu Purusha Mandala", why: "The finer grid of squares that lies behind the nine zones." },
            { href: "/vastu/room-placement", title: "Room placement", why: "Uses the zones and their elements room by room." },
            { href: "/vastu/water-and-drainage", title: "Water and drainage", why: "Why underground water and the overhead tank go to opposite corners." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See these zones applied to your own plot." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Nine zones", body: "Eight directions and the centre, read on a 3 × 3 grid with north at the top." },
            { title: "Five elements", body: "Water NE, fire SE, earth SW, air NW, space at the centre." },
            { title: "Weight and level", body: "North and east open and low. South and west closed and high." },
            { title: "Ground and slab", body: "Ground level means the soil of the plot. The terrace has its own fall, in the same direction: south-west down to north-east." },
            { title: "Centre", body: "Brahma's place: open, clean, no toilet, stair, kitchen or pit." },
            { title: "Facing", body: "The road side. North and east are preferred, then west, then south." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          {
            level: "Easy",
            q: "Name the zone and element of the pooja room's first choice.",
            a: "The north-east, the water element, guarded by Ishana (Shiva). North and east are the next choices.",
          },
          {
            level: "Easy",
            q: "What goes in the centre of a house?",
            a: "As little as possible. An open hall or a courtyard suits it. Avoid a toilet, staircase, kitchen, heavy walls, pits and tanks. Pillars are disputed: one guide allows them if the middle stays clear.",
          },
          {
            level: "Medium",
            q: "A plot is higher at the north-east and lower at the south-west. What would the tradition say?",
            a: "It is the wrong way round. The north-east should be the lowest and the south-west the highest. The old text also warns that ground raised at the north-east brings loss of wealth and sons. The fix the guides give is to raise the soil on the south and west until the north-east is the lowest part. These are the tradition's claims, and an engineer should advise on any filling or drainage work.",
          },
          {
            level: "Medium",
            q: "Your mason asks whether the roof slab must be cast with a slope, because Vastu wants the north-east low. What do you tell him?",
            a: "The rule about high and low ground is about the soil of the plot, not the slab. For the roof, the guides ask only that the terrace falls from the south-west towards the north-east, so that rain water leaves by the north, east or north-east. One book adds that the slab itself stays even. How the fall is made, and how much, is the engineer's decision.",
          },
          {
            level: "Medium",
            q: "A plan puts the borewell in the south-west and the store room in the north-east. What would you change?",
            a: "Swap the idea round: underground water belongs in the north-east (then north), and heavy storage belongs in the south-west, south or west. Present-day guides also accept the east for water, but the old text counts it as bad.",
          },
          {
            level: "Hard",
            q: "Your plot is turned 8° from the true directions. Is it acceptable?",
            a: "Schools differ. A strict guide calls anything beyond 3° too far. Another accepts up to 10°. These lessons and the plan maker treat it as covered, since it is within about 10°. Take several compass readings away from steel before you decide.",
          },
          {
            level: "Hard",
            q: "A friend says Vastu is scientifically proven, so a south-facing plot will surely bring bad luck. How do you answer?",
            a: "Vastu is a tradition with its own texts and schools, not proven science. Even inside the tradition a south-facing plot is only the least preferred, not forbidden. Check the plan, the structure with an engineer, and the local building rules.",
          },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The Brihat Samhita, chapter 53, by Varahamihira (6th century), in N. C. Iyer&apos;s 1884 translation, checked
        against the Sanskrit text; present-day Vastu guides from builders, housing sites, architects and consultants; and
        Telugu-language practice. The slope of the ground was also read in Sanskrit in the Narada Purana (1.56.542), the
        Matsya Purana (256.27), a verse of Vishvakarma quoted in the Vachaspatyam dictionary and the Samarangana
        Sutradhara, and in English in the Manasara. Schools differ, and Vastu does not
        replace an engineer or local building rules.
      </Callout>
    </>
  );
}
