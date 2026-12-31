import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { BUILD_ORDER, DIRECTION } from "@/lib/vastu/rules";
import { BuildStepper, DigBuild, MaterialsYard, OrderGame } from "./widgets/construction-sequence";

/** The drawing below is shared with the Telugu lesson, which passes its own words. */
const same = (text: string) => text;

export function CrossingArrows({ t = same }: { t?: (text: string) => string }) {
  // Telugu names are too long to stand beside the corners, so they go above and below.
  const te = t !== same;
  return (
    <svg viewBox="0 0 220 210" className="h-auto w-full max-w-sm" role="img" aria-label={t("North-up plot: digging runs from north-east to south-west, building runs from south-west to north-east")}>
      <text x="110" y="16" textAnchor="middle" fontSize="13" fontWeight="700" fill="#18181b">{t("N ↑")}</text>
      <rect x="30" y="24" width="160" height="160" fill="#f8f5ee" stroke="#71717a" />
      <line x1="170" y1="30" x2="54" y2="146" stroke="#9a5b2e" strokeWidth="6" />
      <polygon points="42,158 63,151 49,137" fill="#9a5b2e" />
      <line x1="50" y1="178" x2="166" y2="62" stroke="#4f46e5" strokeWidth="6" />
      <polygon points="178,50 157,57 171,71" fill="#4f46e5" />
      <text x="92" y="66" textAnchor="middle" fontSize="13" fontWeight="700" fill="#9a5b2e">{t("dig")}</text>
      <text x="142" y="134" textAnchor="middle" fontSize="13" fontWeight="700" fill="#4f46e5">{t("build")}</text>
      <text x={te ? "218" : "207"} y={te ? "16" : "36"} textAnchor={te ? "end" : "middle"} fontSize="12" fontWeight="700" fill="#18181b">{t("NE")}</text>
      <text x={te ? "2" : "14"} y={te ? "202" : "184"} textAnchor={te ? "start" : "middle"} fontSize="12" fontWeight="700" fill="#18181b">{t("SW")}</text>
      <text x="110" y="202" textAnchor="middle" fontSize="12" fill="#52525b">{t("S")}</text>
    </svg>
  );
}

