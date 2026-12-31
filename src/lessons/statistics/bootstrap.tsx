import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BootstrapVsFormula, ResamplingMachine, UniqueFraction, WhenBootstrapFails } from "./widgets/bootstrap";

/** A bowl with three tips, and the 27 possible averages as bars (1, 3, 6, 7, 6, 3, 1). */
function BowlAndBars() {
  const bars = [1, 3, 6, 7, 6, 3, 1];
  return (
    <svg
      viewBox="0 0 260 160"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A bowl with slips 30, 60, 90, and bars for the 27 averages, highest at 60"
    >
      <text x={52} y={46} fontSize={10} textAnchor="middle" fill="#52525b">
        3 tips
      </text>
      {[30, 60, 90].map((tip, i) => (
        <g key={tip}>
          <rect x={15 + i * 26} y={70} width={22} height={18} rx={2} fill="#fef3c7" stroke="#d97706" />
          <text x={26 + i * 26} y={83} fontSize={11} textAnchor="middle" fill="#18181b">
            {tip}
          </text>
        </g>
      ))}
      <path d="M8 66 Q14 112 52 112 Q90 112 96 66" fill="none" stroke="#71717a" strokeWidth={2.5} />
      <text x={52} y={130} fontSize={10} textAnchor="middle" fill="#52525b">
        draw, put back
      </text>
      <text x={185} y={14} fontSize={11} textAnchor="middle" fill="#4338ca">
        27 averages
      </text>
      {bars.map((count, i) => (
        <g key={i}>
          <rect x={125 + i * 18} y={130 - count * 13} width={14} height={count * 13} fill="#6366f1" />
          <text x={132 + i * 18} y={126 - count * 13} fontSize={10} textAnchor="middle" fill="#3f3f46">
            {count}
          </text>
          <text x={132 + i * 18} y={144} fontSize={10} textAnchor="middle" fill="#52525b">
            {30 + i * 10}
          </text>
        </g>
      ))}
      <line x1={122} y1={130} x2={250} y2={130} stroke="#a1a1aa" strokeWidth={1.5} />
    </svg>
  );
}

