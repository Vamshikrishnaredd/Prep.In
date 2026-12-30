import Link from "next/link";
import { HouseSection } from "@/components/build/house-section";
import { EngRules, SourceKey, VastuRules } from "@/components/build/sources";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import {
  BRICKWORK,
  DRAIN_PIPES,
  DRAIN_PIPES_NOTE,
  DRAIN_SLOPE,
  PERMISSION_NOTE,
  PLUMBING_RULES,
  RAINWATER,
  RECHARGE_PIT,
  SEPTIC_LOCATION,
  SLAB_RULES,
  SOAK_PIT_DISTANCE,
  SQFT_PER_M2,
  SUPPLY_PIPES,
  SUPPLY_PIPES_NOTE,
  TERRACE,
  WATER_DEMAND,
  dailyWater,
  fallMm,
  ftToM,
  headBar,
  mToFt,
  mmToIn,
} from "@/lib/build/rules";
import { HOUSE, PLOT, SITE, STRUCT_NOTE, SUMP_LITRES, TANK, USERS } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";
import { FallChecker, PipeTracer, TapPressure, WaterDay } from "./widgets/plumbing-and-drainage";

const DAY = dailyWater(USERS);
const RUN_FT = 36;
const RUN_FALL_MM = fallMm(ftToM(RUN_FT), DRAIN_SLOPE[0].oneIn);
const RUN_FALL_IN = Math.round(mmToIn(RUN_FALL_MM) * 2) / 2;
const RUN_FALL_TEXT = `about ${Math.round(RUN_FALL_MM)} mm (${RUN_FALL_IN} in)`;
const septic = SITE.find((s) => s.key === "septic")!;
const sump = SITE.find((s) => s.key === "sump")!;
const borewell = SITE.find((s) => s.key === "borewell")!;
const GAP_FT = sump.x - (septic.x + septic.w);
const BORE_GAP_FT = borewell.x - (septic.x + septic.w);
const PLOT_M2 = Math.round((PLOT.w * PLOT.d) / SQFT_PER_M2);
const ROOF_M2 = Math.round((HOUSE.w * HOUSE.d) / SQFT_PER_M2);
const WALL_PIPE_RULES = PLUMBING_RULES.slice(4, 7);
const DRAIN_RULES = PLUMBING_RULES.slice(0, 4);
const TOILET_RULES = [PLUMBING_RULES[8], PLUMBING_RULES[7]];
const SLEEVE_RULES = SLAB_RULES.filter((r) => r.rule.includes("sleeves"));
const CHASE_RULES = BRICKWORK.filter((r) => r.cite === "cl. 11.11");

