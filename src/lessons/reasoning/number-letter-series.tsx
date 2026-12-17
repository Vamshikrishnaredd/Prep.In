import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { DifferenceTable, LetterSeries, PatternGallery, SeriesDrill, WrongTermHunt } from "./widgets/number-letter-series";

export default function Lesson() {
  return (
    <>
      <Lead>
        A series is a list of numbers or letters that follows one hidden rule. Your job is to find the rule and give the next term. In exams you get about 40 seconds
        for each question, so you need a fixed method, not guessing.
      </Lead>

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
        <Callout kind="pitfall" title="Do not trust the first gap">
          If the first gap looks odd, the wrong term may be the first or second number. Check the rule on the last three terms too, then decide.
        </Callout>
      </Section>

      <Section id="letters" title="Letter series" eyebrow="Intermediate">
        <p>Turn every letter into its position, solve it as a number series, then turn back. Learn these landmarks:</p>
        <Formula tex={String.raw`\text{EJOTY} = 5,\ 10,\ 15,\ 20,\ 25 \qquad \text{opposite letter} = 27 - p`}>
          A is 1 and Z is 26. The mirror of the letter at position p is at position 27 − p. So A↔Z, B↔Y, C↔X.
        </Formula>
        <LetterSeries />
        <QuickCheck
          question="What is the mirror (opposite) letter of F?"
          options={["S", "T", "U", "V"]}
          answer={2}
          explanation="F is position 6. 27 − 6 = 21, and the 21st letter is U."
        />
        <Callout kind="note" title="Repeating patterns with blanks">
          In a pattern like a_bca_bc_bc, look for the shortest block that repeats (here abc). Use a stretch with no blanks to find the block.
        </Callout>
      </Section>

      <Section id="practice" title="Practise under time" eyebrow="Practice">
        <p>Ten mixed questions. Work out the rule on paper first. The shortcut is shown after each one.</p>
        <SeriesDrill />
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
