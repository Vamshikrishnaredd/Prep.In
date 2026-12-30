import Link from "next/link";
import { HousePlan } from "@/components/build/house-plan";
import { HouseSection } from "@/components/build/house-section";
import { EngRules, SourceKey, SrcChip, VastuRules } from "@/components/build/sources";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import {
  AGGREGATE_RULES,
  BAR_MASS_TOLERANCE,
  BLOCKS,
  BRICK,
  CEMENT_CHECKS,
  CEMENT_STORE,
  CEMENT_TYPES,
  CURING,
  SAND_RULES,
  STEEL_GRADES,
  STEEL_RULES,
  WATER_LIMITS,
  barWeight,
  thumbQuantities,
} from "@/lib/build/rules";
import { AREA_PER_FLOOR_SQFT, OPEN_SPACE, STRUCT_NOTE } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";
import { BarScale, BrickSoak, CementStack, RoughOrder } from "./widgets/materials";

const sampleArea = 2 * AREA_PER_FLOOR_SQFT;
const [cementQ, steelQ] = thumbQuantities(sampleArea);
const tens = (v: number) => Math.round(v / 10) * 10;
const bar12 = barWeight(12).toFixed(2);
const fe500d = STEEL_GRADES.find((g) => g.grade === "Fe 500D")!;
const fe550 = STEEL_GRADES.find((g) => g.grade === "Fe 550")!;
const [plankLow, plankHigh] = CEMENT_STORE.planksAboveFloorMm;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A lorry unloads cement, steel, sand and bricks at your plot. The mason (మేస్త్రీ) says it is all good material. How would you know?
        </p>
        <p>
          You can check much of it yourself with a scale, a bucket, a bottle and your eyes. This lesson follows <Link className="font-medium text-indigo-700 underline" href="/house-construction/build-overview">the view of the whole build</Link> and shows you how to choose,
          check and store each material.
        </p>
      </Lead>

      <BigIdea
        hook="Every material has a date, a weight or a simple test: check it when it arrives, because later it is hidden inside the house."
        because="Steel disappears into concrete and bricks disappear under plaster. A bad load is easy to send back only before it is used."
      >
        <HouseSection upTo={11} highlight={["footing", "gcol", "gslab", "fcol", "roof", "walls"]} ariaLabel="The finished sample house cut from west to east, showing where the materials end up." />
        <p className="mt-2 text-xs text-zinc-500">Where the materials end up: footings, columns, slabs and walls. {STRUCT_NOTE}</p>
      </BigIdea>

      <Callout kind="note" title="Who decides what">
        The structural engineer designs the structure. Grades, sizes, steel and mixes come from the drawings, not from this lesson. Local building rules come first.
        Where a newer edition of a standard is in force, the engineer follows it.
      </Callout>

      <Section id="cement" title="Cement: fresh, dry and off the floor" eyebrow="Basics">
        <p>
          <strong>Cement</strong> is the grey powder that sets hard with water and holds sand and stone together. It comes in 50 kg bags. Here are three kinds. “IS” with a
          number means an Indian Standard.
        </p>
        <CompareTable
          head={["Kind", "Standard", "What it is for"]}
          rows={CEMENT_TYPES.map((c) => [
            <span key="n">
              <strong>{c.name}</strong>: {c.full}
            </span>,
            c.standard,
            c.use,
          ])}
          caption="The uses are as the standards body's own page describes them. Of these standards only IS 1489 part 1 was read."
        />
        <p>
          <strong>Curing</strong> means keeping new concrete wet while it gains strength. {CURING.cite} asks for at least {CURING.opcDays} days with OPC and{" "}
          {CURING.blendedDays} days with PPC or PSC.
        </p>
        <EngRules title="Checking a bag of cement" rules={CEMENT_CHECKS.map((c) => ({ rule: c.check, src: c.src, cite: c.cite }))} />
        <p>
          Water can turn cement into lumps before you ever use it. So store it with care. Try the stack below. It starts wrong on
          purpose.
        </p>
        <CementStack />
        <EngRules title={`Storing cement (${CEMENT_STORE.cite})`} src={CEMENT_STORE.src} rules={CEMENT_STORE.rules.map((rule) => ({ rule }))} />
        <Trap
          title="Stacking cement against the wall saves space, so it is fine"
          wrong={<>Bags touch the outer wall of the shed and sit on the floor. Damp gets in, and the bags turn to lumps.</>}
          right={
            <>
              Keep at least {CEMENT_STORE.gapFromOuterWallMm} mm from the outer wall, on planks {plankLow} to {plankHigh} mm above the floor, at most {CEMENT_STORE.maxBagsHigh} bags high.
            </>
          }
          why="Lumps mean the cement has already met water. One builders' guide says there should be no lumps."
        />
      </Section>

      <Section id="steel" title="Steel: the grade and the weight" eyebrow="Core">
        <p>
          <strong>Steel bars</strong> go inside the concrete of footings, columns, beams and slabs. A grade such as Fe 500D has two parts. The number is the{" "}
          <strong>yield strength</strong>: the pull at which the bar starts to stretch for good, in N/mm² (newtons on each square millimetre). The letter D means more{" "}
          <strong>ductile</strong>: the bar stretches more before it breaks. More stretch gives more warning before failure.
        </p>
        <CompareTable
          head={["Grade", "N/mm²", "Stretch"]}
          rows={STEEL_GRADES.map((g) => [g.grade, String(g.yieldMPa), `${g.elongation}%`])}
          caption="IS 1786:2008 Table 3. Stretch = the least elongation before breaking."
        />
        <p>{fe500d.note} The engineer names the grade on the drawing.</p>
        <Trap
          title="Fe 550 is stronger than Fe 500D, so it is the better buy"
          wrong={<>You change the grade to {fe550.grade} on your own. Its least stretch is only {fe550.elongation}%.</>}
          right={
            <>
              You buy the grade on the drawing. {fe500d.grade} must stretch at least {fe500d.elongation}%.
            </>
          }
          why="A higher number means a higher yield strength, not more stretch. The grade is for the engineer to choose."
        />
        <p>
          A thinner bar weighs less, and you can work out how much. For one metre of bar of thickness <em>d</em> millimetres, the weight in kg is d² ÷ 162. Guess first.
        </p>
        <QuickCheck
          kind="predict"
          question="One metre of 12 mm bar weighs about how much?"
          options={["0.12 kg", `${bar12} kg`, "1.2 kg", "12 kg"]}
          answer={1}
          explanation={`12 × 12 ÷ 162 = ${bar12} kg. Less than one kilogram. Try other sizes in the figure below.`}
        />
        <BarScale />
        <EngRules title="Buying and keeping steel" rules={STEEL_RULES} />
      </Section>

      <Section id="sand-stone-water" title="Sand, stone and water" eyebrow="Core">
        <p>
          Concrete is cement, water, <strong>sand</strong> (ఇసుక) and <strong>aggregate</strong>: the stone chips (కంకర), made of crushed stone.{" "}
          <strong>Silt</strong> is very fine mud mixed with the sand.
        </p>
        <EngRules title="Sand" rules={SAND_RULES} />
        <EngRules title="Stone chips" rules={AGGREGATE_RULES} foot={<>A grade such as M20 names concrete strength: 20 N/mm² on a test cube at 28 days (IS 456:2000).</>} />
        <SubHeading>Water</SubHeading>
        <p>
          {WATER_LIMITS.rule} {WATER_LIMITS.borewell}
        </p>
        <p>
          The limits are below. “mg per litre” is milligrams of a substance in one litre of water. <strong>pH</strong> shows how acidic the water is.{" "}
          <strong>Reinforced</strong> concrete has steel in it; <strong>plain</strong> concrete has none.
        </p>
        <CompareTable
          head={["In the water", "Limit", "Source"]}
          rows={WATER_LIMITS.limits.map((l) => [l.what, l.max, <SrcChip key="s" src={l.src} />])}
          caption={`${WATER_LIMITS.cite}.`}
        />
      </Section>

      <Section id="bricks" title="Bricks and blocks" eyebrow="Core">
        <p>
          A <strong>brick</strong> (ఇటుక) of burnt clay is covered by {BRICK.cite}. Two sizes are given here, and kilns vary, so measure yours. Sizes are length × width × height.
        </p>
        <CompareTable head={["Kind", "Size in mm"]} rows={BRICK.sizesMm.map((s) => [s.name.split(" (")[0], `${s.l} × ${s.w} × ${s.h}`])} caption={`${BRICK.cite} cl. 6.1, read in its text.`} />
        <p>
          <strong>Water test.</strong> {BRICK.absorption.text} <strong>Efflorescence</strong> is the white salt that shows on a brick. {BRICK.efflorescence.text} Both are
          from {BRICK.cite}.
        </p>
        <BrickSoak />
        <EngRules title="Quick checks at the lorry" rules={BRICK.siteChecks.map((c) => ({ rule: c.check, src: c.src }))} />
        <p>
          A <strong>block</strong> is a larger unit used in place of brick. Fly-ash bricks can also replace clay bricks. Each row carries the mark of its source.
        </p>
        <p className="text-sm text-zinc-500">
          The fly-ash brick sizes were read in IS 12894:2002.
        </p>
        <CompareTable
          head={["Unit", "What it is", "Take care", "Source"]}
          rows={BLOCKS.map((b) => [b.name, b.what, b.care, <SrcChip key="s" src={b.src} />])}
        />
        <SubHeading>How much to order, roughly</SubHeading>
        <p>
          The sample house has two floors of {AREA_PER_FLOOR_SQFT} sq ft, so {sampleArea} sq ft in all. A thumb rule (a rough rule of habit) from one builders&apos; guide gives about {tens(cementQ.low)} to{" "}
          {tens(cementQ.high)} bags of cement and {(steelQ.low / 1000).toFixed(0)} to {(steelQ.high / 1000).toFixed(1)} tonnes of steel.
        </p>
        <RoughOrder />
      </Section>

      <Section id="timber" title="Timber and the old texts" eyebrow="Vastu">
        <p>
          <strong>Timber</strong> is wood cut for building. The old rules are about brick, stone, timber and the order of work. For timber they care about which
          tree you cut, that it is cut by day, which way it falls, and how the cut face looks. The Matsya Purana also allows one, two or three kinds of wood in a house, not many.
        </p>
        <p>
          Today most guides prefer teak for doors (తలుపు). On old material the sources differ. Two present-day guides say not to reuse old doors, wood, bricks or stones
          from another building; one of the two allows old material of assured quality. A Telugu consultant allows it if it is free of termites and rust. New material,
          above all for the main door, keeps both.
        </p>
        <SourceKey kind="vastu" />
        <VastuRules
          lesson="materials"
          foot={<>These are the beliefs and results of the tradition, reported as the sources give them. They are not proved by science.</>}
        />
      </Section>

      <Section id="storing" title="Storing on your own plot" eyebrow="On site">
        <p>
          Telugu columns of one newspaper keep sand, bricks and stone out of the north-east and the north, and store them in the south-west. The construction-order lesson of
          the Vastu track gives the south-west, south or west. No opened page says where the steel or the cement goes. The sample house has only {ftIn(OPEN_SPACE.S)} open on
          the south and {ftIn(OPEN_SPACE.W)} on the west. Stock cannot stand there.
        </p>
        <p>
          So the front yard, {ftIn(OPEN_SPACE.N)} deep, is the only space. It is on the north side, so the whole rule cannot be kept here. What you can keep is this: put no
          materials in the north-east. It stays clear for the sump (underground water tank) and the borewell.
        </p>
        <HousePlan plot site ariaLabel="The sample plot with north up. The front yard is on the north; the north-east side of it holds the sump and borewell and stays clear of materials.">
          <rect x={18.75} y={-19} width={8} height={14} fill="#fee2e2" fillOpacity={0.45} stroke="#dc2626" strokeWidth={0.2} strokeDasharray="0.8 0.5" />
          <text x={22.75} y={-7} textAnchor="middle" fontSize={1.2} fill="#b91c1c">
            keep clear
          </text>
        </HousePlan>
        <p className="text-sm text-zinc-500">North is up. The red dashed patch marks the north-east corner of the front yard. It is a sketch, not a measured boundary.</p>
        <SubHeading>What you can check yourself</SubHeading>
        <StepsList
          items={[
            { title: "Read the date on the cement bag", body: "The date of making is printed as a week and year, or a month and year. One cement maker says to use the cement within three months of that date." },
            { title: "Put one metre of bar on a scale", body: "Compare it with d² ÷ 162 and the allowed band." },
            { title: "Strike two bricks together", body: "A clear ring is good. A dull sound means a crack or poor burning." },
            { title: "Shake the sand in a bottle of salt water", body: "Let it settle for three to four hours. Compare the silt layer on top with the sand below. One guide gives this test and takes 8% as the limit." },
            { title: "Look at the cement stack", body: "Off the floor, away from the wall, not too high, oldest bags used first." },
          ]}
        />
        <QuickCheck
          question={`A stack is ${CEMENT_STORE.maxBagsHigh} bags high, laid all the same way, on planks, well away from the wall. What is wrong?`}
          options={["Nothing is wrong", "It is too high", "It should be laid lengthwise and crosswise in turn", "Planks are not allowed"]}
          answer={2}
          explanation={`${CEMENT_STORE.maxBagsHigh} bags is allowed, but a stack of more than ${CEMENT_STORE.crossStackAbove} bags is cross-laid so that it does not topple (${CEMENT_STORE.cite}).`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card in your head, then turn it over.</p>
        <RecallCards
          cards={[
            { front: "Weight of one metre of bar, in kg?", back: `d² ÷ 162, with d in mm. A 12 mm bar: about ${bar12} kg.` },
            { front: "Cement storage: planks, wall gap, height?", back: `Planks ${plankLow}–${plankHigh} mm above the floor, at least ${CEMENT_STORE.gapFromOuterWallMm} mm from the outer wall, at most ${CEMENT_STORE.maxBagsHigh} bags high (IS 4082).` },
            { front: "Most water a common brick may take in after 24 hours?", back: `${BRICK.absorption.maxPct}% of its weight, or ${BRICK.absorption.maxPctStrong}% for classes above 12.5 (${BRICK.cite}).` },
            { front: "Why does the D in Fe 500D matter?", back: "The bar is more ductile: it stretches more before breaking, which gives more warning before failure." },
            { front: "Why keep cement off the floor and walls?", back: "Damp turns it into lumps. One builders' guide says there should be no lumps." },
            { front: "Is a higher steel grade always better?", back: `Not for stretch: ${fe550.grade} has to stretch only ${fe550.elongation}%, ${fe500d.grade} at least ${fe500d.elongation}%. Buy the grade the engineer names.` },
            { front: "Can sea sand be used if it looks clean?", back: "Looks are not the test. One cement maker's guide says its salt harms the steel and the plaster." },
            { front: "Where does Vastu keep sand, bricks and stone?", back: "Out of the north-east and the north, stored in the south-west (Telugu columns of one newspaper)." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/concrete-and-steel", title: "Concrete and steel", why: "The materials become concrete: mixing, cover and curing." },
            { href: "/house-construction/water-and-boundary-first", title: "Water, site yard and compound wall", why: "Where water and materials go on the plot." },
            { href: "/house-construction/walls-and-doors", title: "Walls, door frames and windows", why: "The bricks and timber go to work." },
            { href: "/vastu/construction-sequence", title: "Vastu: the order of building", why: "The same stacking and starting rules, in order." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Cement", body: `50 kg bags. Check the date and feel for lumps. Planks ${plankLow}–${plankHigh} mm, at least ${CEMENT_STORE.gapFromOuterWallMm} mm wall gap, ${CEMENT_STORE.maxBagsHigh} bags at most.` },
            { title: "Steel", body: `Buy the grade on the drawing. Weigh a metre: d² ÷ 162. Batch limits (IS 1786:2008 Table 2): ${BAR_MASS_TOLERANCE.map((t) => `${t.percent}% ${t.label}`).join("; ")}.` },
            { title: "Sand, stone, water", body: "No sea sand (one cement maker's guide). Watch silt and bulking. Hard, clean stone: 20 mm suits most work (IS 456 cl. 5.3.3). Have water from every source tested before work starts (one builders' guide)." },
            { title: "Bricks", body: `Clear ring, same colour inside. At most ${BRICK.absorption.maxPct}% water gain (${BRICK.absorption.maxPctStrong}% for stronger classes). White salt no worse than moderate (slight for stronger classes).` },
            { title: "Timber and stacking", body: "Old texts choose the tree with care. Most guides prefer teak for doors. Keep sand, bricks and stone out of the north-east (Telugu columns of one newspaper)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What do you read on a cement bag, and why?", a: "The date of making, as a week and year or a month and year. One cement maker says to use it within three months of that date." },
          { level: "Easy", q: "Your sand is damp and the mason measures it in boxes. What should you remember?", a: "Damp sand bulks: it takes more room than dry sand. Two guides put the most bulking at 20 to 40%. Where materials are measured by volume, IS 456 cl. 10.2.4 asks for an allowance." },
          { level: "Medium", q: "You cut one metre from a 16 mm bar. What should it weigh?", a: `16 × 16 ÷ 162 = ${barWeight(16).toFixed(2)} kg. A batch may differ by 5% (IS 1786:2008 Table 2). Weigh pieces from a few bars.` },
          { level: "Medium", q: "A dry brick weighs 3,000 g and after 24 hours in water 3,540 g. Does it pass?", a: `It gained 540 g, which is ${((540 / 3000) * 100).toFixed(0)}%. It passes the ${BRICK.absorption.maxPct}% limit for ordinary classes. It fails the ${BRICK.absorption.maxPctStrong}% limit for classes above 12.5.` },
          { level: "Hard", q: "Your borewell water looks clear. Can you use it for concrete?", a: "Clear is not enough: looks do not show what is dissolved in it. One builders' guide says to have water from every source tested before the work starts, ground water included. Compare the report with the limits of IS 456:2000. The chloride limit is much lower for concrete with steel in it." },
          { level: "Hard", q: "A Telugu column says to store sand, bricks and stone in the south-west, but your south and west spaces are too narrow. What do you do?", a: "Use the front yard, the only space in the sample house, and keep the north-east of it clear. The yard is on the north side, so this keeps only part of the rule. Cement still goes in a dry shed on planks." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        <p>
          Old texts, read in the Sanskrit: Varahamihira&apos;s Brihat Samhita chapter 53 and the Matsya Purana chapter 257. Standards read, in the editions published online:
          IS 456:2000 with its amendments (cl. 5.3.3, 5.4, 5.6.1, 10.2.4, 13.5.1, Tables 1 and 5), IS 1077:1992 (cl. 6.1 and 7), IS 1786:2008 (cl. 12.4, 13.2, 13.3,
          Tables 2 and 3), IS 4082:1996 (cl. 4.2.2 and 4.13), IS 383:1970 (cl. 2.1, 3.1 and 4.3; a 2016 edition exists), IS 1489 (part 1):1991 (cl. 10.2, 10.2.1 and 13.2) and the
          brick sizes of IS 12894:2002. IS 269 and IS 455 are named as secondary pages give them; their texts were not read. Other points come from builders&apos; guides,
          single makers&apos; pages, present-day Vastu guides and books, and Telugu columns. No practising pandit and no structural engineer has reviewed this lesson.
        </p>
      </Callout>
    </>
  );
}
