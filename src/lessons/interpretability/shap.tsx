import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CompareWith, ShapBeeswarm, ShapDependence, ShapWaterfall } from "./widgets/shap";

/** Asha's walk from the average answer to her own. 1 point of chance = 7 px, 35% sits at x = 80. */
function WalkPicture() {
  // [label, left edge, width, top, colour]
  const steps: [string, number, number, number, string][] = [
    ["income +1.3", 225, 9, 40, "#2563eb"],
    ["debt −20.0", 94, 140, 66, "#ea580c"],
    ["history +3.3", 94, 23, 92, "#0d9488"],
    ["late −1.7", 105, 12, 118, "#7c3aed"],
  ];
  return (
    <svg
      viewBox="0 0 260 176"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A walk from the average answer of 55.7 percent to Asha's 38.6 percent in four steps: income up a little, debt far down, history up a little, late payments down a little"
    >
      <text x={4} y={24} fontSize={11} fill="#18181b">
        average 55.7%
      </text>
      <circle cx={225} cy={20} r={5} fill="#71717a" />
      <line x1={225} y1={20} x2={225} y2={40} stroke="#a1a1aa" strokeDasharray="3 3" />
      {steps.map(([label, x, width, y, color]) => (
        <g key={label}>
          <text x={4} y={y + 11} fontSize={11} fill="#3f3f46">
            {label}
          </text>
          <rect x={x} y={y} width={width} height={14} rx={2} fill={color} />
        </g>
      ))}
      <line x1={234} y1={54} x2={234} y2={66} stroke="#a1a1aa" strokeDasharray="3 3" />
      <line x1={94} y1={80} x2={94} y2={92} stroke="#a1a1aa" strokeDasharray="3 3" />
      <line x1={117} y1={106} x2={117} y2={118} stroke="#a1a1aa" strokeDasharray="3 3" />
      <line x1={105} y1={132} x2={105} y2={152} stroke="#a1a1aa" strokeDasharray="3 3" />
      <circle cx={105} cy={156} r={5} fill="#dc2626" />
      <text x={4} y={160} fontSize={11} fontWeight={600} fill="#18181b">
        Asha 38.6%
      </text>
    </svg>
  );
}

