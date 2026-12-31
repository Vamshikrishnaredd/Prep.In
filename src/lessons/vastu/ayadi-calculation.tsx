import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { AREA_AYADI, AREA_AYADI_MORE, AYADI, GAJA_IN, HASTA_IN, WEEKDAYS, YONIS, areaAyadi, areaAyadiMoreOf, areaAyadiOf, ayadi, ftIn, remainder } from "@/lib/vastu/rules";
import { AreaCalculator, NudgeTable, RemainderTrainer, SixFormulaCalculator } from "./widgets/ayadi-calculation";

/** The manual's own example: 25 × 15 hastas. */
const MANUAL_L = 25;
const MANUAL_B = 15;
const manual = areaAyadiOf(MANUAL_L * MANUAL_B);

/** The Telugu ఆయం example: a house of 11 × 9 gajas. */
const GAJA_L = 11;
const GAJA_B = 9;
const houseL = (GAJA_L * GAJA_IN) / 12;
const houseB = (GAJA_B * GAJA_IN) / 12;
const inGajas = areaAyadi(houseL, houseB, GAJA_IN);
const inHastas = areaAyadi(houseL, houseB, HASTA_IN);

/** A sample house for the six formulas. */
const SIX_L = 30;
const SIX_B = 22.5;
const six = ayadi(SIX_L, SIX_B);

/**
 * The example the Vachaspatyam prints with the verse: an area of 203 square hastas. Its printed answers are aya 3, vara 7,
 * amsha 3, dhana 4, rina 1, star 4, tithi 4, yoga 2, ayus 64. The e-text gives the sides as 27 and 7 hastas, which make 189,
 * not 203; every printed step is worked on 203 (29 × 7), so the 27 is taken as a copying error.
 */
const PRINTED_AREA = 203;
const printed = areaAyadiOf(PRINTED_AREA);
const printedMore = areaAyadiMoreOf(PRINTED_AREA);

/** A breadth-sum that leaves nothing over. */
const ZERO_VALUE = 40;
const zeroCase = YONIS[remainder(ZERO_VALUE, 8) - 1];

const verdictWord = (good: boolean) => (good ? "good" : "not good");

/** The drawing below is shared with the Telugu lesson, which passes its own words. */
type Words = { t?: (text: string) => string };
const same = (text: string) => text;

