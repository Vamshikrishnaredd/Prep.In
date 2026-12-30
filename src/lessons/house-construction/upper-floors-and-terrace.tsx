import Link from "next/link";
import { HouseSection } from "@/components/build/house-section";
import { EngRules, VastuRules } from "@/components/build/sources";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { COVER, CURING, EXPOSURE, LAP_RULES, SEISMIC_NOTE, STRIP_NOTE, STRIP_TIMES, TERRACE, fallMm, ftToM, headBar, mmToIn, tankWeightKg } from "@/lib/build/rules";
import { HOUSE, LEVELS, SHOWER_HEAD_FT, STAIR, STAIR_RUNS, STRUCT_NOTE, TANK } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";
import { HouseGrowsUpper, RainRun, RoofPlace, TankPressure } from "./widgets/upper-floors-and-terrace";

const parapetFt = LEVELS.parapetTop - LEVELS.roof;
const platformFt = LEVELS.tankBase - LEVELS.roof;
const storeyFt = LEVELS.roof - LEVELS.firstFloor;
const tapered = (storeyFt * 11) / 12;
const acrossFt = Math.hypot(HOUSE.w, HOUSE.d);
const fall = fallMm(ftToM(acrossFt), TERRACE.fall.low);
const fallIn = Math.round(mmToIn(fall) * 4) / 4;
const tankKg = tankWeightKg(TANK.litres);
const showerBar = headBar(ftToM(LEVELS.tankBase - (LEVELS.firstFloor + SHOWER_HEAD_FT)));
const roofExposure = EXPOSURE.find((e) => e.exposure === "Moderate");
const rainCover = COVER.find((c) => c.part.includes("takes rain"));
const propRules = STRIP_TIMES.filter((s) => s.key.startsWith("slab-props")).map((s) => ({ rule: `${s.what}: not before ${s.time}.`, cite: "cl. 11.3.1" }));

const linkClass = "font-medium text-indigo-700 underline";

