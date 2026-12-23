import { Callout, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CaseSplit, FloorDrill, FloorSolver, GridPuzzle, SolvedTable, WeekScheduler } from "./widgets/logic-puzzles";
import { LevelPractice } from "./practice/logic-puzzles";

function GridPicture() {
  const cols = [100, 140, 180];
  const rows = [28, 64, 100];
  const names = ["Asha", "Bala", "Chitra"];
  const marks = [
    ["×", "×", "✓"],
    ["", "", "×"],
    ["", "", "×"],
  ];
  return (
    <svg viewBox="0 0 240 150" className="h-auto w-full max-w-sm" role="img" aria-label="A grid of three people and three floors. Asha is on the top clue, so floor 3 is ticked for Asha and crossed for everyone else.">
      {cols.map((x, i) => (
        <text key={`c${i}`} x={x + 20} y={18} textAnchor="middle" fontSize="12" fill="currentColor">{`Floor ${i + 1}`}</text>
      ))}
      {rows.map((y, r) => (
        <g key={`r${r}`}>
          <text x={92} y={y + 22} textAnchor="end" fontSize="12" fill="currentColor">{names[r]}</text>
          {cols.map((x, c) => (
            <g key={`${r}${c}`}>
              <rect x={x} y={y} width={40} height={36} fill="none" stroke="currentColor" strokeOpacity={0.4} />
              <text x={x + 20} y={y + 24} textAnchor="middle" fontSize="18" fill="currentColor" fillOpacity={marks[r][c] === "✓" ? 1 : 0.5}>{marks[r][c]}</text>
            </g>
          ))}
        </g>
      ))}
      <text x={120} y={146} textAnchor="middle" fontSize="11" fill="currentColor">Clue: Asha is on the top floor</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A puzzle gives you a few people, a few places or days, and some clues. Each clue removes some choices. You keep removing
        until one answer is left. This lesson shows a method that works every time: list the choices, use the sure clues first,
        split into cases only when you must, and cross out as you go.
      </Lead>

      <BigIdea
        hook="Draw the grid, place the sure clues first, then let every clue cross out cells until one is left."
        because="Each person has exactly one floor and each floor has exactly one person. So every cross shrinks the choices, and a lone cell must be true."
        mnemonic="Fix it, pair it, float it: fixed clues first, linked pairs next, loose words (above, below) last."
      >
        <GridPicture />
      </BigIdea>

      <Section id="floors" title="Floor puzzles: cut the choices" eyebrow="Basics">
        <p>
          In a floor puzzle, each person lives on a different floor. Think of a grid. Rows are people. Columns are floors. At the start
          every cell is possible. Each clue puts a cross in some cells. When a person has only one cell left, tick it. Then cross that
          floor for everyone else.
        </p>
        <p>
          Press <b>Add next clue</b> below and watch two things: the number of full arrangements that are still possible, and the cells
          that turn into ticks or crosses.
        </p>
        <QuickCheck
          kind="predict"
          question="Asha, Bala and Chitra live on floors 1, 2 and 3, one each. The only clue: Asha lives above Bala. How many arrangements are still possible?"
          options={["2", "3", "4", "6"]}
          answer={1}
          explanation="Without the clue there are 6 arrangements. Asha above Bala keeps exactly half: (Asha, Bala) on floors (2,1), (3,1) or (3,2), and Chitra takes the left-over floor. That is 3. One clue cut the count in half; the figure below shows the count shrink clue by clue."
        />
        <FloorSolver />
        <Trap
          title="Above means the floor just above"
          wrong="Gita lives above Hari, Hari is on 2, so Gita is on 3. Done. (Floors 4 and 5 are never checked.)"
          right="Above means any higher floor. With Hari on 2, Gita can be on 3, 4 or 5. Only immediately above means exactly 3."
          why="Exams use this gap to make a second-best option look right. Between also does not mean next to."
        />
      </Section>

      <Section id="order" title="Which clue to use first" eyebrow="Method">
        <StepsList
          items={[
            { title: "Start with fixed facts", body: "Top floor, bottom floor, an exact floor. These place a person at once." },
            { title: "Then even and odd, not on top, not on bottom", body: "They cross out many cells quickly." },
            { title: "Then linked pairs", body: "Immediately above or below. Treat the pair as one block of two floors and slide it up and down." },
            { title: "Last, loose comparisons", body: "Above, below, between. They only settle the order, so use them after the others have shrunk the grid." },
          ]}
        />
        <Callout kind="tip" title="Do not read the clues in the order given">
          The first clue in the question is often the weakest. Scan all clues, pick the sure ones, and start there.
        </Callout>
      </Section>

      <Section id="cases" title="When no clue is sure: split into cases" eyebrow="Method">
        <p>
          Sometimes a clue gives two choices, like &quot;Asha lives on an even floor&quot;. Do not guess. Write two columns, one for
          each choice. Follow both. When a later clue breaks a column, cross the whole column out. Exams reward this habit because it
          never loses a possible answer.
        </p>
        <CaseSplit />
        <Trap
          title="Pick one case and carry on, it will probably work"
          wrong="Ravi is on an odd floor (1, 3 or 5). Try 3, carry on, get an answer, and stop. The cases 1 and 5 were never tested."
          right="Write three columns: 1, 3, 5. Follow each one. Cross out a column when a later clue breaks it. Whatever survives is the answer."
          why="A wrong guess spoils every later step, and a lucky guess can hide a second case that also fits."
        />
        <QuickCheck
          question="A puzzle has 5 floors. Clue 1 says: Ravi lives on an odd floor. How many cases do you write?"
          options={["2 (floors 1 and 5)", "3 (floors 1, 3 and 5)", "5", "Only 1"]}
          answer={1}
          explanation="Odd floors among 1 to 5 are 1, 3 and 5. That is three cases. Later clues will cross some of them out."
        />
      </Section>

      <Section id="grids" title="Two things at once: person, day, subject" eyebrow="Advanced">
        <p>
          Some puzzles link three lists: who, which day, which subject. Draw three small grids: person and day, person and subject,
          subject and day. Tick a cell for &quot;yes&quot; and cross it for &quot;no&quot;. The golden rule: when a row or column has a
          tick, cross everything else in that row and column. When a row or column has only one blank cell left, that cell must be a tick.
        </p>
        <GridPuzzle />
        <Callout kind="intuition" title="Why three grids?">
          The third grid lets you join facts. If Bala is on Monday (grid 1) and History is on Monday (grid 3), then Bala has History
          (grid 2).
        </Callout>
      </Section>

      <Section id="schedule" title="Scheduling a week" eyebrow="Advanced">
        <p>
          Scheduling puzzles put lectures or meetings on days. Read the phrases carefully:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li><b>Immediately after:</b> the very next day. Treat the two as a block.</li>
          <li><b>Not on consecutive days:</b> there must be at least one day between them.</li>
          <li><b>Only one day between:</b> the days differ by exactly 2.</li>
          <li><b>Before / after:</b> any earlier or later day, not necessarily next to it.</li>
        </ul>
        <WeekScheduler />
        <QuickCheck
          question="Maths is on Tuesday. Science is on a day with exactly one day between it and Maths. Science can be on:"
          options={["Monday or Wednesday", "Thursday only", "Sunday or Thursday", "Friday"]}
          answer={1}
          explanation="One day between means the days differ by 2. Tuesday plus 2 is Thursday. Tuesday minus 2 would fall before Monday, which is outside the week. So only Thursday works. Always check the edges of the week."
        />
      </Section>

      <Section id="practice" title="Practice: random puzzles" eyebrow="Practice">
        <p>
          The drill builds a new puzzle each time. A computer checks that exactly one arrangement is left, and removes any clue that is
          not needed. Work on paper with the grid.
        </p>
        <FloorDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card in your head first, then check. Say the grid, the order of clues and the two traps out loud.</p>
        <RecallCards
          cards={[
            { front: "What is the first step in any puzzle?", back: "Draw the grid: people as rows, floors or days as columns. Then place the fixed clues (exact floor, top, bottom)." },
            { front: "In what order do you use clues?", back: "Fixed facts, then even/odd/not top/not bottom, then linked pairs (immediately), then loose ones (above, below, between)." },
            { front: "Two lectures have exactly one day between them. What is the gap?", back: "The two days differ by exactly 2, like Monday and Wednesday. Check the edges of the week: Monday and the last day have a partner on one side only." },
            { front: "Why tick one cell and cross out its row and column?", back: "One person has one floor and one floor has one person. A tick uses up both, so nothing else in that row or column can be true." },
            { front: "Why write cases in columns instead of guessing one?", back: "A wrong guess spoils every later step, and a lucky guess can hide a second case that also fits. Columns lose no possibility." },
            { front: "Gita lives above Hari. Is she on the next floor up?", back: "No. Above means any higher floor. Only immediately above (or just above) means exactly one floor higher." },
            { front: "Is 'not on consecutive days' the same as 'one day between'?", back: "No. Not consecutive means a gap of 2 days or more. One day between means a gap of exactly 2." },
            { front: "Ravi lives on an odd floor of a 6-floor building. How many cases?", back: "Three: floors 1, 3 and 5. Floors 2, 4 and 6 are even. Write one column for each case." },
          ]}
        />
        <Connections
          items={[
            { href: "/reasoning/order-ranking", title: "Order & ranking", why: "Above, below and between are the same loose clues. A line of positions is a one-row grid." },
            { href: "/reasoning/seating-arrangement", title: "Seating arrangement", why: "Seats play the role of floors. Fix the sure clues, then cut cases." },
            { href: "/reasoning/data-sufficiency", title: "Data sufficiency", why: "You ask whether the clues leave exactly one answer, the same test that ends every puzzle." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Grid first", body: "Rows are people, columns are floors or days. Tick when sure, cross when impossible. Ticking one cell crosses its row and column." },
            { title: "Sure clues first", body: "Exact floor, top, bottom, even, odd. Then linked pairs (immediately). Then above, below, between." },
            { title: "Cases in columns", body: "If a clue gives two or three choices, write one column for each. Cross a column out when a later clue breaks it." },
            { title: "Scheduling words", body: "Immediately after = +1 day. Not consecutive = gap of at least 1. One day between = difference of 2. Check the edges of the week." },
            { title: "Check at the end", body: "Read every clue once more against your final grid. One slip in an early step spoils everything after it." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style puzzles"
        items={[
          {
            level: "Easy",
            q: "Ravi, Sita, Tara, Uma and Vijay live on floors 1 to 5, one per floor. (1) Sita lives on floor 5. (2) Ravi lives immediately below Tara. (3) Uma lives below Ravi. (4) Vijay lives above Tara. Who lives on floor 3?",
            a: (
              <>
                <p>Sita is on 5. Ravi, Tara, Uma and Vijay share floors 1 to 4. Ravi is just below Tara, and Uma is below Ravi, so Ravi is not on 1.</p>
                <p>If Ravi is on 3 and Tara on 4, Vijay must be above Tara, but only floor 5 is above, and it is taken. So Ravi is on 2 and Tara on 3. Uma is on 1 and Vijay is on 4. <b>Answer: Tara.</b></p>
                <SolvedTable head={["Floor", "Person"]} rows={[["5", "Sita"], ["4", "Vijay"], ["3", "Tara"], ["2", "Ravi"], ["1", "Uma"]]} />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Mohan, Neha, Omkar, Padma, Qasim and Rekha live on floors 1 to 6. (1) Omkar lives on the top floor. (2) Neha lives on the bottom floor. (3) Rekha lives immediately above Padma. (4) Qasim lives above Mohan. (5) Padma lives on an even floor. (6) Rekha does not live on floor 5. Which floor does Qasim live on?",
            a: (
              <>
                <p>Omkar is on 6 and Neha on 1. Padma is even, so floor 2 or 4 (6 is taken). Rekha is just above her: 3 or 5. Clue 6 removes 5, so Padma is on 2 and Rekha on 3.</p>
                <p>Mohan and Qasim share floors 4 and 5. Qasim is above Mohan, so Qasim is on 5. <b>Answer: floor 5.</b></p>
                <SolvedTable head={["Floor", "Person"]} rows={[["6", "Omkar"], ["5", "Qasim"], ["4", "Mohan"], ["3", "Rekha"], ["2", "Padma"], ["1", "Neha"]]} />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Kavya, Lokesh and Manju are from Hyderabad, Warangal and Nizamabad, one each. They are a teacher, a clerk and a nurse, one each. (1) Kavya is not from Hyderabad. (2) The clerk is from Warangal. (3) Lokesh is the teacher. (4) Manju is not from Nizamabad. (5) Lokesh is not from Nizamabad. Who is the nurse and where is the nurse from?",
            a: (
              <>
                <p>Lokesh is the teacher, so Kavya and Manju are the clerk and the nurse. Split into two cases.</p>
                <p><b>Case A:</b> Kavya is the clerk (Warangal), Manju is the nurse. Manju is not from Nizamabad and Warangal is taken, so Manju is from Hyderabad. Lokesh gets Nizamabad. Clue 5 says no. Case A is dead.</p>
                <p><b>Case B:</b> Manju is the clerk (Warangal), Kavya is the nurse. Kavya is not from Hyderabad, so she is from Nizamabad. Lokesh gets Hyderabad. All clues hold. <b>Answer: Kavya, from Nizamabad.</b></p>
                <SolvedTable head={["Person", "City", "Job"]} rows={[["Kavya", "Nizamabad", "Nurse"], ["Lokesh", "Hyderabad", "Teacher"], ["Manju", "Warangal", "Clerk"]]} />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Maths, English, Physics, Chemistry and Biology are taught on five different days from Monday to Sunday. (1) Physics is immediately after English. (2) Exactly one day is between Maths and English. (3) Chemistry and Biology are not on consecutive days. (4) Biology is on Sunday. (5) Maths is on Monday. (6) Chemistry is before Physics. On which day is Chemistry?",
            a: (
              <>
                <p>Maths is on Monday and one day lies between Maths and English, so English is on Wednesday (Monday minus 2 does not exist). Physics is immediately after, so Thursday.</p>
                <p>Chemistry is before Physics (before Thursday) and Monday and Wednesday are taken, so Chemistry is Tuesday. Check clue 3: Tuesday and Sunday are far apart. Good. <b>Answer: Tuesday.</b></p>
                <SolvedTable head={["Day", "Lecture"]} rows={[["Mon", "Maths"], ["Tue", "Chemistry"], ["Wed", "English"], ["Thu", "Physics"], ["Fri", "free"], ["Sat", "free"], ["Sun", "Biology"]]} />
              </>
            ),
          },
          {
            level: "Easy",
            q: "A clue says: Gita lives above Hari. Does this mean Gita lives on the floor just above Hari?",
            a: "No. Above only says Gita is higher. She can be one floor above or several. The words immediately above (or just above, or next above) mean exactly one floor. Exams use this difference to make the second-best answer look right.",
          },
          {
            level: "Hard",
            q: "Why is it risky to guess one case early and carry on?",
            a: "If the guess is wrong, every step after it is wrong, and you may only notice at the end. If it happens to work, you may miss the second case that also works, and pick the wrong answer when the puzzle asks a question that depends on the case. Writing both cases side by side costs a little space and removes both risks.",
          },
        ]}
      />
    </>
  );
}
