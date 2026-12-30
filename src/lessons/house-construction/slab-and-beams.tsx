import Link from "next/link";
import { HouseSection } from "@/components/build/house-section";
import { EngRules, VastuRules } from "@/components/build/sources";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { COVER, COVER_TOLERANCE, CUBE_NOTE, CURING, LAP_RULES, POUR_RULES, PRE_POUR_CHECKS, SEISMIC_NOTE_SHORT, SLAB_RULES, STRIP_TIMES, cubeSamples, lapLengthMm } from "@/lib/build/rules";
import { COLUMNS, STRUCT, STRUCT_NOTE, slabConcrete } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";
import { AfterPour, BeamBedCheck, PrePourWalk, SlabConcreteCalc } from "./widgets/slab-and-beams";

/** The longest gap between two neighbouring columns on one line of the sample house, in feet. */
const LONGEST_SPAN = Math.max(
  ...(["A", "B", "C"] as const).flatMap((line) => {
    const ys = COLUMNS.filter((c) => c.line === line).map((c) => c.y);
    return ys.slice(1).map((y, i) => y - ys[i]);
  }),
);

const days = (key: string) => STRIP_TIMES.find((r) => r.key === key)?.days ?? 0;

export default function Lesson() {
  const slab = slabConcrete();
  const cubes = cubeSamples(slab.m3) * 3;

  return (
    <>
      <Lead>
        <p>
          One morning a mixer starts, and by evening most of the concrete of a whole floor is in place. After that, you cannot see the steel again, and you cannot move a pipe.
        </p>
        <p>This lesson shows how the roof of a floor is built, what to check before the pour, and when the supports may come out.</p>
      </Lead>

      <BigIdea
        hook="Everything that must be inside the slab goes in before the pour, and the supports stay until the concrete can stand alone."
        because="Wet concrete has no strength of its own. It takes its shape from the mould, hides everything in it, and gains strength over many days."
      >
        <HouseSection upTo={6} highlight={["gslab"]} ariaLabel="The sample house built up to the beams and the first slab" />
      </BigIdea>

      <Callout kind="note" title="Who decides the sizes">
        The structural engineer designs the beams and the slab. Sizes, steel and depths come from the drawings, not from this lesson, and local building rules come first. {STRUCT_NOTE}
      </Callout>

      <Section id="mould" title="The mould and its props" eyebrow="Start here">
        <p>
          A <strong>slab</strong> is the flat concrete plate that is the roof of one floor and the floor of the next. A <strong>beam</strong> (దూలం) is a long concrete member that runs between columns and carries the slab.
        </p>
        <p>
          Wet concrete needs a mould. This mould is called <strong>shuttering</strong>, or formwork. It is made of flat sheets held up from below by <strong>props</strong>, which are upright posts. Beams and slab are cast together, in one mould. The underside of a slab or beam is called its <strong>soffit</strong>.
        </p>
        <p>
          In the sample house the slabs are {STRUCT.slabIn} in thick, and a beam is {STRUCT.beamIn} in deep measured from the top of the slab. The longest gap between two columns (the <strong>span</strong>) is {ftIn(LONGEST_SPAN)}, about {(LONGEST_SPAN * 0.3048).toFixed(1)} m. These are illustration figures.
        </p>
        <p>
          Beams run over walls, except in two stretches where no wall stands under them. Beam B between columns B2 and B3 passes over the open side of the lobby. The beam on line 2′ crosses the hall between the living room and the dining space. The beams on lines 2 and 3 sit over thin 4½ in walls and are wider than those walls. Each is cast flush with the bedroom face, so the extra width sticks out on the other side.
        </p>
      </Section>

      <Section id="steel" title="Steel in the beams and the slab" eyebrow="Inside the concrete">
        <p>Before any concrete, the bar bender ties the steel on the deck. Learn these words, then you can follow what they say.</p>
        <CompareTable
          head={["Word", "Meaning"]}
          rows={[
            ["Main bars", "The bars in the slab or beam that carry the main load."],
            ["Stirrups", "Closed loops of thin bar that go round the bars of a beam."],
            ["Effective depth", "Depth from the top face down to the middle of the bottom steel."],
            ["Cover", "The skin of concrete between the outside face and the nearest steel."],
            ["Cover block", "A small spacer under the bottom bars that holds that skin."],
            ["Chair", "A bent piece of bar that holds the top bars up at their height."],
            ["Lap", "The length where two bars overlap, so that one carries on from the other."],
          ]}
        />
        <EngRules rules={SLAB_RULES.slice(0, 5)} title="Rules for slab thickness and steel" />
        <p>
          {SEISMIC_NOTE_SHORT} IS 13920 was read in its 1993 edition. A newer edition is in force, and the engineer follows that one.
        </p>
        <SubHeading>Cover and laps</SubHeading>
        <CompareTable
          head={["Where", "Least cover", "Source"]}
          rows={COVER.filter((c) => c.part.startsWith("Beam")).map((c) => [c.part, c.rule, `IS 456 ${c.cite}`])}
          caption={COVER_TOLERANCE}
        />
        <p>
          {LAP_RULES[0].rule} ({LAP_RULES[0].cite}.) As an example, the basic lap of a 12 mm Fe 500 bar is about {lapLengthMm(12, 500, "M20")} mm in M20 concrete, and about {lapLengthMm(12, 500, "M25")} mm in M25, before any of those increases. This is arithmetic from the standard for ribbed bars; the drawing gives the figure to use. Basics of cover and grade are in <Link className="font-medium text-indigo-700 underline" href="/house-construction/concrete-and-steel">Concrete and steel</Link>.
        </p>
      </Section>

      <Section id="walk" title="The walk before the pour" eyebrow="Your turn">
        <p>
          Walk the deck with the engineer before the pour. Two more words first. A <strong>conduit</strong> is a pipe that will carry electric wires. A <strong>sleeve</strong> is a short piece of pipe left in the concrete so that a water or drain pipe can pass later.
        </p>
        <p>
          In the sample house the first-floor toilets sit on the first slab. There the slab is cast lower than the rest, to take the pipes. This is called a <strong>sunk slab</strong>, and builders&apos; guides do it this way. Ask where it is on the drawing.
        </p>
        <EngRules rules={SLAB_RULES.slice(5)} title="Before and during the pour" />
        <PrePourWalk />
        <Trap
          title="A hole for a pipe can be cut into the slab later"
          wrong={<>&quot;Pour now. The plumber will break a hole where he needs it.&quot;</>}
          right={<>Mark every pipe and fan point on the drawing. Fix sleeves, conduits and fan boxes before the pour.</>}
          why="Builders' guides put these in before the pour, because they cannot be put in afterwards. One guide also says pipes are never chased into columns, beams or slabs."
        />
        <Trap
          title="Workers may walk on the tied steel as they like"
          wrong={<>Top bars are trodden flat, and everyone says the concrete will cover it.</>}
          right={<>Lay planks to walk on. Lift the top bars back on their chairs before the concrete arrives.</>}
          why="One guide's reason for chairs and cover blocks: steel that sinks to the bottom or is trodden down does no work."
        />
      </Section>

      <Section id="pour" title="The pour and the curing" eyebrow="The big day">
        <p>
          The concrete is placed, then shaken with a <strong>vibrator</strong> so that it works around the bars and into the corners. Then it is levelled. Gaps left where the paste did not fill, so that stones show, are called <strong>honeycombs</strong>.
        </p>
        <EngRules rules={POUR_RULES} src="IS" title="Mixing, placing and compacting" />
        <SubHeading>Cubes: the proof of strength</SubHeading>
        <p>
          {CUBE_NOTE} The sample slab alone is {slab.m3.toFixed(1)} m³ ({Math.round(slab.cft)} cu ft). By IS 456 cl. 15.2.2 that needs at least {cubeSamples(slab.m3)} samples, so {cubes} cubes. With the beams there is more concrete, so ask the engineer for the count.
        </p>
        <SlabConcreteCalc />
        <SubHeading>Curing</SubHeading>
        <p>
          <strong>Curing</strong> means keeping new concrete wet so it can gain strength. One way to cure a slab is <strong>ponding</strong>: water is left standing on it. {CURING.how} {CURING.cite} asks for at least {CURING.opcDays} days with ordinary Portland cement (OPC) and {CURING.blendedDays} days with blended cements such as PPC and PSC. In hot, dry weather OPC also needs {CURING.hotDryDays} days. For blended cements {CURING.recommendedBlendedDays} days is recommended.
        </p>
      </Section>

      <Section id="vastu" title="What Vastu says about beams" eyebrow="Vastu at this stage">
        <VastuRules lesson="slab-and-beams" />
        <p>
          <strong>The old measure.</strong> The Brihat Samhita and the Matsya Purana size the beams from the pillars: main beams as thick as the pillars, and the beams over them a quarter less. This is history. Today the engineer&apos;s drawing fixes every beam size.
        </p>
        <p>
          <strong>Sleeping along a vaṃśa.</strong> Brihat Samhita 53.124 says not to do it. In that chapter <em>vaṃśa</em> names the lines of the grid laid over the house. The word also means a roof beam, and the 1884 English translation reads it so. Both readings are given here.
        </p>
        <p>
          <strong>Today&apos;s rules.</strong> Two present-day guides and a Telugu column say: no bed and no seat directly under a beam. The column adds the stove. Most guides say no column stands at the centre of the house, and a Telugu page adds: no beam over the exact centre either. In the sample house no beam or column is at the exact centre. Two beams do run across Brahma&apos;s place, the middle ninth of the house: beam B, whose east face is 10½ in west of the centre, and the beam on line 2′, whose south face is 1 ft 9 in north of it. These rules name the exact centre, so the sample keeps them. The sample frame has a middle line of beams and columns. If your family wants the whole middle ninth free of beams, say so before the structural drawing is made, because that changes the frame. This last advice is ours, not a rule from any source. Try the bed below.
        </p>
        <BeamBedCheck />
        <p>
          <strong>Roof level: a disagreement.</strong> One Telugu newspaper column wants the roof highest at the south-west and lowest at the north-east. One book says the opposite: the roof slab is cast level, with no slope. Builders&apos; guides cast the slab level and make the fall in the layer on top of it. So you can keep both: cast the concrete level, and make the fall in the layer laid on top (see <Link className="font-medium text-indigo-700 underline" href="/house-construction/upper-floors-and-terrace">Upper floors, terrace and water tank</Link>).
        </p>
        <p>
          A Telugu newspaper column says that on a north- or east-facing house, lintels and sunshades are not left cut off at the north-east, north-west or south-east corner. For the day or the direction of the pour, no source that was opened gives a rule. The Matsya Purana names the raising of the door and the roof beam as one of five times for Vastu worship (256.10–11); ask your priest how your family keeps it.
        </p>
      </Section>

      <Section id="supports" title="When the supports may go" eyebrow="Patience">
        <p>
          Taking out the mould is called <strong>striking</strong>. The sheets come out first. Props are put back at once and stay longer. The slab looks hard long before it can carry itself.
        </p>
        <QuickCheck
          kind="predict"
          question="The slab was cast with OPC 3 days ago. It looks hard and you can walk on it. May all the props under it be removed?"
          options={["Yes, 3 days is the rule for a slab", "No. Only the sheets may come out, and props go back at once", "Yes, if it was watered every day"]}
          answer={1}
          explanation={`Three days is for the sheets under a slab. For spans like the sample's, the slab props stay at least ${days("slab-props-short")} days, and beam props ${days("beam-props-short")}. The figure below shows each time.`}
        />
        <p>
          The sample slab panels span less than 4.5 m the short way, and the longest beam is under 6 m. So with OPC, at 15°C or warmer and cured properly, the slab props stay at least {days("slab-props-short")} days and the beam props at least {days("beam-props-short")} days. With PPC, ask the engineer for a longer time.
        </p>
        <AfterPour />
        <SubHeading>What you can check yourself</SubHeading>
        <StepsList
          items={[
            { title: "Before the pour", body: `Walk the ${PRE_POUR_CHECKS.length} checks in the list above, with a tape.` },
            { title: "The engineer's check", body: "The structural engineer has checked the steel before the mixer starts." },
            { title: "Every curing day", body: "The slab is wet all the time: under standing water, wet sacking or hessian." },
            { title: "Under the slab", body: "The props are still there until the standard allows them to go." },
          ]}
        />
        <QuickCheck
          question="On the day of the pour, the electrician says one conduit was forgotten and can be cut in next week. What is right?"
          options={["Agree, since concrete is soft for a week", "Stop and fix it before that part is cast", "Cut it after the props are removed"]}
          answer={1}
          explanation="Conduits, fan boxes and openings or sleeves for pipes are fixed before the pour. They cannot be put in after it."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card aloud before you turn it.</p>
        <RecallCards
          cards={[
            { front: "What goes into a slab before the pour, besides steel?", back: "Electrical conduits, fan boxes, ceiling points and the openings or sleeves for pipes. They cannot be put in after the pour." },
            { front: "How far apart may stirrups in a beam be, at most?", back: "Three quarters of the effective depth, and never over 300 mm (IS 456 cl. 26.5.1.5). Closer near the columns where the earthquake code applies." },
            { front: "Why are cover blocks and chairs used?", back: "To hold the steel at its place. Steel that sinks or is trodden down does no work." },
            { front: "Why must shutter joints be tight?", back: "Leaking joints lose cement paste and leave honeycombs." },
            { front: "OPC slab, span up to 4.5 m: when may sheets and props go?", back: "Sheets after 3 days, with props put back at once. Props after 7 days." },
            { front: "OPC beam, span up to 6 m: how long do the props stay?", back: "At least 14 days. Sheets under the beam may come out after 7 days, with props put back." },
            { front: "\"It looks hard, so take the props out.\" Is this right?", back: "No. Follow the times in IS 456 cl. 11.3.1. With PPC the times are longer: ask the engineer." },
            { front: "Sample slab alone, about 10.1 m³: how many test cubes?", back: "At least 2 samples of 3 cubes each: 6 cubes, crushed at 28 days." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/columns-and-plinth", title: "Columns, plinth beam and floor level", why: "The columns that hold these beams." },
            { href: "/house-construction/staircase-building", title: "Building the staircase", why: "Next: the sloping slab under the steps, and how long its props stay." },
            { href: "/house-construction/upper-floors-and-terrace", title: "Upper floors, terrace and water tank", why: "The same cycle one floor up, and the fall on the roof." },
            { href: "/vastu/interiors", title: "Vastu: interiors", why: "Where beds and seats go once the beams are fixed." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "One mould, one pour", body: "Beams and slab are cast together, with no stop except at a joint the designer has shown." },
            { title: "Inside first", body: "Steel, cover blocks, chairs, conduits, fan boxes and sleeves are checked before mixing. The structural engineer checks the steel." },
            { title: "Keep it wet", body: `Surface wet all the time: at least ${CURING.opcDays} days for OPC (${CURING.hotDryDays} in hot, dry weather), ${CURING.blendedDays} for blended cement.` },
            { title: "Props stay", body: `OPC, sample spans: slab props ${days("slab-props-short")} days, beam props ${days("beam-props-short")} days. Longer with PPC.` },
            { title: "Vastu", body: "No bed or seat under a beam (two guides and a Telugu column, which adds the stove). No column at the centre (most guides); no beam over the exact centre either (a Telugu page)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { q: "What is shuttering, and what are props for?", a: "Shuttering is the mould that holds wet concrete. Props are the upright posts that hold the mould, and later the young slab, from below.", level: "Easy" },
          { q: "Name three things to check about the steel before a slab pour.", a: "Bar sizes, numbers and spacing match the drawing. Cover blocks are under the bottom bars and chairs under the top bars. Laps are long enough, staggered, and kept away from the most stressed places as far as possible. The standard advises lapping no more than half the bars at one place.", level: "Easy" },
          { q: "Why are toilet slabs cast lower?", a: "To take the pipes. It must be planned before the pour, because the slab is cast at that lower level. It is waterproofed before it is filled.", level: "Medium" },
          { q: "An OPC slab has a 3.8 m span. It is day 5. What may have been removed?", a: `The side forms, and the sheets under the slab (after ${days("slab-soffit")} days, with props put back). The slab props stay until day ${days("slab-props-short")} at least, and the sheets under the beams until day ${days("beam-soffit")}.`, level: "Medium" },
          { q: "Your guide says no bed under a beam. Your engineer needs a beam across a bedroom. What do you do?", a: "Keep the beam as the engineer designs it, and place the bed so that no part lies under it. Decide this on the plan, before the columns are fixed.", level: "Hard" },
          { q: "One newspaper column wants the roof sloping to the north-east, one book says cast it level. How can a house keep both?", a: "Cast the concrete slab level. Make the fall towards the north-east in the layer laid on top of it, as part of the terrace work.", level: "Hard" },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Old texts: Brihat Samhita chapter 53 and Matsya Purana chapters 255 and 256, read in the Sanskrit. Standards, read in the editions published online: IS 456:2000 with its amendments (cl. 9.3, 10.3, 10.3.1, 11.1, 11.2, 11.3.1, 11.3.2, 12.3.1, 12.3.2, 13.2, 13.3, 13.4, 13.5.1, 13.6, 15.2 to 15.4, 26.2.1.1, 26.2.5, 26.2.5.1, 26.3.3, 26.5.1.5, and Tables 3, 5, 9 and 16) and IS 13920:1993 with its amendment (cl. 1.1.1 and 6.3.5). From one guide: the usual slab thickness, the checks on props and on cover blocks and chairs, and not chasing pipes into the slab. The site mix by volume is from two builders&apos; guides; the dry-volume and cement-weight figures behind the bag count are from builders&apos; pages. Conduits before the pour, the sunk toilet slab and the fall laid on a level slab are from builders&apos; guides. The Vastu points come from present-day guides, one book, and Telugu newspaper columns and pages, as each rule is marked. No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
