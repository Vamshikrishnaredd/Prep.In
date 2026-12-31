import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CENTRE_OLD, DIRECTION, MANDALA_INNER, mandalaCell, mandalaTextCell } from "@/lib/vastu/rules";
import { CentreSort, FoldBoard, GridChoice, MandalaBoard } from "./widgets/vastu-purusha-mandala";

const IDX = Array.from({ length: 9 }, (_, i) => i);
const CELLS = IDX.flatMap((r) => IDX.map((c) => ({ r, c, ring: mandalaCell(r, c).ring })));
const TOTAL = CELLS.length;
const OUTER = CELLS.filter((x) => x.ring === "outer").length;
const BRAHMA = CELLS.filter((x) => x.ring === "brahma").length;
const INNER_NAMES = MANDALA_INNER.reduce((n, m) => n + m.names.length, 0);
const DEITIES = OUTER + INNER_NAMES;

// The same 81 squares as the old text itself shares them out.
const TEXT_CELLS = IDX.flatMap((r) => IDX.map((c) => mandalaTextCell(r, c)));
/** Squares an inner deity holds in the old text. */
const textSquares = (name: string) => TEXT_CELLS.filter((t) => !t.pada && t.name === name).length;
/** Edge deities that hold two squares in the old text, and those that hold one. */
const EDGE_TWO = TEXT_CELLS.filter((t) => t.pada && t.depth === 0 && t.squares === 2).length;
const EDGE_ONE = OUTER - EDGE_TWO;
const ROUND = MANDALA_INNER.filter((m) => m.ring === "inner");
const SIDE_FOUR = ROUND.filter((m) => m.names.length === 1);
const CORNER_PAIRS = ROUND.filter((m) => m.names.length > 1);
const blockSize = (m: (typeof MANDALA_INNER)[number]) => (m.r1 - m.r0 + 1) * (m.c1 - m.c0 + 1);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const TEXT_SUM = [BRAHMA, sum(SIDE_FOUR.map((m) => textSquares(m.names[0]))), sum(CORNER_PAIRS.flatMap((m) => m.names.map(textSquares))), EDGE_TWO * 2, EDGE_ONE];
const USUAL_SUM = [BRAHMA, sum(SIDE_FOUR.map(blockSize)), sum(CORNER_PAIRS.map(blockSize)), OUTER];

