import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CircleSolver, LeftRightFigure, SeatingDrill, SeatPuzzle } from "./widgets/seating-arrangement";
import { LevelPractice } from "./practice/seating-arrangement";

function LeftHandPicture() {
  return (
    <svg viewBox="0 0 260 180" className="h-auto w-full max-w-sm" role="img" aria-label="Four people sit round a table facing the centre. The person at the top has an arrow from her seat to the next seat clockwise, marked as her left.">
      <circle cx="130" cy="90" r="36" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.5" />
      <text x="130" y="94" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.7">centre</text>
      <path d="M 142 30 A 60 60 0 0 1 190 78" fill="none" stroke="#e8590c" strokeWidth="3" />
      <polygon points="190,84 183,74 195,74" fill="#e8590c" />
      <text x="200" y="48" fontSize="12" fontWeight="700" fill="#e8590c">your left</text>
      <text x="200" y="62" fontSize="11" fill="#e8590c">= clockwise</text>
      <circle cx="130" cy="30" r="13" fill="#1971c2" />
      <text x="130" y="34" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">You</text>
      <path d="M 130 46 L 130 56" stroke="#1971c2" strokeWidth="2" />
      <circle cx="190" cy="90" r="13" fill="currentColor" opacity="0.25" />
      <circle cx="130" cy="150" r="13" fill="currentColor" opacity="0.25" />
      <circle cx="70" cy="90" r="13" fill="currentColor" opacity="0.25" />
      <text x="20" y="170" fontSize="11" fill="currentColor" opacity="0.7">All face the centre. Seen from above.</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A seating question gives you a few clues about who sits where. You must build the full picture. The clues are
        small, but one wrong turn of left and right ruins the answer. Learn the method once and these questions become
        the easiest marks in the reasoning paper.
      </Lead>

      <BigIdea
        hook="Left and right belong to the person, so first ask which way they face, then turn their hand into a direction on the page."
        because="A hand points where the body points. Turn a person around and the hand turns with them, so left and right swap."
        mnemonic="Facing the centre, your left leads clockwise. Facing outward, it swaps."
      >
        <LeftHandPicture />
      </BigIdea>

      <Section id="left-right" title="First, fix left and right" eyebrow="Basics">
        <p>
          Left and right belong to the person, not to the page. Ask one question first: which way do these people face?
        </p>
        <CompareTable
          head={["Seating", "Facing", "Left hand points", "Right hand points"]}
          rows={[
            ["Row", "North (up the page)", "West (left of the picture)", "East (right of the picture)"],
            ["Row", "South (down the page)", "East (right of the picture)", "West (left of the picture)"],
            ["Round table", "The centre", "Clockwise", "Anticlockwise"],
            ["Round table", "Outward", "Anticlockwise", "Clockwise"],
          ]}
          caption="Turn everyone around and left and right swap."
        />
        <p>Play with it below. Pick a person, count seats, then turn everyone around.</p>
        <QuickCheck
          kind="predict"
          question="Eight people sit round a table facing outward. Who is on the immediate left of the person at the top seat?"
          options={["The next seat clockwise", "The next seat anticlockwise", "The person opposite", "The top person herself"]}
          answer={1}
          explanation="Facing outward, left is anticlockwise. The immediate left is the next seat in the anticlockwise direction. Turn everyone around in the figure below and watch left and right swap."
        />
        <LeftRightFigure />
        <Trap
          title="Left is always the left side of the picture"
          wrong="Six people in a row face south. Meena sits immediately to the left of Nitin. You draw Meena on the left side of the page."
          right="Facing south, a left hand points east, the right side of the page. Meena is drawn on the right side of Nitin."
          why="Most exam rows say facing north and most tables say facing the centre. When some people face outward, mark each person separately."
        />
      </Section>

      <Section id="linear" title="A row: place people clue by clue" eyebrow="Method">
        <p>Draw empty boxes for the seats. Then work in this order. It saves time and avoids guessing.</p>
        <StepsList
          items={[
            { title: "Place the fixed clues first", body: "Clues like 'at the left end' or 'third from the right' give an exact seat." },
            { title: "Join people into blocks", body: "'A sits immediately to the left of B' means the block AB. Move the block as one piece." },
            { title: "Use the ends and the gaps", body: "'Two people sit between P and Q' means their seats differ by 3." },
            { title: "Use negative clues last", body: "'A is not next to B' only removes options. It rarely places anyone alone." },
            { title: "Check every clue again", body: "Read each clue against your final row. One broken clue means an earlier step was wrong." },
          ]}
        />
        <SeatPuzzle />
        <Callout kind="tip" title="Try this">
          On the Hard puzzle, place Farid at the left end first. Then see which seat Arun must take. Each green clue
          you turn on cuts the choices.
        </Callout>
      </Section>

      <Section id="circular" title="A round table: fix one person" eyebrow="Core">
        <p>
          A circle has no start and no end. So turn it into a line: fix one person at the top and number the seats
          clockwise. Now every clue becomes a simple count of seats.
        </p>
        <p>
          When a clue can be true in two ways, such as &quot;next to Bala&quot;, do not guess. Open two cases and carry both.
          A later clue will kill one of them. Watch it happen below.
        </p>
        <QuickCheck
          kind="predict"
          question="Six people sit round a table. You fix A at the top. A clue says &quot;B sits next to A&quot;. In how many seats can B sit?"
          options={["1 seat", "2 seats", "3 seats", "5 seats"]}
          answer={1}
          explanation="B can sit on either side of A. That is 2 seats, so you open two cases and carry both. Try it below and see a later clue kill one case."
        />
        <CircleSolver />
        <Callout kind="intuition" title="Why cases are safe">
          A case is a promise: &quot;if this is true, then these seats are filled&quot;. If a later clue breaks the promise,
          the whole case is gone. What survives is the answer. You never guess; you only test.
        </Callout>
      </Section>

      <Section id="shortcuts" title="Shortcuts and exam traps" eyebrow="Exam skills">
        <KeyIdeas
          items={[
            { title: "Row total", body: "If a person is m-th from the left and n-th from the right, the row has m + n - 1 people." },
            { title: "Between two people", body: "If seats differ by d, then d - 1 people sit between them." },
            { title: "Opposite on a circle", body: "In a table of N seats (N even), the person opposite you is N / 2 seats away." },
            { title: "Reverse relations", body: "If A is k-th to the left of B, then B is k-th to the right of A (all facing the same way)." },
          ]}
        />
        <Trap
          title="The 3rd to the right of X includes X in the count"
          wrong="In a row facing north, X is 4th from the left. You count X, 5th, 6th, and say the 3rd to the right is 6th from the left."
          right="Start counting at the next person. 5th is 1st, 6th is 2nd, 7th is 3rd. The answer is 7th from the left."
          why="X is the starting point, not a seat in the count. The same rule gives d − 1 people between seats d apart."
        />
        <p>Now practise. Each question draws a fresh row or table. Say the facing rule out loud before you answer.</p>
        <SeatingDrill />
      </Section>

      <QuickCheck
        question="Six people sit in a row facing south. Meena sits immediately to the left of Nitin. In the picture (north at the top), where is Meena?"
        options={["To the left of Nitin in the picture", "To the right of Nitin in the picture", "Above Nitin", "It cannot be known"]}
        answer={1}
        explanation="Facing south, a person's left hand points east. East is the right side of the picture. So Meena is on the right side of Nitin in the picture."
      />

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card. Say the answer out loud before you look.</p>
        <RecallCards
          cards={[
            { front: "Round table, everyone faces the centre. Which way is your left?", back: "Clockwise, seen from above. Your right is anticlockwise. Facing outward, it swaps: left is anticlockwise." },
            { front: "A row has you m-th from the left and n-th from the right. How many people?", back: "m + n − 1. You are counted in both numbers, so subtract 1 once." },
            { front: "Two seats are d apart. How many sit between? How far is the opposite seat?", back: "d − 1 people sit between. At a table of N seats (N even), the opposite seat is N ÷ 2 seats away." },
            { front: "Why fix one person first at a round table?", back: "A circle has no start. Fixing one person gives it a start, so seats become numbered places and turning the table adds no new answers." },
            { front: "Why open two cases for \"B sits next to A\"?", back: "B can be on either side of A. Guessing one side may be wrong. Carry both until a later clue breaks one case." },
            { front: "Is the left of a person always the left of the picture?", back: "No. Facing north, left is the left of the picture. Facing south, left is east, the right of the picture." },
            { front: "Does the 3rd to the right of X count X?", back: "No. Start at the next person. If X is 4th from the left, the 3rd to the right is 7th from the left." },
            { front: "Ravi is 12th from the left and 19th from the right. How many in the row?", back: "12 + 19 − 1 = 30 people." },
          ]}
        />
        <Connections
          items={[
            { href: "/reasoning/direction-sense", title: "Direction sense", why: "Left and right turns depend on which way you face, the same rule as here." },
            { href: "/reasoning/order-ranking", title: "Order and ranking", why: "m + n − 1 and the people-between count come back in every ranking row." },
            { href: "/reasoning/blood-relations", title: "Blood relations", why: "Clue by clue, you build a full picture and test cases, as with seats." },
            { href: "/reasoning/logic-puzzles", title: "Logic puzzles", why: "Opening cases and letting a later clue kill one is the main puzzle method." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            { title: "Facing decides left", body: "Row: north means left is west. South means left is east. Table: centre means left is clockwise. Outward means left is anticlockwise." },
            { title: "Order of work", body: "Fixed seat clues, then blocks, then gaps, then negative clues. Check every clue at the end." },
            { title: "Round table", body: "Fix one person, number the seats clockwise, open cases for 'next to', and let later clues kill them." },
            { title: "Counting rules", body: "Row total = m + n - 1. People between = gap - 1. Opposite = N / 2 seats away." },
            { title: "Check", body: "Read all clues against the final picture. One broken clue means go back to the last case." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "In a row, Ravi is 12th from the left end and 19th from the right end. How many people are in the row?",
            a: "Total = 12 + 19 - 1 = 30. We subtract 1 because Ravi is counted in both numbers.",
          },
          {
            level: "Easy",
            q: "Ten people stand in a row facing north. Gita is 3rd from the left end. Sita is 4th to the right of Gita. What is Sita's position from the right end?",
            a: "Facing north, right is the right side of the picture. Sita is at 3 + 4 = 7th from the left. From the right: 10 - 7 + 1 = 4th.",
          },
          {
            level: "Medium",
            q: "Eight friends A, B, C, D, E, F, G, H sit clockwise round a table. All face the centre. Who is 3rd to the left of C? Who is it if all face outward?",
            a: "Facing the centre, left is clockwise. From C go three seats clockwise: D, E, F. The answer is F. Facing outward, left is anticlockwise. From C go three seats anticlockwise: B, A, H. The answer is H.",
          },
          {
            level: "Medium",
            q: "In a row of 20 people, Anil is 7th from the left and Balu is 9th from the right. How many people sit between them?",
            a: "Balu is 20 - 9 + 1 = 12th from the left. The seats differ by 12 - 7 = 5. So 5 - 1 = 4 people sit between them.",
          },
          {
            level: "Hard",
            q: (
              <>
                Six people Ravi, Sita, Kiran, Lata, Mohan and Neha sit in a row facing north. (1) Kiran sits immediately to
                the left of Neha. (2) Neha sits immediately to the left of Ravi. (3) Exactly three people sit between Sita
                and Kiran. (4) Mohan sits at the right end. (5) Lata does not sit next to Mohan. Who sits in the middle two
                seats (3rd and 4th from the left)?
              </>
            ),
            a: (
              <StepsList
                items={[
                  { title: "Clue 4", body: "Mohan is in seat 6." },
                  { title: "Clues 1 and 2", body: "Kiran, Neha, Ravi form one block in that order: K N R." },
                  { title: "Clue 3", body: "Sita and Kiran are 4 seats apart. The block K N R can start at seat 1, 2 or 3 (seat 6 is taken). If Kiran is in seat 2, Sita must be in seat 6, which is Mohan's. If Kiran is in seat 3, Sita is in seat 7 or seat -1, which is impossible. So Kiran is in seat 1 and Sita is in seat 5." },
                  { title: "Fill the rest", body: "Seats 1, 2, 3 hold Kiran, Neha, Ravi. Seat 5 is Sita, seat 6 is Mohan. Lata gets seat 4." },
                  { title: "Clue 5 as a check", body: "Lata is in seat 4 and Mohan in seat 6, so they are not neighbours. The clue holds." },
                  { title: "Answer", body: "Row: Kiran, Neha, Ravi, Lata, Sita, Mohan. The 3rd seat is Ravi and the 4th seat is Lata." },
                ]}
              />
            ),
          },
          {
            level: "Hard",
            q: "Six people A to F sit round a table facing the centre. B is 2nd to the right of A. C sits opposite A. D sits immediately to the left of A. E sits immediately to the right of C. Who sits opposite B?",
            a: "Put A at the top, seat 1, and number the seats clockwise. Facing the centre, right is anticlockwise. B is two seats anticlockwise from A: seat 5. C is opposite A: seat 4. D is immediately to the left (clockwise) of A: seat 2. E is immediately to the right (anticlockwise) of C: seat 3. F takes seat 6. Opposite B (seat 5) is seat 2. The answer is D.",
          },
        ]}
      />
    </>
  );
}
