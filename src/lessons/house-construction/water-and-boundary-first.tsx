import { HousePlan } from "@/components/build/house-plan";
import { EngRules, SrcChip, VastuRules } from "@/components/build/sources";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CEMENT_STORE, CURING, EXCAVATION, STAGES, STAGE_NOTE, STEEL_RULES, WATER_DEMAND, WATER_LIMITS, bermWidth, dailyWater } from "@/lib/build/rules";
import { SITE, SUMP_LITRES, USERS } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";
import { FirstWorks, SumpSizer, WallHeights, YardLayout } from "./widgets/water-and-boundary-first";

const num = (v: number) => Math.round(v).toLocaleString("en-US");
const NEED = dailyWater(USERS);
const GATE = SITE.find((s) => s.key === "gate")!;
const SUMP = SITE.find((s) => s.key === "sump")!;
const SEPTIC = SITE.find((s) => s.key === "septic")!;
const GAP = SUMP.x - (SEPTIC.x + SEPTIC.w);
const YARD = STAGES.find((s) => s.id === "yard")!;
const STEEL_STORE = STEEL_RULES.filter((r) => r.cite?.includes("4082"));

export default function Lesson() {
  return (
    <>
      <Lead>
        The house is marked on the ground. Before the first footing pit is dug, three things are set up: water, a yard that keeps cement and steel sound, and the boundary. If the water or the storage is poor, bad material can go into the house from the first day.
      </Lead>

      <BigIdea
        hook="Water first, the compound wall before the house, and no sand or stone stacked in the north-east."
        because="Concrete needs clean water to be mixed and to be kept wet. Cement and steel need dry, raised storage. In Vastu, Telugu newspaper columns put the borewell in the north-east and keep sand, bricks and stone out of it."
      >
        <HousePlan plot site rooms={false} width={220} ariaLabel="The sample plot: gate on the north, sump and borewell in the north-east, septic tank in the north-west" />
      </BigIdea>

      <Callout kind="note" title="Who decides what">
        The structural engineer designs the structure. Sizes, steel and depths come from the drawings, not from this lesson. Local building rules come first.
      </Callout>

      <Section id="water-first" title="Why water comes first" eyebrow="Start here">
        <p>
          Water is needed from the first day. It goes into the mix, and after that it is used every day for <strong>curing</strong>. Curing means keeping new concrete, brickwork and plaster wet while they gain strength.
        </p>
        <p>
          Concrete made with ordinary cement (OPC) is kept wet for at least {CURING.opcDays} days. In hot, dry weather it is at least {CURING.hotDryDays} days. With blended cement such as PPC it is at least {CURING.blendedDays} days ({CURING.cite}).
        </p>
        <p>
          The water must be good too. The standard says: {WATER_LIMITS.rule} ({WATER_LIMITS.cite}). {WATER_LIMITS.borewell}
        </p>
        <CompareTable
          head={["In the water", "Limit", "Source"]}
          rows={WATER_LIMITS.limits.map((l) => [l.what, l.max, <SrcChip key={l.what} src={l.src} />])}
          caption="What a water test report is compared with. mg = milligram."
        />
        <Trap
          title="any water the tanker brings is fine for curing"
          wrong="A tanker arrives, nobody asks where the water came from, and it is poured on the new concrete for weeks."
          right="Ask for the source. Have the water tested before you rely on it, for curing as well as for mixing."
          why="IS 456 limits organic and inorganic solids, sulphates, chlorides and suspended matter in this water. It also sets a least pH."
        />
      </Section>

      <Section id="sump-borewell" title="Sump and borewell" eyebrow="Water on site">
        <p>
          A <strong>sump</strong> is an underground water tank. A <strong>borewell</strong> (బోరు బావి) is a narrow, deep hole drilled to draw water from the ground. In the sample house both are in the north-east (ఈశాన్యం) of the front yard. The septic tank, which takes the toilet waste, is in the north-west (వాయవ్యం), {ftIn(GAP)} from the sump.
        </p>
        <QuickCheck
          kind="predict"
          question={`The two homes of the sample house have ${USERS} people. About how many litres of water do they need in one day?`}
          options={["About 160 litres", "About 540 litres", `About ${num(NEED)} litres`, `About ${num(NEED * 4)} litres`]}
          answer={2}
          explanation={`${USERS} people × ${WATER_DEMAND.perHeadL.value} litres a head a day = ${num(NEED)} litres. ${WATER_DEMAND.perHeadL.value} litres is the reduced figure of ${WATER_DEMAND.perHeadL.cite}; its full figure for a large town is ${WATER_DEMAND.perHeadL.fullLow} to ${WATER_DEMAND.perHeadL.fullHigh} litres. The sample sump holds ${num(SUMP_LITRES)} litres. Try other numbers below.`}
        />
        <p>
          One guide says that in practice the sump holds about one day&apos;s need or more. Slide the people, the days and the depth, and watch the size change.
        </p>
        <SumpSizer />
        <p>
          A pit for the sump is an excavation, which means a dug hole. Two safety rules from the excavation code apply.
        </p>
        <EngRules
          title="Rules for the pit"
          rules={[
            { rule: EXCAVATION.berm.text, cite: EXCAVATION.berm.cite, src: EXCAVATION.berm.src },
            { rule: EXCAVATION.deep.text, cite: EXCAVATION.deep.cite, src: EXCAVATION.deep.src },
          ]}
          foot={`Example: for a pit ${ftIn(6)} deep, the dug soil stays at least ${ftIn(bermWidth(6))} back from the edge.`}
        />
        <Callout kind="note" title="Permission for a well">
          Before you drill, ask your local office whether a new well needs permission.
        </Callout>
        <p>
          A <strong>temporary power connection</strong> is also needed. It runs the water pump, the concrete mixer and the vibrator, a machine that shakes fresh concrete so it fills every corner.
        </p>
      </Section>

      <Section id="vastu" title="What Vastu says at this stage" eyebrow="Vastu">
        <VastuRules lesson="water-and-boundary-first" />
        <p>
          <strong>Water.</strong> A Telugu newspaper column says to sink the borewell or well in the north-east first, and to build with its water. About wells, the old text (Brihat Samhita 53.119) praises the north-east, north and east. It faults the south-east, south and south-west. A Telugu newspaper column adds that the sump is never in the south-west, north-west or south-east.
        </p>
        <p>
          <strong>Compound wall</strong> (ప్రహరీ గోడ). A Telugu newspaper column says to build it before the house. One English guide builds only the south and west sides first, to protect the materials, and the other sides after the main structure. Telugu columns ask for a higher wall on the south and west than on the north and east. For thickness they give: thicker on the south and west, or equal all round. A Telugu newspaper column says the house walls are not joined to the compound wall.
        </p>
        <p>
          <strong>The yard.</strong> Telugu columns of one newspaper keep sand, bricks and stone out of the north-east and the north, and store them in the south-west (నైరుతి). A Telugu newspaper column says to leave no pits or mounds in the compound. No source that was opened gives a place for the workers&apos; shed, the watchman&apos;s room or the site toilet.
        </p>
      </Section>

      <Section id="yard" title="The yard: keeping materials sound" eyebrow="Engineer's rule">
        <p>
          The <strong>yard</strong> is the open ground where materials are kept and worked. It needs a dry shed for cement, a raised place for steel, heaps of sand (ఇసుక) and stone chips (కంకర) on clean hard ground, and a place to cut and bend bars.
        </p>
        <EngRules title="Cement store" standard={CEMENT_STORE.cite.split(" cl.")[0]} src={CEMENT_STORE.src} rules={CEMENT_STORE.rules.map((rule) => ({ rule, cite: "cl. 4.2.2" }))} />
        <EngRules title="Steel store" rules={STEEL_STORE} />
        <p>
          Now lay out the yard yourself. On a large plot you could use the south-west side. On this plot the side open spaces are too narrow, so the front yard is the only yard. For sand, bricks and stone, try its north-west part, because the Telugu columns keep them out of the north as well as the north-east. A simple habit for everything else: stack nothing in the north-east, where the water is.
        </p>
        <YardLayout />
      </Section>

      <Section id="wall-gate" title="The compound wall and the gate" eyebrow="Boundary">
        <p>
          The compound wall is the wall round your plot. Build it on the true boundary: have the boundary measured and agreed before the first brick. The sample house has a gate {ftIn(GATE.w)} wide on the north, on the road side.
        </p>
        <p>
          This lesson gives no engineering figure for the wall itself. Ask your engineer for its foundation, thickness and height, and check the local rules. Try the Telugu height rule below.
        </p>
        <WallHeights />
        <Trap
          title="the compound wall can wait until the house is finished"
          wrong="The house goes up first. Materials lie open for months, and the boundary is argued about after things are built."
          right="Settle the boundary and build the wall before the house. Then the yard is closed and the line is fixed."
          why="A late wall can leave materials open to theft and the boundary open to dispute. A Telugu newspaper column also asks for the wall first; one English guide builds only the south and west sides first."
        />
      </Section>

      <Section id="order" title="The order of these first works" eyebrow="Put it together">
        <p>
          For the sample house these works take about {YARD.weeks[0]} to {YARD.weeks[1]} weeks. {STAGE_NOTE} Put the jobs in order.
        </p>
        <FirstWorks />
        <QuickCheck
          question="Sand has arrived. The front yard has free space only in the north-east, next to the sump. What do you do?"
          options={[
            "Stack it there, because it is only for a few weeks",
            "Make room in another part of the yard and keep the north-east clear",
            "Heap it on top of the sump cover",
          ]}
          answer={1}
          explanation="Telugu columns of one newspaper keep sand out of the north-east, and it is where your water is. They keep it out of the north too, so here try the north-west. Plan the yard before the lorry comes."
        />
        <SubHeading>What you can check yourself</SubHeading>
        <StepsList
          items={[
            { title: "Water and power work", body: "Both run on site before the first pour of concrete. The water has been tested." },
            { title: "Cement is off the floor", body: `On planks ${CEMENT_STORE.planksAboveFloorMm[0]} to ${CEMENT_STORE.planksAboveFloorMm[1]} mm above the floor, in a closed dry shed, no more than ${CEMENT_STORE.maxBagsHigh} bags high.` },
            { title: "Steel is on supports", body: "Off the mud and water, each size in its own place." },
            { title: "Wall on the true boundary", body: "Measure it against your papers and the sanctioned plan (the plan that was approved)." },
            { title: "Gate in its planned place", body: "Where the Vastu plan puts it: on the north in the sample house." },
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Cover the answers and test yourself.</p>
        <RecallCards
          cards={[
            { front: "How much water a day does one person need (IS 1172)?", back: `These lessons count with ${WATER_DEMAND.perHeadL.value} litres, the standard's reduced figure; its full figure for a large town is ${WATER_DEMAND.perHeadL.fullLow} to ${WATER_DEMAND.perHeadL.fullHigh}. For ${USERS} people at ${WATER_DEMAND.perHeadL.value} litres that is ${num(NEED)} litres.` },
            { front: "How far back from a pit does the dug soil stay?", back: `At least a third of the pit's depth. A ${ftIn(6)} pit: ${ftIn(bermWidth(6))} or more. (IS 3764:1992 cl. 7.1, a code written for digging 1.5 m deep and more)` },
            { front: "How high above the floor do cement bags sit?", back: `On planks, ${CEMENT_STORE.planksAboveFloorMm[0]} to ${CEMENT_STORE.planksAboveFloorMm[1]} mm clear, at least ${CEMENT_STORE.gapFromOuterWallMm} mm from the outer walls. (IS 4082)` },
            { front: "Why does water come before the house?", back: "Concrete needs it for mixing on the first day and for curing every day after." },
            { front: "Why test borewell water before using it?", back: "One builders' guide asks for water from every source, ground water included, to be tested before work starts. IS 456 sets limits on what mixing and curing water may hold." },
            { front: "Is tanker water always safe for curing?", back: "No. Ask where it came from and have it tested." },
            { front: "Can the compound wall be built last?", back: "Better first: a late wall can leave stock open to theft and the boundary open to dispute. A Telugu newspaper column also says first; one English guide builds only the south and west sides first." },
            { front: "In Vastu, where are sand, bricks and stone not kept?", back: "Not in the north-east or the north. Telugu columns of one newspaper store them in the south-west." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/marking-out", title: "Bhoomi puja and marking out", why: "The stage before: the lines and boundary you build the yard around." },
            { href: "/house-construction/foundation", title: "Digging and the foundation", why: "The stage after: more pits, and the same rule about dug soil." },
            { href: "/house-construction/materials", title: "Cement, steel, sand, bricks and water", why: "How to check what arrives in your yard." },
            { href: "/vastu/water-and-drainage", title: "Vastu: water and drainage", why: "Where water and waste go, in more detail." },
            { href: "/vastu/site-layout", title: "Vastu: site layout", why: "The plot outside the house: wall, gate and open spaces." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Water first", body: `Working water and power before the first pour. ${WATER_DEMAND.perHeadL.value} litres a head a day or more for the home; test borewell water.` },
            { title: "Safe pits", body: "Soil a third of the depth back from the edge. Over 1.5 m deep, the sides are shored or sloped back." },
            { title: "Dry and raised", body: "Cement on planks in a closed shed, steel on supports, sand and stone on clean hard ground." },
            { title: "Wall before house", body: "On the true boundary; a Telugu newspaper column asks for this order, and one English guide differs. Telugu practice: higher on the south and west than on the north and east." },
            { title: "No sand or stone in the north-east", body: "Water goes there. Telugu columns of one newspaper keep sand, bricks and stone out of the north-east and north, and store them in the south-west." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What is curing, and why does it make water urgent?", a: `Curing means keeping new work wet while it gains strength. It starts soon after the first concrete and goes on daily: at least ${CURING.opcDays} days with OPC (${CURING.hotDryDays} in hot, dry weather) and ${CURING.blendedDays} with blended cement. So water must work before the first pour.` },
          { level: "Easy", q: "Name three things a good cement shed does.", a: "It is dry and leak-proof with a close-fitting door. It holds the bags on planks above the floor, away from the outer walls. It keeps stacks no more than 10 bags high and uses the bags in the order they came (IS 4082)." },
          { level: "Medium", q: "Two homes have 8 people. How much water a day, and how long does a 2,430-litre sump last?", a: `At ${WATER_DEMAND.perHeadL.value} litres a head, 8 × ${WATER_DEMAND.perHeadL.value} = ${num(NEED)} litres a day. ${num(SUMP_LITRES)} ÷ ${num(NEED)} = ${(SUMP_LITRES / NEED).toFixed(2)} days. This is for living in the house; it is not an estimate of the water the building work uses.` },
          { level: "Medium", q: "Telugu columns of one newspaper store sand, bricks and stone in the south-west. Your open space there is narrow. What do you do?", a: "Use the yard that has room, which in the sample house is the front yard. Keep these out of the north-east and, as the same columns ask, out of the north: that leaves the north-west. Do not squeeze stock into a narrow side strip." },
          { level: "Hard", q: "A sump pit is 6 feet deep. What do you check about safety?", a: `6 ft is more than 1.5 m, so the sides are shored or sloped back (IS 3764:1992 cl. 5.1.1). The dug soil stays at least ${ftIn(bermWidth(6))} back from the edge, a third of the depth. The engineer designs the sump itself.` },
          { level: "Hard", q: "What do Telugu Vastu columns ask for the compound wall's height and thickness?", a: "Height: higher on the south and west than on the north and east. Thickness: thicker on the south and west, or equal all round. This is Telugu practice. Local building rules come first." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Engineering: IS 1172:1993 (water per person), IS 456:2000 cl. 5.4 and Table 1 (water quality) and cl. 13.5.1 (curing), IS 4082:1996 cl. 4.2.2 and 4.13 (cement and steel storage) and IS 3764:1992 cl. 1.2, 5.1.1 and 7.1 (excavation safety). Testing every source of water, and the sump holding about a day&apos;s need, are each from one guide. Vastu: the borewell first, the wall before the house, house walls kept off the compound wall, no pits or mounds, and the sump&apos;s forbidden corners each come from a Telugu newspaper column; the place for materials from the columns of one newspaper; the wall&apos;s height and thickness from Telugu columns. One English guide differs on when to build the wall. The one old verse used is Brihat Samhita of Varahamihira 53.119 on wells, read in the Sanskrit. No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
