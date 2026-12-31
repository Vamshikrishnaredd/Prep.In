import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { TrueFalseQuiz } from "./widgets/_shared-a";
import { NullDistribution, PHacking, PValueSpread, PermutationTest } from "./widgets/hypothesis-testing";

/** How many of the 32 guessing results give 0 to 5 right. 1 result = 12 px. */
function CoffeeBarsPicture() {
  const bars = [1, 5, 10, 10, 5, 1];
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Six bars of height 1, 5, 10, 10, 5 and 1 for 0 to 5 cups right. The bars for 4 and 5 are coloured and labelled 19 percent."
    >
      <line x1={14} y1={140} x2={226} y2={140} stroke="#a1a1aa" strokeWidth={1.5} />
      {bars.map((n, i) => (
        <g key={i}>
          <rect x={22 + i * 34} y={140 - n * 12} width={26} height={n * 12} fill={i >= 4 ? "#ea580c" : "#a5b4fc"} />
          <text x={35 + i * 34} y={135 - n * 12} fontSize={11} textAnchor="middle" fill="#18181b">
            {n}
          </text>
          <text x={35 + i * 34} y={154} fontSize={11} textAnchor="middle" fill="#52525b">
            {i}
          </text>
        </g>
      ))}
      <line x1={160} y1={60} x2={217} y2={60} stroke="#ea580c" strokeWidth={2} />
      <text x={188} y={52} fontSize={14} textAnchor="middle" fill="#c2410c">
        19%
      </text>
      <text x={8} y={24} fontSize={10} fill="#52525b">
        only luck:
      </text>
      <text x={8} y={38} fontSize={10} fill="#52525b">
        32 results
      </text>
      <text x={120} y={172} fontSize={10} textAnchor="middle" fill="#52525b">
        cups guessed right
      </text>
    </svg>
  );
}

