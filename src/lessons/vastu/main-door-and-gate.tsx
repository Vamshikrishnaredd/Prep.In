import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { C } from "@/components/viz/colors";
import { DOOR_CENTRE, DOOR_CHOICE, DOOR_TEXTS, PADAS, UCCHA, ftIn, padaAt, padaRange } from "@/lib/vastu/rules";
import type { Side } from "@/lib/vastu/types";
import { DoorFinder, DoorStrip, EightOrNine, PadaRing } from "./widgets/main-door-and-gate";

const SIDES: Side[] = ["N", "E", "S", "W"];
const SIDE_NAME: Record<Side, string> = { N: "North", E: "East", S: "South", W: "West" };
const CORNER: Record<Side, string> = { N: "north-west", E: "north-east", S: "south-east", W: "south-west" };

/** The agreed band, as fractions of the wall from the corner the padas are counted from. */
function bandFromCorner(side: Side): [number, number] {
  const [a, b] = DOOR_CENTRE[side];
  return side === "S" || side === "W" ? [1 - b, 1 - a] : [a, b];
}
const percent = (t: number) => Math.round(t * 1000) / 10;
const bandText = (side: Side) => {
  const [a, b] = bandFromCorner(side);
  return `${percent(a)}% to ${percent(b)}%`;
};

const EXAMPLE_WALL = 24;
const [n5a, n5b] = padaRange("N", 5);
const north5 = `${ftIn(n5a * EXAMPLE_WALL)} to ${ftIn(n5b * EXAMPLE_WALL)}`;
// South position 4, counted rightly (from the south-east) and wrongly (from the south-west).
const [s4a, s4b] = padaRange("S", 4);
const southRight = `${ftIn((1 - s4b) * EXAMPLE_WALL)} to ${ftIn((1 - s4a) * EXAMPLE_WALL)}`;
// The square a reader lands in by counting four positions from the wrong end.
const southWrongPada = PADAS.S[padaAt("S", 3.5 / 8) - 1];
const padaWidth = EXAMPLE_WALL / 8;

/** The drawing below is shared with the Telugu lesson, which passes its own words. */
type Words = { t?: (text: string) => string };
const same = (text: string) => text;

