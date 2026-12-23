import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ApproxRace, BodmasStepper, CompareFractions, FiveAndEleven, FractionExplorer, SimplifyDrill, SquareAreaModel } from "./widgets/simplification";
import { LevelPractice } from "./practice/simplification";

function LadderPicture() {
  const rows = [
    { y: 6, t: "1  Brackets ( )", c: "#dbeafe" },
    { y: 40, t: "2  Of  (3/4 of 80)", c: "#e0f2fe" },
    { y: 74, t: "3  ÷ and ×  (left to right)", c: "#fef3c7" },
    { y: 108, t: "4  + and −  (left to right)", c: "#fde68a" },
  ];
  return (
    <svg viewBox="0 0 260 148" className="h-auto w-full max-w-sm" role="img" aria-label="A ladder with four rungs: brackets, of, division and multiplication together, addition and subtraction together">
      {rows.map((r) => (
        <g key={r.y}>
          <rect x="4" y={r.y} width="252" height="28" rx="6" fill={r.c} stroke="#94a3b8" />
          <text x="14" y={r.y + 19} fontSize="13" fill="#0f172a">{r.t}</text>
        </g>
      ))}
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Simplification questions appear in almost every exam: SSC, banking, RRB and Group papers. They are not hard. They are about speed. This lesson
        gives you the order of operations, the tricks for squares and fractions, and the art of rounding. You will not need a calculator.
      </Lead>

      <BigIdea
        hook="Do the work in rank order, and never multiply when a pattern can hand you the answer."
        because="Brackets, then of, then ÷ and ×, then + and − decide who goes first, so everyone gets the same answer. Patterns for squares, fractions and rounding replace long working with a quick look."
        mnemonic="BODMAS has 4 rungs, not 6: B, O, (D = M), (A = S). Same rung means left to right."
      >
        <LadderPicture />
      </BigIdea>

      <Section id="bodmas" title="BODMAS: the order of work" eyebrow="Basics">
        <p>
          Many mistakes in this chapter come from one thing: doing the steps in the wrong order. The rule is <b>BODMAS</b>: Brackets, Of, Division,
          Multiplication, Addition, Subtraction.
        </p>
        <StepsList
          items={[
            { title: "Brackets first", body: "Innermost first: ( ) then [ ] then { }." },
            { title: "Of", body: "\"3/4 of 80\" means 3/4 × 80, and it is done before ÷ and ×." },
            { title: "Division and Multiplication", body: "They have the same rank. Go left to right." },
            { title: "Addition and Subtraction", body: "Also the same rank. Go left to right." },
          ]}
        />
        <Trap
          title="multiplication comes before division"
          wrong="48 ÷ 6 × 2: multiply first, 6 × 2 = 12, then 48 ÷ 12 = 4."
          right="48 ÷ 6 × 2: same rank, so go left to right. 48 ÷ 6 = 8, then 8 × 2 = 16."
          why="D and M share a rung, and so do A and S. Equal rank means left to right."
        />
        <QuickCheck
          kind="predict"
          question="What is 20 − 12 ÷ 3 × 2 ?"
          options={["12", "18", "6", "8"]}
          answer={0}
          explanation="First 12 ÷ 3 = 4, then 4 × 2 = 8, then 20 − 8 = 12. Option 18 comes from doing 3 × 2 first. Step through it below."
        />
        <BodmasStepper />
      </Section>

      <Section id="squares" title="Squares without multiplying" eyebrow="Method">
        <p>
          Squares near 100 and near 50 follow a pattern. A square of side <Tex>{String.raw`n`}</Tex> is cut into a kept block, two strips and a tiny
          corner. The corner is counted twice, so it is added back. Move the slider and see the same pieces in the working.
        </p>
        <Formula
          tex={String.raw`(100 - d)^2 = (100 - 2d)\times 100 + d^2`}
          label="Base 100"
          where={[[String.raw`d`, "how far the number is below 100"]]}
        />
        <Formula
          tex={String.raw`(50 + d)^2 = (25 + d)\times 100 + d^2`}
          label="Base 50"
          where={[[String.raw`d`, "how far the number is above 50"]]}
        />
        <SquareAreaModel />
        <Trap
          title="The right part of the answer can be a single digit"
          wrong="97² = 94 | 9 = 949."
          right="97² = 94 | 09 = 9409. Here d = 3 and d² = 09, which takes two digits (for d up to 9)."
          why="The right part is the 'hundreds' column, so it needs two places."
        />
        <Callout kind="tip" title="Two more quick ones">
          <b>Ends in 5:</b> for n5, the answer is n × (n + 1) followed by 25. <b>× 11:</b> write the first digit, the sum of both digits, then the
          last digit. Carry when the sum is 10 or more.
        </Callout>
        <QuickCheck
          kind="predict"
          question="What is 65² ?"
          options={["4225", "4025", "3625", "4325"]}
          answer={0}
          explanation="6 × 7 = 42, then 25. So 4225. Try more numbers ending in 5 below."
        />
        <FiveAndEleven />
      </Section>

      <Section id="fractions" title="Fractions, decimals and percent" eyebrow="Shortcuts">
        <p>
          Learn the small table of 1/n. Then every k/n is just k times the same value. Fractions that are tidy in percent (1/8, 1/16, 1/20) end. Others
          (1/7, 1/9, 1/11, 1/12) repeat, so keep them as mixed percent like 14 2/7 %.
        </p>
        <FractionExplorer />
        <p>To compare two fractions, do not change them to decimals. Cross-multiply: the side with the bigger product has the bigger fraction.</p>
        <CompareFractions />
        <Callout kind="note" title="When to use which">
          Cross-multiplication is best for two fractions. For a list of many fractions, convert each to a percent using the table, then sort.
        </Callout>
      </Section>

      <Section id="approximation" title="Approximation: round so the error cancels" eyebrow="Exam trap">
        <p>
          In an approximation question the options are far apart. You only need to be close. Round each number to a friendly one. Then check that
          your rounding errors work against each other: round a number up on top and a number up on the bottom, and the effects cancel.
        </p>
        <ApproxRace />
        <Callout kind="tip" title="Square roots too">
          For a perfect square, look at the last digit to cut the choices (a square ending in 4 has a root ending in 2 or 8). Then see which two
          tens-squares it lies between.
        </Callout>
      </Section>

      <Section id="drill" title="Practice drill" eyebrow="Practice">
        <p>Mixed questions: BODMAS, squares, tricks, approximation, fractions and roots. Try to answer before you open the shortcut.</p>
        <SimplifyDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card. Say the answer in your head first.</p>
        <RecallCards
          cards={[
            { front: "What is the order of work in BODMAS?", back: "Brackets, Of, then ÷ and × together (left to right), then + and − together (left to right)." },
            { front: "How do you square a number near 100, like 97?", back: "(100 − d)² = (100 − 2d) | d². For 97, d = 3: 94 | 09 = 9409." },
            { front: "How do you square a number ending in 5, like 65?", back: "n5² = n × (n + 1), then write 25. For 65: 6 × 7 = 42, so 4225." },
            { front: "Why does (100 − d)² = (100 − 2d) × 100 + d² work?", back: "From the 100 × 100 square, cut two strips of 100 × d. The small d × d corner was cut twice, so add it back once: 10000 − 200d + d²." },
            { front: "Why can we round in approximation questions?", back: "The options are far apart, so being close is enough. Round so the errors cancel: up on top and up on the bottom." },
            { front: "Is 48 ÷ 6 × 2 equal to 4?", back: "No. ÷ and × share a rank, so go left to right: 48 ÷ 6 = 8, then 8 × 2 = 16." },
            { front: "Is 97² equal to 949?", back: "No. d² must take two digits: 3² = 09. So 97² = 94 | 09 = 9409." },
            { front: "Which is bigger, 7/11 or 9/14?", back: "Cross-multiply: 7 × 14 = 98 and 9 × 11 = 99. The bigger product is on the 9/14 side, so 9/14 is bigger." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/percentages", title: "Percentages", why: "The 1/n to percent table (1/8 = 12.5%) is the same table you use here." },
            { href: "/quantitative-aptitude/number-system", title: "Number system", why: "Last-digit tricks for squares and roots come from the same digit patterns." },
            { href: "/quantitative-aptitude/data-interpretation", title: "Data interpretation", why: "Table and graph questions are won by quick rounding and fraction comparison." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "BODMAS", body: "Brackets, Of, then ÷ and × together (left to right), then + and − together (left to right). 48 ÷ 6 × 2 = 16." },
            { title: "Squares near 100 and 50", body: "(100 − d)² = (100 − 2d) | d². (50 + d)² = (25 + d) | d². For d up to 9, d² takes two digits (carry if larger)." },
            { title: "Ends in 5, and × 11", body: "n5² = n(n + 1) | 25. ab × 11 = a | (a + b) | b, with carry." },
            { title: "Multiply fast", body: "× 25 = ÷ 4 then × 100. × 125 = ÷ 8 then × 1000. × 5 = ÷ 2 then × 10." },
            { title: "Fractions", body: "1/7 = 14 2/7 %, 1/8 = 12.5%, 1/9 = 11.11%, 1/11 = 9.09%, 1/12 = 8.33%, 1/16 = 6.25%. Compare a/b and c/d by a×d and c×b." },
            { title: "Approximation", body: "Round to friendly numbers so that errors cancel. Pick the nearest option. Do not do exact division." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Simplify: 72 ÷ 8 × 3 − 4 + 6",
            a: (
              <>
                Left to right for ÷ and ×: 72 ÷ 8 = 9, then 9 × 3 = 27. Now + and − left to right: 27 − 4 = 23, then 23 + 6 = <b>29</b>.
              </>
            ),
          },
          {
            level: "Easy",
            q: "Find 97².",
            a: (
              <>
                97 is 3 below 100. Left part: 97 − 3 = 94. Right part: 3² = 09. So 97² = 94|09 = <b>9409</b>.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Simplify: 3/4 of 240 − 2/5 of 150",
            a: (
              <>
                “Of” first. 3/4 of 240 = 240 ÷ 4 × 3 = 180. 2/5 of 150 = 150 ÷ 5 × 2 = 60. Then 180 − 60 = <b>120</b>.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Find 85² − 65² without writing a long multiplication.",
            a: (
              <>
                85² = 8 × 9 | 25 = 7225. 65² = 6 × 7 | 25 = 4225. Difference = <b>3000</b>. Check with (a − b)(a + b) = 20 × 150 = 3000.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Nearest value of 49.98 × 20.03 ÷ 9.97? Options: 80, 100, 125, 150.",
            a: (
              <>
                Round to 50 × 20 ÷ 10 = 1000 ÷ 10 = 100. The exact value is about 100.4, so the answer is <b>100</b>. The errors on top and bottom nearly cancel.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Which is bigger: 7/11 or 9/14?",
            a: (
              <>
                Cross-multiply: 7 × 14 = 98 and 9 × 11 = 99. The second product is bigger, so <b>9/14</b> is bigger. (Check: 0.636 and 0.643.)
              </>
            ),
          },
        ]}
      />
    </>
  );
}