export default function HypothesisTesting() {
  return (
    <>
      <Lead>
        <p>
          A shop redesigns its order page. Orders used to average $50. The next 100 customers average $52.40. Did the new page do that, or was it
          luck?
        </p>
        <p>
          A hypothesis test answers in an odd but useful way. First pretend that only luck is at work. Then ask how often luck alone does this well.
          If the answer is “very rarely”, you stop believing in luck.
        </p>
      </Lead>

      <BigIdea
        hook="First pretend that only luck is at work. Then ask how often luck alone does this well."
        because="Luck is something you can count. If luck often gives your result, the result proves little. If luck almost never gives it, something else is probably going on."
      >
        <CoffeeBarsPicture />
      </BigIdea>

      <Section id="by-hand" title="Five cups of coffee" eyebrow="Start here">
        <p>
          Riya says she can smell the difference between filter coffee and instant coffee. You give her five cups. For each cup you toss a coin to
          decide which coffee it holds. She gets 4 of 5 right. Skill or luck?
        </p>
        <QuickCheck
          kind="predict"
          question="How often would somebody who only guesses get 4 or more of the 5 cups right?"
          options={["About 3% of the time", "About 10% of the time", "About 19% of the time", "About 50% of the time"]}
          answer={2}
          explanation="About 19%, nearly 1 time in 5. A guesser does this well far more often than most people expect. The count below shows it."
        />
        <p>
          A guess is right or wrong, like a coin toss. Five guesses make 2 × 2 × 2 × 2 × 2 = 32 results, all equally likely. Count how many of them
          have 0 right, 1 right, and so on:
        </p>
        <CompareTable head={["Cups right", "0", "1", "2", "3", "4", "5"]} rows={[["Results", "1", "5", "10", "10", "5", "1"]]} />
        <StepsList
          items={[
            {
              title: "Set the bar before the test",
              body: "You decide: “I believe her only if a guesser would do this well less than 5% of the time.”",
            },
            { title: "Count 4 or more right", body: "5 + 1 = 6 results out of 32. That is 19%. We count “this good or better”, not only “exactly 4”." },
            { title: "Compare with the bar", body: "19% is far more than 5%. A guesser does this too often, so 4 of 5 does not convince you." },
            { title: "What would have convinced you?", body: "All five right: 1 result out of 32, which is 3%. That is below 5%." },
          ]}
        />
        <p>It does not prove that she was guessing either. Five cups are too few to tell.</p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["“She only guesses”", "null hypothesis: nothing is going on, only luck", "H₀"],
            ["“She can tell”", "alternative hypothesis: something is going on", "H₁"],
            ["The number of cups right", "test statistic: the one number you judge by", "none"],
            ["The table 1, 5, 10, 10, 5, 1", "null distribution: what luck gives, and how often", "none"],
            ["6 ÷ 32 = 19%", "p-value: how often luck does at least this well", "p"],
            ["The 5% bar", "significance level: the share of false alarms you accept", "α (“alpha”)"],
            ["“That convinces me”", "reject H₀", "p ≤ α"],
            ["“That does not convince me”", "fail to reject H₀", "p > α"],
          ]}
        />
      </Section>

      <Section id="logic" title="The same test for the shop's orders" eyebrow="Basics">
        <p>
          Think of a proof that starts with “suppose the opposite”. You suppose the boring story is true: the new page does not change the order
          value. That is <strong>H₀</strong>. Then you ask how surprising your data would be in that story. Very surprising data make you{" "}
          <strong>reject H₀</strong> in favour of <strong>H₁</strong>.
        </p>
        <p>
          Here H₀ says that the true average order, <Tex>{String.raw`\mu`}</Tex> (“mu”), is still $50. You measured a sample: 100 customers, with an
          average <Tex>{String.raw`\bar x`}</Tex> (“x-bar”) of $52.40. Averages of samples wobble, even when nothing changes. So compare the gap with
          the usual wobble.
        </p>
        <StepsList
          items={[
            { title: "State H₀ and H₁", body: "H₀: μ = 50 (no change). H₁: μ ≠ 50 (it changed, up or down). Or μ > 50, if only a rise matters and you decided that in advance." },
            { title: "Choose α before looking", body: "The share of false alarms you accept. Usually 0.05, which is 5%." },
            { title: "Compute a test statistic", body: "Gap divided by its wobble. Here it is called z." },
            { title: "Find its null distribution", body: "Where z lands when H₀ is true. Here it follows the standard bell curve." },
            { title: "Find p and decide", body: "p = how often luck alone lands at least this far out. Reject H₀ if p ≤ α." },
          ]}
        />
        <Formula
          label="The p-value (two-sided z-test)"
          tex={String.raw`z = \frac{\bar x - \mu_0}{\sigma/\sqrt n}, \qquad p = P\big(|Z| \ge |z_{\text{obs}}| \;\big|\; H_0\big) = 2\big(1-\Phi(|z_{\text{obs}}|)\big)`}
          phoneTex={String.raw`\begin{gathered} z = \frac{\bar x - \mu_0}{\sigma/\sqrt n} \\ p = P\big(|Z| \ge |z_{\text{obs}}| \,\big|\, H_0\big) \\ = 2\big(1-\Phi(|z_{\text{obs}}|)\big) \end{gathered}`}
          where={[
            [String.raw`\mu_0`, "the average that H₀ claims: $50"],
            [String.raw`\sigma`, "“sigma”, the standard deviation (SD): how far one order is typically from the average, $12"],
            [String.raw`n`, "the number of customers: 100"],
            [String.raw`\sigma/\sqrt n`, "the standard error: the typical wobble of an average"],
            [String.raw`Z`, "a random value from the standard bell curve (average 0, standard deviation 1)"],
            [String.raw`z_{\text{obs}}`, "the z that you observed"],
            [String.raw`|z|`, "the size of z, ignoring its sign"],
            [String.raw`P(\cdot \mid H_0)`, "the chance of something, supposing H₀ is true"],
            [String.raw`\Phi`, "“phi”: the share of the bell curve to the left of a point"],
          ]}
        >
          <strong>In words:</strong> the gap is 52.40 − 50 = $2.40. The wobble is 12 ÷ √100 = $1.20. So the gap is 2.40 ÷ 1.20 = 2 wobbles: z = 2.
          Luck lands 2 or more wobbles away, on either side, 4.6% of the time: p = 0.046.
        </Formula>
        <p>Drag the orange dot to change the result. Watch the shaded area, which is the p-value.</p>
        <NullDistribution />
        <p>
          The dashed red outline is the <strong>rejection region</strong>: results that make you reject H₀. It starts at the{" "}
          <strong>critical value</strong>, the number of wobbles that counts as too many. For α = 0.05 on both sides that is 1.96.
        </p>

        <SubHeading>One side or two?</SubHeading>
        <p>
          In the coffee test only “better than guessing” would convince you. That is a <strong>one-sided</strong> test. For the order page, a fall
          would matter too, so you count both sides: a <strong>two-sided</strong> test. Two-sided is the usual choice. With z = 2, one-sided p =
          0.023 and two-sided p = 0.046.
        </p>
        <QuickCheck
          question="An analyst sees that the new design raised order value: z = 1.8, two-sided p = 0.072. They then switch to a one-sided test and report p = 0.036. What is wrong?"
          options={[
            "Nothing: the effect was positive, so a one-sided test is right",
            "The one-sided p-value should be 0.144, not 0.036",
            "They picked the side after seeing the data, which doubles the real false-alarm rate",
            "One-sided tests are never valid",
          ]}
          answer={2}
          explanation={
            <>
              A one-sided test is fine only if the side was fixed before seeing the data. A result on the other side must then count as “no effect”.
              If you pick the side afterwards, a big gap in either direction would have “won”. So the true false-alarm rate is 0.10, not 0.05.
            </>
          }
        />
        <Callout kind="intuition">
          <p>
            Think of a court. H₀ is “innocent”. A small p-value means the evidence would be very odd for an innocent person. Failing to reject H₀ is
            “not guilty”, which is not the same as “innocent”. Missing evidence does not prove that nothing happened.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: other test statistics">
          <p>
            The z-test treats σ as known. Other tests use other statistics, named t, χ² (“chi-squared”) and F, each with its own null distribution.
            You can also build a null distribution by shuffling the data, which comes next.
          </p>
        </Callout>
      </Section>

      <Section id="permutation" title="Build the null distribution yourself: the permutation test" eyebrow="Core">
        <p>
          Now two groups. Eight readers saw the old design (the <strong>control</strong>) and eight saw the new one. The new group read for 14.5
          minutes on average, the old group for 11.5. Suppose the design did nothing. Then each reader would have read the same time with the
          other design. The labels “old” and “new” would mean nothing.
        </p>
        <p>
          So shuffle the labels, work out the difference again, and repeat many times. These shuffled differences show what luck alone can do. That
          is the null distribution, and the method is a <strong>permutation test</strong>. Press the shuffle buttons and see how rarely luck reaches
          3 minutes.
        </p>
        <PermutationTest />
        <p>
          There are 12,870 ways to pick which 8 of the 16 readers are called “new”. In 496 of them the gap is 3 minutes or more, in either
          direction. <strong>In words:</strong> p = 496 ÷ 12,870 = 0.0385, or about 3.9%.
        </p>
        <p>
          A formula-based test for two groups, the <strong>t-test</strong>, gives p = 0.028 on the same numbers. It assumes roughly bell-shaped
          data. The two answers are close here because the data are well behaved. With lopsided data or a small sample, the permutation test is the
          safer one.
        </p>
        <p>
          It still needs one thing: <strong>exchangeability</strong>. In plain words, if H₀ is true, swapping the labels changes nothing about the
          chances. A randomised experiment, where chance decides who gets which design, gives you this.
        </p>
        <CodeBlock
          title="Permutation test and t-test in SciPy"
          code={`import numpy as np
from scipy import stats

control = np.array([12, 9, 15, 11, 14, 8, 13, 10])
design  = np.array([13, 17, 11, 16, 18, 12, 15, 14])

def diff_in_means(x, y, axis):
    return np.mean(x, axis=axis) - np.mean(y, axis=axis)

res = stats.permutation_test((design, control), diff_in_means,
                             permutation_type="independent", n_resamples=np.inf)  # exact
print(res.statistic, round(res.pvalue, 4))

t = stats.ttest_ind(design, control)
print(round(t.statistic, 3), round(t.pvalue, 4))`}
          highlightLines={[10, 11]}
          output={`3.0 0.0385
2.449 0.0281`}
        />
      </Section>

      <Section id="what-p-is-not" title="What a p-value is not" eyebrow="Core">
        <p>
          The p-value answers one question: “If only luck is at work, how often do data look at least this extreme?” It starts by supposing H₀. So it
          cannot tell you how likely H₀ is.
        </p>
        <Trap
          title="“p = 0.19 means there is a 19% chance she was guessing”"
          wrong="Riya got 4 of 5 and p = 19%. So there is a 19% chance she was guessing, and an 81% chance she has the skill."
          right="19% is how often a guesser gets 4 or more right. It starts from “she is guessing” and says nothing about how likely that is."
          why="How likely she is to be guessing also depends on what you believed before the test. The p-value never used that."
        />
        <TrueFalseQuiz
          title="True or false? Six p-value myths"
          items={[
            {
              statement: <>p = 0.03 means there is a 3% chance that the null hypothesis is true.</>,
              answer: false,
              why: (
                <>
                  p is the chance of such data if H₀ is true, not the chance of H₀ given the data. To turn one into the other you need Bayes&apos;
                  rule and a starting belief (a “prior”). If only 10% of the ideas you test really work, a “significant” result can easily have a
                  30% or higher chance of being a false alarm.
                </>
              ),
            },
            {
              statement: <>If H₀ is true, the p-value is equally likely to be anywhere between 0 and 1.</>,
              answer: true,
              why: <>This holds when the test statistic can take any value, like z. It is why p &lt; 0.05 then happens exactly 5% of the time.</>,
            },
            {
              statement: <>p = 0.30 shows that the new design has no effect.</>,
              answer: false,
              why: (
                <>
                  It shows that the data fit “no effect”. They may fit a fairly large effect too, if the sample is small. Look at the confidence
                  interval, the range of effects that fit the data. If it runs from −2% to +8%, you have learned very little.
                </>
              ),
            },
            {
              statement: <>A smaller p-value means a bigger or more important effect.</>,
              answer: false,
              why: (
                <>
                  p mixes the size of the effect with the size of the sample. A tiny 0.1% rise measured on 10 million users gives a tiny p. A large
                  effect measured on 20 users may not pass the bar. Report the effect size with its confidence interval.
                </>
              ),
            },
            {
              statement: <>With α = 0.05, if H₀ is true, you will wrongly reject it 5% of the time.</>,
              answer: true,
              why: (
                <>
                  That is what α means: the share of false alarms, also called the Type I error rate. It holds when the test&apos;s assumptions hold
                  and you run it as planned.
                </>
              ),
            },
            {
              statement: <>If you repeat a study that gave p = 0.04, you will very likely get p &lt; 0.05 again.</>,
              answer: false,
              why: (
                <>
                  Suppose the true effect is exactly the one you saw (z ≈ 2.05). The repeat then has only about a 50–55% chance of p &lt; 0.05.
                  Results that pass the bar tend to overstate the effect, so the real chance is usually lower.
                </>
              ),
            },
          ]}
        />
        <p>
          A p-value also changes from one experiment to the next. Below, set the true effect to 0 and run many experiments. Then raise the effect and
          run them again. The bars count how often each p-value turns up.
        </p>
        <PValueSpread />
        <p>
          With no effect the bars are flat: every p-value from 0 to 1 is equally likely. This is called <strong>uniform</strong>. With a real effect
          the p-values pile up near 0. The share below 0.05 is then the <strong>power</strong>: the chance of noticing the effect.
        </p>
        <CompareTable
          head={["The p-value is…", "Correct?", "Why"]}
          rows={[
            ["How often H₀ gives data this extreme", "Yes", "This is the definition"],
            ["The chance H₀ is true, given the data", "No", "Needs a prior (Bayes)"],
            ["The chance the result is due to luck", "No", "p already supposes that only luck is at work"],
            ["The size or importance of the effect", "No", "It depends on sample size too"],
            ["1 − p = chance a repeat succeeds", "No", "That depends on power"],
          ]}
        />
      </Section>

      <Section id="p-hacking" title="p-hacking: how to find an effect in pure noise" eyebrow="Advanced">
        <p>
          Every test is like a lottery ticket for a false alarm. Buy many tickets and one will probably “win”. Picture 20 jelly bean colours, each
          tested for a link to acne. None of them does anything.
        </p>
        <QuickCheck
          kind="predict"
          question="You run 20 separate tests where nothing is going on, each with α = 0.05. How often does at least one give p < 0.05?"
          options={["About 5% of the time", "About 20% of the time", "About 36% of the time", "About 64% of the time"]}
          answer={3}
          explanation="About 64%. Each test is safe 95% of the time, but all 20 must be safe at once. Press the buttons below to see it happen."
        />
        <PHacking />
        <p>
          The chance of at least one false alarm in a whole group of tests is the <strong>family-wise error rate (FWER)</strong>. Two tests are{" "}
          <strong>independent</strong> when the result of one tells you nothing about the other. For independent tests where H₀ is true:
        </p>
        <Formula
          label="Family-wise error rate"
          tex={String.raw`\text{FWER} = P(\text{at least one false positive}) = 1-(1-\alpha)^m \;\;\overset{m=20,\ \alpha=0.05}{=}\;\; 1-0.95^{20} \approx 0.64`}
          phoneTex={String.raw`\text{FWER} = 1-(1-\alpha)^m`}
          where={[
            [String.raw`P`, "the chance of"],
            [String.raw`m`, "the number of tests"],
            [String.raw`\alpha`, "the false-alarm rate of each single test"],
          ]}
        >
          <strong>In words:</strong> one test stays quiet with chance 0.95. All 20 stay quiet with chance 0.95²⁰ = 0.36. So at least one false alarm
          has chance 1 − 0.36 = 0.64.
        </Formula>
        <p>
          <strong>p-hacking</strong> means trying many things and reporting what passed. You can do it without noticing. It is also called the
          “garden of forking paths”:
        </p>
        <ul>
          <li>Testing many measures or groups (country, device, new users) and reporting the one that worked.</li>
          <li>Checking an A/B test (old against new) every day, and stopping the first time p drops below 0.05.</li>
          <li>Trying different ways to drop odd values or adjust the data until the result passes.</li>
          <li>Switching from two-sided to one-sided after seeing the direction.</li>
        </ul>

        <SubHeading>Corrections</SubHeading>
        <p>
          A <strong>correction</strong> makes the bar stricter when you run many tests. Take five p-values: 0.003, 0.012, 0.021, 0.040 and 0.300.
          Without a correction, four pass 0.05.
        </p>
        <StepsList
          items={[
            { title: "Bonferroni: divide the bar by the number of tests", body: "The bar is 0.05 ÷ 5 = 0.01. Only 0.003 passes." },
            {
              title: "Holm: go from the smallest p, with a bar that loosens",
              body: "The bars are 0.05 ÷ 5, ÷ 4, ÷ 3: that is 0.01, 0.0125, 0.0167. 0.003 and 0.012 pass. 0.021 fails, so you stop. Two pass.",
            },
            {
              title: "Benjamini–Hochberg: find the last p under its own bar",
              body: "The bars are 0.01, 0.02, 0.03, 0.04, 0.05. The 4th p, 0.040, is the last one at or under its bar. So the first four pass.",
            },
          ]}
        />
        <p>
          Bonferroni and Holm hold the FWER at α or below. Benjamini–Hochberg holds something looser, the{" "}
          <strong>false discovery rate (FDR)</strong>. That is the share of false ones among the results you call real, on average. Its promise holds for independent tests, and for tests that tend to move together.
        </p>
        <p>
          In the table, m is the number of tests and p₍ᵢ₎ is the i-th smallest p-value. <strong>Pre-registration</strong> means writing down your
          plan before you see data.
        </p>
        <CompareTable
          head={["Method", "Controls", "Rule", "Use when"]}
          rows={[
            ["Bonferroni", "FWER", "Reject if p < α/m", "Few tests, and any false alarm is costly"],
            ["Holm (step-down)", "FWER", "Sort the p's. Compare p₍ᵢ₎ with α/(m − i + 1). Stop at the first failure", "Always at least as powerful as Bonferroni"],
            ["Benjamini–Hochberg", "FDR", "Find the largest i with p₍ᵢ₎ ≤ (i/m)·α. Reject 1 to i", "Many tests (metrics, genes) where some false hits are acceptable"],
            ["Pre-registration", "Choices made after seeing data", "Fix the question, measure, test and sample size in advance", "Experiments: the real cure for p-hacking"],
          ]}
        />
        <CodeBlock
          title="Adjusting a batch of p-values"
          code={`from scipy import stats
from statsmodels.stats.multitest import multipletests

pvals = [0.003, 0.012, 0.021, 0.040, 0.300]
# adjusted p-values: compare each with 0.05
for method in ["bonferroni", "holm", "fdr_bh"]:
    reject, p_adj, _, _ = multipletests(pvals, alpha=0.05, method=method)
    print(method, reject.sum(), p_adj.round(3))

# adjusted p-values (Benjamini-Hochberg) from SciPy
print(stats.false_discovery_control(pvals).round(3))`}
          output={`bonferroni 1 [0.015 0.06  0.105 0.2   1.   ]
holm 2 [0.015 0.048 0.063 0.08  0.3  ]
fdr_bh 4 [0.015 0.03  0.035 0.05  0.3  ]
[0.015 0.03  0.035 0.05  0.3  ]`}
        />
        <Callout kind="tip">
          <p>
            In an interview, match the fix to the case: “For a few extra measures chosen in advance, I&apos;d use Holm. For hundreds of user groups,
            I&apos;d control the false discovery rate with Benjamini–Hochberg. Then I&apos;d confirm the hits in a new experiment.”
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "z for a sample average?", back: "z = (x̄ − μ₀) ÷ (σ ÷ √n): the gap divided by its wobble.\nOrders: 2.40 ÷ 1.20 = 2." },
            { front: "Chance of at least one false alarm in m independent tests?", back: "1 − (1 − α)ᵐ when nothing is going on.\n20 tests at 0.05: about 64%." },
            { front: "The Bonferroni bar and the Holm bars?", back: "Bonferroni: α ÷ m for every test.\nHolm: smallest p first, α ÷ m, then α ÷ (m − 1), and so on. Stop at the first failure." },
            { front: "Why do we start by assuming that only luck is at work?", back: "Because luck can be counted or calculated. Then you can see whether your result is rare under it." },
            { front: "Why can you shuffle group labels to test for an effect?", back: "If the treatment does nothing, the labels mean nothing. Shuffled results then show what luck alone does." },
            { front: "Is the p-value the chance that H₀ is true?", back: "No. It is how often you would see data at least this extreme if H₀ were true." },
            { front: "Does p = 0.30 show that there is no effect?", back: "No. The data fit “no effect”, but a small sample may also fit a large effect. Check the confidence interval." },
            { front: "A guesser gets 4 or more of 5 coin-toss cups right how often?", back: "(5 + 1) ÷ 32 = 19%. All 5: 1 ÷ 32 = 3%." },
          ]}
        />
        <Connections
          items={[
            { href: "/statistics/errors-and-power", title: "Errors and power", why: "False alarms, missed effects, and how many cups Riya would really need." },
            { href: "/statistics/ab-testing", title: "A/B testing", why: "This same test on a live page, with the traps of peeking early." },
            { href: "/statistics/bootstrap", title: "Bootstrap", why: "Another way to let the computer and your own data do the maths." },
            { href: "/probability/bayes-theorem", title: "Bayes' theorem", why: "How to get the chance that an idea is true, which a p-value cannot give." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "p-value", body: "How often luck alone (H₀) gives a result at least this extreme. Small p: surprising. It is not the chance that H₀ is true." },
            { title: "Decision", body: "Fix α first. Reject H₀ if p ≤ α. Failing to reject does not prove H₀: check the confidence interval and the power." },
            { title: "One or two sides", body: "Two-sided by default. One-sided only if fixed beforehand. It halves p when the result falls on the chosen side." },
            { title: "Permutation test", body: "Shuffle the labels to build the null distribution from the data. Needs exchangeability, not a bell curve." },
            { title: "Under H₀", body: "For statistics like z, p is uniform from 0 to 1. So 5% of true H₀s look “significant” at α = 0.05." },
            { title: "Many tests", body: "FWER = 1 − (1 − α)ᵐ: 64% for 20 tests. Bonferroni and Holm control FWER. Benjamini–Hochberg controls FDR." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Define a p-value precisely.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is how often luck alone gives a result at least as extreme as yours.
                </p>
                <p>
                  Precisely: assume the null hypothesis and the test&apos;s assumptions are true. The p-value is then the probability of a test
                  statistic at least as extreme as the observed one. It measures how badly the data fit H₀. It is not the probability that H₀ is
                  true, and it says nothing directly about the size of the effect.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What's the difference between 'fail to reject H₀' and 'accept H₀'?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> “fail to reject” means you could not tell, not that H₀ is true.
                </p>
                <p>
                  The data do not clash with H₀, but that does not establish it. A test with low power fails to reject most false nulls. To claim “no
                  meaningful effect”, agree in advance on a margin that is too small to matter. Then show that the whole confidence interval lies
                  inside it (an equivalence test such as TOST, “two one-sided tests”). A large p-value is not enough.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When is a one-sided test appropriate?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when only one direction matters, and you said so before seeing data.
                </p>
                <p>
                  An effect the other way must lead to the same action as no effect. Examples: shipping only if a measure improves, or checking that
                  something new is not worse than the old by more than a set margin (non-inferiority). It gives more power in that direction. It is
                  wrong when chosen after seeing the result. Most A/B tools default to two-sided, because harm matters too.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Your experiment has 10 million users per arm and p = 10⁻⁹ for a 0.02% lift. Ship it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> not on p alone, because a real effect can still be too small to matter.
                </p>
                <p>
                  With a huge sample, even tiny effects are “significant”. Compare the effect and its confidence interval with the smallest effect the
                  business cares about. Weigh the cost: engineering work, complexity, and other measures that must not get worse. Check for bias that
                  a tiny p cannot rule out. Examples: groups that are not the planned size (sample ratio mismatch), or users reacting only because the
                  page is new.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Explain how a permutation test works and what it assumes.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> shuffle the group labels many times and see how often luck matches your real gap.
                </p>
                <p>
                  Compute the statistic on the real data. Shuffle the labels, recompute it, and repeat. The shuffled values are the null distribution.
                  The p-value is the share of them at least as extreme as the real one. With random shuffles (not all of them), add 1 to the top and
                  bottom of that share.
                </p>
                <p>
                  It assumes exchangeability under H₀, which randomisation gives you. It does not assume a bell curve. Strictly, it tests that the
                  treatment changes nothing for anyone (the “sharp null”). If your question is only about the averages and the two spreads differ a
                  lot, it can mislead.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "An analyst tested 40 user segments and found 3 with p < 0.05. What do you conclude?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> nothing yet, because luck alone often gives 3 hits in 40 tests.
                </p>
                <p>
                  If no segment has a real effect, you expect 40 × 0.05 = 2 false alarms. For independent tests, the chance of 3 or more is about
                  0.32. Apply Holm (FWER) or Benjamini–Hochberg (FDR) to all 40 p-values. If a segment survives, treat it as an idea to check:
                  pre-register it and run a new experiment. Also ask whether the segments were chosen before or after looking at the data.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "10% of the ideas a team tests truly work. With α = 0.05 and 80% power, what fraction of significant results are false?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 36% of the “wins” are false.
                </p>
                <p>
                  Take 1,000 ideas: 100 work and 900 do not. Power finds 0.8 × 100 = 80 real wins. False alarms add 0.05 × 900 = 45. So 45 of the 125
                  wins are false: 45 ÷ 125 = 36%. This happens even with perfect methods. Few good ideas, low power and p-hacking together explain why
                  many published or shipped wins do not repeat.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