export default function Lesson() {
  return (
    <>
      <Lead>
        Your ground floor has a slab over it. Now the same work is done once more, one floor up. Then the house is closed at the top with a parapet, waterproofing and a water tank. Each of these has checks you can make yourself.
      </Lead>

      <BigIdea
        hook="Repeat the floor below, then give rain a way off and give the tank's weight a plan."
        because="The upper frame stands on the lower one, so it must sit on the same lines. The roof takes rain and carries the tank, so both are decided before it is poured."
      >
        <HouseSection upTo={10} highlight={["fcol", "roof", "parapet", "tank"]} ariaLabel="Where we are: the upper floor, the parapet and the tank" />
      </BigIdea>
      <p className="text-center text-xs text-zinc-500">{STRUCT_NOTE}</p>

      <Callout kind="note" title="Who decides the sizes">
        The structural engineer designs the structure. Sizes, steel and depths come from the drawings, not from this lesson. Local building rules come first.
      </Callout>

      <Section id="cycle" title="The same cycle, one floor up" eyebrow="Basics">
        <p>
          A <strong>column</strong> (pillar, స్తంభం) is an upright concrete post. First-floor columns continue on the same lines as the ones below. The order is the one you saw in{" "}
          <Link href="/house-construction/slab-and-beams" className={linkClass}>
            beams and the roof slab
          </Link>
          : mould, steel, pour, curing. The <strong>mould</strong> (shuttering) holds wet concrete in shape. <strong>Curing</strong> means keeping new concrete wet so it gains strength.
        </p>
        <p>
          The steel bars of a lower column stick up through the floor. The new bars overlap them for a length and are tied. That overlap is a <strong>lap</strong>. Where the earthquake code applies, a column&apos;s lap belongs in the middle half of its height, not down at the floor.
        </p>
        <p>
          The <strong>props</strong> are the posts that hold up a slab while it is young. They may not come out early: the times are listed below. Any props left under the slab below must safely carry its weight and the load of the work above.
        </p>
        <HouseGrowsUpper />
        <EngRules rules={LAP_RULES.filter((r) => r.cite.includes("13920"))} src="IS" title="Column laps: the earthquake code's rule" foot={SEISMIC_NOTE} />
        <EngRules rules={propRules} src="IS" standard="IS 456:2000" title="Props under a slab: the earliest they may go" foot={STRIP_NOTE} />
        <p>
          Cure the upper work like the lower work. IS 456 (cl. 13.5.1) asks for at least {CURING.opcDays} days with ordinary Portland cement ({CURING.hotDryDays} days in hot, dry weather) and {CURING.blendedDays} days with blended cements such as PPC.
        </p>
        <QuickCheck
          question="Your town is in seismic zone III, so the earthquake code applies. The bar bender wants to lap all the first-floor column bars just above the slab, because it is easy to stand there. What do you say?"
          options={["It is fine, the floor is the strongest place", "Laps go in the middle half of the column height, and not all at one level", "Laps go at the very top of the column"]}
          answer={1}
          explanation="IS 13920 (1993, cl. 7.2.1) keeps column laps in the middle half of the height, with not more than half the bars lapped at one level. In zone II the general rule still asks for laps to be staggered and kept away from the most stressed places as far as possible (IS 456 cl. 26.2.5). Ask the engineer what the drawing shows."
        />
      </Section>

      <Section id="vastu" title="What Vastu says at this stage" eyebrow="Tradition">
        <VastuRules lesson="upper-floors-and-terrace" />
        <p>
          <strong>Same rules upstairs.</strong> The old text (Narada Purana) says a house above a house follows the same rules, with walls neither too high nor too low.
        </p>
        <p>
          <strong>A shorter storey above.</strong> The Brihat Samhita makes each storey one twelfth lower than the one below. Treat this as history. In the sample house both storeys are {ftIn(storeyFt)} floor to floor. A twelfth less would be about {ftIn(tapered)} upstairs.
        </p>
        <p>
          <strong>Part of a floor.</strong> Most guides say: if you build only some rooms upstairs, build them over the south-west and leave the north and east as open terrace. The sample house builds the full floor.
        </p>
        <p>
          <strong>Parapet and terrace.</strong> One present-day book wants the parapet higher and thicker on the south and west. Two present-day books want the terrace to fall from the south-west towards the north-east; answers on forums are split. The tank rule comes from most present-day guides and a Telugu page. These are the tradition&apos;s advice, not proven effects.
        </p>
        <p>
          The sample house&apos;s outside staircase is climbed {STAIR_RUNS} times: to the first floor, and again, {STAIR.risers} more steps, to the terrace. How it is built has its own lesson,{" "}
          <Link href="/house-construction/staircase-building" className={linkClass}>
            building the staircase
          </Link>
          .
        </p>
      </Section>

      <Section id="roof" title="The roof slab and the parapet" eyebrow="Core">
        <p>
          The top slab is different from the one below: rain falls on it. In IS 456 words it is in <strong>moderate exposure</strong> ({roofExposure?.means.toLowerCase()}). That asks for stronger concrete and more <strong>cover</strong>, the concrete between the steel and the outside face.
        </p>
        <EngRules
          title="A roof that takes rain"
          src="IS"
          rules={[
            { rule: `Least grade for reinforced concrete in moderate exposure: ${roofExposure?.minGrade}.`, cite: "IS 456:2000 Tables 3 and 5" },
            { rule: `Cover: at least ${rainCover?.coverMm} mm.`, cite: "IS 456:2000 Table 16" },
          ]}
        />
        <p>
          The <strong>stair-head room</strong> is the small room that covers the top of the staircase where it opens on to the terrace. It is built in this stage, with the parapet and the tank platform. In the sample house it stands over the outside staircase, at the north-west of the front: beside the house roof, not on it. Take its size and place from the drawings.
        </p>
        <p>
          A <strong>parapet</strong> (పిట్టగోడ) is the low wall round the edge of the roof. It stops people from falling. {TERRACE.parapet.text} The sample house has {ftIn(parapetFt)}, which is {ftToM(parapetFt).toFixed(2)} m.
        </p>
        <Callout kind="tip" title="Keeping both safety and Vastu">
          The parapet is there for safety, so give it a safe height on every side. One present-day book wants the south and west sides higher and thicker. If you follow it, raise those sides. Do not lower the north and east sides to make the difference.
        </Callout>
      </Section>

      <Section id="rain" title="Waterproofing and the fall" eyebrow="Core">
        <p>
          <strong>Waterproofing</strong> is the treatment that stops rain from getting into the slab. It works with a <strong>fall</strong>: a gentle slope that takes water to the rainwater pipes. &quot;1 in {TERRACE.fall.low}&quot; means the surface drops 1 unit for every {TERRACE.fall.low} units along.
        </p>
        <p>
          The sample roof is {ftIn(acrossFt)} across, from the south-west corner to the north-east corner. At 1 in {TERRACE.fall.low} that is a drop of {Math.round(fall)} mm ({fallIn} in). The finishing layer has to give that drop.
        </p>
        <p>
          There are two views about the slab itself. A Telugu newspaper column wants the roof level highest at the south-west and lowest at the north-east. One Vastu book says the opposite: the slab is cast level, with no slope. Builders&apos; guides cast the slab level and make the fall in the layer on top of it: a screed, or brick-bat coba. A fall towards the north-east in that top layer keeps both.
        </p>
        <RainRun />
        <EngRules
          title="The terrace: fall, test and outlets"
          rules={[
            { rule: TERRACE.fall.text, src: TERRACE.fall.src },
            { rule: TERRACE.ponding.text, src: TERRACE.ponding.src },
            { rule: TERRACE.rainPipes.text, src: TERRACE.rainPipes.src },
          ]}
        />
        <p>
          The water-holding check is called a <strong>ponding test</strong>. Water is held on the terrace for {TERRACE.ponding.hours[0]} to {TERRACE.ponding.hours[1]} hours, and you watch the ceiling below.
        </p>
        <Trap
          title="a flat terrace looks neat, so lay it flat"
          wrong="The mason finishes the top dead level. Rain has no slope to run down, so it stays on the roof."
          right={`Lay the finish with a fall to the pipes (one guide gives about 1 in ${TERRACE.fall.low} to 1 in ${TERRACE.fall.high}), then do the ponding test.`}
          why="The slab may be cast level. The finished surface must not be."
        />
      </Section>

      <Section id="tank" title="The tank: place, weight and pressure" eyebrow="Advanced">
        <p>
          The sample house has an overhead tank of {TANK.litres.toLocaleString("en-IN")} litres over the south-west, on a platform with its base {ftIn(platformFt)} above the roof. Water is pumped up to it, and the pipes are explained in{" "}
          <Link href="/house-construction/plumbing-and-drainage" className={linkClass}>
            plumbing and drainage
          </Link>
          . Water on the ground is covered in{" "}
          <Link href="/vastu/water-and-drainage" className={linkClass}>
            water and drainage
          </Link>
          .
        </p>
        <RoofPlace />
        <QuickCheck
          kind="predict"
          question={`Guess first: how much does the water in a full ${TANK.litres.toLocaleString("en-IN")} litre tank weigh?`}
          options={["About 150 kg", "About 500 kg", `About ${tankKg.toLocaleString("en-IN")} kg`, "About 15,000 kg"]}
          answer={2}
          explanation={`One litre of water weighs 1 kg, so it is ${tankKg / 1000} tonnes, before you add the tank and the platform. The figure below shows it, and the pressure too.`}
        />
        <p>
          <strong>Pressure</strong> here comes only from height. Every 10.2 m of height gives 1 <strong>bar</strong>, a unit of pressure. In the sample, a first-floor shower head, taken as {ftIn(SHOWER_HEAD_FT)} above its floor, is only {ftIn(LEVELS.tankBase - LEVELS.firstFloor - SHOWER_HEAD_FT)} below the tank base: about {showerBar.toFixed(2)} bar. A tank just above the roof gives little pressure to the floor below it.
        </p>
        <TankPressure />
        <Trap
          title="we can choose a bigger tank after the roof is built"
          wrong={`The roof is designed for ${TANK.litres.toLocaleString("en-IN")} litres. Later a ${(2 * TANK.litres).toLocaleString("en-IN")} litre tank is put on it.`}
          right="Decide the tank's size and place first, and give both to the structural engineer before the roof is designed."
          why={`Doubling the tank adds ${tankKg.toLocaleString("en-IN")} kg of water to one patch of roof.`}
        />
      </Section>

      <Section id="check" title="What you can check yourself" eyebrow="On site">
        <StepsList
          items={[
            { title: "Upper columns over lower columns", body: "Look at the same corner on both floors. Each upper column stands exactly over the one below." },
            { title: "Laps where the drawing puts them", body: "Before the column is closed, see where the overlaps sit. Under the earthquake code they are in the middle half of the height, and not all at one level." },
            { title: "Props under the first slab", body: "Work above adds weight. Ask before anyone removes a prop." },
            { title: "The tank told to the engineer", body: "Litres and place, in writing, before the roof drawings are final." },
            { title: "Water standing for the test", body: `Keep it for ${TERRACE.ponding.hours[0]} to ${TERRACE.ponding.hours[1]} hours. The ceiling below must stay dry.` },
          ]}
        />
        <CompareTable
          head={["Item", "Sample house"]}
          rows={[
            ["Roof level", ftIn(LEVELS.roof)],
            ["Parapet", ftIn(parapetFt)],
            ["Tank", `${TANK.litres} L`],
            ["Water weight", `${tankKg / 1000} t`],
            ["Fall across", `${Math.round(fall)} mm`],
          ]}
          caption={`The roof level is measured from the ground outside, the parapet from the roof. The fall is at 1 in ${TERRACE.fall.low}.`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "Where do first-floor columns stand?", back: "Exactly on the same lines as the columns below." },
            { front: "Where are column bars lapped?", back: "Under the earthquake code, which must be followed in seismic zones III, IV and V: in the middle half of the height, with not more than half the bars at one level (IS 13920:1993 cl. 7.2.1)." },
            { front: "What must props left under a slab be able to carry?", back: "The slab's full weight, together with any load that comes on it during curing or further building (IS 456 cl. 11.3.2)." },
            { front: "How high is a parapet?", back: `${TERRACE.parapet.text} The sample has ${ftIn(parapetFt)}.` },
            { front: "Should the terrace be flat?", back: `No. One guide gives a fall of about 1 in ${TERRACE.fall.low} to 1 in ${TERRACE.fall.high} towards the rain pipes.` },
            { front: "What is a ponding test?", back: `After waterproofing, water is held on the terrace for ${TERRACE.ponding.hours[0]} to ${TERRACE.ponding.hours[1]} hours and the ceiling below is watched.` },
            { front: `Weight of water in a ${TANK.litres} litre tank?`, back: `${tankKg} kg, which is ${tankKg / 1000} tonnes. Tell the engineer before the roof is designed.` },
            { front: "Where does Vastu put the overhead tank?", back: "South-west or west first, south second. Never the north-east. (Most present-day guides.) A Telugu page sets it on a platform about 1.5 ft above the slab." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/slab-and-beams", title: "Beams and the roof slab", why: "The cycle that is repeated here." },
            { href: "/house-construction/walls-and-doors", title: "Walls, door frames and windows", why: "The next stage: filling the frame." },
            { href: "/house-construction/plumbing-and-drainage", title: "Plumbing and drainage", why: "The pipes that run from the tank." },
            { href: "/vastu/staircases-and-floors", title: "Staircases and floors", why: "The Vastu view of upper floors and stairs." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Summary">
        <KeyIdeas
          items={[
            { title: "Same lines, same cycle", body: "Columns stacked, laps where the drawing puts them, props out only at the standard's times, curing again." },
            { title: "Parapet", body: `${TERRACE.parapet.text} Vastu advice from one book: higher and thicker on the south and west.` },
            { title: "Fall, then test", body: `About 1 in ${TERRACE.fall.low} to 1 in ${TERRACE.fall.high} (one guide), towards the north-east if you follow the two Vastu books. Then pond water for ${TERRACE.ponding.hours[0]} to ${TERRACE.ponding.hours[1]} hours.` },
            { title: "Tank", body: `1 litre = 1 kg. South-west or west first. Engineer told before the roof is designed.` },
            { title: "Pressure", body: "10.2 m of height = 1 bar. A tank just above the roof pushes gently." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { q: "What is different about the first-floor columns compared with any new column?", a: "They continue on the same lines as those below, and their bars are lapped to the bars coming up. Under the earthquake code the lap sits in the middle half of the height.", level: "Easy" },
          { q: "How high should the parapet be?", a: `${TERRACE.parapet.text} The sample house has ${ftIn(parapetFt)}. Local building rules come first.`, level: "Easy" },
          { q: `A roof is ${ftIn(acrossFt)} from the far corner to the pipe. What drop does 1 in ${TERRACE.fall.low} need?`, a: `Divide the length by ${TERRACE.fall.low}: about ${Math.round(fall)} mm (${fallIn} in).`, level: "Medium" },
          { q: "Why tell the engineer about the tank before the roof is designed?", a: `Water weighs 1 kg a litre. A ${TANK.litres} litre tank puts ${tankKg / 1000} tonnes of water, plus tank and platform, on one place.`, level: "Medium" },
          { q: "The first-floor shower is weak. Why, and what does height do?", a: `Pressure comes from the height between tank and shower: 10.2 m gives 1 bar. In the sample it is about ${showerBar.toFixed(2)} bar. A higher platform adds a little, and the engineer must agree to any change.`, level: "Hard" },
          { q: "A newspaper column says the roof should be highest at the south-west. The mason says the slab is cast level. Who is right?", a: "Both can be kept. Cast the concrete level, then make the fall towards the north-east in the layer above. The column gives one Vastu view. One Vastu book and builders' guides have the slab cast level.", level: "Hard" },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Old texts, read in the Sanskrit: the Narada Purana 1.56 and the Brihat Samhita of Varahamihira, chapter 53. Standards: IS 456:2000 with amendments (cl. 11.3, 11.3.1, 11.3.2, 13.5.1 and 26.2.5; Tables 3, 5 and 16), IS 13920:1993 with its amendment (cl. 1.1.1, 7.1.1 and 7.2.1), IS 1893 (part 1):2002 (Annex E, the list of towns) and, for water use, IS 1172:1993, read in the editions published online (newer editions exist for some; the engineer follows the one in force). The two parapet figures are each from one guide; one of them quotes the National Building Code, which was not read. The terrace fall and the number of rainwater outlets are each from one builders&apos; guide; the ponding test and the level slab are from builders&apos; guides. In Vastu, the parapet rule is from one present-day book, the terrace fall from two, the roof level from a Telugu newspaper column and one book, the upper floor built in part from present-day guides, and the tank from present-day guides and a Telugu page. The rest is the sample house and arithmetic. No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
