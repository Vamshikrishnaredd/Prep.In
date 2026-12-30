import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DIRECTION, ROOM_RULE, ROOM_RULES, ZONE_GRID, type Fit, type RoomKind } from "@/lib/vastu/rules";
import type { Zone } from "@/lib/vastu/types";
import { ConflictExplorer, NeighbourCheck, PlacementGame, RoomFitExplorer } from "./widgets/room-placement";

const ZONES: Zone[] = ZONE_GRID.flat();

function zonesWith(kind: RoomKind, fit: Fit): string {
  const names = ZONES.filter((z) => ROOM_RULE[kind].fit[z] === fit).map((z) => (z === "C" ? "Centre" : DIRECTION[z].name));
  return names.length ? names.join(", ") : "—";
}

const CENTRE_NEVER = ROOM_RULES.filter((r) => r.fit.C === "never").map((r) => r.label);

function IdeaPicture() {
  const cells: [number, number, string, string][] = [
    [30, 30, "NW", "Toilet"],
    [98, 30, "N", ""],
    [166, 30, "NE", "Pooja"],
    [30, 90, "W", ""],
    [98, 90, "Centre", "open"],
    [166, 90, "E", ""],
    [30, 150, "SW", "Master"],
    [98, 150, "S", ""],
    [166, 150, "SE", "Kitchen"],
  ];
  return (
    <svg
      viewBox="0 0 260 220"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="North-up grid: pooja in the north-east, kitchen in the south-east, master bedroom in the south-west, toilet in the north-west, centre open"
    >
      <text x={130} y={18} textAnchor="middle" fontSize={13} fontWeight={700} fill="#18181b">
        N ↑
      </text>
      {cells.map(([x, y, zone, use]) => (
        <g key={zone}>
          <rect x={x} y={y} width={64} height={56} rx={6} fill={use ? "#eef2ff" : "#f4f4f5"} stroke="#a1a1aa" />
          <text x={x + 32} y={y + 24} textAnchor="middle" fontSize={12} fontWeight={700} fill="#18181b">
            {zone}
          </text>
          <text x={x + 32} y={y + 42} textAnchor="middle" fontSize={11} fill="#3f3f46">
            {use}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Vastu reads a house as nine zones: eight directions and a centre. Each room has zones that suit it and zones to keep
        away from. The most sacred corner is the north-east ({DIRECTION.NE.telugu}), and it is not the place for every
        important room.
      </Lead>

      <BigIdea
        hook="Worship in the north-east, fire in the south-east, weight in the south-west, movement in the north-west, and nothing heavy in the middle."
        because="The tradition gives each corner a nature: the sacred corner, the fire corner, the heaviest corner and the corner of things that come and go. A room goes where its use matches."
      >
        <IdeaPicture />
      </BigIdea>

      <Section id="old-text" title="The four rooms of the old text" eyebrow="Basics">
        <p>
          A <strong>zone</strong> is one of the nine parts of a 3 × 3 grid drawn over the house. The oldest text used here,
          the Brihat Samhita (chapter 53, verse 118), names only four places.
        </p>
        <CompareTable
          head={["Use", "Zone in the old text"]}
          rows={[
            ["Shrine (today the pooja room)", "North-east"],
            ["Kitchen", "South-east"],
            ["Household goods", "South-west"],
            ["Treasury and granary", "North-west"],
          ]}
        />
        <p>
          Everything else, such as bedrooms, toilets and dining, comes from later practice and present-day guides. So some
          rules are firm and others change from guide to guide.
        </p>
      </Section>

      <Section id="room-by-room" title="Room by room" eyebrow="The table">
        <p>
          The table below is what this lesson and its game use. “Best” is the first choice. “Never” is the strongest
          warning, and “Avoid” is a weaker one.
        </p>
        <CompareTable
          head={["Room", "Best", "Never"]}
          rows={ROOM_RULES.map((r) => [
            <span key={r.kind}>
              {r.label}
              <span className="block text-xs text-zinc-500">{r.telugu}</span>
            </span>,
            zonesWith(r.kind, "best"),
            zonesWith(r.kind, "never"),
          ])}
        />
        <QuickCheck
          kind="predict"
          question="The north-east is the most sacred corner. How good is it for the master bedroom, the room of the head of the family?"
          options={["Best: the head gets the best corner", "Good, a second choice", "Avoid it"]}
          answer={2}
          explanation="The table says avoid. The north-east is kept light and open, while the head of the family takes the heaviest corner, the south-west. Try it in the figure below: pick the master bedroom."
        />
        <RoomFitExplorer />
        <QuickCheck
          question="The south-east cannot take your kitchen. Which zone is the usual second choice?"
          options={["North-east", "North-west", "South-west", "Centre"]}
          answer={1}
          explanation="The north-west is the usual second choice. The north-east and the centre are “never” for a kitchen."
        />
        <Trap
          title="the north-east is holy, so any important room belongs there"
          wrong="Put the master bedroom or the kitchen in the north-east because it is the best corner of the house."
          right={`Give the north-east to worship first; a living room or a study also suits it. The table gives the kitchen “${ROOM_RULE.kitchen.fit.NE}” there and the master bedroom “${ROOM_RULE.master.fit.NE}”.`}
          why="“Sacred” means kept light, clean and open. It does not mean “give it to the most important person”."
        />
      </Section>

      <Section id="disagreements" title="Where the guides disagree" eyebrow="Judge it yourself">
        <p>
          No single authority settles every room. When two guides differ, look for a zone that both accept. For the
          staircase, the south and the west satisfy both views.
        </p>
        <ConflictExplorer />
        <p>
          For an elders’ room or a newly married couple’s room, the guides contradict each other. So this lesson gives no
          rule for them.
        </p>
      </Section>

      <Section id="neighbours" title="Neighbours: walls, floors and doors" eyebrow="Adjacency">
        <p>
          A room can sit in a good zone and still be wrong because of what touches it. <strong>Adjacency</strong> means
          which rooms are next to, above or below each other. Most guides agree on these:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>No toilet shares a wall with the kitchen or the pooja room.</li>
          <li>No toilet is above or below the kitchen or the pooja room.</li>
          <li>The pooja room is not under a staircase.</li>
          <li>The kitchen does not face the main door, and neither does a staircase.</li>
        </ul>
        <NeighbourCheck />
        <Trap
          title="a toilet in the north-west is always fine"
          wrong="The toilet is in the north-west, its best zone, so it does not matter that it shares a wall with the kitchen."
          right="Check two things: the zone and the neighbours. Keep the toilet in the north-west and move it so that no wall touches the kitchen or the pooja room."
        />
      </Section>

      <Section id="centre" title="Keep the centre open" eyebrow="Brahmasthana">
        <p>
          The centre is the <strong>Brahmasthana</strong> ({DIRECTION.C.telugu}), the place of Brahma. It is kept open,
          clean and free of load: no toilet, staircase, kitchen, store, heavy furniture, pit or tank. Light furniture or a
          courtyard is fine.
        </p>
        <CompareTable
          head={["Question", "What the sources say"]}
          rows={[
            ["Marked “never” in the room table", CENTRE_NEVER.join(", ")],
            ["A dining table in the middle", "Disputed: one guide allows it, two avoid it."],
            ["Pillars", "Avoided; one guide allows them if the middle stays clear."],
          ]}
        />
        <Callout kind="tip" title="An easy way to satisfy this">
          Let the hall or an open passage take the middle. Then the hard cases never arise.
        </Callout>
      </Section>

      <Section id="game" title="Place the rooms yourself" eyebrow="Practice">
        <p>
          Eight rooms, nine zones. Not every room can get its first choice, because some want the same zone. That is the
          real work of a plan: decide which room moves to its second choice.
        </p>
        <PlacementGame />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "Which four uses does the Brihat Samhita place?", back: "Shrine north-east, kitchen south-east, household goods south-west, treasury and granary north-west." },
            { front: "Kitchen: best, second choice, never?", back: "Best: south-east, the fire corner. Usual second: north-west. Never: north-east and centre." },
            { front: "Pooja room: which zones, in order?", back: "North-east first, then north or east. West is a last resort." },
            { front: "Toilet: best and never?", back: "Best: north-west, then west. Never: north-east and the centre. Not the south-west corner." },
            { front: "Why does the head of the family sleep in the south-west?", back: "It is the heaviest, highest and most closed corner. South is the next choice." },
            { front: "Why is the guest room in the north-west?", back: "It is the corner of movement: things that come and go. The south-west is kept for the owner." },
            { front: "Is a room right if only its zone is right?", back: "No. Check neighbours too: no toilet beside, above or below the kitchen or pooja room, and no pooja under a staircase." },
            { front: "Guides differ on the staircase’s exact spot. What satisfies both?", back: "The south side or the west side. Never the north-east or the centre." },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See these room rules applied to your own plot." },
            { href: "/vastu/vastu-purusha-mandala", title: "Vastu Purusha Mandala", why: "The grid behind the nine zones and the open centre." },
            { href: "/vastu/interiors", title: "Interiors", why: "Where things go inside each room." },
            { href: "/vastu/staircases-and-floors", title: "Staircases and floors", why: "Climb, turn and step count for the stair you placed." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Four corners", body: "North-east: pooja. South-east: kitchen. South-west: master bedroom and store. North-west: toilet and guest room." },
            { title: "Other rooms", body: "Living: north, east or north-east. Dining: west. Children and others: west or north-west. Study: east, north or north-east." },
            { title: "Centre open", body: "No toilet, kitchen, staircase, store or heavy load in the Brahmasthana." },
            { title: "Check neighbours", body: "Toilet away from kitchen and pooja: not beside, above or below." },
            { title: "When guides differ", body: "Choose the zone that both sides accept." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "Where do the kitchen and the pooja room go?", a: "Kitchen in the south-east, pooja room in the north-east. The Brihat Samhita names both places." },
          { level: "Easy", q: "Which two zones are “never” for a toilet?", a: "The north-east and the centre. The north-west is best, then the west." },
          { level: "Medium", q: "A plan has the master bedroom in the north-east and the pooja room in the south-west. What would you do?", a: "Swap them. The south-west is best for the master bedroom and the north-east is best for worship. As drawn, both are in zones the table says to avoid." },
          { level: "Medium", q: "Where should dining go, and how sure is that?", a: "West is named most often, next to the kitchen, with people facing east or north. Guides differ: north-west, east and south-east are also listed." },
          { level: "Hard", q: "A toilet is in the north-west but shares a wall with the pooja room. Is the plan acceptable?", a: "No. The zone is good for the toilet, but a toilet must not share a wall with the pooja room. Move one of them or put another space between them." },
          { level: "Hard", q: "Two guides give different zones for a study. How do you decide?", a: "Most say east, north or north-east, with the reader facing east or north. One prefers west or south-west. The table puts east, north and north-east first and still rates west as good, so west is a fair choice if the first three are taken." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The Brihat Samhita, chapter 53 (Varahamihira, 6th century, in N. C. Iyer’s 1884 translation), present-day Vastu
        guides and Telugu-language practice. These are the rules of a tradition, not proven science, and schools differ.
        Before you build, a licensed engineer designs the structure, and the local authority’s setback and height rules
        come first.
      </Callout>
    </>
  );
}
