import Link from "next/link";
import { HouseSection } from "@/components/build/house-section";
import { EngRules, VastuRules } from "@/components/build/sources";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { electricalRules, ftToM, OCCUPANCY, PERMISSION_NOTE, plumbingRules, READY_CHECKS, RITES, SQFT_PER_M2, TERRACE, VASTU_AT_STAGE, VASTU_PRAYER } from "@/lib/build/rules";
import { LEVELS, PLOT, STRUCT_NOTE } from "@/lib/build/sample";

const PLOT_M2 = Math.round((PLOT.w * PLOT.d) / SQFT_PER_M2);
import { DefectWalk, FiveRites, ReadyToEnter, WhichEntry } from "./widgets/griha-pravesha";

const HANDOVER_TESTS = [
  ...plumbingRules("supply-test").filter((r) => r.rule.startsWith("Water lines")),
  ...plumbingRules("toilet").filter((r) => r.rule.startsWith("Each toilet floor")),
  ...plumbingRules("drain-test").filter((r) => r.rule.startsWith("Nothing is covered")),
  ...electricalRules("guards").filter((r) => r.rule.startsWith("An MCB")),
  ...electricalRules("test").filter((r) => r.rule.startsWith("The finished wiring") || r.rule.startsWith("The contractor")),
  ...electricalRules("earth").filter((r) => r.cite?.startsWith("IS 3043:1987")),
  { rule: TERRACE.ponding.text, src: TERRACE.ponding.src },
  { rule: TERRACE.parapet.text, src: TERRACE.parapet.src },
];

// The first list is the one in the tables; the second is one present-day guide's list, given in the same rule's note.
const MONTHS_A = (VASTU_AT_STAGE["griha-pravesha"].find((r) => r.rule.startsWith("Good months"))?.rule ?? "").replace("Good months: ", "").replace(".", "").split(", ");
const MONTHS_B = ["Vaishakha", "Jyeshtha", "Magha", "Phalguna"];
const MONTHS_BOTH = MONTHS_A.filter((m) => MONTHS_B.includes(m));