export default function Bootstrap() {
  return (
    <>
      <Lead>
        <p>
          A delivery rider got three tips: ₹30, ₹60 and ₹90. The average is ₹60. But another three deliveries would give other tips, and another
          average. How sure can you be about that ₹60?
        </p>
        <p>
          The <strong>bootstrap</strong> answers this. You cannot collect new data, so you draw again and again from the data you have.
        </p>
      </Lead>

      <BigIdea
        hook="You can't collect new data, so draw again and again from the data you have, and watch how much the answer moves."
        because="Your sample is your best picture of where it came from. Drawing from it imitates collecting new data."
      >
        <BowlAndBars />
      </BigIdea>

      <Section id="by-hand" title="Three tips in a bowl" eyebrow="Start here">
        <p>Write each tip on a slip of paper and put the slips in a bowl. Draw a slip, note it and put it back. Do this three times and take the average.</p>
        <p>You might draw 30, 30, 60 (average 40), then 30, 90, 90 (average 70). That movement between rounds is what you wanted to know.</p>
        <QuickCheck
          kind="predict"
          question="You draw three times and put the slip back each time. How often do you see all three tips once each?"
          options={["About 22% of rounds", "About 50% of rounds", "About 75% of rounds", "Always"]}
          answer={0}
          explanation="About 22%: only 6 rounds out of 27. Most rounds repeat at least one slip, so they leave another slip out."
        />
        <p>There are 3 × 3 × 3 = 27 equally likely rounds, few enough to count them all:</p>
        <CompareTable head={["Average", "30", "40", "50", "60", "70", "80", "90"]} rows={[["Rounds", "1", "3", "6", "7", "6", "3", "1"]]} />
        <p>
          25 of the 27 rounds (93%) land between ₹40 and ₹80. So you can report: “about ₹60, probably between ₹40 and ₹80”. Three values are far
          too few for real work. We use three only so that you can count every round.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The three tips", "sample", "n = 3"],
            ["The ₹60 from your real tips", "statistic (a number worked out from a sample)", "θ̂ (“theta-hat”)"],
            ["One round of three slips", "resample", ""],
            ["Putting the slip back", "with replacement", ""],
            ["The average of one round", "bootstrap statistic", "θ* (“theta-star”)"],
            ["The 27 averages together", "bootstrap distribution (which values turn up, and how often)", ""],
            ["Their typical wobble, ₹14.1", "bootstrap standard error", "SE"],
            ["The middle range, such as ₹40 to ₹80", "percentile interval", ""],
          ]}
        />
      </Section>

      <Section id="idea" title="Let the sample stand in for the population" eyebrow="Basics">
        <p>
          A number worked out from a sample changes when the sample changes. The <strong>population</strong> is everyone or everything you want to
          know about, such as all the rider&apos;s deliveries. With many samples from it, you could look at how much the number moves.
        </p>
        <p>
          You have only one sample. So the bootstrap (Efron, 1979) pretends that the sample is the population. It draws new samples from your
          sample, of the same size, with replacement.
        </p>
        <StepsList
          items={[
            { title: "Resample", body: "Draw n values from your n values, with replacement." },
            { title: "Recompute", body: "Work out your statistic on the resample. Call it θ*₁." },
            { title: "Repeat", body: "Do it B times, often 1,000 to 10,000, to get θ*₁ to θ*_B." },
            { title: "Read off the answer", body: "Their spread gives the standard error. Their middle 95% gives a percentile interval." },
          ]}
        />
        <p>
          In the figure below, the sample is 10 users and their minutes in an app. Each value is a ball. Draw one resample ball by ball, then run
          2,000. Watch the spread of the bars. Then switch to the <strong>median</strong> (the middle value) and compare.
        </p>
        <ResamplingMachine />
        <Formula
          label="Bootstrap standard error and percentile interval"
          tex={String.raw`\widehat{\operatorname{SE}}_{\text{boot}} = \sqrt{\frac{1}{B-1}\sum_{b=1}^{B}\big(\hat\theta^*_b - \bar\theta^*\big)^2}, \qquad \text{CI}_{95\%} = \big[\hat\theta^*_{(0.025)},\; \hat\theta^*_{(0.975)}\big]`}
          where={[
            [String.raw`\widehat{\operatorname{SE}}_{\text{boot}}`, "our estimate (the hat) of the standard error"],
            [String.raw`B`, "the number of resamples"],
            [String.raw`\hat\theta^*_b`, "the statistic worked out on resample number b"],
            [String.raw`\bar\theta^*`, "the average of the B bootstrap statistics"],
            [String.raw`\textstyle\sum`, "add them up"],
            [String.raw`\text{CI}_{95\%}`, "95% confidence interval: a range of believable values"],
            [String.raw`\hat\theta^*_{(q)}`, "the q-quantile: the value with a share q of the θ* below it"],
          ]}
        >
          <strong>In words:</strong> the 27 tip averages sit around 60, typically ₹14.1 away. Their middle 95% is ₹30 to ₹90, while ₹40 to ₹80
          holds 93%.
        </Formula>
        <p>If the sample looks like the population, resamples wobble much as real samples would. More resamples do not make the interval narrower.</p>
        <QuickCheck
          question="Why must bootstrap resamples be drawn WITH replacement?"
          options={[
            "To make the resamples larger than the original sample",
            "Without replacement, every resample of size n is the original in a new order, so the statistic never changes",
            "Because sampling with replacement removes outliers",
            "It only saves computer time; without replacement works the same",
          ]}
          answer={1}
          explanation="Draw 3 slips of 3 without putting any back, and you always get 30, 60 and 90. The average never moves."
        />
        <Callout kind="note" title="Going deeper: why 14.1 and not 17.3">
          <p>
            A textbook formula for the standard error of an average is s/√n. Here s, the sample standard deviation, is 30. So it gives 30 ÷ √3 =
            17.3, more than 14.1. The bootstrap in effect divides by n, while s divides by n − 1. The difference disappears with more data.
          </p>
          <p>
            We counted all 27 rounds, so we divided by 27, not B − 1. Using your sample in place of the population is called the{" "}
            <strong>plug-in principle</strong>.
          </p>
        </Callout>
      </Section>

      <Section id="vs-formula" title="Bootstrap or formula?" eyebrow="Core">
        <p>
          For an average there is already a formula, the <strong>t-interval</strong>:{" "}
          <Tex>{String.raw`\bar x \pm t_{0.975,\,n-1}\, s/\sqrt n`}</Tex>. It is the average <Tex>{String.raw`\bar x`}</Tex>, plus or minus a number t
          (about 2 for large n) times s/√n.
        </p>
        <p>
          <strong>In words:</strong> for the tips, 60 plus or minus 4.30 × 17.3, about −15 to 135. With three values, t is large and the range is
          very wide.
        </p>
        <p>
          This formula relies on the <strong>central limit theorem</strong>: averages of many values tend to follow a bell curve. Other numbers
          often have no tidy formula. Examples are a median, a 90th percentile (90% of values lie below it) or a ratio of two averages. Another is
          a model score such as AUC (how well it ranks yes cases above no cases). There the bootstrap is very useful.
        </p>
        <p>
          It is not magic. The figure below tests both on revenue data with a long right tail: most users spend little, a few spend a lot.
          This is called <strong>skewed</strong> data. A “study” is one fresh sample of users. Run 300 studies to count the hits.
        </p>
        <BootstrapVsFormula />
        <p>
          Both promise 95%. The share of studies where the interval really contains the truth is called <strong>coverage</strong>. In a large
          simulation, both fell short:
        </p>
        <CompareTable
          head={["Sample size", "t-interval", "Percentile"]}
          rows={[
            ["n = 10", "84%", "80%"],
            ["n = 30", "88%", "87%"],
            ["n = 100", "92%", "92%"],
          ]}
          caption="Coverage for the true average. The population is lognormal: the logarithm of the values follows a bell curve."
        />
        <p>A small sample rarely contains the few big spenders that pull the average up.</p>
        <p>Ways to turn θ* into an interval:</p>
        <CompareTable
          head={["Bootstrap interval", "How", "When to use"]}
          rows={[
            ["Percentile", "Take the middle 95% of the θ* values.", "Default; fine when θ* is balanced and centred"],
            ["Basic (pivotal)", "Flip the percentile interval around your own value: 2θ̂ minus the quantiles of θ*.", "Flips the skew; rarely better"],
            ["BCa", "A percentile interval with shifted cut points, to fix bias (off-centre θ*) and skew.", "Good general choice; scipy default"],
            ["Bootstrap-t", "In each resample, divide the gap θ* − θ̂ by that resample's own SE, and use those ratios.", "Often most accurate, if each resample has an SE"],
          ]}
        />
        <CodeBlock
          title="All 27 tip rounds, then the median app time by hand and with scipy"
          code={`from itertools import product
import numpy as np
from scipy import stats

# The three tips: list all 27 rounds
tips = [30, 60, 90]
averages = np.array([np.mean(r) for r in product(tips, repeat=3)])
inside = np.mean((averages >= 40) & (averages <= 80))
print(f"tips: {len(averages)} rounds, SE {averages.std():.1f}, share from 40 to 80: {inside:.0%}")

rng = np.random.default_rng(0)
x = np.array([3, 5, 6, 8, 9, 12, 14, 18, 25, 41])  # minutes in the app, 10 users

# By hand: B resamples of size n, with replacement
B = 10_000
idx = rng.integers(0, len(x), size=(B, len(x)))
boot_medians = np.median(x[idx], axis=1)
se = boot_medians.std(ddof=1)
lo, hi = np.percentile(boot_medians, [2.5, 97.5])
print(f"by hand: median {np.median(x)}, SE {se:.2f}, interval {lo} to {hi}")

# scipy: BCa interval by default
res = stats.bootstrap((x,), np.median, n_resamples=10_000, method="BCa", random_state=rng)
ci = res.confidence_interval
print(f"scipy BCa: SE {res.standard_error:.2f}, interval {ci.low} to {ci.high}")`}
          highlightLines={[16, 17]}
          output={`tips: 27 rounds, SE 14.1, share from 40 to 80: 93%
by hand: median 10.5, SE 3.44, interval 6.0 to 18.5
scipy BCa: SE 3.49, interval 6.0 to 18.5`}
        />
        <Trap
          title="Every row of data is a separate draw"
          wrong="Clicks per page view in an A/B test (two versions shown to two groups of users): resample page views."
          right="Resample users, and work out the ratio again in each resample."
          why="Users were assigned to the versions, so users are the independent units. One user's page views are alike. Treating them as separate gives intervals that are too narrow. A formula shortcut for ratios, the delta method, is the other choice."
        />
      </Section>

      <Section id="632" title="Why only about 63.2% of points make it in" eyebrow="Core">
        <p>
          With the tips, one given slip, say the ₹30, is missed by one draw with chance 2/3. It is missed by all three draws with chance 2/3 × 2/3
          × 2/3 = 8/27, about 30% of rounds.
        </p>
        <p>
          With n points, the chance that one given point is never picked is a classic interview question:
        </p>
        <Formula
          label="Out-of-bag probability"
          tex={String.raw`P(\text{point } i \text{ never drawn}) = \Big(1-\frac1n\Big)^n \;\xrightarrow{\,n\to\infty\,}\; e^{-1} \approx 0.368, \qquad E[\text{distinct fraction}] = 1-\Big(1-\frac1n\Big)^n \approx 0.632`}
          where={[
            [String.raw`P`, "chance"],
            [String.raw`n\to\infty`, "as n gets very large"],
            [String.raw`e`, "a number, about 2.718"],
            [String.raw`E`, "average over many resamples"],
          ]}
        >
          <strong>In words:</strong> one draw misses the point with chance 1 − 1/n. Multiply that n times. For many points this is 36.8%, so about 63.2% get in. At n = 10 the share that gets in is 65.1%, and at n = 100 it is 63.4%.
        </Formula>
        <p>In the figure below, each square is one point. Press “One resample” and look for the gray squares: they were never drawn.</p>
        <UniqueFraction />
        <p>
          A <strong>random forest</strong> is a model made of many decision trees. Each tree learns from one resample, so it never
          sees about 36.8% of the data. These <strong>out-of-bag</strong> points give a free test of the model.
        </p>
      </Section>

      <Section id="failures" title="When the bootstrap fails" eyebrow="Advanced">
        <p>
          The bootstrap needs a sample that looks like the population, and a statistic that changes smoothly with the data. Without these, it can
          give confident nonsense.
        </p>
        <p>
          The textbook example is the <strong>maximum</strong>, the largest value. In the figure, look for the tall blue bar. Then choose Mean.
        </p>
        <WhenBootstrapFails />
        <p>
          The sample maximum is in a resample whenever that one point is drawn at least once. The chance is{" "}
          <Tex>{String.raw`1-(1-1/n)^n\approx 63.2\%`}</Tex> for large n. So that share of all resamples gives one single value. No resample can
          go above it.
        </p>
        <p>New real samples would show no such spike, and the true maximum, 10, lies above what you saw.</p>
        <SubHeading>The failure list</SubHeading>
        <ul>
          <li>
            <strong>Extremes and edges:</strong> the max, the min, very high or low percentiles, and true values at the edge of their allowed
            range.
          </li>
          <li>
            <strong>Tiny samples:</strong> with n = 5 there are only 126 different resamples (ignoring order). The sample also cannot show the rare
            values at the ends.
          </li>
          <li>
            <strong>Heavy tails:</strong> some data has huge values very often, so its variance (the SD squared) is infinite. The Cauchy distribution
            is one, and some revenue data comes close. For the average of such data the bootstrap stays wrong even with more data.
          </li>
          <li>
            <strong>Dependent data:</strong> in daily sales, today is like yesterday. Drawing single days breaks that link. Use the{" "}
            <strong>block bootstrap</strong> (draw runs of neighbouring days), or draw whole groups.
          </li>
          <li>
            <strong>Jumpy statistics:</strong> the median of a very small sample can take only a few values. You saw this in the first figure.
          </li>
        </ul>
        <QuickCheck
          question="You bootstrap the 99th percentile of page-load times from 200 requests. What is the main worry?"
          options={[
            "None: the bootstrap works for any statistic",
            "It depends on the 2–3 largest values, and resamples cannot go beyond the largest one, so the interval can be too narrow and unstable",
            "The bootstrap distribution will be exactly a bell curve, which is wrong for percentiles",
            "You must resample without replacement for percentiles",
          ]}
          answer={1}
          explanation="Only about 1% of 200 requests, that is 2, lie above the 99th percentile. A few points drive it, the same problem as with the maximum. Collect more data, fit a curve to the slow end (an extreme-value or log-normal tail), or report a less extreme percentile."
        />
        <Callout kind="note" title="Going deeper: the parametric bootstrap">
          <p>
            If you trust a model, you can resample from the <em>fitted model</em> instead of the data. First fit its settings θ̂. Then make new
            datasets from f(x | θ̂), which means “data as the model with those settings produces it”. Refit on each one. This handles small
            samples better when the model is right. It is how many likelihood-ratio tests (which compare how well two models explain the data) get
            p-values when large-sample theory is shaky.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What are the three steps of the bootstrap?", back: "Draw n from n with replacement, work out the statistic, repeat many times." },
            { front: "How do you get a standard error and a 95% percentile interval?", back: "SE = standard deviation of the bootstrap values θ*. Interval = their 2.5th to 97.5th percentiles." },
            { front: "What share of the points does a large resample contain?", back: "1 − (1 − 1/n)ⁿ → 1 − 1/e ≈ 63.2%. The other 36.8% are left out (out-of-bag)." },
            { front: "Why must you put each slip back?", back: "Without replacement, n draws from n values give the same set every time. The statistic would never change." },
            { front: "Why does the bootstrap fail for the maximum?", back: "About 63% give exactly the sample max, and none go above it." },
            { front: "Do more resamples make the interval narrower?", back: "No. They only reduce computer noise. Usually only more data helps." },
            { front: "Users were randomised. Can you resample page views?", back: "No. Resample users. One user's views are alike, so view resampling is too narrow." },
            { front: "Tips ₹30, ₹60, ₹90: what is the bootstrap SE of the average?", back: "₹14.1: the typical wobble of the 27 averages around ₹60." },
          ]}
        />
        <Connections
          items={[
            { href: "/statistics/sampling-standard-error", title: "Sampling and standard error", why: "The wobble that the bootstrap estimates without a formula." },
            { href: "/statistics/confidence-intervals", title: "Confidence intervals", why: "What the 95% promises." },
            { href: "/machine-learning/random-forests", title: "Random forests", why: "Each tree learns from a resample; the left-out points test it." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Recipe", body: "Draw n from n with replacement, repeat B times. SD = SE; percentiles = interval." },
            { title: "Why it works", body: "The sample stands in for the population (plug-in principle). Accuracy is limited by n, not B." },
            { title: "Where it shines", body: "Medians, percentiles, ratios, correlations, AUC." },
            { title: "63.2%", body: "1 − 1/e of points get in; the rest are out-of-bag." },
            { title: "Intervals", body: "Percentile: default. BCa: fixes bias and skew. Bootstrap-t: often most accurate." },
            { title: "Failure modes", body: "Extremes, tiny n, infinite variance, dependent data." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain the bootstrap in one minute.",
            a: (
              <p>
                <strong>In short:</strong> draw again and again from your own data, and see how much the answer moves. We pretend the sample is the
                population. We draw a new sample of the same size with replacement, recompute the statistic, and repeat thousands of times. The
                standard deviation of those values estimates the standard error. Their 2.5th and 97.5th percentiles give a 95% confidence interval,
                with no formula.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What fraction of the original observations appears in a bootstrap sample, on average?",
            a: (
              <p>
                <strong>In short:</strong> about 63.2% when the sample is large. Each observation is missed with probability (1 − 1/n)<sup>n</sup>,
                which tends to 1/e ≈ 0.368. Some of those that appear do so several times. Random forests use the other 36.8% as out-of-bag test
                data.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you get a confidence interval for the difference in median session length in an A/B test?",
            a: (
              <p>
                <strong>In short:</strong> resample users inside each group, and recompute the difference of medians each time. Resample treatment
                users with replacement, and control users separately. Compute median(treatment) − median(control), repeat about 10,000 times, and
                take the 2.5th and 97.5th percentiles (or BCa). Resample users, not sessions, because one user&apos;s sessions are alike. If 0 is
                outside the interval, the difference is significant at about the 5% level.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Does increasing the number of bootstrap resamples B make the confidence interval narrower?",
            a: (
              <p>
                <strong>In short:</strong> no. B only reduces the computer&apos;s random noise (Monte Carlo noise). The interval settles at a width
                set by the data, and a larger sample size n is what usually narrows it. Use B ≈ 1,000 for standard errors and 5,000 to 10,000 for
                percentile or BCa intervals, so that the end points are stable.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Bootstrap vs permutation test: what's the difference?",
            a: (
              <p>
                <strong>In short:</strong> the bootstrap says how unsure a number is; a permutation test asks whether there is any effect. The
                bootstrap resamples with replacement inside each group, giving standard errors and intervals. A permutation test shuffles the group
                labels without replacement. This shows what “no difference between groups” looks like, and gives a p-value (how often luck alone
                gives a result at least this extreme), close to exact.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "When does the bootstrap fail? Give a concrete example.",
            a: (
              <p>
                <strong>In short:</strong> it fails for things like the maximum, which depend on the very edge of the data. Take a sample from
                Uniform(0, θ), numbers spread evenly from 0 to θ. The bootstrap max equals the sample max with probability 1 − (1 − 1/n)
                <sup>n</sup> ≈ 63% and can never exceed it. The true sampling distribution has no such spike, and θ lies above the sample max. Other
                failures: extreme percentiles, very small n, heavy tails with infinite variance (the bootstrap of the mean is inconsistent, meaning
                more data does not fix it), and dependent data (use block or cluster bootstrap).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How would you bootstrap a time series, e.g. daily revenue, to get a CI for the mean?",
            a: (
              <p>
                <strong>In short:</strong> draw blocks of neighbouring days, not single days. Drawing single days breaks autocorrelation (the link
                between nearby days). With positive links this gives a standard error that is too small. In a moving-block bootstrap, cut the series
                into overlapping blocks of length ℓ, long enough to hold the link, such as a week or more for weekly patterns. Draw blocks with
                replacement and join them up to length n. The stationary bootstrap makes the block length random, so the resampled series behaves
                the same at all times.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
