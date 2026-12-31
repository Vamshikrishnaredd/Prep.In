import type { ReactNode } from "react";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DEFAULT_INPUT, makePlan } from "@/lib/vastu";
import type { Plan, Side, Zone } from "@/lib/vastu";
import { shortestFront } from "@/lib/vastu/front";
import {
  DIRECTION,
  DOOR_CHOICE,
  FACING_NAME,
  FACING_RANK,
  FACING_TELUGU,
  FIT_COLOR,
  FIT_LABEL,
  OUTSIDE_STAIR,
  ROOM_RULE,
  SITE_RULE,
  UCCHA,
  doorCentreRange,
  ftIn,
} from "@/lib/vastu/rules";
import type { Fit } from "@/lib/vastu/rules";
import { BLOCK_D, BLOCK_L, MAIN_DOOR } from "@/lib/vastu/templates";
import { FourPlots, FrontWall, StaysOrMoves } from "./widgets/plans-by-facing";

const SIDES: Side[] = ["N", "E", "S", "W"];
export const BACK: Record<Side, Side> = { N: "S", S: "N", E: "W", W: "E" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lower = (s: Side) => FACING_NAME[s].toLowerCase();
const zoneName = (z: Zone) => (z === "C" ? "centre" : DIRECTION[z].name.toLowerCase());
const firstSentence = (s: string) => {
  const i = s.indexOf(". ");
  return i < 0 ? s : s.slice(0, i + 1);
};
const STANDING: Record<number, string> = { 1: "Preferred", 2: "Second", 3: "Third", 4: "Last" };

/* ------------------------------------------------------------------ the picture for the big idea */

const same = (text: string) => text;

export function FourRoads({ t = same }: { t?: (text: string) => string }) {
  const plots: { side: Side; x: number; y: number }[] = [
    { side: "N", x: 28, y: 26 },
    { side: "E", x: 158, y: 26 },
    { side: "S", x: 28, y: 156 },
    { side: "W", x: 158, y: 156 },
  ];
  const letter = t === same ? 11 : 9; // two Telugu letters stand where one Latin letter does
  return (
    <svg
      viewBox="0 0 266 268"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label={t(
        "Four plots with north at the top, each with the road on a different side. In all four the house stands towards the south-west, the kitchen is in the south-east, the master bedroom in the south-west and the water in the north-east. Only the door moves: it is always on the road side.",
      )}
    >
      <text x={133} y={13} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">
        {t("N ↑")}
      </text>
      {plots.map(({ side, x, y }) => {
        const hx = x + 5;
        const hy = y + 23;
        const road =
          side === "N"
            ? { x, y: y - 9, width: 80, height: 6 }
            : side === "S"
              ? { x, y: y + 83, width: 80, height: 6 }
              : side === "E"
                ? { x: x + 83, y, width: 6, height: 80 }
                : { x: x - 9, y, width: 6, height: 80 };
        const door =
          side === "N"
            ? { x1: hx + 20, y1: hy, x2: hx + 29, y2: hy }
            : side === "S"
              ? { x1: hx + 23, y1: hy + 52, x2: hx + 31, y2: hy + 52 }
              : side === "E"
                ? { x1: hx + 46, y1: hy + 14, x2: hx + 46, y2: hy + 23 }
                : { x1: hx, y1: hy + 20, x2: hx, y2: hy + 29 };
        return (
          <g key={side}>
            <rect {...road} fill="#a1a1aa" />
            <rect x={x} y={y} width={80} height={80} fill="#eef4e6" stroke="#52525b" />
            <rect x={hx} y={hy} width={46} height={52} fill="#ffffff" stroke="#18181b" strokeWidth={1.5} />
            <rect x={hx + 32} y={hy + 32} width={14} height={20} fill="#fed7aa" />
            <rect x={hx} y={hy + 32} width={18} height={20} fill="#bfdbfe" />
            <text x={hx + 39} y={hy + 43} textAnchor="middle" dominantBaseline="central" fontSize={letter} fontWeight={700} fill="#18181b">
              {t("K")}
            </text>
            <text x={hx + 9} y={hy + 43} textAnchor="middle" dominantBaseline="central" fontSize={letter} fontWeight={700} fill="#18181b">
              {t("M")}
            </text>
            <circle cx={x + 70} cy={y + 10} r={4} fill="#1d4ed8" />
            <line {...door} stroke="#b45309" strokeWidth={4} />
            <text x={x + 40} y={y + 105} textAnchor="middle" fontSize={12} fontWeight={600} fill="currentColor">
              {t(`${FACING_NAME[side]}-facing`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ small helpers for the computed tables */

export function openOf(plan: Plan): Record<Side, number> {
  const { plot, house } = plan;
  return { N: house.y - plot.y, S: plot.y + plot.h - house.y - house.h, W: house.x - plot.x, E: plot.x + plot.w - house.x - house.w };
}

/** Whether a plan keeps "north more open than south" and "east more open than west". */
export function openRule(plan: Plan): string {
  if (!plan.ok) return "No plan fits";
  const o = openOf(plan);
  const ns = o.N > o.S + 0.01;
  const ew = o.E > o.W + 0.01;
  return ns && ew ? "Kept on both" : ns ? "East is not more open than west" : ew ? "North is not more open than south" : "Kept on neither";
}

function spaceRow(plan: Plan, floors: string): ReactNode[] {
  const facing = plan.input.facing;
  const name = `${FACING_NAME[facing]}-facing, ${floors}`;
  if (!plan.ok) return [name, "–", "–", "–", "No plan fits"];
  const o = openOf(plan);
  const back = BACK[facing];
  return [name, `${ftIn(o[facing])} on the ${lower(facing)}`, `${ftIn(o[back])} on the ${lower(back)}`, `${ftIn(plan.house.w)} × ${ftIn(plan.house.h)}`, openRule(plan)];
}

/** What a flipped plan does to the parts that follow the compass. */
export const FLIP_NS: Record<Zone, Zone> = { N: "S", NE: "SE", E: "E", SE: "NE", S: "N", SW: "NW", W: "W", NW: "SW", C: "C" };
export const FLIP_EW: Record<Zone, Zone> = { N: "N", NE: "NW", E: "W", SE: "SW", S: "S", SW: "SE", W: "E", NW: "NE", C: "C" };
export const COMPASS_PARTS: { name: string; home: Zone; fit: Record<Zone, Fit> }[] = [
  { name: "Kitchen", home: "SE", fit: ROOM_RULE.kitchen.fit },
  { name: "Master bedroom", home: "SW", fit: ROOM_RULE.master.fit },
  { name: "Pooja", home: "NE", fit: ROOM_RULE.pooja.fit },
  { name: "Toilet", home: "NW", fit: ROOM_RULE.toilet.fit },
  { name: "Sump and borewell", home: "NE", fit: SITE_RULE.water.fit },
  { name: "Roof tank", home: "SW", fit: SITE_RULE.tank.fit },
];

function verdict(zone: Zone, fit: Fit): ReactNode {
  return (
    <span>
      {cap(zoneName(zone))}: <span className="inline-block size-2.5 rounded-full align-middle" style={{ background: FIT_COLOR[fit] }} aria-hidden />{" "}
      <strong className="text-zinc-900">{FIT_LABEL[fit]}</strong>
    </span>
  );
}

const WHY_FRONT: Record<Side, string> = {
  N: "The staircase stands at the north-west corner and the door just east of the middle, so the staircase has to end before the door begins.",
  E: "The door is in the north half and the staircase at the south-east corner, so they are far apart.",
  S: "The staircase stands at the south-west corner and the door east of the middle, a little further along than on a north wall.",
  W: "The staircase stands at the south-west corner and the door just north of the middle: as tight as a north wall.",
};

/** Everything this page works out, for both of its languages. */
export function fourPlans() {
  // The same request on four plots: 30 × 40, 2 BHK, two-wheelers. `ground` is also what the first figure opens with.
  const ask = { ...DEFAULT_INPUT, frontage: 30, depth: 40, bhk: 2 as const, mode: "separate" as const };
  const ground = SIDES.map((facing) => makePlan({ ...ask, facing, upper: 0 }));
  const upper = SIDES.map((facing) => makePlan({ ...ask, facing, upper: 1 }));
  const [gN, , gS] = ground;
  const frontWall = gN.ok ? gN.house.w : 23;
  const centre = doorCentreRange("N", frontWall, MAIN_DOOR);
  const slid = shortestFront("N", true, 3.25);
  const again = (plan: Plan) => plan.checks.filter((c) => c.level === "warn" || c.level === "bad").length;
  // Guards for the sentences that describe the tables, so that the words can never contradict the numbers.
  const shorter = gN.ok && gS.ok ? gN.house.h - gS.house.h : 0;
  const backGrows = gN.ok && gS.ok && openOf(gS).N > openOf(gN).S + 0.01;
  const broken = upper.filter((p) => p.ok && openRule(p) !== "Kept on both").map((p) => p.input.facing);
  const southWestOnly = broken.length === 2 && broken.includes("S") && broken.includes("W");
  const southClean = gS.ok && again(gS) === 0;
  return { ground, upper, frontWall, centre, slid, shorter, backGrows, southWestOnly, southClean };
}

export default function Lesson() {
  const { ground, upper, frontWall, centre, slid, shorter, backGrows, southWestOnly, southClean } = fourPlans();

  return (
    <>
      <Lead>
        You know the rules of Vastu (వాస్తు శాస్త్రం) one at a time. On a real plot, the first thing a consultant asks is which side the road is on. This
        lesson puts the same home on four plots, one for each road, and shows which parts of the plan stay where they are and which parts move.
      </Lead>
      <BigIdea
        hook="Turn the road and only the front turns with it. Everything that follows the compass stays."
        because="Most rules name a direction: fire in the south-east, weight in the south-west, water in the north-east. A few name the road side: the main door, the gate and the outside staircase. When the road changes side, only those few move."
        mnemonic="Compass rules stay. Road rules move."
      >
        <FourRoads />
      </BigIdea>

      <Section id="facing" title="Facing, and how the tradition ranks it" eyebrow="Basics">
        <p>
          <strong>Facing</strong> means the side of the plot the road is on. It is also the way you look when you step out of the main door. A plot with
          the road on its north side is north-facing ({FACING_TELUGU.N}).
        </p>
        <p>With one road, present-day guides prefer north and east, put west next and south last.</p>
        <CompareTable
          head={["Facing", "Telugu", "Standing", "What the guides say"]}
          rows={(["N", "E", "W", "S"] as Side[]).map((s) => [`${FACING_NAME[s]}-facing`, FACING_TELUGU[s], STANDING[FACING_RANK[s].rank], FACING_RANK[s].note])}
        />
        <Callout kind="note" title="Last is not forbidden">
          The old text, the Brihat Samhita, does not forbid a south door. It names a good door position on every side of the house. A south- or
          west-facing plot needs more care in the plan, and the fourth part of this lesson shows where.
        </Callout>
        <p>
          Roads on all four sides are counted best of all. With roads on two sides, a north and east corner is the best and a south and west corner the
          least liked. On the other corners the sources disagree: one grades north and west high, another only average.
        </p>
        <Callout kind="definition" title="The same plot is a different shape on a different road">
          A plot size is written as the side along the road × the depth. A 30 × 40 plot with the road on the north or the south is 30 ft east to west
          and 40 ft north to south. With the road on the east or the west it is 40 ft east to west and 30 ft north to south. The house on it changes
          shape too, and that matters later in this lesson.
        </Callout>
      </Section>

      <Section id="stays" title="What stays: the rules that name a direction" eyebrow="Core">
        <p>These parts are placed by the compass. The road has no say in them.</p>
        <ul className="list-disc pl-5">
          <li>
            <strong>Kitchen.</strong> {ROOM_RULE.kitchen.rule}
          </li>
          <li>
            <strong>Master bedroom.</strong> {firstSentence(ROOM_RULE.master.rule)}
          </li>
          <li>
            <strong>Pooja.</strong> {firstSentence(ROOM_RULE.pooja.rule)}
          </li>
          <li>
            <strong>Sump and borewell.</strong> {firstSentence(SITE_RULE.water.rule)}
          </li>
          <li>
            <strong>Roof tank.</strong> {firstSentence(SITE_RULE.tank.rule)}
          </li>
          <li>
            <strong>Open space.</strong> More on the north than on the south, and more on the east than on the west. So the house stands towards the
            south-west on every plot.
          </li>
        </ul>
        <QuickCheck
          kind="predict"
          question="A north-facing plan has its kitchen in the south-east corner of the house. You now plan the same home on a south-facing plot. Before you look at the figure: where does the kitchen go?"
          options={[
            "In the north-east, because the whole plan turns round with the road",
            "In the south-east, as before",
            "In the north-west, as far from the road as possible",
            "In the south-west, next to the main door",
          ]}
          answer={1}
          explanation="The kitchen rule names a direction, the south-east. It does not mention the road. The figure below shows the kitchen in the south-east on all four plots."
        />
        <p>
          The figure draws four real plans with this site&apos;s plan maker. Each plot is the same size and asks for the same home. Read the three
          tables under the small drawings, then tap a plot to see its full plan.
        </p>
        <FourPlots initial={ground} />
        <p>The three tables sort every part of the plan:</p>
        <ul className="list-disc pl-5">
          <li>
            <strong>The same on all four plots.</strong> The parts with a compass rule. Change the plot or the home and this table hardly changes.
          </li>
          <li>
            <strong>Moves with the road.</strong> The door, the gate and the outside staircase. Choose G+1 to see the staircase.
          </li>
          <li>
            <strong>Changes with the room that is left.</strong> Parts whose rule accepts more than one place. Other bedrooms may go in the west, the
            north-west or the south. Toilets may go in the north-west or the west. The septic tank and the parking each have a first and a second choice.
            Which one is used depends on the shape of the house and on what the front has taken.
          </li>
        </ul>
        <Callout kind="tip" title="Check a plan against the rule, not against another plan">
          A south-facing plan is not wrong because it differs from a north-facing plan you trust. Check each part against its own rule. The checks
          under each full drawing say which parts need a second look.
        </Callout>
      </Section>

      <Section id="front" title="What moves: the front of the house" eyebrow="Core">
        <p>
          Three parts are placed by the road. The main door is in the road-side wall of the house, the gate is on the road side of the plot, and an
          outside staircase stands against the front wall.
        </p>
        <CompareTable
          head={["Road on the", "Main door", "Gate", "Outside staircase"]}
          rows={SIDES.map((s) => [
            FACING_NAME[s],
            cap(DOOR_CHOICE[s].where),
            cap(UCCHA[s].english),
            `${cap(OUTSIDE_STAIR[s].text)}${OUTSIDE_STAIR[s].second ? ` (${zoneName(OUTSIDE_STAIR[s].second)} is the second choice)` : ""}`,
          ])}
          caption="Staircase: three guides agree on these corners; one guide gives the south-east or the north-west for every house. Never the north-east."
        />
        <p>
          Two ideas from the lesson on the main door are at work here. Each side of the house has eight door positions (padas), and the old text gives a
          result for each. Telugu practice also cuts each side at its middle into an exalted (ఉచ్చ) half and a debilitated (నీచ) half. The door places
          in the table are where the two agree. The gate follows the halves.
        </p>
        <p>
          In a table these three never meet. On a real wall they do. The door has one small agreed place, and the staircase is long and stands against
          the same wall. On a short wall the staircase covers the door&apos;s place.
        </p>
        <CompareTable
          head={["Front wall on the", "Door alone", "Door and staircase", "Why"]}
          rows={SIDES.map((s) => {
            const alone = shortestFront(s, false);
            const both = shortestFront(s, true);
            return [FACING_NAME[s], alone === null ? "–" : `from ${ftIn(alone)}`, both === null ? "–" : `from ${ftIn(both)}`, WHY_FRONT[s]];
          })}
          caption={`The shortest front wall that has a place for each, to the nearest 3 in. Sizes are the ones this site draws: a door ${ftIn(MAIN_DOOR)} wide and a staircase ${ftIn(BLOCK_L)} long and ${ftIn(BLOCK_D)} deep (21 steps of 6 in for a floor 10 ft 6 in high, in two flights). They are working sizes, not Vastu rules.`}
        />
        <p>
          A plot with 30 ft along the road leaves a front wall of about {ftIn(frontWall)}. On a north or a west front that is too short for both. The
          plan maker then slides the staircase past the corner of the house into the side open space. If there is no room for that, it tries a smaller home. If that
          fails too, it draws the ground floor alone and says so in a note. Try it:
        </p>
        <FrontWall />
        <QuickCheck
          question={`The front wall of a north-facing house is ${ftIn(frontWall)} long. An outside staircase ${ftIn(BLOCK_L)} long stands at its north-west corner. What is the right fix?`}
          options={[
            "Nothing: both fit as they are",
            "Slide the staircase a few feet past the corner of the house, into the side open space",
            "Move the door into the west half of the wall",
            "Move the staircase to the north-east corner",
          ]}
          answer={1}
          explanation={`The centre of the door has to lie ${centre ? `between ${ftIn(centre[0])} and ${ftIn(centre[1])}` : "just east of the middle,"} from the north-west corner, and the staircase takes the first ${ftIn(BLOCK_L)}. Slid 3'3" towards the corner of the plot, the two fit on any wall from ${slid === null ? "about 20 ft" : ftIn(slid)}. The west half of a north wall is the debilitated half, and the north-east is never used for a staircase.`}
        />
      </Section>

      <Section id="south-and-west" title="Why south and west need more care" eyebrow="Advanced">
        <p>Three things make a south- or west-facing plan harder to draw. None of them makes it a bad plot.</p>

        <SubHeading>1. The front is on the side that should have less open space</SubHeading>
        <p>
          The open-space rule wants more on the north than on the south and more on the east than on the west. The front of a house always needs
          space: the gate opens into it, a car parked on the ground stands in it, and an outside staircase is built in it. On a north- or east-facing plot that space is
          on the side that should be open anyway. On a south- or west-facing plot it is on the side that should have less. To keep the rule, the back
          has to get even more than the front, and the house gets shorter.
        </p>
        <CompareTable
          head={["Plan", "Front open space", "Back open space", "House, east–west × north–south", "Open-space rule"]}
          rows={[...ground.map((p) => spaceRow(p, "ground only")), ...upper.map((p) => spaceRow(p, "G+1"))]}
          caption="A 30 × 40 plot, 2 BHK, two-wheelers, drawn by the plan maker. G+1 has a home on each floor and a staircase in front."
        />
        {backGrows && shorter > 0.01 && (
          <p>
            Read the ground-only rows first. On the north-facing plot the back is the south side, and it may stay small. On the south-facing plot the
            back is the north side and has to beat the front. The south-facing house is {ftIn(shorter)} shorter for it. Open the south-facing plot in
            the figure above and read its notes: the plan maker says what it left out to keep the rule.
          </p>
        )}
        {southWestOnly ? (
          <p>
            Then read the G+1 rows. The staircase is {ftIn(BLOCK_D)} deep and stands in front. On the north- and east-facing plots that only adds to
            the side that should be open. On the south- and west-facing plots there is no depth left to give the back even more. The plan maker keeps
            the home, lets the front be the larger side, and says so. A deeper plot solves it: try 30 × 50 in the figure.
          </p>
        ) : (
          <p>
            Then read the G+1 rows. The staircase is {ftIn(BLOCK_D)} deep and stands in front. The last column shows on which plots the open-space
            rule could still be kept with it there.
          </p>
        )}

        <SubHeading>2. The schools do not agree about the door</SubHeading>
        <p>
          On the north and east walls the Brihat Samhita and the present-day lists name the same door positions. On the south and west walls the
          old text and the present-day lists of 32 entrances differ:
        </p>
        <ul className="list-disc pl-5">
          <li>
            <strong>South wall.</strong> {DOOR_CHOICE.S.note}
          </li>
          <li>
            <strong>West wall.</strong> {DOOR_CHOICE.W.note}
          </li>
        </ul>
        <p>
          On a south wall this site uses Brihatkshata, where the old text, the present-day lists and the exalted half all agree. On a west wall it
          uses Varuna, where the old text and the exalted half agree. No position on a west wall satisfies all three, and the check under the plan
          says so. If your own consultant follows the present-day lists, expect a different answer on a west wall.
        </p>
        <p>
          Four more old texts list good door positions: the Matsya Purana, the Narada Samhita, the Mayamata and the Manasara. Each position this
          site uses is counted good by at least three of the five old texts. The lesson on the main door has the table.
        </p>

        <SubHeading>3. The road is on the far side from the north-east</SubHeading>
        <p>
          On a north- or east-facing plot the door, the gate, the open space and the water all want the north-east, and the road is already there. On
          a south- or west-facing plot the road is on the other side. The sump and the borewell are still dug in the north-east, which is now at the
          back of the plot. No rule is broken by that. It means the front of the plan and the north-east of the plan are two different places, and
          each has to be planned on its own.
        </p>

        <Trap
          title="A south-facing plot is a bad plot"
          wrong="Reject every south-facing plot. Or buy one and then stop caring where the door goes, because the plot is already bad."
          right="Treat south as the least preferred facing, not a forbidden one. Put the door just east of the middle of the south wall, keep the larger open space at the back, and check the plan like any other."
          why={`The old text gives a good door position on the south side too. What counts is how many rules the finished plan keeps.${southClean ? " In the figure above, the south-facing plan on 30 × 40 has no check that says Look again." : ""}`}
        />
        <Trap
          title="Flip a north-facing plan to get a south-facing one"
          wrong="Take a good north-facing plan and turn it upside down, so that the door comes round to the road."
          right="Keep every part that has a compass rule where it is. Move only the door, the gate and the staircase, then fit the rest again."
          why="A flip moves everything, and the parts that follow the compass land in the wrong zones. The table below shows where."
        />
        <CompareTable
          head={["Part", "Belongs in", "After a north–south flip", "After an east–west flip"]}
          rows={COMPASS_PARTS.map((p) => [p.name, cap(zoneName(p.home)), verdict(FLIP_NS[p.home], p.fit[FLIP_NS[p.home]]), verdict(FLIP_EW[p.home], p.fit[FLIP_EW[p.home]])])}
          caption="A north–south flip is what turning a north-facing plan into a south-facing one does. An east–west flip is the same mistake between east and west. Rooms are read in the zones of the house, water in the zones of the plot."
        />
      </Section>

      <Section id="method" title="One order of work for any plot" eyebrow="Advanced">
        <p>Put together, the lessons of this track give one order of work. It is the same for every facing.</p>
        <StepsList
          items={[
            {
              title: "Find north and the road",
              body: "Mark north on the site sketch and name the facing. Write the plot as east–west × north–south, not only as road side × depth.",
            },
            {
              title: "Meet the law, then give the north and the east more",
              body: "Mark the legal open spaces first. Then give the north more than the south and the east more than the west. The house lands towards the south-west.",
            },
            {
              title: "Place the compass parts",
              body: "Kitchen in the south-east, master bedroom in the south-west, pooja in the north-east, water in the north-east of the plot, the roof tank over the south-west. Keep the centre of the house free of the kitchen, toilets, stores, the staircase and heavy furniture.",
            },
            {
              title: "Place the front",
              body: "Main door in the agreed position of the road-side wall, gate in the exalted half of the road side, outside staircase at its corner. Check that the staircase does not cover the door's place.",
            },
            {
              title: "Fit the second choices into what is left",
              body: "Other bedrooms in the west, north-west or south. Toilets in the north-west or west, with no wall shared with the kitchen or the pooja. Septic tank in the north-west of the plot, 10 to 15 ft from the sump. Parking in the north-west or the south-east.",
            },
            {
              title: "Say what could not be kept",
              body: "No plot keeps everything. List the rules the plan could not keep and what each would cost to fix. A plan that names its weak points is worth more than one that hides them.",
            },
          ]}
        />
        <Callout kind="note" title="What Vastu does not cover">
          Vastu does not cover structure, safety or the law. A licensed engineer designs the structure, and the local authority&apos;s open-space and
          height rules come first.
        </Callout>
      </Section>

      <Section id="lock-in" title="Lock it in">
        <StaysOrMoves />
        <RecallCards
          cards={[
            { front: "What does facing mean?", back: "The side of the plot the road is on. It is also the way you look when you step out of the main door." },
            { front: "How do the guides rank the four facings?", back: "North and east are preferred, west comes next, south last. None is forbidden." },
            {
              front: "Which parts of a plan stay when the road changes side?",
              back: "The parts with a compass rule: kitchen south-east, master bedroom south-west, pooja and water north-east, roof tank south-west, and more open space on the north and the east.",
            },
            { front: "Which parts move with the road?", back: "The main door, the gate and the outside staircase." },
            {
              front: "Where does the main door go on each wall?",
              back: "North wall: just east of the middle. East wall: between a quarter and a half of the wall from the north-east corner. South wall: just east of the middle. West wall: just north of the middle.",
            },
            {
              front: "Where does the outside staircase go for each facing?",
              back: `North-facing: ${OUTSIDE_STAIR.N.text}. East-facing: ${OUTSIDE_STAIR.E.text}. South- and west-facing: ${OUTSIDE_STAIR.S.text}. Never the north-east.`,
            },
            {
              front: "Why does a south- or west-facing house come out smaller on the same plot?",
              back: "The front needs space, and it is on the side that should have less. The back, on the north or the east, has to get even more.",
            },
            {
              front: "On which walls do the old text and present-day lists disagree about the door?",
              back: "South and west. On the south wall the lists add the third position. On the west wall they name the third and fourth and leave out the fifth, Varuna.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/main-door-and-gate", title: "Main door and gate", why: "The eight door positions and the exalted halves, wall by wall." },
            { href: "/vastu/site-layout", title: "Placing the house on the plot", why: "The open-space rule that makes south and west harder." },
            { href: "/vastu/room-placement", title: "Rooms by zone", why: "The fit of every room in every zone, with the second choices." },
            { href: "/vastu/staircases-and-floors", title: "Staircases and upper floors", why: "Step counts, the inside staircase and what goes on each floor." },
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "Draw the plan for your own plot and facing, with every check." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Facing", body: "The road side. North and east preferred, west third, south last. None is forbidden." },
            { title: "Stays", body: "Kitchen SE, master bedroom SW, pooja NE, water NE, roof tank SW, more open space on the north and the east." },
            { title: "Moves", body: "Main door, gate and outside staircase. They follow the road." },
            {
              title: "Front wall",
              body: `The door has one small agreed place. A staircase ${ftIn(BLOCK_L)} long must not cover it. North and west fronts need the longest wall.`,
            },
            { title: "South and west", body: "The front space is on the closed side, the schools differ on the door, and the north-east is at the back." },
            { title: "Never flip", body: "A flipped plan sends the kitchen, the pooja and the water to bad zones. Move only the front, then fit the rest again." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          {
            level: "Easy",
            q: "The road is on the east side of a plot. What is its facing, and how do the guides rank it?",
            a: `East-facing (${FACING_TELUGU.E}). It is preferred, together with north.`,
          },
          {
            level: "Easy",
            q: "You move a home from a north-facing plot to a west-facing plot. Name three parts that keep their direction.",
            a: "Any three of: kitchen (south-east), master bedroom (south-west), pooja (north-east), sump and borewell (north-east), roof tank (south-west).",
          },
          {
            level: "Medium",
            q: "A 30 × 50 plot faces east. How long is it from east to west, and from north to south?",
            a: "The 30 ft side lies along the road, and the road runs north to south. So the plot is 50 ft east to west and 30 ft north to south.",
          },
          {
            level: "Medium",
            q: "A west-facing house: where do the main door, the gate and an outside staircase go?",
            a: `Door: ${DOOR_CHOICE.W.where}. Gate: ${UCCHA.W.english}. Staircase: the ${OUTSIDE_STAIR.W.text}.`,
          },
          {
            level: "Hard",
            q: "On a south-facing 30 × 40 plot the owner wants 7 ft open in front for a staircase and only 3 ft 3 in at the back. Which rule does that break, and what are the honest choices?",
            a: "It breaks the open-space rule: the north, at the back, would be smaller than the south. The choices are a deeper plot, a smaller home so that the back can be larger than the front, a duplex with the staircase inside if one family uses both floors, or keeping the plan and saying plainly that this rule is not kept.",
          },
          {
            level: "Hard",
            q: "A consultant's list says a west door belongs in the third or fourth position counted from the south-west corner. This site puts it in the fifth. Who is right?",
            a: "Both follow a source. Present-day lists of 32 entrances name the third and fourth (Sugriva, Kusumadanta). The old text counts the fourth and fifth (Kusumadanta, Varuna) as good and the third as bad. Telugu practice wants the north half of the west side, and only the fifth lies there. The fourth is good in the old text and in the lists but lies in the south half. No position satisfies all three, so the choice has to be made knowingly.",
          },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The Brihat Samhita, chapter 53 (Varahamihira, 6th century, in N. C. Iyer&apos;s 1884 translation), for the door positions on each side,
        with the Matsya Purana, the Narada Purana and the Mayamata read in Sanskrit and the Manasara in English;
        present-day Vastu guides for the ranking of the four facings, the room zones, the open-space rule, the outside staircase and the lists of 32
        entrances; Telugu newspaper and web columns for the exalted and debilitated halves. The plans are drawn by this site&apos;s plan maker from
        those rules, and the door and staircase sizes are working sizes, not from a text. These are a tradition&apos;s rules, not proven science.
      </Callout>
    </>
  );
}
