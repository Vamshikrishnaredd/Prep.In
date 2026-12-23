import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { EitherOrLab, PairBuilder, StatementViewer, SyllogismDrill } from "./widgets/syllogisms";
import { LevelPractice } from "./practice/syllogisms";

function TwoPictures() {
  return (
    <svg viewBox="0 0 260 130" className="h-auto w-full max-w-sm" role="img" aria-label="Two diagrams for the same statements. In the first, the tables circle overlaps the pens circle. In the second, it overlaps only books that are not pens.">
      <g fill="none" strokeWidth="2">
        <circle cx="65" cy="50" r="40" stroke="#2563eb" />
        <circle cx="52" cy="50" r="17" stroke="#16a34a" />
        <circle cx="80" cy="50" r="20" stroke="#dc2626" />
        <circle cx="195" cy="50" r="40" stroke="#2563eb" />
        <circle cx="178" cy="50" r="16" stroke="#16a34a" />
        <circle cx="218" cy="50" r="16" stroke="#dc2626" />
      </g>
      <g fontSize="11" fontWeight="600">
        <text x="44" y="54" fill="#16a34a">P</text>
        <text x="86" y="54" fill="#dc2626">T</text>
        <text x="62" y="102" fill="#2563eb">B</text>
        <text x="171" y="54" fill="#16a34a">P</text>
        <text x="212" y="54" fill="#dc2626">T</text>
        <text x="192" y="102" fill="#2563eb">B</text>
      </g>
      <g fontSize="11" fill="#3f3f46" textAnchor="middle">
        <text x="65" y="120">P and T meet: true</text>
        <text x="195" y="120">P and T apart: false</text>
      </g>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A syllogism gives you two or three short statements and some conclusions. You must say which conclusions follow.
        The safe method is to draw Venn diagrams. A conclusion follows only if it is true in every diagram you can draw.
      </Lead>

      <BigIdea
        hook="A conclusion follows only if it is true in EVERY diagram you can draw."
        because="Your first picture is just one of many that fit the statements. If one fitting picture breaks the conclusion, the statements never forced it."
        mnemonic="MUST follows, CAN does not. Try to break it: one broken diagram is enough."
      >
        <TwoPictures />
      </BigIdea>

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
        <QuickCheck
          kind="predict"
          question="Statements: All pens are books. Some books are tables. Does 'Some pens are tables' follow?"
          options={["Yes, it follows", "No, it is only possible", "No, it is false", "Cannot say"]}
          answer={1}
          explanation="The tables may touch the books that are pens, or only the books that are not pens. Both diagrams fit, so the conclusion is possible but does not follow. The figure below shows both diagrams."
        />
        <PairBuilder />
        <Trap
          title="If a conclusion can be true in my diagram, it follows"
          wrong="All pens are books. Some books are tables. I draw the tables touching the pens, so I pick 'Some pens are tables'."
          right="Redraw with the tables touching only the books that are not pens. Now no pen is a table. It fails in one diagram, so it does not follow."
          why="Only 'must be true' follows. 'Can be true' is not enough."
        />
      </Section>

      <Section id="either-or" title="Either-or" eyebrow="Advanced">
        <p>
          Sometimes two conclusions are exact opposites, such as &quot;Some A are B&quot; and &quot;No A is B&quot;. In
          every diagram one of them is true. If neither one is true in all diagrams, the answer is{" "}
          <b>Either I or II follows</b>.
        </p>
        <QuickCheck
          kind="predict"
          question="Statement: Some cats are dogs. I. All cats are dogs. II. Some cats are not dogs. What is the answer?"
          options={["Only I follows", "Only II follows", "Either I or II follows", "Both I and II follow"]}
          answer={2}
          explanation="Either the cats sit fully inside the dogs (I is true) or some cats stick out (II is true). One of the two is true in every diagram, but neither is true in all of them. Try it in the figure below."
        />
        <EitherOrLab />
        <Trap
          title="Any two opposite-sounding conclusions make an either-or"
          wrong="Some pens are books. I. All pens are books. II. No pen is a book. They sound opposite, so I answer 'Either I or II'."
          right="All and No are not a complementary pair: both can be false. Here II is false (some pens are books) and I is only possible, so the answer is 'Neither follows'."
          why="Either-or needs Some / No on the same two groups, or All / Some-not. If one of the pair already follows, the answer is 'Only that one'."
        />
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

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card and say the answer aloud before you look.</p>
        <RecallCards
          cards={[
            { front: "When does a conclusion follow?", back: "Only if it is true in every diagram you can draw. True in some = only possible. True in none = false." },
            { front: "All A are B and All B are C. What follows?", back: "All A are C, and also Some C are A (groups are not empty)." },
            { front: "Some A are B and No B is C. What follows?", back: "Some A are not C. The A that are B cannot be C." },
            { front: "Why does All A are B give Some B are A?", back: "Exam rule: A has at least one member, and each of them is in B. So at least one B is an A." },
            { front: "Why is 'can be true' not enough?", back: "A conclusion must hold in every diagram. One fitting diagram that breaks it means the statements never forced it." },
            { front: "Does Some A are B mean Some A are not B?", back: "No. A may sit fully inside B. Neither one is certain, so do not read a hidden 'not' into Some." },
            { front: "Some A are B and Some B are C. Does Some A are C follow?", back: "No. The two Somes can touch different parts of B. It is only possible. Some + Some gives nothing sure." },
            { front: "When is 'Either I or II follows' allowed?", back: "Only for Some / No on the same two groups, or All / Some-not, and only when neither one follows alone." },
          ]}
        />
        <Connections
          items={[
            { href: "/reasoning/venn-diagrams", title: "Venn diagrams", why: "Same circles: draw every overlap that fits, then test." },
            { href: "/reasoning/logic-puzzles", title: "Logic puzzles", why: "Same habit: try to break your answer before you trust it." },
            { href: "/reasoning/data-sufficiency", title: "Data sufficiency", why: "Again you ask whether the facts force one answer in every case." },
          ]}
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
