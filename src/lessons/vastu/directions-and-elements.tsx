import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DIRECTION, DIRECTIONS, ZONE_GRID } from "@/lib/vastu/rules";
import type { Zone } from "@/lib/vastu/types";
import { CompassTurn, FacingPicker, LevelsBoard, ZoneExplorer } from "./widgets/directions-and-elements";

const ELEMENT_ZONES: Zone[] = ["NE", "SE", "SW", "NW", "C"];

function WeightPicture() {
  const shade: Record<Zone, string> = {
    NE: "#ffffff", N: "#f3ead6", E: "#f3ead6",
    NW: "#dcc59b", C: "#ffffff", SE: "#dcc59b",
    W: "#a98147", S: "#a98147", SW: "#6b4718",
  };
  return (
    <svg viewBox="0 0 220 220" className="h-auto w-full max-w-sm" role="img" aria-label="Nine zones with north at the top: the north-east is the lightest and the south-west is the heaviest">
      <text x={110} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill="#18181b">N ↑</text>
      {ZONE_GRID.map((row, r) =>
        row.map((z, c) => (
          <g key={z}>
            <rect x={20 + c * 60} y={26 + r * 60} width={60} height={60} fill={shade[z]} stroke="#71717a" />
            <text x={50 + c * 60} y={53 + r * 60} textAnchor="middle" fontSize={12} fontWeight={700} fill={z === "SW" || z === "S" || z === "W" ? "#ffffff" : "#18181b"}>
              {z === "C" ? "Centre" : z}
            </text>
            {z === "NE" || z === "SW" || z === "C" ? (
              <text x={50 + c * 60} y={70 + r * 60} textAnchor="middle" fontSize={11} fill={z === "SW" ? "#ffffff" : "#18181b"}>
                {z === "NE" ? "light" : z === "SW" ? "heavy" : "open"}
              </text>
            ) : null}
          </g>
        )),
      )}
      <text x={110} y={218} textAnchor="middle" fontSize={11} fill="#52525b">S</text>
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
        <p>
          The ground follows the same idea in present-day practice, including Telugu practice. Keep it low on the north,
          north-east and east, and high on the south, south-west and west. Water should leave by the north, east or north-east.
        </p>
        <Callout kind="note" title="The old text is stricter about level">
          The Brihat Samhita asks for the site to be raised evenly, and says a higher north-east corner brings loss (verses
          115–116). It also ties the direction of slope to varna (verse 91), which is history. A level plot with a north-east
          that is not raised fits both the old text and present-day guides on flat ground.
        </Callout>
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
            a: "It is the wrong way round. The north-east should be the lowest and the south-west the highest. The old text also warns that a higher north-east corner brings loss. These are the tradition's claims, and an engineer should advise on any filling or drainage work.",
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
        The Brihat Samhita, chapter 53, by Varahamihira (6th century), in N. C. Iyer&apos;s 1884 translation; present-day Vastu
        guides from builders, housing sites and consultants; and Telugu-language practice. Schools differ, and Vastu does not
        replace an engineer or local building rules.
      </Callout>
    </>
  );
}