export default function Lesson() {
  const oldChecks = READY_CHECKS.filter((c) => c.kind === "old");

  return (
    <>
      <Lead>
        <p>
          The paint is dry and the relatives are asking for the date. Is the house ready, or only looking ready? This last stage answers that question, and then you enter.
        </p>
        <p>
          You will check the house room by room, collect the papers, and learn what the house-warming, <strong>griha pravesha</strong> (గృహప్రవేశం), contains. The stage before this one was{" "}
          <Link className="font-medium text-indigo-700 underline" href="/house-construction/finishes">plaster, floors, woodwork and paint</Link>.
        </p>
      </Lead>

      <BigIdea hook="Check the house first, then worship, then enter." because="A defect is easier to get fixed before the last payment and before your things are inside. The Narada Purana (1.56.619), too, says not to enter a house without door leaves, a roof, the offering and the feeding.">
        <HouseSection width={260} ariaLabel="The sample house, finished, cut from west to east" />
      </BigIdea>

      <Callout kind="note" title="Who decides what">
        The structural engineer designs the structure. Sizes, steel and depths come from the drawings, not from this lesson, and local building rules come first. {STRUCT_NOTE} Your family priest names
        the day and conducts the rite.
      </Callout>

      <Section id="ready" title="Is the house ready?" eyebrow="Before the date">
        <p>
          &quot;Ready&quot; has two meanings here. The Narada Purana asks for a few things before anyone enters. Present-day guides add more, such as water at the taps and a kitchen you can cook in. These lessons add checks of their own, such as power, drains and the papers.
        </p>
        <QuickCheck
          kind="predict"
          question="By the old text (Narada Purana 1.56.619), which two parts must a house have before it is entered?"
          options={["Door leaves and a roof", "Paint and working taps", "A compound wall and a gate", "A kitchen and a toilet"]}
          answer={0}
          explanation="The verse names door leaves and a roof, and also asks that the offering and the feeding be given. Water and a working kitchen are what present-day guides add, and one guide asks for finished paint. Try it in the list below."
        />
        <ReadyToEnter />
        <p>
          A <strong>door leaf</strong> (తలుపు) is the moving panel that closes a doorway, also called a shutter. The old text speaks of door leaves and a roof: these are the {oldChecks.length} old-text items in the list. Testing the locks and looking for roof leaks are
          these lessons&apos; own checks.
        </p>
        <Trap
          title="The date is good, so we can enter before the doors are fixed."
          wrong="Enter on the named day with door frames but no door leaves."
          right="Fix every door leaf and finish the roof first. If they cannot be ready, ask the priest for another day."
          why="Narada Purana 1.56.619 calls a house without door leaves, roof, offering and feeding a mine of misfortunes. An open house also cannot be locked."
        />
      </Section>

      <Section id="walk" title="The walk and the papers" eyebrow="Your checks">
        <p>
          A <strong>defect list</strong> (site people also say snag list) is a written list of everything that is wrong or unfinished. Walk the house with the mason (మేస్త్రీ) or contractor. Write each
          fault with its room. Walk again after the repairs.
        </p>
        <DefectWalk />
        <StepsList
          items={[
            { title: "Walk every room of both floors", body: "Then the stairs, any balconies, the stair-head room, the terrace with its parapet (పిట్టగోడ), and the plot: gate, sump, borewell and septic tank." },
            { title: "Get the list signed off", body: "Each defect is closed and seen by you, and the list is signed." },
            { title: "Pay the final bill after that", body: "Not before." },
            { title: "Collect the handover things", body: "All keys, the guarantees, and the drawings." },
            { title: "Put the papers in one file", body: "The approved plan or the registration, structural drawings, bills and guarantees." },
          ]}
        />
        <Trap
          title="Pay the last bill now; they will fix the small things later."
          wrong="Hand over the full amount while the defect list is still open."
          right="Close the list, check each repair, then make the final payment."
          why="Once everything is paid, it is harder to get anyone back."
        />
        <SubHeading>Occupancy certificate</SubHeading>
        <p>
          An <strong>occupancy certificate</strong> is the local body&apos;s paper saying a building may be lived in. Ask your local body whether your house needs one before you move in.
          {" "}{OCCUPANCY.what} {PERMISSION_NOTE}
        </p>
        <Callout kind="example" title="The sample house">
          Its plot is about {PLOT_M2} sq m, under the {OCCUPANCY.plotM2} sq m. Its roof is {ftToM(LEVELS.roof).toFixed(2)} m above the ground, and the top of its parapet is {ftToM(LEVELS.parapetTop).toFixed(2)} m. So
          whether it is within the {OCCUPANCY.heightM} m depends on where the rule measures the height to. That page does not say: ask.
        </Callout>
        <SubHeading>Tests from earlier stages: ask to see the results</SubHeading>
        <p>
          Most of these were done in earlier stages, before tiles and plaster hid the work. Ask for the results now. The <strong>RCCB</strong> is the safety switch in the main board that cuts power on
          a current leak. Press its test button yourself.
        </p>
        <EngRules title="Tests and limits worth asking about at handover" rules={HANDOVER_TESTS} />
      </Section>

      <Section id="old-texts" title="What the old texts ask at entry" eyebrow="Vastu at this stage">
        <p>
          <strong>Vastu</strong> is the traditional Indian teaching about building a house. Each rule below carries the kind of source it comes from. What a text promises or warns is its claim, not a
          proven fact.
        </p>
        <VastuRules lesson="griha-pravesha" />
        <p>
          The last two of the five rites belong to this stage: <strong>{RITES[3].sanskrit}</strong> ({RITES[3].name.toLowerCase()}) and <strong>{RITES[4].sanskrit}</strong> ({RITES[4].name.toLowerCase()}
          , the Vastu shanti worship). The five are listed in Matsya Purana 256.10–11.
        </p>
        <FiveRites />
        <SubHeading>The Vastu worship, as the Narada Purana describes it</SubHeading>
        <p>
          The <strong>Vastu Purusha</strong> is the being the tradition sees lying in the ground under the house. Narada Purana 1.56.600–617 asks for this: 81 squares (9 × 9) are drawn on rice at the
          middle of the house. 45 deities are worshipped there, 32 on the outside and 13 inside (verse 602). Then comes a prayer to the Vastu Purusha, verse 615:
        </p>
        <Callout kind="example" title={`${VASTU_PRAYER.cite} (our translation)`}>
          <em>{VASTU_PRAYER.sanskrit}</em>
          <br />
          &quot;{VASTU_PRAYER.english}&quot;
        </Callout>
        <p>
          Verse 618 says that entering without this worship brings illness and trouble. Verse 619 adds the door leaves, roof, offering and feeding. For the entry itself, Matsya Purana
          257.22–23 has Brahmins go in front with a full pot (పూర్ణ కలశం) dressed with curds, unbroken rice, mango leaves, flowers and fruit, and the owner in white with incense. Brihat Samhita 53.125
          describes a house strewn with flowers, hung with festoons (strings of decoration), with pots full of water and the sound of chanting.
        </p>
      </Section>

      <Section id="today" title="The rite today" eyebrow="Practice">
        <p>
          Customs differ from family to family. A Telugu newspaper column describes this practice: the couple walk round the house starting at the north-east (ఈశాన్యం), with a cow and calf and a
          full pot. They step in right foot first and stay three nights. One present-day guide adds that milk is boiled in a new vessel until it runs over.
        </p>
        <WhichEntry />
        <SubHeading>Where sources disagree</SubHeading>
        <CompareTable
          head={["Question", "One side", "Other side", "Keeps both"]}
          rows={[
            [
              "Which months?",
              `Columns of one Telugu newspaper: ${MONTHS_A.join(", ")}`,
              `One present-day guide: ${MONTHS_B.join(", ")}`,
              `This lesson's own working, a month on both: ${MONTHS_BOTH.join(", ")}`,
            ],
            ["How finished?", "Narada Purana 1.56.619: door leaves and roof, with the offering and feeding done", "Present-day guides add windows, water and a kitchen you can cook in. One guide also asks for finished paint and electrical fittings; a Telugu column lets electrical work, plumbing and woodwork wait if the day is near", "This lesson's own advice: meet both before you enter"],
          ]}
        />
        <p>
          Two present-day guides also say to avoid Chaturmasa, the four months of the rains that run from Ashadha into Kartika. So the sources disagree on Shravana and Kartika. These lists only narrow the choice. The priest names the day.
        </p>
        <QuickCheck
          question="A family returns to their own house after it was rebuilt following damage. Which entry do present-day guides call this?"
          options={["apurva", "sapurva", "dvandva"]}
          answer={2}
          explanation="Dvandva is a return after rebuilding or damage. Apurva is the first entry into a new house, and sapurva is a return after a long absence."
        />
      </Section>

      <Section id="after" title="After the first night" eyebrow="Living in it">
        <p>The build is over, but two things stay with you.</p>
        <StepsList
          items={[
            { title: "Keep the file safe", body: "Drawings show where things are when you repair or add to the house. Guarantees are useful only if you can find them." },
            { title: "Honour the main door", body: "The old text (Matsya Purana 255.19) says the main door is decked with pots, leaves and creepers, and honoured every day with unbroken rice and water." },
          ]}
        />
        <p>
          That closes the track. It began with <Link className="font-medium text-indigo-700 underline" href="/house-construction/build-overview">the whole build at a glance</Link>: an empty plot and a list of stages. Now there is a
          house on the plot.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "Old text: what must a house have, and what must be done, before entry?", back: "Door leaves and a roof, with the offering and the feeding given (Narada Purana 1.56.619)." },
            { front: "When is the final bill paid?", back: "After every defect on the room-by-room list has been closed and checked." },
            { front: "What goes into the one file?", back: "The approved plan or the registration, structural drawings, bills and guarantees." },
            { front: "Name the five times of Vastu worship.", back: "Laying the cord, raising the pillar, raising the door and roof beam, entering, calming the site (Matsya Purana 256.10–11)." },
            { front: "How many squares and deities in the worship before entry?", back: "81 squares drawn on rice at the middle of the house; 45 deities, 32 on the outside and 13 inside (Narada Purana 1.56.600–617)." },
            { front: "apurva, sapurva, dvandva?", back: "First entry into a new house; return after a long absence; return after rebuilding or damage (present-day guides)." },
            { front: "Why not rely on one list of good months?", back: "The two lists differ. This lesson's own working: a month on both keeps both. A priest names the day." },
            { front: "Does every house need an occupancy certificate?", back: "Do not assume either way. Ask your local body whether your house needs one before you move in." },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/construction-sequence", title: "Construction sequence", why: "The rites and the order of work seen from the Vastu side." },
            { href: "/vastu/vastu-purusha-mandala", title: "Vastu Purusha mandala", why: "The grid of squares and its deities." },
            { href: "/house-construction/finishes", title: "Plaster, floors, woodwork and paint", why: "Tiles, doors, paint and fittings: what your walk checks." },
            { href: "/house-construction/build-overview", title: "The whole build at a glance", why: "The stages you have now walked through." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Ready", body: "Doors and roof first (old text). Windows, water and a usable kitchen (present-day guides). Drains, power and railings (these lessons' own checks)." },
            { title: "Defects", body: "Walk every room, write, repair, walk again, then pay the final bill." },
            { title: "Papers", body: "One file. Keys, guarantees and drawings received. Ask about the occupancy certificate." },
            { title: "The rite", body: "Vastu worship, offering and feeding, then entry (Narada Purana 1.56.618–619). Customs differ; the priest names the day." },
            { title: "Sources", body: "Keep apart what an old text says, what guides say, and what an engineer checks." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What is a defect list?", a: "A written list of everything wrong or unfinished, made room by room. It is closed before the final payment." },
          { level: "Easy", q: "What does apurva entry mean?", a: "The first entry into a new house. This is what present-day guides call it." },
          { level: "Medium", q: "Which readiness items rest on the old text, and which on today's practice?", a: "The old text asks for door leaves and a roof, and also the offering and the feeding. Present-day guides add windows, water, a kitchen you can cook in, and paint and electrical fittings (one guide; a Telugu column lets electrical work wait). Drains and roof leaks, power and RCCB, railings, papers and the defect list are these lessons' own checks." },
          { level: "Medium", q: "Your contractor says the doors will come next month, but the good date is next week. What do you do?", a: "Do not enter a house without door leaves. The Narada Purana (1.56.619) warns against it, and the house cannot be locked. Ask the priest for another day, or get the doors fixed first." },
          { level: "Hard", q: "Two sources give different months for griha pravesha. How do you handle it?", a: `Say that they differ. A month on both lists (${MONTHS_BOTH.join(", ")}) keeps both: that is this lesson's own working. Two present-day guides say to avoid Chaturmasa, and the priest names the day.` },
          { level: "Hard", q: "Describe the Vastu worship before entry as the Narada Purana gives it.", a: "81 squares are drawn on rice at the middle of the house, 45 deities are worshipped there (32 on the outside, 13 inside), and the Vastu Purusha is asked to keep the house rich in wealth and grain (1.56.600–617). The text says entry without it brings illness and trouble (1.56.618)." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Old texts, read in the Sanskrit: Narada Purana 1.56, Matsya Purana chapters 255, 256 and 257, and chapter 53 of Varahamihira&apos;s Brihat Samhita (verse numbers of the 1884 English translation); translations are our own. For practice: present-day Vastu guides,
        Telugu newspaper columns and builders&apos; guides. The walk round the house comes from one Telugu newspaper column, the boiling of milk from one present-day guide, and the first month list from the columns of one Telugu newspaper. Standard used, for the earthing plate:
        IS 3043:1987 (cl. 9.2.1), in the edition published online. The parapet height is as one guide quotes the National Building Code, which was not read. The line on the occupancy certificate is from the state&apos;s own page of questions and answers, read in December 2026. No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
