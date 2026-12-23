import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import {
  AgeSolverFigure,
  AgeTimelineFigure,
  BlockSplitFigure,
  CombineRatiosFigure,
  PartnershipFigure,
  ProportionFigure,
  RatioDrill,
} from "./widgets/ratio-proportion";
import { LevelPractice } from "./practice/ratio-proportion";

function BlocksPicture() {
  return (
    <svg viewBox="0 0 240 100" className="h-auto w-full max-w-sm" role="img" aria-label="Five equal blocks worth 1,000 rupees each: three for Ravi, two for Sita">
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={10 + i * 44} y={20} width={40} height={36} rx={4} fill={i < 3 ? "#2563eb" : "#f59e0b"} />
      ))}
      <text x={76} y={14} textAnchor="middle" fontSize={11} fill="currentColor">Ravi: 3 blocks</text>
      <text x={186} y={14} textAnchor="middle" fontSize={11} fill="currentColor">Sita: 2 blocks</text>
      <text x={120} y={78} textAnchor="middle" fontSize={11} fill="currentColor">Total ₹5,000 ÷ 5 blocks</text>
      <text x={120} y={94} textAnchor="middle" fontSize={11} fill="currentColor">1 block = ₹1,000</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A ratio compares two or more amounts of the same kind. Almost every ratio question in a government exam can be solved
        with one picture: equal blocks. Learn to draw the blocks, and money splits, partnerships and age problems all become the
        same job.
      </Lead>

      <BigIdea
        hook="A ratio is a row of equal blocks. Find what one block is worth, then every share is just a count of blocks."
        because="All the parts in a ratio are the same size, so total ÷ number of blocks gives one block. In a partnership, the blocks become the area (money × time) of each partner."
        mnemonic="One block first, then count blocks. For partners: profit follows area (money × time)."
      >
        <BlocksPicture />
      </BigIdea>

      <Section id="blocks" title="Ratio as equal blocks" eyebrow="Basics">
        <p>
          If Ravi and Sita share money in the ratio 3 : 2, Ravi gets 3 blocks and Sita gets 2 blocks. All blocks are the same
          size. So find the value of one block, then multiply.
        </p>
        <Formula
          tex={String.raw`\text{1 block}=\frac{\text{total}}{\text{sum of the ratio numbers}}`}
          label="Split a total"
          where={[
            ["\\text{1 block}", "value of one equal part"],
            ["\\text{sum}", "a + b + c"],
          ]}
        />
        <p>
          Sometimes the exam does not give the total. It gives a <b>difference</b>. Then the difference in blocks is also the
          difference in rupees, so 1 block = difference ÷ (a − b).
        </p>
        <BlockSplitFigure />
        <Callout kind="tip" title="Try this">
          Switch to &quot;A difference&quot;. Make Ravi 7 and Sita 4, difference ₹900. The dark blocks are 3 blocks, so 1 block =
          ₹300.
        </Callout>
        <QuickCheck
          question="₹5,600 is divided in the ratio 3 : 4. What is the bigger share?"
          options={["₹2,400", "₹3,200", "₹4,000", "₹1,867"]}
          answer={1}
          explanation="Total parts = 7. One block = 5600 ÷ 7 = 800. Bigger share = 4 × 800 = ₹3,200."
        />
      </Section>

      <Section id="combine" title="Joining ratios and proportion" eyebrow="Basics">
        <p>
          You get A : B and B : C and need A : B : C. The common person B must have the <b>same number of blocks</b> in both
          ratios. Use the LCM of the two B numbers.
        </p>
        <CombineRatiosFigure />
        <SubHeading>Proportion</SubHeading>
        <p>
          Four numbers a, b, c, d are in proportion when <Tex>{String.raw`a:b=c:d`}</Tex>. The test is simple: product of the
          extremes equals product of the means, <Tex>{String.raw`a\times d=b\times c`}</Tex>.
        </p>
        <Formula
          tex={String.raw`\text{Mean proportional}=\sqrt{ab},\qquad \text{Third proportional}=\frac{b^2}{a},\qquad \text{Fourth proportional}=\frac{bc}{a}`}
          label="Proportional rules"
        />
        <ProportionFigure />
        <Trap
          title="The third proportional to a and b is a² ÷ b"
          wrong="Third proportional to 4 and 6: 4² ÷ 6 = 16 ÷ 6, which is not even a whole number."
          right="Third proportional to 4 and 6: 6² ÷ 4 = 9. Check: 4 : 6 = 6 : 9."
          why="The third number continues the chain a : b = b : x, so x = b² ÷ a. Also, the mean proportional of 4 and 9 is √36 = 6, but their average is 6.5."
        />
      </Section>

      <Section id="partnership" title="Partnership: money and time" eyebrow="Core">
        <p>
          Partners earn profit in the ratio of <b>capital × time</b>. If money stays for different months, multiply each capital
          by its months first. Picture each partner as a rectangle. The bigger the area, the bigger the share.
        </p>
        <p>
          A working partner (or managing partner) first takes a salary or commission. Take that out of the profit, then split
          the rest by the area ratio, and finally add the salary back to that partner.
        </p>
        <QuickCheck
          kind="predict"
          question="A puts ₹2,000 for 6 months and B puts ₹3,000 for 4 months. The profit is ₹4,000. What does A get?"
          options={["₹1,600", "₹2,000", "₹2,400", "₹800"]}
          answer={1}
          explanation="A = 2000 × 6 = 12000. B = 3000 × 4 = 12000. Ratio 1 : 1, so A gets half of ₹4,000 = ₹2,000. Looking only at capital (2 : 3) gives the wrong ₹1,600. The figure below shows why: time stretches the rectangle."
        />
        <PartnershipFigure />
        <Trap
          title="Split the whole profit by capital, and forget the salary"
          wrong="A also works in the business for ₹1,000 a month. Capital 60 : 40 = 3 : 2. Profit ₹30,000, so A gets 3 × 6,000 = ₹18,000."
          right="Salary first: ₹1,000 × 12 = ₹12,000. Left ₹18,000 splits 3 : 2, so A gets ₹10,800 + ₹12,000 = ₹22,800 and B gets ₹7,200."
          why="The salary is paid for work, not for money. Only the profit left after the salary is shared by capital × time."
        />
      </Section>

      <Section id="ages" title="Ages and ratios" eyebrow="Advanced">
        <p>
          Age problems have one fixed fact: <b>the difference between two ages never changes</b>. The ratio changes, because the
          same years are added to both people.
        </p>
        <QuickCheck
          kind="predict"
          question="Two ages are in the ratio 4 : 7. After some years pass, what happens to the ratio?"
          options={["It stays 4 : 7", "It moves closer to 1 : 1", "It moves further from 1 : 1", "It becomes 8 : 14"]}
          answer={1}
          explanation="The same years are added to both ages, so the gap stays fixed while both numbers grow. A fixed gap matters less and less. For example 20 and 35 (4 : 7) become 25 and 40 after 5 years, which is 5 : 8, closer to 1 : 1. Try it below."
        />
        <AgeTimelineFigure />
        <p>
          For &quot;ratio now p : q, after t years r : s&quot;, write the ages as pk and qk, add t to both, and cross-multiply.
        </p>
        <Formula
          tex={String.raw`k=\frac{t\,(r-s)}{s\,p-r\,q}`}
          label="Ratio now p:q, after t years r:s"
          where={[
            ["k", "years in one block now"],
            ["t", "years that pass"],
          ]}
        />
        <AgeSolverFigure />
        <Callout kind="note" title="Check by the difference">
          Now the gap is (q − p) blocks. Later it is (s − r) blocks of a different size. Both must equal the same number of
          years. If your answers break this, you made a slip.
        </Callout>
      </Section>

      <Section id="practice" title="Practice: mixed ratio questions" eyebrow="Practice">
        <RatioDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card in your head first, then check the back.</p>
        <RecallCards
          cards={[
            { front: "How do you split a total in the ratio a : b?", back: "1 block = total ÷ (a + b). Each share = its parts × 1 block." },
            { front: "The exam gives a difference, not a total. How do you find 1 block?", back: "1 block = money difference ÷ difference in parts. Ratio 7 : 4, gap ₹900: 3 blocks = ₹900, so 1 block = ₹300." },
            { front: "Third, fourth and mean proportional?", back: "Third to a, b = b² ÷ a. Fourth to a, b, c = bc ÷ a. Mean proportional of a, b = √(ab)." },
            { front: "Why must B match before joining A : B and B : C?", back: "A block is a fair unit only if B has the same number of blocks in both ratios. Use the LCM of B's two numbers, then read A : B : C." },
            { front: "Why is partnership profit shared by capital × time?", back: "Money kept longer earns more. Capital × months is each partner's area, and profit follows area." },
            { front: "Does the partner with more money always get more profit?", back: "No, time counts too. ₹2,000 for 6 months = 12,000 and ₹3,000 for 4 months = 12,000, so the profit splits 1 : 1." },
            { front: "After some years pass, does an age ratio stay the same?", back: "No. The age gap stays fixed but the ratio moves closer to 1 : 1. Ages 20 and 35 (4 : 7) become 25 and 40 (5 : 8) after 5 years." },
            { front: "Divide ₹7,200 in the ratio 2 : 3 : 4.", back: "Parts = 9, so 1 block = 7200 ÷ 9 = ₹800. Shares are ₹1,600, ₹2,400 and ₹3,200." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/percentages", title: "Percentages", why: "A percent is just a ratio out of 100, so the block idea works there too." },
            { href: "/quantitative-aptitude/mixtures-alligation", title: "Mixtures and alligation", why: "Mixing quantities in a ratio is the same equal-blocks picture." },
            { href: "/quantitative-aptitude/profit-loss", title: "Profit and loss", why: "Partnership shares the profit by the area ratio you learned here." },
            { href: "/quantitative-aptitude/time-work", title: "Time and work", why: "Work done in proportion to men and days is direct and inverse proportion." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Blocks", body: "1 block = total ÷ sum of parts. Share = parts × 1 block. With a difference: 1 block = difference ÷ (a − b)." },
            { title: "Combine ratios", body: "A:B and B:C. Make B equal using the LCM of the two B numbers, then read A : B : C." },
            { title: "Proportion", body: "a:b = c:d if ad = bc. Fourth = bc ÷ a. Third = b² ÷ a. Mean = √(ab)." },
            { title: "Compound and duplicate", body: "Compound (a:b)(c:d) = ac : bd. Duplicate a² : b². Triplicate a³ : b³. Sub-duplicate √a : √b." },
            { title: "Partnership", body: "Profit ratio = capital × months. Salary comes out first. Equal time means split by capital only." },
            { title: "Ages", body: "The age gap never changes. Use pk and qk, add the years, cross-multiply. Check with the gap." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Divide ₹7,200 among A, B and C in the ratio 2 : 3 : 4. Find each share.",
            a: "Sum of parts = 2 + 3 + 4 = 9. One block = 7200 ÷ 9 = ₹800. A = 2 × 800 = ₹1,600. B = 3 × 800 = ₹2,400. C = 4 × 800 = ₹3,200. Check: 1600 + 2400 + 3200 = 7200.",
          },
          {
            level: "Easy",
            q: "A and B share money in the ratio 7 : 4. A gets ₹900 more than B. Find the total money.",
            a: "Difference = 7 − 4 = 3 blocks = ₹900. One block = ₹300. Total = (7 + 4) × 300 = 11 × 300 = ₹3,300.",
          },
          {
            level: "Medium",
            q: "A : B = 2 : 3 and B : C = 4 : 5. Find A : B : C. If the total is ₹7,000, find C's share.",
            a: "B is 3 in the first ratio and 4 in the second. LCM of 3 and 4 is 12. A : B = 2 : 3 = 8 : 12. B : C = 4 : 5 = 12 : 15. So A : B : C = 8 : 12 : 15. Sum = 35. One block = 7000 ÷ 35 = ₹200. C = 15 × 200 = ₹3,000.",
          },
          {
            level: "Medium",
            q: "A invests ₹30,000 for the whole year. B joins after 6 months with ₹40,000. The yearly profit is ₹15,000. Find A's share.",
            a: "A = 30,000 × 12 = 360,000. B = 40,000 × 6 = 240,000. Ratio = 360 : 240 = 3 : 2. One block = 15,000 ÷ 5 = ₹3,000. A = 3 × 3,000 = ₹9,000 (B gets ₹6,000).",
          },
          {
            level: "Hard",
            q: "A and B invest ₹60,000 and ₹40,000 for a year. A also manages the business and takes ₹1,000 per month as salary. The yearly profit is ₹30,000. How much does each get?",
            a: "Salary = 1,000 × 12 = ₹12,000, taken first. Left = 30,000 − 12,000 = ₹18,000. Capital ratio 60 : 40 = 3 : 2, so one block = 18,000 ÷ 5 = ₹3,600. A's share = 3 × 3,600 = ₹10,800. B = 2 × 3,600 = ₹7,200. A's total = 10,800 + 12,000 = ₹22,800. Check: 22,800 + 7,200 = 30,000.",
          },
          {
            level: "Hard",
            q: "The ages of Ravi and Sita are in the ratio 4 : 7. After 5 years the ratio will be 5 : 8. Find their present ages.",
            a: "Let ages be 4k and 7k. After 5 years: (4k + 5) : (7k + 5) = 5 : 8. Cross-multiply: 8(4k + 5) = 5(7k + 5), so 32k + 40 = 35k + 25, so 3k = 15 and k = 5. Ravi = 20 years, Sita = 35 years. Check: after 5 years they are 25 and 40, ratio 25 : 40 = 5 : 8. The gap stays 15.",
          },
        ]}
      />
    </>
  );
}
