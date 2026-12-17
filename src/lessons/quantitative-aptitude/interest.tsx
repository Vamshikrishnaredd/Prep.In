import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DiffTiles, DoublingRule, EightTimes, FrequencyBars, GrowthRace, InterestDrill } from "./widgets/interest";

export default function Lesson() {
  return (
    <>
      <Lead>
        Interest is the price of using money. Simple interest (SI) charges the same rupees every year. Compound interest (CI) charges interest on the
        interest too, so it grows faster each year. Move the sliders below and watch both.
      </Lead>

      <Section id="si-vs-ci" title="Straight line against curve" eyebrow="Basics">
        <p>
          Words first. <b>Principal (P)</b> is the money you start with. <b>Rate (R)</b> is the percent per year. <b>Time (T)</b> is in years.{" "}
          <b>Amount (A)</b> is principal plus interest.
        </p>
        <Formula
          tex={String.raw`SI = \frac{P \times R \times T}{100}, \qquad A = P + SI`}
          label="Simple interest"
        />
        <Formula
          tex={String.raw`A = P\left(1 + \frac{R}{100}\right)^{T}, \qquad CI = A - P`}
          label="Compound interest"
        />
        <p>
          SI is a straight line: every year adds the same <Tex>{String.raw`\frac{PR}{100}`}</Tex>. CI is a curve: each year&apos;s interest is worked
          out on a bigger amount. Look at the highlighted column in the table. It is the extra that CI gives.
        </p>
        <GrowthRace />
        <Callout kind="pitfall" title="Year 1 is a tie">
          For 1 year, SI and CI are equal. The gap only starts from year 2. If a question asks for the CI–SI difference for 1 year, the answer is 0.
        </Callout>
      </Section>

      <Section id="difference" title="The CI minus SI difference" eyebrow="Method">
        <p>
          Exams love this one. Do not work out both. The difference is only the interest on interest. For 2 years, the first year&apos;s interest earns
          interest in year 2. That is <Tex>{String.raw`P\left(\frac{R}{100}\right)^2`}</Tex>.
        </p>
        <Formula tex={String.raw`CI - SI\ (2\text{ years}) = P\left(\frac{R}{100}\right)^2`} />
        <Formula tex={String.raw`CI - SI\ (3\text{ years}) = P\left(\frac{R}{100}\right)^2\left(3 + \frac{R}{100}\right)`} />
        <p>Change the principal and the rate. The orange tiles and the formula always agree.</p>
        <DiffTiles />
        <QuickCheck
          question="The difference between CI and SI on a sum for 2 years at 10% is ₹300. What is the sum?"
          options={["₹10,000", "₹30,000", "₹3,000", "₹15,000"]}
          answer={1}
          explanation="P × (10/100)² = 300, so P × 0.01 = 300 and P = ₹30,000."
        />
      </Section>

      <Section id="frequency" title="Compounding more often" eyebrow="Core">
        <p>
          Sometimes interest is added every 6 months or every 3 months. The rule is simple: <b>divide the rate</b> and <b>multiply the time</b> by the
          same number. Half-yearly: rate ÷ 2, periods × 2. Quarterly: rate ÷ 4, periods × 4.
        </p>
        <Formula
          tex={String.raw`A = P\left(1 + \frac{R}{100\,m}\right)^{mT}`}
          where={[
            ["m", "times compounded per year (2 for half-yearly, 4 for quarterly)"],
            ["mT", "total number of periods"],
          ]}
        />
        <p>
          The <b>effective yearly rate</b> is the plain yearly rate that gives the same result. Check it in the figure: 20% compounded half-yearly is really 21%.
        </p>
        <FrequencyBars />
      </Section>

      <Section id="doubling" title="Doubling time" eyebrow="Shortcuts">
        <p>
          At SI, doubling means the interest equals P. So <Tex>{String.raw`T = \frac{100}{R}`}</Tex> years. At CI the time is shorter. A good estimate is the{" "}
          <b>rule of 72</b>: years to double ≈ 72 ÷ R.
        </p>
        <DoublingRule />
        <p>
          At CI every doubling takes the same time. So if a sum doubles in 5 years, it is 4 times in 10 years and 8 times in 15 years. At SI it is
          different: the same sum needs 35 years to reach 8 times.
        </p>
        <EightTimes />
        <Callout kind="tip" title="Count doublings">
          2 times = 1 doubling, 4 times = 2, 8 times = 3, 16 times = 4. Multiply by the doubling time.
        </Callout>
      </Section>

      <Section id="practice" title="Practice drill" eyebrow="Practice">
        <p>Ten quick questions. Beat the clock, then read each worked solution.</p>
        <InterestDrill />
        <QuickCheck
          question="A sum becomes 3 times in 12 years at simple interest. In how many years does it become 5 times?"
          options={["20 years", "24 years", "30 years", "36 years"]}
          answer={1}
          explanation="Interest for 3 times is 2P in 12 years, so P per 6 years. For 5 times we need 4P: 4 × 6 = 24 years."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "SI and amount", body: "SI = PRT/100. A = P + SI. Same rupees each year: a straight line." },
            { title: "CI", body: "A = P(1 + R/100)^T, CI = A − P. Year 1 gives CI = SI." },
            { title: "CI − SI", body: "2 years: P(R/100)². 3 years: P(R/100)²(3 + R/100). Never find both." },
            { title: "Half-yearly and quarterly", body: "Rate ÷ 2 and periods × 2 (half-yearly). Rate ÷ 4 and periods × 4 (quarterly)." },
            { title: "Doubling", body: "SI: 100/R years. CI: about 72/R years. At CI count doublings; at SI use the interest = P rule." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Find the simple interest on ₹8,000 at 5% per year for 3 years. What is the amount?",
            a: "SI = 8000 × 5 × 3 / 100 = ₹1,200. Amount = 8000 + 1200 = ₹9,200.",
          },
          {
            level: "Easy",
            q: "Find the compound interest on ₹4,000 at 10% per year for 2 years.",
            a: "Amount = 4000 × 1.1 × 1.1 = 4000 × 1.21 = ₹4,840. CI = 4840 − 4000 = ₹840. Check with the shortcut: SI for 2 years = 800, plus 4000 × 0.01 = 40, total 840.",
          },
          {
            level: "Medium",
            q: "Find the difference between CI and SI on ₹5,000 at 10% per year for 2 years.",
            a: "CI − SI = P(R/100)² = 5000 × (0.1)² = 5000 × 0.01 = ₹50.",
          },
          {
            level: "Medium",
            q: "At simple interest a sum doubles in 8 years. In how many years does it become 4 times?",
            a: "Doubling means interest = P in 8 years, so P per 8 years. For 4 times the interest must be 3P: 3 × 8 = 24 years. (Trap: at SI it is not 16 years.)",
          },
          {
            level: "Medium",
            q: "Find the amount on ₹10,000 at 20% per year compounded half-yearly for 1 year. What is the CI?",
            a: "Half-yearly: rate = 10%, periods = 2. Amount = 10000 × 1.1 × 1.1 = ₹12,100. CI = ₹2,100. (Yearly compounding would give only ₹2,000.)",
          },
          {
            level: "Hard",
            q: "The difference between CI and SI on a sum for 3 years at 10% per year is ₹310. Find the sum.",
            a: "CI − SI = P(R/100)²(3 + R/100) = P × 0.01 × 3.1 = 0.031P. So 0.031P = 310 and P = 310 / 0.031 = ₹10,000.",
          },
        ]}
      />
    </>
  );
}
