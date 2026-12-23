import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DifferenceTable, LetterSeries, PatternGallery, SeriesDrill, WrongTermHunt } from "./widgets/number-letter-series";
import { LevelPractice } from "./practice/number-letter-series";

function DifferencePicture() {
  const t = (x: number, y: number, v: string, o = 1) => (
    <text x={x} y={y} textAnchor="middle" fontSize="18" fontWeight="600" fill="currentColor" opacity={o}>
      {v}
    </text>
  );
  return (
    <svg viewBox="0 0 260 130" className="h-auto w-full max-w-sm" role="img" aria-label="Series 2, 5, 10, 17, 26 with gaps 3, 5, 7, 9 and second gaps 2, 2, 2">
      {t(30, 28, "2")}
      {t(80, 28, "5")}
      {t(130, 28, "10")}
      {t(180, 28, "17")}
      {t(230, 28, "26")}
      {t(55, 66, "3", 0.75)}
      {t(105, 66, "5", 0.75)}
      {t(155, 66, "7", 0.75)}
      {t(205, 66, "9", 0.75)}
      {t(80, 104, "2", 0.55)}
      {t(130, 104, "2", 0.55)}
      {t(180, 104, "2", 0.55)}
      <rect x="62" y="86" width="136" height="26" rx="6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.6" />
      <text x="130" y="125" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.7">
        this row stops changing: that is the rule
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A series is a list of numbers or letters that follows one hidden rule. Your job is to find the rule and give the next term. In exams you get about 40 seconds
        for each question, so you need a fixed method, not guessing.
      </Lead>

      <BigIdea
        hook="Never guess a series: write the gaps, then the gaps of the gaps, until one row stops changing."
        because="A hidden rule always leaves a fingerprint in the differences. The row that stops changing is the rule, and you climb back up from it. For letters, swap each letter for its position first."
        mnemonic="EJOTY: E, J, O, T, Y are positions 5, 10, 15, 20, 25."
      >
        <DifferencePicture />
      </BigIdea>

      <Section id="differences" title="Start with the difference table" eyebrow="Basics">
        <p>
          Write the gaps between neighbours. If the gaps are all equal, you are done. If not, write the gaps of the gaps. Keep going until a row stops changing.
          Then climb back up: that is how you get the next term.
        </p>
        <StepsList
          items={[
            { title: "Write the 1st differences", body: "Subtract each term from the next one." },
            { title: "Not constant? Write the 2nd differences", body: "Do the same on the gaps. Stop when a row is constant." },
            { title: "Climb up", body: "Repeat the constant. New gap = last gap + the new cell below. Next term = last term + new gap." },
            { title: "Gaps explode instead?", body: "Check ratios: divide each term by the one before." },
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Take the series 1, 4, 9, 16, 25. The 1st gaps are 3, 5, 7, 9, which are not equal. What will the 2nd gaps be?"
          options={["All 3", "All 2", "2, 4, 6, 8 (growing)", "All 0"]}
          answer={1}
          explanation="The 2nd gaps are 2, 2, 2: every step the gap grows by exactly 2, because (n + 1)² − n² = 2n + 1. A constant 2nd row means a square pattern. Try other series in the table below."
        />
        <DifferenceTable />
        <Callout kind="tip" title="Which row tells you what?">
          Constant 1st row: add a fixed number. Constant 2nd row: a quadratic like n² + k or n² + n. Constant 3rd row: a cube pattern. Constant ratio: multiply by a fixed number.
        </Callout>
      </Section>

      <Section id="families" title="Know the common families" eyebrow="Basics">
        <p>Most exam series come from a short list. Learn the list and you will often spot the rule in 5 seconds.</p>
        <CompareTable
          head={["Family", "Example", "Clue"]}
          rows={[
            ["Add k", "7, 12, 17, 22", "Equal gaps"],
            ["Multiply by k", "3, 6, 12, 24", "Equal ratios"],
            ["×k + c", "2, 5, 11, 23", "Gaps double"],
            ["n² ± k", "5, 10, 17, 26", "Odd gaps 5, 7, 9"],
            ["n³ ± k", "0, 7, 26, 63", "Near 1, 8, 27, 64"],
            ["n² + n", "2, 6, 12, 20", "Gaps 4, 6, 8"],
            ["Primes", "2, 3, 5, 7, 11", "Uneven gaps"],
            ["Two series", "2, 50, 4, 45", "Up, down, up, down"],
            ["Fibonacci type", "1, 2, 3, 5, 8", "Sum of the last two"],
          ]}
        />
        <PatternGallery />
        <QuickCheck
          question="What comes next: 5, 9, 17, 33, ?"
          options={["49", "57", "65", "66"]}
          answer={2}
          explanation="Gaps are 4, 8, 16, so the next gap is 32. 33 + 32 = 65. (Rule: × 2 − 1.)"
        />
      </Section>

      <Section id="wrong-term" title="Find the wrong term" eyebrow="Intermediate">
        <p>
          Here the series has one number that does not fit. Find the rule from the numbers that agree, then see which one breaks it. A wrong term spoils two
          neighbouring gaps, and three gaps in the 2nd row. That is the fingerprint.
        </p>
        <WrongTermHunt />
        <Trap
          title="The first gap shows the rule"
          wrong="19, 24, 27, 30, 33. First gap is 5, so the rule is +5. Then 27 looks wrong, and 30 and 33 look wrong too."
          right="Check the last three gaps too: 3, 3, 3. The rule is +3, so the first term is the wrong one. It should be 24 − 3 = 21."
          why="One wrong term breaks the gaps next to it. When the first gap is odd, the wrong term may be the first or second number."
        />
      </Section>

      <Section id="letters" title="Letter series" eyebrow="Intermediate">
        <p>Turn every letter into its position, solve it as a number series, then turn back. Learn these landmarks:</p>
        <Formula tex={String.raw`\text{EJOTY} = 5,\ 10,\ 15,\ 20,\ 25 \qquad \text{opposite letter} = 27 - p`}>
          A is 1 and Z is 26. The mirror of the letter at position p is at position 27 − p. So A↔Z, B↔Y, C↔X.
        </Formula>
        <QuickCheck
          kind="predict"
          question="What is the mirror (opposite) letter of F? A is the mirror of Z, B of Y."
          options={["S", "T", "U", "V"]}
          answer={2}
          explanation="F is position 6. 27 − 6 = 21, and the 21st letter is U. A pair always adds to 27, so 6 + 21 = 27. The letter figure below (Groups mode) shows pairs adding to 27."
        />
        <LetterSeries />
        <Trap
          title="The mirror of position p is 26 − p"
          wrong="Mirror of F: 26 − 6 = 20, so the answer is T."
          right="Mirror of F: 27 − 6 = 21, so the answer is U. Check with A and Z: 1 + 26 = 27."
          why="A is 1, not 0. Every mirror pair adds to 27, not 26."
        />
        <Callout kind="note" title="Repeating patterns with blanks">
          In a pattern like ab_abcab_abc, look for the shortest block that repeats (here abc). Use a stretch with no blanks, such as abcab, to find the block.
        </Callout>
      </Section>

      <Section id="practice" title="Practise under time" eyebrow="Practice">
        <p>Ten mixed questions. Work out the rule on paper first. The shortcut is shown after each one.</p>
        <SeriesDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer aloud first, then check it.</p>
        <RecallCards
          cards={[
            { front: "What do you do first with any number series?", back: "Write the 1st gaps. Not constant? Write the 2nd gaps. Stop at the constant row, then climb back up." },
            { front: "The gaps double each time. Which family?", back: "×2 + c. Example: 2, 5, 11, 23 has gaps 3, 6, 12. Each term is 2 × the last + 1." },
            { front: "What does EJOTY help you remember?", back: "The letters at positions 5, 10, 15, 20, 25: E, J, O, T, Y. Count from the nearest one to find any letter." },
            { front: "Why do odd gaps 5, 7, 9 mean a square pattern?", back: "(n + 1)² − n² = 2n + 1, which is odd and grows by 2. So 5, 7, 9 is n² ± k, like 5, 10, 17, 26." },
            { front: "Why is the mirror of position p equal to 27 − p?", back: "A is 1 and Z is 26, so each pair adds to 27. F is 6, so its mirror is 27 − 6 = 21, which is U." },
            { front: "Solve: 5, 40, 8, 35, 11, 30, ?", back: "Split by place. Odd places 5, 8, 11 go +3. Even places 40, 35, 30 go −5. The 7th term is an odd place: 11 + 3 = 14." },
            { front: "Does the first gap always show the rule?", back: "No. Check the last three gaps too. In 19, 24, 27, 30, 33 the gaps are 5, 3, 3, 3. The rule is +3 and the first term should be 21." },
            { front: "Is the mirror of F equal to 26 − 6 = 20 (T)?", back: "No. Use 27 − p. 27 − 6 = 21, so F pairs with U. Check: 6 + 21 = 27." },
          ]}
        />
        <Connections
          items={[
            { href: "/reasoning/coding-decoding", title: "Coding-decoding", why: "Letter positions (A=1 to Z=26) and mirror pairs decode letter codes in the same way." },
            { href: "/reasoning/analogies-classification", title: "Analogies & classification", why: "Number and letter analogies hide the same rules: squares, cubes and plus-k jumps." },
            { href: "/quantitative-aptitude/number-system", title: "Number system", why: "Primes, squares and cubes are the building blocks of most series families." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Differences first", body: "Write 1st differences, then 2nd. Stop at the constant row, then climb back up." },
            { title: "Ratios second", body: "Gaps explode? Divide each term by the one before. Equal ratios mean multiply." },
            { title: "Quick families", body: "×k+c: gaps double. n²±k: odd gaps. n²+n: gaps 4, 6, 8. Cubes: 1, 8, 27, 64, 125." },
            { title: "Up-down jumps", body: "Split into odd places and even places. Check which series the missing place belongs to." },
            { title: "Letters", body: "A=1 to Z=26. EJOTY = 5, 10, 15, 20, 25. Mirror of p is 27 − p. Past Z, wrap to A." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Find the next term: 7, 11, 15, 19, 23, ?",
            a: "Gaps: 4, 4, 4, 4. The gap is constant, so the rule is +4. Next = 23 + 4 = 27.",
          },
          {
            level: "Easy",
            q: "What comes next: B, E, H, K, ?",
            a: "Positions: 2, 5, 8, 11. Jump = +3. Next position = 14, which is N.",
          },
          {
            level: "Medium",
            q: "Find the next term: 2, 5, 11, 23, 47, ?",
            a: "Gaps: 3, 6, 12, 24. The gaps double, so next gap = 48. Next term = 47 + 48 = 95. Rule check: 47 × 2 + 1 = 95.",
          },
          {
            level: "Medium",
            q: "Find the next term: 3, 8, 15, 24, 35, ?",
            a: "Add 1 to each: 4, 9, 16, 25, 36. These are 2², 3², 4², 5², 6². So the rule is n² − 1. Next = 7² − 1 = 48. Check with gaps: 5, 7, 9, 11, so next gap 13, and 35 + 13 = 48.",
          },
          {
            level: "Hard",
            q: "Find the next term: 5, 40, 8, 35, 11, 30, ?",
            a: "The numbers go up and down, so split by place. Odd places: 5, 8, 11 (+3). Even places: 40, 35, 30 (−5). The 7th term is an odd place, so it is 11 + 3 = 14.",
          },
          {
            level: "Hard",
            q: "One term is wrong: 2, 3, 5, 9, 17, 34, 65. Find it and correct it.",
            a: "Gaps: 1, 2, 4, 8, 17, 31. The gaps should double (1, 2, 4, 8, 16, 32). The 5th gap should be 16, not 17, so the 6th term is wrong. It should be 17 + 16 = 33, and then 33 + 32 = 65 fits. Wrong term: 34, correct: 33.",
          },
        ]}
      />
    </>
  );
}