export default function Lesson() {
  return (
    <>
      <Lead>
        Your walls are up and still bare. In a few weeks plaster and tiles will hide every pipe. A leak found after that means
        breaking the wall or the floor. This stage is about two roads: clean water coming in, and used water going out. Both are
        laid and tested now.
      </Lead>

      <BigIdea
        hook="Water in under pressure, water out by slope, and nothing gets covered until it has passed its test."
        because="Clean water is pushed by the height of the tank. Used water only runs downhill. Plaster and tiles hide both."
      >
        <HouseSection width={300} upTo={9} highlight={["walls"]} labels={false} ariaLabel="Where we are: the walls are built and not yet plastered" />
      </BigIdea>

      <Section id="clean-water" title="The road of clean water" eyebrow="Water in">
        <p>
          Water starts in the <strong>sump</strong>, a covered tank under the ground. (The sump and the borewell, బోరు బావి, were
          made at an earlier stage.) A pump lifts it to the <strong>overhead tank</strong> on the roof. From there it falls through
          pipes to every tap.
        </p>
        <p>
          How much water? {WATER_DEMAND.perHeadL.text} ({WATER_DEMAND.perHeadL.cite}) Our
          sample house has {USERS} people in its two homes, so at {WATER_DEMAND.perHeadL.value} litres one day needs {DAY.toLocaleString("en-IN")} litres. It has a{" "}
          {SUMP_LITRES.toLocaleString("en-IN")} litre sump and a {TANK.litres.toLocaleString("en-IN")} litre tank. One guide says a sump
          usually holds about a day&apos;s need or more. Change the numbers to match your family.
        </p>
        <WaterDay />

        <SubHeading>Pressure comes from height</SubHeading>
        <p>
          <strong>Pressure</strong> is how hard water pushes at a tap. It is measured in <strong>bar</strong>. It depends on how high
          the water in the tank stands above the tap.
        </p>
        <Formula tex={String.raw`\text{pressure in bar} = \frac{\text{height in metres}}{10.2}`} label="Arithmetic">
          <strong>In words:</strong> every 10.2 m of height gives 1 bar. A tank 3 m above a tap gives about {headBar(3).toFixed(1)}{" "}
          bar.
        </Formula>
        <p>Move the tank up and down and watch both floors. Which floor gets the weaker shower?</p>
        <TapPressure />

        <SubHeading>Pipe sizes</SubHeading>
        <p>
          The <strong>riser</strong> is the pipe that carries water up from the pump. Pipes get smaller as they branch off to fewer
          taps. A <strong>geyser</strong> is a water heater. These are CPVC pipe sizes from one guide; your plumbing drawing decides.
        </p>
        <CompareTable head={["Where the pipe runs", "Usual size"]} rows={SUPPLY_PIPES.map((p) => [p.use, p.size])} caption={SUPPLY_PIPES_NOTE} />
      </Section>

      <Section id="in-the-walls" title="Pipes in the walls, and the test" eyebrow="Before plaster">
        <p>
          A <strong>chase</strong> is a groove cut in a wall to hide a pipe. A <strong>sleeve</strong> is a short piece of larger
          pipe left in a wall or slab, so that the real pipe can pass through later. The mason (మేస్త్రీ) should leave these while
          building, so that finished work is not broken.
        </p>
        <EngRules title="Holes and sleeves are planned early" standard="IS 2212:1991" src="IS" rules={CHASE_RULES} />
        <EngRules title="Sleeves in the slab" rules={SLEEVE_RULES} />
        <p>
          Two plastics are common. <strong>CPVC</strong> pipe takes hot and cold water under pressure. <strong>uPVC</strong> pipe is
          for cold water only. Do not let a uPVC pipe be used on the geyser line.
        </p>
        <EngRules title="Supply pipes: how they run and how they are tested" rules={WALL_PIPE_RULES} />
        <p>
          The <strong>pressure test</strong> is simple to watch. The plumber fills the pipes, pumps them above their working
          pressure and reads a gauge (a small dial). The needle should hold steady for an hour or more. If it drops, water is
          escaping somewhere.
        </p>
        <Callout kind="pitfall" title="“It is only a small hole in the beam”">
          A pipe is in the way, so someone wants to cut a beam (దూలం) or a column. Stop the work. One guide&apos;s rule: pipes are never chased into columns,
          beams or slabs. Move the pipe, and call the structural engineer if a hole through concrete seems to be the only way.
        </Callout>
      </Section>

      <Section id="used-water" title="The road of used water" eyebrow="Water out">
        <p>
          Plumbers split used water into two kinds. <strong>Soil</strong> is water from toilets. <strong>Waste</strong> is water from
          basins, baths and sinks. One guide takes them down to the ground in separate pipes.
        </p>
        <p>
          A toilet floor needs room for these pipes. So the concrete slab under a toilet is made lower than the rest. This is a{" "}
          <strong>sunk slab</strong>. It is waterproofed, the pipes are laid, and then it is filled. Then comes the{" "}
          <strong>flood test</strong>: the floor is filled with a little water and left, while you watch the ceiling below.
        </p>
        <EngRules title="The toilet floor" rules={TOILET_RULES} />
        <Trap
          title="“Tile the toilet now, we will check for leaks when we move in”"
          wrong="The tiler starts as soon as the pipes are in. The first leak shows as a damp patch on the ceiling below, later."
          right="Waterproof first. Flood the floor 25 to 50 mm deep for 24 to 48 hours. Tile only when the ceiling below stays dry."
          why="Under tiles you cannot see where the water gets through. Finding it then means breaking the floor. (The test figures are from builders' guides; one guide asks for 48 to 72 hours.)"
        />
        <p>Now follow each kind of water on our sample plot.</p>
        <PipeTracer />
      </Section>

      <Section id="slope-traps-vents" title="Slope, traps and vents" eyebrow="The drain">
        <p>
          A drain has no pump. It needs a <strong>fall</strong>: one end lower than the other. A slope of <strong>1 in {DRAIN_SLOPE[0].oneIn}</strong>{" "}
          means the pipe drops 1 unit for every {DRAIN_SLOPE[0].oneIn} units of length.
        </p>
        <Formula tex={String.raw`\text{fall} = \frac{\text{length of the drain}}{\text{slope number}}`} label="Arithmetic">
          <strong>In words:</strong> divide the length by the slope number. Keep both in the same unit.
        </Formula>
        <QuickCheck
          kind="predict"
          question={`Our soil drain is about ${RUN_FT} ft long, at 1 in ${DRAIN_SLOPE[0].oneIn}. About how much lower is its far end?`}
          options={["About 1 in", `About ${RUN_FALL_IN} in`, "About 2 ft", "No drop is needed"]}
          answer={1}
          explanation={`${RUN_FT} ft divided by ${DRAIN_SLOPE[0].oneIn} is ${RUN_FALL_TEXT}. The far end must be that much deeper, so the levels are planned before digging. Try it in the figure below.`}
        />
        <FallChecker />
        <Trap
          title="“Lay the drain nice and steep, so everything rushes out”"
          wrong="The mason drops the pipe as much as the trench allows."
          right={`Lay it at the slope on the drawing. For a 100 mm drain, one guide quotes 1 in ${DRAIN_SLOPE[0].oneIn} from IS 1742; other pages of the same guide give 1 in 40, and 1 in 40 to 1 in 80.`}
          why="In a pipe that is too steep, the water runs ahead and the solids are left behind. In one that is too flat, they stay behind too."
        />

        <SubHeading>Traps, vents and chambers</SubHeading>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            A <strong>trap</strong> is a bend under a basin, toilet or floor drain. Water stays in it. This <strong>water seal</strong>{" "}
            keeps drain gas out of the room.
          </li>
          <li>
            A <strong>vent pipe</strong> is an open pipe from the drain to above the roof. Its top has a <strong>cowl</strong>, a small
            cap.
          </li>
          <li>
            An <strong>inspection chamber</strong> is a small pit with a lid on the underground drain. You open it to clear a block.
          </li>
        </ul>
        <EngRules title="The drain" rules={DRAIN_RULES} />
        <p>Drain pipe sizes, from one guide. The toilet pipe keeps its full size all the way.</p>
        <CompareTable head={["Pipe", "Size"]} rows={DRAIN_PIPES.map((p) => [p.use, p.size])} caption={DRAIN_PIPES_NOTE} />
      </Section>

      <Section id="septic-sewer-rain" title="Septic tank, sewer and rainwater" eyebrow="Where it ends">
        <p>
          A <strong>sewer</strong> is the public drain under the street. If your street has one, the house connects to it. If not, the
          toilet water goes to a <strong>septic tank</strong>: a closed tank where solids settle and break down. Its size depends on
          the number of users. The <Link className="font-medium text-indigo-700 underline" href="/vastu/water-and-drainage">Vastu water and drainage lesson</Link>{" "}
          gives the sizes.
        </p>
        <p>
          The water that leaves a septic tank is still dirty. A <strong>soak pit</strong> is a pit that lets this outflow soak into the ground. It must stay far from any well or
          borewell, so that the dirty water does not reach the water you drink.
        </p>
        <EngRules title="Where the septic tank and its soak pit may stand" rules={SEPTIC_LOCATION} />
        <Callout kind="example" title="The sample house, honestly">
          The septic tank is in the front yard, at the north-west (వాయవ్యం). It is {ftIn(GAP_FT)} from the sump and {ftIn(BORE_GAP_FT)} from the borewell. The standard
          gives no distance for the tank itself. For the soak pit it asks for at least {SOAK_PIT_DISTANCE.waterM} m, about {Math.round(mToFt(SOAK_PIT_DISTANCE.waterM))} ft, from a
          well. This plot is only {PLOT.w} ft wide, so a soak pit near the tank could not be that far from the borewell. If your street has a sewer, connect to it. If it has
          none, ask your municipality and your engineer where the outflow may go, before the borewell is drilled.
        </Callout>
        <p>
          <strong>Rainwater harvesting</strong> means sending rain back into the ground instead of letting it run off to the road.
          Whether your house must have it depends on the local rules. Two lines were found for Telangana. {PERMISSION_NOTE}
        </p>
        <CompareTable head={["What the page says", "Which page"]} rows={RAINWATER.map((r) => [r.what, r.cite])} />
        <p>
          The sample plot is {PLOT.sqYd} sq yd, about {PLOT_M2} sq m, which is under both figures. Check the current rule with your municipality all the same.
        </p>
        <p>
          A <strong>recharge pit</strong> takes the rain and lets it soak into the ground. A <strong>silt trap</strong> is a small
          chamber where mud settles. {RECHARGE_PIT.text} One Telugu page puts the pit near the
          borewell, in the east or north, and says to plan it at the start.
        </p>
        <p>
          The rain reaches it through the pipes from the terrace. The roof is about {ROOF_M2} sq m. {TERRACE.rainPipes.text} That rule of
          thumb gives our roof at least two.
        </p>
      </Section>

      <Section id="vastu" title="What Vastu says at this stage" eyebrow="Vastu">
        <p>
          The one rule here from an old text is about water in the ground. The Brihat Samhita (53.119) praises wells in the north-east (ఈశాన్యం),
          north and east, and faults them in the south-east (ఆగ్నేయం), south and south-west (నైరుతి). The verse speaks of wells, not of
          pipes.
        </p>
        <VastuRules lesson="plumbing-and-drainage" />
        <p>
          The rest is present-day advice. Most guides, and a Telugu column, want waste water to leave towards the north or east, best
          at the north-east, by an underground pipe. One Telugu page allows other outlets for west-facing and south-facing houses. A
          Telugu newspaper column says the sump is never in the south-west, north-west or south-east. One Telugu page puts recharge
          pits near the borewell, in the east or north. Most guides choose the north-west for the septic tank, and never the north-east, south-west or
          centre. One book differs: it gives the middle of the north side on one page, and of the east side on another.
        </p>
        <p>
          In our sample, the sump and borewell are in the north-east and the septic tank is in the north-west. The toilet drain leaves
          northwards, but towards the north-west, not the north-east that most guides call best. That is because it ends in the septic tank.
        </p>
      </Section>

      <Section id="check" title="What you can check yourself" eyebrow="On site">
        <StepsList
          items={[
            { title: "Photograph every pipe before plaster", body: "Stand back to show the whole wall, with a tape in the picture. Later you will know where not to drill." },
            { title: "Watch the pressure gauge", body: "Note the reading at the start. It should still be the same after an hour or more." },
            { title: "See water standing in each toilet", body: "Mark the water level. Look at the ceiling below over the next day or two. It should stay dry." },
            { title: "Pour a bucket of water into each drain", body: "It should go away freely and appear in the next inspection chamber." },
            { title: "Go up and find the vent", body: "It should end open above the roof, with its cap on." },
          ]}
        />
        <Callout kind="note" title="What this lesson cannot decide">
          The structural engineer designs the structure. Sizes, levels and depths come from your drawings, not from this lesson. Local
          building rules come first. The pipe routes drawn here are a sketch on the sample house, not a plumbing design; your plumbing
          drawing decides. {STRUCT_NOTE}
        </Callout>
        <SourceKey />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say the answer before you turn each card.</p>
        <RecallCards
          cards={[
            { front: "How much water a day does the standard give for one person?", back: `${WATER_DEMAND.perHeadL.fullLow} to ${WATER_DEMAND.perHeadL.fullHigh} litres in a large town with flush toilets, and ${WATER_DEMAND.perHeadL.value} litres as the reduced figure for lower-income housing (${WATER_DEMAND.perHeadL.cite}). These lessons count with ${WATER_DEMAND.perHeadL.value}.` },
            { front: "How much pressure does height give?", back: "Every 10.2 m gives 1 bar. A tank 3 m above a tap gives about 0.3 bar." },
            { front: "What are soil and waste?", back: "Soil is from toilets. Waste is from basins, baths and sinks. They go down in separate pipes (one guide)." },
            { front: "Why does every fixture have a trap?", back: "The water held in the bend keeps drain gas out of the room." },
            { front: "Why not lay a drain very steep?", back: "The water runs ahead and leaves the solids behind." },
            { front: "Can we tile the toilet and test for leaks later?", back: "No. Waterproof, flood the floor for 24 to 48 hours, and tile only if the ceiling below stays dry (builders' guides; one asks for 48 to 72 hours)." },
            { front: "May a pipe be chased into a beam or column?", back: "No. Pipes are never chased into columns, beams or slabs (one guide)." },
            { front: `Fall of a ${RUN_FT} ft drain at 1 in ${DRAIN_SLOPE[0].oneIn}?`, back: `A${RUN_FALL_TEXT.slice(1)}.` },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/water-and-drainage", title: "Vastu: water and drainage", why: "Where the sump, borewell, drains and septic tank go, and the tank sizes." },
            { href: "/house-construction/upper-floors-and-terrace", title: "Upper floors, terrace and water tank", why: "The tank stand, the terrace fall and the rain outlets." },
            { href: "/house-construction/electrical-work", title: "Electrical work", why: "The next stage: conduits also go in before plaster." },
            { href: "/house-construction/walls-and-doors", title: "Walls, door frames and windows", why: "The stage before: the walls the pipes now run in." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Clean water", body: `Sump, pump, roof tank, taps. ${WATER_DEMAND.perHeadL.value} litres a head a day at the least (the standard gives ${WATER_DEMAND.perHeadL.fullLow} to ${WATER_DEMAND.perHeadL.fullHigh} for a large town). Pressure in bar = height in metres ÷ 10.2.` },
            { title: "Pipes in walls", body: "Straight up or straight across, never in columns, beams or slabs. Pressure-test and photograph before plaster (one guide)." },
            { title: "Used water", body: "Soil and waste apart, a trap at every fixture, a vent above the roof, a chamber at every junction and bend (mostly one guide)." },
            { title: "Slope", body: "Follow the drawing. Too flat and too steep both leave solids behind." },
            { title: "Toilet floors", body: "Sunk slab, waterproofing, flood test, and only then tiles." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "What is the difference between soil water and waste water?", a: "Soil water comes from toilets. Waste water comes from basins, baths and sinks. They go to the ground in separate pipes." },
          { level: "Easy", q: "Your family has 6 people. How much water do they need in a day?", a: `At ${WATER_DEMAND.perHeadL.value} litres a head, 6 × ${WATER_DEMAND.perHeadL.value} = ${dailyWater(6)} litres. That is the reduced figure of ${WATER_DEMAND.perHeadL.cite}. With its full figure for a large town, ${WATER_DEMAND.perHeadL.fullLow} to ${WATER_DEMAND.perHeadL.fullHigh} litres, it is ${dailyWater(6, WATER_DEMAND.perHeadL.fullLow)} to ${dailyWater(6, WATER_DEMAND.perHeadL.fullHigh)} litres.` },
          { level: "Medium", q: "The first-floor shower is weak. The tank sits just above the roof. Why?", a: "Pressure comes only from the height of water above the shower. The top floor has the least height. Raising the tank helps, but the structural engineer must agree to the extra load and the stand." },
          { level: "Medium", q: `How much fall does a 20 ft drain need at 1 in ${DRAIN_SLOPE[0].oneIn}?`, a: `20 ft is about ${ftToM(20).toFixed(1)} m. Divided by ${DRAIN_SLOPE[0].oneIn}, that is about ${Math.round(fallMm(ftToM(20), DRAIN_SLOPE[0].oneIn))} mm.` },
          { level: "Hard", q: "The plumber says the pipes are fine and asks you to let plaster start today. What do you ask to see?", a: "The gauge holding steady for an hour or more, the flood test in each toilet with a dry ceiling below, and photographs of every pipe. Also check that nothing was cut into a column, beam or slab." },
          { level: "Hard", q: "Your street has no sewer and the plot is narrow. What do you do about the septic tank?", a: `Keep it as far from the sump and borewell as the plot allows, and out of the north-east, south-west and centre if you follow Vastu (most guides). In the sample it is ${ftIn(GAP_FT)} from the sump. The standard asks for a soak pit to be at least ${SOAK_PIT_DISTANCE.waterM} m from a well and ${SOAK_PIT_DISTANCE.buildingM} m from a house (${SOAK_PIT_DISTANCE.cite}), which a narrow plot cannot give. Ask your municipality and your engineer where the outflow may go, and connect to a sewer when one comes.` },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Vastu: the Brihat Samhita of Varahamihira, chapter 53 (verse 119), read in the Sanskrit; present-day Vastu guides, one book
        that differs on the septic tank, and Telugu-language Vastu columns and pages. Engineering: IS 1172:1993 (water need), IS
        2212:1991 cl. 11.11 (sleeves and chases in brickwork), and IS 2470 (part 1):1985 cl. 3.3.1 and (part 2):1985 cl. 5.3 (where a septic tank and its soak pit stand), read in their text. The IS 1742 drain slope and the trap seal are
        each as one guide quotes a standard, not read. The sunk slab, the flood test and the slab sleeves are from two or more
        builders&apos; guides. The other pipe rules, the pipe sizes, the sump size, the rain outlets, the recharge pit and the 3, 5 and 15 m septic tank distances are each from one guide or site. The two rainwater lines are from a law database and one news page, as their table says.
        No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
