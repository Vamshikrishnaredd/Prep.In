import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DecisionTable, OverlapExplorer, PowerCurves, SampleSizeCalculator } from "./widgets/errors-and-power";

export default function Lesson() {
  return (
    <>
      <Lead>
        A hypothesis test can be wrong in exactly two ways: it can cry wolf when nothing is there (Type I), or stay silent when something is
        (Type II). Alpha caps the first, power guards against the second, and sample size is the dial you actually control. Interviewers love
        this topic because one picture, two overlapping bell curves, answers almost every follow-up.
      </Lead>

      <Section id="two-errors" title="Two ways to be wrong" eyebrow="Basics">
        <p>
          Nature has a truth (H0 or H1) and your test has a verdict (reject or fail to reject). That gives four outcomes, two right and two
          wrong. A <strong>Type I error</strong> is rejecting a true H0, a false positive, and its probability is the significance level{" "}
          <Tex>{String.raw`\alpha`}</Tex>. A <strong>Type II error</strong> is failing to reject a false H0, a false negative, with probability{" "}
          <Tex>{String.raw`\beta`}</Tex>. <strong>Power</strong> is <Tex>{String.raw`1-\beta`}</Tex>: the chance of catching a real effect.
        </p>
        <DecisionTable />
        <Callout kind="pitfall" title="Alpha is not the share of your discoveries that are false">
          Alpha is conditional on H0 being true. Among the tests you reject, the false share (the false discovery rate) also depends on how
          often H1 is true and on power. Slide the prior in the table above down to 5% and see how a &quot;5% test&quot; produces mostly false
          positives.
        </Callout>
        <QuickCheck
          question="A medical screening test flags a healthy patient as having the disease. Which error is this?"
          options={["Type I (false positive)", "Type II (false negative)", "Neither, it is a power problem", "Both Type I and Type II"]}
          answer={0}
          explanation="H0 is 'patient is healthy'. Rejecting it when it is true is a Type I error. A sick patient told they are healthy would be Type II."
        />
      </Section>

      <Section id="two-worlds" title="Two overlapping worlds" eyebrow="Core">
        <p>
          Picture two sampling distributions of the sample mean: one centred at the H0 value, one at the true effect. You choose a critical
          value <Tex>{String.raw`c`}</Tex>; everything beyond it is a rejection. The H0 curve area beyond <Tex>{String.raw`c`}</Tex> is{" "}
          <Tex>{String.raw`\alpha`}</Tex>; the H1 curve area before <Tex>{String.raw`c`}</Tex> is <Tex>{String.raw`\beta`}</Tex>. Drag the
          line and the two trade off: that is the whole alpha-beta tension.
        </p>
        <OverlapExplorer />
        <Formula
          tex={String.raw`\text{power}=1-\beta \;=\; 1-\Phi\!\left(z_{1-\alpha/2}-\frac{\delta}{\sigma/\sqrt n}\right)\;+\;\Phi\!\left(-z_{1-\alpha/2}-\frac{\delta}{\sigma/\sqrt n}\right)`}
          label="Power of a two-sided z-test"
          where={[
            [String.raw`\delta`, "true difference from the null value"],
            [String.raw`\sigma/\sqrt n`, "standard error of the mean"],
            [String.raw`z_{1-\alpha/2}`, "critical z, 1.96 for alpha 0.05"],
            [String.raw`\Phi`, "standard normal CDF"],
          ]}
        >
          The last term is the tiny chance of rejecting in the wrong direction; for a one-sided test drop it and use{" "}
          <Tex>{String.raw`z_{1-\alpha}`}</Tex>.
        </Formula>
        <Callout kind="intuition" title="Only three things move the overlap">
          Cranking n shrinks the standard error, so both curves get narrower and separate; a larger effect or smaller noise pulls them apart
          directly. Moving the critical value never changes the overlap, it only chooses where to cut it. You cannot cut your way out of the
          trade-off, you have to separate the curves.
        </Callout>
      </Section>

      <Section id="power" title="What drives power" eyebrow="Core">
        <p>
          Power depends on the standardised shift <Tex>{String.raw`\lambda=\delta\sqrt n/\sigma`}</Tex> and on alpha. Anything that raises
          the signal-to-noise ratio helps: a bigger true effect, lower variance (or a better design, such as pairing or CUPED), more data. A
          stricter alpha lowers power; a one-sided test raises it, but only if you committed to the direction before looking.
        </p>
        <PowerCurves />
        <CompareTable
          caption="Knobs that change power (everything else fixed)"
          head={["Change", "Power", "Why"]}
          rows={[
            ["Larger n", "Up", "Standard error shrinks, curves separate"],
            ["Larger true effect δ", "Up", "Centres move apart"],
            ["Larger noise σ", "Down", "Curves widen and overlap more"],
            ["Smaller α", "Down", "Critical value moves out, fewer rejections"],
            ["One-sided instead of two-sided", "Up", "All the rejection area sits on the useful side"],
          ]}
        />
        <Callout kind="tip" title="One- versus two-sided in interviews">
          Default to two-sided. A one-sided test is justified only when an effect in the other direction is impossible or irrelevant and you
          decided that before seeing data. It needs about 21% fewer samples for the same power at alpha 0.05 (critical z 1.645 instead of 1.96), which is exactly why
          choosing it after the fact is cheating.
        </Callout>
      </Section>

      <Section id="sample-size" title="Planning the sample size" eyebrow="Applied">
        <p>
          Power analysis runs the formula backwards: fix alpha, the power you want (80% is the convention, 90% for costly misses) and the
          smallest effect worth detecting, then solve for n. For a z-test this is closed form, and the dependence is the thing to memorise:
          n grows with the square of the noise and shrinks with the square of the effect.
        </p>
        <Formula
          tex={String.raw`n \;=\; \frac{(z_{1-\alpha/2}+z_{1-\beta})^{2}\,\sigma^{2}}{\delta^{2}}`}
          label="Sample size for a one-sample z-test"
          where={[
            [String.raw`z_{1-\beta}`, "0.84 for 80% power, 1.28 for 90%"],
            [String.raw`\delta`, "minimum effect worth detecting"],
          ]}
        >
          For two equal groups use <Tex>{String.raw`n_{\text{per group}}=2(z_{1-\alpha/2}+z_{1-\beta})^2\sigma^2/\delta^2`}</Tex>. With the
          usual 1.96 and 0.84 the numerator constant is about 7.85, a handy mental shortcut.
        </Formula>
        <SampleSizeCalculator />
        <CodeBlock
          lang="python"
          title="Power analysis with statsmodels"
          code={`from statsmodels.stats.power import TTestIndPower

analysis = TTestIndPower()

# How many users per group to detect d = 0.5 with 80% power?
n = analysis.solve_power(effect_size=0.5, alpha=0.05, power=0.8,
                         ratio=1.0, alternative="two-sided")
print(round(n, 1))          # about 63.8 per group

# What power do we have with only 30 per group?
p = analysis.solve_power(effect_size=0.5, nobs1=30, alpha=0.05,
                         ratio=1.0, alternative="two-sided")
print(round(p, 3))          # about 0.478

# Smallest effect we could detect with 100 per group at 80% power
d = analysis.solve_power(nobs1=100, alpha=0.05, power=0.8, ratio=1.0)
print(round(d, 2))          # about 0.40`}
        />
        <Callout kind="pitfall" title="Why underpowered studies exaggerate effects">
          With low power, only unusually lucky samples clear the significance bar, so the significant estimates are systematically too large.
          This is the winner&apos;s curse (a Type M, magnitude, error). Shrink n or δ in the overlap figure until power drops, and watch the &quot;Winner&apos;s
          curse&quot; readout climb well above 1.0: the published effect overstates reality, and replications shrink. Low power therefore
          means more than missed effects: the effects you do find are inflated.
        </Callout>
        <QuickCheck
          question="You want to detect an effect half as large as before, keeping alpha, power and sigma fixed. How does the required sample size change?"
          options={["It doubles", "It quadruples", "It stays the same", "It halves"]}
          answer={1}
          explanation="n is proportional to 1/δ², so halving δ multiplies n by 4."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Type I vs Type II", body: "Type I (alpha) rejects a true H0, a false alarm. Type II (beta) misses a real effect. Power = 1 − beta." },
            { title: "Trade-off at fixed n", body: "Moving the critical value trades alpha for beta. To lower both, separate the curves: more n, less noise, bigger effect." },
            { title: "Sample size", body: "n = (z(1−α/2) + z(1−β))² σ² / δ². Halve δ and you need 4× the data; 80% power uses 7.85 σ²/δ² per mean." },
            { title: "Sidedness", body: "Choose one- or two-sided before seeing data. Two-sided is the default; one-sided buys power only for a pre-declared direction." },
            { title: "Low power hurts twice", body: "It misses real effects and inflates the significant ones (winner's curse), and it raises the false discovery rate." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Define Type I error, Type II error and power.",
            a: "Type I is rejecting a true null (probability alpha). Type II is failing to reject a false null (probability beta). Power is 1 − beta, the probability of rejecting the null when the alternative is true.",
          },
          {
            level: "Easy",
            q: "If you lower alpha from 0.05 to 0.01 with n fixed, what happens to beta and power?",
            a: "The critical value moves outward, so you reject less often. Type I errors fall, but beta rises and power falls. The only way to improve both is to increase n, reduce noise or target a larger effect.",
          },
          {
            level: "Medium",
            q: "Which error is worse?",
            a: "It depends on costs. Screening for a serious disease or fraud tolerates false alarms to avoid misses (keep beta low). A spam filter or a legal verdict treats false positives as worse (keep alpha low). Name the costs, then pick alpha and power to match.",
          },
          {
            level: "Medium",
            q: "How do you compute the sample size for an experiment?",
            a: "Fix alpha (usually 0.05), power (80% or 90%), the noise sigma (from historical data) and the minimum detectable effect delta that is worth acting on. Then n = (z(1−α/2) + z(1−β))² σ² / δ² per group for a mean, doubled per group for a two-sample test. Round up, and check the result against traffic and duration.",
          },
          {
            level: "Medium",
            q: "Your A/B test was underpowered and came out significant. Should you trust the effect size?",
            a: "Be cautious. Under low power, significant results are the lucky draws, so the estimated lift is biased upward (winner's curse, a Type M error), and a significant result is more likely to be a false positive when real effects are rare. Report a confidence interval, expect shrinkage on replication, and consider a follow-up with proper power.",
          },
          {
            level: "Hard",
            q: "Of 1,000 hypotheses you test, 100 are truly effects. With alpha 0.05 and power 0.8, how many rejections are false?",
            a: "Among 900 true nulls, 0.05 × 900 = 45 false positives. Among 100 real effects, 0.8 × 100 = 80 detections. So 125 rejections, of which 45 (36%) are false. The false discovery rate is far above alpha because real effects are rare; this is why multiple-comparison corrections and replication matter.",
          },
        ]}
      />
    </>
  );
}
