import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { HeightLadder, OrderRankingDrill, PassFail, RankBothEnds, TwoInRow } from "./widgets/order-ranking";
import { LevelPractice } from "./practice/order-ranking";

function TwiceCounted() {
  const boxes = [0, 1, 2, 3, 4, 5, 6];
  return (
    <svg viewBox="0 0 260 110" className="h-auto w-full max-w-sm" role="img" aria-label="A row of 7 people. The third person is 3rd from the left and 5th from the right, so that person is counted twice: 3 + 5 = 8, minus 1 gives 7.">
      {boxes.map((i) => (
        <rect key={i} x={10 + i * 34} y={10} width={28} height={28} rx={6} fill={i === 2 ? "#f59e0b" : "#e4e4e7"} stroke={i === 2 ? "#b45309" : "#a1a1aa"} />
      ))}
      <text x={92} y={29} textAnchor="middle" fontSize={11} fontWeight={700} fill="#451a03">you</text>
      <path d="M10 48 H106" stroke="#2563eb" strokeWidth={3} />
      <text x={10} y={64} fontSize={11} fill="#1d4ed8">3rd from left</text>
      <path d="M78 76 H242" stroke="#059669" strokeWidth={3} />
      <text x={242} y={92} textAnchor="end" fontSize={11} fill="#047857">5th from right</text>
      <text x={130} y={107} textAnchor="middle" fontSize={11} fontWeight={700} fill="#3f3f46">3 + 5 = 8, but only 7 people</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Ranking questions ask where a person stands in a line, a row or a class. The numbers are small, but one
        off-by-one mistake loses the mark. Learn one picture: draw the line, mark the people, and count what is left.
      </Lead>

      <BigIdea
        hook={<>Your rank from the top and your rank from the bottom both count YOU, so add them and take one off.</>}
        because={<>The line is: people ahead of you, you, people behind you. Each rank covers you once, so adding the two ranks counts you twice. One count too many.</>}
        mnemonic={<>Two ranks, one person: <b>subtract one</b>. Top + bottom − 1 = total.</>}
      >
        <TwiceCounted />
      </BigIdea>

      <Section id="both-ends" title="Rank from both ends" eyebrow="Basics">
        <p>
          A person has two ranks: one from the top (or left) and one from the bottom (or right). Both ranks count the
          person. So when you add them, the person is counted two times. Remove one count.
        </p>
        <QuickCheck
          kind="predict"
          question="Rohan is 10th from the top and 10th from the bottom. How many people are in the line?"
          options={["18", "19", "20", "21"]}
          answer={1}
          explanation="10 + 10 = 20 counts Rohan twice, so take one off: 19. Rohan stands exactly in the middle with 9 people on each side. Try it in the figure below."
        />
        <RankBothEnds />
        <Formula
          tex={String.raw`\text{Total} = \text{top} + \text{bottom} - 1`}
          label="Total people in the line"
          where={[
            [String.raw`\text{top}`, "rank from the top (or left)"],
            [String.raw`\text{bottom}`, "rank from the bottom (or right)"],
          ]}
        >
          To find the other rank: bottom = total − top + 1.
        </Formula>
        <Trap
          title="total − top rank is the rank from the bottom"
          wrong={<>Meena is 14th from the top in a line of 35. Rank from the bottom = 35 − 14 = 21st.</>}
          right={<>35 − 14 = 21 people are behind her, and Meena counts too. Rank from the bottom = 35 − 14 + 1 = 22nd.</>}
          why={<>the subtraction counts only the people behind. A rank counts the person as well, so add 1.</>}
        />
        <QuickCheck
          question="Meena is 14th from the top and 22nd from the bottom. How many people are in the queue?"
          options={["34", "35", "36", "37"]}
          answer={1}
          explanation="14 + 22 − 1 = 35. Meena is counted in both ranks, so subtract 1."
        />
      </Section>

      <Section id="two-people" title="Two people in a row" eyebrow="Core idea">
        <p>
          Now two people stand in one row. One is counted from the left, the other from the right. First find the
          seat of each person from the same end. Then count the seats between them.
        </p>
        <QuickCheck
          kind="predict"
          question="In a row of 20 people, Kiran is 14th from the left and Lata is 12th from the right. How many people are between them?"
          options={["6", "4", "2", "8"]}
          answer={1}
          explanation="14 + 12 = 26 is more than 20, so the counts cross. Lata is at seat 20 + 1 − 12 = 9 from the left, Kiran at seat 14. Seats 10 to 13 are between: 4 people (26 − 20 − 2). The figure below shows why."
        />
        <TwoInRow />
        <Formula
          tex={String.raw`\text{between} = N - (a + b)`}
          label="Counts do not cross (a + b is at most N)"
          where={[
            ["N", "people in the row"],
            ["a", "first person's rank from the left"],
            ["b", "second person's rank from the right"],
          ]}
        >
          If the counts cross (a + b is more than N + 1): between = a + b − N − 2. If a + b = N + 1, both counts point to
          the same person.
        </Formula>
        <Callout kind="tip" title="Interchange questions">
          When two people swap seats, the number between them stays the same. The new rank of one person equals the OLD
          seat of the other. Use that seat to find the total: N = new rank + other person&apos;s rank from the far end − 1.
        </Callout>
        <QuickCheck
          question="In a row of 30 people, Ravi is 12th from the left and Sita is 10th from the right. How many are between them?"
          options={["7", "8", "9", "10"]}
          answer={1}
          explanation="12 + 10 = 22, which is less than 30, so there is no overlap. Between = 30 − 22 = 8."
        />
      </Section>

      <Section id="comparison" title="Who is taller? Build a ladder" eyebrow="Method">
        <p>
          Clues like &quot;A is taller than B&quot; are links. Join the links into one ladder: taller on top, shorter at
          the bottom. A person is fixed on the ladder only when every pair with that person is known. If two people
          are not linked, you cannot say who is taller.
        </p>
        <HeightLadder />
        <Callout kind="note" title="Exam habit">
          Write each clue as a short arrow, for example A &gt; B. Join arrows that share a person. Answer only what the
          ladder fixes. If the question cannot be fixed, the option is &quot;cannot be determined&quot;.
        </Callout>
      </Section>

      <Section id="pass-fail" title="Passed, failed and class rank" eyebrow="Exam trap">
        <p>
          Many questions give a rank among the people who passed. Failed students are below all the passed students.
          So work in two steps: first the rank among the passed, then add the failed students for the rank in the whole
          class from the bottom.
        </p>
        <PassFail />
        <p>
          Rank from the top among the passed is also the rank from the top in the class. But the rank from the bottom
          changes: add the number of failed students.
        </p>
        <Trap
          title="the rank from the bottom among the passed is the rank from the bottom in the class"
          wrong={<>Class of 45, 6 failed. Asha is 11th from the top among the passed, so 39 − 11 + 1 = 29th from the bottom of the class.</>}
          right={<>29 is her rank from the bottom among the passed only. The 6 failed students are below her too: 29 + 6 = 35th from the bottom of the class.</>}
          why={<>failed students sit below every passed student, so they always add to the bottom rank.</>}
        />
      </Section>

      <Section id="practice" title="Practice" eyebrow="Drill">
        <OrderRankingDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card in your head first. Then check the back.</p>
        <RecallCards
          cards={[
            { front: "How do you find the total from the top and bottom ranks?", back: "Total = top + bottom − 1. The person is counted in both ranks, so remove one count." },
            { front: "How do you find the rank from the other end?", back: "Other rank = total − rank + 1. Example: total 35, 14th from the top is 35 − 14 + 1 = 22nd from the bottom." },
            { front: "How many people are between two people in a row?", back: "Counts do not cross: N − (a + b). Counts cross (a + b more than N + 1): a + b − N − 2." },
            { front: "Why do we subtract 1 in top + bottom − 1?", back: "The person is counted once in the top rank and again in the bottom rank. Adding counts that one person twice." },
            { front: "Why does the number between two people stay the same after they interchange?", back: "Only the two people swap. The seats do not move, so the seats between them stay the same." },
            { front: "Meena is 14th from the top in 35. Is her bottom rank 35 − 14 = 21?", back: "No. That counts only the 21 people behind her. She counts too: 35 − 14 + 1 = 22nd." },
            { front: "Asha is 29th from the bottom among 39 who passed, and 6 failed. Is 29 her class rank from the bottom?", back: "No. The 6 failed students are below her too: 29 + 6 = 35th from the bottom." },
            { front: "Row of 30. Ravi is 12th from the left, Sita 10th from the right. How many are between?", back: "12 + 10 = 22, less than 30, so no overlap. Between = 30 − 22 = 8." },
          ]}
        />
        <Connections
          items={[
            { href: "/reasoning/seating-arrangement", title: "Seating arrangement", why: "Seats in a row are counted from the left and the right, and the same count-the-person-once care applies." },
            { href: "/reasoning/logic-puzzles", title: "Logic puzzles", why: "Joining clues into one ladder works the same way for tall, old and rich puzzles." },
            { href: "/reasoning/number-letter-series", title: "Number and letter series", why: "Counting letter positions from A and from Z has the same off-by-one care." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Total", body: "Total = top rank + bottom rank − 1." },
            { title: "Other end", body: "Rank from the other end = total − rank + 1." },
            {
              title: "Between two people",
              body: "No overlap: N − (a + b). If the counts cross: a + b − N − 2. Draw the row when unsure.",
            },
            {
              title: "Interchange",
              body: "New rank of one person = old seat of the other. Number between stays the same.",
            },
            {
              title: "Comparison clues",
              body: "Join the clues into one ladder. Answer only what the ladder fixes; otherwise say cannot be determined.",
            },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Kavya is 12th from the top and 25th from the bottom in a class. How many students are in the class?",
            a: "Total = 12 + 25 − 1 = 36. Kavya is counted in both ranks, so one count is removed.",
          },
          {
            level: "Easy",
            q: "In a row of 25 people, Ravi is 7th from the left and Sita is 12th from the right. How many people are between them?",
            a: "7 + 12 = 19, which is less than 25, so the counts do not cross. Between = 25 − 19 = 6.",
          },
          {
            level: "Medium",
            q: "In a row of 30 people, Arjun is 20th from the left and Meena is 18th from the right. How many people are between them?",
            a: "20 + 18 = 38, more than 30, so the counts cross. Meena is at seat 30 + 1 − 18 = 13 from the left. Arjun is at seat 20. Seats 14 to 19 are between them: 6 people. Check with the formula: 20 + 18 − 30 − 2 = 6.",
          },
          {
            level: "Medium",
            q: "Ravi is 9th from the left and Sita is 16th from the right in a row. After they interchange, Ravi is 14th from the left. How many people are in the row?",
            a: "Ravi now sits in Sita's old seat, so Sita was 14th from the left. She is also 16th from the right. Total = 14 + 16 − 1 = 29. The 9 is not needed.",
          },
          {
            level: "Medium",
            q: "In a class of 45, Asha is 11th from the top among the students who passed. 6 students failed. What is her rank from the bottom of the whole class?",
            a: "Passed = 45 − 6 = 39. Her rank from the bottom among the passed = 39 − 11 + 1 = 29. The 6 failed students are below her, so her rank from the bottom of the class = 29 + 6 = 35.",
          },
          {
            level: "Hard",
            q: "A is taller than B and C. D is shorter than B but taller than C. E is taller than A. Who is the third tallest?",
            a: "Write the clues as arrows: A > B, A > C, B > D > C, E > A. Join them: E > A > B > D > C. The order is fixed. The third tallest is B.",
          },
        ]}
      />
    </>
  );
}
