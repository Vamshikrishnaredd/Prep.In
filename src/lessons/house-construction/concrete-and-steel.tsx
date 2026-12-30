import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { HouseSection } from "@/components/build/house-section";
import { EngRules, SourceKey, VastuRules } from "@/components/build/sources";
import {
  BAR_SIZES_MM,
  CFT_PER_M3,
  COLUMN_NOTE,
  COVER,
  COVER_TOLERANCE,
  CUBES_PER_SAMPLE,
  CUBE_NOTE,
  CURING,
  EXPOSURE,
  LAP_RULES,
  NOMINAL_MIX,
  NOMINAL_MIX_NOTE,
  RCC_WATER_PER_BAG_L,
  POUR_RULES,
  SLUMP,
  STRIP_NOTE,
  STRIP_TIMES,
  concreteMaterials,
  cubeSamples,
  devLengthFactor,
  gradeStrength,
  lapLengthMm,
} from "@/lib/build/rules";
import { STRUCT_NOTE, slabConcrete } from "@/lib/build/sample";
import { CoverPicker, MixForPour, SteelPlacer, StripDays } from "./widgets/concrete-and-steel";

export default function Lesson() {
  const slab = slabConcrete();
  const samples = cubeSamples(slab.m3);
  const one = concreteMaterials(1);
  const dev20 = Math.round(devLengthFactor(500, "M20"));
  const dev25 = Math.round(devLengthFactor(500, "M25"));

  return (
    <>
      <Lead>
        The day of a slab pour is short, and nothing can be changed after it. This lesson shows you what to watch: the grade, the
        water, the steel, the cover, the wetting afterwards and the day the supports may go.
      </Lead>

      <BigIdea
        hook="Concrete takes the squeeze, steel takes the pull, and both need the right water, cover and time."
        because="Concrete is strong when squeezed and weak when pulled. So steel bars are placed where the member stretches."
      >
        <HouseSection upTo={8} highlight={["pcc", "footing", "stub", "plinthBeam", "gcol", "gslab", "fcol", "roof"]} />
      </BigIdea>
      <p>
        The orange parts of the sample house are concrete. {STRUCT_NOTE}
      </p>
      <Callout kind="note" title="Who decides the sizes">
        The structural engineer designs the structure. Sizes, steel and depths come from the drawings, not from this lesson. Local
        building rules come first.
      </Callout>
      <SourceKey />

      <Section id="why-steel" title="Why concrete needs steel" eyebrow="Basics">
        <p>
          <strong>Concrete</strong> is cement, sand (ఇసుక), stone chips (కంకర) and water, mixed and left to harden.{" "}
          <strong>Reinforced concrete</strong> is concrete with steel bars inside it. A <strong>member</strong> is one part of the
          frame: a footing (the pad under a column), a column or pillar (స్తంభం), a beam (దూలం) or a slab (the flat roof or floor).
        </p>
        <p>
          Press on concrete and it holds well. Pull it and it gives way. The steel takes the pull. So the bars sit near the bottom
          in the middle of a beam or slab, and near the top over a support or in a part that sticks out, such as a balcony. This is
          basic mechanics. The drawing shows the exact bars.
        </p>
        <QuickCheck
          kind="predict"
          question="A balcony slab sticks out from the house. Where do its main bars lie?"
          options={["Near the bottom, like the middle of a room slab", "Near the top", "Exactly in the middle of the thickness"]}
          answer={1}
          explanation="The free end droops, so the top is stretched. The bars belong near the top. Try it below."
        />
        <SteelPlacer />
      </Section>

      <Section id="grade-mix" title="Grade, exposure and mix" eyebrow="Before the pour">
        <p>
          The <strong>grade</strong> says how strong the concrete must be. M20 means {gradeStrength("M20")} N/mm² (newtons on each
          square millimetre) on a test cube of 150 mm side, after 28 days. <strong>Exposure</strong> means what the surface meets:
          a dry room, rain, or soil. The harsher the place, the higher the least grade and the thicker the cover.
        </p>
        <CompareTable
          head={["Exposure", "Where in a house", "Least grade", "Least cover"]}
          rows={EXPOSURE.slice(0, 3).map((e) => [e.exposure, e.house, e.minGrade, `${e.coverMm} mm`])}
          caption="IS 456:2000 Tables 3, 5 and 16, for reinforced concrete. Single members can ask for more cover: see below."
        />
        <p>
          In the sample house, footings and columns below ground are buried: moderate. The first-floor slab is inside: mild. The
          roof slab meets rain: moderate. Ask the engineer which grade the drawing means for
          the footings and the roof.
        </p>

        <SubHeading>Nominal mix and designed mix</SubHeading>
        <p>
          A <strong>nominal mix</strong> is a fixed recipe from the standard. A <strong>designed mix</strong> is a recipe worked out
          and tested for the job. Above M20 the standard asks for a designed mix (IS 456 cl. 9.3).{" "}
          <strong>Ready-mixed concrete</strong> is concrete mixed at a plant and brought by truck.
        </p>
        <CompareTable
          head={["Grade", "Sand + stone", "Water, top figure"]}
          rows={NOMINAL_MIX.slice(2).map((n) => [n.grade, `${n.aggregateKg} kg`, `${n.waterL} L`])}
          caption="For each 50 kg bag of cement, by weight: IS 456 Table 9, cl. 9.3. Reinforced concrete is limited further, as the next lines say."
        />
        <p>
          {NOMINAL_MIX_NOTE} As an estimate with builders&apos; thumb figures, 1 m³ ({Math.round(CFT_PER_M3)} cu ft) of 1 : 1.5 : 3 takes about{" "}
          {Math.round(one.cementBags)} bags of cement, {one.sandM3.toFixed(2)} m³ of sand and {one.stoneM3.toFixed(2)} m³ of stone.
        </p>

        <SubHeading>Water and workability</SubHeading>
        <p>
          <strong>Workability</strong> means how easily fresh concrete can be placed and packed. <strong>Slump</strong> is the test
          number for it, in millimetres: a bigger slump means easier flow. More water makes pouring easy and concrete weak.
        </p>
        <CompareTable
          head={["Work", "Workability", "Slump (mm)"]}
          rows={SLUMP.map((s) => [s.work, s.degree, s.slumpMm])}
          caption="IS 456:2000 cl. 7.1."
        />
        <Trap
          title="More water makes the job easier and does no harm"
          wrong="The mix is stiff, so the mason pours in two more buckets of water."
          right={`Water is added only by measure. For reinforced M20 in mild exposure that is at most ${RCC_WATER_PER_BAG_L.mild} litres for each bag (IS 456 Table 5).`}
          why="Extra water weakens the concrete. Adding more cement and more water by eye is not the recipe either."
        />
        <MixForPour />
      </Section>

      <Section id="pouring" title="Pouring" eyebrow="On the day">
        <p>
          <strong>Pouring</strong> is putting fresh concrete into its mould. <strong>Vibrating</strong> is shaking it with a
          needle-like machine so that it packs around the bars.
        </p>
        <EngRules title="Mixing and placing" rules={POUR_RULES} src="IS" />
      </Section>

      <Section id="cover-laps" title="Cover and laps" eyebrow="The steel">
        <p>
          <strong>Cover</strong> is the concrete between the steel and the outside face. A <strong>cover block</strong> is a small
          concrete spacer that holds the bar at that distance. Construction guides agree for footings: the steel sits on small
          concrete cover blocks, never on soil or broken brick.
        </p>
        <EngRules
          title="Cover, by member"
          rules={COVER.map((c) => ({ rule: `${c.part}: ${c.rule}`, cite: `IS 456 ${c.cite}` }))}
          src="IS"
          foot={COVER_TOLERANCE}
        />
        <CoverPicker />

        <SubHeading>Laps</SubHeading>
        <p>
          Bars have a fixed length. To go further, the next bar overlaps the first. This overlap is a <strong>lap</strong>. The{" "}
          <strong>development length</strong> is the length of bar that must be buried in concrete for the bar to reach its full
          strength. A <strong>bar diameter</strong> is the thickness of the bar. For Fe 500 bars (the steel grade) the development
          length is about {dev20} diameters in M20 and {dev25} in M25.
        </p>
        <CompareTable
          head={["Bar", "Basic lap, M20", "Basic lap, M25"]}
          rows={BAR_SIZES_MM.slice(0, 4).map((d) => [`${d} mm`, `${lapLengthMm(d, 500, "M20")} mm`, `${lapLengthMm(d, 500, "M25")} mm`])}
          caption="Arithmetic from IS 456 cl. 26.2.1 and 26.2.5.1: Fe 500 ribbed bars in bending tension. This is the basic length: the standard makes it 1.4 or 2 times longer for some top and corner bars. The drawing gives the lap to use."
        />
        <EngRules title="Lap rules" rules={LAP_RULES} src="IS" foot={COLUMN_NOTE} />
      </Section>

      <Section id="after-pour" title="Curing, striking the supports, testing" eyebrow="After the pour">
        <p>
          <strong>Curing</strong> is keeping new concrete wet while it gains strength. {CURING.how} Keep it wet for at least{" "}
          {CURING.opcDays} days with ordinary Portland cement (OPC). Keep it wet for at least {CURING.blendedDays} days with blended
          cements (PPC, with fly ash, or PSC, with slag), and at least {CURING.hotDryDays} days in hot, dry weather.{" "}
          {CURING.recommendedBlendedDays} days are recommended for blended cements ({CURING.cite}).
        </p>
        <p>
          <strong>Formwork</strong> or shuttering is the mould that holds wet concrete. <strong>Props</strong> are the posts under
          it. <strong>Striking</strong> means taking them away. <strong>Span</strong> is the distance between supports.
        </p>
        <EngRules
          title="Least times before striking: OPC, 15°C or warmer, cured properly"
          rules={STRIP_TIMES.map((s) => ({ rule: `${s.what}: ${s.time}.${s.note ? ` ${s.note}` : ""}`, cite: "cl. 11.3.1" }))}
          standard="IS 456:2000"
          src="IS"
          foot={STRIP_NOTE}
        />
        <Trap
          title="The top feels hard, so the props can come out"
          wrong="On day 2 the surface takes your weight, so the carpenter pulls the props to use them elsewhere."
          right="Go by the standard's days for that member and span, and by the engineer. With PPC, ask for a longer time."
          why="The standard goes by days, cement and span, not by how the top feels."
        />
        <StripDays />

        <SubHeading>Test cubes</SubHeading>
        <p>
          {CUBE_NOTE} The sample house&apos;s floor slab alone is about {slab.m3.toFixed(1)} m³ ({Math.round(slab.cft)} cu ft). That
          needs at least {samples} samples, or {samples * CUBES_PER_SAMPLE} cubes (IS 456 cl. 15.2.2). Beams poured with it add to
          the volume.
        </p>
        <QuickCheck
          question="The roof slab is cast with PPC cement. For how many days, at least, is it kept wet?"
          options={["3 days", `${CURING.opcDays} days`, `${CURING.blendedDays} days`]}
          answer={2}
          explanation={`Blended cements need at least ${CURING.blendedDays} days. The standard recommends ${CURING.recommendedBlendedDays}.`}
        />

        <SubHeading>What you can check yourself</SubHeading>
        <StepsList
          items={[
            { title: "Read the grade", body: "On the drawing, and on the delivery ticket if the concrete is ready-mixed." },
            { title: "Watch the water", body: "It is added only by measure." },
            { title: "Look for cover blocks", body: "Under the bottom bars of the mesh (the net of tied bars), before the pour." },
            { title: "See the cubes cast", body: "Ask for each one to be labelled with the date." },
            { title: "Check curing daily", body: "The concrete stays wet all the time, every day of curing." },
          ]}
        />
      </Section>

      <Section id="vastu" title="What Vastu says at this stage" eyebrow="Vastu">
        <VastuRules lesson="concrete-and-steel" />
        <p>
          No old text that was read speaks of concrete or steel bars. What Vastu asks of the frame is where its members stand and how many there
          are. The Brihat Samhita (53.57–58) says pillars must not press on a vital point of the Vastu grid. The Narada Purana (1.56.592) says they are even in number. A{" "}
          <strong>vital point</strong> is a place where the six named lines of the grid meet, or the exact middle of a square. Most present-day
          guides and Telugu columns also keep heavy weight off the north-east. Those rules are applied in the next lessons.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card before you turn it.</p>
        <RecallCards
          cards={[
            { front: "What does M20 mean?", back: "20 N/mm² on a 150 mm test cube after 28 days." },
            { front: "Why does concrete need steel?", back: "Concrete is strong when squeezed and weak when pulled. The steel takes the pull." },
            { front: "Where do the main bars of a balcony slab lie?", back: "Near the top. A part that sticks out is stretched on top." },
            { front: "A stiff mix: is extra water fine?", back: "No. More water makes pouring easy and concrete weak. M20: at most 30 litres a bag." },
            { front: "Cover for a footing, a column, an inside slab?", back: "At least 50 mm, 40 mm, 20 mm. Thin bars and small columns may have less: see the cover list. Held by concrete cover blocks." },
            { front: "Basic lap of a 12 mm Fe 500 bar in M20, in bending tension?", back: `About ${lapLengthMm(12, 500, "M20")} mm (some ${dev20} diameters), and 1.4 or 2 times that for some top and corner bars. The drawing gives the figure to use.` },
            { front: "Least curing days: OPC and PPC?", back: `${CURING.opcDays} days for OPC, ${CURING.blendedDays} for PPC or PSC. ${CURING.recommendedBlendedDays} days are recommended for blended cements.` },
            { front: "The slab surface is hard. Can the props go?", back: "No. Go by the standard's days: 7 for a slab spanning up to 4.5 m, 14 over that (OPC)." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/materials", title: "Cement, steel, sand, bricks and water", why: "What goes into the mix, and how to check it." },
            { href: "/house-construction/marking-out", title: "Bhoomi puja and marking out", why: "The next stage: the column lines go on the ground." },
            { href: "/house-construction/foundation", title: "Digging and the foundation", why: "Footing steel, cover and the first pour." },
            { href: "/vastu/construction-sequence", title: "Vastu: the order of construction", why: "Where the pillar and the other rites fit in the build." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Steel where it stretches", body: "Bottom in the middle of a span. Top over a support and in a balcony." },
            { title: "Grade by place", body: "Inside: M20 and 20 mm cover at least. Rain or soil: at least M25. Footing 50 mm cover, column 40 mm." },
            { title: "Water by measure", body: "Nominal mix only up to M20, at most 30 litres a bag for M20. Above M20 the mix is designed." },
            { title: "Wet, then wait", body: `Cure at least ${CURING.opcDays} days (OPC) or ${CURING.blendedDays} (PPC, PSC). Strike supports only after the standard's days.` },
            { title: "Test it", body: `Cubes are cast during the pour and crushed at 28 days: ${CUBES_PER_SAMPLE} from each sample.` },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "Which material takes the pull in a beam?", a: "The steel. Concrete is strong when squeezed and weak when pulled." },
          { level: "Easy", q: "What holds the bars at the right distance from the face?", a: "Small concrete cover blocks under the bars. In a footing the steel never sits on soil or broken brick (construction guides agree)." },
          { level: "Medium", q: "Your mason wants to mix M25 on site in the mixer by 1 : 1 : 2. Is that right?", a: "No. IS 456 allows nominal mix only up to M20. Above M20 the standard asks for a designed mix (cl. 9.3), worked out and tested for the job. Ask the engineer." },
          { level: "Medium", q: "How far may concrete drop into its mould, and how long does a machine mix it?", a: "As a general guide it is not dropped more than 1.5 m, so that the stone does not separate from the mortar. It is mixed until the colour is even, as a guide for at least 2 minutes (IS 456 cl. 10.3, 10.3.1 and 13.2)." },
          { level: "Hard", q: "A 10 m³ slab is poured. How many cube samples and cubes are needed at least?", a: `${cubeSamples(10)} samples, because the volume is over 5 m³ and not over 15 m³. Each sample makes ${CUBES_PER_SAMPLE} cubes, so ${cubeSamples(10) * CUBES_PER_SAMPLE} cubes.` },
          { level: "Hard", q: "A PPC slab spanning 4 m is on day 7. May the props go?", a: "Not on the OPC figure alone. Seven days is the time for OPC. For other cements the standard says the times may be suitably changed, and its real test is the strength of the concrete, so ask the engineer." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Indian Standards, read in the editions published online: IS 456:2000 with its amendments (clauses 7.1, 9.3, 10.3, 10.3.1, 11.3,
        11.3.1, 11.3.2, 12.3.2, 13.2, 13.3, 13.4, 13.5.1, 15.2 to 15.4, 26.2.1, 26.2.5.1, 26.4.1, 26.4.2.1, 26.4.2.2 and Tables
        3, 5, 9 and 16) and IS 13920:1993 with its amendment (clauses 1.1.1 and 7.2.1). Newer editions exist for some; the engineer follows the edition in force.
        Two builders&apos; guides give the mix ratios by volume. The materials estimate uses a thumb figure from two builders&apos;
        pages and a weight of cement from one page. Construction guides give the cover blocks. Old texts named in the Vastu part, read in the
        Sanskrit: Brihat Samhita (chapter 53), Matsya Purana, Narada Purana (1.56) and Mayamata. Present-day Vastu practice comes
        from Vastu guides and Telugu newspaper columns. No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
