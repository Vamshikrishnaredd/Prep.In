import { Callout, CompareTable, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { BigIdea } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { MixedPractice } from "./practice/mixed";

export default function Lesson() {
  return (
    <>
      <Lead>
        Inside a lesson you know the method before you read the question, because every question is on that lesson&apos;s topic. In the exam nobody names the topic.
        This page mixes questions from all 14 reasoning lessons, so every question starts with the real exam step: decide what kind of question it is.
      </Lead>

      <BigIdea
        hook="Recognising the question is half the work. Mixed practice trains exactly that."
        because="Ten questions in a row on one topic let you repeat one method without choosing it. In a mixed round you must choose the method every time, as you will in the exam hall."
      />

      <Section id="how" title="How to use this page" eyebrow="Method">
        <StepsList
          items={[
            {
              title: "Name the topic first",
              body: "Before you start, say what it is: a series, a code, a ranking, a seating puzzle? The topic appears only after you answer.",
            },
            {
              title: "Draw what the lesson draws",
              body: "A path for directions, a tree for relations, a row of seats, a grid for puzzles. Then watch the timer bar. It turns orange when you pass the target time.",
            },
            {
              title: "Read the solution every time",
              body: "Do this even when you are right. The shortcut under it is often faster than your way.",
            },
            {
              title: "Repair the weak topics",
              body: "The summary gives a score for every topic. Open a topic shown in red, do its practice by level, then come back for another mixed round.",
            },
          ]}
        />
        <Callout kind="note" title="Practice questions, not past papers">
          These questions were written for this site in the style of SSC, Railway, bank and state Group exams. They are not copied from past papers, and the names
          and numbers change every round.
        </Callout>
      </Section>

      <Section id="levels" title="Mixed practice: all 14 topics" eyebrow="Exam practice">
        <p>
          <b>Easy to hard</b> gives a round like a real paper: it starts with one-step questions and ends with the hard ones. You can also pick a single level. A
          round takes its questions from as many topics as it can, so 25 questions cover all 14.
        </p>
        <MixedPractice />
      </Section>

      <Section id="time" title="How little time a real paper gives" eyebrow="Exam pattern">
        <CompareTable
          head={["Paper", "Questions", "Time", "Average for one question"]}
          rows={[
            ["SSC CGL Tier 1", "100 (25 of them reasoning)", "60 minutes", "36 seconds"],
            ["RRB NTPC CBT 1", "100", "90 minutes", "54 seconds"],
          ]}
          caption="Patterns change. Check the official notification for your exam and year."
        />
        <p>
          That average covers every section. Questions answered from memory, like general awareness, are quick, so reasoning can take more than the average. The
          targets here are 35 seconds for an Easy question, 50 for Medium and 80 for Hard. Puzzles get more: a hard seating or logic puzzle has 160 seconds,
          because you must build the whole arrangement first.
        </p>
        <p>
          RRB NTPC CBT 1 also takes away one third of a mark for each wrong answer. Many papers have a rule like this, and it decides when a guess is worth it.
        </p>
        <QuickCheck
          question="A paper gives 1 mark for a right answer and takes away 1/3 of a mark for a wrong one. Each question has 4 options. You rule out one option and guess among the other three. What does this guess gain on average?"
          options={["It loses 1/9 of a mark", "Nothing", "1/9 of a mark", "1/3 of a mark"]}
          answer={2}
          explanation="You are right 1 time in 3 and wrong 2 times in 3: 1/3 × 1 − 2/3 × 1/3 = 1/3 − 2/9 = 1/9 of a mark. A blind guess among all four gains nothing on average: 1/4 − 3/4 × 1/3 = 0. So guess only after you rule out at least one option."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Name it, then solve it", body: "Decide the topic and the method before you start. Two seconds here saves a wrong start." },
            {
              title: "Draw, do not hold it in your head",
              body: "Directions, relations, ranks and seats all become easy on rough paper. A small diagram is faster than rereading the question.",
            },
            {
              title: "Short questions first",
              body: "In most papers every question carries the same marks. Take the one-step questions first and keep the long puzzles for the time that is left.",
            },
            {
              title: "Guess only with a reason",
              body: "With 1/3 negative marking and four options, a blind guess gains nothing on average. Rule out one option first.",
            },
            {
              title: "Revise by score",
              body: "After each round, open the topics in red, redo that lesson's practice by level, then return to a mixed round.",
            },
          ]}
        />
      </Section>
    </>
  );
}
