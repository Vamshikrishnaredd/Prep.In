import { HouseSection } from "@/components/build/house-section";
import { EngRules, SourceKey, VastuRules } from "@/components/build/sources";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { BRICKWORK, COLUMN_RULES, CONTRACTS, CONTRACTS_NOTE, COST_SHARE, DRAWINGS_NOTE, CURING, EXCAVATION, FOOTING_RULES, PAYMENT_RULE, PEOPLE, PERMISSION, PERMISSION_NOTE, POUR_RULES, STAGES, STAGE_NOTE, stageWeeks } from "@/lib/build/rules";
import { AREA_PER_FLOOR_SQFT, COLUMNS, HOUSE, PLOT, STRUCT_NOTE, USERS } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";
import { FiveRites, HouseGrows, StageTimeline, WhichDrawing } from "./widgets/build-overview";

const WEEKS = stageWeeks();

/** A few engineering rules, one from each of several stages, taken from the rule tables. */
const TASTE = [
  { rule: EXCAVATION.minDepthM.text, cite: EXCAVATION.minDepthM.cite, src: EXCAVATION.minDepthM.src },
  { rule: FOOTING_RULES[2].rule, cite: FOOTING_RULES[2].cite, src: FOOTING_RULES[2].src },
  { rule: COLUMN_RULES[4].rule, cite: COLUMN_RULES[4].cite, src: COLUMN_RULES[4].src },
  { rule: POUR_RULES[2].rule, cite: POUR_RULES[2].cite, src: "IS" as const },
  { rule: `Concrete is kept wet for at least ${CURING.opcDays} days with ordinary cement (OPC) and ${CURING.blendedDays} days with blended cement. In hot, dry weather it is at least ${CURING.hotDryDays} days. This is called curing.`, cite: CURING.cite, src: "IS" as const },
  { rule: BRICKWORK[7].rule, cite: `IS 2212:1991 ${BRICKWORK[7].cite}`, src: "IS" as const },
];

