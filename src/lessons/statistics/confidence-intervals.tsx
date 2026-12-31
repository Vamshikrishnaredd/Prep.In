import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { TrueFalseQuiz } from "./widgets/_shared-a";
import { HundredStudies, ProportionCI, WidthLab, ZvsT } from "./widgets/confidence-intervals";

/** Eight studies, eight ranges, one fixed truth. Seven ranges cross the truth line, one misses. */
function EightRangesPicture() {
  // [middle of the range, height, 1 if it misses]
  const bars = [
    [112, 32, 0],
    [133, 48, 0],
    [104, 64, 0],
    [125, 80, 0],
    [186, 96, 1],
    [98, 112, 0],
    [139, 128, 0],
    [116, 144, 0],
  ];
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Eight ranges from eight studies. Seven cross the vertical line that marks the truth. One range lies fully to the right and misses it."
    >
      <line x1={120} y1={20} x2={120} y2={156} stroke="#18181b" strokeWidth={2} />
      {bars.map(([mid, y, miss]) => (
        <g key={y}>
          <line x1={mid - 42} y1={y} x2={mid + 42} y2={y} stroke={miss ? "#dc2626" : "#4f46e5"} strokeWidth={3} />
          <circle cx={mid} cy={y} r={4} fill={miss ? "#dc2626" : "#4f46e5"} />
        </g>
      ))}
      <text x={120} y={14} fontSize={11} textAnchor="middle" fill="#18181b">
        the truth
      </text>
      <text x={186} y={90} fontSize={10} textAnchor="middle" fill="#b91c1c">
        missed
      </text>
      <text x={8} y={172} fontSize={10} fill="#52525b">
        each bar: one study&apos;s range
      </text>
    </svg>
  );
}

