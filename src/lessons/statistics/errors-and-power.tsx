import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DecisionTable, OverlapExplorer, PowerCurves, SampleSizeCalculator } from "./widgets/errors-and-power";

/** Two bell curves (nothing there / real effect) and one cut line. Red tail = false alarm, orange part = miss. */
function TwoCurvesPicture() {
  return (
    <svg
      viewBox="0 0 240 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Two overlapping bell curves and one cut line. The small tail of the first curve right of the line is a false alarm. The part of the second curve left of the line is a miss."
    >
      <path d="M80,125 L80,123 85,122 90,120 95,117 100,114 105,109 110,103 115,95 120,86 125,76 125,125 Z" fill="#fdba74" />
      <path d="M125,125 L125,103 130,109 135,114 140,117 145,120 150,122 155,123 155,125 Z" fill="#dc2626" />
      <polyline
        points="5,123 10,122 15,120 20,117 25,114 30,109 35,103 40,95 45,86 50,76 55,66 60,57 65,48 70,41 75,37 80,35 85,37 90,41 95,48 100,57 105,66 110,76 115,86 120,95 125,103 130,109 135,114 140,117 145,120 150,122 155,123"
        fill="none"
        stroke="#2563eb"
        strokeWidth={2}
      />
      <polyline
        points="80,123 85,122 90,120 95,117 100,114 105,109 110,103 115,95 120,86 125,76 130,66 135,57 140,48 145,41 150,37 155,35 160,37 165,41 170,48 175,57 180,66 185,76 190,86 195,95 200,103 205,109 210,114 215,117 220,120 225,122 230,123"
        fill="none"
        stroke="#7c3aed"
        strokeWidth={2}
      />
      <line x1={5} y1={125} x2={235} y2={125} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={125} y1={20} x2={125} y2={130} stroke="#18181b" strokeWidth={1.5} strokeDasharray="4 3" />
      <text x={125} y={14} fontSize={10} textAnchor="middle" fill="#3f3f46">
        cut line
      </text>
      <text x={60} y={26} fontSize={10} textAnchor="middle" fill="#1d4ed8">
        nothing there
      </text>
      <text x={182} y={26} fontSize={10} textAnchor="middle" fill="#6d28d9">
        real effect
      </text>
      <text x={118} y={141} fontSize={11} textAnchor="end" fill="#c2410c">
        miss
      </text>
      <text x={132} y={141} fontSize={11} fill="#b91c1c">
        false alarm
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A smoke alarm can fail in two ways. It can ring when you are only making toast. Or it can stay quiet while something really burns. Can you
          build an alarm that never does either?
        </p>
        <p>
          A test on data has the same two failures. This lesson counts how often each one happens. It also shows what makes both rarer: more data.
        </p>
      </Lead>

      <BigIdea
        hook="A test can shout when nothing is there, or stay silent when something is. More data makes both rarer."
        because="One cut line decides the answer. Moving it only swaps one mistake for the other. More data pulls the two curves apart."
      >
        <TwoCurvesPicture />
      </BigIdea>

      <Section id="by-hand" title="Can Riya smell filter coffee?" eyebrow="Start here">
        <p>
          Riya says she can smell the difference between filter coffee and instant coffee. You give her five cups. A coin toss decides what goes into
          each cup. Your rule: believe her only if she gets all five right.
        </p>
        <p>Two things can go wrong.</p>
        <ul>
          <li>
            <strong>She only guesses, but she is lucky and passes.</strong> The chance is ½ × ½ × ½ × ½ × ½ = 1/32, about 3%.
          </li>
          <li>
            <strong>She really can tell, but she slips once and fails.</strong> Say a real taster is right 9 times in 10.
          </li>
        </ul>
        <QuickCheck
          kind="predict"
          question="How often does such a real taster fail your test?"
          options={["About 5%", "About 10%", "About 25%", "About 41%"]}
          answer={3}
          explanation="About 41%. She must be right five times in a row: 0.9 × 0.9 × 0.9 × 0.9 × 0.9 = 0.59. So she passes 59% of the time and fails 41% of the time."
        />
        <p>Can a different rule help? Here are three rules.</p>
        <CompareTable
          head={["Rule", "Guesser passes", "Taster fails"]}
          rows={[
            ["5 of 5", "3%", "41%"],
            ["4+ of 5", "19%", "8%"],
            ["15+ of 20", "2%", "1%"],
          ]}
          caption="The guesser only guesses. The taster is right 9 times in 10. “4+” means 4 or more."
        />
        <p>
          The easier rule (4 of 5) only swaps one mistake for the other. Twenty cups make <strong>both</strong> mistakes rarer.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <p>
          A <strong>hypothesis test</strong> is a rule like yours. It decides whether what you saw is more than luck.
        </p>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["“She only guesses”", "null hypothesis: nothing is going on", "H₀"],
            ["“She really can tell”", "alternative hypothesis", "H₁"],
            ["The guesser passes", "Type I error, or false positive", ""],
            ["3%, how often that happens", "significance level", "α (alpha)"],
            ["The real taster fails", "Type II error, or false negative", ""],
            ["41%, how often that happens", "Type II error rate", "β (beta)"],
            ["59%, a real taster passes", "power", "1 − β"],
            ["The number of cups", "sample size", "n"],
          ]}
        />
      </Section>

      <Section id="two-errors" title="Two ways to be wrong" eyebrow="Basics">
        <p>
          In the world, either H₀ is true or H₁ is true. You cannot see which. Your test then gives a verdict. It can <strong>reject</strong> H₀,
          which means “I do not believe it was only luck”. Or it can <strong>fail to reject</strong> H₀, which means “not enough proof”.
        </p>
        <p>Two truths and two verdicts give four cases. Two are right and two are wrong.</p>
        <ul>
          <li>
            <strong>Type I error</strong>: you reject a true H₀. It is a false alarm. Its chance is <Tex>{String.raw`\alpha`}</Tex>.
          </li>
          <li>
            <strong>Type II error</strong>: you fail to reject a false H₀. It is a miss. Its chance is <Tex>{String.raw`\beta`}</Tex>.
          </li>
          <li>
            <strong>Power</strong> is <Tex>{String.raw`1-\beta`}</Tex>: the chance of catching a real effect. (An <strong>effect</strong> is a real
            difference, like Riya&apos;s nose.)
          </li>
        </ul>
        <p>Below, 1,000 tests are split into the four boxes. Pick a story and click a box. Then lower the share of real effects to 5%.</p>
        <DecisionTable />
        <Trap
          title="“with a 5% test, only 5% of my discoveries are false”"
          wrong="Alpha is 5%, so 95 of every 100 rejections are real."
          right="Test 1,000 ideas where 50 are real, with power 80%. You get 0.05 × 950 = 47.5 false alarms and 40 real hits. So 54% of rejections are false."
          why="Alpha only speaks about the cases where H₀ is true. The false share of your rejections is called the false discovery rate. It also depends on how often ideas are real, and on power."
        />
        <QuickCheck
          question="A medical screening test flags a healthy patient as having the disease. Which error is this?"
          options={["Type I (false positive)", "Type II (false negative)", "Neither, it is a power problem", "Both Type I and Type II"]}
          answer={0}
          explanation="H₀ is “the patient is healthy”. Rejecting it when it is true is a Type I error. A sick patient told that they are healthy would be Type II."
        />
      </Section>

      <Section id="two-worlds" title="Two overlapping bell curves" eyebrow="Core">
        <p>
          Most tests work with an average, such as the average marks of 32 students. Another 32 students would give a slightly different average.
          Draw all the averages you could get, and you see a bell shape. This is the <strong>sampling distribution</strong>. Its typical wobble is the{" "}
          <strong>standard error</strong>.
        </p>
        <p>
          Now draw two bells. One shows what you would see if H₀ is true. The other shows what you would see with a real effect. You pick a cut line,
          called the <strong>critical value</strong> <Tex>{String.raw`c`}</Tex>. A result beyond it means “reject”.
        </p>
        <ul>
          <li>
            The part of the H₀ bell beyond <Tex>{String.raw`c`}</Tex> is <Tex>{String.raw`\alpha`}</Tex>, the false alarms.
          </li>
          <li>
            The part of the H₁ bell before <Tex>{String.raw`c`}</Tex> is <Tex>{String.raw`\beta`}</Tex>, the misses.
          </li>
        </ul>
        <p>Drag the cut line. Watch one mistake shrink while the other grows. Then raise the sample size and watch both bells get narrower.</p>
        <OverlapExplorer />

        <SubHeading>The power formula, piece by piece</SubHeading>
        <p>First the words.</p>
        <ul>
          <li>
            <Tex>{String.raw`\delta`}</Tex> (“delta”) is how far the true average really is from the H₀ value.
          </li>
          <li>
            <Tex>{String.raw`\sigma`}</Tex> (“sigma”) is the spread of single values, also called the noise. <Tex>n</Tex> is how many values you have.
          </li>
          <li>
            <Tex>{String.raw`\sigma/\sqrt n`}</Tex> is the standard error. So <Tex>{String.raw`\delta/(\sigma/\sqrt n)`}</Tex> counts how many wobbles
            the real effect is. It is called <Tex>{String.raw`\lambda`}</Tex> (“lambda”).
          </li>
          <li>
            A <strong>two-sided</strong> test counts a gap in either direction. With <Tex>{String.raw`\alpha`}</Tex> = 0.05, it rejects beyond 1.96
            wobbles up or down. A <strong>one-sided</strong> test counts only one direction.
          </li>
          <li>
            <Tex>{String.raw`\Phi`}</Tex> (“phi”) is the share of a standard bell curve to the left of a point.
          </li>
        </ul>
        <p>Power is the chance that your result lands beyond the cut, when the effect is real.</p>
        <Formula
          tex={String.raw`\text{power}=1-\beta \;=\; 1-\Phi\!\left(z_{1-\alpha/2}-\frac{\delta}{\sigma/\sqrt n}\right)\;+\;\Phi\!\left(-z_{1-\alpha/2}-\frac{\delta}{\sigma/\sqrt n}\right)`}
          label="Power of a two-sided z-test (a test that knows σ)"
          where={[
            [String.raw`\delta`, "true difference from the H₀ value"],
            [String.raw`\sigma/\sqrt n`, "standard error of the average"],
            [String.raw`z_{1-\alpha/2}`, "the cut, counted in wobbles: 1.96 for α = 0.05"],
            [String.raw`\Phi`, "share of the standard bell curve to the left"],
          ]}
        >
          <strong>In words:</strong> the chance of landing above the upper cut, plus the chance of landing below the lower cut. With δ = 0.5, σ = 1 and
          n = 32, λ = 2.83. So power = 1 − Φ(1.96 − 2.83) + Φ(−4.79), about 81%.
        </Formula>
        <p>
          The last term is the tiny chance of rejecting in the wrong direction. For a one-sided test, drop it and use{" "}
          <Tex>{String.raw`z_{1-\alpha}`}</Tex>.
        </p>
        <Callout kind="intuition" title="Only three things change the overlap">
          More data makes both bells narrower, so they separate. A bigger effect moves them apart. Less noise makes them narrower. Moving the cut line
          never changes the overlap. It only chooses where to slice it.
        </Callout>
      </Section>

      <Section id="power" title="What drives power" eyebrow="Core">
        <p>
          A faint sound is easier to hear if it gets louder, the room gets quieter, or it repeats. Power works the same way. It depends on{" "}
          <Tex>{String.raw`\alpha`}</Tex> and on one number:
        </p>
        <Formula label="The size of the shift, in wobbles" tex={String.raw`\lambda=\delta\sqrt n/\sigma`}>
          <strong>In words:</strong> effect times the square root of the sample size, divided by the noise. With δ = 0.5, n = 32 and σ = 1, λ = 0.5 ×
          5.66 ÷ 1 = 2.83 wobbles.
        </Formula>
        <p>
          Below, each curve shows power as the sample size or the effect grows. Here <Tex>d</Tex> = δ ÷ σ is the effect measured in units of noise.
          Move the sliders and see where your curve crosses 80%.
        </p>
        <PowerCurves />
        <CompareTable
          caption="What changes power (everything else fixed)"
          head={["Change", "Power", "Why"]}
          rows={[
            ["Larger n", "Up", "Standard error shrinks, bells separate"],
            ["Larger true effect δ", "Up", "Bell centres move apart"],
            ["Larger noise σ", "Down", "Bells get wider and overlap more"],
            ["Smaller α", "Down", "Cut moves out, fewer rejections"],
            ["One-sided, not two-sided", "Up", "The whole α sits on the useful side"],
          ]}
        />
        <Callout kind="note" title="Going deeper: other ways to cut noise">
          <p>
            A better design also lowers the noise. <strong>Pairing</strong> means the same person is measured under both options.{" "}
            <strong>CUPED</strong> uses each user&apos;s past behaviour to remove part of the noise.
          </p>
        </Callout>
        <Callout kind="tip" title="One-sided or two-sided, in interviews">
          Choose two-sided by default. Use one-sided only if the other direction is impossible or does not matter, and you decided that before seeing
          data. For 80% power at α = 0.05 it needs about 21% fewer samples (cut 1.645, not 1.96). That is why switching after the fact is cheating.
        </Callout>
      </Section>

      <Section id="sample-size" title="Planning the sample size" eyebrow="Applied">
        <p>
          Before you collect data, ask how much you need. This is a <strong>power analysis</strong>. You run the power formula backwards. You fix
          three things and solve for <Tex>n</Tex>:
        </p>
        <ul>
          <li>the false alarm rate α,</li>
          <li>the power you want (80% is usual, 90% when a miss is costly),</li>
          <li>the smallest effect worth finding, δ.</li>
        </ul>
        <p>
          Example: you want to notice a gain of 2 marks, and marks spread with σ = 10. Each <Tex>z</Tex> below is a number of wobbles: 1.96 for α,
          and 0.84 for 80% power.
        </p>
        <Formula
          tex={String.raw`n \;=\; \frac{(z_{1-\alpha/2}+z_{1-\beta})^{2}\,\sigma^{2}}{\delta^{2}}`}
          label="Sample size: one group against a fixed value (z-test)"
          where={[
            [String.raw`z_{1-\alpha/2}`, "1.96 for α = 0.05, two-sided"],
            [String.raw`z_{1-\beta}`, "0.84 for 80% power, 1.28 for 90%"],
            [String.raw`\sigma`, "the noise, the spread of single values"],
            [String.raw`\delta`, "smallest effect worth finding"],
          ]}
        >
          <strong>In words:</strong> add the two z values, square, multiply by noise squared, divide by effect squared. Here (1.96 + 0.84)² is about
          7.85. So n = 7.85 × 100 ÷ 4 = 196.2, and you round up to 197.
        </Formula>
        <p>
          With two groups compared with each other, <strong>each</strong> group needs twice that:{" "}
          <Tex>{String.raw`n_{\text{per group}}=2(z_{1-\alpha/2}+z_{1-\beta})^2\sigma^2/\delta^2`}</Tex>. Here that is 393 per group.
        </p>
        <p>
          Remember the pattern. <Tex>n</Tex> grows with the square of the noise and shrinks with the square of the effect. The calculator shows what
          each change costs.
        </p>
        <SampleSizeCalculator />
        <p>
          The same ideas in Python. <code>effect_size</code> is d = δ ÷ σ. <code>TTestIndPower</code> handles two groups with the t-test, which
          estimates the noise from the data.
        </p>
        <CodeBlock
          lang="python"
          title="Riya's test, then power analysis with statsmodels"
          code={`from statsmodels.stats.power import TTestIndPower

# Riya: five cups, all must be right
print(round(0.5 ** 5, 3))      # a guesser passes (alpha)
print(round(1 - 0.9 ** 5, 2))  # a real taster fails (beta)
print(round(0.9 ** 5, 2))      # power

analysis = TTestIndPower()

# How many users per group to detect d = 0.5 with 80% power?
n = analysis.solve_power(effect_size=0.5, alpha=0.05, power=0.8,
                         ratio=1.0, alternative="two-sided")
print(round(n, 1))

# What power do we have with only 30 per group?
p = analysis.solve_power(effect_size=0.5, nobs1=30, alpha=0.05,
                         ratio=1.0, alternative="two-sided")
print(round(p, 3))

# Smallest effect we could detect with 100 per group at 80% power
d = analysis.solve_power(nobs1=100, alpha=0.05, power=0.8, ratio=1.0)
print(round(d, 2))`}
          output={`0.031
0.41
0.59
63.8
0.478
0.4`}
        />
        <SubHeading>Small studies exaggerate</SubHeading>
        <p>
          A test with low power is called <strong>underpowered</strong>. It rarely rejects. When it does, the sample was usually a lucky one that
          showed an unusually big effect. So the effects that pass are too big on average. This is the <strong>winner&apos;s curse</strong>.
        </p>
        <p>
          In the bell curve figure above, lower n or δ until power drops. The “Winner&apos;s curse” number climbs well above 1. At δ = 0.5 and σ = 1
          it is 1.12 with n = 32, but 1.83 with n = 8.
        </p>
        <Trap
          title="“a significant result from a tiny study is extra strong proof”"
          wrong="We found it with only 8 people, so the effect must be huge."
          right="With low power, a significant estimate is often inflated. Expect a smaller effect when the study is repeated."
          why="Only unusually large estimates can cross the cut line when the sample is small. “Significant” means that the result crossed it."
        />
        <Callout kind="note" title="Going deeper: the name for this kind of error">
          An error in the size of an effect is called a <strong>Type M</strong> (magnitude) error.
        </Callout>
        <QuickCheck
          question="You want to detect an effect half as large as before, keeping alpha, power and sigma fixed. How does the required sample size change?"
          options={["It doubles", "It becomes four times as large", "It stays the same", "It halves"]}
          answer={1}
          explanation="n grows with 1/δ², so halving δ multiplies n by 4. In the marks example, finding 1 mark instead of 2 needs 785 students, not 197."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Riya gets 5 of 5 by pure guessing. How likely, and what error?", back: "½ × ½ × ½ × ½ × ½ = 1/32, about 3%. It is a Type I error, a false alarm." },
            { front: "What are α, β and power?", back: "α: chance of rejecting a true H₀. β: chance of missing a real effect. Power = 1 − β: chance of catching it." },
            { front: "Sample size for one group against a fixed value?", back: "n = (z(1−α/2) + z(1−β))² × σ² ÷ δ². Two groups: each needs twice this." },
            { front: "What is λ, the number that drives power?", back: "λ = δ × √n ÷ σ: the true effect counted in standard errors. Bigger λ means more power." },
            { front: "Why can't moving the cut line fix both errors?", back: "The cut only slices the overlap. One mistake shrinks as the other grows. You must separate the curves: more data, less noise, bigger effect." },
            { front: "Why do small significant studies exaggerate?", back: "Only lucky, unusually big estimates cross the cut. So the ones that pass are too big on average (winner's curse)." },
            { front: "With α = 5%, are only 5% of rejections false?", back: "No. With 100 real effects in 1,000 and 80% power: 45 false out of 125 rejections, which is 36%." },
            { front: "Effect half as big: how much more data?", back: "4 times as much, because n grows with 1/δ². Example: 197 becomes 785." },
          ]}
        />
        <Connections
          items={[
            { href: "/statistics/hypothesis-testing", title: "Hypothesis testing", why: "Where H₀, the p-value and the cut line come from." },
            { href: "/statistics/ab-testing", title: "A/B testing", why: "Sample size is planned there before any user sees the new design." },
            { href: "/statistics/sampling-standard-error", title: "Sampling and standard error", why: "Why the bells get narrower as n grows." },
            { href: "/machine-learning/classification-metrics", title: "Classification metrics", why: "The same four boxes, with names like precision and recall." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Type I vs Type II", body: "Type I (α) rejects a true H₀: a false alarm. Type II (β) misses a real effect. Power = 1 − β." },
            { title: "Trade-off at fixed n", body: "Moving the cut trades α for β. To lower both, separate the curves: more n, less noise, bigger effect." },
            { title: "Sample size", body: "n = (z(1−α/2) + z(1−β))² σ² / δ². Halve δ and you need 4× the data. At α = 5% and 80% power it is 7.85 σ²/δ²." },
            { title: "One or two sides", body: "Choose before seeing data. Two-sided is the default. One-sided gives more power only for a direction you named in advance." },
            { title: "Low power hurts twice", body: "It misses real effects and inflates the significant ones. It also raises the false discovery rate." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Define Type I error, Type II error and power.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a false alarm, a miss, and the chance of not missing.
                </p>
                <p>
                  Type I is rejecting a true null hypothesis (probability α). Type II is failing to reject a false one (probability β). Power is 1 − β:
                  the probability of rejecting the null when the alternative is true.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "If you lower alpha from 0.05 to 0.01 with n fixed, what happens to beta and power?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> fewer false alarms, but more misses.
                </p>
                <p>
                  The critical value moves outward, so you reject less often. β rises and power falls. To improve both errors, you must increase n,
                  reduce the noise, or aim for a larger effect.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Which error is worse?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it depends on what each mistake costs.
                </p>
                <p>
                  Screening for a serious disease or for fraud accepts false alarms to avoid misses, so keep β low. A spam filter or a court verdict
                  treats false positives as worse, so keep α low. Name the costs, then choose α and power to match.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you compute the sample size for an experiment?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> decide what you want to catch and how sure you want to be, then solve for n.
                </p>
                <p>
                  Fix α (usually 0.05), the power (80% or 90%), the noise σ (from past data) and the smallest effect δ worth acting on. For one group
                  against a fixed value, n = (z(1−α/2) + z(1−β))² σ² / δ². For two groups, each group needs twice that. Round up. Then check that your
                  traffic can deliver it in a sensible time.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Your A/B test was underpowered and came out significant. Should you trust the effect size?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, not fully. It is probably too big.
                </p>
                <p>
                  Under low power, the significant results are the lucky draws. So the estimated lift (the gain of the new version) is biased upward:
                  the winner&apos;s curse, a Type M error. A significant result is also more likely to be false when real effects are rare. Report a
                  confidence interval (a range of plausible values). Expect a smaller effect on a repeat, and consider a follow-up with proper power.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Of 1,000 hypotheses you test, 100 are truly effects. With alpha 0.05 and power 0.8, how many rejections are false?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 45 of the 125 rejections are false.
                </p>
                <p>
                  Among the 900 true nulls, 0.05 × 900 = 45 are false alarms. Among the 100 real effects, 0.8 × 100 = 80 are detected. So there are 125
                  rejections, and 45 of them (36%) are false. The false discovery rate is far above α because real effects are rare. That is why you use
                  stricter rules for many tests, and repeat studies.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
