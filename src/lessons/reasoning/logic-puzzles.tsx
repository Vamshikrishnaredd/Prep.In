import { Callout, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { CaseSplit, FloorDrill, FloorSolver, GridPuzzle, SolvedTable, WeekScheduler } from "./widgets/logic-puzzles";

export default function Lesson() {
  return (
    <>
      <Lead>
        A puzzle gives you a few people, a few places or days, and some clues. Each clue removes some choices. You keep removing
        until one answer is left. This lesson shows a method that works every time: list the choices, use the sure clues first,
        split into cases only when you must, and cross out as you go.
      </Lead>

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
        <FloorSolver />
        <Callout kind="pitfall" title="Words that trap">
          <b>Above</b> only means a higher floor. It may be one floor higher or three. <b>Immediately above</b> means exactly one floor
          higher. <b>Between</b> means somewhere in the middle, not necessarily next to them. Read these words slowly.
        </Callout>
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