export default function ConfidenceIntervals() {
  return (
    <>
      <Lead>
        <p>
          A food app checks 16 deliveries. They took 30 minutes on average. Is the true average, over all deliveries, exactly 30? Probably not.
          Another 16 deliveries might give 28, or 33.
        </p>
        <p>
          So we report a range around 30, such as 26 to 34 minutes. That range is a <strong>confidence interval</strong>. You will build one by
          hand, learn what its “95%” promises, and see what makes it wide or narrow.
        </p>
      </Lead>

      <BigIdea
        hook="A confidence interval is a net thrown around your estimate. The 95% tells you how often this kind of net catches the truth."
        because="The truth stays in one place. Each new sample throws the net somewhere slightly different."
      >
        <EightRangesPicture />
      </BigIdea>

      <Section id="by-hand" title="16 deliveries, one range" eyebrow="Start here">
        <p>
          The app looks at 16 deliveries. Their average is 30 minutes. Their <strong>standard deviation</strong> is 8 minutes: a typical delivery is
          about 8 minutes away from the average. What is the true average over all deliveries?
        </p>
        <StepsList
          items={[
            {
              title: "How much does the average wobble?",
              body: "An average of 16 deliveries changes from one batch of 16 to the next. Its typical wobble is 8 ÷ √16 = 8 ÷ 4 = 2 minutes.",
            },
            { title: "Go two wobbles each way", body: "2 × 2 = 4 minutes." },
            { title: "Write the range", body: "30 − 4 = 26 and 30 + 4 = 34." },
          ]}
        />
        <p>
          We say: “the true average is somewhere from 26 to 34 minutes”. Why is this fair? Picture a dog on a 4-metre lead tied to a pole. The dog
          is within 4 metres of the pole. So the pole is within 4 metres of the dog.
        </p>
        <p>
          In about 95 of 100 samples, the sample average lands within 4 minutes of the truth. So in about 95 of 100 samples, the truth is within 4
          minutes of the sample average.
        </p>
        <QuickCheck
          kind="predict"
          question="Does this mean that about 95% of single deliveries take 26 to 34 minutes?"
          options={["Yes, about 95%", "No, far fewer", "No, all of them", "Yes, but only for these 16"]}
          answer={1}
          explanation="No. If delivery times follow a bell curve, only about 38% of single deliveries take 26 to 34 minutes. The range is about the average, not about one delivery. Averages vary much less than single deliveries do."
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["30, your best single guess", "point estimate", "x̄ (“x-bar”)"],
            ["8, the typical distance from the average", "sample standard deviation (SD)", "s"],
            ["2, the typical wobble of the average", "standard error (SE)", "s/√n"],
            ["The “2” in “two wobbles”", "critical value", "z* or t*"],
            ["4, how far you go each way", "margin of error", "critical value × SE"],
            ["26 to 34", "confidence interval", "CI"],
            ["The “95 of 100”", "confidence level", "95%"],
          ]}
        />
        <p>
          The critical value is not exactly 2. It is 1.96 when you know the true spread. With only 16 values to judge the spread, it is 2.13. You
          will see why below.
        </p>
      </Section>

      <Section id="building" title="From standard error to interval" eyebrow="Basics">
        <p>
          Imagine every batch of 16 you could have drawn, each with its own average (also called its <strong>mean</strong>). That collection is the{" "}
          <strong>sampling distribution</strong> of <Tex>{String.raw`\bar x`}</Tex>. It is roughly a bell curve (a <strong>normal</strong>{" "}
          curve), centred on the true average <Tex>\mu</Tex> (“mu”). Its spread is the standard error.
        </p>
        <p>
          So 95% of the time <Tex>{String.raw`\bar x`}</Tex> lands within 1.96 SE of <Tex>\mu</Tex>. Turn that sentence around, as with the dog. You
          get an interval that contains <Tex>\mu</Tex> 95% of the time:
        </p>
        <Formula
          label="Confidence interval for a mean"
          tex={String.raw`\bar x \;\pm\; z^{*}\,\frac{\sigma}{\sqrt n}\quad(\sigma\text{ known}),\qquad \bar x \;\pm\; t^{*}_{n-1}\,\frac{s}{\sqrt n}\quad(\sigma\text{ estimated})`}
          where={[
            [String.raw`\bar x`, "the average of your sample"],
            [String.raw`n`, "how many values you have"],
            [String.raw`\sigma`, "“sigma”: the true SD, rarely known"],
            [String.raw`s`, "the SD worked out from your sample"],
            [String.raw`z^{*}`, "1.645 for 90%, 1.960 for 95%, 2.576 for 99%"],
            [String.raw`t^{*}_{n-1}`, "the same kind of number from the t curve (below), set by n − 1"],
            [String.raw`z^{*}\cdot\mathrm{SE}`, "the margin of error (SE is the standard error, here σ/√n)"],
          ]}
        >
          <strong>In words:</strong> estimate ± critical value × standard error. For the deliveries: 30 ± 2.131 × 8 ÷ √16 = 30 ± 4.26, so 25.7 to
          34.3 minutes.
        </Formula>
        <Callout kind="note" title="Going deeper: where 1.96 comes from">
          <p>
            Take a standard bell curve (average 0, SD 1). Cut off 2.5% of it at each end. The cuts are at −1.96 and +1.96. In symbols, 1.96 is{" "}
            <Tex>{String.raw`\Phi^{-1}(0.975)`}</Tex>: the value with 97.5% of the curve to its left.
          </p>
        </Callout>
        <p>
          Below, the computer knows the truth (<Tex>\mu</Tex> = 50) and runs many studies. Press <strong>Run 100 studies</strong>. Count the red
          rows: those ranges missed. The share that catch the truth is called the <strong>coverage</strong>.
        </p>
        <HundredStudies />
        <p>
          Each finished interval is like a coin that has already landed: it contains <Tex>\mu</Tex> or it does not. The intervals move from study
          to study, while <Tex>\mu</Tex> stays put. The chance is in the interval, not in the truth.
        </p>
      </Section>

      <Section id="interpretation" title="What “95% confident” really means" eyebrow="Core">
        <p>Think of a ring-toss player who lands 95 of 100 throws. That score describes the player. One ring on the ground is either on the peg or off it.</p>
        <Callout kind="definition">
          <p>
            A 95% confidence interval comes from a <strong>procedure</strong>: a fixed recipe. Over many repeated samples, 95% of the intervals it
            builds contain the true value. The true value is called a <strong>parameter</strong>. The 95% is the recipe&apos;s track record.
          </p>
        </Callout>
        <Trap
          title="“there is a 95% chance that the truth is in this interval”"
          wrong="Our interval is 26 to 34, so the true average is in there with probability 95%."
          right="The method that gave 26 to 34 catches the true average in about 95 of 100 samples."
          why="In the usual kind of statistics (called frequentist), the truth is one fixed number. A finished interval holds it or not. You do not know which."
        />
        <p>Try these six statements. Decide before you click.</p>
        <TrueFalseQuiz
          title="True or false? The interpretation traps"
          items={[
            {
              statement: <>We computed a 95% CI of [97.0, 109.4]. There is a 95% probability that the true average μ lies in [97.0, 109.4].</>,
              answer: false,
              why: (
                <>
                  μ is fixed, so this interval either contains it (probability 1) or not (probability 0). The 95% is the long-run hit rate of the
                  method. A Bayesian <em>credible interval</em> does make this probability statement, but it needs a starting belief (a “prior”).
                </>
              ),
            },
            {
              statement: <>If we repeated the study many times, about 95% of the intervals computed this way would contain μ.</>,
              answer: true,
              why: <>That is the definition. The 100-studies figure shows it.</>,
            },
            {
              statement: <>95% of the single data points fall inside the 95% confidence interval for the mean.</>,
              answer: false,
              why: (
                <>
                  The interval is about the <em>mean</em> (the average). It shrinks as n grows, so with much data it holds only a tiny share of the
                  points. A range meant to hold 95% of future single values is a <em>prediction interval</em>, roughly √(n + 1) times wider.
                </>
              ),
            },
            {
              statement: <>If we repeated the study, there is a 95% chance the new sample mean would land inside our current interval.</>,
              answer: false,
              why: (
                <>
                  Our interval is centred on our x̄, not on μ. The new x̄ has its own wobble too. For a z interval this happens only about 83% of the
                  time on average.
                </>
              ),
            },
            {
              statement: <>With the same data, a 99% interval is wider than a 95% interval.</>,
              answer: true,
              why: <>More confidence needs a bigger net. z* grows from 1.96 to 2.576, so the interval is 31% wider.</>,
            },
            {
              statement: <>If a 95% interval for a difference leaves out 0, a test at the 5% level says the difference is not 0.</>,
              answer: true,
              why: (
                <>
                  In test language: it rejects H₀ (“the difference is 0”) at α = 0.05, two-sided. α is the share of false alarms you accept. The
                  interval holds the values the test would not reject. This match is exact only when both use the same standard error and curve.
                </>
              ),
            },
          ]}
        />
      </Section>

      <Section id="width" title="What controls the width" eyebrow="Core">
        <p>
          A narrow range says more than a wide one. Three things set the margin. One: how confident you want to be (<Tex>{String.raw`z^*`}</Tex>).
          Two: how noisy the data are (<Tex>\sigma</Tex>). Three: how much data you have (<Tex>n</Tex>). They combine as{" "}
          <Tex>{String.raw`z^{*}\sigma/\sqrt n`}</Tex>.
        </p>
        <p>
          With 64 deliveries instead of 16, the wobble is 8 ÷ √64 = 1 minute. Two wobbles give 28 to 32: half as wide. You can also turn the formula
          around and ask how much data you need:
        </p>
        <Formula
          label="Sample size for a target margin E"
          tex={String.raw`E = z^{*}\frac{\sigma}{\sqrt n}\quad\Longrightarrow\quad n = \Big(\frac{z^{*}\sigma}{E}\Big)^2`}
          where={[
            [String.raw`E`, "the margin of error you want"],
            [String.raw`z^{*}`, "the critical value, 1.96 for 95%"],
            [String.raw`\sigma`, "the spread of single values"],
            [String.raw`n`, "the number of values needed, rounded up"],
          ]}
        >
          <strong>In words:</strong> to know the delivery average within 2 minutes, with σ = 8: (1.96 × 8 ÷ 2)² = 61.5, so 62 deliveries. The rough
          “2 wobbles” gives 64.
        </Formula>
        <QuickCheck
          kind="predict"
          question="Your 95% interval is too wide. Which change cuts its width in half?"
          options={["Double n", "Switch to a 90% interval", "Quadruple n", "Halve the confidence level to 47.5%"]}
          answer={2}
          explanation={
            <>
              The width shrinks like 1/√n, so 4 times the data halves it. Going to 90% shrinks it by only about 16% (1.645 against 1.96), and you
              miss more often. Less noise (a smaller σ) is the other real lever. Try it below.
            </>
          }
        />
        <p>
          Set σ = 8 and n = 16: the margin is ±3.92. Now set n = 64 and watch it halve. The figure uses z, so it treats σ as known.
        </p>
        <WidthLab />
      </Section>

      <Section id="t-intervals" title="z or t? Small samples pay a tax" eyebrow="Core">
        <p>
          Usually you do not know the true spread <Tex>\sigma</Tex>. You use <Tex>s</Tex> from your sample instead, and <Tex>s</Tex> wobbles too.
          Some samples give an unluckily small <Tex>s</Tex>, so their intervals are too narrow. To make up for it, you go a bit further each way.
        </p>
        <p>
          The <strong>t distribution</strong> says how much further. It is a bell curve with fatter tails (more room far from the middle). Gosset,
          who wrote as “Student”, worked it out:
        </p>
        <Formula
          label="Student's t"
          tex={String.raw`T = \frac{\bar x - \mu}{s/\sqrt n} \sim t_{n-1}\quad\text{if } x_i \overset{iid}{\sim}\mathcal N(\mu,\sigma^2)`}
          where={[
            [String.raw`T`, "the gap between x̄ and μ, counted in wobbles"],
            [String.raw`\sim t_{n-1}`, "“follows the t curve with n − 1 degrees of freedom”"],
            [String.raw`x_i \overset{iid}{\sim}\mathcal N(\mu,\sigma^2)`, "the values come from one bell curve, and none affects another"],
          ]}
        >
          <strong>In words:</strong> if the true average were 27 minutes, our 30 would be (30 − 27) ÷ (8 ÷ √16) = 1.5 wobbles away.
        </Formula>
        <p>
          <strong>Degrees of freedom</strong> (df) count how many values are still free to vary. Here df = n − 1, so 15 for 16 deliveries. With few
          df the tails are fat: t* = 2.776 at 4 df, against z* = 1.96. More df thins them. At 15 df t* = 2.131, and at 30 df it is 2.042.
        </p>
        <p>Drag the df slider down to 1, then up to 40. Watch the gap between t* and z*.</p>
        <ZvsT />
        <CompareTable
          head={["", "z interval", "t interval"]}
          rows={[
            ["Use when", "σ truly known (rare), or a proportion from a large sample", "σ estimated from the data: almost always for a mean"],
            ["Critical value (95%)", "1.960", "2.776 (n = 5), 2.262 (n = 10), 2.045 (n = 30)"],
            ["When it is right", "Data follow a bell curve, or n is large", "Exact for bell-curve data; still good at moderate n unless very lopsided"],
            ["Lopsided data, small n", "Unreliable", "Unreliable too: see below"],
          ]}
        />
        <p>
          Why can a large n help? The <strong>central limit theorem</strong> (CLT) says that averages of many values are close to a bell curve. This
          holds even when single values are not, except for some very extreme kinds of data.
        </p>
        <Trap
          title="“the t interval fixes any small sample”"
          wrong="We have the spending of only 10 users, very lopsided. We used t, so the 95% is safe."
          right="With such data, try a bootstrap interval, work with the logarithms of the values, or collect more data."
          why="t repairs the unknown spread, not the shape. For 10 very lopsided values, neither z nor t reaches 95% coverage."
        />
        <Callout kind="note" title="Going deeper: the two fixes">
          <p>
            A <strong>bootstrap</strong> interval redraws your own sample many times and looks at how the average moves. A{" "}
            <strong>log</strong> turns values such as 10, 100, 1000 into 1, 2, 3, which pulls in the long tail. An interval on logs is about the
            average log. Turned back, it describes a typical value (the geometric mean), not the plain average.
          </p>
        </Callout>
      </Section>

      <Section id="proportions" title="Intervals for a proportion" eyebrow="Advanced">
        <p>
          Now the question is a share: 3 of 40 visitors bought something. Write each visitor as 1 (bought) or 0 (did not). The share is their
          average, written <Tex>{String.raw`\hat p`}</Tex> (“p-hat”) = 3 ÷ 40 = 0.075. Its wobble is{" "}
          <Tex>{String.raw`\sqrt{\hat p(1-\hat p)/n}`}</Tex>.
        </p>
        <p>
          The same recipe, share ± 1.96 wobbles, is the <strong>Wald interval</strong>, the one in most textbooks. It has a serious flaw. When the
          share is near 0 or 1, or n is small, the wobble worked out from <Tex>{String.raw`\hat p`}</Tex> can be badly wrong. Then far fewer than 95%
          of intervals catch the truth. The <strong>Wilson interval</strong> repairs most of this.
        </p>
        <Formula
          label="Wald vs Wilson"
          tex={String.raw`\text{Wald: } \hat p \pm z\sqrt{\frac{\hat p(1-\hat p)}{n}} \qquad \text{Wilson: } \frac{\hat p + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat p(1-\hat p)}{n} + \frac{z^2}{4n^2}}}{1+\frac{z^2}{n}}`}
          where={[
            [String.raw`\hat p`, "the share in your sample"],
            [String.raw`p`, "the true share"],
            [String.raw`n`, "the number of trials (visitors)"],
            [String.raw`z`, "1.96 for 95%"],
          ]}
        >
          <strong>In words:</strong> for 3 of 40, Wald gives 0.075 ± 0.082, so −0.007 to 0.157, below zero. Wilson gives 0.026 to 0.199. It asks
          which true shares would make 3 of 40 unsurprising.
        </Formula>
        <p>Set k (the successes) to 0 and look at the Wald bar. On the left, slide p towards 0 and watch Wald fall under the 95% line.</p>
        <ProportionCI />
        <p>
          Wilson&apos;s coverage, averaged over all p, stays close to 95%. The <strong>Clopper–Pearson</strong> interval gives at least 95% for every
          p, and pays for it with extra width. In practice: report Wilson (or Agresti–Coull, a close cousin), and do not trust Wald for small
          counts.
        </p>
        <Callout kind="note" title="Going deeper: how Wilson and Clopper–Pearson work">
          <p>
            Wilson turns the <strong>score test</strong> around. It keeps every p for which your <Tex>{String.raw`\hat p`}</Tex> would not be
            surprising, using the wobble at that p, not at <Tex>{String.raw`\hat p`}</Tex>. Its centre is pulled towards 1/2. So it stays between 0
            and 1 and never has zero width. Clopper–Pearson uses the exact <strong>binomial</strong> probabilities (the chance of each possible
            count of successes).
          </p>
        </Callout>
        <Callout kind="tip" title="The rule of three">
          <p>
            Zero events in n trials? The Wald interval is [0, 0], which claims far too much. A quick 95% upper limit is <Tex>3/n</Tex>. After 0
            failures in 300 launches, the failure rate could still be as high as about 1%.
          </p>
          <p>
            Where the 3 comes from: find the p for which 300 successes in a row has only a 5% chance, so <Tex>{String.raw`(1-p)^n = 0.05`}</Tex>. For
            small p this gives <Tex>{String.raw`p \approx -\ln 0.05 / n`}</Tex>, and <Tex>{String.raw`-\ln 0.05 \approx 3`}</Tex> (ln is the natural
            logarithm).
          </p>
        </Callout>
        <SubHeading>In code</SubHeading>
        <p>First the deliveries, then an older example (25 values, average 103.2, SD 15), then the 3 of 40.</p>
        <CodeBlock
          title="Mean and proportion intervals with SciPy and statsmodels"
          code={`from scipy import stats
from statsmodels.stats.proportion import proportion_confint

def show(name, pair):
    print(f"{name}: {pair[0]:.3f} to {pair[1]:.3f}")

# Means: t interval with n - 1 degrees of freedom
show("deliveries", stats.t.interval(0.95, df=15, loc=30, scale=8 / 16**0.5))
show("25 values", stats.t.interval(0.95, df=24, loc=103.2, scale=15 / 25**0.5))

# Proportion: 3 buyers out of 40 visitors
p_hat, n, z = 3 / 40, 40, stats.norm.ppf(0.975)
se = (p_hat * (1 - p_hat) / n) ** 0.5
show("Wald", (p_hat - z * se, p_hat + z * se))   # goes below 0
show("Wilson", proportion_confint(3, 40, alpha=0.05, method="wilson"))
show("Clopper-Pearson", proportion_confint(3, 40, alpha=0.05, method="beta"))
ci = stats.binomtest(3, 40).proportion_ci(method="wilson")   # SciPy only
show("Wilson (SciPy)", (ci.low, ci.high))`}
          highlightLines={[16]}
          output={`deliveries: 25.737 to 34.263
25 values: 97.008 to 109.392
Wald: -0.007 to 0.157
Wilson: 0.026 to 0.199
Clopper-Pearson: 0.016 to 0.204
Wilson (SciPy): 0.026 to 0.199`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "The recipe for a confidence interval?", back: "Estimate ± critical value × standard error.\nFor a mean: x̄ ± t* × s ÷ √n." },
            { front: "How many values do you need for a margin of E?", back: "n = (z* × σ ÷ E)², rounded up.\nTo cut the width in half you need 4 times the data." },
            { front: "0 events in n trials. A quick 95% upper limit?", back: "About 3 ÷ n (the rule of three).\n0 failures in 300 launches: the rate could still be about 1%." },
            {
              front: "Why can “x̄ is near μ” become “μ is near x̄”?",
              back: "Distance works both ways. In 95 of 100 samples x̄ is within one margin of μ. In those same samples μ is within one margin of x̄.",
            },
            {
              front: "Why is t* bigger than z*?",
              back: "You use s in place of the unknown σ. s wobbles and is sometimes too small, so you go further each way. With more data t* gets close to z*.",
            },
            {
              front: "Is there a 95% chance the truth is inside 26 to 34?",
              back: "No. The 95% is the hit rate of the method over many samples. This one interval either holds the truth or not.",
            },
            {
              front: "Do 95% of single deliveries take 26 to 34 minutes?",
              back: "No. The interval is about the average. With a bell curve and SD 8, only about 38% of single deliveries fall in it.",
            },
            {
              front: "n = 16, x̄ = 30, s = 8. The 95% interval?",
              back: "SE = 8 ÷ √16 = 2.\nRough: 30 ± 4, so 26 to 34.\nWith t* = 2.131: 25.7 to 34.3.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/statistics/sampling-standard-error", title: "Sampling and standard error", why: "Where the wobble s ÷ √n comes from." },
            { href: "/statistics/hypothesis-testing", title: "Hypothesis testing", why: "The same gap and wobble, turned into a yes or no question." },
            { href: "/statistics/bootstrap", title: "The bootstrap", why: "An interval for lopsided data or odd statistics, with no formula." },
            { href: "/statistics/bayesian-inference", title: "Bayesian inference", why: "Credible intervals, which do give a probability for the truth." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Recipe", body: "Estimate ± critical value × standard error. Mean: x̄ ± t*ₙ₋₁·s/√n. z* = 1.645 / 1.96 / 2.576 for 90 / 95 / 99%." },
            { title: "Meaning", body: "95% of intervals built this way catch the truth. It is not a 95% probability for one finished interval." },
            { title: "Width", body: "About 2 × z* × σ/√n. Four times the data halves it. For a margin E: n = (z*σ/E)²." },
            { title: "t or z", body: "SD taken from the sample: use t with n − 1 degrees of freedom. It is wider, and nearly z beyond about 30." },
            { title: "Proportions", body: "Wald often catches too rarely near 0 or 1 and for small n. Use Wilson. Zero events: upper limit about 3/n." },
            { title: "Link to tests", body: "A 95% interval leaves out a value when a two-sided 5% test rejects it (with the same standard error and curve)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain a 95% confidence interval to a product manager in one or two sentences.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is a range of values that fit our data, made by a method that is right 95% of the time.
                </p>
                <p>
                  “Our lift (the gain from the change) is between 2.1% and 3.4%, as far as this test can tell. The method catches the true value in 95% of studies.
                  Values inside the range fit the data well, and values outside it do not.” Do not say “95% chance the true lift is in this range”,
                  unless you are showing a Bayesian credible interval.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How do you make a confidence interval narrower?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> get more data or less noise.
                </p>
                <p>
                  The width shrinks like 1/√n, so 4 times the data halves it. Cut noise with better measurement or a smarter design: sample each group
                  separately (stratification), measure the same people twice (paired design), or use earlier data on each user to remove noise
                  (CUPED). A lower confidence level also narrows it, but it misses more often. That is a trade, not a gain.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When would you use a t interval instead of a z interval, and does it matter at n = 200?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> use t when the SD comes from your sample; at n = 200 it hardly matters.
                </p>
                <p>
                  For a mean, σ is nearly always estimated, and t allows for the extra doubt in s. At n = 200 (199 df) t* = 1.972 against 1.960, a
                  0.6% difference. At n = 5 it is 2.776 against 1.960. Using z there would catch the truth only about 88% of the time, for bell-curve
                  data.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Two groups' 95% confidence intervals overlap. Can you conclude the difference isn't significant?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no; overlapping intervals can still hide a real difference.
                </p>
                <p>
                  For two separate groups, the SE of the difference is √(SE₁² + SE₂²). With equal SEs that is about 1.41 × SE, not 2 × SE. Two
                  intervals that only just touch match a p-value of about 0.006 (large samples, equal SEs). The p-value is how often luck alone gives a
                  gap this big. So compute the interval of the difference itself. The other way round does hold: if the two intervals do not overlap,
                  the difference is significant at 5%.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A new feature had 0 crashes in 500 sessions. What can you say about the crash rate?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is probably low, but it could be as high as about 0.6%.
                </p>
                <p>
                  The best guess of 0 is not the whole story. The rule of three gives a 95% upper limit of 3/500 = 0.6% (exactly,
                  1 − 0.05^(1/500) ≈ 0.597%). The Wald interval would be [0, 0], so use Wilson or Clopper–Pearson for rare events.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why does the Wald interval for a proportion have poor coverage, even for fairly large n?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it judges the wobble from the share you happened to see, which can be far off.
                </p>
                <p>
                  It puts p̂ into the SE, so samples with p̂ near 0 or 1 get an SE that is far too small. Counts come in whole steps and are lopsided
                  near 0 or 1, so a smooth bell curve fits them badly there. The steps also make coverage jump up and down as p and n change. Brown,
                  Cai and DasGupta (2001) show “unlucky” pairs of n and p well below 95%, even for n in the hundreds. Wilson uses the SE at each
                  candidate p, which fixes most of this.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is the difference between a confidence interval, a prediction interval and a credible interval?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> one is about a true number, one about the next value, and one is a probability based on a starting
                  belief.
                </p>
                <p>
                  A <em>confidence interval</em> catches a fixed parameter in a stated share of repeated samples. A <em>prediction interval</em>{" "}
                  catches a future single value. For bell-curve data it is x̄ ± t*·s·√(1 + 1/n). It does not shrink to zero as n grows, because
                  single values stay noisy. A Bayesian <em>credible interval</em> treats the parameter as uncertain. It holds it with the stated
                  probability, given the data and the prior (the belief before the data). With a flat prior and lots of data, its numbers often match
                  the confidence interval.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
