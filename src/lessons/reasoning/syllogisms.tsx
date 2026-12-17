import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { EitherOrLab, PairBuilder, StatementViewer, SyllogismDrill } from "./widgets/syllogisms";

export default function Lesson() {
  return (
    <>
      <Lead>
        A syllogism gives you two or three short statements and some conclusions. You must say which conclusions follow.
        The safe method is to draw Venn diagrams. A conclusion follows only if it is true in every diagram you can draw.
      </Lead>

      <Section id="statements" title="Four statements, four pictures" eyebrow="Basics">
        <p>
          Every statement is one of four types: <b>All A are B</b>, <b>Some A are B</b>, <b>No A is B</b>, and{" "}
          <b>Some A are not B</b>. Each type is a circle picture. A cross (x) means the part has at least one member.
        </p>
        <Callout kind="definition" title="Exam rule: groups are not empty">
          In these exams, every group named in a statement has at least one member. So &quot;All cats are dogs&quot; also
          means some cats exist, and &quot;Some dogs are cats&quot; follows from it.
        </Callout>
        <StatementViewer />
        <p>
          Notice that &quot;Some&quot; fits many diagrams. That is the root of every trap: a picture you drew is only one
          of the possible pictures.
        </p>
      </Section>

      <Section id="two-statements" title="Two statements, all diagrams" eyebrow="Method">
        <p>The method has four steps:</p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>Draw the three circles and mark what the statements say. Start with the &quot;All&quot; and &quot;No&quot; statements.</li>
          <li>Add the &quot;Some&quot; statement in every place it can go.</li>
          <li>Test each conclusion in every diagram.</li>
          <li>True in all diagrams: it follows. True in some: it is only possible. True in none: it is false.</li>
        </ol>
        <PairBuilder />
        <Callout kind="tip" title="Possible is not enough">
          Many students pick a conclusion because it can be true. In a syllogism, &quot;can be true&quot; does not
          follow. Only &quot;must be true&quot; follows.
        </Callout>
        <QuickCheck
          question="Statements: All pens are books. Some books are tables. Does 'Some pens are tables' follow?"
          options={["Yes, it follows", "No, it is only possible", "No, it is false", "Cannot say"]}
          answer={1}
          explanation="The tables may touch the books that are pens, or only the books that are not pens. Both diagrams fit, so the conclusion is possible but does not follow."
        />
      </Section>

      <Section id="either-or" title="Either-or" eyebrow="Advanced">
        <p>
          Sometimes two conclusions are exact opposites, such as &quot;Some A are B&quot; and &quot;No A is B&quot;. In
          every diagram one of them is true. If neither one is true in all diagrams, the answer is{" "}
          <b>Either I or II follows</b>.
        </p>
        <EitherOrLab />
        <Callout kind="pitfall" title="When either-or is not allowed">
          Use it only for a complementary pair: Some / No on the same two groups, or All / Some-not in the same
          direction. If one of the two already follows, the answer is &quot;Only that one&quot;, not either-or.
        </Callout>
      </Section>

      <Section id="practice" title="Practice" eyebrow="Drill">
        <SyllogismDrill />
        <QuickCheck
          question="Statements: No pen is a book. All books are tables. Which conclusion follows?"
          options={["No pen is a table", "Some tables are not pens", "All tables are books", "Some pens are tables"]}
          answer={1}
          explanation="Books are inside tables and have no pens. The books are tables that are not pens, so 'Some tables are not pens' is certain. The others may fail in some diagram."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <CompareTable
          caption="Quick rules for two statements about A, B and C (always check with a diagram if unsure)"
          head={["Statement 1", "Statement 2", "Conclusion"]}
          rows={[
            ["All A are B", "All B are C", "All A are C"],
            ["All A are B", "No B is C", "No A is C"],
            ["Some A are B", "All B are C", "Some A are C"],
            ["Some A are B", "No B is C", "Some A are not C"],
            ["No A is B", "All B are C", "Some C are not A"],
            ["All A are B", "Some B are C", "No sure conclusion (only possible)"],
            ["Some A are B", "Some B are C", "No sure conclusion (only possible)"],
            ["No A is B", "No B is C", "No sure conclusion (only possible)"],
          ]}
        />
        <KeyIdeas
          items={[
            { title: "Follows only if always true", body: "Draw all diagrams. True in every one: follows. True in some: possible. True in none: false." },
            { title: "Conversions", body: "Some A are B means Some B are A. No A is B means No B is A. All A are B gives Some B are A. Some A are not B cannot be turned around." },
            { title: "Two Some statements", body: "Some + Some, Some not + anything with Some, and No + No give no sure conclusion." },
            { title: "Either-or", body: "Use it only for the pair Some / No or All / Some-not, and only when neither one already follows." },
            { title: "Read carefully", body: "Words like only, at least and all-except change the picture. Check whether the exam asks for 'follows' or 'possible'." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Statements: All pens are books. All books are tables. I. All pens are tables. II. Some tables are pens.",
            a: "Pens sit inside books and books sit inside tables, so pens sit inside tables. I follows (All + All = All). Because pens exist, some tables are pens, so II follows. Answer: Both I and II follow.",
          },
          {
            level: "Easy",
            q: "Statements: Some doctors are teachers. All teachers are farmers. I. Some doctors are farmers. II. No doctor is a farmer.",
            a: "A doctor who is a teacher is also a farmer, because all teachers are farmers. So I follows (Some + All = Some). II is the opposite of I, so it is false. Answer: Only I follows.",
          },
          {
            level: "Medium",
            q: "Statements: All roses are flowers. Some flowers are trees. I. Some roses are trees. II. No rose is a tree.",
            a: "The trees may touch the roses, or only the other flowers. Both diagrams fit. So I is possible but not sure, and II is possible but not sure. I and II are a Some / No pair, so one of them is always true. Answer: Either I or II follows.",
          },
          {
            level: "Medium",
            q: "Statements: Some pens are books. No book is a table. I. Some pens are not tables. II. Some tables are not pens.",
            a: "Take a pen that is a book. It is not a table, because no book is a table. So I follows (Some + No = Some not). For II, all tables could lie inside the pens (tables never touch books, but they may still be pens). So II is only possible. Answer: Only I follows.",
          },
          {
            level: "Hard",
            q: "Statements: All clerks are officers. No officer is a peon. I. No clerk is a peon. II. Some peons are not clerks.",
            a: "Clerks sit inside officers, and officers never touch peons, so clerks never touch peons. I follows. Peons exist and none of them is a clerk, so some peons are not clerks. II follows. Answer: Both I and II follow.",
          },
          {
            level: "Hard",
            q: "Statements: Some doctors are teachers. All farmers are teachers. Conclusion: Some doctors are farmers. Does it follow?",
            a: "Draw farmers inside teachers. The doctors that are teachers may fall in the farmers part, or in the part of teachers outside farmers. Both diagrams fit. So the conclusion is possible but does not follow. Answer: Does not follow (possible only).",
          },
        ]}
      />
    </>
  );
}