export function HalvesPicture({ t = same }: Words) {
  const small = t === same ? 11 : 12;
  const x0 = 60;
  const y0 = 40;
  const len = 140;
  const at = (u: number) => Math.round(u * len);
  const mid = (side: Side) => (DOOR_CENTRE[side][0] + DOOR_CENTRE[side][1]) / 2;
  return (
    <svg
      viewBox="0 0 260 220"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label={t("A house with north up. The thick line marks the exalted half of each side and a dot marks the agreed door spot.")}
    >
      <text x={130} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
      <rect x={x0} y={y0} width={len} height={len} fill="#f4f4f5" stroke={C.muted} />
      <g stroke={C.green} strokeWidth={8}>
        <line x1={130} y1={y0} x2={200} y2={y0} />
        <line x1={200} y1={y0} x2={200} y2={110} />
        <line x1={130} y1={180} x2={200} y2={180} />
        <line x1={x0} y1={y0} x2={x0} y2={110} />
      </g>
      <g fill={C.ink}>
        <circle cx={x0 + at(mid("N"))} cy={y0} r={5} />
        <circle cx={x0 + len} cy={y0 + at(mid("E"))} r={5} />
        <circle cx={x0 + at(mid("S"))} cy={y0 + len} r={5} />
        <circle cx={x0} cy={y0 + at(mid("W"))} r={5} />
      </g>
      <text x={130} y={105} textAnchor="middle" fontSize={small} fill={C.text}>{t("thick = exalted half")}</text>
      <text x={130} y={123} textAnchor="middle" fontSize={small} fill={C.text}>{t("dot = door centre")}</text>
      <text x={44} y={114} textAnchor="middle" fontSize={12} fill={C.muted}>{t("W")}</text>
      <text x={218} y={114} textAnchor="middle" fontSize={12} fill={C.muted}>{t("E")}</text>
      <text x={130} y={202} textAnchor="middle" fontSize={12} fill={C.muted}>{t("S")}</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Where on the wall should the main door go? Two rules are in use: an old one with eight positions on each side, and a
        Telugu one that splits each side in half. This lesson teaches both and finds the spot where they agree.
      </Lead>

      <BigIdea
        hook="On every side, put the centre of the door inside the exalted half, in a position the old text also calls good."
        because="The two systems were built differently, so they overlap only in part. A door in the overlap satisfies both."
        mnemonic="North and south: the east half. East and west: the north half."
      >
        <HalvesPicture />
      </BigIdea>

      <Section id="two-systems" title="Two rules on one wall" eyebrow="Basics">
        <p>
          The <strong>facing</strong> of a plot is the side the road is on. A <strong>pada</strong> is one position on a side
          of the house. There are eight on each side, so 32 in all. The <strong>exalted half</strong> (ఉచ్చ, uccha) is the
          favoured half of a side. The other half is <strong>neecha</strong> (నీచ, debilitated).
        </p>
        <p>
          The 32 positions come from the Brihat Samhita, a 6th century text. Four more old texts use the same 32 positions and
          name their own good ones. The halves come from Telugu practice; no old text that was read has them. The two do not
          always agree, so a careful builder checks both.
        </p>
      </Section>

      <Section id="padas" title="The 32 door positions" eyebrow="The old rule">
        <p>
          Each position has a deity, and the text gives a result for a door there. The results speak of sons, rulers, wealth
          and so on. These are the tradition&apos;s claims, in the words of its time.
        </p>
        <p>
          Count <strong>clockwise</strong>, starting at a corner: north side from the north-west, east side from the
          north-east, south side from the south-east, west side from the south-west. On a {EXAMPLE_WALL} ft north wall each
          position is {ftIn(padaWidth)} wide, and position 5 runs from {north5} from the north-west corner, just east of the
          middle.
        </p>
        <PadaRing />
        <CompareTable
          head={["Side", "Good in the old text", "Good in present-day lists"]}
          rows={SIDES.map((s) => [
            SIDE_NAME[s],
            PADAS[s].filter((p) => p.bs === "good").map((p) => `${p.n} ${p.deity}`).join(", "),
            PADAS[s].filter((p) => p.modern).map((p) => `${p.n} ${p.deity}`).join(", "),
          ])}
          caption="The lists differ at south 3 and west 3 (bad in the old text) and at west 5 (good in the old text, left out today). East 2 is the text's lesser result."
        />
        <SubHeading>The same wall in four more old texts</SubHeading>
        <p>
          The Brihat Samhita is not the only old text with a door list. Three more were read in Sanskrit, and the Manasara in
          English. The numbers are the same positions, counted the same way.
        </p>
        <CompareTable
          head={["Text", "North", "East", "South", "West"]}
          rows={DOOR_TEXTS.map((t) => [
            <span key="t">
              {t.text} <span className="whitespace-nowrap text-zinc-500">({t.ref})</span>
            </span>,
            ...SIDES.map((side) => t.good[side].join(", ")),
          ])}
          caption="The Mayamata names one place for the door on each side, where the others list every good position. So does the Manasara, with a second choice on the north."
        />
        <p>
          Two things follow. First, the positions this lesson ends on (north {DOOR_CHOICE.N.both.join(", ")}, east{" "}
          {DOOR_CHOICE.E.both.join(" and ")}, south {DOOR_CHOICE.S.both.join(", ")}, west {DOOR_CHOICE.W.both.join(", ")}) are each
          counted good by at least three of these five texts. Second, present-day lists are not without old support where
          they leave the Brihat Samhita: the Matsya Purana names south 3, and the Narada Samhita names west 3.
        </p>
        <p>
          Two more texts were read and are left out of the table. The Agni Purana has two door lists that disagree with each
          other, and one of them is damaged. The Garuda Purana (1.46.36–37) confirms how the positions are counted: eight to
          a side, each side from its own corner.
        </p>
        <Trap
          title="I can count the positions from either end of the wall"
          wrong={`South wall, ${EXAMPLE_WALL} ft: take position 4 from the south-west corner. That spot is really ${southWrongPada.deity}, and the text's result there is "${southWrongPada.result}".`}
          right={`Count from the south-east corner. Position 4, ${PADAS.S[3].deity}, is ${southRight} from that corner.`}
          why="The count runs clockwise round the house, so each side has its own starting corner."
        />
      </Section>

      <Section id="halves" title="The exalted halves" eyebrow="Telugu practice">
        <p>
          Cut each side at its middle. Doors, gates and roads that hit the plot are all judged by the half they fall in.
        </p>
        <CompareTable
          head={["Side", "Exalted half", "Other half"]}
          rows={SIDES.map((s) => [
            SIDE_NAME[s],
            <span key="u">
              {UCCHA[s].english}
              <br />
              {UCCHA[s].uccha}
            </span>,
            UCCHA[s].neecha,
          ])}
        />
        <p>
          What about the exact middle? One Telugu column allows a door at the middle of the wall. Most guides avoid the exact
          middle. A door whose centre is a little inside the exalted half satisfies most guides.
        </p>
        <QuickCheck
          kind="predict"
          question="West side. Present-day lists count positions 3 and 4 as good. Which one position passes the old text AND the exalted half?"
          options={[
            "Position 3, Sugriva",
            "Position 4, Kusumadanta",
            "Position 5, Varuna",
          ]}
          answer={2}
          explanation="Position 5, Varuna, is good in the old text and lies in the north half, just north of the middle. Positions 3 and 4 lie in the south half, and the old text calls 3 bad. Slide the west door below to see it."
        />
        <DoorStrip />
      </Section>

      <Section id="agree" title="Where everything agrees" eyebrow="The answer">
        <p>
          There is one more question: eight parts or nine? The old text allows a plan of 64 squares (8 × 8) or 81 squares
          (9 × 9). With 64, and in present-day lists, a wall is cut in eight. With 81 it is cut in nine, and the ninth square
          is the next side&apos;s corner. So the good positions shift a little.
        </p>
        <EightOrNine />
        <p>
          Put the <strong>centre line</strong> of the door inside these bands. There the position is good cut in eight, the
          square is good cut in nine, and the half is exalted. On the west wall the band is position 5 (Varuna), which
          present-day lists leave out.
        </p>
        <CompareTable
          head={["Wall", "Measure from", "Door centre", "On a 30 ft wall"]}
          rows={SIDES.map((s) => {
            const [a, b] = bandFromCorner(s);
            return [SIDE_NAME[s], `${CORNER[s]} corner`, bandText(s), `${ftIn(a * 30)} to ${ftIn(b * 30)}`];
          })}
        />
        <p>
          In a small house the door is wider than one position. A {EXAMPLE_WALL} ft wall has {ftIn(padaWidth)} positions, but a
          main door is about {ftIn(3.5)}. Part of it must fall next door. That is why the rule is applied to the centre line.
        </p>
        <DoorFinder />
        <Trap
          title="The whole door must fit inside the good position"
          wrong={`A ${ftIn(3.5)} door on a ${EXAMPLE_WALL} ft wall with ${ftIn(padaWidth)} positions: reject the plan because the door does not fit.`}
          right="Check where the centre line of the door falls. Let the edges cross into the neighbour."
          why="The door is wider than the position, so no placement could ever pass the first test."
        />
      </Section>

      <Section id="rules" title="Rules for the door and the gate" eyebrow="Practical">
        <p>Most present-day guides give these rules for the main door:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>It is the largest door in the house. The old text says the same: no other door should outdo it (Brihat Samhita 53.82).</li>
          <li>It opens inwards and clockwise (hinged on the right as you enter).</li>
          <li>Its height is about twice its width. The old text gives this 2 : 1 proportion, and so do the Narada Samhita and the Garuda Purana.</li>
          <li>It is not at the exact corner of the house.</li>
          <li>
            Count doors in even numbers, and windows separately in even numbers. Avoid 10. Two guides also avoid multiples of 8.
          </li>
          <li>Put more and larger openings on the north and east, and few on the south-west.</li>
        </ul>
        <p>
          The <strong>gate</strong> follows the same halves: on the north side towards the north-east, on the east side towards
          the north-east, on the south side towards the south-east, and on the west side towards the north-west. Two gates are
          fine if the main one is larger. A gate opens inwards and should not stand higher than the compound wall. Guides give
          slightly different gate positions.
        </p>
        <Callout kind="example" title="What stands in front (dwara vedha)">
          A road running at the door or gate, a tree, a corner, a well, a pillar or a drain in front is counted as an
          obstruction. The old text says it does no harm if it is farther away than twice the height of the house. The Matsya
          Purana (255.10–14) gives the same list and the same limit. Both name the road first: a road that runs straight at the
          door brings ruin.
        </Callout>
        <Callout kind="pitfall" title="A door above a door">
          The old texts have one door rule for a house with upper floors: a door above a door is not auspicious (Brihat Samhita
          53.80). The Matsya Purana (255.16) is harsher and calls it the mouth of Death. Both verses stand in the passage on the
          doors of a house, beside the rules for the main door. The texts do not say whether inside doors are meant as well, so
          the plan maker checks the entrances only. Where every floor is a home entered at the same place, the entrance doors
          do stand one above the other, and the plan maker marks that Look again. The present-day guides that were read do not
          mention this rule.
        </Callout>
        <p>Vastu does not cover structure or safety. An engineer designs the structure, and local building rules come first.</p>
        <QuickCheck
          question="Your house faces south. Which part of the south side should the gate be in?"
          options={["Towards the south-west", "Towards the south-east", "Anywhere, gates are not judged by halves"]}
          answer={1}
          explanation="On the south side the exalted half is the east half, towards the south-east. Gates follow the same halves as doors."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card before you turn it.</p>
        <RecallCards
          cards={[
            { front: "Which half of each side is exalted?", back: "North and south sides: the east half. East and west sides: the north half." },
            { front: "Where does the count start on each side?", back: "North side: north-west. East: north-east. South: south-east. West: south-west. It runs clockwise." },
            { front: "Door centre bands, from the counting corner?", back: `North ${bandText("N")}, east ${bandText("E")}, south ${bandText("S")}, west ${bandText("W")}.` },
            { front: "Why is the rule applied to the door's centre line?", back: "The door is often wider than one position, so its edges must fall in the neighbour." },
            { front: "Why can two Vastu experts name different good positions?", back: "Some cut a wall in eight, some in nine. Lists differ too, and Telugu practice adds the exalted half." },
            { front: "Are positions 3 and 4 good on all four sides?", back: "No. Present-day lists accept south 3 and west 3, but the old text calls both bad." },
            { front: "Which old texts were read for the door positions?", back: "Brihat Samhita, Matsya Purana, Narada Samhita, Mayamata and Manasara. The agreed spots are good in at least three of the five." },
            { front: "What do the old texts say about a door above a door?", back: "It is not auspicious (Brihat Samhita 53.80; Matsya Purana 255.16). Keep an upper-floor entrance off the line of the main door below." },
            { front: "Is the exact middle of the wall the safest spot?", back: "Most guides avoid the exact middle. One Telugu column allows it. Stay inside the agreed band, which keeps clear of the exact middle." },
            { front: `${EXAMPLE_WALL} ft north wall: where is position 5?`, back: `${north5} from the north-west corner, just east of the middle.` },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/vastu-purusha-mandala", title: "The Vastu Purusha Mandala", why: "The 64 and 81 square grids behind the eight and nine parts." },
            { href: "/vastu/site-layout", title: "Placing the house on the plot", why: "The compound wall and gates on your plot." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See this door rule applied to your own plot." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Two systems", body: "32 positions from the old text, and exalted halves from Telugu practice." },
            { title: "Exalted halves", body: "East half of north and south; north half of east and west. Doors and gates both follow them." },
            { title: "Agreed spots", body: `North: Soma (5). East: Jayanta and Indra (3, 4). South: ${PADAS.S[3].deity} (4). West: Varuna (5).` },
            { title: "Centre line", body: "Judge the door by its centre, not its edges." },
            { title: "Door rules", body: "Largest door, opens inwards and clockwise, about twice as high as wide, not at a corner." },
            { title: "Other old texts", body: "Four more list good positions. The agreed spots are good in at least three of five. No door directly above the main door." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "Which half of the east side is exalted?", a: "The north half, towards the north-east." },
          { level: "Easy", q: "How should the main door open?", a: "Inwards and clockwise, hinged on the right as you enter." },
          {
            level: "Medium",
            q: "A 32 ft north wall. Where is position 5?",
            a: `Each position is ${ftIn(32 / 8)}. Position 5 runs from ${ftIn(n5a * 32)} to ${ftIn(n5b * 32)} from the north-west corner.`,
          },
          {
            level: "Medium",
            q: "A guide says the south door can go in position 3. What do you check?",
            a: "Present-day lists count south 3 as good, but the old text calls it bad (loss of standing). Position 4 is accepted by both.",
          },
          {
            level: "Medium",
            q: "One consultant follows the Matsya Purana for a south door and another the Brihat Samhita. Which positions will each name?",
            a: `The Matsya Purana names south 3 and 5 (${PADAS.S[2].deity} and ${PADAS.S[4].deity}). The Brihat Samhita names south 4 (${PADAS.S[3].deity}) and calls 3 bad; the Narada Samhita, the Mayamata and the Manasara also name 4. So ask which text a consultant follows.`,
          },
          {
            level: "Hard",
            q: "A 40 ft east wall. Where can the centre of the main door go so that all readings agree?",
            a: `Measure from the north-east corner: ${bandText("E")} of 40 ft, which is ${ftIn(DOOR_CENTRE.E[0] * 40)} to ${ftIn(DOOR_CENTRE.E[1] * 40)}.`,
          },
          {
            level: "Hard",
            q: "A tree stands in front of the door and the house is 20 ft high. When does the old text say it does no harm?",
            a: `When it is farther away than twice the height of the house, so more than ${ftIn(2 * 20)}.`,
          },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The 32 positions, the 2 : 1 door proportion and the twice-the-height rule are from the Brihat Samhita, chapter 53
        (Varahamihira), in N. C. Iyer&apos;s translation. The 32 door results were checked against the Sanskrit text, which
        is followed where the two differ. The other door lists were read in Sanskrit: Matsya Purana 255, Narada Purana
        1.56 (which carries the Narada Samhita&apos;s house rules) and Mayamata 27. The Manasara (chapters 36 and 38) was read
        in P. K. Acharya&apos;s English translation. The exalted halves come from Telugu-language practice, as taught in
        Telugu Vastu columns; they were found in no old text. The door and gate rules are those repeated by present-day
        Vastu guides.
      </Callout>
    </>
  );
}
