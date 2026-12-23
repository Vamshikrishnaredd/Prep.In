import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AveragesDrill, BalanceBeamFigure, ConsecutiveFigure, CricketFigure, ReplaceFigure, WeightedFigure } from "./widgets/averages";
import { LevelPractice } from "./practice/averages";

function BalancePicture() {
  return (
    <svg viewBox="0 0 260 110" className="h-auto w-full max-w-sm" role="img" aria-label="A plank with weights at 2, 4 and 9 balances on a support at 5, the average">
      <line x1="20" y1="60" x2="240" y2="60" stroke="currentColor" strokeWidth="3" />
      <polygon points="130,62 118,84 142,84" fill="currentColor" opacity="0.6" />
      <circle cx="64" cy="48" r="8" fill="currentColor" opacity="0.8" />
      <circle cx="108" cy="48" r="8" fill="currentColor" opacity="0.8" />
      <circle cx="218" cy="48" r="8" fill="currentColor" opacity="0.8" />
      <text x="64" y="76" fontSize="11" textAnchor="middle" fill="currentColor">2</text>
      <text x="108" y="76" fontSize="11" textAnchor="middle" fill="currentColor">4</text>
      <text x="218" y="76" fontSize="11" textAnchor="middle" fill="currentColor">9</text>
      <text x="130" y="102" fontSize="12" textAnchor="middle" fill="currentColor">support at 5 = average</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        The average is the balance point of a group. If you know the average and the number of members, you know the total, and almost every
        average question is a question about the total. In this lesson you will learn to think in totals, and to spot the small traps that
        exam setters love.
      </Lead>

      <BigIdea
        hook="The average is the balance point of a group: it is the total shared out equally, so always think in totals."
        because="Gaps above the average and gaps below it cancel exactly, like weights on a see-saw. So Total = Average × Number, and every change in the group is a change in the total."
        mnemonic="TAN triangle: Total on top, Average × Number below. Cover the one you want."
      >
        <BalancePicture />
      </BigIdea>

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
        <Trap
          title="After any change, divide by the same n"
          wrong="Average of 5 people is 20 (total 100). One aged 30 leaves. New average = 70 ÷ 5 = 14."
          right="Leaving makes the group 4, not 5. New average = 70 ÷ 4 = 17.5. Replace keeps n, join gives n + 1, leave gives n - 1."
          why="The divisor is the new head count, not the old one."
        />
      </Section>

      <Section id="weighted" title="Combining groups: the weighted average" eyebrow="Method">
        <p>
          Two sections of a class have different sizes and different averages. The combined average is not the middle of the two averages.
          It leans towards the bigger section. Find the total marks of each section (size x average), add them, and divide by the total
          students.
        </p>
        <QuickCheck
          kind="predict"
          question="10 students average 80 marks and 40 students average 60 marks. What is the average of all 50?"
          options={["70", "64", "68", "66"]}
          answer={1}
          explanation="Total marks = 10 × 80 + 40 × 60 = 800 + 2400 = 3200. Average = 3200 ÷ 50 = 64. It leans to 60 because that group is four times bigger. Try it in the figure below."
        />
        <WeightedFigure />
        <Trap
          title="The combined average is the average of the two averages"
          wrong="A: 20 students, average 50. B: 30 students, average 70. Combined = (50 + 70) ÷ 2 = 60."
          right="Combined = (20 × 50 + 30 × 70) ÷ 50 = (1000 + 2100) ÷ 50 = 62, leaning to the bigger group B."
          why="Averages carry weight equal to their group sizes. Equal sizes are the only case where the simple middle works."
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

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card in your head before you read the back. If you cannot answer, read the lesson part again.</p>
        <RecallCards
          cards={[
            { front: "How do total and average connect?", back: "Total = Average × Number of values, so Average = Total ÷ Number. Find the totals first, then divide at the end." },
            { front: "A person in a group of n is replaced. Divide by n or n + 1?", back: "By n. Replacing keeps the size. New person = old person + n × rise in average (minus if it falls)." },
            { front: "A new member joins a group of n and the average rises by d. Find the new member.", back: "New member = old average + (n + 1) × d. The group becomes n + 1. Check: 4 members, average 15, rise 2: 15 + 5 × 2 = 25." },
            { front: "What is the average of an equally spaced run of numbers?", back: "(First + last) ÷ 2, which is the middle term. First n natural numbers: (n + 1) ÷ 2. First n odd numbers: n." },
            { front: "Why do gaps from the average always add to 0?", back: "The average is the balance point. Gaps above cancel gaps below, like a see-saw. Sum of gaps = Total − n × Average = 0." },
            { front: "Why does a combined average lean to the bigger group?", back: "The bigger group has more members, so its total carries more weight. Combined = (n1 × a1 + n2 × a2) ÷ (n1 + n2)." },
            { front: "Can you average two class averages to get the whole-class average?", back: "Only if the groups are the same size. 10 students at 80 and 40 at 60: total 3200 ÷ 50 = 64, not 70." },
            { front: "Average 40 after 9 innings. What must the 10th score be to reach 42?", back: "Next = old average + (n + 1) × d = 40 + 10 × 2 = 60. Check: (360 + 60) ÷ 10 = 42." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/ratio-proportion", title: "Ratio and proportion", why: "A weighted average is a ratio of group sizes in disguise." },
            { href: "/quantitative-aptitude/mixtures-alligation", title: "Mixtures and alligation", why: "Alligation is the weighted average run backwards." },
            { href: "/quantitative-aptitude/speed-distance", title: "Speed and distance", why: "Average speed is a weighted average, not the middle of two speeds." },
            { href: "/quantitative-aptitude/percentages", title: "Percentages", why: "Averages of percentages need the same weights by size." },
          ]}
        />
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
