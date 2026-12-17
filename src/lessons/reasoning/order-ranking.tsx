import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { HeightLadder, OrderRankingDrill, PassFail, RankBothEnds, TwoInRow } from "./widgets/order-ranking";

export default function Lesson() {
  return (
    <>
      <Lead>
        Ranking questions ask where a person stands in a line, a row or a class. The numbers are small, but one
        off-by-one mistake loses the mark. Learn one picture: draw the line, mark the people, and count what is left.
      </Lead>

      <Section id="both-ends" title="Rank from both ends" eyebrow="Basics">
        <p>
          A person has two ranks: one from the top (or left) and one from the bottom (or right). Both ranks count the
          person. So when you add them, the person is counted two times. Remove one count.
        </p>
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
        <Callout kind="pitfall" title="The +1 trap">
          Total − top gives the people BEHIND the person, not the rank. The person also counts, so add 1.
        </Callout>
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
        <TwoInRow />
        <Formula
          tex={String.raw`\text{between} = N - (a + b)`}
          label="Counts do not cross (a + b is less than N)"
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
        <Callout kind="pitfall" title="Read the question twice">
          Rank from the top among the passed is also the rank from the top in the class. But the rank from the bottom
          changes: add the number of failed students.
        </Callout>
      </Section>

      <Section id="practice" title="Practice" eyebrow="Drill">
        <OrderRankingDrill />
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
