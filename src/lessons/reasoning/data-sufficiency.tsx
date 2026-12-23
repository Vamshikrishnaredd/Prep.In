import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DataSufficiencyDrill, FlowWidget, PossibilityWidget, ReasoningDsWidget, TrapsWidget } from "./widgets/data-sufficiency";
import { LevelPractice } from "./practice/data-sufficiency";

function EnoughPicture() {
  return (
    <svg viewBox="0 0 260 90" className="h-auto w-full max-w-sm" role="img" aria-label="Three steps in order: I alone, II alone, then both together">
      <g fontSize="12" textAnchor="middle" fill="currentColor">
        <rect x="4" y="22" width="68" height="44" rx="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="38" y="49">I alone</text>
        <rect x="96" y="22" width="68" height="44" rx="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="130" y="49">II alone</text>
        <rect x="188" y="22" width="68" height="44" rx="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="222" y="49">Together</text>
        <path d="M74 44 H94 M166 44 H186" stroke="currentColor" strokeWidth="2" />
        <text x="130" y="84">one answer = enough</text>
      </g>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A data sufficiency question does not ask you to find the answer. It asks: <b>do the statements give enough
        information to find one?</b> You often stop halfway, and that saves time. This lesson gives you a way to decide
        quickly and without mistakes.
      </Lead>

      <BigIdea
        hook="You are asked WHETHER the question can be answered, not WHAT the answer is: one definite answer, even a firm No, means enough."
        because="Enough means the statements leave exactly one possible answer. They do not leave a guess, and you never have to calculate it."
        mnemonic="Test in the order: I alone, II alone, then together."
      >
        <EnoughPicture />
      </BigIdea>

      <Section id="five-options" title="The question and the five options" eyebrow="Basics">
        <p>
          Every question has a <b>question</b> and two <b>statements</b>, I and II. You test each statement on its own,
          then both together. The answer is one of five options. This lesson uses the common Indian exam order:
        </p>
        <CompareTable
          head={["Option", "Meaning"]}
          rows={[
            ["A", "I alone is enough. II alone is not."],
            ["B", "II alone is enough. I alone is not."],
            ["C", "Either I alone or II alone is enough."],
            ["D", "Both together are needed. Neither alone is enough."],
            ["E", "Even both together are not enough."],
          ]}
          caption="Always read the option list in your paper. Some papers shuffle the letters. The tests below stay the same."
        />
        <Callout kind="tip" title="Never start with both">
          First test I alone. Then test II alone. Only if neither works, test them together. This order never fails.
        </Callout>
        <FlowWidget />
        <p>
          &ldquo;Enough&rdquo; does <b>not</b> mean &ldquo;I can solve it fast&rdquo;. It means one single answer is
          possible. You do not need to find that answer in the exam, only to know that it exists and is unique.
        </p>
      </Section>

      <Section id="possibility-sets" title="Think in possibility sets" eyebrow="Method">
        <p>
          Before any statement, many cases are possible: any age, any rank, any place. Each statement <b>removes</b> the
          cases that break it. What is left is the <b>possibility set</b>.
        </p>
        <StepsList
          items={[
            { title: "List the cases", body: "Picture all values the unknown could take." },
            { title: "Cross out with I", body: "Keep only the cases where statement I is true." },
            { title: "Cross out with II", body: "Do the same, starting again from all cases." },
            { title: "Cross out with both", body: "Keep the cases that pass both statements." },
          ]}
        />
        <QuickCheck
          kind="predict"
          question={
            <>
              Is n odd? <b>I.</b> n is a multiple of 4. <b>II.</b> n is between 1 and 10.
            </>
          }
          options={[
            "I alone is enough, II is not",
            "II alone is enough, I is not",
            "Either alone is enough",
            "Both together are needed",
            "Even both are not enough",
          ]}
          answer={0}
          explanation="Every multiple of 4 is even, so I always says No. A sure No is enough. II allows 3 (odd) and 4 (even), so it is not enough. Answer A. Cross out cases in the figure below and see it."
        />
        <PossibilityWidget />
        <Callout kind="definition" title="When is a set enough?">
          For a &ldquo;find the value&rdquo; question, exactly one value is left. For an &ldquo;is it true?&rdquo;
          question, the set can have many cases, but they must all give <b>Yes</b> or all give <b>No</b>.
        </Callout>
      </Section>

      <Section id="reasoning-ds" title="Data sufficiency in reasoning topics" eyebrow="Applying it">
        <p>
          The same idea works for blood relations, directions and ranking. Draw what each statement tells you. The
          picture from one statement is usually <b>incomplete</b>: some places stay open. If an open place can change
          the answer, that statement is not enough.
        </p>
        <ReasoningDsWidget />
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <b>Blood relation:</b> each statement narrows generation, side of the family, or gender.
          </li>
          <li>
            <b>Direction:</b> an unknown length is a whole line of possible end points, not one point.
          </li>
          <li>
            <b>Ranking:</b> statements give &ldquo;taller than&rdquo; arrows. Only a complete chain fixes the top or the
            bottom.
          </li>
        </ul>
      </Section>

      <Section id="traps" title="Traps and practice" eyebrow="Exam traps">
        <p>These mistakes cost most marks in this chapter.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <b>Same line.</b> Two equations that are multiples of each other are one fact, not two.
          </li>
          <li>
            <b>Square gives two signs.</b> x² = 9 means x = 3 or x = −3. Odd powers (x³ = 27) give one value.
          </li>
          <li>
            <b>Do not use outside facts</b> except common knowledge (a week has 7 days) that the question assumes.
          </li>
        </ul>
        <QuickCheck
          kind="predict"
          question={
            <>
              What is x? <b>I.</b> x + y = 10. <b>II.</b> 3x + 3y = 30.
            </>
          }
          options={[
            "I alone is enough",
            "II alone is enough",
            "Either alone is enough",
            "Both together are needed",
            "Even both are not enough",
          ]}
          answer={4}
          explanation="Divide II by 3 and you get x + y = 10, the same line as I. Two equations, but only one fact. Many pairs fit, such as (4, 6) and (5, 5). Answer E. Try the figure below."
        />
        <TrapsWidget />
        <Trap
          title="If a statement always gives No, it tells me nothing"
          wrong="Is n a multiple of 3? I. n is a prime greater than 3. I never get a Yes, so I choose E (not enough)."
          right="No prime above 3 is a multiple of 3. The answer is always No, one definite answer. I alone is enough."
          why="Enough means one answer, not a Yes."
        />
        <Trap
          title="I should use II to help when I alone looks fine"
          wrong="Is n even? I. n is a multiple of 6. II. n is between 10 and 20. I use both and pick D (both needed)."
          right="Every multiple of 6 is even, so I alone always says Yes. II is not needed. Answer A."
          why="Mixing statements early turns A into D."
        />
        <p>Now practise. Each question is checked by trying every case, so the key is always correct.</p>
        <DataSufficiencyDrill />
        <QuickCheck
          question={
            <>
              What is x? <b>I.</b> x² = 49. <b>II.</b> x &gt; 0.
            </>
          }
          options={[
            "I alone is enough",
            "II alone is enough",
            "Either alone is enough",
            "Both together are needed",
            "Even both are not enough",
          ]}
          answer={3}
          explanation="I gives x = 7 or x = −7. II alone gives any positive number. Together x = 7, so both are needed (D)."
        />
        <QuickCheck
          question={
            <>
              Is n even? <b>I.</b> n is a multiple of 6. <b>II.</b> n is between 10 and 20.
            </>
          }
          options={[
            "I alone is enough, II is not",
            "II alone is enough, I is not",
            "Either alone is enough",
            "Both together are needed",
            "Even both are not enough",
          ]}
          answer={0}
          explanation="Every multiple of 6 is even, so I always says Yes. II allows 11 and 12, so Yes and No both happen. Answer A."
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
            { front: "In what order do you test the statements?", back: "I alone, then II alone, then both together. Never start with both." },
            { front: "What do options C and E mean?", back: "C: either I alone or II alone is enough. E: even both together are not enough." },
            { front: "What does 'enough' mean?", back: "Exactly one answer. Value question: one value left. Yes/no question: all cases Yes or all cases No." },
            { front: "Why is a sure No enough?", back: "Because 'always No' is one definite answer. Enough means one answer, not a Yes." },
            { front: "Why do x² = 49 and x³ = 343 differ?", back: "The square gives two signs: x = 7 or −7. The cube gives one value: x = 7, because (−7)³ = −343." },
            { front: "x + y = 12 and 3x + 3y = 36 are two equations, so x is fixed?", back: "No. They are the same line, so one fact. Many pairs fit, e.g. (5, 7) and (6, 6). Not enough: E." },
            { front: "I alone is enough. May I use II to help?", back: "No. Using II early turns A into D. Judge each statement alone first." },
            { front: "5 pens + 2 notebooks = ₹70 (I). Notebook = ₹15 (II). Pen price?", back: "Alone, neither works. Together: 5p + 30 = 70, so p = ₹8. Both are needed: option D." },
          ]}
        />
        <Connections
          items={[
            { href: "/reasoning/blood-relations", title: "Blood relations", why: "Each statement draws part of a family tree. Open places mean not enough." },
            { href: "/reasoning/direction-sense", title: "Direction sense", why: "An unknown length is a whole line of end points, not one point." },
            { href: "/reasoning/order-ranking", title: "Order and ranking", why: "Only a complete chain of 'taller than' fixes the top or bottom." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Order of tests", body: "I alone, then II alone, then both. A: only I. B: only II. C: either. D: both needed. E: not even both." },
            { title: "Enough = one answer", body: "Value question: one value left. Yes/no question: all cases Yes or all cases No." },
            { title: "A sure No counts", body: "Do not wait for a Yes. A definite No is also sufficient." },
            { title: "Same line, ± signs", body: "Equations that are multiples give one fact. x² = k gives two values; x³ = k gives one." },
            { title: "Pictures for reasoning", body: "Draw only what each statement says. Open places that change the answer mean not enough." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "What is the price p of one pen? I. 5 pens and 2 notebooks cost ₹70. II. One notebook costs ₹15.",
            a: "I alone: two unknowns, p and n, so many pairs fit. II alone: gives n = 15 but nothing about p. Together: 5p + 2 × 15 = 70, so 5p = 40 and p = ₹8. Both are needed: option D.",
          },
          {
            level: "Easy",
            q: "Is the number n even? I. n is a prime number greater than 2. II. n leaves a remainder of 3 when divided by 4.",
            a: "I: every prime above 2 is odd, so the answer is a sure No. A sure No is enough. II: n = 4k + 3 is always odd, so again a sure No. Also enough. Either alone works: option C. (Both statements can be true at once, for example n = 7, as they always are in real exam questions.)",
          },
          {
            level: "Medium",
            q: "All places are on one east-west road. Does Deepa live east of the school? I. Deepa's house is 4 km west of the market. II. The school is 6 km west of the market.",
            a: "Call the market 0, east positive. I: Deepa is at −4, but the school is unknown. II: the school is at −6, but Deepa is unknown. Together: −4 is east of −6, so the answer is Yes. Option D.",
          },
          {
            level: "Medium",
            q: "In a row of students, what is Sunita's position from the left? I. Sunita is 7th from the right. II. There are 25 students in the row.",
            a: "I alone: the row length is unknown. II alone: Sunita's place is unknown. Together: position from left = 25 − 7 + 1 = 19. Option D.",
          },
          {
            level: "Hard",
            q: "What is x? I. x + y = 12. II. 3x + 3y = 36.",
            a: "Divide II by 3: x + y = 12. It is the same line as I, so it adds no new fact. Many pairs (x, y) fit, for example (5, 7) and (6, 6). Even together the value of x is not fixed. Option E.",
          },
          {
            level: "Hard",
            q: "What is x? I. x² = 49. II. x³ = 343.",
            a: "I: x = 7 or x = −7, so two values. Not enough. II: only 7 has a cube of 343 (−7 gives −343), so x = 7. Enough. Only II alone works: option B.",
          },
        ]}
      />
    </>
  );
}
