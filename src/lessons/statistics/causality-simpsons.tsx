import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ColliderSelection, ConfounderDag, CorrelationDetective, KidneyStones, RandomizationSim, SimpsonsScatter } from "./widgets/causality-simpsons";

function HotDayPicture() {
  return (
    <svg
      viewBox="0 0 260 160"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A hot day has an arrow to ice cream sold and an arrow to drownings. A crossed-out dashed line shows that ice cream does not cause drownings"
    >
      <rect x={90} y={8} width={80} height={30} rx={8} fill="#eef2ff" stroke="#4f46e5" strokeWidth={2} />
      <text x={130} y={27} fontSize={12} textAnchor="middle" fill="#18181b">
        hot day
      </text>
      <line x1={108} y1={38} x2={66} y2={92} stroke="#4f46e5" strokeWidth={2.5} />
      <path d="M58 102 L61 86 L73 95 Z" fill="#4f46e5" />
      <line x1={152} y1={38} x2={194} y2={92} stroke="#4f46e5" strokeWidth={2.5} />
      <path d="M202 102 L187 95 L199 86 Z" fill="#4f46e5" />
      <rect x={4} y={104} width={100} height={30} rx={8} fill="#ffffff" stroke="#52525b" strokeWidth={1.5} />
      <text x={54} y={123} fontSize={11} textAnchor="middle" fill="#18181b">
        ice cream sold
      </text>
      <rect x={156} y={104} width={100} height={30} rx={8} fill="#ffffff" stroke="#52525b" strokeWidth={1.5} />
      <text x={206} y={123} fontSize={11} textAnchor="middle" fill="#18181b">
        drownings
      </text>
      <line x1={106} y1={119} x2={154} y2={119} stroke="#a1a1aa" strokeWidth={2} strokeDasharray="5 4" />
      <line x1={122} y1={111} x2={138} y2={127} stroke="#dc2626" strokeWidth={3} />
      <line x1={138} y1={111} x2={122} y2={127} stroke="#dc2626" strokeWidth={3} />
      <text x={130} y={152} fontSize={10} textAnchor="middle" fill="#52525b">
        no cause between these two
      </text>
    </svg>
  );
}