export default function Lesson() {
  return (
    <>
      <Lead>
        You have a plot, a plan and some savings. What happens first, who does it, and when does the priest come? This lesson shows the whole road, from the empty plot to the house-warming (గృహప్రవేశం), in{" "}
        {STAGES.length} stages.
      </Lead>

      <BigIdea hook="A house goes up from the bottom: a concrete skeleton first, then the walls, then the skin." because="The skeleton carries the weight. The brick walls only fill the spaces between its parts, so they come after it.">
        <HouseSection upTo={0} ghost width={320} ariaLabel="The bare plot, with faint outlines of the house that will be built on it." />
        <p className="mt-2 text-center text-[13px] text-zinc-500">
          You are here: the bare plot. The faint lines are the house to come. {STRUCT_NOTE}
        </p>
      </BigIdea>

      <Section id="framed-house" title="What a framed house is" eyebrow="Basics">
        <p>
          All through this track we build one <strong>sample house</strong>. It stands on a {PLOT.w} ft × {PLOT.d} ft plot ({PLOT.sqYd} square yards) with the road on the north. It is {ftIn(HOUSE.w)} ×{" "}
          {ftIn(HOUSE.d)} outside, {AREA_PER_FLOOR_SQFT} sq ft on each floor. It has a ground floor and a first floor (written G+1), with a two-bedroom home on each, for {USERS} people in all.
        </p>
        <p>
          It is a <strong>concrete frame</strong> house: a skeleton of concrete with steel bars inside. It has four kinds of parts:
        </p>
        <CompareTable
          head={["Part", "What it does"]}
          rows={[
            [<><strong>Footing</strong>, the foundation (పునాది)</>, "A concrete pad under the ground. It spreads the weight of a column over the soil."],
            [<><strong>Column</strong>, or pillar (స్తంభం)</>, `An upright post. It takes the weight down to the footing. The sample has ${COLUMNS.length}.`],
            [<><strong>Beam</strong> (దూలం)</>, "A level member from column to column. It carries the floor above to the columns."],
            [<><strong>Slab</strong></>, "The flat concrete sheet that makes your upper floor and your roof."],
          ]}
        />
        <p>
          The walls (గోడ) of brick or block fill the gaps in this frame. They do not hold up the house.
        </p>
        <QuickCheck
          kind="predict"
          question="In a framed house, which is built first: the brick walls or the roof slab?"
          options={["The brick walls, and the roof sits on them", "The roof slab, standing on columns and beams", "Both rise together, row by row"]}
          answer={1}
          explanation="The columns and beams carry the slabs. The bricks only fill the spaces, so they come afterwards. Step through the figure below to see it."
        />
        <HouseGrows />
      </Section>

      <Section id="stages" title={`The ${STAGES.length} stages, in order`} eyebrow="The road">
        <p>
          A <strong>stage</strong> is one block of work that you can check before the next begins. Added one after another, the stages of the sample take {WEEKS[0]} to {WEEKS[1]} weeks. {STAGE_NOTE} So do not promise your family a date too early.
        </p>
        <StageTimeline />
        <SubHeading>A first taste of the engineer&apos;s rules</SubHeading>
        <p>
          Many stages have rules in an <strong>Indian Standard</strong> (IS), a national rule book for how a job is done. A “cl.” number is the clause, or numbered rule, inside it. Here are a few you will
          meet again.
        </p>
        <EngRules rules={TASTE} foot="The engineer follows the edition of each standard that is in force." />
        <Callout kind="note" title="Who decides the sizes">
          The structural engineer designs the structure. Sizes, steel and depths come from your engineer&apos;s drawings, not from this lesson. Local building rules come first.
        </Callout>
      </Section>

      <Section id="people-drawings" title="Who does what, and which drawing" eyebrow="People and paper">
        <p>
          A <strong>drawing</strong> is a measured picture that the site works from. When there is a doubt on site, the answer should come from a drawing, not from memory. A mason is called మేస్త్రీ
          (mestri) in Telugu, and the same word is used for a site supervisor.
        </p>
        <CompareTable head={["Person", "What they do"]} rows={PEOPLE.map((p) => [<strong key={p.who}>{p.who}</strong>, p.does])} />
        <p>Now try it. For each question, pick the drawing you would open.</p>
        <WhichDrawing />
        <p>{DRAWINGS_NOTE}</p>
        <QuickCheck
          question="The mason is about to mark the house on the ground. Which drawing should be in hand?"
          options={["The elevations (views of the outside walls)", "The centre-line drawing", "The electrical drawing"]}
          answer={1}
          explanation="The centre-line drawing gives the grid of column centres with the distances between them. The house is marked on the ground from it. Steel is later tied from the structural drawings."
        />
      </Section>

      <Section id="vastu" title="The five rites and the calendar" eyebrow="Vastu">
        <p>
          <strong>Vastu</strong> is the traditional Indian study of how to place and build a house. A <strong>rite</strong> is a religious ceremony. Here is what the sources say for the build as a whole. The
          label on each rule tells you where it comes from.
        </p>
        <VastuRules lesson="build-overview" />
        <SourceKey kind="vastu" />
        <p>
          The <strong>old text</strong> called the Matsya Purana names five times for the Vastu worship: laying the cord (the string that marks out the house), raising the pillar, raising the door and the
          roof beam, entering the house, and calming the site. The ground-breaking worship you know as భూమి పూజ belongs to the marking-out stage.
        </p>
        <FiveRites />
        <p>
          One point for a framed house. The roof slab is cast before the walls and the door frame go up. So the third rite, door and roof beam, covers two events that happen at different times. We place it
          with the walls and doors. Ask your priest when they want to do it.
        </p>
        <SubHeading>Which month to begin?</SubHeading>
        <p>
          The lists differ. The old text (Narada Purana) names Margashira, Phalguna, Vaishakha, Magha, Shravana and Kartika. Telugu columns agree on <strong>Magha, Vaishakha and Kartika</strong>, and they
          rule out Ashadha and Bhadrapada. On the other months they differ. Magha, Vaishakha and Kartika are on both lists. The priest names the day and the hour.
        </p>
        <p>
          Two more points come from a single source each, a Telugu newspaper column: try to finish within six months to a year of an auspicious start, and a halt in the work is not a Vastu fault in itself. If you
          do halt, protect the bars that stick out and keep water away from the foundations.
        </p>
        <Trap
          title="we will fix the Vastu later"
          wrong="Start digging now. If the pandit objects to something, we will change it after the structure is up."
          right="Get the plan checked for Vastu before any drawing is frozen (made final). Then draw, get permission and dig."
          why="Once the columns are cast, nothing in the structure can move. Only things like furniture can still shift."
        />
      </Section>

      <Section id="money" title="Permission, money and agreements" eyebrow="Before you dig">
        <p>
          <strong>Building permission</strong> is the local authority&apos;s approval of your plan. Have it, or your registration, before anyone digs. <strong>Self-certification</strong> is your own
          statement that the plan follows the rules. The table shows what a few pages said about Telangana and Andhra Pradesh. {PERMISSION_NOTE}
        </p>
        <CompareTable head={["Where", "What the page says", "Which page"]} rows={PERMISSION.map((p) => [p.where, p.what, p.cite])} />

        <SubHeading>Three kinds of contract</SubHeading>
        <CompareTable head={["Kind", "How it works", "Watch out"]} rows={CONTRACTS.map((c) => [<strong key={c.kind}>{c.kind}</strong>, c.how, c.risk])} />
        <p>
          {CONTRACTS_NOTE} Whatever the kind, write the <strong>brands and grades</strong> of materials into the agreement. A grade is the strength class, for example of cement or steel. Two
          builders&apos; guides say how to pay: {PAYMENT_RULE.text}
        </p>
        <Trap
          title="paying on fixed dates keeps the work on time"
          wrong="So much money on the 1st of every month, whatever has been done."
          right="A payment when the footings are done and checked, the next when the first slab is done and checked, and so on."
          why="A payment tied to a date falls due whether or not the work is done. A payment tied to a stage waits until the work is finished and checked. Write this into the agreement."
        />

        <SubHeading>Where the money goes</SubHeading>
        <p>
          One builders&apos; guide gives these rough ranges for shares of the total cost. They are estimates only.
        </p>
        <CompareTable head={["Part of the house", "Share of cost"]} rows={COST_SHARE.map((c) => [c.part, `${c.low}–${c.high}%`])} />
      </Section>

      <Section id="checks" title="What you can check yourself" eyebrow="Owner's checks">
        <p>You do not need to be an engineer for these. Do them before the first pit is dug.</p>
        <StepsList
          items={[
            { title: "Building permission or registration is in hand", body: "On the approved plan, or the site plan, check the setbacks and open space." },
            { title: "The structural drawings are in your hand", body: "Footings, columns, beams, slabs and stair, made by the structural engineer." },
            { title: "The Vastu check is finished", body: "The pandit or consultant has seen the plan, and any change is already on the drawings." },
            { title: "The agreement names materials and stages", body: "Brands, grades, and which finished stage releases which payment." },
            { title: "One file holds everything", body: "Every drawing, bill and test report goes into the same file, from the first day." },
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "What are the four parts of a concrete frame?", back: "Footings in the ground, columns on them, beams between the columns, and slabs on the beams." },
            { front: "Why do brick walls come after the frame?", back: "The frame carries the house. The walls only fill the spaces between its parts." },
            { front: "What must be in your hand before digging?", back: "Building permission or registration, and the structural drawings." },
            { front: "Which drawing is used to mark the house on the ground?", back: "The centre-line drawing: the grid of column centres." },
            { front: "Name the five times of Vastu worship (Matsya Purana).", back: "Laying the cord, raising the pillar, raising the door and roof beam, entering the house, calming the site." },
            { front: "Why must the Vastu check happen before the drawings are frozen?", back: "After the columns are cast, nothing in the structure can move." },
            { front: "Is paying the contractor on fixed dates safe?", back: "No. Pay for stages that are finished and checked." },
            { front: "How long does the sample's stage list take, end to end?", back: `${WEEKS[0]} to ${WEEKS[1]} weeks if the stages run one after another. It is these lessons' own rough estimate, not a promise.` },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "Put your own plot in and get a plan to check before any drawing is frozen." },
            { href: "/vastu/construction-sequence", title: "The order of construction in Vastu", why: "The Vastu view of what to build first." },
            { href: "/house-construction/materials", title: "Cement, steel, sand, bricks and water", why: "The next lesson: what the house is made of." },
            { href: "/house-construction/marking-out", title: "Bhoomi puja and marking out", why: "The first stage on the plot, with the first of the five rites." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Skeleton, walls, skin", body: "Footings, columns, beams and slabs first. Then brick walls. Then pipes, wires, plaster and finishes." },
            { title: `${STAGES.length} stages`, body: "Plan, mark, site yard, foundation, plinth, ground floor, first floor, walls, terrace, services, finishes, entry." },
            { title: "Drawings answer questions", body: "Site plan for boundaries, centre-line drawing for marking out, structural drawings for steel, plumbing and electrical drawings for services." },
            { title: "Five rites", body: "Cord, pillar, door and roof beam, entry, calming the site (Matsya Purana 256.10–11). The priest names the day and hour." },
            { title: "Protect your money", body: "Building permission or registration first. Brands and grades in writing. Payment for checked stages, not dates." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What carries the weight in a framed house: the walls or the frame?", a: "The frame: slabs pass the weight to beams, beams to columns, columns to footings, and footings to the soil. The brick walls only fill the spaces." },
          { level: "Easy", q: "Who designs the columns and footings, and on which drawings do you see them?", a: "The structural engineer. They are in the footing and column drawings, with size, depth and steel for each." },
          { level: "Medium", q: "Your contractor wants to start digging while the structural drawings are “coming next week”. What do you say?", a: "Wait. Building permission or registration, and the structural drawings, should be in hand before anyone digs. The pit sizes and depths come from the structural drawings." },
          { level: "Medium", q: "A relative says the Vastu rites are only the ground-breaking worship and the house-warming. What does the old text say?", a: "The Matsya Purana (256.10–11) names five times: laying the cord, raising the pillar, raising the door and the roof beam, entering the house, and calming the site. Today the last is usually joined to the house-warming." },
          { level: "Medium", q: "What should a turnkey (one price) agreement say, besides the price?", a: "A written specification with brands and grades of materials, and payments tied to stages that are finished and checked. A loose specification lets cheaper materials in." },
          { level: "Hard", q: "The stage list adds up to a certain number of weeks. Why can your build take more or less?", a: `The list adds to ${WEEKS[0]} to ${WEEKS[1]} weeks only if stages follow one another, and that is these lessons' own rough estimate. Some stages overlap, which saves time. Rain, money and labour change everything. One cement maker's guide gives 10 to 15 months, and also 12 to 24 months for a whole house.` },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Old texts, read in the Sanskrit: the Matsya Purana (chapters 255 and 256), the Narada Purana (1.56) and the Brihat Samhita (chapter 53). Standards, read in the editions published online: IS 456:2000
        (cl. 13.2, 13.5.1, 26.4.2.1 and 26.4.2.2), IS 1904:1986 (cl. 7.2) and IS 2212:1991 (cl. 11.10). One builders&apos; guide gives the cost shares, one cement maker&apos;s guide the 10 to 15 and 12 to 24
        months, and a Telugu newspaper column the two points on finishing and halting. The Vastu notes on the stages also draw on present-day guides and books and on Telugu columns and pages. The weeks are
        these lessons&apos; own rough estimate. The list of drawings follows one builders&apos; guide, with the centre-line drawing added by these lessons. The kinds of contract follow one builders&apos; guide, and two builders&apos; guides give the rule on stage payments. The lines on building permission come from the
        pages named in that table, read in December 2026. The table of who does what is a plain description with no source named, and the owner&apos;s checks are these lessons&apos; own. No practising pandit and no structural engineer has reviewed this lesson.
        Use it to ask good questions, not to replace them.
      </Callout>
    </>
  );
}
