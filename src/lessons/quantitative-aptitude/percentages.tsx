import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BaseTrap, PercentDrill, PercentGrid, PointsVsPercent, PriceConsumption, SuccessiveChange, SwapTrick } from "./widgets/percentages";

export default function Lesson() {
  return (
    <>
      <Lead>
        Percent means &quot;out of 100&quot;. Almost every exam topic uses it: profit, interest, data tables, population. Speed here comes from two
        things: knowing the fraction forms by heart, and always asking &quot;percent of what?&quot;.
      </Lead>

      <Section id="idea" title="Percent is a fraction of 100" eyebrow="Basics">
        <p>
          50% is half the grid, 25% is a quarter, 10% is one tenth. When you know the fraction, you can skip the multiplication. Shade the grid
          and watch the fraction appear.
        </p>
        <PercentGrid />
        <Callout kind="tip" title="Learn these by heart">
          1/8 = 12.5%, so 3/8 = 37.5%, 5/8 = 62.5%, 7/8 = 87.5%. Also 1/6 = 16.67%, so 5/6 = 83.33%. And 1/7 is about 14.29%.
        </Callout>
        <p>A neat trick: swap the two numbers. It is the same answer, and one form is often much easier.</p>
        <SwapTrick />
        <p>
          Try 4% of 75. Hard? Swap it: 75% of 4 = 3. Done in your head.
        </p>
      </Section>

      <Section id="successive" title="Successive changes" eyebrow="Method">
        <p>
          When a number changes twice, the second change works on the new value, not the old one. So you cannot just add the two percents.
        </p>
        <Formula
          tex={String.raw`\text{net} = a + b + \frac{ab}{100}`}
          label="Net change after two changes"
          where={[
            ["a", "first change (use a minus sign for a fall)"],
            ["b", "second change (use a minus sign for a fall)"],
          ]}
        />
        <SuccessiveChange />
        <Callout kind="pitfall" title="Rise and fall of the same percent">
          +20% then -20% is not zero. Net = 20 - 20 + (20)(-20)/100 = -4%. Start at 100: 120, then 120 x 0.8 = 96.
        </Callout>
        <p>
          A related exam favourite: the price goes up, and you want to spend the same money. You must buy less, but by how much?
        </p>
        <PriceConsumption />
        <Formula
          tex={String.raw`\text{cut in use} = \frac{r}{100+r}\times 100\%`}
          label="Price rises r%, spending kept same"
        />
        <p>
          If the price falls r%, you can buy r / (100 - r) x 100% more. Check: price falls 20%, buy 25% more.
        </p>
        <QuickCheck
          question="A price rises 50% and then falls 50%. What is the net change?"
          options={["No change", "25% loss", "25% gain", "50% loss"]}
          answer={1}
          explanation="100 becomes 150, then 75. Net = 50 - 50 + (50)(-50)/100 = -25%."
        />
      </Section>

      <Section id="base" title="The base trap" eyebrow="Traps">
        <p>
          The base is the number you divide by. It is the number right after the word &quot;than&quot; or &quot;of&quot;. Change the base and the percent
          changes, even when the gap stays the same.
        </p>
        <BaseTrap />
        <CompareTable
          head={["Sentence", "Base", "Formula"]}
          rows={[
            ["A is what % more than B", "B", <Tex key="1">{String.raw`\frac{A-B}{B}\times100`}</Tex>],
            ["B is what % less than A", "A", <Tex key="2">{String.raw`\frac{A-B}{A}\times100`}</Tex>],
            ["% change in price", "Old price", <Tex key="3">{String.raw`\frac{\text{new}-\text{old}}{\text{old}}\times100`}</Tex>],
          ]}
        />
        <Callout kind="pitfall" title="Percentage points are not percent">
          If a rate goes from 8% to 10%, it rose by 2 percentage points. As a percent change it rose 2/8 = 25%. Exams use both words, so read
          carefully.
        </Callout>
        <PointsVsPercent />
        <QuickCheck
          question="A is 25% more than B. B is what percent less than A?"
          options={["25%", "20%", "33.33%", "125%"]}
          answer={1}
          explanation="Let B = 100, so A = 125. The gap is 25, and the base is now A: 25 / 125 = 20%."
        />
      </Section>

      <Section id="practice" title="Practice drill" eyebrow="Practice">
        <p>Ten mixed questions against the clock. Use the fractions and shortcuts, not long division.</p>
        <PercentDrill />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Fractions", body: "1/8 = 12.5%, 1/6 = 16.67%, 1/7 = 14.29%, 1/9 = 11.11%, 1/11 = 9.09%." },
            { title: "Swap trick", body: "x% of y = y% of x. Pick the easier one." },
            { title: "Successive change", body: "Net = a + b + ab/100. Equal rise and fall always gives a loss of a^2/100 percent." },
            { title: "Price and use", body: "Price up r%: cut use by r/(100+r) x 100%. Price down r%: use more by r/(100-r) x 100%." },
            { title: "Base trap", body: "Divide the change by the base: the number after than, or the old value. A is p% more than B does not mean B is p% less than A." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            q: "Find 12.5% of 640.",
            level: "Easy",
            a: "12.5% = 1/8. 640 / 8 = 80.",
          },
          {
            q: "A price goes from ₹250 to ₹300. What is the percentage increase?",
            level: "Easy",
            a: "Change = 50. Base = old price 250. 50 / 250 x 100 = 20%.",
          },
          {
            q: "Mr. Reddy salary of ₹25,000 is raised by 20% and then cut by 20%. What is the new salary, and what is the net change?",
            level: "Medium",
            a: "25,000 x 1.2 = 30,000. Then 30,000 x 0.8 = 24,000. Net = 20 - 20 + (20)(-20)/100 = -4%, a loss of ₹1,000.",
          },
          {
            q: "The price of sugar rises by 25%. By what percent must a family cut its use to keep the same spending?",
            level: "Medium",
            a: "Cut = 25 / (100 + 25) x 100 = 20%. Check: price 100 to 125. To spend the same, buy 100/125 = 80% of the old amount.",
          },
          {
            q: "In an election between two candidates, the winner got 55% of the votes and won by 3,000 votes. How many votes were cast?",
            level: "Medium",
            a: "The loser got 45%. Margin = 55% - 45% = 10% of the total. 10% = 3,000, so the total is 30,000.",
          },
          {
            q: "A student who scores 35% fails by 25 marks. Another who scores 45% passes by 15 marks. What are the pass marks?",
            level: "Hard",
            a: "The two scores differ by 10% of the total, and the gap between them is 25 + 15 = 40 marks. So 10% = 40 and the total is 400. Pass marks = 35% of 400 + 25 = 140 + 25 = 165. Check: 45% of 400 = 180, and 180 - 165 = 15.",
          },
        ]}
      />
    </>
  );
}