export default function Shap() {
  return (
    <>
      <Lead>
        <p>
          A bank&apos;s computer model looks at Asha and says: 38.6% chance that she repays. The bank lends only from 50%, so the answer is no. Asha
          asks the fair question: <strong>why?</strong>
        </p>
        <p>
          SHAP answers with a short sum. It shows how much each fact about her pushed the answer up or down. In this lesson you will read those sums
          and the pictures made from them. The bank, the model and all the people are made up.
        </p>
      </Lead>

      <BigIdea
        hook="A prediction is a walk. It starts at the average answer and ends at this person's answer. SHAP says how long each step is, and which way it goes."
        because="The steps are built to add up exactly, so no part of the walk is left unexplained."
      >
        <WalkPicture />
      </BigIdea>

      <Section id="by-hand" title="Asha's walk, as an addition" eyebrow="Start here">
        <p>
          The model reads four facts: monthly income, <strong>debt load</strong> (the share of income that already goes to other loans), years of
          credit history, and late payments in the last two years. Across 240 past applicants, its average answer is 55.7%. That is where every walk
          begins.
        </p>
        <p>
          How do we split the walk fairly between four facts? We let the facts join in every possible order and average what each one adds. You did
          this with a taxi fare in <Link href="/interpretability/shapley-values">Shapley values by hand</Link>. Here the fare is the walk from 55.7%
          to 38.6%.
        </p>
        <p>Asha earns ₹42k a month, has a debt load of 44%, a 6-year history and 1 late payment.</p>
        <QuickCheck
          kind="predict"
          question="Asha has a late payment and she was refused. How much of the walk down do you think that late payment explains?"
          options={["Most of it: banks hate late payments", "About half of it", "Very little: under 2 points", "Nothing at all"]}
          answer={2}
          explanation="Very little: −1.7 points. One late payment is close to what a typical applicant has (the average is 0.9). Her debt load of 44% is the heavy step: −20.0 points. The sum below shows it."
        />
        <CompareTable
          head={["Step", "Points", "Chance now"]}
          rows={[
            ["Average", "", "55.7%"],
            ["Income", "+1.3", "56.9%"],
            ["Debt load", "−20.0", "37.0%"],
            ["History", "+3.3", "40.3%"],
            ["Late payments", "−1.7", "38.6%"],
          ]}
          caption="A “point” is one percentage point of chance. Every number is rounded from the exact one, so a sum can look 0.1 off."
        />
        <p>
          In one line: <strong>55.7 + 1.3 − 20.0 + 3.3 − 1.7 = 38.6</strong>. Now do the same for Meena, who was also refused. Her facts: ₹28k, 15%
          debt load, 1 year of history, 2 late payments.
        </p>
        <p>
          <strong>55.7 − 8.4 + 11.2 − 22.7 − 19.5 = 16.2</strong> (income, debt, history, late). If you add the rounded numbers you get 16.3. The 0.1
          comes from rounding only.
        </p>
        <QuickCheck
          question="Asha and Meena both got a “no”. Do they have the same reason?"
          options={["Yes: both owe too much", "No: Asha's is debt, Meena's is a short history and late payments", "Yes: both have late payments", "No: Asha's is income, Meena's is debt"]}
          answer={1}
          explanation="Asha's big step down is debt (−20.0). Meena's debt actually helps her (+11.2). She is pulled down by her 1-year history (−22.7) and 2 late payments (−19.5). Same answer, different story."
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["55.7%, the average answer before we know anything", "base value, or expected value"],
            ["One step, such as −20.0 for debt", "SHAP value of that feature, for that person"],
            ["The facts: income, debt load and so on", "features"],
            ["The steps add up to exactly the answer minus the base", "local accuracy (also called additivity)"],
            ["The picture of the walk", "waterfall plot"],
          ]}
        />
        <p>
          <strong>SHAP</strong> is short for SHapley Additive exPlanations. Scott Lundberg and Su-In Lee introduced it in 2017. “Additive” means that
          the explanation is a sum.
        </p>
        <Formula
          label="Local accuracy"
          tex={String.raw`f(x) = \phi_0 + \sum_{j=1}^{M} \phi_j`}
          where={[
            [String.raw`f(x)`, "the model's answer for this person x"],
            [String.raw`\phi_0`, "the base value (φ is the Greek letter “phi”)"],
            [String.raw`\phi_j`, "the SHAP value of feature number j"],
            [String.raw`M`, "how many features there are (here 4)"],
            [String.raw`\textstyle\sum`, "add up all of them"],
          ]}
        >
          <strong>In words:</strong> answer = starting point + all the steps. For Asha: 38.6 = 55.7 + (1.3 − 20.0 + 3.3 − 1.7).
        </Formula>
      </Section>

      <Section id="waterfall" title="Read one prediction: the waterfall" eyebrow="Core">
        <p>
          A <strong>waterfall plot</strong> draws the sum as bars. Each bar starts where the previous one stopped. Read it in three moves: find the
          start, find the longest bar, check where you end.
        </p>
        <p>
          In the figure, look at Asha, Ravi and Meena. Then press <strong>Your own</strong> and move one slider at a time. Try to get Asha over the
          50% line.
        </p>
        <ShapWaterfall />
        <p>
          Ravi (94.1%) is a calm case: all four steps go right. One more name you will hear is the <strong>force plot</strong>. It shows the same steps
          as arrows along one line, pushing against each other.
        </p>
        <Trap
          title="“her late payment is worth −1.7, so removing it adds 1.7”"
          wrong="“Late payments are only −1.7 for Asha. Clearing hers would not matter.”"
          right="With no late payment, the model gives Asha 53.7%, not 38.6%. That is 15 points higher, and she is approved."
          why="A SHAP value compares her fact with what applicants typically have, averaged over many mixes of facts. It does not answer “what if I change this?”. To answer that, change the input and ask the model again."
        />
        <p>
          The second question is the job of <Link href="/interpretability/counterfactuals">counterfactual explanations</Link>: the smallest change that
          flips the answer. For Asha, lowering the debt load from 44% to 39% also does it.
        </p>
      </Section>

      <Section id="beeswarm" title="Read all predictions: the beeswarm" eyebrow="Core">
        <p>
          One walk explains one person. To understand the model as a whole, explain everybody and stack the results. An explanation of one answer is
          called <strong>local</strong>. A description of the whole model is called <strong>global</strong>.
        </p>
        <p>
          How important is debt load overall? Take its SHAP value for all 240 people. Remove the signs, so that −20 counts as 20. Then average. This
          is the <strong>mean of |SHAP|</strong> (the two upright lines in |SHAP| mean “size without the sign”). It is the usual SHAP{" "}
          <strong>global importance</strong>.
        </p>
        <CompareTable
          head={["Feature", "Mean |SHAP|"]}
          rows={[
            ["Debt load", "13.0"],
            ["Late payments", "9.9"],
            ["History", "9.7"],
            ["Income", "7.8"],
          ]}
          caption="In percentage points, over all 240 applicants."
        />
        <p>
          A <strong>beeswarm plot</strong> (also called a <strong>summary plot</strong>) shows more than that one number. Every person is a dot in
          every row. The rows are sorted by mean |SHAP|. Tap a few dots, then try the three tasks under the figure.
        </p>
        <ShapBeeswarm />
        <p>
          Overall importance does not tell you each person&apos;s reason. Of the 91 refused people, the biggest step down was debt for 41, history
          for 25, late payments for 21 and income for 4. Income is last overall, yet it is the main reason for 4 people.
        </p>
        <Callout kind="note" title="Going deeper: why not average the signed values?">
          <p>
            Here the base is the average over the same 240 people. So the signed SHAP values of each feature average to 0: the pushes up and down cancel
            exactly. A signed average would call every feature useless. That is why we remove the signs first. To compare with another way of ranking
            features, see <Link href="/interpretability/feature-importance">feature importance</Link>.
          </p>
        </Callout>
      </Section>

      <Section id="dependence" title="Read one feature: the dependence plot" eyebrow="Core">
        <p>
          Now zoom in on one feature. Put its value across and its SHAP value up, one dot per person. This is a{" "}
          <strong>dependence plot</strong> (the shap library calls it a scatter plot). It shows the shape of what the model learned.
        </p>
        <p>
          Colour the dots by a second feature. If dots with the same value across sit at different heights, something else matters too. When the effect
          of one feature depends on another, that is an <strong>interaction</strong>.
        </p>
        <p>
          In the figure, compare the colours on the left (short history) with the colours on the right (long history). Then switch what goes up the
          side.
        </p>
        <ShapDependence />
        <p>
          With 3 years or less, the average late-payment step is +14.6 with none and −18.5 with two: a gap of 33.1 points. With 9 years or more, it is
          +10.9 and −13.7: a gap of 24.5. The model punishes late payments harder when your history is short.
        </p>
        <Callout kind="note" title="Going deeper: dependence plot or partial dependence?">
          <p>
            A <Link href="/interpretability/pdp-ice-ale">partial dependence plot</Link> changes one feature for everyone and averages the answers, so it
            draws one line. A SHAP dependence plot keeps one dot per person, so you can see the spread that the average hides. The library can also split
            a SHAP value into main effect and pairwise parts, called <strong>SHAP interaction values</strong> (for trees).
          </p>
        </Callout>
      </Section>

      <Section id="how" title="How the library gets the numbers" eyebrow="Advanced">
        <p>
          A “team” is a set of facts we know about the person. With 4 features there are only 16 possible teams, so we can try them all. With 40 features there are more than a million million. The
          library needs shortcuts. Each shortcut has a name, called an <strong>explainer</strong>.
        </p>
        <CompareTable
          head={["Explainer", "Works on", "How, in plain words", "Exact?"]}
          rows={[
            [
              "KernelSHAP",
              "Any model",
              "Tries many teams, then fits a small linear model (a weighted sum) to the answers. Special weights make its numbers approach the SHAP values.",
              "No. Slow.",
            ],
            [
              "TreeSHAP",
              "Trees, forests, boosting",
              "Walks through the branches of the trees and counts all teams in one smart pass. From Lundberg and colleagues.",
              "Yes, and fast",
            ],
            [
              "DeepSHAP and GradientExplainer",
              "Neural networks",
              "Use the inside of the network: passing credit back layer by layer, or averaging gradients (slopes).",
              "No",
            ],
          ]}
        />
        <SubHeading>Watch the units: points or log-odds?</SubHeading>
        <p>
          On this page a SHAP value is in <strong>probability points</strong>. For boosted-tree classifiers, the library usually works in{" "}
          <strong>log-odds</strong> by default. Odds are “chance of yes ÷ chance of no”. Log-odds are the logarithm of that. It is the raw score the
          model adds up before turning it into a percentage.
        </p>
        <p>
          So a value of +1 is not “+1%” and not “+100%”. It multiplies the odds by about 2.7. Starting from a 10% chance, that lands near 23%. Starting
          from 50%, it lands near 73%. The steps still add up, but to the raw score. Asha&apos;s 38.6% is a log-odds of about −0.46.
        </p>
      </Section>

      <Section id="compared-with" title="Compared with whom?" eyebrow="Advanced">
        <p>
          “Your debt took away 20 points.” Away from what? Every walk needs a starting point. The starting point comes from a group of rows called the{" "}
          <strong>background data</strong>. Change the group and you change the question.
        </p>
        <QuickCheck
          kind="predict"
          question="Compare Asha only with refused applicants. Her history step was +3.3 and her late step was −1.7. What happens?"
          options={[
            "Nothing: her facts did not change",
            "Both become more positive, and late payments turns from a minus into a plus",
            "Both become more negative",
            "Only her final answer changes",
          ]}
          answer={1}
          explanation="Refused people tend to have shorter histories and more late payments than Asha. Next to them, her record looks good: history becomes +10.7 and late payments +4.6. Her answer stays 38.6%. Try it below."
        />
        <CompareWith />
        <p>
          No setting here is the “true” one. Pick the group that matches the question you need to answer, and always say which group you used. A refused
          customer usually wants to know: why am I not like the approved ones?
        </p>
        <Callout kind="note" title="Going deeper: how are unknown facts filled in?">
          <p>
            To score a team, the model still needs a value for every feature. There are two ways to fill the missing ones.{" "}
            <strong>Interventional</strong>: copy them from background rows and ignore links between features. It describes what the model does, but it
            can build odd people, such as a very low income with a very long history, which may hardly occur. <strong>Conditional</strong>: fill them with values that
            usually go with the known ones. It respects links, but a feature the model never reads can then get credit. In the library,{" "}
            <code>feature_perturbation</code> offers <code>&quot;interventional&quot;</code> and <code>&quot;tree_path_dependent&quot;</code>. The second
            uses the row counts inside the trees as a rough version of conditional. This page uses the interventional way.
          </p>
        </Callout>
      </Section>

      <Section id="limits" title="What SHAP cannot tell you" eyebrow="Advanced">
        <StepsList
          items={[
            {
              title: "It is not advice about the real world",
              body: "“The model lowers Asha's chance because of her debt load” is fair. “Her debt will make her default” is not. SHAP knows nothing about causes.",
            },
            {
              title: "Linked features share credit",
              body: "Correlated features (ones that rise and fall together, such as income and history in our data) can carry the same information. The credit gets split between them, and the split depends on how the model uses them and how gaps are filled.",
            },
            {
              title: "It explains the model, not the world",
              body: "If the model learned something wrong or unfair, SHAP shows it faithfully. That is useful for finding the fault, not proof that the pattern is real.",
            },
            {
              title: "It does not grade the model",
              body: "Test accuracy and calibration separately. Calibration asks: of those told 40%, do about 40 in 100 repay? Our model is right on 77.5% of the 240 rows.",
            },
          ]}
        />
        <Trap
          title="“debt has the biggest mean |SHAP|, so the model is right to rely on it”"
          wrong="“Debt load is 13.0, the largest. So debt is what really drives repayment, and the model is sound.”"
          right="“The model's answers move most with debt load. Whether they are correct needs outcomes on unseen data.”"
          why="A model that learned nonsense still has SHAP values, and one of them is still the largest."
        />
        <p>
          More ways explanations can mislead are in <Link href="/interpretability/explanation-traps">explanation traps</Link>.
        </p>
      </Section>

      <Section id="code" title="SHAP on a boosted model" eyebrow="Code">
        <p>
          <strong>Gradient boosting</strong> builds many small trees, each one fixing the errors of the ones before. This script makes its own made-up
          loan data, so its numbers differ from the figures above. Its SHAP values are in log-odds unless you ask for probability.
        </p>
        <CodeBlock
          title="TreeExplainer, waterfall, beeswarm and the additivity check"
          code={`import numpy as np
import pandas as pd
import shap
from sklearn.ensemble import GradientBoostingClassifier

# made-up loan data with the same four facts as this lesson
rng = np.random.default_rng(7)
n = 1000
X = pd.DataFrame({
    "income": rng.integers(15, 121, n),   # thousands of rupees a month
    "debt": rng.integers(0, 71, n),       # % of income
    "history": rng.integers(0, 21, n),    # years
    "late": rng.integers(0, 5, n),        # late payments
})
z = 0.02 * X.income - 0.06 * X.debt + 0.1 * X.history - 0.8 * X.late + 1
repaid = rng.random(n) < 1 / (1 + np.exp(-z))
model = GradientBoostingClassifier(random_state=0).fit(X, repaid)

# TreeSHAP: values are in log-odds here
explainer = shap.TreeExplainer(model)
sv = explainer(X)                  # sv.values: (rows, features); sv.base_values: the start

# additivity check: base + steps must equal the model's raw score
total = sv.base_values + sv.values.sum(axis=1)
assert np.allclose(total, model.decision_function(X))

asha = pd.DataFrame([{"income": 42, "debt": 44, "history": 6, "late": 1}])
shap.plots.waterfall(explainer(asha)[0])   # one person
shap.plots.beeswarm(sv)                    # everybody
shap.plots.bar(sv)                         # mean |SHAP| per feature
shap.plots.scatter(sv[:, "history"], color=sv[:, "late"])   # dependence

# the same idea in probability units, against a chosen background group
background = X.sample(100, random_state=0)
explainer_p = shap.TreeExplainer(
    model, data=background,
    feature_perturbation="interventional", model_output="probability",
)
sv_p = explainer_p(asha)
print(sv_p.base_values + sv_p.values.sum(axis=1), model.predict_proba(asha)[:, 1])  # should match`}
          highlightLines={[20, 21, 24, 25]}
        />
        <Callout kind="tip">
          <p>
            Run the additivity check every time. If it fails, you are probably comparing with the wrong output: a raw score against a probability, or the
            wrong class.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What do the SHAP values of one prediction add up to?", back: "The prediction minus the base value. So: base value + all SHAP values = prediction (local accuracy)." },
            { front: "What is the usual SHAP measure of global importance?", back: "The mean of |SHAP| over many rows: drop the signs, then average, feature by feature." },
            { front: "What does each dot in a beeswarm plot show?", back: "One row's SHAP value for one feature. Left or right is the effect. Colour is the feature's own value, low to high." },
            {
              front: "Why can the same person get different SHAP values?",
              back: "The background data sets the starting point and fills the unknown facts. Compare with another group and you ask another question.",
            },
            {
              front: "Why is TreeSHAP preferred over KernelSHAP for boosted trees?",
              back: "It uses the tree structure to get exact SHAP values quickly. KernelSHAP works on any model, but samples teams, so it is slower and approximate.",
            },
            {
              front: "Late payment has SHAP −1.7. Does removing it add 1.7 points?",
              back: "No. For Asha it adds about 15 points (38.6% to 53.7%). SHAP is not a “what if I change it” number. Change the input and rerun the model.",
            },
            { front: "A feature has a huge mean |SHAP|. Is the model therefore right?", back: "No. It only says the model's answers lean on it. Check accuracy and calibration on unseen data." },
            { front: "Base 55.7, steps +1.3, −20.0, +3.3, −1.7. Prediction?", back: "55.7 + 1.3 − 20.0 + 3.3 − 1.7 = 38.6%." },
          ]}
        />
        <Connections
          items={[
            { href: "/interpretability/shapley-values", title: "Shapley values by hand", why: "Where each step's size comes from: averaging over every order." },
            { href: "/interpretability/lime", title: "LIME", why: "Another way to explain one answer: a simple model fitted near that person." },
            { href: "/interpretability/counterfactuals", title: "Counterfactuals", why: "Answers the question SHAP does not: what should change to get a yes?" },
            { href: "/machine-learning/gradient-boosting", title: "Gradient boosting", why: "The kind of model TreeSHAP is most often used on." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The walk", body: "prediction = base value + sum of SHAP values. Base value = average answer over the background data." },
            { title: "One person", body: "Waterfall (or force) plot. Say the start, the biggest steps and the end, with units." },
            { title: "Everyone", body: "Beeswarm for direction and spread. Mean |SHAP| for a single ranking." },
            { title: "One feature", body: "Dependence plot: value across, SHAP up, colour by a second feature to see interactions." },
            { title: "Explainers", body: "TreeSHAP for trees (exact, fast). KernelSHAP for anything (slow, approximate). DeepSHAP or GradientExplainer for networks." },
            { title: "Limits", body: "Not causal, not a what-if, depends on the background, splits credit between linked features, and does not say the model is right." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a SHAP value?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> how much one feature pushed one prediction above or below the average prediction.
                </p>
                <p>
                  Precisely, it is the Shapley value of that feature in a game where the players are the features and the payout is the prediction minus
                  the base value. It is the feature&apos;s average marginal contribution (what it adds when it joins) over all orders. The values for one row add up to the
                  prediction minus the base value.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How do you turn SHAP values into a global feature importance, and what do you lose?",
            a: (
              <p>
                Take the mean of the absolute SHAP values of each feature over many rows. You lose the direction, and you lose the differences between
                people: a feature that matters hugely to a few can rank low. A beeswarm plot keeps both, so show it beside the ranking.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your XGBoost SHAP values do not add up to the predicted probability. Why?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they add up to the raw score, not to the percentage.
                </p>
                <p>
                  By default a tree explainer for a boosted classifier usually works in log-odds. So base value + SHAP values equals the raw score (often called the margin), and the
                  sigmoid (the S-shaped function that turns a score into a probability) of that total gives the probability. Do not apply the sigmoid to each SHAP value separately. If you need probability units, use
                  background data with interventional perturbation and <code>model_output=&quot;probability&quot;</code>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "KernelSHAP or TreeSHAP? Explain the difference.",
            a: (
              <p>
                KernelSHAP is model-agnostic (works with any model): it samples coalitions (teams of features), gets the model&apos;s average answer for
                each, and solves a weighted linear regression with the Shapley kernel weights. It is approximate and slow. TreeSHAP works only on tree
                models. It uses the tree structure to compute exact values in polynomial time (the work grows gently with size) instead of trying all 2ᴹ teams of M features. Use TreeSHAP when you can.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is the background dataset and how do you choose it?",
            a: (
              <p>
                It is the sample that defines the base value and supplies values for features treated as unknown. Choose it to match the question: a
                representative sample of the training data for “why is this different from average?”, or approved applicants for “why not approved?”. A
                few hundred representative rows or fewer is common, because cost grows with its size. Report which one you used.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Two features are strongly correlated. What happens to their SHAP values?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they can share the credit, so each may look weaker than the pair really is.
                </p>
                <p>
                  With interventional values, only features the model actually reads get credit, but the model is asked about unrealistic combinations,
                  where it may behave oddly. With conditional values, the combinations are realistic, but credit can spread to a feature the model never
                  reads. Say which you used, group linked features and add their SHAP values, or check by retraining without one.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A manager asks: “SHAP says debt took 20 points off. If the customer pays off debt, will the score rise by 20?”",
            a: (
              <p>
                Not necessarily. −20 compares this customer with the background group, averaged over feature combinations. It is not the effect of a
                specific change. To answer, change the debt value and score the model again (a counterfactual). In our example, lowering Asha&apos;s debt
                load from 44% to 39% moves her from 38.6% to 52.7%. That is still a statement about the model. Whether her real chance of repaying changes
                needs causal evidence.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
