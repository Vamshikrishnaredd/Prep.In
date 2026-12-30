import Link from "next/link";
import { HouseSection } from "@/components/build/house-section";
import { EngRules, SourceKey, VastuRules } from "@/components/build/sources";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ANTI_TERMITE, ANTI_TERMITE_NOTE, bermWidth, BLACK_COTTON, COVER, COVER_TOLERANCE, EXCAVATION, FOOTING_RULES, FOUNDATION_TYPES, FOUNDATION_TYPES_NOTE, ftToM, HASTA_IN, POUR_RULES, SOIL_TEST } from "@/lib/build/rules";
import { COLUMNS, columnVerdict, footingConcrete, pitVolume, STRUCT, STRUCT_NOTE } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";
import { BackfillFigure, PitCutFigure, PitOrderFigure, QuantityFigure } from "./widgets/foundation";

const PITS = COLUMNS.length;
const SOIL = pitVolume();
const CONCRETE = footingConcrete();
const BERM = ftIn(bermWidth(STRUCT.pitDepthFt));
const PIT_M = ftToM(STRUCT.pitDepthFt).toFixed(2);
const VERDICT = columnVerdict(COLUMNS);

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          The pegs and lime lines from <Link className="font-medium text-indigo-700 underline" href="/house-construction/marking-out">marking out</Link> are on the ground. Now the digging starts. In a few weeks everything you dig and pour will be under the soil, and nobody will see it again.
        </p>
        <p>
          The <strong>foundation</strong> (పునాది) is the part of the house below the ground that passes its weight into the soil. This lesson shows how deep it goes, in what order it is built, and what you must check before concrete hides the steel.
        </p>
      </Lead>

      <BigIdea hook="Each pillar stands on a wide flat foot, and that foot spreads its load on firm soil." because="A wide pad puts less weight on each patch of soil than a narrow pillar end would.">
        <HouseSection upTo={2} highlight={["pcc", "footing"]} ghost width={340} />
        <p className="mt-2 text-xs text-zinc-500">
          Where we are: pits dug, concrete beds and footing pads cast. The cut shows three of the {PITS} pits. {STRUCT_NOTE}
        </p>
      </BigIdea>

      <Callout kind="note" title="Who decides the sizes">
        The structural engineer designs the structure. Sizes, steel and depths come from the engineer&apos;s drawings, not from this lesson. Local building rules come first.
      </Callout>

      <Section id="holds-up" title="What holds the house up" eyebrow="Basics">
        <p>
          A <strong>column</strong> (pillar, స్తంభం) carries the weight of the floors down. A <strong>footing</strong> is the wider block of concrete under it. The flat slab of that block is called the <strong>pad</strong>. Our sample house has {PITS} columns, so it has {PITS} pits, each {ftIn(STRUCT.footingFt)} × {ftIn(STRUCT.footingFt)} and {ftIn(STRUCT.pitDepthFt)} deep, with a pad {ftIn(STRUCT.footingThickFt)} thick.
        </p>
        <p>Not every house gets the same kind of foundation. The soil and the plan decide.</p>
        <CompareTable head={["Kind", "When it is used"]} rows={FOUNDATION_TYPES.map((f) => [f.name, f.when])} caption={FOUNDATION_TYPES_NOTE} />
        <p>
          A <strong>soil test</strong> tells the engineer what is under your plot. It belongs to the planning stage, with the drawings and the permission, before anyone digs. {SOIL_TEST.text} The sample house has only two storeys. Even so, ask your structural engineer whether your plot needs a test.
        </p>
        <Callout kind="pitfall" title="Black cotton soil and filled ground">
          Black cotton soil swells when wet and shrinks when dry. {BLACK_COTTON.text} {BLACK_COTTON.note} If your pit shows black cotton, filled or loose soil, call the engineer before anything is cast.
        </Callout>
      </Section>

      <Section id="depth" title="How deep, and how safe" eyebrow="Digging">
        <p>
          <strong>Natural ground</strong> means the soil as it lay before anyone filled or heaped it. Four figures matter here. The first is a least depth, not a target.
        </p>
        <EngRules
          title="Depth and safety of the pit"
          rules={[
            { rule: EXCAVATION.minDepthM.text, cite: EXCAVATION.minDepthM.cite, src: EXCAVATION.minDepthM.src },
            { rule: EXCAVATION.typicalDepthM.text, src: EXCAVATION.typicalDepthM.src },
            { rule: EXCAVATION.berm.text, cite: EXCAVATION.berm.cite, src: EXCAVATION.berm.src },
            { rule: EXCAVATION.deep.text, cite: EXCAVATION.deep.cite, src: EXCAVATION.deep.src },
          ]}
        />
        <p>
          <strong>Sloped</strong> sides lean outwards instead of standing straight up. <strong>Supported</strong> sides are held by boards or props. The sample pits are {ftIn(STRUCT.pitDepthFt)} ({PIT_M} m) deep, so they just reach the depth where this is asked for.
        </p>
        <QuickCheck
          kind="predict"
          question={`A pit is ${ftIn(STRUCT.pitDepthFt)} deep. How far back from its edge must the dug soil lie, at least?`}
          options={["6 inches", BERM, ftIn(STRUCT.pitDepthFt), "It may lie at the edge"]}
          answer={1}
          explanation={`At least a third of the depth: ${BERM} (IS 3764:1992 cl. 7.1). Try it in the figure below.`}
        />
        <PitCutFigure />
      </Section>

      <Section id="bed" title="The lean bed, and termites" eyebrow="Before the steel">
        <p>
          First the bottom of the pit is made level, watered and <strong>rammed</strong> (beaten down hard). Water that collects in the pit is pumped out. The last layer before the steel is the <strong>lean concrete bed</strong>, also called <strong>PCC</strong> (plain cement concrete, with no steel). It gives a clean, flat floor and keeps soil out of the footing concrete.
        </p>
        <p>
          <strong>Termite treatment</strong> means soaking the soil with a chemical, so that termites (white ants, చెదలు) cannot come up through it into the house. Where the soil is treated depends on what the foundation is made of.
        </p>
        <EngRules
          title="Termite treatment of the soil"
          src="IS"
          standard="IS 6313 (part 2):2001"
          rules={ANTI_TERMITE.map((a) => ({ rule: `${a.where}: ${a.rate}.`, cite: a.cite }))}
          foot={ANTI_TERMITE_NOTE}
        />
        <Callout kind="example" title="The sample house">
          Its footings and columns are reinforced concrete. So the row for reinforced concrete foundations applies, not the two rows for brick or stone foundations. By this standard the pit bottoms need no treatment. The soil against the concrete is treated as the earth is filled back, starting 500 mm below ground level. Ask the applicator which clauses the quote follows, and how many litres go where.
        </Callout>
        <EngRules
          title="The pit bottom and the bed"
          rules={[
            { rule: EXCAVATION.bed.text, src: EXCAVATION.bed.src },
            { rule: EXCAVATION.water.text, src: EXCAVATION.water.src },
            FOOTING_RULES[0],
          ]}
        />
      </Section>

      <Section id="steel" title="Steel, cover and the pour" eyebrow="The footing">
        <p>
          On the bed goes a <strong>mesh</strong>: steel bars laid crosswise and tied. <strong>Cover</strong> is the thickness of concrete from its outer face to the nearest steel. <strong>Cover blocks</strong> are small concrete pieces that hold the mesh up by that amount. For a footing the cover is at least {COVER[0].coverMm} mm ({`IS 456 ${COVER[0].cite}`}). {COVER_TOLERANCE}
        </p>
        <p>
          <strong>Starter bars</strong> (dowels) are the first lengths of the column&apos;s steel. They stand up out of the footing, and the column is joined to them later. The column&apos;s own bars may be carried down into the footing instead. Either way they must stand where the drawing puts the column, before the pour.
        </p>
        <p>
          <strong>M25</strong> is a grade, or strength class, of concrete. Buried concrete counts as <strong>moderate exposure</strong> (it stays in contact with soil that is not aggressive). M25 is then the least grade for reinforced concrete.
        </p>
        <EngRules title="The footing" rules={FOOTING_RULES.slice(1, 6)} />
        <EngRules title="The pour" src="IS" rules={POUR_RULES} />
        <Trap
          title="A few bits of brick will hold the mesh up well enough"
          wrong="Broken brick pushed under the bars on the day of the pour."
          right={`Concrete cover blocks that give at least ${COVER[0].coverMm} mm, firmly under the mesh.`}
          why={`IS 456 ${COVER[0].cite} asks for at least ${COVER[0].coverMm} mm of cover. Guides add: the steel sits on small concrete cover blocks, never on soil or broken brick.`}
        />
        <p>Now see how much comes out of the ground and how much concrete goes in. Move the two sliders.</p>
        <QuantityFigure />
        <p>
          For the sample: {Math.round(SOIL.cft)} cu ft ({SOIL.m3.toFixed(1)} m³) of soil, {CONCRETE.bedM3.toFixed(2)} m³ of lean bed and {CONCRETE.padM3.toFixed(2)} m³ in the pads. These are arithmetic on illustrative sizes. A <strong>test cube</strong> is a small block cast from the same concrete and crushed later to check its strength (IS 456 cl. 15.2 to 15.4).
        </p>
      </Section>

      <Section id="vastu" title="What Vastu says here" eyebrow="Vastu">
        <VastuRules lesson="foundation" />
        <p>
          Most present-day guides and a Telugu column give a clear direction. You <strong>dig</strong> from the north-east (ఈశాన్యం) towards the south-west (నైరుతి). You <strong>fill and build</strong> the other way, from the south-west towards the north-east.
        </p>
        <SubHeading>Where the sources disagree: the first stone</SubHeading>
        <p>
          The old text (Brihat Samhita 53.112, in the Sanskrit) lays it at the south-east (ఆగ్నేయం) and goes round clockwise. The 1884 English translation prints north-east. Present-day sources differ again. One English site gives the south-west corner of the trenches on two of its pages and the north-east of the marking on a third. One Telugu column gives the south-west. Another calls a north-east pit the common practice, and argues for the navel point of the plot instead. No one choice keeps all of these. Leave the choice to your family priest, and tell the mason before the day.
        </p>
        <p>
          The old Matsya Purana (256.25–26) also sets the pillars going round clockwise. The Brihat Samhita (53.57–58) keeps pillars and buried things off the <strong>vital points</strong> (marmas) of the grid: the points where its six named lines meet, and the exact middle of each square. In the sample house, {VERDICT.onMarma.length === 0 ? `no column body covers one (all ${VERDICT.count} were checked)` : `columns ${VERDICT.onMarma.join(", ")} cover one`}, and {VERDICT.inBrahma.length === 0 ? "no part of any column lies in Brahma's place" : `columns ${VERDICT.inBrahma.join(", ")} reach into Brahma's place`}. That is the middle ninth of the house, which most present-day guides keep free of pillars.
        </p>
        <p>
          The Narada Purana (1.56.571) places a deposit in a pit one hasta deep at the middle of the house. A hasta is an old measure, taken here as {HASTA_IN} inches. One present-day guide describes a pot (kalash) with nine gems, a little gold, a silver coin and grains, placed with the first stones. It says what goes in differs by region and community. No Vastu source that was opened gives a depth for the foundation. That figure is the engineer&apos;s.
        </p>
        <PitOrderFigure />
      </Section>

      <Section id="order" title="The order: dig, build, fill back" eyebrow="On site">
        <StepsList
          items={[
            { title: "Dig", body: "Pits on the pegged lines, to the drawing's size and depth. Dug soil kept back from the edge." },
            { title: "Prepare the bottom", body: "Level, water and ram. Leave no soft spot. Pump out water." },
            { title: "Lean concrete bed", body: "A flat bed under every pad." },
            { title: "Steel", body: "Mesh on cover blocks. Column bars or starter bars standing where the drawing puts the column." },
            { title: "Engineer's visit", body: "The engineer sees the steel. Only then is the concrete poured." },
            { title: "Fill back", body: "Thin layers, each watered and rammed. The soil against the concrete is treated for termites, starting 500 mm below ground level (IS 6313 part 2:2001 cl. 7.3.1)." },
          ]}
        />
        <p>
          Filling the soil back is called <strong>backfilling</strong>. Slide the layer thickness and count how many rounds of watering and ramming one pit needs.
        </p>
        <BackfillFigure />
        <Trap
          title="Fill the whole pit at once and the rain will settle it"
          wrong={`The loader pushes all ${ftIn(STRUCT.pitDepthFt)} of soil in with one go.`}
          right="Layers of not more than 250 mm, each watered and rammed before the next."
          why="A thin layer can be rammed before the next one covers it. The 250 mm figure is from one guide."
        />
        <QuickCheck
          question="The mesh is tied and the mixer is ready, but the engineer has not come. What do you do?"
          options={["Pour, and show photos later", "Wait: the engineer sees the steel before the pour", "Pour half the pits now"]}
          answer={1}
          explanation="After the pour nobody can see the steel. This is the last moment anything can be changed."
        />
      </Section>

      <Section id="checks" title="What you can check yourself" eyebrow="Owner">
        <p>You need a tape, the footing drawing and your phone camera.</p>
        <StepsList
          items={[
            { title: "Pit size and depth", body: "Measure each pit against the drawing." },
            { title: "Soft spots", body: "No soft spot is left in the pit bottom. Show a doubtful patch to the engineer." },
            { title: "Lean concrete", body: "There is a bed under every pad, not just most of them." },
            { title: "Cover blocks", body: "Concrete blocks under the mesh. No broken brick, and no steel resting on soil." },
            { title: "Starter bars", body: "They stand on the column lines. Stretch the string again and look." },
            { title: "Engineer's visit", body: "Booked before the pour, and it happens." },
            { title: "Filling back", body: "Thin layers, watered and rammed." },
          ]}
        />
        <SourceKey />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Cover the answer, say it aloud, then turn the card.</p>
        <RecallCards
          cards={[
            { front: "What is a footing?", back: "The wider block of concrete under a column. It spreads the load on the soil." },
            { front: "Least depth of any foundation?", back: "50 cm below the natural ground (IS 1904:1986 cl. 7.2). The engineer fixes the real depth." },
            { front: "How far back does the dug soil stay?", back: "At least one third of the pit depth. For a 5 ft pit: 1 ft 8 in." },
            { front: "Why is a lean concrete bed laid first?", back: "It gives a clean, level floor and keeps soil out of the footing concrete." },
            { front: "What holds the footing mesh up?", back: "Small concrete cover blocks, giving at least 50 mm of cover (IS 456 cl. 26.4.2.2). Guides say never soil or broken brick." },
            { front: "Is it fine to fill a pit back in one go?", back: "No. Layers of not more than 250 mm, each watered and rammed (one guide)." },
            { front: "What if a pit has a soft spot or was dug too deep?", back: "No soft spot is left. Extra depth is filled with concrete (one guide)." },
            { front: "Vastu: which way to dig, which way to build?", back: "Dig from north-east to south-west. Fill and build from south-west to north-east (most present-day guides)." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/water-and-boundary-first", title: "Water, site yard and compound wall", why: "The stage before: the water you use to ram and cure comes from there." },
            { href: "/house-construction/columns-and-plinth", title: "Columns, plinth beam and floor level", why: "The stage after: the starter bars grow into columns." },
            { href: "/house-construction/concrete-and-steel", title: "Concrete and steel", why: "Grades, cover and test cubes explained fully." },
            { href: "/vastu/vastu-purusha-mandala", title: "Vastu Purusha mandala", why: "Where the vital points and Brahma's place come from." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Depth", body: `At least 50 cm below natural ground. Sample: ${ftIn(STRUCT.pitDepthFt)}. The engineer decides.` },
            { title: "Safety", body: `Keep soil back one third of the depth (${BERM} for the sample). Over 1.5 m deep, the sides are shored or sloped back.` },
            { title: "Under the steel", body: "Rammed pit bottom, then a lean concrete bed. For a concrete foundation the termite treatment comes with the filling back, starting 500 mm below ground level." },
            { title: "The footing", body: "Mesh on cover blocks, 50 mm cover, column or starter bars in place, at least M25, engineer's visit, then pour." },
            { title: "Order", body: "Most guides: dig NE to SW, build SW to NE. For the first stone, the sources differ. Fill back in layers of not more than 250 mm (one guide)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "Why is there a wide pad under a thin column?", a: "It spreads the column's load over more soil, so each patch of soil carries less." },
          { level: "Easy", q: "What goes into the pit before the footing steel?", a: "The bottom is levelled, watered and rammed, water is pumped out, and a lean concrete bed is cast. Under a reinforced concrete footing the termite standard asks for no treatment of the pit bottom." },
          { level: "Medium", q: `Your pits are ${ftIn(STRUCT.pitDepthFt)} deep. What two safety points do you raise?`, a: `The dug soil stays at least ${BERM} from the edge, a third of the depth (IS 3764:1992 cl. 7.1). The depth is ${PIT_M} m, more than 1.5 m, where the safety code asks for the sides of a trench to be shored or sloped back (cl. 5.1.1). Ask how the sides of the pits are made safe.` },
          { level: "Medium", q: "What do you look at just before the pour?", a: "Pit size, the bed, concrete cover blocks under the mesh, starter bars on the column lines, and the engineer's approval of the steel." },
          { level: "Hard", q: "The mason says M20 is good enough for footings. Is it?", a: "No. Buried concrete is in moderate exposure, where the least grade for reinforced concrete is M25 (IS 456 Tables 3 and 5). Above M20 the standard asks for a designed mix (IS 456 cl. 9.3)." },
          { level: "Hard", q: "Where is the first stone laid in Vastu?", a: "The sources differ. The Brihat Samhita (53.112, in the Sanskrit) says south-east, then clockwise. The 1884 English translation prints north-east. Present-day sources differ again: one English site gives the south-west on two pages and the north-east on a third, one Telugu column gives the south-west, and another argues for the navel point of the plot. Leave the choice to your family priest." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Old texts, read in the Sanskrit: Brihat Samhita of Varahamihira (chapter 53), Matsya Purana (chapter 256) and Narada Purana (1.56). Standards, in the editions read online: IS 456:2000 with amendments (cl. 9.3, 10.3, 10.3.1, 12.3.2, 13.2, 13.3, 13.4, 15.2 to 15.4, 26.4.2.2, 34.1.2, 34.4.1, 34.4.3, Tables 3 and 5), IS 1904:1986 (cl. 7.2), IS 3764:1992 (cl. 1.2, 5.1.1 and 7.1) and IS 6313 (part 2):2001 (cl. 7.2.1, 7.2.2, 7.3.1, 7.4 and 7.5). One guide each gives the usual depth, the soil test (it cites the National Building Code and IS 1904, which were not read for this), the ramming of the pit bottom, the pumping out of water, the filling layers and the raft&apos;s rule of thumb. The points on black cotton soil are one guide&apos;s, and two other pages differ. Construction guides give the lean bed and the cover blocks. The Vastu points of today come from present-day guides and a Telugu column, marked where they appear. Newer editions of some standards exist; the engineer follows the edition in force. No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