export default function CausalitySimpsons() {
  return (
    <>
      <Lead>
        <p>
          Days with more ice-cream sales also have more drownings. Should a city ban ice cream to save swimmers? No. Hot days sell ice cream,
          and hot days send people swimming.
        </p>
        <p>
          Apps make the same mistake: “users who do X stay longer, so push everyone to do X”. Here you learn to find the real effect.
        </p>
      </Lead>

      <BigIdea
        hook="Two things can move together because a third thing moves both."
        because="Seeing two things move together does not tell you what happens if you change one of them."
      >
        <HotDayPicture />
      </BigIdea>

      <Section id="by-hand" title="Two coaching centres" eyebrow="Start here">
        <p>Two coaching centres each prepared 100 students. At Centre A, 45 passed. At Centre B, 75 passed.</p>
        <QuickCheck
          kind="predict"
          question="Which centre teaches better?"
          options={["Centre B: 75 beats 45", "Centre A", "You can't tell yet: ask which exam the students took"]}
          answer={2}
          explanation="The students may not have taken the same exam. Split them by exam and look again."
        />
        <p>There were two exams, an easy one and a hard one:</p>
        <CompareTable
          head={["Exam", "Centre A", "Centre B"]}
          rows={[
            ["Easy", "9 of 10 (90%)", "72 of 90 (80%)"],
            ["Hard", "36 of 90 (40%)", "3 of 10 (30%)"],
            ["Both", "45 of 100", "75 of 100"],
          ]}
        />
        <p>
          A is 10 percentage points better on each exam, yet much worse overall. Why? At A, 90 of the 100 students took the hard exam. At B, only 10
          did. Few people pass the hard exam anywhere.
        </p>
        <p>
          <strong>A fair comparison</strong> gives both the same mix: half easy, half hard. That is the real mix (100 students each).
        </p>
        <StepsList
          items={[
            { title: "Centre A with the fair mix", body: "0.5 × 90% + 0.5 × 40% = 65%." },
            { title: "Centre B with the fair mix", body: "0.5 × 80% + 0.5 × 30% = 55%." },
            { title: "Compare", body: "A is 10 points ahead." },
          ]}
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Which centre a student went to", "treatment (the thing you want to judge)", "T"],
            ["Pass or not", "outcome (the result)", "Y"],
            ["Which exam: it affects the choice of centre and the chance to pass", "confounder", "Z"],
            ["The winner flips when you add the groups together", "Simpson's paradox", "none"],
            ["Comparing inside each exam", "stratify (each group is a stratum)", "Z = z"],
            ["Giving both centres the same mix", "adjust, or standardise", "P(Z = z)"],
          ]}
        />
      </Section>

      <Section id="four-stories" title="Four ways two things move together without cause" eyebrow="Basics">
        <p>
          Two things are <strong>correlated</strong> when knowing one tells you something about the other. Another word for this link is an{" "}
          <strong>association</strong>. Call the things X and Y. The link does not tell you that changing X will change Y. When X does not cause Y, the link almost always comes from
          one of four places:
        </p>
        <ul>
          <li>
            <strong>Confounding:</strong> a third thing causes both. Hot weather raises ice-cream sales and drownings.
          </li>
          <li>
            <strong>Reverse causation:</strong> the arrow points the other way, so Y causes X. More crime brings more police.
          </li>
          <li>
            <strong>Selection:</strong> you only look at cases that passed a filter, and both X and Y affect who passes. Examples are funded startups,
            patients in hospital, or users who did not leave. This is also called <strong>collider bias</strong>, explained further down.
          </li>
          <li>
            <strong>Chance:</strong> check enough numbers, user groups or time periods, and something will usually look special by luck.
          </li>
        </ul>
        <p>In the game below, pick a story for each headline.</p>
        <CorrelationDetective />
        <Callout kind="tip">
          <p>
            Data that was only watched, not tested, is <strong>observational</strong>. In an interview, say the four stories, name the likeliest third
            thing, and add: “An experiment would settle it.”
          </p>
        </Callout>
      </Section>

      <Section id="simpsons-paradox" title="Simpson's paradox: the trend that flips" eyebrow="Core">
        <p>
          Confounding is the usual cause of <strong>Simpson&apos;s paradox</strong>. Here is the same flip with a medicine. In the figure below, every
          extra mg truly adds 2 recovery points. But doctors give bigger doses to sicker patients, and sicker patients recover less. Press “Split by severity” and watch the trend turn round.
        </p>
        <SimpsonsScatter />
        <p>
          The line through all patients mixes two things. First in words:{" "}
          <strong>the slope you measure = the true effect + the part that belongs to the hidden third thing</strong>. A <strong>slope</strong> is how
          much y changes when x goes up by 1.
        </p>
        <p>
          Suppose the truth is <Tex>{String.raw`y = \beta x + \gamma z + \varepsilon`}</Tex>. Here ε is leftover luck. But you fit a straight line of y
          on x only, and leave z out. With lots of data, you get:
        </p>
        <Formula
          label="Omitted-variable bias (the slope is wrong because z is left out)"
          tex={String.raw`\hat\beta_{\text{pooled}} \;\to\; \beta + \gamma\,\frac{\operatorname{Cov}(x, z)}{\operatorname{Var}(x)}`}
          where={[
            [String.raw`\hat\beta_{\text{pooled}}`, "the slope with everyone together"],
            [String.raw`\to`, "gets close to, as the data grow"],
            [String.raw`\beta`, "“beta”: the true effect of x"],
            [String.raw`\gamma`, "“gamma”: the effect of the third thing z on y"],
            [String.raw`\operatorname{Cov}(x,z)`, "covariance: do x and z rise together?"],
            [String.raw`\operatorname{Var}(x)`, "variance: how spread out x is"],
            [String.raw`\gamma\,\tfrac{\operatorname{Cov}(x,z)}{\operatorname{Var}(x)}`, "the bias"],
          ]}
        >
          <strong>In words:</strong> for the centres, let x = 1 for Centre A and z = 1 for the hard exam. The true effect is +0.10. The hard exam
          changes the pass rate by −0.50. The fraction is 0.9 − 0.1 = 0.8, the gap in hard-exam share. So you measure 0.10 + (−0.50 × 0.8) = −0.30,
          which is 45% − 75%.
        </Formula>
        <p>
          When the bias is negative and bigger in size than a positive true effect, the sign flips. No bias if z does not affect y (<Tex>{String.raw`\gamma = 0`}</Tex>), or z is not linked to x (<Tex>{String.raw`\operatorname{Cov}(x,z) = 0`}</Tex>).
          Choosing x by a coin flip gives the second one.
        </p>

        <SubHeading>The real-world classic: kidney stones</SubHeading>
        <p>
          A 1986 study looked at 700 patients with kidney stones. Treatment A was open surgery. Treatment B was keyhole surgery, through a small cut. A
          won for small stones and for large stones, yet B had the higher overall success rate.
        </p>
        <p>
          Surgeons sent most large-stone cases to A. Each overall rate is a <strong>weighted average</strong> of the two group rates. Switch the views.
        </p>
        <KidneyStones />
        <p>
          The fair mix has a formula. It uses <Tex>{String.raw`do(T=t)`}</Tex>, which means “give treatment t to everyone”.
        </p>
        <Formula
          label="Backdoor adjustment (standardisation)"
          tex={String.raw`P\big(Y=1 \mid do(T=t)\big) \;=\; \sum_{z} P(Y=1 \mid T=t, Z=z)\; P(Z=z)`}
          where={[
            [String.raw`P(Y=1\mid \ldots)`, "share of successes, given what follows the bar"],
            [String.raw`do(T=t)`, "set treatment t for everyone"],
            [String.raw`\sum_z`, "add up over every group z"],
            [String.raw`P(Y=1\mid T=t,Z=z)`, "success rate of t inside group z"],
            [String.raw`P(Z=z)`, "share of group z among all people"],
          ]}
        >
          <strong>In words:</strong> take each group&apos;s success rate, weigh it by the group&apos;s share of everyone, and add. Centre A: 0.5 × 90% +
          0.5 × 40% = 65%. Kidney A: 0.51 × 93.1% + 0.49 × 73.0% ≈ 83.3%. Kidney B: 0.51 × 86.7% + 0.49 × 68.8% ≈ 77.9%.
        </Formula>
        <p>
          The overall rate uses each treatment&apos;s own mix, <Tex>{String.raw`P(Z=z \mid T=t)`}</Tex>. Adjusting uses one shared mix.
        </p>
        <QuickCheck
          question="A new patient arrives and you don't yet know their stone size. Based on the kidney-stone data, which treatment should you recommend?"
          options={[
            "B, because its overall success rate (82.6%) is higher",
            "A, because it is better for both small and large stones, and stone size drove who got which treatment",
            "Neither: the data contradict themselves, so no conclusion is possible",
            "B, because the overall comparison uses more data than the split one",
          ]}
          answer={1}
          explanation="A has the higher success rate for either stone size. Adjusted: 83.3% vs 77.9%."
        />
        <Trap
          title="“you should always split by the third thing”"
          wrong="A blood-pressure drug works by lowering blood pressure. Compare drug and no-drug patients who ended with the same blood pressure."
          right="Use the overall numbers here. Blood pressure comes after the drug. Holding it fixed hides the very effect you want."
          why="The story of causes decides, not the numbers. Split by a cause of both, not by a result of the treatment."
        />
      </Section>

      <Section id="causal-graphs" title="Causal graphs: what to control for" eyebrow="Core">
        <p>
          Draw each thing as a dot, with arrows from causes to what they directly cause. That picture is a <strong>causal graph</strong>. Its full
          name is <strong>DAG</strong>, directed acyclic graph: the arrows have a direction and never go round in a loop.
        </p>
        <p>
          A <strong>path</strong> is any route from X to Y, walking with or against the arrows. A link can travel along a path either way. Only paths
          that follow the arrows from X to Y carry the effect of X.
        </p>
        <p>
          Paths are built from three kinds of joint. To <strong>control for</strong> a thing means to compare only cases where it is the same. The
          formal word is <strong>conditioning</strong>. Three everyday examples:
        </p>
        <ul>
          <li>
            <strong>Chain:</strong> study → know more → pass. The middle step is called a <strong>mediator</strong>. Compare students who know the same
            amount, and studying seems to do nothing.
          </li>
          <li>
            <strong>Fork:</strong> ice cream ← hot day → drownings. The top is a confounder. Compare days with the same temperature, and the link goes
            away.
          </li>
          <li>
            <strong>Collider:</strong> talent → picked for a film ← looks. Two arrows crash into one dot. There is no link until you look only at picked
            people.
          </li>
        </ul>
        <CompareTable
          head={["Junction", "Shape", "Does a link pass at first?", "After you control for the middle"]}
          rows={[
            ["Chain (mediator)", "X → M → Y", "Yes (open)", "No (blocked: you cut the way the effect travels)"],
            ["Fork (confounder)", "X ← Z → Y", "Yes (open)", "No (blocked: this is why we adjust)"],
            ["Collider", "X → C ← Y", "No (blocked)", "Yes (opened: a false link appears)"],
          ]}
        />
        <p>
          A <strong>backdoor path</strong> starts with an arrow pointing <em>into</em> X, like X ← Z → Y. It brings a link that X did not cause. The{" "}
          <strong>backdoor criterion</strong> says which set S of things to control for. S must block every backdoor path. S must also contain nothing
          that X causes, directly or through others (no <strong>descendant</strong> of X).
        </p>
        <p>
          With such a set, the fair-mix formula, or a well-shaped regression (line fitting) with S, gives the effect. In the figure, click dots to
          control for them until no false path is open.
        </p>
        <ConfounderDag />
        <QuickCheck
          question="You want the total effect of a new welcome email on 30-day retention (still using the app after 30 days). The email increases week-1 visits, which in turn raise retention. Should you control for week-1 visits?"
          options={[
            "Yes: visits are strongly linked with retention, so they are a confounder",
            "No: visits are a middle step (mediator); controlling for them removes part of the effect you want",
            "Yes: adding more controls can only reduce bias",
            "Only if the email was sent at random",
          ]}
          answer={1}
          explanation="Email → visits → retention. Controlling for visits blocks that route and leaves only the “direct” effect. For a total effect, do not control for things that come after the treatment."
        />
      </Section>

      <Section id="randomization" title="Why a coin flip works" eyebrow="Core">
        <p>
          You took tuition and scored 70. What would you have scored without it? Nobody can know, because you did only one of the two. Every person has
          two <strong>potential outcomes</strong>: <Tex>{String.raw`Y(1)`}</Tex> with the treatment and <Tex>{String.raw`Y(0)`}</Tex> without. We only
          ever see one.
        </p>
        <p>
          So we compare different people: treated against untreated. That gap holds the real effect plus a second part. The second part is how different
          the two groups were anyway. It is called <strong>selection bias</strong> (not the filter story above).
        </p>
        <Formula
          label="Plain difference = effect + selection bias"
          tex={String.raw`\underbrace{E[Y\mid T{=}1] - E[Y\mid T{=}0]}_{\text{what you measure}} \;=\; \underbrace{E[Y(1) - Y(0)\mid T{=}1]}_{\text{effect on the treated}} \;+\; \underbrace{E[Y(0)\mid T{=}1] - E[Y(0)\mid T{=}0]}_{\text{selection bias}}`}
          where={[
            [String.raw`E[\ldots]`, "the average"],
            [String.raw`T{=}1`, "treated (here: went to Centre A)"],
            [String.raw`T{=}0`, "not treated (went to Centre B)"],
            [String.raw`Y(0)`, "the result this person would get untreated"],
          ]}
        >
          <strong>In words:</strong> suppose A&apos;s students had gone to B and passed each exam at B&apos;s rates. Then 0.1 × 80% + 0.9 × 30% = 35%
          would pass. The effect on them is 45 − 35 = +10. Selection bias is 35 − 75 = −40. Together: 10 − 40 = −30, the plain gap 45 − 75.
        </Formula>
        <p>
          Now let a coin decide who is treated. The coin knows nothing about anyone, so <Tex>T</Tex> is <strong>independent</strong> of{" "}
          <Tex>{String.raw`(Y(0), Y(1))`}</Tex>. On average the two groups are alike, so the selection bias is zero on average. The plain difference then
          estimates the <strong>average treatment effect</strong> (the average gain over everyone). This is <strong>randomization</strong>.
        </p>
        <p>Below, a doctor or a coin chooses who is treated. Run many studies and compare the two hills.</p>
        <RandomizationSim />
        <p>
          Adjusting for severity would also work here, because it is the only confounder and we measured it. In real data you never know that. A coin
          balances everything on average: mood, income, phone type and things you never thought of.
        </p>
        <p>In code: the coaching students first, then the kidney stones.</p>
        <CodeBlock
          title="Adjusting for a measured confounder in a regression"
          code={`import pandas as pd
import statsmodels.formula.api as smf

# (centre_a, hard exam, students, passed)
groups = [(1, 0, 10, 9), (1, 1, 90, 36), (0, 0, 90, 72), (0, 1, 10, 3)]
rows = [(a, h, int(i < k)) for a, h, n, k in groups for i in range(n)]
df = pd.DataFrame(rows, columns=["centre_a", "hard", "passed"])

naive = smf.ols("passed ~ centre_a", data=df).fit()
adjusted = smf.ols("passed ~ centre_a + C(hard)", data=df).fit()
print(round(naive.params["centre_a"], 2))     # exam ignored
print(round(adjusted.params["centre_a"], 2))  # same exam compared

# kidney stones: one shared case mix for both treatments
ks = pd.DataFrame({"treatment": ["A", "A", "B", "B"], "size": ["small", "large"] * 2,
                   "success": [81, 192, 234, 55], "n": [87, 263, 270, 80]})
rates = ks.assign(rate=ks.success / ks.n).pivot(index="size", columns="treatment", values="rate")
weights = ks.groupby("size").n.sum() / ks.n.sum()   # P(Z=z)
result = rates.mul(weights, axis=0).sum()
print(round(float(result["A"]), 3), round(float(result["B"]), 3))`}
          output={`-0.3
0.1
0.833 0.779`}
          highlightLines={[10, 19]}
        />
        <Callout kind="note" title="Going deeper: when you can't flip a coin">
          <p>Each method below replaces the coin with an assumption that you must defend:</p>
          <ul>
            <li>
              <strong>Matching, propensity scores, IPW</strong> (compare or re-weigh similar people): no unmeasured confounders, and similar people
              exist in both groups.
            </li>
            <li>
              <strong>Difference-in-differences</strong> (compare two before-and-after changes): parallel trends, meaning both groups would have moved
              alike.
            </li>
            <li>
              <strong>Regression discontinuity</strong>: people right above and right below a cut-off are alike.
            </li>
            <li>
              <strong>Instrumental variables</strong> (an outside nudge, the instrument): it moves X, has no shared cause with Y, and affects Y only
              through X.
            </li>
            <li>
              <strong>Synthetic control</strong>: a weighted mix of untreated units follows the treated one before the change.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section id="colliders" title="Colliders: the trap of controlling for too much" eyebrow="Advanced">
        <p>
          A restaurant stays open if its food is good or its location is good. Among open restaurants, one in a bad spot had better have good food. So
          food and location seem to pull against each other, even if they are unrelated for all new restaurants.
        </p>
        <p>
          “Open” is a <strong>collider</strong>: a result that two things both cause. Controlling for a collider creates a false link between its causes.
          Filtering on it, splitting by it or adding it to a regression all count as controlling.
        </p>
        <QuickCheck
          kind="predict"
          question="Talent and looks have no link at all. You now study only famous people, who needed enough talent plus looks. What link do you see among them?"
          options={["None: they are still unrelated", "Positive: famous people have more of both", "Negative: more of one goes with less of the other"]}
          answer={2}
          explanation="Negative. A famous person with little talent must have strong looks to have got in. The figure below shows it: drag the bar and switch on “Show only famous people”."
        />
        <ColliderSelection />
        <p>Collider bias hides in everyday work:</p>
        <ul>
          <li>
            <strong>Survivorship:</strong> you study only users who are still active. Staying active depends on both the feature and how happy they are.
          </li>
          <li>
            <strong>Berkson&apos;s paradox:</strong> either of two unrelated illnesses can put you in hospital. Among patients there, the two can look
            negatively linked.
          </li>
          <li>
            <strong>Filters after the treatment:</strong> “among users who opened the email, the new subject line got fewer clicks”. The subject line
            changed <em>who</em> opens it, so the two groups of openers are no longer alike.
          </li>
          <li>
            <strong>M-bias:</strong> a thing fixed before the treatment can also be a collider. Example below.
          </li>
        </ul>
        <p>
          Does joining a music club raise marks? Say a home that loves music makes a child join, and also buys a piano. Money also buys a piano, and pays
          for tuition that raises marks. “Has a piano” is a collider. Look only at homes with a piano, and a false link appears between the club and
          marks. The picture of these arrows is shaped like an M.
        </p>
        <Callout kind="note" title="Going deeper: more than one way to open a path">
          <p>
            Controlling for something that a collider causes also opens the path, partly. In the puzzle graph above, Z3 is a collider on one path and a
            confounder on others. So you control for Z3 and also for Z1 or Z2. In pure M-bias the middle thing causes neither X nor Y, so leave it
            alone.
          </p>
        </Callout>
        <Trap
          title="“controlling for more things is always safer”"
          wrong="We have 40 columns about each user, so put all 40 in the regression."
          right="First draw what causes what. Control for common causes. Leave out things the treatment causes, and colliders."
          why="A middle step swallows part of the real effect. A collider creates a link that was not there."
        />
        <QuickCheck
          question="An analyst finds that among promoted employees, those with higher performance ratings had lower peer-feedback scores. Both affect promotion. What is the most likely explanation?"
          options={[
            "Strong performers upset their peers",
            "Peer feedback is unfair to high performers",
            "Looking only at promoted people (a result of both) created a negative link",
            "Reverse causation: low peer feedback makes people work harder",
          ]}
          answer={2}
          explanation="Promotion is a collider: performance → promoted ← peer feedback. A promoted person with a modest rating must have had great peer feedback to get through, and the other way round. The negative link can appear even if the two are unrelated across all employees."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Centre A: 45 of 100 pass. Centre B: 75 of 100. How can A still be better?", back: "A wins each exam: 90 vs 80 (easy), 40 vs 30 (hard). Most of A's students took the hard exam. With a half-and-half mix: A 65%, B 55%." },
            { front: "Fair-mix (backdoor) formula?", back: "Effect of giving t to all = sum over groups z of: success rate of t in group z × share of z among everyone." },
            { front: "Slope when a third thing z is left out?", back: "Measured slope = true effect + γ × Cov(x, z) ÷ Var(x).\nγ is the effect of z on y. The second part is the bias." },
            { front: "What does a plain treated-minus-untreated gap contain?", back: "The effect on the treated + selection bias (how different the two groups would be with no treatment at all)." },
            { front: "Why does a coin flip remove even unmeasured confounders?", back: "The coin ignores everything about the person, so on average the groups are alike in all things, seen or unseen." },
            { front: "Why does controlling for a collider cause trouble?", back: "A collider is a result of two things. Among cases with the same result, one cause can make up for the other, so a false link appears." },
            { front: "Higher overall success rate, so it is the better treatment?", back: "Not always. The groups may hold different mixes of easy and hard cases. Compare inside each group, if the grouping is a cause of both." },
            { front: "Should you control for every column you have?", back: "No. A middle step (mediator) removes real effect, and a collider adds a false link. Draw the causes first." },
          ]}
        />
        <Connections
          items={[
            { href: "/statistics/ab-testing", title: "A/B testing", why: "The coin flip used on real users, with its own traps." },
            { href: "/probability/conditional-probability", title: "Conditional probability", why: "The “given that” bar behind group rates and overall rates." },
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "Where slopes come from, and why a weight is a link, not a cause." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Four non-causal stories", body: "Confounding, reverse causation, selection (collider), chance. Check all four before you believe an effect." },
            { title: "Simpson's paradox", body: "An overall rate is a weighted average of group rates. Different mixes of cases can flip the comparison." },
            { title: "Backdoor criterion", body: "Adjust for a set that blocks every path entering X and holds nothing X causes. Then Σ_z P(Y|T,z)P(z) is the effect." },
            { title: "Don't over-control", body: "Mediators block real effect. Colliders open false paths." },
            { title: "Randomization", body: "Selection bias is zero on average, for seen and unseen confounders." },
            { title: "No experiment?", body: "Every other method needs an assumption you must defend." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a confounder? Give an example from a product.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is a third thing that causes both the treatment and the result.
                </p>
                <p>
                  Say users of a new “saved searches” feature stay 40% more often. Keen users both adopt it and stay, so the gap mixes the two.
                  Randomize who gets the feature (or how visible it is).
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Explain Simpson's paradox in two sentences with an example.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a winner in every group can lose overall, because the mixes differ.
                </p>
                <p>
                  Kidney stones: open surgery wins for small stones (93% vs 87%) and large stones (73% vs 69%). It loses overall (78% vs 83%) because it
                  was given mostly to hard, large-stone cases.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Users who use feature X have 2× higher retention. The PM wants to push all users into X. What do you say?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 2× is a link, not proof, so test it before you push.
                </p>
                <p>
                  Likely confounders: how keen the user is, how long they have had the app, and their plan. Reverse causation is possible too: users who
                  stay have more time to find X. The true effect could be zero.
                </p>
                <p>
                  Best: an A/B test (a coin-flip experiment) that promotes X to a random half. This is called an encouragement design. Compare
                  retention for everyone assigned, whether they used X or not (intent to treat). That measures the effect of promoting X. If you cannot
                  test: match users on how active they were before, use difference-in-differences around the launch, or use a launch that reached
                  groups at different times.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does randomization remove confounding, including from variables you didn't measure?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a coin knows nothing about the user, so the two groups are alike on average.
                </p>
                <p>
                  Treatment is then independent of the potential outcomes <Tex>{String.raw`(Y(0), Y(1))`}</Tex>. So{" "}
                  <Tex>{String.raw`E[Y(0)\mid T=1] = E[Y(0)\mid T=0]`}</Tex>, the selection-bias term is zero, and the difference in means is unbiased
                  (right on average) for the average treatment effect. Every trait, measured or not, is balanced on average. Leftover imbalance is luck, which the standard error (usual wobble) counts.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How can Simpson's paradox show up inside an A/B test?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it happens when the share of users in the new version changes during the test.
                </p>
                <p>
                  Say day 1 gives 1% of users the new version and day 2 gives 50%. Day 2 is a weekend, when fewer people buy. The new version can win on
                  each day yet lose overall, because most of its users came from the weak day. Fixes: keep the split the same for the period you analyse,
                  analyse only the days after the split stopped changing, or compare day by day and combine with fixed weights.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why shouldn't you control for every variable you have?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> some variables make the answer worse.
                </p>
                <p>
                  Mediators (caused by the treatment) block part of the effect you want. Colliders (common effects) open false paths when you control for
                  them, even ones fixed before the treatment (M-bias). Things caused by the outcome usually bias the estimate too. Pick the set from a
                  causal graph with the backdoor criterion: block every backdoor path, and add nothing that the treatment causes.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "You can't run an experiment on a pricing change that launched in some countries first. How would you estimate its effect?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> compare how sales changed in launch countries with how they changed in similar countries without it.
                </p>
                <p>
                  This is difference-in-differences. The key assumption is parallel trends: without the change, both sets would have moved alike. Check it
                  over several periods before launch. An event-study plot (the gap, period by period) should stay near zero before the launch. Watch for
                  other shocks in the launch countries, and for spillovers into the others. With only a few treated countries, synthetic control is often
                  stronger: a weighted mix of untreated countries that tracks the treated one before launch.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
