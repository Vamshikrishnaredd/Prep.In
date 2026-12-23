import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DiffTiles, DoublingRule, EightTimes, FrequencyBars, GrowthRace, InterestDrill } from "./widgets/interest";
import { LevelPractice } from "./practice/interest";

function InterestPicture() {
  const si = [50, 50, 50];
  const ci = [50, 55, 60];
  const siVal = ["100", "100", "100"];
  const ciVal = ["100", "110", "121"];
  return (
    <svg viewBox="0 0 260 130" className="h-auto w-full max-w-sm" role="img" aria-label="Interest earned each year on 1000 rupees at 10 percent. Simple interest bars are all the same height. Compound interest bars grow each year.">
      <text x="10" y="14" fontSize="11" fill="currentColor">SI: same each year</text>
      <text x="140" y="14" fontSize="11" fill="currentColor">CI: climbing</text>
      {si.map((h, i) => (
        <g key={`s${i}`}>
          <rect x={10 + i * 36} y={95 - h} width="28" height={h} rx="3" fill="#3b82f6" />
          <text x={24 + i * 36} y={90 - h} fontSize="10" textAnchor="middle" fill="currentColor">{siVal[i]}</text>
          <text x={24 + i * 36} y="110" fontSize="10" textAnchor="middle" fill="currentColor">{`Y${i + 1}`}</text>
        </g>
      ))}
      {ci.map((h, i) => (
        <g key={`c${i}`}>
          <rect x={140 + i * 36} y={95 - h} width="28" height={h} rx="3" fill="#f97316" />
          <text x={154 + i * 36} y={90 - h} fontSize="10" textAnchor="middle" fill="currentColor">{ciVal[i]}</text>
          <text x={154 + i * 36} y="110" fontSize="10" textAnchor="middle" fill="currentColor">{`Y${i + 1}`}</text>
        </g>
      ))}
      <text x="130" y="126" fontSize="9" textAnchor="middle" fill="currentColor">₹1,000 at 10%: interest earned in each year (₹)</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Interest is the price of using money. Simple interest (SI) charges the same rupees every year. Compound interest (CI) charges interest on the
        interest too, so it grows faster each year. Move the sliders below and watch both.
      </Lead>

      <BigIdea
        hook="Simple interest pays the same rupees every year; compound interest also pays interest on the interest, so it snowballs."
        because="CI adds each year's interest to the money before the next year starts. So every year's interest is worked out on a bigger amount."
        mnemonic="SI = Same each year. CI = Climbing each year."
      >
        <InterestPicture />
      </BigIdea>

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
        <Trap
          title="CI is already bigger than SI after 1 year"
          wrong="₹10,000 at 10% for 1 year: CI must be more than SI, so CI is about ₹1,100."
          right="Both give ₹1,000. Interest on interest needs a year-1 interest to start from, so the gap begins in year 2. CI − SI for 1 year = 0."
          why="In year 1 there is no earlier interest to earn interest on."
        />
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
        <QuickCheck
          kind="predict"
          question="At simple interest a sum doubles in 5 years. In how many years does it become 8 times?"
          options={["15 years", "20 years", "35 years", "40 years"]}
          answer={2}
          explanation="Doubling means interest = P in 5 years, so P per 5 years. 8 times needs interest 7P: 7 × 5 = 35 years. (15 years is the CI answer, 3 doublings.) The figure below shows both."
        />
        <p>
          At CI every doubling takes the same time. So if a sum doubles in 5 years, it is 4 times in 10 years and 8 times in 15 years. At SI it is
          different: the same sum needs 35 years to reach 8 times.
        </p>
        <EightTimes />
        <Trap
          title="At SI, 4 times takes twice as long as doubling"
          wrong="Doubles in 8 years, so 4 times in 8 × 2 = 16 years."
          right="At SI interest is P per 8 years. 4 times needs interest 3P, so 3 × 8 = 24 years."
          why="At SI you add equal slices of P each time. Doubling the time does not double the multiple."
        />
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
            { front: "SI on ₹8,000 at 5% for 3 years?", back: "SI = P × R × T ÷ 100 = 8000 × 5 × 3 ÷ 100 = ₹1,200. Amount = ₹9,200." },
            { front: "Amount formula for compound interest?", back: "A = P(1 + R/100)^T, and CI = A − P. Year 1 gives CI = SI." },
            { front: "CI − SI for 2 years?", back: "P(R/100)². Do not work out both. For 3 years: P(R/100)²(3 + R/100)." },
            { front: "How do you handle half-yearly or quarterly compounding?", back: "Divide the rate and multiply the periods. Half-yearly: rate ÷ 2, periods × 2. Quarterly: rate ÷ 4, periods × 4." },
            { front: "Why is CI bigger than SI from year 2?", back: "Each year's interest is added to the money, so the next year earns interest on it too. SI never does this." },
            { front: "Why is CI − SI for 2 years equal to P(R/100)²?", back: "The only extra is year 1's interest (PR/100) earning interest in year 2: PR/100 × R/100 = P(R/100)²." },
            { front: "At SI a sum doubles in 8 years. Is 4 times in 16 years?", back: "No. Interest is P per 8 years. 4 times needs 3P, so 3 × 8 = 24 years." },
            { front: "At CI a sum doubles in 5 years. Time to become 8 times?", back: "8 = 2 × 2 × 2, three doublings: 3 × 5 = 15 years. Rule of 72: doubling time ≈ 72 ÷ R." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/percentages", title: "Percentages", why: "Rate R is a percent of the principal, and each CI year is a percent increase on the last amount." },
            { href: "/quantitative-aptitude/profit-loss", title: "Profit and loss", why: "Repeated percent changes multiply, the same way (1 + R/100) is multiplied each year." },
            { href: "/quantitative-aptitude/ratio-proportion", title: "Ratio and proportion", why: "SI is directly proportional to P, R and T; that is why ratio tricks work on it." },
          ]}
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
