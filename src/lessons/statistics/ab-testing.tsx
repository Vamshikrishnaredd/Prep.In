import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CupedDemo, MultipleTesting, NoveltyEffect, PeekingSimulator, SampleSizeCalculator, ShipItScorecard, SrmCheck } from "./widgets/ab-testing";

/** A coin splits one crowd. 1 buyer = 0.6 px: bars of 100 and 120, luck bracket of ±15. */
function CoinSplitPicture() {
  return (
    <svg
      viewBox="0 0 260 204"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A coin splits visitors into two groups. The old button gets 100 buyers and the new button gets 120. The gap of 20 is compared with a luck gap of about 15."
    >
      {[106, 118, 130, 142, 154].map((x) => (
        <circle key={x} cx={x} cy={9} r={4} fill="#a1a1aa" />
      ))}
      <text x={166} y={13} fontSize={10} fill="#52525b">
        visitors
      </text>
      <circle cx={130} cy={34} r={15} fill="#fde68a" stroke="#d97706" strokeWidth={1.5} />
      <text x={130} y={37} fontSize={10} textAnchor="middle" fill="#92400e">
        coin
      </text>
      <line x1={114} y1={40} x2={76} y2={62} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={146} y1={40} x2={184} y2={62} stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={65} y={76} fontSize={11} textAnchor="middle" fill="#52525b">
        old button
      </text>
      <text x={195} y={76} fontSize={11} textAnchor="middle" fill="#15803d">
        new button
      </text>
      <rect x={45} y={120} width={40} height={60} fill="#a1a1aa" />
      <rect x={175} y={120} width={40} height={60} fill="#16a34a" />
      <rect x={175} y={108} width={40} height={12} fill="#ea580c" />
      <text x={65} y={114} fontSize={11} textAnchor="middle" fill="#18181b">
        100 buy
      </text>
      <text x={195} y={102} fontSize={11} textAnchor="middle" fill="#18181b">
        120 buy
      </text>
      <line x1={85} y1={120} x2={175} y2={120} stroke="#71717a" strokeDasharray="3 3" />
      <line x1={130} y1={111} x2={130} y2={129} stroke="#4f46e5" strokeWidth={2} />
      <line x1={124} y1={111} x2={136} y2={111} stroke="#4f46e5" strokeWidth={2} />
      <line x1={124} y1={129} x2={136} y2={129} stroke="#4f46e5" strokeWidth={2} />
      <text x={130} y={144} fontSize={10} textAnchor="middle" fill="#4338ca">
        luck ±15
      </text>
      <text x={220} y={117} fontSize={10} fill="#c2410c">
        gap 20
      </text>
      <line x1={30} y1={180} x2={230} y2={180} stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={130} y={197} fontSize={11} textAnchor="middle" fill="#18181b">
        Is the gap bigger than luck?
      </text>
    </svg>
  );
}

