import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ErrorCancellation, FermiWorkbench, ReferenceQuiz } from "./widgets/fermi-estimation";

export default function FermiEstimation() {
  return (
    <>
      <Lead>
        <p>
          &quot;How many piano tuners are in Chicago?&quot; is not a trivia question. The interviewer wants to watch you turn an impossible number into a
          chain of small, defensible ones, keep track of uncertainty, and check the result against reality, which is exactly what you do when sizing a
          market, a data pipeline or an A/B test. After this lesson you will have a four-step script, a feel for how errors combine, and the reference
          numbers that make any estimate fast.
        </p>
      </Lead>

      <Section id="framework" title="The four-step script" eyebrow="Basics">
        <p>
          Every good Fermi answer follows the same shape. Saying the steps out loud is half the grade: it shows structure before numbers.
        </p>
        <StepsList
          items={[
            {
              title: "Clarify",
              body: "Pin down what is being counted and the unit. City proper or metro? Full-time tuners or anyone who tunes? Rides per day or trips including food delivery? One question, then commit to an assumption.",
            },
            {
              title: "Decompose",
              body: "Write the answer as a product (or ratio) of quantities you can estimate: demand ÷ capacity, population × share × rate. Two to six factors is the sweet spot.",
            },
            {
              title: "Estimate each factor",
              body: "Use round numbers and ranges, say where each comes from, and keep one significant figure. Multiply in powers of ten.",
            },
            {
              title: "Sanity-check",
              body: "Approach from a second direction (supply side vs demand side), compare with a known anchor, and say which factor you're least sure of.",
            },
          ]}
        />
        <Callout kind="tip">
          <p>
            Before any arithmetic, say something like: &quot;I&apos;ll estimate demand, the tunings needed per year, and divide by what one tuner can do in
            a year.&quot; The interviewer can now follow (and correct) every number you add.
          </p>
        </Callout>
      </Section>

      <Section id="workbench" title="Build the tree, with ranges" eyebrow="See it">
        <p>
          Lock in a gut answer first, then decompose. For the piano tuners: tunings needed per year = population ÷ people per household × share of households
          with a piano × tunings per piano per year. One tuner&apos;s capacity = tunings per day × working days. The answer is the ratio.
        </p>
        <FermiWorkbench />
        <p>
          With the default ranges the pianos come out near <strong>70 tuners</strong>, with a 90% band of roughly 30 to 160. Whether the true figure is
          50 or 200 hardly matters: an interviewer is grading the structure, and the order of magnitude (10², not 10⁴) is the answer. The Uber tree lands at
          about half a million rides a day, which matches the order of magnitude in public trip records.
        </p>
        <SubHeading>How the uncertainty propagates</SubHeading>
        <p>
          Because the factors multiply, their errors multiply too. Take logs and the product becomes a sum, so the natural way to represent each range is
          a log-normal: treat <Tex>{String.raw`[L_i, H_i]`}</Tex> as a 90% interval, centered at the geometric mean.
        </p>
        <Formula
          label="Log-space propagation"
          tex={String.raw`\log \hat N = \sum_i \pm \log \sqrt{L_i H_i}, \qquad \sigma_i = \frac{\ln(H_i/L_i)}{2 \times 1.645}, \qquad \sigma_{\text{total}} = \sqrt{\textstyle\sum_i \sigma_i^2}`}
          where={[
            [String.raw`\sqrt{L_i H_i}`, "geometric midpoint of a factor's range"],
            [String.raw`\pm`, "+ for multipliers, − for divisors"],
            [String.raw`\sigma_i`, "log-scale standard deviation of factor i"],
            [String.raw`\hat N e^{\pm 1.645\,\sigma_{\text{total}}}`, "the 90% band shown in the chart"],
          ]}
        >
          The naive &quot;all lows × all highs&quot; interval is far too wide: it assumes every factor is wrong in the same direction at once.
          Independent errors partly cancel, so standard deviations add in quadrature.
        </Formula>
        <QuickCheck
          question="In the piano tree, you get one clarifying question. Which factor is it worth spending it on?"
          options={[
            "Chicago's population: it's the biggest number",
            "Working days per year: it divides everything",
            "The share of households with a piano: its range spans ×3",
            "They matter equally: every factor is multiplied in",
          ]}
          answer={2}
          explanation={
            <>
              Every factor enters multiplicatively, so what matters is the <em>ratio</em> of its high to low end, not its size. Population (×1.2) and working
              days (×1.25) are known tightly; the piano-ownership share (3% to 10%, ×3) carries about half of the total log-variance. That is the factor to
              clarify or refine.
            </>
          }
        />
      </Section>

      <Section id="why-it-works" title="Why a chain of guesses beats one guess" eyebrow="The math">
        <p>
          If each factor is off by a random multiplicative error, the log of the final answer is off by the <em>sum</em> of the log-errors. Sums of
          independent errors grow like a random walk: <Tex>{String.raw`\sigma\sqrt{k}`}</Tex>, not <Tex>{String.raw`k\sigma`}</Tex>. So five factors, each
          typically within ×1.5, give an answer typically within <Tex>{String.raw`1.5^{\sqrt 5} \approx \times 2.5`}</Tex>, which beats a gut guess that is
          usually off by ×5 or more.
        </p>
        <ErrorCancellation />
        <QuickCheck
          question="You multiply 4 independent factors, each typically within ×2 of the truth. Roughly how far off is the product typically?"
          options={["×16 (2⁴)", "×4 (2^√4)", "×2 (errors cancel completely)", "×8"]}
          answer={1}
          explanation={
            <>
              In log space each factor adds an error with standard deviation <Tex>{String.raw`\log 2`}</Tex>; four of them add to standard deviation{" "}
              <Tex>{String.raw`\sqrt 4 \log 2 = \log 4`}</Tex>. So the product is typically within ×4. ×16 only happens when all four errors point the same
              way, which is rare.
            </>
          }
        />
        <Callout kind="pitfall">
          <p>
            Decomposition is not free. Every factor adds noise, so a 12-factor tree built from wild guesses can be worse than a gut answer. Decompose into
            quantities you know <em>better</em> than the whole (populations, hours in a day, prices you&apos;ve paid) and stop there. If two branches are
            correlated (e.g. income and piano ownership), the errors don&apos;t cancel as well as the √k rule says.
          </p>
        </Callout>
      </Section>

      <Section id="reference-numbers" title="Reference numbers to carry around" eyebrow="In practice">
        <p>
          Speed comes from anchors. You don&apos;t need many: populations, a few time conversions and a couple of rates cover most questions.
        </p>
        <ReferenceQuiz />
        <CompareTable
          head={["Anchor", "Value", "Use it for"]}
          rows={[
            ["US population / households", "≈ 340M / 130M", "Any US consumer market"],
            ["World population", "≈ 8.1B", "Global products, smartphone users"],
            ["Seconds per day / year", "86,400 ≈ 10⁵ / ≈ 3.15 × 10⁷", "Daily events → queries per second"],
            ["Work hours per year", "≈ 2,000 (250 days × 8h)", "Capacity of a worker, salary ↔ hourly rate"],
            ["US births per year", "≈ 3.6M", "Cohorts: diapers, schools, car seats"],
            ["Big cities", "NYC ≈ 8.3M, London ≈ 9M, Chicago ≈ 2.7M", "City-level questions"],
            ["Life expectancy", "≈ 80 years ≈ 29,000 days", "Replacement cycles, lifetime value"],
          ]}
        />
        <Callout kind="example" title="Daily events to peak QPS">
          <p>
            100M requests a day ÷ 10⁵ seconds ≈ 1,000 requests per second on average. Peak traffic is typically 2–5× the average, so plan for roughly
            3,000–5,000 QPS. This one conversion shows up in almost every system-design estimate.
          </p>
        </Callout>
      </Section>

      <Section id="under-pressure" title="Talking it through under pressure" eyebrow="In practice">
        <p>
          The math is easy; staying organized while someone watches is the hard part. A few habits make you sound calm and senior:
        </p>
        <ul>
          <li>
            <strong>Write the formula before any number.</strong> &quot;Tuners = (households × piano share × tunings per year) ÷ (tunings per day × days).&quot;
          </li>
          <li>
            <strong>Round aggressively, out loud.</strong> &quot;2.7 million, call it 3 million&quot;. Keep one significant figure and powers of ten.
          </li>
          <li>
            <strong>Give ranges for the shaky factors</strong> and say which one dominates: &quot;The answer is most sensitive to piano ownership; I&apos;d
            check that first.&quot;
          </li>
          <li>
            <strong>Cross-check from a second side.</strong> Demand side vs supply side, or per-capita vs a known national total.
          </li>
          <li>
            <strong>Finish with a number and a confidence statement</strong>: &quot;About 100, probably between 30 and 300.&quot;
          </li>
        </ul>
        <p>For data-science interviews, it is a nice touch to show you could run the same estimate as a quick Monte Carlo:</p>
        <CodeBlock
          title="A Fermi estimate with uncertainty, in eight lines"
          code={`import numpy as np
rng = np.random.default_rng(0)

def factor(lo, hi, n=100_000):            # treat [lo, hi] as a 90% interval, log-normal
    mu, sigma = np.log(np.sqrt(lo * hi)), np.log(hi / lo) / (2 * 1.645)
    return np.exp(rng.normal(mu, sigma, n))

tunings_needed = factor(2.5e6, 3e6) / factor(2, 3) * factor(0.033, 0.10) * factor(0.5, 1)
capacity = factor(2, 4) * factor(200, 250)
tuners = tunings_needed / capacity
print(np.percentile(tuners, [5, 50, 95]).round())`}
          output={`[ 33.  72. 157.]`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Script", body: "Clarify → decompose → estimate each factor with a range → sanity-check from a second direction." },
            { title: "Structure first", body: "Say the formula (demand ÷ capacity, population × share × rate) before any number." },
            { title: "Ranges multiply", body: "Use geometric midpoints. Log-errors add, so the total spread grows like √k, not k." },
            { title: "Sensitivity", body: "The factor with the widest high/low ratio dominates. Spend clarifying questions there." },
            { title: "Anchors", body: "US 340M people / 130M households, world 8.1B, 86,400 s/day ≈ 10⁵, 2,000 work hours/year." },
            { title: "Finish strong", body: "A number, a range, the factor you'd verify first, and a cross-check." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How many piano tuners are there in Chicago? Walk me through it.",
            a: (
              <>
                <p>
                  Demand ÷ capacity. Chicago has about 3M people in ~1.2M households (2.5 per household). Maybe 1 in 20 has a piano: ~60k pianos, plus a few
                  thousand in schools and churches. A piano is tuned about once a year at most, call it 0.75: ~45k tunings a year.
                </p>
                <p>
                  A tuner does 2–4 tunings a day (travel included) over ~225 working days: ~650 tunings a year. 45,000 ÷ 650 ≈ 70. Answer: on the order of 100,
                  probably 30–200. The least certain factor is piano ownership; I&apos;d cross-check by asking how many tuners a typical city directory lists.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Estimate the number of diapers sold in the US per year.",
            a: (
              <p>
                About 3.6M births a year, kids wear diapers for ~2.5 years, so ~9M children in diapers at any time. At ~6 changes a day that&apos;s ~55M
                diapers a day, ×365 ≈ 20 billion a year. Sanity check: at roughly $0.25 each that&apos;s a ~$5B market, which sounds right for a staple
                consumer category. Biggest uncertainty: the potty-training age (2 vs 3 years changes the answer by ~40%).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Estimate daily Uber rides in New York City. How would you sanity-check it?",
            a: (
              <>
                <p>
                  Demand side: ~8.4M residents plus commuters and tourists (×1.2) ≈ 10M people. Maybe 15–35% take an app ride in a given week, about 2–3 rides
                  each: ~5M rides a week ≈ 700k a day across apps. Uber has ~70% share → ~500k a day.
                </p>
                <p>
                  Supply side check: if there are ~60–80k active app drivers and each completes ~10 trips per shift with perhaps half working on a given day,
                  that&apos;s 300–400k trips a day across apps: same order of magnitude. Public taxi-regulator trip records also show several hundred thousand
                  app-based trips per day, so the estimate is in the right range.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you put a confidence interval on a Fermi estimate?",
            a: (
              <p>
                Give each factor a low/high range, treat it as a 90% interval on a log scale (log-normal), and add the log-variances: σ_i = ln(H/L)/3.29,
                σ_total = √Σσ_i². The interval is estimate × e^(±1.645 σ_total). Or simulate it: sample each factor, multiply, take the 5th and 95th
                percentiles. Don&apos;t multiply all the lows and all the highs: that interval assumes every error points the same way and is far too wide.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "The interviewer says the real answer is 10× your estimate. What do you do?",
            a: (
              <p>
                Stay calm and debug the tree, not the arithmetic. A 10× miss almost always comes from one factor (often a share or a rate) or a missing
                branch (e.g. institutions, not just households; business trips, not just residents). Walk the factors in order of sensitivity, ask which
                assumption they think is off, and update. Showing you can localize the error is worth more than having been right.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How much storage does a photo-sharing app need for one year of uploads? (DS/infra flavored)",
            a: (
              <p>
                Uploads per day × bytes per upload × 365 × replication. Say 100M uploads/day (a large app). Each photo is ~2 MB original, plus resized
                copies (~0.5 MB): ~2.5 MB. That&apos;s 250 TB a day, ~90 PB a year, ×3 replication ≈ 270 PB of raw capacity. Then mention the levers:
                compression formats, cold storage tiers for old photos, and dedup. The interviewer cares that units and powers of ten are tracked carefully.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why can a 10-factor estimate be worse than a gut guess, and how many factors should you use?",
            a: (
              <p>
                Each factor contributes log-error; independent errors add in quadrature, so k factors with error σ give σ√k. Ten factors each within ×2 give
                a typical error of ×2^√10 ≈ ×9, worse than a decent gut guess. Decomposition helps only when each piece is known much better than the whole.
                In practice: 3–6 factors, each something you can anchor (population, time, price, a familiar rate), and stop decomposing a factor once you
                know it to within ~×1.5.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
