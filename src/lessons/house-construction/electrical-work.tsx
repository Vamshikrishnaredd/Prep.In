import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { HousePlan } from "@/components/build/house-plan";
import { EngRules, VastuRules } from "@/components/build/sources";
import { electricalRules, POINT_HEIGHTS, POINT_HEIGHTS_NOTE, WIRE_COLOURS, WIRE_COLOURS_NOTE, WIRE_NOTE, WIRE_SIZES } from "@/lib/build/rules";
import { HOUSE, STAIR_PARTS, STRUCT_NOTE } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";
import { HomeBoard, HowHigh, WhichOneTrips, WireAndBreaker } from "./widgets/electrical-work";

/** How much of the north (front) wall, from its west end, has the outside stair in front of it. */
const STAIR_ALONG_FRONT = Math.max(...STAIR_PARTS.map((p) => p.x + p.w)) - HOUSE.x;

function MeterPicture() {
  return (
    <HousePlan width={240} ariaLabel="Plan of the sample house, road on the north. The north-west end of the front and the south-east corner are marked; the exact spot of the meter is still to be fixed">
      <circle cx={1.6} cy={0.5} r={0.9} fill="none" stroke="#dc2626" strokeWidth={0.25} strokeDasharray="0.5 0.3" />
      <text x={0} y={-0.6} fontSize={1.15} fill="#b91c1c" fontWeight={700}>
        meter: spot to be fixed (road ↑)
      </text>
      <circle cx={21.6} cy={36} r={0.7} fill="#ea580c" />
      <text x={22.6} y={34} fontSize={1.1} textAnchor="end" fill="#c2410c" fontWeight={700}>
        or south-east (Vastu)
      </text>
    </HousePlan>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Once the plaster is on, you will not see your wires again. A wrong pipe, a missing box or a thin wire stays hidden for the life of the house. This lesson shows the order of the work, what
        each safety device protects, and what you can check yourself.
      </Lead>

      <BigIdea
        hook="Plan every point before the wall is closed: a pipe in place first, the wire pulled through it later, and a guard on every circuit."
        because="The pipes go inside concrete and plaster. The MCB guards the wire, the RCCB and the earth wire guard the people."
        mnemonic="Pipe, plaster, pull, fit."
      >
        <MeterPicture />
      </BigIdea>

      <Callout kind="note" title="Who does what">
        A <strong>licensed electrician</strong> designs and does the wiring. Your part is to check, not to wire. Do not open the board or touch a wire yourself. The structural engineer designs the
        structure: sizes, steel and depths come from the drawings, not from this lesson, and local building rules and the supply company&apos;s rules come first. {STRUCT_NOTE}
      </Callout>

      <Section id="order" title="The order of the work" eyebrow="Start here">
        <p>
          Wiring is done in visits, not in one go. A <strong>conduit</strong> is a plastic or metal pipe that the wires run through. A <strong>box</strong> is the small case set into the wall that
          holds a switch or a socket. A <strong>chase</strong> is a groove in a wall (గోడ) that hides a conduit.
        </p>
        <StepsList
          items={[
            { title: "Before the slab pour", body: "Conduits, fan boxes with their hooks, and pipe sleeves are fixed on the slab shuttering." },
            { title: "Before plaster", body: "Chases, conduits and boxes go into the walls. The electrician walks every room with your furniture plan." },
            { title: "After plaster", body: "The wires are pulled through the conduits." },
            { title: "Then the fittings", body: "Switches, sockets and lights are fitted, also after the plaster. No source that was read says whether they come before or after the paint." },
            { title: "Last, the tests", body: "The finished wiring is inspected and tested. Only then is the power switched on." },
          ]}
        />
        <p>
          Why this order? Once the slab is cast, a forgotten conduit cannot be put inside it without cutting the concrete. A fan hook is the same: it has to
          be in the slab before the pour.
        </p>
        <EngRules title="The order of work, and the walk before plaster" rules={electricalRules("order")} />
        <Trap
          title="a forgotten conduit can be chased into a column"
          wrong="The electrician cuts a groove down a column to bring a pipe to a new switch."
          right="Conduits for the slab go in before the pour, and wall conduits go in the walls before plaster. If a column is in the way, do not let anyone cut it. Ask the engineer."
          why="The column carries the floors above. Its steel sits close under the surface."
        />
        <SubHeading>What a good conduit run looks like</SubHeading>
        <p>
          You can judge this by eye before the plaster. Look for wide bends, pipes held firmly in the groove, and a box wherever wires will be joined. A wire can then be
          pulled out and changed years later without breaking the wall.
        </p>
        <EngRules title="Conduits, bends and boxes" rules={electricalRules("conduit")} />
      </Section>

      <Section id="circuits" title="Circuits and wire sizes" eyebrow="The wires">
        <p>
          A <strong>circuit</strong> is one loop of wire from the board, out to some points, and back. Each circuit has its own switch in the board, called a <strong>breaker</strong>. Its rating is
          in <strong>A</strong> (ampere, the unit of electric current). Wire size is in <strong>sq mm</strong>: the area of the cut end of the copper.
        </p>
        <EngRules title="How the wiring is divided" rules={electricalRules("circuits")} />
        <p>So the sizes below are one guide&apos;s habit, not a rule. They help you to ask questions.</p>
        <CompareTable head={["Circuit", "Copper wire", "Breaker"]} rows={WIRE_SIZES.map((w) => [w.circuit, w.wire, w.breaker])} caption={WIRE_NOTE} />
        <WireAndBreaker />
        <SubHeading>The colours of the wires</SubHeading>
        <p>
          Each of the three wires has a colour. The <strong>phase</strong> (live) wire brings the current, the <strong>neutral</strong> takes it back, and the <strong>earth</strong> is the safety wire.
          You may meet two sets of colours, a newer one and an older one.
        </p>
        <CompareTable head={["Wire", "Newer set", "Older set"]} rows={WIRE_COLOURS.map((c) => [c.wire, c.colour, c.old])} caption={WIRE_COLOURS_NOTE} />
        <Trap
          title="“The colour tells me which wire is safe”"
          wrong="“Blue is the neutral, so I can touch the blue wire.”"
          right="Never touch any wire. Ask the electrician which set of colours is used, and keep to one set in the whole house."
          why="The two sets use the same colours for different wires. Blue is the neutral in the newer set, but a live phase in the older set for three phases. Black is the neutral in the older set, but a live phase in the newer set for three phases."
        />
      </Section>

      <Section id="protection" title="What protects whom" eyebrow="Safety">
        <p>
          Two different guards sit in the board. An <strong>MCB</strong> (miniature circuit breaker) switches a circuit off when it carries too much current. An <strong>RCCB</strong> (residual current
          circuit breaker) switches off when current leaks out of the circuit, for example through a person. A leak is measured in <strong>mA</strong> (thousandths of an ampere). The rule books
          call this second kind of guard a <strong>residual current device</strong>.
        </p>
        <QuickCheck
          kind="predict"
          question="A person with wet hands touches a live part. Which device is meant to protect the person?"
          options={["The MCB of that circuit", "The RCCB (30 mA)", "The switch on the wall"]}
          answer={1}
          explanation="An MCB protects the wiring. An RCCB of 30 mA protects people: it switches off when current leaks, as through a person. Try it in the figure below."
        />
        <WhichOneTrips />
        <EngRules title="The guards" rules={electricalRules("guards")} />
        <EngRules title="The main switch and the board" rules={electricalRules("board")} />
      </Section>

      <Section id="bathroom" title="The bathroom, where water is near" eyebrow="Safety">
        <p>
          Water and electricity must not meet. So the wiring standard has special rules for a room with a fixed bath or shower.
        </p>
        <EngRules title="In a room with a bath or a shower" rules={electricalRules("bath")} />
        <p>
          <strong>What about the geyser?</strong> You may see a geyser with a plug, in a socket inside the bathroom. By these rules there is no socket there: the geyser is wired in without a plug. It
          still needs a switch of its own that is easy to reach (IS 732:1989 cl. 5.6.4.4), but not by a person under the shower. A switch outside the bathroom door does both. That is our own
          reading of the two rules, so settle it with your electrician.
        </p>
        <Trap
          title="“One socket near the bathroom mirror, for the hair dryer”"
          wrong="The box is fixed beside the wash basin, because the mirror is there."
          right="Put a mirror and a socket for the dryer in the bedroom or the dressing space."
          why="A dryer that is used with wet hands, or falls into water, can send current through a person."
        />
        <Callout kind="note" title="Which edition">
          These rules are from IS 732:1989. A 2019 edition is in force and could not be read. Its rules for bathrooms may differ, so ask your electrician what it says.
        </Callout>
      </Section>

      <Section id="earthing" title="Earthing" eyebrow="Safety">
        <p>
          <strong>Earthing</strong> means joining the metal bodies of appliances, and every socket, by a wire to the ground. In the ground that wire can end at a buried metal plate called a{" "}
          <strong>plate electrode</strong>.
        </p>
        <EngRules title="The rules on earthing" rules={electricalRules("earth")} />
        <p>
          If a plate is used, ask to see it before it is buried, and measure it: 600 mm is 60 cm, about 2 ft. Ask the electrician to test the earthing and tell you the result.
        </p>
      </Section>

      <Section id="points" title="Where the points go" eyebrow="Your rooms">
        <p>
          A <strong>point</strong> is any place on the plan for a light, a fan, a switch or a socket. Decide them with the furniture drawn on the plan. A switch behind a door or a wardrobe
          must be found before plaster, not after.
        </p>
        <CompareTable
          head={["Height above the floor", "One guide", "The standard"]}
          rows={POINT_HEIGHTS.map((p) => [p.point, `${p.mm[0]} to ${p.mm[1]} mm`, p.standard])}
          caption={`${POINT_HEIGHTS_NOTE} The standard is IS 732:1989, appendix C.`}
        />
        <HowHigh />
        <EngRules title="Sockets, fans and lamps" rules={electricalRules("points")} />
        <p>
          Now count the board. In the sample house each floor is a 2 BHK home with two toilets. The count below starts with two geysers and two air conditioners: change them to yours. The pump for the sump has a circuit of
          its own. A <strong>way</strong> is one place in the board for one breaker.
        </p>
        <HomeBoard />
      </Section>

      <Section id="vastu" title="Meter, geyser and board in Vastu" eyebrow="Vastu">
        <p>
          No old text speaks of electricity. One Telugu news page puts the electricity meter in the south-east (ఆగ్నేయం), the corner of fire, or else the north-west (వాయవ్యం), and never the
          north-east or south-west. A present-day guide puts the geyser in the south-east of the bathroom. That is taken from the Vastu lesson on interiors on this site; how many guides say it was not counted again here. For the main board, the inverter and the switches,
          no source that was opened gives a rule.
        </p>
        <VastuRules lesson="electrical-work" />
        <p>
          Where the meter may stand is the supply company&apos;s decision: ask it first. <strong>In the sample house</strong> the road is on the north. The north-west end of the front is on the road
          side and is one of the two places the Telugu page names. But the outside staircase stands in front of the west {ftIn(STAIR_ALONG_FRONT)} of the front wall, so the meter cannot simply go on
          that wall. The exact spot is fixed with the supply company and the electrician. This is our own note, not a source&apos;s rule. Wherever the board goes, check that it is dry, easy to reach
          and has spare ways.
        </p>
      </Section>

      <Section id="check" title="What you can check yourself" eyebrow="On site">
        <StepsList
          items={[
            { title: "Before the slab pour", body: "Every conduit and fan box on your drawing is on the shuttering. Look whether the open pipe ends are closed, so that cement cannot get in." },
            { title: "Before plaster", body: "Photograph every conduit and box, wall by wall, with a tape in the picture. Keep the photos with the electrical drawing." },
            { title: "At the board", body: "The geyser, the air conditioners and the pump have their own circuits and MCBs. Every breaker carries a clear label. The RCCB says 30 mA." },
            { title: "Earth", body: "Ask the electrician to show you the earth wire at every socket and every appliance with a metal body." },
            { title: "Before the power is on", body: "Ask for the test results on paper, and for the contractor's completion certificate." },
            { title: "When the power is on", body: "Press the RCCB's test button: the RCCB must switch off. If it does not, call the electrician. One guide says to press it every month from then on." },
          ]}
        />
        <EngRules title="The tests and the paper at the end" rules={electricalRules("test")} />
        <QuickCheck
          question="The plaster is about to start tomorrow. What is the most useful thing to do today?"
          options={["Choose the switch plates", "Walk each room with the furniture plan and photograph every conduit and box", "Press the RCCB test button"]}
          answer={1}
          explanation="This is the last day the pipes and boxes can be seen and moved without breaking plaster. Switches are fitted later, and the RCCB is tested once the power is on."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "What is the order of the electrical work?", back: "Conduits in the slab before the pour, conduits in walls before plaster, wires after plaster, then switches and lights, then the tests." },
            { front: "What does an MCB protect?", back: "The wire. It switches the circuit off when it carries too much current." },
            { front: "What does an RCCB protect, and what does it say on it?", back: "People. It switches off when current leaks, as through a person. In a home it is 30 mA or less." },
            { front: "Which wire does a switch sit in?", back: "The phase wire only, never the neutral (IS 732:1989)." },
            { front: "May a socket stand in a room with a shower?", back: "Not by IS 732:1989. Only a shaver unit made for the purpose. The 2019 edition was not read." },
            { front: "Is a blue wire always the neutral?", back: "No. It is the neutral in the newer colours, but a live phase in the older colours for three phases." },
            { front: "Which appliances get circuits of their own?", back: "The geyser, the air conditioners and the pump. Lights, sockets and the kitchen also have their own circuits." },
            { front: "Why are conduits fixed before the slab pour?", back: "Once the slab is cast, a conduit cannot be put inside it without cutting the concrete." },
            { front: "Is one breaker fine for the kitchen and a geyser?", back: "No. Each has its own circuit and its own MCB (one guide)." },
            { front: "What paper do you get when the wiring is finished?", back: "The test results, and a completion certificate from the contractor (IS 732:1989)." },
            { front: "How big is an earth plate at least (IS 3043:1987)?", back: "60 cm square. At least 6.3 mm thick in galvanised iron or steel, 3.15 mm in copper." },
            { front: "Where does Vastu put the electricity meter?", back: "One Telugu news page: south-east, or else north-west. No old text speaks of electricity, and no source that was opened gives a rule for the main board." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/slab-and-beams", title: "Beams and the roof slab", why: "Where the first conduits are fixed, before the pour." },
            { href: "/house-construction/plumbing-and-drainage", title: "Plumbing and drainage", why: "The other service that is hidden in walls and checked before plaster." },
            { href: "/house-construction/finishes", title: "Plaster, floors, woodwork and paint", why: "Plaster closes the walls; switches are fitted after it." },
            { href: "/vastu/interiors", title: "Interiors", why: "Where furniture and appliances stand decides where the points go." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Order", body: "Slab conduits and fan hooks, then wall conduits, then plaster, then wires, then switches and lights, then the tests." },
            { title: "Circuits", body: "Separate circuits for lights, sockets, kitchen, geyser, air conditioners and pump. The electrician sizes each one." },
            { title: "Guards", body: "MCB for the wiring. RCCB of 30 mA or less for people, with its test button pressed. An earth wire to every socket and metal-bodied appliance." },
            { title: "Bathroom", body: "No socket, and no switch within reach of the bath or shower (IS 732:1989). The geyser's switch goes outside the door." },
            { title: "Colours", body: "Newer: brown, blue, green. Older: red, black, green and yellow. Never trust the colour alone." },
            { title: "Points", body: "Walk the rooms with the furniture plan before plaster. Keep photos of every conduit. A ceiling fan hangs at least 2.4 m above the floor." },
            { title: "Paper", body: "Test results and a completion certificate before the power is switched on." },
            { title: "Vastu", body: "No old rule. One Telugu news page: meter south-east, or else north-west. No rule found for the board. The supply company decides where the meter may stand." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "When are the wires pulled into the conduits?", a: "After plaster. The conduits and boxes go in earlier: in the slab before the pour, and in the walls before plaster." },
          { level: "Easy", q: "What is the difference between an MCB and an RCCB?", a: "An MCB switches off when a circuit carries too much current, which protects the wire. An RCCB, in a home of 30 mA or less, switches off when current leaks, as through a person." },
          { level: "Medium", q: "Your electrician wants the kitchen points and the geyser on one circuit. What do you say?", a: "Ask for separate circuits: the kitchen has its own and the geyser has its own, each with its own MCB. When one MCB switches off, the other circuit stays on." },
          { level: "Medium", q: "A socket will sit behind the wardrobe on your plan. When should this be caught, and how?", a: "Before plaster. Walk each room with the furniture plan together with the electrician, move the box then, and photograph the conduits." },
          { level: "Medium", q: "Where does the geyser's switch go, and why?", a: "Where it is easy to reach, but not by a person using the shower: outside the bathroom door is one good place. IS 732:1989 allows no socket in a room with a fixed bath or shower and no switch within reach of the person bathing, so the geyser is wired in without a plug." },
          { level: "Hard", q: "One Telugu news page puts the meter in the south-east or north-west, but the road is on the north. What do you do?", a: "Where the meter may stand is the supply company's decision, so ask it first. In the sample house the north-west end of the front is on the road side and is one of the two places the page names. But the outside staircase stands in front of that part of the wall, so the meter cannot simply go there. Fix the exact spot with the supply company and the electrician. This is our own note, not a source's rule." },
          { level: "Hard", q: "What should you check about earthing without being an engineer?", a: "That an earth wire runs to every socket and every appliance with a metal body, that a plate electrode, if used, is at least 60 cm square and of the right thickness before it is buried (6.3 mm in galvanised iron or steel, 3.15 mm in copper, IS 3043:1987), and that the electrician tests it and tells you the result." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        Read in their own text, in the editions published online: IS 732:1989 (code of practice for wiring: conduits, circuits, the main switch, bathrooms, sockets, fans, tests and the certificate),
        IS 3043:1987 (earthing: the plate) and IS 11353:1985 (the older wire colours). A 2019 edition of IS 732 is in force and could not be read, so ask your electrician what has changed. The 30 mA
        rule of the 2023 safety regulations is as one guide quotes it. The newer wire colours are from several guides. The order of work round the plaster, the list of circuits, the roles of the MCB
        and the RCCB, the wire sizes, the breaker ratings and the point heights are each from one builders&apos; guide. The walk with the furniture plan is these lessons&apos; own check. For Vastu: no
        old text speaks of electricity; the meter rule is from one Telugu news page and the geyser rule from one present-day guide; for the main board, the inverter and the switches nothing was found.
        No practising pandit and no structural engineer has reviewed this lesson.
      </Callout>
    </>
  );
}
