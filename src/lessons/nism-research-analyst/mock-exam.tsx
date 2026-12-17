import Link from "next/link";
import { Callout, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { Blueprint, GuessValue, MockExam } from "./widgets/mock-exam";

const T = "/nism-research-analyst";

export default function Lesson() {
  return (
    <>
      <Lead>
        A full-length practice paper in the format of the NISM-Series-XV exam: 100 questions in two hours, 80 multiple-choice questions and then five case-lets of four
        questions each, with a quarter mark lost for every wrong answer. Each chapter gets as many questions as its syllabus marks, every paper is new, and the report at
        the end tells you which chapters to revise.
      </Lead>

      <Callout title="Practice questions, not the real question bank">
        The questions are generated from the drills in this course&apos;s 17 lessons, with fictional companies and made-up numbers. They follow the workbook&apos;s syllabus
        and the exam&apos;s format, but they are independent practice material, not NISM&apos;s questions.
      </Callout>

      <Section id="format" title="How the paper is built" eyebrow="Format">
        <p>
          The exam gives each chapter a fixed number of marks. The mock exam keeps those weights, so a paper has 15 questions on technical analysis, 12 each on financial
          analysis and valuation, and 10 on the regulations. Those four chapters carry almost half the marks between them.
        </p>
        <Blueprint />
        <p>
          The multiple-choice questions are shuffled across chapters. The case-lets come last: each one is a single data block (a company&apos;s numbers, a bid book, a
          set of prices) with four questions on it, so a slip in the first step can cost you several marks. Work the data once, carefully, and reuse it.
        </p>
      </Section>

      <Section id="guessing" title="Should you guess?" eyebrow="Strategy">
        <p>
          A wrong answer costs 0.25 of a mark and a blank costs nothing. That sounds like a reason to leave doubtful questions blank, but the arithmetic says otherwise:
          with four options, a guess is right a quarter of the time, and the average gain is still positive.
        </p>
        <GuessValue />
        <p>
          So answer every question where you can rule out even one option, and consider guessing the rest in the last minutes. Expected value is an average, though: on
          a single paper, a run of bad guesses can still cost you a few marks.
        </p>
      </Section>

      <Section id="exam" title="Sit the paper" eyebrow="Mock exam">
        <p>
          Set aside two hours, keep a calculator or spreadsheet open (the exam centre gives you Excel or LibreOffice), and work as you would on the day. Use{" "}
          <b>Mark for review</b> for questions you want to revisit; the palette on the right shows what you have answered.
        </p>
        <MockExam />
      </Section>

      <Section id="after" title="After the paper" eyebrow="Next steps">
        <KeyIdeas
          title="Using your result"
          items={[
            { title: "Read the chapter table first", body: "A chapter under 60% of its marks is where the next study hour pays most, especially if it is one of the four big chapters." },
            { title: "Review every wrong answer", body: "The solution shows the method. If the slip was a formula, redo that lesson's exam drill until it is automatic." },
            { title: "Check your blanks", body: "If many blanks were questions you could have narrowed to two options, you are leaving marks on the table." },
            { title: "Retake later", body: "Use Retake this paper after a few days to see whether the fixes stuck, then try a new paper." },
          ]}
        />
        <p className="mt-4">
          Start with the lessons on the heaviest chapters: <Link href={`${T}/technical-charts`}>technical charts</Link> and{" "}
          <Link href={`${T}/technical-indicators`}>indicators</Link>, <Link href={`${T}/financial-statements`}>financial statements</Link> and{" "}
          <Link href={`${T}/ratio-analysis`}>ratios</Link>, <Link href={`${T}/dcf-valuation`}>DCF</Link> and <Link href={`${T}/relative-valuation`}>relative valuation</Link>,
          and <Link href={`${T}/ra-regulations`}>the SEBI rules</Link>.
        </p>
      </Section>
    </>
  );
}