export function AreaPicture({ t = same }: Words) {
  return (
    <svg viewBox="0 0 260 110" className="h-auto w-full max-w-sm" role="img" aria-label={t("Measure the house, multiply, divide, and read what is left over")}>
      <rect x="6" y="24" width="72" height="48" fill="none" stroke="currentColor" strokeWidth="2" />
      <text x="42" y="18" textAnchor="middle" fontSize="11" fill="currentColor">{t("length")}</text>
      <text x="42" y="52" textAnchor="middle" fontSize="11" fill="currentColor">{t("area")}</text>
      <text x="42" y="88" textAnchor="middle" fontSize="11" fill="currentColor">{t("× breadth")}</text>
      <text x="106" y="52" textAnchor="middle" fontSize="18" fill="currentColor">→</text>
      <text x="154" y="44" textAnchor="middle" fontSize="13" fill="currentColor">× 9</text>
      <text x="154" y="62" textAnchor="middle" fontSize="13" fill="currentColor">÷ 8</text>
      <text x="196" y="52" textAnchor="middle" fontSize="18" fill="currentColor">→</text>
      <circle cx="232" cy="48" r="20" fill="#008a17" />
      <text x="232" y="53" textAnchor="middle" fontSize="15" fontWeight="bold" fill="#ffffff">3</text>
      <text x="232" y="88" textAnchor="middle" fontSize="11" fill="currentColor">{t("left over")}</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Ayadi (ఆయాది) is a set of sums that tests the size of a house. People often ask for it before they fix the length and breadth. This lesson
        teaches you to work the sums yourself, and to see where they stop being certain.
      </Lead>

      <BigIdea
        hook="Measure the house, multiply, divide, and judge only what is left over."
        because="Each sum uses its own multiplier and divisor, so one size gives several answers. A different unit or a few inches gives a different leftover."
        mnemonic="Odd yoni, good yoni: flag, lion, bull, elephant (1, 3, 5, 7)."
      >
        <AreaPicture />
      </BigIdea>

      <Section id="what" title="What the sums test" eyebrow="Basics">
        <p>
          The tradition gives each size of building a set of numbers. Some numbers are read against each other, such as income against expense. Some
          are read as a name, such as one of the eight <b>yonis</b> (the yoni is a type that goes with a direction and an animal or sign).
        </p>
        <p>
          There is <b>no single agreed set</b>. Two families are in use: one works on the length, the breadth and the distance all round the house separately, and the
          other works on the area. The results are the tradition&apos;s claims about a house, not facts of science. Ayadi says nothing about strength or safety: a licensed
          engineer designs the structure, and the local building rules on setbacks and height come first.
        </p>
      </Section>

      <Section id="remainder" title="First, the remainder" eyebrow="The one skill you need">
        <p>
          Every Ayadi sum ends in a <b>remainder</b>: what is left after dividing. Divide, throw away the whole part, and keep what is left. For 29 ÷ 8,
          the whole part is 3, and 3 × 8 = 24, so 29 − 24 = 5 is left.
        </p>
        <Formula
          label="Remainder"
          tex={String.raw`r = n - d \times \lfloor n \div d \rfloor \quad (\text{if } r = 0,\ \text{use } d)`}
          phoneTex={String.raw`\begin{gathered} r = n - d \times \lfloor n \div d \rfloor \\ \text{if } r = 0,\ \text{use } d \end{gathered}`}
          where={[
            ["n", "the number after multiplying"],
            ["d", "the divisor"],
            [String.raw`\lfloor\ \rfloor`, "keep only the whole part"],
          ]}
        />
        <RemainderTrainer />
        <Trap
          title="if nothing is left over, the answer is 0"
          wrong={<>{ZERO_VALUE} ÷ 8 leaves 0, so there is no yoni.</>}
          right={<>A zero remainder counts as the divisor. It is {zeroCase.n}: {zeroCase.name} ({zeroCase.meaning}), which is {verdictWord(zeroCase.good)}.</>}
        />
      </Section>

      <Section id="six" title="Six formulas on length, breadth and perimeter" eyebrow="First method">
        <p>
          This set is in the Manasara, an old South Indian text on building (chapter 9, lines 63 to 93, read in P. K. Acharya&apos;s English
          translation). Aya and the star use the length. Vyaya and yoni use the breadth. Vara and tithi use the <b>perimeter</b>: the distance all
          round the house, which is twice the length plus twice the breadth. Summary articles often give the height for these two; the text itself
          does not, here or in its chapter on houses (35.396).
        </p>
        <p>
          First turn each measurement into <b>hastas</b> (a hasta is a cubit of 24 angulas, or finger widths). Most guides take it as {HASTA_IN}{" "}
          inches. Other hasta sizes are also quoted.
        </p>
        <CompareTable
          head={["Sum", "Uses", "Work", "How it is read"]}
          rows={AYADI.map((f) => [
            <span key="n"><b>{f.name}</b> ({f.meaning})</span>,
            f.of,
            <span key="w" className="whitespace-nowrap">× {f.times} ÷ {f.mod}</span>,
            f.good,
          ])}
        />
        <p>
          Example, worked by the page: a house {ftIn(SIX_L)} long and {ftIn(SIX_B)} broad is {six.hastas.length} × {six.hastas.breadth} hastas, and{" "}
          {six.hastas.perimeter} hastas all round. It gives Aya {six.aya}, Vyaya {six.vyaya}, Nakshatra {six.nakshatra}, Yoni {six.yoni.n} ({six.yoni.name}),
          Vara {six.vara} ({WEEKDAYS[six.vara - 1]}) and Tithi {six.tithi}. The yoni is {verdictWord(six.yoni.good)}, and Aya is {six.ayaBeatsVyaya ? "" : "not "}larger than Vyaya.
          {six.yoni.good && !six.ayaBeatsVyaya ? " So one size can pass one test and fail another." : ""}
        </p>
        <p className="text-sm">
          When a multiplication does not come to a whole number, this page rounds it to the nearest whole number. That is a choice made here; someone
          working by hand may do it differently.
        </p>
        <SixFormulaCalculator />
        <SubHeading>The eight yonis</SubHeading>
        <CompareTable
          head={["Left over", "Yoni", "Direction and verdict"]}
          rows={YONIS.map((y) => [y.n, `${y.name} (${y.meaning})`, y.note])}
        />
        <SubHeading>The owner&apos;s star</SubHeading>
        <p>
          The Nakshatra number is read as one of the 27 stars, counted from Ashwini. Then there is one more step: the house star is compared with the
          owner&apos;s birth star. The verses of Vishvakarma say how: count from one star to the other and divide by nine. A remainder of 3, 5 or 7 is
          bad, and so is the same star for the house and its owner. Leave the reading to an astrologer.
        </p>
      </Section>

      <Section id="area" title="Sums on the area, and the Telugu ఆయం" eyebrow="Second method">
        <p>
          The second family multiplies length by breadth first and works on the area. Its source is a Sanskrit verse of Vishvakarma. It was read as
          the Vachaspatyam, a Sanskrit dictionary of 1873–84, quotes it from the Piyushadhara commentary on the Muhurta Chintamani. The verse has nine
          sums. A present-day manual, the Bhavan Bhaskar, is quoted for the first six, shown here.
        </p>
        <CompareTable
          head={["Sum", "Work on the area", "How it is read"]}
          rows={AREA_AYADI.map((f) => [
            <span key="n"><b>{f.name}</b> ({f.meaning})</span>,
            <span key="w" className="whitespace-nowrap">× {f.times} ÷ {f.mod}</span>,
            f.good,
          ])}
        />

        <p>
          The Narada Samhita names the same six in the same order and adds two readings: an odd aya is good and an even one is bad, and a house does
          well when dhana is larger than rina.
        </p>
        <SubHeading>The last three sums of the verse</SubHeading>
        <CompareTable
          head={["Sum", "Work on the area", "How it is read"]}
          rows={AREA_AYADI_MORE.map((f) => [
            <span key="n"><b>{f.name}</b> ({f.meaning})</span>,
            <span key="w" className="whitespace-nowrap">× {f.times} ÷ {f.mod}</span>,
            f.good,
          ])}
        />
        <p>
          The dictionary prints a worked example on an area of {PRINTED_AREA} square hastas, and this page&apos;s sums give the same nine answers:
          aya {printed.aya}, vara {printed.vara}, amsha {printed.amsha}, dhana {printed.dhana}, rina {printed.rina}, star {printed.nakshatra}, tithi{" "}
          {printedMore.tithi}, yoga {printedMore.yoga} and ayus {printedMore.ayus}. (The copy that was read gives the sides as 27 and 7 hastas. Those
          make 189, not {PRINTED_AREA}; 29 × 7 makes {PRINTED_AREA}, and every printed step is worked on {PRINTED_AREA}, so the 27 looks like a
          copying error.)
        </p>
        <p>
          The same passage says when the check applies: to a house of more than 11 and up to 32 hastas ({ftIn((11 * HASTA_IN) / 12)} to{" "}
          {ftIn((32 * HASTA_IN) / 12)} at {HASTA_IN} inches a hasta). Beyond that it need not be made, and it is not made when an old house is repaired.
        </p>
        <SubHeading>The manual&apos;s own example</SubHeading>
        <p>
          A house of {MANUAL_L} × {MANUAL_B} hastas has an area of {manual.area} square hastas. The sums give <b>dhana {manual.dhana}</b>,{" "}
          <b>rina {manual.rina}</b>, <b>aya {manual.aya}</b> ({manual.yoni.name}), <b>nakshatra {manual.nakshatra}</b>, <b>vara {manual.vara}</b> and{" "}
          <b>amsha {manual.amsha}</b>. Dhana is {manual.dhanaBeatsRina ? "" : "not "}larger than rina.
        </p>

        <SubHeading>The Telugu ఆయం</SubHeading>
        <p>
          In Telugu practice the house is measured in <b>gajas</b> (గజం, one yard, {GAJA_IN} inches). The ఆయం is one sum: length × breadth × 9,
          divided by 8. The remainder names the aayam, using the eight yoni names. The good ones are Dhwaja, Simha, Vrishabha and Gaja. This comes from
          one opened page, so treat it with that in mind.
        </p>
        <Callout kind="example" title={`A house of ${GAJA_L} × ${GAJA_B} gajas (${ftIn(houseL)} × ${ftIn(houseB)})`}>
          <p>Area: {GAJA_L} × {GAJA_B} = {inGajas.area} square gajas.</p>
          <p>Multiply: {inGajas.area} × 9 = {inGajas.area * 9}.</p>
          <p>
            Divide by 8: the whole part is {Math.floor((inGajas.area * 9) / 8)}, and {inGajas.area * 9} − {Math.floor((inGajas.area * 9) / 8) * 8} ={" "}
            {inGajas.aya} is left.
          </p>
          <p>
            The aayam is <b>{inGajas.yoni.name}</b> ({inGajas.yoni.meaning}), which is {verdictWord(inGajas.yoni.good)}.
          </p>
        </Callout>

        <QuickCheck
          kind="predict"
          question={`The same ${ftIn(houseL)} × ${ftIn(houseB)} house is now measured in hastas of ${HASTA_IN} inches. What happens to the × 9 ÷ 8 result?`}
          options={[
            `It stays ${inGajas.yoni.name}, because the house is the same`,
            `It changes to ${inHastas.yoni.name}, which is ${verdictWord(inHastas.yoni.good)}`,
            "The sum cannot be done in hastas",
            "The remainder simply doubles",
          ]}
          answer={1}
          explanation={`In hastas the area is ${inHastas.area}, not ${inGajas.area}. ${inHastas.area} × 9 = ${inHastas.area * 9}, and ${inHastas.aya} is left over: ${inHastas.yoni.name}. Switch the unit in the figure below to see it.`}
        />
        <AreaCalculator />
      </Section>

      <Section id="limits" title="Limits: test the nearby sizes" eyebrow="Use it wisely">
        <p>Three things change the answer, so ask about them before you accept or reject a plan.</p>
        <CompareTable
          head={["What changes it", "What is not agreed", "What to ask"]}
          rows={[
            ["The unit", "Hastas or gajas; more than one hasta size is in use.", "Which unit, and how many inches?"],
            [
              "Which line you measure",
              "One source uses the outer foundation size. The commentator Utpala uses the inside length and breadth. For the Telugu ఆయం, people count the outer wall thickness in full, in half or not at all.",
              "Inside, outside, or half the wall?",
            ],
            ["The list of sums", "Texts and manuals differ. The Manasara itself takes vyaya from the breadth in one chapter and from the length in another.", "Which sums must pass?"],
          ]}
        />
        <p>
          The good weekdays (vara) differ a little between the texts. The Manasara names Monday, Wednesday, Thursday and Friday. The verses of
          Vishvakarma and the Narada Samhita rule out Sunday and Tuesday, for fear of fire. On Saturday the Vishvakarma passage is in two minds: some
          praise it, it says, but it brings fear of thieves. The share (amsha) is read by an astrologer. So this lesson gives a verdict on the yoni, on
          aya against vyaya, on dhana against rina, and on the Manasara&apos;s weekday.
        </p>
        <Trap
          title="a house size is simply lucky or unlucky"
          wrong={<>“Our {ftIn(houseL)} × {ftIn(houseB)} house gives {inGajas.yoni.name}, so the size is good.”</>}
          right={<>It gives {inGajas.yoni.name} in gajas and {inHastas.yoni.name} in hastas of {HASTA_IN} inches. Agree on the unit and the measuring line first.</>}
        />
        <p>
          If a size fails, try a few inches more or less before you redraw the plan. A change of 3 inches can turn a bad yoni into a good one, and the
          other way round.
        </p>
        <NudgeTable />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Turn each card, say the answer, then check it.</p>
        <RecallCards
          cards={[
            { front: "Six formulas: which sums use the length?", back: "Aya: × 8 ÷ 12. Nakshatra: × 8 ÷ 27. Measure in hastas." },
            { front: "Six formulas: yoni and vyaya use which side?", back: "Both use the breadth. Yoni: × 3 ÷ 8. Vyaya: × 9 ÷ 10." },
            { front: "What is the Telugu ఆయం sum?", back: "Length × breadth in gajas, × 9, ÷ 8. The remainder names the aayam." },
            { front: "Why can the same house give two different yonis?", back: "The unit changes the number you multiply, so the remainder changes too." },
            { front: "Why test sizes a few inches apart?", back: "A small change in length or breadth changes the leftover, so it can change the verdict." },
            { front: "Remainder 0 means there is no result. True?", back: "False. A zero remainder counts as the divisor. With ÷ 8, it counts as 8 (Kaka)." },
            { front: "All Ayadi texts give the same sums. True?", back: "False. There is no single agreed set, and some multipliers differ between printings." },
            { front: "11 × 9 gajas: what is the aayam?", back: "99 × 9 = 891. 891 ÷ 8 leaves 3: Simha (lion), a good one." },
          ]}
        />
        <Connections
          items={[
            { href: "/vastu/house-plan-maker", title: "House plan maker", why: "Draw a house on your own plot, then bring its length and breadth back here to test them." },
            { href: "/vastu/directions-and-elements", title: "Directions and elements", why: "Each good yoni is tied to a main direction." },
            { href: "/vastu/construction-sequence", title: "Order of construction", why: "Settle the size before the digging starts." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Remainder", body: "Divide, drop the whole part, keep what is left. Zero counts as the divisor." },
            { title: "Six formulas", body: "Length, breadth and perimeter in hastas. Aya must be larger than Vyaya. Odd yoni is good." },
            { title: "Area sums", body: "Work on length × breadth. Dhana should be larger than Rina. × 9 ÷ 8 names the yoni." },
            { title: "Telugu ఆయం", body: "Gajas, × 9, ÷ 8. Good: Dhwaja (1), Simha (3), Vrishabha (5), Gaja (7)." },
            { title: "Limits", body: "Fix the unit and the measuring line first. Texts differ, and inches matter." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Check yourself"
        items={[
          { level: "Easy", q: "A sum leaves a remainder of 0 after dividing by 12. What is the value?", a: "12. A zero remainder counts as the divisor." },
          { level: "Easy", q: "Which yoni numbers are good?", a: "The odd ones: 1 Dhwaja, 3 Simha, 5 Vrishabha and 7 Gaja." },
          {
            level: "Medium",
            q: `Work the Telugu ఆయం for ${GAJA_L} × ${GAJA_B} gajas.`,
            a: `${GAJA_L} × ${GAJA_B} = ${inGajas.area}. ${inGajas.area} × 9 = ${inGajas.area * 9}. Dividing by 8 leaves ${inGajas.aya}: ${inGajas.yoni.name}, which is ${verdictWord(inGajas.yoni.good)}.`,
          },
          {
            level: "Medium",
            q: `For ${MANUAL_L} × ${MANUAL_B} hastas, find dhana and rina. Which is larger?`,
            a: `Area ${manual.area}. Dhana: ${manual.area} × 8 = ${manual.area * 8}; ÷ 12 gives ${manual.dhana} (zero left counts as 12). Rina: ${manual.area} × 3 = ${manual.area * 3}; ÷ 8 leaves ${manual.rina}. Dhana is ${manual.dhanaBeatsRina ? "larger" : "not larger"}.`,
          },
          {
            level: "Medium",
            q: "Your mason says the size is good, but your relative says it is bad. What do you compare first?",
            a: "The unit (hastas or gajas, and how many inches), which line was measured (inside, outside or half the wall), and which sums each person used.",
          },
          {
            level: "Hard",
            q: "A plan you like fails one Ayadi test. What can you do without redrawing it?",
            a: "Test lengths and breadths a few inches larger and smaller, with the same unit and measuring line. Then check that the new size still fits the rooms, the setbacks and the engineer's design.",
          },
        ]}
      />

      <Callout kind="note" title="Where this comes from">
        The six formulas were checked in the Manasara (chapters 9 and 35, in P. K. Acharya&apos;s English translation). The area sums, the three
        further sums, the worked example and the 11 to 32 hasta limit were read in Sanskrit, in verses of Vishvakarma that the Vachaspatyam quotes
        under “griha”. The Narada Samhita (chapter 31) was read in Sanskrit for the names and the odd-and-even rule. The Telugu ఆయం is from one
        Telugu-language web page. The rest comes from present-day web guides and essays on Ayadi.
      </Callout>
    </>
  );
}
