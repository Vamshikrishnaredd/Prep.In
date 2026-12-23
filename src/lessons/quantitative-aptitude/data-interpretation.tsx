import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DataDrill, EstimateRace, FourViews, PieBudget, QuestionLab } from "./widgets/data-interpretation";
import { LevelPractice } from "./practice/data-interpretation";

function BaseSeesaw() {
  return (
    <svg viewBox="0 0 260 112" className="h-auto w-full max-w-sm" role="img" aria-label="Two bars. 40 up to 50 is a rise of 10 over a base of 40, which is 25 percent. 50 down to 40 is a fall of 10 over a base of 50, which is 20 percent.">
      <rect x="4" y="8" width="160" height="24" rx="3" fill="#3b82f6" />
      <rect x="164" y="8" width="40" height="24" rx="3" fill="#22c55e" />
      <text x="10" y="25" fontSize="12" fill="#ffffff">40 (base)</text>
      <text x="168" y="25" fontSize="12" fill="#ffffff">+10</text>
      <text x="4" y="48" fontSize="12" fill="currentColor">Up: 10 ÷ 40 = 25%</text>
      <rect x="4" y="62" width="160" height="24" rx="3" fill="#3b82f6" />
      <rect x="164" y="62" width="40" height="24" rx="3" fill="#ef4444" />
      <text x="10" y="79" fontSize="12" fill="#ffffff">50 (base)</text>
      <text x="168" y="79" fontSize="12" fill="#ffffff">−10</text>
      <text x="4" y="102" fontSize="12" fill="currentColor">Down: 10 ÷ 50 = 20%</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Data interpretation (DI) is reading numbers from a table or a chart and answering questions about them. The
        sums are easy. The skill is finding the right cells fast and not wasting time on long division. This lesson
        shows one dataset four ways, then teaches a method you can repeat in every exam.
      </Lead>

      <BigIdea
        hook="Every DI answer is a part divided by a base: name the base first, then round until one option stands out."
        because="Percent change, share, ratio and average are all a part over a base. Most wrong answers use the wrong base or waste time on long division."
        mnemonic="Change over OLD, never over NEW."
      >
        <BaseSeesaw />
      </BigIdea>

      <Section id="views" title="One dataset, four views" eyebrow="Basics">
        <p>
          A table, a bar chart, a line chart and a pie chart can show the same numbers. A <b>table</b> gives exact
          values. A <b>bar chart</b> compares sizes. A <b>line chart</b> shows a trend over time. A <b>pie chart</b>{" "}
          shows how one total is shared.
        </p>
        <FourViews />
        <Callout kind="tip" title="Read the chart before the question">
          First read the title, the units (₹ crore? thousands? percent?) and the legend. Wrong units are the most common
          reason for a wrong answer, even when the sum is right.
        </Callout>
      </Section>

      <Section id="method" title="The 3-step method" eyebrow="Method">
        <p>For every DI question do the same three things:</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            <b>Find</b> the exact cells or bars the question talks about.
          </li>
          <li>
            <b>Choose</b> the formula (percent change, ratio, average, share).
          </li>
          <li>
            <b>Calculate</b> only as much as the options need.
          </li>
        </ol>
        <Formula
          tex={String.raw`\%\text{ change}=\frac{\text{new}-\text{old}}{\text{old}}\times 100`}
          label="Percentage change"
          where={[
            ["\\text{old}", "the earlier value (the base)"],
            ["\\text{new}", "the later value"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="A share in a budget goes from 20% to 25%. What is its percent growth?"
          options={["5%", "20%", "25%", "125%"]}
          answer={2}
          explanation="The share moved 5 percentage points. Percent growth = 5 ÷ 20 × 100 = 25%, because the old value 20 is the base. Try your own numbers in the lab below."
        />
        <QuestionLab />
        <Trap
          title="The same gap of 10 always means the same percent"
          wrong="Sales go 40 to 50: up 10, which is 25%. So 50 back to 40 is down 10, also 25%."
          right="Divide by the old value each time. 40 to 50: 10 ÷ 40 = 25%. 50 to 40: 10 ÷ 50 = 20%."
          why="When the direction flips, the old value changes, so the base changes too."
        />
      </Section>

      <Section id="pie" title="Pie charts: percent, degrees, rupees" eyebrow="Pie charts">
        <p>
          A full pie is 100% and also 360 degrees. So <b>1% = 3.6 degrees</b>. Many exam pies give angles, and you must
          change them to a share of the total.
        </p>
        <Formula
          tex={String.raw`\text{share}=\frac{\text{angle}}{360}\qquad \text{value}=\frac{\text{angle}}{360}\times \text{total}`}
          label="Angle to value"
        />
        <PieBudget />
        <QuickCheck
          question="In a pie chart, Rent has an angle of 144 degrees. What percent of the budget is Rent?"
          options={["36%", "40%", "44%", "14.4%"]}
          answer={1}
          explanation="144 / 360 = 0.4 = 40%. Or divide the angle by 3.6: 144 / 3.6 = 40."
        />
      </Section>

      <Section id="estimate" title="Estimate, do not compute" eyebrow="Speed">
        <p>
          Exam options are usually far apart. So you rarely need the exact answer. Round both numbers to friendly
          values, divide, and pick the nearest option. For <Tex>{String.raw`\frac{2387}{9612}`}</Tex> use{" "}
          <Tex>{String.raw`\frac{2400}{9600}=\frac14=25\%`}</Tex>.
        </p>
        <EstimateRace />
        <Callout kind="tip" title="Look at the options first">
          If the options are 20%, 25%, 30%, 35%, the gaps are 5 points. An estimate with an error under 2.5 points is
          enough. If the options are 24.6%, 24.8%, 25.0%, you must compute properly.
        </Callout>
        <Trap
          title="Rounding hard is always safe"
          wrong="Options: 24.6%, 24.8%, 25.0%. Round 2387 ÷ 9612 to 2400 ÷ 9600 = 25%. Pick 25.0%."
          right="The options are only 0.2 apart, so compute: 2387 ÷ 9612 = 24.8%."
          why="Rounding moved the answer by about 0.17 points, almost as big as the 0.2 gap between options. Round both numbers the same way, and round less when options are close."
        />
      </Section>

      <Section id="practice" title="Practice" eyebrow="Drill">
        <p>Ten questions with the table inside the question. Check your time and your method.</p>
        <DataDrill />
        <QuickCheck
          question="Sales rise from ₹250 crore to ₹300 crore. What is the percentage growth?"
          options={["16.7%", "20%", "25%", "50%"]}
          answer={1}
          explanation="Change = 50. Old = 250. 50 / 250 × 100 = 20%. Dividing by 300 gives the wrong answer 16.7%."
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
            { front: "What is the percent change formula?", back: "(new − old) ÷ old × 100. The base is always the old value." },
            { front: "In a pie chart, how many degrees is 1%?", back: "3.6°, because 360 ÷ 100 = 3.6. Share = angle ÷ 360." },
            { front: "How do you simplify the ratio of two totals?", back: "Add each full row or column first, then divide both by their HCF. 270 : 210 becomes 9 : 7." },
            { front: "A pie slice is 90° of a ₹48,000 budget. What is its value?", back: "90 ÷ 360 = ¼. One quarter of ₹48,000 = ₹12,000." },
            { front: "Why is 40 to 50 a 25% rise but 50 to 40 a 20% fall?", back: "The base changes. Up: 10 ÷ 40 = 25%. Down: 10 ÷ 50 = 20%. Always divide by the starting value." },
            { front: "Why can you estimate when the options are 5 points apart?", back: "An error under 2.5 points still leaves one option nearest. 2387 ÷ 9612 is about 2400 ÷ 9600 = 25%." },
            { front: "A share goes from 20% to 25%. Is that a 5% rise?", back: "No. It is 5 percentage points. The percent rise is 5 ÷ 20 × 100 = 25%." },
            { front: "Options are 24.6%, 24.8%, 25.0%. Can you round to 25%?", back: "No. The options are 0.2 apart, so compute exactly: 2387 ÷ 9612 = 24.8%." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/percentages", title: "Percentages", why: "Percent change and the base idea come from here." },
            { href: "/quantitative-aptitude/ratio-proportion", title: "Ratio and proportion", why: "DI ratios are two totals divided by their HCF." },
            { href: "/quantitative-aptitude/averages", title: "Averages", why: "A DI average is a total over a count." },
            { href: "/quantitative-aptitude/simplification", title: "Simplification", why: "Rounding to friendly numbers is the estimation skill." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Units first", body: "Read title, units and legend before anything. ₹ crore, thousands and percent change the answer." },
            { title: "Percent change", body: "(new − old) / old × 100. The base is always the old value. Percentage points are not percent." },
            { title: "Ratio and average", body: "Add the full row or column first. Ratio: divide by the HCF. Average: total / number of items." },
            { title: "Pie chart", body: "1% = 3.6 degrees. Share = angle / 360. Value = share × total. Check the shares add up to 100%." },
            { title: "Estimate", body: "Round to friendly numbers (2387 / 9612 is about 2400 / 9600 = 25%). Check the gap between options before computing." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: (
              <>
                Sales: 2022 = ₹400 lakh, 2023 = ₹500 lakh. What is the percentage increase?
              </>
            ),
            a: "Change = 500 − 400 = 100. Divide by the old value: 100 / 400 × 100 = 25%.",
          },
          {
            level: "Easy",
            q: "A family spends ₹48,000 a month. The pie chart shows Rent as 90 degrees. How much is the rent?",
            a: "90 / 360 = 1/4. One quarter of 48,000 = ₹12,000.",
          },
          {
            level: "Medium",
            q: (
              <>
                Company X output (units): 2019 = 120, 2020 = 150, 2021 = 90, 2022 = 180, 2023 = 210. (a) Find the
                average. (b) In which year was the growth over the previous year the largest in percent?
              </>
            ),
            a: (
              <>
                (a) Sum = 120 + 150 + 90 + 180 + 210 = 750. Average = 750 / 5 = 150. (b) Growth: 2020 = 30/120 = 25%.
                2021 falls. 2022 = 90/90 = 100%. 2023 = 30/180 = 16.7%. The largest is 2022 (100%).
              </>
            ),
          },
          {
            level: "Medium",
            q: (
              <>
                Sales (₹ crore) of P: 60, 90, 120 and of Q: 50, 70, 90 in 2021, 2022, 2023. Find the ratio of the total of
                P to the total of Q.
              </>
            ),
            a: "P = 60 + 90 + 120 = 270. Q = 50 + 70 + 90 = 210. Ratio = 270 : 210. The HCF is 30, so the ratio is 9 : 7.",
          },
          {
            level: "Hard",
            q: (
              <>
                A pie chart of a ₹1,20,000 budget: Food 25%, Rent 30%, Travel 15%, Education 20%, Others 10%. Next year
                Food rises by 20% and Rent falls by 10%. The others stay the same. What is the new total?
              </>
            ),
            a: "Food = 25% of 1,20,000 = 30,000. It rises by 20%: +6,000. Rent = 30% of 1,20,000 = 36,000. It falls by 10%: −3,600. Net change = +2,400. New total = 1,20,000 + 2,400 = ₹1,22,400.",
          },
          {
            level: "Hard",
            q: (
              <>
                Production (tonnes) of three firms in 2021: A = 2,980, B = 4,010, C = 3,020. Approximately what percent of
                the total is A? Options: 20%, 25%, 30%, 35%.
              </>
            ),
            a: "The options are 5 points apart, so estimate. Total = 2,980 + 4,010 + 3,020 = 10,010, about 10,000. A is about 3,000. 3,000 / 10,000 = 30%. The exact value is 29.77%, so the answer is 30%.",
          },
        ]}
      />
    </>
  );
}
