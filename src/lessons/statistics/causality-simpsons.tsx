import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ColliderSelection, ConfounderDag, CorrelationDetective, KidneyStones, RandomizationSim, SimpsonsScatter } from "./widgets/causality-simpsons";

export default function CausalitySimpsons() {
  return (
    <>
      <Lead>
        <p>
          &quot;Users who do X retain better, so let&apos;s push everyone to do X&quot; is the most common bad idea in product analytics, and interviewers
          use it to see whether you can tell an association from an effect. By the end you&apos;ll be able to name the four ways a correlation arises
          without causation, explain Simpson&apos;s paradox with real numbers, draw a causal graph and pick what to control for, and say exactly why
          randomization fixes all of it.
        </p>
      </Lead>

      <Section id="four-stories" title="Four ways to get a correlation without causation" eyebrow="Basics">
        <p>
          A correlation between X and Y means knowing one tells you something about the other. It does not tell you that changing X will change Y.
          When X does not cause Y, the association almost always comes from one of four places:
        </p>
        <ul>
          <li>
            <strong>Confounding:</strong> a third variable causes both (hot weather → ice cream, hot weather → drowning).
          </li>
          <li>
            <strong>Reverse causation:</strong> Y causes X (crime → more police).
          </li>
          <li>
            <strong>Selection (collider bias):</strong> you only look at units that passed a filter affected by both X and Y (funded startups,
            hospitalized patients, users who didn&apos;t churn).
          </li>
          <li>
            <strong>Chance:</strong> with enough metrics, segments or time windows, something always looks significant.
          </li>
        </ul>
        <CorrelationDetective />
        <Callout kind="tip">
          <p>
            When an interviewer gives you an observational finding, walk through the four stories out loud, name the most plausible confounder, and end
            with &quot;the clean answer is an experiment; if we can&apos;t run one, here&apos;s the quasi-experiment I&apos;d use.&quot;
          </p>
        </Callout>
      </Section>

      <Section id="simpsons-paradox" title="Simpson's paradox: the trend that flips" eyebrow="Core">
        <p>
          Simpson&apos;s paradox is confounding at its most dramatic: an association that holds in every subgroup reverses when the subgroups are
          pooled. In the simulation below a drug truly adds about 2 recovery points per mg for every patient. But doctors give bigger doses to sicker
          patients, and sicker patients recover worse no matter what. Pool everyone together and the drug looks harmful.
        </p>
        <SimpsonsScatter />
        <p>
          The pooled slope is a blend of two things: the within-group effect of dose, and the between-group drift created by severity. The algebra makes
          this explicit. If the true model is <Tex>{String.raw`y = \beta x + \gamma z + \varepsilon`}</Tex> and you regress <Tex>y</Tex> on <Tex>x</Tex>{" "}
          alone, you estimate
        </p>
        <Formula
          label="Omitted-variable bias"
          tex={String.raw`\hat\beta_{\text{pooled}} \;\to\; \beta + \gamma\,\frac{\operatorname{Cov}(x, z)}{\operatorname{Var}(x)}`}
          where={[
            [String.raw`\beta`, "true effect of dose (+2 here)"],
            [String.raw`\gamma`, "effect of severity on recovery (negative)"],
            [String.raw`\operatorname{Cov}(x,z)`, "how strongly severity drives dose (positive)"],
            [String.raw`\gamma\,\tfrac{\operatorname{Cov}(x,z)}{\operatorname{Var}(x)}`, "the bias term"],
          ]}
        >
          A negative <Tex>{String.raw`\gamma`}</Tex> times a positive covariance gives a negative bias. Once it is bigger than <Tex>{String.raw`\beta`}</Tex>,
          the sign flips. The bias vanishes if either arrow is missing: severity doesn&apos;t affect recovery (<Tex>{String.raw`\gamma = 0`}</Tex>) or
          doesn&apos;t affect dose (<Tex>{String.raw`\operatorname{Cov}(x,z) = 0`}</Tex>, which is what randomization guarantees).
        </Formula>
        <SubHeading>The real-world classic: kidney stones</SubHeading>
        <p>
          In a 1986 study of 700 patients, open surgery (A) beat keyhole surgery (B) for small stones and for large stones, yet B had the better overall
          success rate. The overall rate of each treatment is a <em>weighted average</em> of its two stratum rates, and the weights (the case mix) were
          wildly different: surgeons sent the hard, large-stone cases to A.
        </p>
        <KidneyStones />
        <Formula
          label="Backdoor adjustment (standardization)"
          tex={String.raw`P\big(Y=1 \mid do(T=t)\big) \;=\; \sum_{z} P(Y=1 \mid T=t, Z=z)\; P(Z=z)`}
          where={[
            [String.raw`do(T=t)`, "set the treatment for everyone, rather than observe who got it"],
            [String.raw`Z`, "the confounder (stone size)"],
            [String.raw`P(Y=1\mid T=t,Z=z)`, "success rate within a stratum"],
            [String.raw`P(Z=z)`, "share of that stratum in the whole population"],
          ]}
        >
          The pooled rate weights each stratum by <Tex>{String.raw`P(Z=z \mid T=t)`}</Tex>, the case mix that treatment happened to get. Adjustment
          swaps in the same weights for both treatments. For A: 0.51 × 93.1% + 0.49 × 73.0% ≈ 83.3%; for B: 0.51 × 86.7% + 0.49 × 68.8% ≈ 77.9%.
        </Formula>
        <QuickCheck
          question="A new patient arrives and you don't yet know their stone size. Based on the kidney-stone data, which treatment should you recommend?"
          options={[
            "B, because its overall success rate (82.6%) is higher",
            "A, because it is better for both small and large stones, and stone size drove who got which treatment",
            "Neither: the data contradict themselves, so no conclusion is possible",
            "B, because the pooled comparison uses more data than the stratified one",
          ]}
          answer={1}
          explanation={
            <>
              Whatever the patient&apos;s stone size turns out to be, A has the higher success rate for it. Stone size influenced both the treatment
              choice and the outcome, so the pooled comparison is confounded. The adjusted rates (83.3% vs 77.9%) answer &quot;what if everyone got
              A vs B?&quot;
            </>
          }
        />
        <Callout kind="pitfall" title="Always stratify? No.">
          <p>
            The data alone can&apos;t tell you whether the pooled or the stratified answer is right; the causal story does. Stratify on a{" "}
            <em>confounder</em> (a cause of both treatment and outcome). If the third variable were caused by the treatment (say, blood pressure after a
            blood-pressure drug), the pooled number would be the right one and stratifying would hide the effect. That&apos;s the next section.
          </p>
        </Callout>
      </Section>

      <Section id="causal-graphs" title="Causal graphs: what to control for" eyebrow="Core">
        <p>
          A directed acyclic graph (DAG) draws each variable as a node and each direct cause as an arrow. Association flows along <em>paths</em>{" "}
          between X and Y regardless of arrow direction; only paths that follow the arrows from X to Y carry the causal effect. Every path is built from
          three kinds of junction, and the rules for each are all you need:
        </p>
        <CompareTable
          head={["Junction", "Shape", "Path open by default?", "After conditioning on the middle node"]}
          rows={[
            ["Chain (mediator)", "X → M → Y", "Open", "Blocked (you cut the mechanism)"],
            ["Fork (confounder)", "X ← Z → Y", "Open", "Blocked (that's why we adjust for confounders)"],
            ["Collider", "X → C ← Y", "Blocked", "Opened (conditioning creates association)"],
          ]}
        />
        <p>
          A <strong>backdoor path</strong> is any path that starts with an arrow <em>into</em> X. The <strong>backdoor criterion</strong>: a set of
          variables S identifies the causal effect if S blocks every backdoor path and contains no descendant of X. Then the adjustment formula above
          (or a regression that includes S) gives the causal effect. Try it:
        </p>
        <ConfounderDag />
        <QuickCheck
          question="You want the total effect of a new onboarding email on 30-day retention. The email increases week-1 sessions, which in turn drive retention. Should you control for week-1 sessions in the regression?"
          options={[
            "Yes: it is strongly correlated with retention, so it's a confounder",
            "No: it's a mediator on the causal path; controlling for it removes part of the effect you're trying to measure",
            "Yes: adding more controls can only reduce bias",
            "Only if the email was randomized",
          ]}
          answer={1}
          explanation={
            <>
              Sessions sit <em>after</em> the treatment (X → M → Y). Conditioning on them blocks that causal path, so you&apos;d measure only the
              &quot;direct&quot; effect and conclude the email does less than it does. Never control for post-treatment variables when you want a total
              effect.
            </>
          }
        />
      </Section>

      <Section id="randomization" title="Why randomization works" eyebrow="Core">
        <p>
          The potential-outcomes view makes the problem precise. Each unit has two outcomes, <Tex>{String.raw`Y(1)`}</Tex> if treated and{" "}
          <Tex>{String.raw`Y(0)`}</Tex> if not, and we only ever see one. The naive comparison decomposes into the effect plus a bias term:
        </p>
        <Formula
          label="Naive difference = effect + selection bias"
          tex={String.raw`\underbrace{E[Y\mid T{=}1] - E[Y\mid T{=}0]}_{\text{what you measure}} \;=\; \underbrace{E[Y(1) - Y(0)\mid T{=}1]}_{\text{effect on the treated}} \;+\; \underbrace{E[Y(0)\mid T{=}1] - E[Y(0)\mid T{=}0]}_{\text{selection bias}}`}
        >
          Selection bias asks: would the treated group have done differently even without treatment? When doctors treat the sickest patients, yes: their
          untreated outcome is worse. Random assignment makes <Tex>T</Tex> independent of <Tex>{String.raw`(Y(0), Y(1))`}</Tex>, so the bias term is zero in
          expectation and the difference in means estimates the average treatment effect.
        </Formula>
        <RandomizationSim />
        <p>
          The key word is <em>everything</em>. Adjusting for severity would also fix the doctor-decides design here, because severity is the only
          confounder and we measured it. In real data you never know you have measured all of them. A coin flip doesn&apos;t care: it balances
          motivation, income, device, mood and every other variable you didn&apos;t think of.
        </p>
        <CodeBlock
          title="Adjusting for a measured confounder in a regression"
          code={`import pandas as pd
import statsmodels.formula.api as smf

# Observational data with columns: recovery, dose, severity
naive    = smf.ols("recovery ~ dose", data=df).fit()
adjusted = smf.ols("recovery ~ dose + C(severity)", data=df).fit()
naive.params["dose"]      # negative: confounded by severity
adjusted.params["dose"]   # positive: compares patients of equal severity

# Kidney stones: standardize both treatments to the same case mix
ks = pd.DataFrame({"treatment": ["A", "A", "B", "B"], "size": ["small", "large"] * 2,
                   "success": [81, 192, 234, 55], "n": [87, 263, 270, 80]})
rates = ks.assign(rate=ks.success / ks.n).pivot(index="size", columns="treatment", values="rate")
weights = ks.groupby("size").n.sum() / ks.n.sum()   # P(Z=z): large 0.49, small 0.51
rates.mul(weights, axis=0).sum()                    # A ≈ 0.833, B ≈ 0.779`}
          highlightLines={[6, 15]}
        />
        <Callout kind="note" title="When you can't randomize">
          <p>
            Observational methods all trade the coin flip for an assumption you must defend: <strong>matching / propensity scores / IPW</strong> (no
            unmeasured confounders), <strong>difference-in-differences</strong> (parallel trends), <strong>regression discontinuity</strong> (units just
            above and below a cutoff are comparable), <strong>instrumental variables</strong> (the instrument affects Y only through X), and{" "}
            <strong>synthetic control</strong> (a weighted mix of untreated units tracks the treated one before the intervention).
          </p>
        </Callout>
      </Section>

      <Section id="colliders" title="Colliders: the trap of controlling for too much" eyebrow="Advanced">
        <p>
          &quot;Control for everything you can&quot; sounds safe and is wrong. Conditioning on a <strong>collider</strong>, a common effect of two
          variables, creates an association between them that doesn&apos;t exist in the population. You condition on a collider whenever you filter on
          it, stratify by it, or put it in a regression.
        </p>
        <ColliderSelection />
        <p>Collider bias hides in everyday analyses:</p>
        <ul>
          <li>
            <strong>Survivorship:</strong> analyzing only users who are still active (activity depends on both the feature and their satisfaction).
          </li>
          <li>
            <strong>Berkson&apos;s paradox:</strong> among hospitalized patients two unrelated diseases look negatively correlated, because either one
            alone can get you admitted.
          </li>
          <li>
            <strong>Post-treatment filters:</strong> &quot;among users who opened the email, the new subject line has lower click-through&quot;; the
            subject line changed <em>who</em> opens, so the two groups of openers are no longer comparable.
          </li>
          <li>
            <strong>M-bias:</strong> a pre-treatment variable that is a collider of two unobserved causes (Z3 in the puzzle graph). Adjusting for it
            alone opens a path that was closed.
          </li>
        </ul>
        <QuickCheck
          question="An analyst finds that among employees who were promoted, those with higher performance ratings had lower peer-feedback scores. Both factors feed into promotions. What's the most likely explanation?"
          options={[
            "Strong performers alienate their peers",
            "Peer feedback is biased against high performers",
            "Conditioning on promotion (a common effect of both) induced a negative correlation",
            "Reverse causation: low peer feedback makes people work harder",
          ]}
          answer={2}
          explanation={
            <>
              Promotion is a collider: performance → promoted ← peer feedback. Among promoted people, someone with a modest rating must have had great
              peer feedback to get through, and vice versa. The negative correlation can appear even if the two are unrelated across all employees.
            </>
          }
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Four non-causal stories", body: "Confounding, reverse causation, selection (collider), chance. Check all four before believing an effect." },
            { title: "Simpson's paradox", body: "A pooled rate is a weighted average of subgroup rates; different case mixes can flip the comparison." },
            { title: "Backdoor criterion", body: "Adjust for a set that blocks every path entering X, with no descendants of X. Then Σ_z P(Y|T,z)P(z) is causal." },
            { title: "Don't over-control", body: "Mediators and other post-treatment variables block real effect; colliders open fake paths." },
            { title: "Randomization", body: "Makes treatment independent of potential outcomes, so selection bias is zero in expectation, for measured and unmeasured confounders." },
            { title: "No experiment?", body: "Matching/IPW, diff-in-diff, RDD, IV, synthetic control: each swaps randomization for an assumption you must defend." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a confounder? Give an example from a product.",
            a: (
              <p>
                A variable that causes both the treatment and the outcome, creating a non-causal association between them. Example: users who adopt a
                new &quot;saved searches&quot; feature retain 40% better, but engagement drives both adoption and retention. The comparison mixes the
                feature&apos;s effect with the difference between engaged and casual users. You&apos;d randomize the feature (or its prominence) to get
                the causal effect.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Explain Simpson's paradox in two sentences with an example.",
            a: (
              <p>
                A trend that holds within every subgroup reverses when the groups are pooled, because the groups differ in size or composition across the
                comparison. Kidney stones: open surgery wins for small stones (93% vs 87%) and large stones (73% vs 69%) but loses overall (78% vs 83%)
                because it was given mostly to hard, large-stone cases.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Users who use feature X have 2× higher retention. The PM wants to push all users into X. What do you say?",
            a: (
              <>
                <p>
                  The 2× is an association. Likely confounders: engagement, tenure, plan type. Reverse causation is possible too (retained users have
                  more time to discover X). Pushing everyone into X won&apos;t produce 2×; the true effect could even be zero.
                </p>
                <p>
                  Best: an A/B test that promotes X to a random half (an encouragement design), measuring retention on everyone assigned (intent to
                  treat). If not possible: match on pre-period engagement, use diff-in-diff around the launch, or exploit a staggered rollout.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does randomization remove confounding, including from variables you didn't measure?",
            a: (
              <p>
                Assignment is decided by a coin that is independent of everything about the user, so treatment is independent of the potential outcomes{" "}
                <Tex>{String.raw`(Y(0), Y(1))`}</Tex>. Then <Tex>{String.raw`E[Y(0)\mid T=1] = E[Y(0)\mid T=0]`}</Tex>, the selection-bias term is zero, and
                the difference in means is unbiased for the average treatment effect. Any covariate, measured or not, is balanced in expectation;
                imbalance in a single experiment is just noise, which the standard error already accounts for.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How can Simpson's paradox show up inside an A/B test?",
            a: (
              <p>
                When the traffic split changes over time. Say day 1 runs 1% treatment and day 2 runs 50%, and day 2 has much lower baseline conversion
                (a weekend). Treatment can win on each day yet lose when you pool, because most of its users came from the low-converting day. Fixes: keep
                the allocation constant for the analysis window, analyze only the stable ramp period, or stratify by period and combine with fixed
                weights.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why shouldn't you just control for every variable you have?",
            a: (
              <p>
                Some variables make things worse. Mediators (caused by the treatment) block part of the effect you want. Colliders (common effects)
                open spurious paths when conditioned on, and that includes pre-treatment colliders (M-bias). Descendants of the outcome bias the estimate
                too. The right set comes from a causal graph via the backdoor criterion: block every backdoor path, add nothing caused by the treatment.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "You can't run an experiment on a pricing change that launched in some countries first. How would you estimate its effect?",
            a: (
              <p>
                Difference-in-differences: compare the before/after change in launch countries with the before/after change in comparable non-launch
                countries. The key assumption is parallel trends, which you check on several pre-launch periods (an event-study plot with leads near
                zero). Watch for concurrent shocks in the launch countries and spillovers. Synthetic control is a stronger alternative when there are
                few treated units: build a weighted combination of untreated countries that tracks the treated country before launch.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