export default function AbTesting() {
  return (
    <>
      <Lead>
        <p>
          A shop app has a new green Buy button. Does it sell more than the old one? You could switch today and compare with last week. But last week
          may have had a sale, a holiday or different shoppers.
        </p>
        <p>
          An <strong>A/B test</strong> shows both buttons at the same time and lets a coin decide who sees which. Then it asks: is the gap bigger than
          luck alone would make?
        </p>
      </Lead>

      <BigIdea
        hook="Let a coin decide who sees what, then ask whether the gap is bigger than luck."
        because="The coin makes the two groups alike in everything except the button, apart from chance. So a gap far bigger than chance points to the button."
      >
        <CoinSplitPicture />
      </BigIdea>

      <Section id="by-hand" title="Two buttons, 2,000 visitors" eyebrow="Start here">
        <p>A coin toss decides which button each visitor sees. Here is what happens.</p>
        <CompareTable
          head={["Button", "Visitors", "Buyers", "Share"]}
          rows={[
            ["Old", "1,000", "100", "10%"],
            ["New", "1,000", "120", "12%"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="The new button sold 20% more. Is that enough to switch?"
          options={["Yes: 20% more is a big jump", "Not yet: luck alone could make a gap like this", "No: the new button is clearly worse"]}
          answer={1}
          explanation="Not yet. The numbers are small, so the gap could easily be luck. The steps below count how much luck there is."
        />
        <StepsList
          items={[
            { title: "Find the real gap", body: "120 − 100 = 20 buyers." },
            {
              title: "Count the luck",
              body: "Two equally good buttons would still not get exactly the same number of buyers. For counts like these, the gap that luck alone makes is about √(100 + 120) ≈ 15 buyers.",
            },
            {
              title: "Compare the two",
              body: "20 ÷ 15 is about 1.3 luck gaps. We want about 2 or more before we believe it. Luck alone gives a gap at least this big about 15% of the time.",
            },
            {
              title: "Try ten times the visitors",
              body: "Same shares: 1,000 of 10,000 against 1,200 of 10,000. The luck gap is √2,200 ≈ 47. The real gap is 200, more than 4 luck gaps. Now you can believe it.",
            },
          ]}
        />
        <Callout kind="note" title="Going deeper: the square-root shortcut and the exact test">
          <p>
            √(buyers A + buyers B) works when the groups are equal in size and few buy. The exact test, later, gives z = 1.43 and p = 0.15 for the small
            test. For the big one, z = 4.52. z counts the luck gaps. p says how often luck alone gives a gap this big, either way.
          </p>
        </Callout>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The group that sees the old button", "control (group A)"],
            ["The group that sees the new button", "treatment (group B)"],
            ["The coin toss", "randomisation"],
            ["The share that buys", "conversion rate"],
            ["The luck gap, or wobble, of the difference", "standard error (SE)"],
            ["The number of visitors", "sample size"],
            ["The smallest gap worth finding", "minimum detectable effect (MDE)"],
          ]}
        />
      </Section>

      <Section id="design" title="Design: decide everything before launch" eyebrow="Basics">
        <p>
          Change the rules after seeing the numbers, and you can make almost any result look like a win. So write these down before the first visitor
          arrives. This is a <strong>hypothesis test</strong>: you start by assuming the button changes nothing, then check whether the data make that
          hard to believe.
        </p>
        <StepsList
          items={[
            {
              title: "Hypothesis and primary metric (OEC)",
              body: "Pick the one number that decides. It is called the overall evaluation criterion (OEC). Choose one that shows real value: purchases per user, not clicks.",
            },
            {
              title: "Randomisation unit",
              body: "What does the coin toss for? Usually each user, so one person always sees the same button. Measure per user too. Otherwise you need a correction (the delta method, below).",
            },
            {
              title: "Guardrail metrics",
              body: "Numbers that must not get worse: page speed, crashes, revenue, unsubscribes. For each, say how much harm you can accept (its tolerance).",
            },
            {
              title: "α, power and the minimum detectable effect (MDE)",
              body: "α (“alpha”) is the share of false alarms you accept, usually 5%. Power is the chance of noticing a real effect, usually 80%. The MDE is the smallest gain worth finding.",
            },
            {
              title: "Duration",
              body: "Run whole weeks, because weekends differ from weekdays. Run long enough to reach the sample size and for the excitement of something new to fade.",
            },
          ]}
        />

        <SubHeading>How many users?</SubHeading>
        <p>
          A small gap is hard to see through luck, so it needs more people. Each group in a test is also called an <strong>arm</strong>. Here is a
          quick rule for the size of one arm, when α = 5% and power = 80%.
        </p>
        <Formula
          label="Quick rule: users per arm"
          tex={String.raw`n \approx \frac{16\,p(1-p)}{\delta^2}`}
          where={[
            [String.raw`n`, "users needed in each arm"],
            [String.raw`p`, "the conversion rate now"],
            [String.raw`\delta`, "“delta”: the smallest gap worth finding, as a fraction"],
          ]}
        >
          <strong>In words:</strong> to see 10% rise to 11%, take 16 × 0.10 × 0.90 ÷ 0.01² = 14,400 users in each arm. To see 10% rise to only 10.5%,
          the gap is half as big, so you need four times as many: 57,600.
        </Formula>
        <p>
          A rise from 10% to 11% is +1 <strong>percentage point</strong> (the <strong>absolute</strong> lift). It is also a 10% rise on the old rate
          (the <strong>relative</strong> lift). Always say which one you mean.
        </p>
        <Formula
          label="Going deeper: the full sample size formula"
          tex={String.raw`n = \frac{\Big(z_{1-\alpha/2}\sqrt{2\bar p(1-\bar p)} + z_{1-\beta}\sqrt{p_1(1-p_1)+p_2(1-p_2)}\Big)^2}{(p_2-p_1)^2} \approx \frac{16\,p(1-p)}{\delta^2}`}
          phoneTex={String.raw`\begin{aligned} n &= \frac{(a+b)^2}{(p_2-p_1)^2}\\ a &= z_{1-\alpha/2}\sqrt{2\bar p(1-\bar p)}\\ b &= z_{1-\beta}\sqrt{p_1q_1+p_2q_2}\\ q &= 1-p\\ n &\approx 16\,p(1-p)/\delta^2 \end{aligned}`}
          where={[
            [String.raw`p_1, p_2`, "the old rate and the hoped-for rate"],
            [String.raw`\bar p`, "their average"],
            [String.raw`z_{1-\alpha/2}`, "1.96 for α = 0.05: the bar for a false alarm, counted in wobbles"],
            [String.raw`z_{1-\beta}`, "0.84 for 80% power. β (“beta”) is the chance of missing a real effect"],
          ]}
        >
          <strong>In words:</strong> for 10% → 11% this gives about 14,750 users per arm, close to the quick 14,400. For 10% → 10.5% it gives about
          57,800. The 16 is 2 × (1.96 + 0.84)², rounded up.
        </Formula>
        <p>Move the sliders below. Make the smallest gap half as big and watch the users needed.</p>
        <SampleSizeCalculator />
        <QuickCheck
          question="Your test is sized to detect a 2% relative lift. Leadership now wants to detect a 1% lift with the same α and power. Roughly how much more traffic do you need?"
          options={["2× as much", "√2 ≈ 1.4× as much", "About 4× as much", "The same: α and power didn't change"]}
          answer={2}
          explanation="The gap is squared, so half the gap needs four times the users. So “can we detect 0.1%?” often gets “not with our traffic”. CUPED, below, wins some back."
        />
        <p>Python can do the same sum. Its answer differs a little because it measures the gap on a slightly different scale.</p>
        <CodeBlock
          title="Sample size in Python"
          code={`from statsmodels.stats.power import NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize

p1, p2 = 0.10, 0.11                    # old rate, hoped-for rate
shortcut = 16 * p1 * (1 - p1) / (p2 - p1) ** 2

h = proportion_effectsize(p2, p1)      # Cohen's h: the gap on a special scale
n = NormalIndPower().solve_power(effect_size=h, alpha=0.05, power=0.8,
                                 ratio=1.0, alternative="two-sided")
print("quick rule:", round(shortcut))
print("library:   ", round(n))`}
          output={`quick rule: 14400
library:    14744`}
        />
      </Section>

      <Section id="run" title="Run: check the split, don't peek" eyebrow="Core">
        <SubHeading>Sample ratio mismatch (SRM)</SubHeading>
        <p>
          A fair coin tossed 2,000 times should give about 1,000 heads. If it gives 1,100, something is wrong. So before you read any result, count the
          users in each group. A split that is too far from what you set is a <strong>sample ratio mismatch</strong>, or SRM.
        </p>
        <p>
          The <strong>chi-square test</strong> (χ², say “kai square”) scores how far the counts are from the plan.
        </p>
        <Formula
          label="SRM chi-square test (2 arms, 1 degree of freedom)"
          tex={String.raw`\chi^2 = \sum_{\text{arms}} \frac{(O - E)^2}{E}, \qquad E = N \cdot q_{\text{arm}}`}
          where={[
            [String.raw`O`, "users you observed in the arm"],
            [String.raw`E`, "users you expected there"],
            [String.raw`N`, "all users in the test"],
            [String.raw`q_{\text{arm}}`, "the share you set for that arm, such as 0.5"],
            [String.raw`\textstyle\sum`, "add up over the arms"],
          ]}
        >
          <strong>In words:</strong> for each arm, take (seen − expected)² ÷ expected, then add. Counts of 1,100 and 900 give 100² ÷ 1,000 + 100² ÷
          1,000 = 20. A fair coin almost never does that (p is about 0.000008). Our 1,000 and 1,000 give 0.
        </Formula>
        <p>Most teams raise the alarm when p &lt; 0.001. This is stricter than 0.05, because it runs on every test and false alarms are costly.</p>
        <p>Try the three buttons below. See how the same small gap turns into an alarm when there are more users.</p>
        <SrmCheck />
        <p>
          SRM usually means a bug. A redirect loses slow phones in one group. A bot filter removes more users from one side. A crash stops the logging.
          A second coin toss moves some users to the other group. The missing users are not a random lot, so every number may be off, and you don&apos;t know which way.
        </p>

        <SubHeading>The peeking problem</SubHeading>
        <p>
          A 5% false alarm rate holds for <em>one</em> look, at the sample size you planned. Look every day and stop at the first “win”, and you get many
          chances to be fooled. This is called <strong>peeking</strong>.
        </p>
        <p>
          An <strong>A/A test</strong> shows the same button to both groups, so any “win” in it is false.
        </p>
        <QuickCheck
          kind="predict"
          question="An A/A test is checked every day for 4 weeks and stopped at the first p < 0.05. Roughly what fraction of such tests end with a 'significant' result?"
          options={["5%, because α = 0.05", "About 1%, because the checks are linked", "Roughly 25–30%", "100%: every test crosses in time"]}
          answer={2}
          explanation="About 27% with 28 daily looks, and 13% with 4 weekly ones. With no end date it would reach 100%. The figure below shows why."
        />
        <p>
          The p-value of two equal buttons does not sit still near 1. It wanders up and down as data arrive. Press the buttons and count how often it
          dips below 0.05.
        </p>
        <PeekingSimulator />
        <Trap
          title="“p < 0.05 today, so we can stop”"
          wrong="Check daily for 4 weeks and ship at the first p < 0.05. False alarms: about 27%."
          right="Decide once, at the planned end. False alarms: about 5%."
          why="Each extra look is one more lottery ticket for a lucky dip."
        />
        <Callout kind="tip" title="What to say when the PM wants to stop early">
          <p>“We can look, but not decide, unless we planned for it.” There are three honest choices:</p>
          <ul>
            <li>
              <strong>Fixed horizon:</strong> decide once, at the planned number of users.
            </li>
            <li>
              <strong>Group sequential design:</strong> plan a few looks and share the 5% among them. This is <strong>alpha spending</strong>, like a
              budget of false alarms. O&apos;Brien–Fleming limits spend very little early, so an early stop needs very strong evidence.
            </li>
            <li>
              <strong>Always-valid methods</strong> (mSPRT, confidence sequences): built so that you may look at any time.
            </li>
          </ul>
          <p>Stopping early because a guardrail shows harm is fine, and should be automatic.</p>
        </Callout>
        <Callout kind="note" title="Going deeper: with no end date">
          <p>The law of the iterated logarithm says that a random walk in time crosses any fixed z limit, given unlimited looks.</p>
        </Callout>
      </Section>

      <Section id="time-effects" title="Time effects: novelty and change aversion" eyebrow="Advanced">
        <p>
          People react to change itself. A shiny new button gets curious taps that soon fade. This is the <strong>novelty effect</strong>. A moved
          button can annoy regular users until they get used to it. This is <strong>change aversion</strong>, also called the primacy effect. Either
          way, the first days are not how things will stay.
        </p>
        <p>Drag the blue handle in the figure. Compare what you would report on day 7 and on day 42.</p>
        <NoveltyEffect />
        <ul>
          <li>
            <strong>Detect it:</strong> plot the gap for each day, not only the running total. A gap that keeps shrinking or growing is the sign.
          </li>
          <li>
            <strong>Separate cohorts</strong> (groups of users): compare users by the day they first saw the change. Or look at new users only, who have
            no old habit.
          </li>
          <li>
            <strong>Run long enough:</strong> at least 1–2 full weeks, longer when habits are strong. A <strong>holdout</strong> (a few users kept on the
            old version) lets you measure the effect months later.
          </li>
        </ul>
      </Section>

      <Section id="analyze" title="Analyze: many metrics, guardrails and the call" eyebrow="Advanced">
        <p>
          At the end, do the exact version of your luck count. It divides the gap by its wobble and is called the{" "}
          <strong>two-proportion z-test</strong>.
        </p>
        <Formula
          label="Two-proportion z-test"
          tex={String.raw`z = \frac{\hat p_B - \hat p_A}{\sqrt{\hat p(1-\hat p)\left(\frac1{n_A}+\frac1{n_B}\right)}}`}
          where={[
            [String.raw`\hat p_A, \hat p_B`, "the share that bought in each group (the hat means “from our sample”)"],
            [String.raw`\hat p`, "the pooled share: both groups put together"],
            [String.raw`n_A, n_B`, "visitors in each group"],
          ]}
        >
          <strong>In words:</strong> pooled share = 220 ÷ 2,000 = 0.11. Wobble = √(0.11 × 0.89 × (1/1,000 + 1/1,000)) = 0.014, or 14 buyers in 1,000.
          So z = 0.02 ÷ 0.014 = 1.43.
        </Formula>
        <p>
          You also want a range for the true gap. A <strong>95% confidence interval</strong> (CI) comes from a recipe that catches the true value in 95
          of 100 tests.
        </p>
        <Formula
          label="95% confidence interval for the gap"
          tex={String.raw`(\hat p_B-\hat p_A) \pm 1.96\sqrt{\tfrac{\hat p_A(1-\hat p_A)}{n_A}+\tfrac{\hat p_B(1-\hat p_B)}{n_B}}`}
          where={[
            [String.raw`\pm`, "go this far below and above"],
            [String.raw`1.96`, "the number of wobbles that covers 95%"],
          ]}
        >
          <strong>In words:</strong> 0.02 ± 1.96 × 0.014 runs from about −0.7 to +4.7 percentage points. Zero is inside, so “no difference” is still
          possible.
        </Formula>
        <Callout kind="note" title="Going deeper: pooled or separate rates, and ratio metrics">
          <p>
            The test uses the pooled share <Tex>{String.raw`\hat p`}</Tex> because it starts from “both buttons have one true rate”. That starting point is the{" "}
            <strong>null hypothesis</strong>, H₀. The interval uses separate shares, because it measures the gap without assuming that.
          </p>
          <p>
            Some metrics are one total divided by another, such as clicks per page view, while the coin was tossed per user. Page views from one person
            are alike, so the plain formula gives a range that is usually too narrow. Use the <strong>delta method</strong>, a formula for the wobble of
            such a ratio. Or use a <strong>bootstrap</strong> over users: redraw users at random many times and see how much the answer moves.
          </p>
        </Callout>

        <SubHeading>Many metrics: control the false discoveries</SubHeading>
        <p>
          Buy 20 lottery tickets and one may win by luck. A test report has many metrics and user groups. Check 20 independent metrics that did not move,
          each at 5%. The chance of at least one false alarm is 1 − 0.95²⁰ = 64%.
        </p>
        <p>
          There are two common fixes. <strong>Bonferroni</strong> divides α by the number of metrics m. <strong>Benjamini–Hochberg</strong> (BH) sorts
          the p-values and gives each rank its own limit. Press the buttons below and see how many real effects each one finds.
        </p>
        <MultipleTesting />
        <CompareTable
          head={["", "Bonferroni", "Benjamini–Hochberg"]}
          rows={[
            ["Controls", "Family-wise error: the chance of even one false win stays at most α", "False discovery rate: the expected share of false wins among all wins stays at most α"],
            ["Rule", "Call it a win if p < α/m", "Sort the p-values. Find the largest rank i with p₍ᵢ₎ ≤ iα/m. Ranks 1 to i are wins."],
            ["Power", "Low when m is large", "Much higher, and it grows with the number of real effects"],
            ["Use for", "A few metrics that decide something big", "Exploring many metrics or user groups"],
          ]}
          caption="m = number of metrics. p₍ᵢ₎ = the i-th smallest p-value."
        />

        <SubHeading>Guardrails and the decision</SubHeading>
        <p>
          A “significant” main number is not enough to ship. Check the split (SRM) first, then the main metric, then every guardrail against the limit
          you agreed on. Try it on the four reports below.
        </p>
        <ShipItScorecard />
        <p>Here is the whole analysis of our button test. The five side metrics are made up for the example.</p>
        <CodeBlock
          title="Analysis in Python: z-test, CI and BH correction"
          code={`from scipy.stats import chisquare
from statsmodels.stats.proportion import proportions_ztest, confint_proportions_2indep
from statsmodels.stats.multitest import multipletests

n_a, conv_a = 1000, 100   # old button
n_b, conv_b = 1000, 120   # new button

# 1. Was the split fair? (alarm if p < 0.001)
srm_p = chisquare([n_a, n_b], f_exp=[(n_a + n_b) / 2] * 2).pvalue
print(f"SRM p = {srm_p:.3f}")

# 2. Main metric
z, p = proportions_ztest([conv_b, conv_a], [n_b, n_a])
lo, hi = confint_proportions_2indep(conv_b, n_b, conv_a, n_a, compare="diff", method="wald")
print(f"z = {z:.2f}, p = {p:.3f}")
print(f"95% CI: {lo:+.4f} to {hi:+.4f}")

# Same shares, ten times the visitors
z10, p10 = proportions_ztest([1200, 1000], [10000, 10000])
print(f"z = {z10:.2f}, p = {p10:.6f}")

# 3. Side metrics: control the false discovery rate
p_values = [0.004, 0.015, 0.045, 0.200, 0.600]
reject, p_adj, _, _ = multipletests(p_values, alpha=0.05, method="fdr_bh")
print(reject.tolist())`}
          output={`SRM p = 1.000
z = 1.43, p = 0.153
95% CI: -0.0074 to +0.0474
z = 4.52, p = 0.000006
[True, True, False, False, False]`}
          highlightLines={[10]}
        />
        <p>Three side metrics are below 0.05, but two survive.</p>
      </Section>

      <Section id="cuped" title="Variance reduction with CUPED" eyebrow="Advanced">
        <p>
          Some people buy a lot and some rarely, before any test. That habit makes the numbers jumpy. So compare each user with their own past. Someone
          who spent a lot last month was likely to spend a lot anyway, so take that part out.
        </p>
        <p>
          This is <strong>CUPED</strong> (Controlled-experiment Using Pre-Experiment Data). It lowers the <strong>variance</strong>, which is the
          wobble squared.
        </p>
        <Formula
          label="CUPED"
          tex={String.raw`Y^{\text{cuped}}_i = Y_i - \theta\,(X_i - \bar X),\qquad \theta = \frac{\operatorname{Cov}(X, Y)}{\operatorname{Var}(X)},\qquad \operatorname{Var}\big(Y^{\text{cuped}}\big) = (1-\rho^2)\operatorname{Var}(Y)`}
          phoneTex={String.raw`\begin{aligned} Y^{\text{cuped}}_i &= Y_i - \theta\,(X_i - \bar X)\\ \theta &= \operatorname{Cov}(X,Y)/\operatorname{Var}(X)\\ \operatorname{Var}(Y^{\text{cuped}}) &= (1-\rho^2)\operatorname{Var}(Y) \end{aligned}`}
          where={[
            [String.raw`Y_i`, "user i's number during the test"],
            [String.raw`X_i`, "the same number for that user before the test"],
            [String.raw`\bar X`, "the average of X"],
            [String.raw`\theta`, "“theta”: how much Y usually rises when X is 1 higher (all users together)"],
            [String.raw`\operatorname{Cov}, \operatorname{Var}`, "covariance (how two numbers move together) and variance"],
            [String.raw`\rho`, "“rho”: the correlation, how closely X and Y go together (−1 to 1)"],
          ]}
        >
          <strong>In words:</strong> say Ravi spent ₹900 last month, the average was ₹500, and θ = 0.8. Ravi spends ₹1,000 during the test. Adjusted: 1,000 −
          0.8 × (900 − 500) = ₹680. With ρ = 0.7 the variance falls by 0.7² = 49%, about as good as doubling your traffic.
        </Formula>
        <p>Turn the adjustment on below. The dots squeeze together, but the gap between the groups hardly moves.</p>
        <CupedDemo />
        <p>
          It is fair because X was measured before the coin toss. The button cannot have changed it, and both groups have the same X on average. So the
          wobble shrinks while the expected gap stays put.
        </p>
        <Callout kind="note" title="Going deeper: CUPED as regression">
          <p>
            CUPED is a form of regression adjustment (fitting a line to remove what X explains). It gives very nearly the same answer as the treatment
            coefficient in <code>y ~ treatment + x_pre</code>. New users have no past, so fill in the average for X and add a column that marks them.
            Only use numbers from before the test. Adjusting for anything the treatment can change brings bias back.
          </p>
        </Callout>

        <SubHeading>When users affect each other</SubHeading>
        <p>
          A test assumes that one user&apos;s button does not change what another user does. In a ride app, a new feature for some riders can take
          drivers away from the others. This is <strong>interference</strong>. The fix is to toss the coin for whole groups, such as cities or friend
          circles.
        </p>
        <CompareTable
          head={["Pitfall", "Symptom", "Fix"]}
          rows={[
            ["Peeking", "Early “wins” that vanish", "Fixed horizon, sequential design or always-valid p-values"],
            ["SRM", "Group sizes far from the split you set", "Stop, find the assignment or logging bug, rerun"],
            ["Novelty / primacy", "The effect shrinks or grows over days", "Run full weeks, plot the daily effect, check new users"],
            ["Multiple testing", "One random metric or group “wins”", "Name the OEC in advance; BH or Bonferroni for the rest"],
            ["Interference (network, marketplace)", "The treatment spills into control", "Randomise whole clusters, switchback (switch a region by time slot) or compare regions"],
            ["Unit mismatch (coin per user, metric per page view)", "Intervals too narrow on ratio metrics", "Delta method, or bootstrap over users"],
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Quick luck gap for two equal-sized groups with few buyers?", back: "√(buyers A + buyers B).\n100 and 120: √220 ≈ 15. The gap of 20 is only about 1.3 luck gaps." },
            { front: "Quick rule for users per arm (α = 5%, power 80%)?", back: "n ≈ 16 × p × (1 − p) ÷ gap².\n10% → 11%: 16 × 0.1 × 0.9 ÷ 0.01² = 14,400." },
            { front: "What happens to the sample size if the gap to find is halved?", back: "It becomes 4 times as big, because the gap is squared." },
            { front: "Why let a coin decide who sees which button?", back: "It makes the groups alike in everything else, apart from chance. So a gap far beyond luck points to the button." },
            { front: "Why does peeking create false wins?", back: "Each look is another chance for luck to dip below p = 0.05. 28 daily looks: about 27%. 4 weekly looks: about 13%." },
            { front: "The new button sold 20% more. Switch?", back: "Not yet if the counts are small. 100 against 120 buyers gives z = 1.43 and p = 0.15." },
            { front: "Users split 1,100 and 900 in a 50/50 test. Read the results?", back: "No. χ² = 20, a sample ratio mismatch. Find the bug and rerun." },
            { front: "Why does CUPED cut the noise without adding bias?", back: "It removes what each user's past already predicts. The past was set before the coin toss, so both groups have the same X on average." },
          ]}
        />
        <Connections
          items={[
            { href: "/statistics/sampling-standard-error", title: "Standard error", why: "The luck gap is a standard error: how much an estimate wobbles." },
            { href: "/statistics/hypothesis-testing", title: "Hypothesis testing", why: "The same recipe: assume nothing happened, then count how surprising the data are." },
            { href: "/statistics/errors-and-power", title: "Errors and power", why: "False alarms, missed effects and why sample size controls both." },
            { href: "/statistics/causality-simpsons", title: "Causality", why: "Why a coin toss shows cause when plain comparison can mislead." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Sample size", body: "n ≈ 16·p(1−p)/δ² per arm for α = 0.05 and 80% power. Half the gap needs four times the users." },
            { title: "Check the split first", body: "SRM chi-square test, alarm at p < 0.001. With SRM, do not trust any result." },
            { title: "Don't peek and stop", body: "Daily looks for 4 weeks turn a 5% false alarm rate into roughly 27%. Use a fixed horizon or a sequential design." },
            { title: "Time effects", body: "Novelty fades and change aversion wears off. Run whole weeks and look at the daily effect." },
            { title: "Many metrics", body: "One main metric (OEC); guardrails with limits; BH for exploring, Bonferroni for a few critical ones." },
            { title: "CUPED", body: "Remove what each user's past predicts: variance drops by the share ρ², like having 1/(1−ρ²) times the traffic." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Walk me through how you'd design an A/B test for a new one-click checkout button.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> decide what counts and how many users you need before launch, then let a coin split the users.
                </p>
                <p>
                  Hypothesis: one-click checkout raises purchase conversion. Primary metric: purchases per user (not button clicks). Guardrails: refund
                  rate, revenue per user, page speed, error rate. Randomise by user, 50/50. Pick α = 0.05, 80% power and an MDE the business cares about
                  (say +2% relative on a 5% base rate). Compute n, turn it into days at current traffic, and round up to whole weeks. Write the analysis
                  plan in advance, check SRM before reading metrics, and decide once at the planned end.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Baseline conversion is 10%. You want to detect a lift to 11% with α = 0.05 and 80% power. How many users, and how long with 20,000 visitors a day?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 30,000 users in total, but still run a full week.
                </p>
                <p>
                  Quick rule: 16·p(1−p)/δ² = 16 × 0.09 / 0.01² = 14,400 per arm. The full two-proportion formula gives about 14,750. That is about
                  29,500 users, or 1.5 days of traffic. I would still run at least a week, to cover weekdays, the weekend and novelty. For 10% → 10.5%
                  it becomes about 57,800 per arm.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "On day 3 the dashboard shows p = 0.01 for the treatment. The PM wants to ship now. What do you say?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> not yet, because stopping at a lucky early moment creates false wins.
                </p>
                <p>
                  That p-value assumes one look at the planned sample size. Checking daily for a few weeks and stopping at the first dip below 0.05
                  pushes the false alarm rate to 20–30%. Day 3 is also less than one week, and the effect may be swollen by novelty. Unless we planned a
                  sequential design with alpha spending, we run to the planned end. A real effect will most likely still be there. If it was noise, we
                  avoided shipping it.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "The experiment shows 50.6% of users in treatment and 49.4% in control with 400,000 users. Anything wrong?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> yes, this split is far too uneven for a fair coin.
                </p>
                <p>
                  We expect 200,000 each and see 202,400 and 197,600. χ² = 2 × 2,400² / 200,000 = 57.6, p ≈ 3 × 10⁻¹⁴. That is a sample ratio
                  mismatch. Don&apos;t read any metric. Find the cause (redirects dropping users, bot filtering, crashes before logging, an assignment
                  bug, users switching groups), fix it and rerun.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A redesigned feed shows +6% engagement in week 1, +3% in week 2. How do you tell a novelty effect from a real effect?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> watch whether the daily gain settles above zero or keeps fading.
                </p>
                <p>
                  Plot the daily (not running total) treatment effect; a steady fall suggests novelty. Group users by the day they first saw the feed
                  and compare them after the same number of days. Look at new users, who have no old habit. If the curve flattens above zero, that flat
                  level is the long-run effect. Extend the test or keep a holdout to measure it weeks later. Report the settled effect, not an average
                  that includes the bump.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "You tracked 25 metrics; the primary is flat but 2 secondary metrics are significant at p < 0.05. How do you report it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> report no win, and treat the two as leads to test again.
                </p>
                <p>
                  With 25 metrics that did not move you expect about 1.25 false alarms, so 2 is barely above noise. The primary metric named in advance
                  is flat, so the test did not show a win. Apply BH (or Bonferroni if they decide something big) to the secondary metrics. If they
                  survive, make them the primary metrics of a follow-up test. Do not ship on them.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How would you A/B test a feature in a two-sided marketplace (riders and drivers) or a social network?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> users affect each other, so toss the coin for whole groups instead of single users.
                </p>
                <p>
                  Treated riders take drivers away from control riders, and treated users message control users. That biases a user-level test (often
                  making the effect look bigger). Use cluster randomisation (by city or by friend circle), switchback designs that turn the treatment on
                  and off over time in a region, or geo experiments. Analyze at the cluster level. You then have fewer units and wider intervals, so
                  variance reduction matters even more.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is CUPED and why doesn't it bias the treatment effect?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it compares each user with their own past, which the test could not have changed.
                </p>
                <p>
                  It replaces Y with Y − θ(X − X̄), where X is the same metric before the test and θ = Cov(X, Y)/Var(X). X comes before the coin toss,
                  so both groups have the same expected X. The adjustment then cancels in the difference, on average. Variance is multiplied by (1 −
                  ρ²): with ρ = 0.7, the test needs about half the users.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
