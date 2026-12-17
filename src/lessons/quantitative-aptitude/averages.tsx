import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AveragesDrill, BalanceBeamFigure, ConsecutiveFigure, CricketFigure, ReplaceFigure, WeightedFigure } from "./widgets/averages";

export default function Lesson() {
  return (
    <>
      <Lead>
        The average is the balance point of a group. If you know the average and the number of members, you know the total, and almost every
        average question is a question about the total. In this lesson you will learn to think in totals, and to spot the small traps that
        exam setters love.
      </Lead>

      <Section id="idea" title="The average is a balance point" eyebrow="Basics">
        <Formula
          tex={String.raw`\text{Average}=\frac{\text{Sum of all values}}{\text{Number of values}}`}
          where={[
            [String.raw`\text{Sum}`, "Add every value. This is the total."],
            [String.raw`n`, "How many values there are."],
          ]}
        />
        <p>
          Picture the values as weights on a plank. The average is the place where you must put the support so that the plank does not tip.
          Values to the left pull one way, values to the right pull the other way. At the average these pulls are equal. So the gaps from
          the average, taken with their signs, always add to <Tex>0</Tex>.
        </p>
        <BalanceBeamFigure />
        <Callout kind="tip" title="The assumed mean shortcut">
          Big numbers like 412, 418, 405, 421? Pick an easy base, say 410. Write each gap: +2, +8, -5, +11. Their average is +4. So the
          real average is <Tex>410 + 4 = 414</Tex>. Move the base slider above: the answer never changes, only the work gets smaller.
        </Callout>
        <QuickCheck
          question="The average of 4 numbers is 15. A fifth number, 25, is added. What is the new average?"
          options={["17", "20", "19", "18"]}
          answer={0}
          explanation="Old total = 4 x 15 = 60. New total = 60 + 25 = 85. New average = 85 / 5 = 17."
        />
      </Section>

      <Section id="total-view" title="Think in totals: replace, add, remove" eyebrow="Method">
        <p>
          Whenever the group changes, find the old total and the new total. The difference between them is the whole story. Ask: how much
          did the total change, and who caused it?
        </p>
        <ReplaceFigure />
        <Formula
          tex={String.raw`\text{Replace: } \text{new}=\text{old}\pm n\Delta \qquad \text{Join: } \text{new}=A\pm (n+1)\Delta`}
          where={[
            [String.raw`n`, "Members before the change."],
            [String.raw`\Delta`, "How much the average moves."],
            [String.raw`A`, "The old average."],
          ]}
        />
        <Callout kind="pitfall" title="n or n + 1?">
          When a person is replaced, the group size stays at <Tex>n</Tex>. When a person joins, it becomes <Tex>n+1</Tex>. When a person
          leaves, it becomes <Tex>n-1</Tex>. Using the wrong count is the most common mistake in this chapter.
        </Callout>
      </Section>

      <Section id="weighted" title="Combining groups: the weighted average" eyebrow="Method">
        <p>
          Two sections of a class have different sizes and different averages. The combined average is not the middle of the two averages.
          It leans towards the bigger section. Find the total marks of each section (size x average), add them, and divide by the total
          students.
        </p>
        <WeightedFigure />
        <Callout kind="pitfall" title="Never average the averages">
          If A has 10 students with average 80 and B has 40 students with average 60, the answer is not 70. It is{" "}
          <Tex>{String.raw`\frac{800+2400}{50}=64`}</Tex>, close to 60 because B is four times bigger.
        </Callout>
        <QuickCheck
          question="10 students average 80 marks and 40 students average 60 marks. What is the average of all 50?"
          options={["70", "64", "68", "66"]}
          answer={1}
          explanation="Total marks = 10 x 80 + 40 x 60 = 800 + 2400 = 3200. Average = 3200 / 50 = 64."
        />
      </Section>

      <Section id="runs" title="Equal gaps and cricket averages" eyebrow="Shortcuts">
        <p>
          In a run of numbers with equal gaps (consecutive, odd, even, multiples of 5), the first and last add to the same total as the
          second and second-last, and so on. So the average is simply the middle term.
        </p>
        <ConsecutiveFigure />
        <p>
          A batting average is just an average of runs. To raise it after the next innings, that innings must pay for the raise of every
          earlier innings, and for its own place in the average too.
        </p>
        <CricketFigure />
      </Section>

      <Section id="practice" title="Practice drill" eyebrow="Practice">
        <p>Ten timed questions. The wrong options are the usual mistakes, so check your working before you pick.</p>
        <AveragesDrill />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Total thinking", body: "Total = average x number of values. Work with totals, then divide at the end." },
            { title: "Replace and join", body: "Replace: new = old + n x rise. Join: new = old average + (n + 1) x rise. Use minus signs when the average falls." },
            { title: "Weighted average", body: "Combined average = (n1 x a1 + n2 x a2) / (n1 + n2). It leans to the bigger group. Never average the averages." },
            { title: "Equal gaps", body: "Average of an equally spaced run = (first + last) / 2 = middle term. First n naturals: (n + 1) / 2. First n evens: n + 1. First n odds: n." },
            { title: "Cricket", body: "To raise the average by d after n innings: next score = old average + (n + 1) x d. Final average = next score - n x d." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Find the average of 12, 15, 18, 21 and 24.",
            a: "The numbers are equally spaced, so the average is the middle term, 18. Check: sum = 90, and 90 / 5 = 18.",
          },
          {
            level: "Easy",
            q: "The average of 7 numbers is 20. One number, 38, is removed. What is the average of the other six?",
            a: "Total = 7 x 20 = 140. Remaining total = 140 - 38 = 102. Average = 102 / 6 = 17.",
          },
          {
            level: "Medium",
            q: "The average weight of 8 persons is 60 kg. One person of 48 kg is replaced by a new person, and the average becomes 62 kg. Find the weight of the new person.",
            a: "The average rises by 2, so the total rises by 8 x 2 = 16 kg. New person = 48 + 16 = 64 kg.",
          },
          {
            level: "Medium",
            q: "A class has two sections: 30 students with average 60 and 20 students with average 85. Find the average of the whole class.",
            a: "Total marks = 30 x 60 + 20 x 85 = 1800 + 1700 = 3500. Students = 50. Average = 3500 / 50 = 70.",
          },
          {
            level: "Medium",
            q: "The sum of 7 consecutive odd numbers is 175. Find the largest of them.",
            a: "Average = 175 / 7 = 25, which is the middle (4th) term. Odd numbers go up by 2, so there are 3 terms above the middle. Largest = 25 + 3 x 2 = 31.",
          },
          {
            level: "Hard",
            q: "A batsman scores 88 runs in his 16th innings and his average rises by 2. Find his average after the 16th innings.",
            a: "Let the old average be x. Then 15x + 88 = 16(x + 2), so x = 88 - 32 = 56. The new average is 58. Shortcut: new average = 88 - 15 x 2 = 58.",
          },
        ]}
      />
    </>
  );
}
