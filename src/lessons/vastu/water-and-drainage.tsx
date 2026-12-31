import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { LITRES_PER_CUFT, SITE_RULE, SQFT_PER_SQM, ftIn } from "@/lib/vastu/rules";
import { OldTextBoard, PlaceWaterFigure, SepticLocator, TankCalculator } from "./widgets/water-and-drainage";

/** The third of nine equal parts, on a 36 ft north side. */
const EXAMPLE_SIDE = 36;
const FROM = ftIn((EXAMPLE_SIDE / 9) * 2);
const TO = ftIn((EXAMPLE_SIDE / 9) * 3);

/** IS 2470 septic tank for 5 users: metres. */
const TANK5 = { l: 1.5, b: 0.75, d: 1.0 };
const FT_PER_M = Math.sqrt(SQFT_PER_SQM);
const TANK5_LITRES = Math.round(TANK5.l * TANK5.b * TANK5.d * 1000);

/** A worked tank: 6 ft × 5 ft × 5 ft. */
const WORKED = Math.round(6 * 5 * 5 * LITRES_PER_CUFT).toLocaleString("en-IN");

/** The drawing below is shared with the Telugu lesson, which passes its own words. */
type Words = { t?: (text: string) => string };
const same = (text: string) => text;

export function WaterPicture({ t = same }: Words) {
  return (
    <svg viewBox="0 0 240 230" className="h-auto w-full max-w-sm" role="img" aria-label={t("A plot with north at the top: sump in the north-east, roof tank in the south-west, septic tank on the north side towards the north-west.")}>
      <text x={120} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">{t("N ↑")}</text>
      <rect x={30} y={26} width={180} height={180} rx={6} fill="#eef1f4" stroke="#64748b" />
      <circle cx={184} cy={52} r={16} fill="#2563eb" />
      <text x={184} y={83} textAnchor="middle" fontSize={11} fill="#0f172a">{t("sump")}</text>
      <rect x={42} y={162} width={32} height={32} rx={4} fill="#1e3a8a" />
      <text x={58} y={154} textAnchor="middle" fontSize={11} fill="#0f172a">{t("roof tank")}</text>
      <rect x={70} y={32} width={20} height={14} fill="#92400e" />
      <text x={80} y={60} textAnchor="middle" fontSize={11} fill="#0f172a">{t("septic")}</text>
      <path d="M95 140 L150 95" stroke="#0891b2" strokeWidth={3} fill="none" />
      <path d="M152 93 L139 96 L147 106 Z" fill="#0891b2" />
      <text x={136} y={136} textAnchor="middle" fontSize={11} fill="#0f172a">{t("water drains")}</text>
      <text x={30} y={222} fontSize={11} fill="currentColor">{t("SW: high, heavy")}</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A house needs water under the ground, water on the roof, and a way to send used water out. Vastu gives each one a
        place. Here you learn those places, where the guides disagree, and how to measure them on your own plot.
      </Lead>

      <BigIdea
        hook="Water under the ground goes to the north-east; the water you lift onto the roof goes to the south-west."
        because="The tradition keeps the north-east (ఈశాన్యం) lowest and lightest, and the south-west (నైరుతి) highest and heaviest. A pit is a low place; a full tank is a heavy load."
      >
        <WaterPicture />
      </BigIdea>

      <Section id="below-ground" title="Water under the ground" eyebrow="Basics">
        <p>
          A <b>borewell</b> is a narrow drilled hole that reaches ground water (బోరు). A <b>well</b> is a wide open pit
          (బావి). A <b>sump</b> is a closed tank below the ground that stores water (సంపు). Vastu treats all three alike:
          north-east first, then north or east. Avoid south, south-east, south-west and the centre. Most guides also avoid
          west and north-west.
        </p>
        <CompareTable
          head={["Practical point", "Who says it"]}
          rows={[
            ["Keep the pit clear of the compound wall and of the house wall", "Most guides"],
            ["Dig it before the house is built", "Most guides"],
            ["Sump on the east or north; no pit in the east part of the south-east", "A Telugu column"],
            ["Not on the exact corner point; shift a little north or east", "One source only"],
            ["Not on the line from north-east to south-west", "Could not be confirmed"],
          ]}
        />
      </Section>

      <Section id="old-text" title="What the old text says" eyebrow="The source">
        <p>
          The Brihat Samhita is a 6th century book by Varahamihira. Verse 53.119 gives a result for a well or water store
          in each of the eight directions. The results speak of sons, women and enemies. That is the language of its time.
          We report it as history and as the tradition&apos;s claim, not as a fact of science.
        </p>
        <QuickCheck
          kind="predict"
          question="Guess first: in the old text, which of these places for a well is counted bad?"
          options={["North", "North-east", "East"]}
          answer={2}
          explanation="The old text calls east harmful, although present-day guides accept it. Only north and north-east are good there. Try it below."
        />
        <OldTextBoard />
        <Callout kind="tip" title="Which choice satisfies both?">
          Choose the north-east or the north. The old text and present-day guides both count them as good.
        </Callout>
        <p>
          Two more old texts were read in Sanskrit, and they point the same way. The Mayamata puts the well in the north-east
          part of the plan in three places (23.86, 27.117, 29.54). The Matsya Purana (256.33–35) keeps water beside the
          kitchen, on its north. One text differs: the Manasara, read in English, puts wells at the south-east. That rests on
          one translation, so treat it with care. No old text that was read speaks of an overhead tank or a septic tank.
        </p>
      </Section>

      <Section id="overhead-tank" title="The overhead tank: the heavy side" eyebrow="Above the roof">
        <p>
          The <b>overhead tank</b> (ఓవర్‌హెడ్ ట్యాంక్) sits on the roof and feeds the taps. {SITE_RULE.tank.rule} Never put
          it in the north-east, and avoid the south-east and the centre. An engineer must check that the roof can carry it.
        </p>
        <PlaceWaterFigure />
        <Trap
          title="water belongs in the north-east, so the roof tank does too"
          wrong={<>Overhead tank on the north-east corner of the roof, above the sump.</>}
          right={<>Sump below in the north-east. Tank above in the south-west or west.</>}
          why="The north-east must stay light. A full tank is a heavy load, so it goes on the heavy side."
        />
      </Section>

      <Section id="septic" title="The septic tank" eyebrow="Waste">
        <p>
          A <b>septic tank</b> (సెప్టిక్ ట్యాంక్) is a closed tank in the ground that receives toilet waste. This is the
          point where guides differ most.
        </p>
        <CompareTable
          head={["View", "Where the tank goes"]}
          rows={[
            ["Most guides", "North-west, on the north side: cut the side into nine equal parts and use the third from the north-west corner."],
            ["A Telugu newspaper column", "Middle of the north side or middle of the east side. Not the south-east, not the north-west corner."],
          ]}
          caption="The third-ninth position lies between the two views: it is near the north-west but not on the corner."
        />
        <SepticLocator />
        <QuickCheck
          question={`Your north side is ${EXAMPLE_SIDE} ft. By the third-ninth rule, where is the septic tank, measured from the north-west corner?`}
          options={[`0' to ${FROM}`, `${FROM} to ${TO}`, `${ftIn(EXAMPLE_SIDE / 3)} to ${ftIn((EXAMPLE_SIDE / 9) * 4)}`]}
          answer={1}
          explanation={`One ninth of ${EXAMPLE_SIDE} ft is ${ftIn(EXAMPLE_SIDE / 9)}. The third part starts after two parts, at ${FROM}, and ends at ${TO}.`}
        />
        <p>Guides also give these points for the tank itself:</p>
        <CompareTable
          head={["Point", "Rule"]}
          rows={[
            ["Long side", "Runs east to west"],
            ["Gap", "1 to 2 ft clear of walls and plinth (the raised base of the house)"],
            ["Height", "Never above plinth level"],
            ["Chambers", "Liquid chamber on the east, solids on the west"],
            ["Distance from the sump", "About 15 ft in a Telugu column; another guide says 10 to 15 ft"],
          ]}
        />
        <Trap
          title="“north-west” means the north-west corner"
          wrong={<>Septic tank pushed into the corner, in the first of the nine parts.</>}
          right={
            <>
              On a {EXAMPLE_SIDE} ft north side, use the third part: {FROM} to {TO} from the corner.
            </>
          }
          why="The third-ninth rule names a measured part of the north side. The Telugu column also rules out the corner."
        />
      </Section>

      <Section id="drains" title="Which way everything drains" eyebrow="Drains">
        <p>
          Start with the ground. Present-day and Telugu practice keep it low on the north, east and north-east, and high on
          the south, west and south-west. Water then runs the way Vastu wants. It also makes plain sense to let water
          follow the slope. The old text itself only warns against a north-east that is raised.
        </p>
        <CompareTable
          head={["Water", "Which way it leaves"]}
          rows={[
            ["Kitchen waste water", "North or east"],
            ["Toilet pipes", "West or north-west"],
            ["Rain water from roof and yard", "North, east or north-east"],
            [<b key="s">Anything at all</b>, <b key="n">Not to the south</b>],
          ]}
          caption="These are the common rules. Your local authority's drain line and rules come first."
        />
      </Section>

      <Section id="sizes" title="Sizes: engineering, not Vastu" eyebrow="Plan it">
        <p>
          Vastu tells you where. It does not tell you how big or how strong. To find the litres in a tank, multiply length ×
          breadth × water depth in feet by {LITRES_PER_CUFT}. A tank 6 ft × 5 ft × 5 ft holds about {WORKED} litres.
        </p>
        <p>
          How much water does one person need in a day? The Indian standard IS 1172:1993 (cl. 4.1) gives 150 to 200 litres for
          a town of over 100,000 people with flush toilets, and lets it come down to 135 litres for lower-income housing. Set
          your own number below.
        </p>
        <TankCalculator />
        <p>
          For a septic tank, the Indian standard IS 2470 gives {TANK5.l} m × {TANK5.b} m ({ftIn(TANK5.l * FT_PER_M)} ×{" "}
          {ftIn(TANK5.b * FT_PER_M)}) with {TANK5.d} m liquid depth for 5 users, about{" "}
          {TANK5_LITRES.toLocaleString("en-IN")} litres. For 10 users the plan size is 2.0 m × 0.9 m. A licensed engineer
          should design the tanks and the structure that carries them.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "Where do a borewell and sump go?", back: "North-east first, then north or east." },
            { front: "Where does the overhead tank go?", back: "South-west or west; south second. Never the north-east. Avoid the south-east and the centre." },
            { front: "How do you find the third-ninth septic position?", back: "Divide the north side into nine equal parts. Count from the north-west corner and use the third part." },
            { front: "North side is 36 ft. Where is the third ninth?", back: `One part is ${ftIn(36 / 9)}. The third part runs from ${FROM} to ${TO} from the north-west corner.` },
            { front: "Why is the roof tank not placed in the north-east?", back: "The north-east is kept lightest and most open. A full tank is heavy, so it goes on the heavy south-west side." },
            { front: "Is east good for a well?", back: "The old text says no (harm to the sons). Present-day guides say yes. North and north-east satisfy both." },
            { front: "Does every guide put the septic tank in the north-west?", back: "No. A Telugu column wants the middle of the north or east side, and rules out the north-west corner and the south-east." },
            { front: "Litres in a tank measured in feet?", back: `Length × breadth × water depth × ${LITRES_PER_CUFT}. A 6 × 5 × 5 ft tank holds about ${WORKED} litres.` },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/directions-and-elements", title: "Directions and elements", why: "Why the north-east is light and low and the south-west heavy and high." },
            { href: "/vastu/site-layout", title: "Site layout", why: "Open space, walls and parking share the same plot." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See these rules applied to your own plot." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Below ground", body: "Borewell, well, sump: north-east, then north or east. Clear of walls, dug first." },
            { title: "Above the roof", body: "Tank: south-west or west, then south. On a platform a foot or two high. Never north-east." },
            { title: "Septic", body: "Third of nine parts on the north side, from the north-west corner. A Telugu column differs." },
            { title: "Drains", body: "Kitchen water north or east; toilet pipes west or north-west; rain water north, east, north-east. Nothing south." },
            { title: "Size", body: `Litres = length × breadth × depth (ft) × ${LITRES_PER_CUFT}. Sizes are engineering, not Vastu.` },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "A plan shows the sump in the south-west. What do you say?", a: "Vastu says never there. Move it to the north-east, or else the north or east." },
          { level: "Easy", q: "Where should kitchen waste water and rain water leave the plot?", a: "Kitchen water to the north or east. Rain water by the north, east or north-east. Nothing drains to the south." },
          { level: "Medium", q: "Your well can only go on the east. Is that acceptable?", a: "Present-day guides accept it. The old text (53.119) counts it as bad. Know that the two differ; the north-east or north satisfies both." },
          { level: "Medium", q: "Your north side is 45 ft. Where is the septic tank by the third-ninth rule?", a: `One ninth is ${ftIn(45 / 9)}. The third part runs from ${ftIn((45 / 9) * 2)} to ${ftIn((45 / 9) * 3)}, measured from the north-west corner.` },
          { level: "Hard", q: "A relative says the septic tank must be in the middle of the east side. Are they wrong?", a: "Not by every source. A Telugu column allows the middle of the north or east side. Most guides use the third ninth of the north side. Tell your family both views before you choose." },
          { level: "Hard", q: "How many litres does a sump 8 ft × 6 ft with 5 ft of water hold?", a: `8 × 6 × 5 = 240 cubic feet. 240 × ${LITRES_PER_CUFT} ≈ ${Math.round(240 * LITRES_PER_CUFT).toLocaleString("en-IN")} litres.` },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The Brihat Samhita, chapter 53 (N. C. Iyer&apos;s 1884 translation, checked against the Sanskrit); the Mayamata and
        the Matsya Purana, read in Sanskrit; the Manasara in English translation; present-day Vastu guides from building-material
        makers, property sites and consultants; Telugu newspaper Vastu columns; IS 2470 for septic tank sizes and IS 1172:1993 for the water need. Vastu
        results are the tradition&apos;s claims. Vastu does not cover safety or law: your local building rules come first.
      </Callout>
    </>
  );
}