export default function Lesson() {
  const ne = DIRECTION.NE;
  const sw = DIRECTION.SW;
  const stepOf = (name: string) => BUILD_ORDER.find((s) => s.step === name);

  return (
    <>
      <Lead>
        Vastu has an order for the work, not only a place for each room. It starts with a puja on empty ground and ends with the house-warming. Most of
        it is about one question: which corner of the plot do you start from?
      </Lead>

      <BigIdea
        hook="Dig from the north-east, build from the south-west, so the north-east stays the lower and lighter corner while work goes on."
        because="Vastu wants the north-east (Ishanya) low and light. Digging there first lowers it early. Building there last keeps weight off it."
        mnemonic="Down from the north-east, up from the south-west."
      >
        <CrossingArrows />
      </BigIdea>

      <Section id="order" title="The whole order on one plot" eyebrow="Overview">
        <p>
          The <strong>north-east</strong> ({ne.telugu}) and the <strong>south-west</strong> ({sw.telugu}) are opposite corners. Keep these two in mind as
          you step through the list. North is up.
        </p>
        <Callout kind="note" title="What this lesson does not decide">
          The order of structural work (foundations, curing, what can be loaded and when) is your engineer&apos;s decision. Local building rules come
          first. This lesson covers only the traditional order of places.
        </Callout>
        <BuildStepper />
      </Section>

      <Section id="before" title="Before the house: puja, water, wall" eyebrow="Basics">
        <p>
          <strong>Bhoomi puja</strong> is the worship of the ground before work begins. It is done at the north-east of the plot, facing east, before any
          digging.
        </p>
        <p>
          About days: the guides found avoid Tuesday, Saturday and Sunday, and favour Monday and Thursday. This rests on very little, a single source
          for each, so treat it lightly. The month is a priest&apos;s matter. For the record, the Narada Samhita names six months as
          good for starting a house: Margashirsha, Phalguna, Vaishakha, Magha, Shravana and Kartika.
        </p>
        <p>
          <strong>Water comes next.</strong> The borewell or sump (an underground water tank) goes in the north-east, or else north or east (present-day guides; the old text counts east as bad). A building
          site needs water anyway. The{" "}
          <Link className="font-medium text-indigo-700 underline" href="/vastu/water-and-drainage">
            water and drainage lesson
          </Link>{" "}
          covers the exact places.
        </p>
        <p>
          <strong>Then the compound wall</strong>, the boundary wall of the plot. It is built before the house. {stepOf("Compound wall")?.rule.replace("Build it before the house. ", "")}{" "}
          Guides differ on the starting corner: some say south-east, some south-west. Its heights are in the{" "}
          <Link className="font-medium text-indigo-700 underline" href="/vastu/site-layout">
            site layout lesson
          </Link>
          .
        </p>
      </Section>

      <Section id="dig-build" title="Dig one way, build the other" eyebrow="The key idea">
        <p>
          <strong>Digging</strong> starts at the north-east and ends at the south-west. The <strong>foundation</strong> (the concrete and masonry under
          the house) starts at the south-west and ends at the north-east. Walls follow the same order as the foundation.
        </p>
        <QuickCheck
          kind="predict"
          question="Your workers started digging the foundation at the north-east. By present-day practice, where does the first stone go?"
          options={["North-east, where digging began", "South-west, the opposite corner", "The centre of the plot", "Anywhere that is ready"]}
          answer={1}
          explanation="Digging begins at the north-east, but building begins at the south-west. The two directions cross. Switch between them in the figure below."
        />
        <DigBuild />
        <Trap
          title="we build from the same corner where we dug first"
          wrong="Dig from the north-east, then lay the first stone at the north-east too."
          right="By present-day practice: dig from the north-east, lay the first stone at the south-west and finish at the north-east."
          why="Present-day practice wants the south-west to rise first, so the north-east stays low and light. The old text starts the first stone at another corner: see the next section."
        />
      </Section>

      <Section id="old-text" title="Where the old text says the opposite" eyebrow="An honest conflict">
        <p>
          The Brihat Samhita is a 6th-century text by Varahamihira. Its chapter 53, verse 112, lays the first stone at one corner and then goes
          round <strong>clockwise</strong>. Pillars are raised in the same way. Which corner depends on what you read:
        </p>
        <ul className="list-disc pl-5">
          <li>
            The Sanskrit text says the <strong>south-east</strong> corner. The two editions compared for these lessons agree on it. Clockwise
            from there is south-east, south-west, north-west, north-east.
          </li>
          <li>
            The 1884 English translation prints the <strong>north-east</strong> corner.
          </li>
        </ul>
        <p>These lessons follow the Sanskrit. Either way, the old text does not start at the south-west.</p>
        <p>
          A second old text agrees with the Sanskrit. The Matsya Purana lays the measuring cord first at the north-east, sets the first pillar
          at the south-east and sets the rest clockwise (256.11, 256.25–26). Going round the other way, it says, is dangerous.
        </p>
        <CompareTable
          head={["", "Old text (BS 53.112)", "Present-day and Telugu practice"]}
          rows={[
            ["First stone", "South-east in the Sanskrit. The 1884 translation prints north-east", "South-west"],
            ["Which way the work goes", "Round, clockwise", "From south-west towards north-east"],
            ["Where digging starts", "Not compared here", "North-east"],
          ]}
          caption="The Telugu side here is a Telugu newspaper column, which agrees with present-day practice."
        />
        <p>
          The two cannot both be followed for the first stone. Present-day guides, and the Telugu column, put it in the south-west. If your family priest
          follows the old text, talk about it before the day, not on the day.
        </p>
        <QuickCheck
          question="Which statement is true?"
          options={[
            "The old text and present-day practice both put the first stone in the south-west",
            "The Sanskrit of the old text puts the first stone in the south-east and goes clockwise",
            "Only Telugu practice puts the first stone in the north-east",
          ]}
          answer={1}
          explanation="In the Sanskrit, BS 53.112 starts at the south-east corner; the 1884 translation prints north-east. Present-day practice, and the Telugu column, start at the south-west."
        />
      </Section>

      <Section id="finish" title="Materials, upper floor and house-warming" eyebrow="While you build">
        <p>
          Stack bricks, sand and steel in the south-west, south or west, never in the north-east. A storage shed goes in the south-west.
        </p>
        <MaterialsYard />
        <p>
          If only part of the upper floor is built, most guides say to build over the south-west and leave the north and east as an open terrace. The{" "}
          <Link className="font-medium text-indigo-700 underline" href="/vastu/staircases-and-floors">
            stairs and floors lesson
          </Link>{" "}
          has the details.
        </p>
        <p>
          Last comes <strong>griha pravesha</strong>, the house-warming. It is held once the house is complete, on a day chosen by a priest.
        </p>
        <OrderGame />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "Where does digging start, and where does it end?", back: "It starts at the north-east and ends at the south-west." },
            { front: "Where do the foundation and walls start, and where do they end?", back: "They start at the south-west and end at the north-east." },
            { front: "Why dig and build in opposite directions?", back: "So the north-east is lowered first and built last. It stays the lower, lighter corner while work goes on." },
            { front: "Why is water arranged before anything else is built?", back: "The building site needs water anyway. The borewell or sump goes in the north-east, or else north or east." },
            { front: "Does the old text lay the first stone in the south-west?", back: "No. The Sanskrit of BS 53.112 lays it at the south-east and goes round clockwise; the 1884 translation prints north-east. South-west first is present-day and Telugu practice." },
            { front: "Can bricks and sand wait in the north-east, near the water?", back: "No. Stack them in the south-west, south or west, never in the north-east." },
            { front: "Compound wall: before or after the house, and which side is last?", back: "Before the house. South and west sides first; the north side is finished last." },
            { front: "Bhoomi puja: which corner, facing which way?", back: "At the north-east of the plot, facing east, before any digging." },
          ]}
        />
        <Connections
          items={[
            { href: "/house-construction/build-overview", title: "Building the house, step by step", why: "Fifteen lessons that follow this order on the site, from marking out to the house-warming, with the engineer's rules beside the Vastu rules." },
            { href: "/vastu/water-and-drainage", title: "Water and drainage", why: "Where the borewell and sump go, the first job on the site." },
            { href: "/vastu/site-layout", title: "Placing the house", why: "Why most guides make the south and west walls higher, and why the north-east stays open." },
            { href: "/vastu/staircases-and-floors", title: "Stairs and floors", why: "Which part of an upper floor to build." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "See these directions on your own plot." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Start on the ground", body: "Bhoomi puja at the north-east facing east, then water, then the compound wall." },
            { title: "Two directions", body: "Dig north-east to south-west. Build south-west to north-east." },
            { title: "Materials", body: "South-west, south or west. Never the north-east." },
            { title: "One real conflict", body: "The old text starts the first stone at the south-east (north-east in the 1884 translation) and goes clockwise; present-day and Telugu practice start at the south-west." },
            { title: "Who decides what", body: "Priest: days and months. Engineer: structural work. Local authority: building rules." },
          ]}
        />
        <InterviewQuestions
          title="Check yourself"
          items={[
            { q: "Where is the bhoomi puja done?", a: "At the north-east of the plot, facing east, before any digging.", level: "Easy" },
            { q: "Where should a lorry of sand be unloaded?", a: "In the south-west, south or west. Never in the north-east, which should stay light.", level: "Easy" },
            { q: "A contractor wants to start the foundation concrete at the north-east because digging began there. What do you say?", a: "Present-day and Telugu practice start building at the south-west and finish at the north-east. Ask the engineer too: the structural order is the engineer's decision.", level: "Medium" },
            { q: "In what order is the compound wall built?", a: "Before the house: south and west sides first, the north side last. Guides differ on whether to start at the south-east or south-west corner.", level: "Medium" },
            { q: "How does the old text differ from present-day practice on the first stone?", a: "In the Sanskrit, BS 53.112 lays it at the south-east corner and goes round clockwise, with pillars the same way; the 1884 translation prints north-east. Present-day practice lays it at the south-west.", level: "Hard" },
            { q: "You can afford only part of the first floor. Which part, and why does it fit the rest of this lesson?", a: "Build over the south-west and keep the north and east as open terrace. It matches the same idea: weight in the south-west, a light north-east.", level: "Hard" },
          ]}
        />
      </Section>

      <Callout kind="note" title="Where this comes from">
        The old text is the Brihat Samhita, chapter 53, by Varahamihira, in N. C. Iyer&apos;s 1884 translation, checked against the Sanskrit text. The Matsya Purana (chapter 256) and
        the Narada Purana (1.56.558–559) were read in Sanskrit. The rest comes from present-day Vastu
        guides and a Telugu newspaper column. These are a tradition&apos;s rules, not proven science. A licensed engineer designs the structure, and the
        local authority&apos;s rules come first.
      </Callout>
    </>
  );
}