/** Shared with the Telugu lesson, which passes its own words. */
export function MandalaPicture({ t = (text) => text }: { t?: (text: string) => string }) {
  return (
    <svg viewBox="0 0 220 226" className="h-auto w-full max-w-sm" role="img" aria-label={t("A north-up grid of 81 squares: an outer ring, nine central squares for Brahma, and the head of the Vastu Purusha in the north-east corner")}>
      <text x={110} y={13} textAnchor="middle" fontSize={13} fontWeight={700} fill="#18181b">{t("N ↑")}</text>
      {CELLS.map(({ r, c, ring }) => (
        <rect key={`${r}-${c}`} x={11 + c * 22} y={20 + r * 22} width={20} height={20} rx={3} fill={ring === "brahma" ? "#f2a600" : ring === "outer" ? "#9db8e8" : "#e4e8ee"} />
      ))}
      {[1, 2].map((k) => (
        <g key={k} stroke="#18181b" strokeWidth={2}>
          <line x1={10 + k * 66} y1={19} x2={10 + k * 66} y2={217} />
          <line x1={10} y1={19 + k * 66} x2={208} y2={19 + k * 66} />
        </g>
      ))}
      <circle cx={197} cy={30} r={9} fill="#18181b" />
      <text x={165} y={34} textAnchor="middle" fontSize={11} fontWeight={700} fill="#18181b">{t("head")}</text>
      <text x={109} y={123} textAnchor="middle" fontSize={11} fontWeight={700} fill="#18181b">{t("open")}</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Vastu Shastra (వాస్తు శాస్త్రం) is India’s traditional set of rules for choosing a site and planning a building. Many of those rules hang on one
        drawing: a square grid with a figure lying in it. Learn the grid once, and room, door and centre rules become easier to remember.
      </Lead>

      <BigIdea
        hook="Lay a grid over the plan: the edge judges the door, nine zones place the rooms, and the middle stays open."
        because="In the tradition a god holds each square of the figure under the building. The central squares belong to Brahma."
        mnemonic="Edge for entry, zones for rooms, middle for breathing."
      >
        <MandalaPicture />
      </BigIdea>

      <Section id="story" title="The story behind the grid" eyebrow="Basics">
        <p>
          The Brihat Samhita, a book by Varahamihira from the 6th century, tells it in chapter 53. A being was pressed to the ground, face down, by the
          gods. The gods then stayed on top of him. This being is the <strong>Vastu Purusha</strong>.
        </p>
        <p>
          His head lies in the north-east (ఈశాన్యం). Each god holds the square he sits on. The drawing of figure and squares together is the{" "}
          <strong>Vastu Purusha Mandala</strong>, and the plan of a building is laid over it.
        </p>
        <Callout kind="note" title="How to read this lesson">
          These are the tradition’s beliefs and rules. They are not findings of science, and they say nothing about whether a structure is safe.
        </Callout>
      </Section>

      <Section id="two-grids" title="81 squares or 64 squares" eyebrow="The grid">
        <p>
          The old text allows two grids: <strong>9 × 9 = {TOTAL} squares</strong>, or <strong>8 × 8 = 64 squares</strong>. Both keep a central block. It is
          called the <strong>Brahmasthana</strong> (బ్రహ్మస్థానం), the place of Brahma. It has {BRAHMA} squares in the {TOTAL}-square plan and 4 squares in
          the 64-square plan.
        </p>
        <GridChoice />
        <p>The rest of this lesson uses the {TOTAL}-square plan.</p>
      </Section>

      <Section id="deities" title={`The ${DEITIES} deities: who they are and how they split`} eyebrow="Who and where">
        <p>
          The {DEITIES} deities are the gods of the story: the ones who pressed the Vastu Purusha down and then stayed on him. Each one holds the
          part of the ground he sits on. So every square of a plan belongs to one of them. The tradition reads a door, a room or a pillar in a
          square by the god who holds that square.
        </p>
        <p>
          They split into two groups by where they sit: <strong>{OUTER} on the edge</strong> and <strong>{INNER_NAMES} inside</strong>.
        </p>
        <CompareTable
          head={["Group", "How many", "Where they sit", "What the group is used for"]}
          rows={[
            ["Outer ring", `${OUTER} = 4 sides × 8`, "On the edge squares, eight to each side", `The ${OUTER} door positions`],
            [
              "Inside",
              `${INNER_NAMES} = 1 + ${SIDE_FOUR.length} + ${CORNER_PAIRS.length * 2}`,
              "Brahma in the middle, one god on each of his four sides, and two at each inner corner",
              "The open centre and the zones for rooms",
            ],
          ]}
        />
        <CompareTable
          head={["Inside deity", "Place"]}
          rows={[
            ["Brahma", "The middle"],
            ...SIDE_FOUR.map((m) => [m.names[0], m.where.charAt(0).toUpperCase() + m.where.slice(1)]),
            ...CORNER_PAIRS.map((m) => [m.names.join(" and "), m.where.charAt(0).toUpperCase() + m.where.slice(1)]),
          ]}
          caption={`1 + ${SIDE_FOUR.length} + ${CORNER_PAIRS.length * 2} = ${INNER_NAMES} inside. With the ${OUTER} on the ring that makes ${DEITIES}.`}
        />
        <p>
          Other old texts give the same count. The Garuda Purana (1.46) says it in so many words: thirty-two gods outside and thirteen inside.
          The Agni Purana lists the same deities on both the {TOTAL}-square and the 64-square plan.
        </p>
      </Section>

      <Section id="outer-ring" title={`The outer ring: ${OUTER} squares`} eyebrow="The edge">
        <p>
          The text names {DEITIES} deities in all: {OUTER} on the outer ring and {INNER_NAMES} inside. On the ring there are eight names for each side.
          They are counted clockwise, and each side starts at a corner: east from the north-east, south from the south-east, west from the south-west,
          north from the north-west.
        </p>
        <p>
          Each of these squares is also a door position, called a <strong>pada</strong>. The old text gives a result for a door in every one. These
          results are the tradition’s claims.
        </p>
        <QuickCheck
          kind="predict"
          question="On the 81-square plan, each side of the board is nine squares long. How many squares form the outer ring?"
          options={["36", `${OUTER}`, "28", "45"]}
          answer={1}
          explanation={`Four sides of nine would be 36, but each corner square is then counted twice. So there are ${OUTER}. A side shows its own eight names, then the corner that starts the next side. The figure below shows why.`}
        />
        <MandalaBoard />
        <Trap
          title="Nine squares on a side means nine door names for that side"
          wrong={<>Count 4 sides × 9 = 36 names on the ring.</>}
          right={
            <>
              Each side owns 8 names. Its ninth square is the next side’s first. 4 × 8 = {OUTER}.
            </>
          }
          why="A wall is cut in eight with the 64-square plan and in present-day lists, and in nine with the 81-square plan. So the good door positions shift a little between the two."
        />
      </Section>

      <Section id="inside" title="Inside the ring, and the open centre" eyebrow="The middle">
        <p>
          Brahma holds the {BRAHMA} central squares. Round him are Aryaman in the east, Vivasvan in the south, Mitra in the west and Prithvidhara in the
          north. Eight more names fill the four inner corners. That makes {INNER_NAMES} inner deities. Spellings differ between texts.
        </p>
        <p>
          How many squares each of them holds depends on the drawing. The old text shares the {TOTAL} squares out one way. The drawing you will usually
          see shares them out another way.
        </p>
        <CompareTable
          head={["Name", "Where", "Old text", "Usual drawing"]}
          rows={MANDALA_INNER.map((m) => {
            const each = m.names.length > 1 ? " each" : "";
            return [m.names.join(" and "), m.where, `${textSquares(m.names[0])}${each}`, `${blockSize(m) / m.names.length}${each}`];
          })}
          caption={`Squares held by each inner deity. Both ways fill the board: ${TEXT_SUM.join(" + ")} = ${sum(TEXT_SUM)} in the old text, ${USUAL_SUM.join(" + ")} = ${sum(USUAL_SUM)} in the usual drawing.`}
        />
        <p>
          The edge deities make up the difference. In the old text the names at positions 3 to 7 of each side hold two squares: their own on the edge
          and the one behind it. That is {EDGE_TWO} names. The other {EDGE_ONE}, three at each corner, hold one square. In the usual drawing every
          edge deity keeps to one square, so the inner deities get more room.
        </p>
        <p>
          The door rules do not change: both drawings put the same name on the same edge square. Switch the figure above to <em>Old text</em> to see
          the old text’s share.
        </p>
        <p>
          The <strong>Brahmasthana</strong> is kept open, clean and unloaded. That means no toilet, staircase, kitchen, store, heavy furniture, pit or
          tank. Light furniture or a courtyard is fine. Guides disagree on a dining table and on pillars. Keeping both out of the middle satisfies every
          view.
        </p>
        <Callout kind="note" title="What the old texts say about the centre">
          {CENTRE_OLD}
        </Callout>
        <CentreSort />
        <Trap
          title="An open centre means a completely empty, roofless courtyard"
          wrong={<>“We cannot build a courtyard, so we cannot follow the centre rule.”</>}
          right={<>An open hall with light furniture keeps the centre rule. A courtyard is one good way, not the only way.</>}
          why="What the rule keeps out is load and dirt: toilets, stairs, kitchens, stores, heavy things, pits and tanks."
        />
        <p>
          The text also lists sensitive points of the figure, called <strong>marma</strong> points. Pillars, walls and door centres should miss them.
          Their positions are not taught in this lesson.
        </p>
      </Section>

      <Section id="today" title="How the grid is used today" eyebrow="Practice">
        <p>In daily use the same grid is read in three ways.</p>
        <CompareTable
          head={["Your question", "How to read the grid"]}
          rows={[
            ["Where does a room go?", "Nine zones: a 3 × 3 grid over the plot or the house."],
            ["Where does the main door go?", "Eight parts on each side: the 32 padas."],
            ["What happens in the middle?", "The centre is kept open."],
          ]}
        />
        <p>
          The nine zones are north, north-east, east, south-east, south, south-west, west, north-west and the centre. Fold the {TOTAL} squares in blocks
          of 3 × 3 and you get them.
        </p>
        <QuickCheck
          kind="predict"
          question="You fold the 81 squares into nine zones. What does the centre zone contain?"
          options={["Brahma’s squares and nothing else", "Brahma and parts of the four side deities", "Only half of Brahma’s squares"]}
          answer={0}
          explanation={`Each zone is a 3 × 3 block, so it has ${TOTAL / 9} squares. Brahma holds exactly the middle ${BRAHMA}. Try it below.`}
        />
        <FoldBoard />
        <p>
          The north-east zone is called {DIRECTION.NE.sanskrit} ({DIRECTION.NE.telugu}). The next lessons use these zones again and again.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "How many squares can the mandala have?", back: `81 (9 × 9) or 64 (8 × 8). The Brihat Samhita allows either.` },
            { front: "How many deities, and how are they split?", back: `${DEITIES} in all: ${OUTER} on the outer ring and ${INNER_NAMES} inside.` },
            { front: "Where does the head of the Vastu Purusha lie?", back: "In the north-east (ఈశాన్యం). He lies face down." },
            { front: "How big is the Brahmasthana?", back: `${BRAHMA} of the ${TOTAL} squares, or 4 of 64. It is the centre.` },
            { front: "Who are the 45 deities?", back: "The gods who pressed the Vastu Purusha down and stayed on him. Each holds the part of the ground he sits on, so each square of a plan has its god." },
            { front: "How do the 45 deities split?", back: "32 on the edge, eight to a side: the door positions. 13 inside: Brahma, one god on each of his four sides, and two at each inner corner (1 + 4 + 8)." },
            { front: "Why is the outer ring 32 squares and not 4 × 9 = 36?", back: "The four corners would be counted twice. Each side owns eight names; its ninth square starts the next side." },
            { front: "Why does the outer ring matter for the main door?", back: "Each outer position (pada) has a door result in the old text, so the ring is used to choose where the door goes." },
            { front: "Must the centre be completely empty?", back: "No. Light furniture or a courtyard is fine. Keep out toilet, stairs, kitchen, store, heavy furniture, pit and tank." },
            { front: "Fold 81 squares into nine zones. How many squares per zone?", back: `81 ÷ 9 = ${TOTAL / 9}. The centre zone is exactly Brahma’s block.` },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/directions-and-elements", title: "Directions and elements", why: "The nine zones get their guardians, elements and uses." },
            { href: "/vastu/main-door-and-gate", title: "Main door and gate", why: "The outer ring becomes the 32 door positions." },
            { href: "/vastu/room-placement", title: "Room placement", why: "Each room is judged by the zone it falls in, including the centre." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See the zones and the open centre applied to your own plot." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The figure", body: "A being held face down by the gods, head in the north-east. Each god holds his square." },
            { title: "The grids", body: `${TOTAL} or 64 squares. ${DEITIES} deities: ${OUTER} outer, ${INNER_NAMES} inner.` },
            { title: "The ring", body: "Eight names a side, counted clockwise from a corner. These are the door positions." },
            { title: "The centre", body: "Brahmasthana: open, clean, unloaded. Guides differ on a dining table and pillars." },
            { title: "Daily use", body: "Nine zones for rooms, 32 padas for the door, an open middle." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What is the Vastu Purusha Mandala?", a: "A square grid laid over a plan, with the figure of the Vastu Purusha in it. A deity holds each part of the grid, and building rules are read from these positions." },
          { level: "Easy", q: "What is the Brahmasthana and how is it treated?", a: `The central block of the grid, ${BRAHMA} of ${TOTAL} squares. It is kept open, clean and unloaded: no toilet, staircase, kitchen, store, heavy furniture, pit or tank.` },
          { level: "Medium", q: "How are the names on the outer ring counted?", a: "Eight to a side, clockwise. East starts at the north-east corner, south at the south-east, west at the south-west, north at the north-west." },
          { level: "Medium", q: "A friend wants a small dining table in the middle of the hall. What do you say?", a: "Guides disagree: one allows it, two say to avoid it. Moving the table out of the centre satisfies every view." },
          { level: "Hard", q: "Why can the good door positions differ between the 64-square and 81-square plans?", a: "The wall is cut in eight in one and in nine in the other. On the 81-square plan the ninth square is the next side’s corner, so each position falls at a slightly different place on the wall." },
          { level: "Hard", q: "How does the usual 81-square drawing differ from the old text for the inner deities?", a: `In the old text the four deities on the sides of Brahma hold three squares each, the eight at the inner corners hold one each, and ${EDGE_TWO} of the edge deities hold two: their own square and the one behind it. The usual drawing keeps every edge deity to one square, gives the four side deities six each and lets each inner corner pair share a block of four. The edge squares, and so the door positions, are the same in both.` },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Brihat Samhita, chapter 53, by Varahamihira, in N. C. Iyer’s 1884 translation, checked against the Sanskrit text for the squares each deity
        holds; the Garuda Purana (1.46), the Agni Purana (105 and 246) and the Narada Purana (1.56.554–556), read in Sanskrit, for the count of
        deities and the centre; the Mayamata (27.96) for the open court; and present-day Vastu guides and “32 entrance” lists for the rules about the centre and the door. Vastu does not cover structure, safety or the law: a licensed engineer designs the structure, and local building rules come first.
      </Callout>
    </>
  );
}
