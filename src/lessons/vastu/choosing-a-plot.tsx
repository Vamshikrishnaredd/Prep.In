import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { SQFT_PER_SQYD, STREET_FOCUS_OLD } from "@/lib/vastu/rules";
import { RoadSides, ShapeTester, SoilTests, StreetFocusBoard } from "./widgets/choosing-a-plot";

const COMMON_PLOTS: [number, number][] = [
  [30, 40],
  [30, 50],
  [30, 60],
  [40, 60],
];

/** The drawing is shared with the Telugu lesson, which passes its own words. */
const same = (text: string) => text;

export function PlotPicture({ t = same }: { t?: (text: string) => string }) {
  return (
    <svg viewBox="0 0 240 210" className="h-auto w-full max-w-sm" role="img" aria-label={t("A square plot, north up, high at the south-west, low at the north-east, with roads on the north and east")}>
      <text x={104} y={14} textAnchor="middle" fontSize={13} fontWeight={700} fill="#1f2937">{t("N ↑")}</text>
      <rect x={30} y={22} width={188} height={20} fill="#8b95a1" />
      <text x={104} y={36} textAnchor="middle" fontSize={11} fill="#ffffff">{t("road")}</text>
      <rect x={198} y={22} width={20} height={176} fill="#8b95a1" />
      <rect x={36} y={48} width={150} height={150} fill="#eef1f4" stroke="#008a17" strokeWidth={3} />
      <line x1={70} y1={164} x2={150} y2={84} stroke="#2563eb" strokeWidth={4} />
      <polygon points="158,76 153,93 141,81" fill="#2563eb" />
      <text x={66} y={184} textAnchor="middle" fontSize={13} fontWeight={700} fill="#1f2937">{t("high SW")}</text>
      <text x={138} y={68} textAnchor="middle" fontSize={13} fontWeight={700} fill="#1f2937">{t("low NE")}</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        The house can be planned many ways, but the plot you buy is hard to change. Check five things before you pay: its
        shape, its ground, its roads, any road that runs straight at it, and what stands around it.
      </Lead>

      <BigIdea
        hook="Look for a whole square that falls gently to the north-east, with its road on the north or the east."
        because="The tradition wants the north-east lightest, lowest and most open, and the south-west heaviest, highest and most closed. Most plot rules follow from that."
        mnemonic="Square, whole, low to the north-east."
      >
        <PlotPicture />
      </BigIdea>

      <Section id="shape" title="Shape, extensions and cuts" eyebrow="Basics">
        <p>
          A square plot is best. Next comes a rectangle whose long side is at most twice the short side, written 1 : 2. One
          guide is stricter and stops at 1 : 1.5. Guides say to avoid triangles, L shapes, circles and ovals.
        </p>
        <p>
          Two tapered shapes have names. <strong>Gomukhi</strong> (cow-faced) is narrow at the road and wide at the back, and
          suits a home. <strong>Shermukhi</strong> (lion-faced) is wide at the road and narrow at the back, and suits a shop.
        </p>
        <CompareTable
          head={["Plot (feet)", "Square yards (గజాలు)", "Long side ÷ short side"]}
          rows={COMMON_PLOTS.map(([w, d]) => [`${w} × ${d}`, `${Math.round((w * d) / SQFT_PER_SQYD)}`, `1 : ${Math.round((d / w) * 100) / 100}`])}
          caption="Common plot sizes. 1 square yard = 9 square feet. All are within 1 : 2; the ones above 1 : 1.5 fail the stricter guide."
        />
        <SubHeading>Extensions and cut corners</SubHeading>
        <p>
          An <strong>extension</strong> is a part that bulges out. A <strong>cut</strong> is a missing corner. A bulge at the
          north-east (ఈశాన్యం) is good. A bulge anywhere else is bad. Any cut corner is bad, and a cut north-east is the
          worst. One guide also has a finer list of half-corner bulges; other sources do not, so it is left out here.
        </p>
        <p>
          That rule is about the shape of the plot. Adding to a finished house is a different matter, and there the old texts
          are stricter. The Brihat Samhita (53.116–117) and the Matsya Purana (256.28–33) want a house enlarged equally on all
          sides. The Brihat Samhita allows the east or the north if only one side can grow, yet it names a bad result for
          each of the four sides. The Matsya Purana names one for all eight directions, the north-east included: loss of food.
        </p>
        <ShapeTester />
        <Trap
          title="A bulge is extra land, so it is always a bonus"
          wrong="The plot sticks out at the south-west. More land, so it is better."
          right="Only a north-east bulge is welcomed. A south-west bulge is counted as bad."
          why="The south-west should be a solid, closed corner. A bulge there, or a cut at any corner, breaks the plain square."
        />
        <Callout kind="note" title="Turned plots">
          These rules assume the sides of the plot run within about 10° of north, east, south and west. Guides disagree on
          how much turn is allowed, and a plot turned about 45° (a diagonal plot) is a separate case not covered here.
        </Callout>
      </Section>

      <Section id="ground" title="Slope, level and soil" eyebrow="The ground">
        <p>
          Today&apos;s practice, including Telugu practice: the ground should be low on the north, east or north-east, and high on
          the south and west. A flat plot is fine. Two guides loosely say &ldquo;towards the south-west or north-east&rdquo;;
          that contradicts the rest, so follow the majority.
        </p>
        <CompareTable
          head={["Around the plot", "Good on", "Bad on"]}
          rows={[
            ["Hills or tall buildings", "South, west", "North, east"],
            ["Water: a tank or a river", "North, east", "—"],
          ]}
        />
        <p>
          The old text, the Brihat Samhita, is firm on one point: ground that is raised at the north-east brings loss of
          wealth and sons (verse 115). The 1884 translation reads the next two verses as “raise the house-ground equally
          on all sides”. The Sanskrit words there speak of the house growing equally on all sides, so these lessons read
          them as being about extending a house, not about levelling its ground. The text also ties the direction of
          slope to a person&apos;s varna (verse 91). That is history, not a rule to follow.
        </p>
        <p>
          Four more old texts give the same direction. The Narada Samhita, the Matsya Purana, a verse of Vishvakarma and the
          Samarangana Sutradhara count a fall to the north, the east or the north-east as good and a fall to the other sides
          as bad. The first lesson has the table.
        </p>
        <p>
          Against the road: one source says the road should be lower than your site. Another says that if the plot is lower
          than the road, raise the plinth (the floor level of the house) at least 2 feet above the road.
        </p>
        <SubHeading>Testing the soil</SubHeading>
        <SoilTests />
        <p>
          The text also describes a test with a lamp and a flower, and reads the colour, smell and taste of soil by varna
          (verses 94–97). That is history only. Present-day lists add: avoid rock, bones, thorns and a rotten smell.
        </p>
        <Callout kind="tip" title="Vastu is not a safety check">
          Vastu does not cover structure, safety or the law. A licensed engineer designs the structure, and the local
          authority&apos;s setback and height rules come first.
        </Callout>
      </Section>

      <Section id="roads" title="Roads and corners" eyebrow="Facing">
        <p>
          A plot &ldquo;faces&rdquo; the side its road is on. Roads on all four sides are best. With one road, north and east
          are preferred, west comes next and south comes last. With two roads, north + east is the best corner and south +
          west is the least liked.
        </p>
        <RoadSides />
        <Trap
          title="A south-facing plot is forbidden"
          wrong="The road is on the south. Never buy it."
          right="South is ranked last, not banned. Plan the door just east of the middle and keep open space at the back (north)."
          why="The old text does not forbid a south door. It names a good door position on every side."
        />
      </Section>

      <Section id="street-focus" title="Street focus: a road aimed at the plot" eyebrow="Roads">
        <p>
          A <strong>street focus</strong> (వీధి పోటు or వీధి శూల) is a road that runs straight at the plot and ends against one
          side. Cut each side at its middle. That gives eight halves, so eight possible hits.
        </p>
        <QuickCheck
          kind="predict"
          question="A road runs straight into the north side of a plot. What do the lists say?"
          options={[
            "Bad, because any road aimed at a plot is bad",
            "It depends on the half: the east half is good, the west half is bad",
            "Good, because north is a preferred side",
          ]}
          answer={1}
          explanation="The half decides it. A hit on the north of the north-east is counted very good; a hit on the north of the north-west is bad. The figure below shows why."
        />
        <StreetFocusBoard />
        <p>
          The four good hits are exactly the four <strong>exalted halves</strong> (ఉచ్చ) of Telugu practice: the east half of
          the north side, the north half of the east side, the east half of the south side and the north half of the west
          side. Turn on the shading to see it. A dead-end plot is avoided unless the road hits a good half.
        </p>
        <Callout kind="note" title="What the old texts say">
          {STREET_FOCUS_OLD}
        </Callout>
      </Section>

      <Section id="surroundings" title="What stands around and in front" eyebrow="Neighbours">
        <p>
          The old text counts a site as bad when it is next to a temple, a minister&apos;s house, ant-hills or pits (verses
          89–90). One guide asks for 80 feet from a temple. Present-day lists add graveyards, hospitals, and a plot squeezed
          between two larger ones.
        </p>
        <p>
          Then look straight out from where the door or gate will be. An obstruction there is called{" "}
          <strong>dwara vedha</strong>: a road running at it, a tree, a corner, a well, a pillar or a drain. The
          old text gives a clear limit: there is no harm if the thing is farther away than twice the height of the house
          (verse 76).
        </p>
        <QuickCheck
          question="Your house will be 22 feet high. A tree stands 50 feet in front of the door. What does verse 76 say?"
          options={["No harm: 50 ft is more than 44 ft", "Harm: the tree is in front of the door", "Harm: it must be at least 88 ft away"]}
          answer={0}
          explanation="Twice the height is 2 × 22 = 44 ft. The tree is farther than that, so the text counts no harm."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "Best plot shape, and the next best?", back: "Square. Then a rectangle up to 1 : 2 (one guide says 1 : 1.5)." },
            { front: "Gomukhi or Shermukhi: which suits a home?", back: "Gomukhi (narrow at the road, wide at the back) suits a home. Shermukhi suits a shop." },
            { front: "Why is a cut north-east the worst cut?", back: "The north-east (ఈశాన్యం) is the most sacred corner, kept most open and light. Losing it is counted the worst." },
            { front: "Which way should the ground fall?", back: "Low on the north, east or north-east; high on the south and west. Flat is fine." },
            { front: "Refill test: earth is left over, just enough, or too little?", back: "Left over = good. Just enough = middling. Too little = bad (verse 92)." },
            { front: "Why do the four good street hits make sense together?", back: "They are the four exalted halves: east half of north and south sides, north half of east and west sides." },
            { front: "Is a south-facing plot forbidden?", back: "No. It is ranked last, but the old text gives a good door position on the south side too." },
            { front: "Do the old texts have good and bad street hits?", back: "No. They speak only of a road that runs straight at the door, and count it as ruinous. The list of good hits is present-day and Telugu practice." },
            { front: "House 20 ft high. Beyond what distance is a tree in front harmless?", back: "More than 40 ft: twice the height of the house (verse 76)." },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/directions-and-elements", title: "Directions and elements", why: "Why the north-east stays light and the south-west heavy." },
            { href: "/vastu/main-door-and-gate", title: "Main door and gate", why: "The exalted halves return to place the door." },
            { href: "/vastu/water-and-drainage", title: "Water and drainage", why: "The slope of the plot decides where water should leave." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See these rules applied to your own plot." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Shape", body: "Square, then rectangle up to 1 : 2. Gomukhi for a home, Shermukhi for a shop. No triangle, L, circle or oval." },
            { title: "Corners", body: "A north-east bulge is good. Other bulges and all cuts are bad; a cut north-east is the worst." },
            { title: "Ground", body: "Low to the north and east, high to the south and west. Refill test: earth left over is good. Water test: water still standing is good." },
            { title: "Roads", body: "Four sides best. One road: north or east, then west, then south. Two roads: north + east best, south + west least." },
            { title: "Hits and obstructions", body: "Good street focus = exalted half. Something in front of the door is harmless beyond twice the house height." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "You are offered a 30 × 60 plot. How big is it, and does its shape pass?", a: "30 × 60 = 1,800 sq ft = 200 sq yd. The ratio is exactly 1 : 2, so it is at the usual limit. The one guide that stops at 1 : 1.5 would not accept it." },
          { level: "Easy", q: "Which single-road facings are preferred, and how are the rest ranked?", a: "North and east first, then west, then south." },
          { level: "Medium", q: "A plot is wider at the road than at the back. What is it called and what is it suited to?", a: "Shermukhi, lion-faced. Guides say it suits a shop. For a home they prefer Gomukhi, the reverse." },
          { level: "Medium", q: "You do the refill test and cannot fill the pit with its own earth. What does the old text say, and what else should you do?", a: "Verse 92 counts this as bad soil. This is a traditional test, so also have a licensed engineer design the structure." },
          { level: "Hard", q: "A road runs straight at the east side of a plot. Is it good?", a: "It depends on the half. A hit on the north half (east of north-east) is counted very good by every list opened. A hit on the south half (east of south-east) is bad in every list." },
          { level: "Hard", q: "The plot has roads on the north and west. How good is this corner?", a: "Sources disagree: one grades north + west high, another only average. All agree that north + east is better. Also check each road for a street focus." },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The Brihat Samhita of Varahamihira (6th century), chapter 53, in N. C. Iyer&apos;s 1884 translation; the Manasara in
        English translation; the Matsya Purana (255.10–14, on what stands in front of the door) and four old texts on the
        slope of the ground, read in Sanskrit; Telugu newspaper columns on street focus and the exalted halves; and present-day Vastu guides
        from builders, property portals and consultants. These are a tradition&apos;s rules. Its results are its own claims,
        not proven science.
      </Callout>
    </>
  );
}
