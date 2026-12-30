import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CurveReader, PointsCard, TreePath, UnitTrap } from "./widgets/readable-models";

/** A receipt that shows every item, next to a box that only prints the total. */
function ReceiptPicture() {
  const items = [
    ["start", "50"],
    ["income", "+10"],
    ["history", "+15"],
    ["debt", "−30"],
    ["late", "−15"],
  ];
  return (
    <svg
      viewBox="0 0 260 160"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="On the left a points card listing each item and the total 30. On the right a black box that shows only the word refuse."
    >
      <rect x={6} y={6} width={116} height={148} rx={6} fill="#ffffff" stroke="#a1a1aa" strokeWidth={1.5} />
      {items.map(([name, points], i) => (
        <g key={name}>
          <text x={18} y={28 + i * 20} fontSize={12} fill="#3f3f46">
            {name}
          </text>
          <text x={110} y={28 + i * 20} fontSize={12} textAnchor="end" fill={points.startsWith("−") ? "#b91c1c" : "#15803d"}>
            {points}
          </text>
        </g>
      ))}
      <line x1={18} y1={120} x2={110} y2={120} stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={18} y={140} fontSize={13} fontWeight={700} fill="#18181b">
        total
      </text>
      <text x={110} y={140} fontSize={13} fontWeight={700} textAnchor="end" fill="#18181b">
        30
      </text>
      <rect x={146} y={34} width={108} height={92} rx={8} fill="#27272a" />
      <text x={200} y={78} fontSize={26} textAnchor="middle" fill="#fafafa">
        ?
      </text>
      <text x={200} y={106} fontSize={13} textAnchor="middle" fill="#fafafa">
        “refuse”
      </text>
    </svg>
  );
}

export default function ReadableModels() {
  return (
    <>
      <Lead>
        <p>
          A shop bill shows every item and adds them up. If the total looks wrong, you can point at the line that is wrong. Now imagine a shop that
          prints only the total. You can pay or argue, but you cannot check.
        </p>
        <p>
          Models are the same. Some show how each fact moved the answer. These are <strong>readable models</strong> (also called interpretable
          models). A <strong>black box</strong> is a model that gives an answer, but its inner working is too tangled for a person to follow. In this
          lesson we build readable models for a small bank&apos;s loan question. The bank, its model and all the people are made up.
        </p>
      </Lead>

      <BigIdea
        hook="A readable model is a bill, not only a total: you can point at the line that made the answer."
        because="Its parts are few and combine in a simple way, such as adding up or following questions. So the parts you read are the model itself, not a guess about it."
      >
        <ReceiptPicture />
      </BigIdea>

      <Section id="by-hand" title="A loan decided on a points card" eyebrow="Start here">
        <p>
          The bank knows four facts about each person: monthly <strong>income</strong>, <strong>debt load</strong> (the share of income that already
          goes to other loans), years of <strong>credit history</strong>, and <strong>late payments</strong> in the last two years. Here is a points
          card. Everyone starts with 50 points and needs at least 50 to be approved.
        </p>
        <CompareTable
          head={["If this is true", "Points"]}
          rows={[
            ["Income ₹35k to ₹59k", "+10"],
            ["Income ₹60k or more", "+25"],
            ["History 4 to 7 years", "+15"],
            ["History 8 years or more", "+30"],
            ["Debt load over 40%", "−30"],
            ["Each late payment", "−15"],
          ]}
        />
        <p>Three people apply:</p>
        <CompareTable
          head={["", "Asha", "Ravi", "Meena"]}
          rows={[
            ["Income", "₹42k", "₹90k", "₹28k"],
            ["Debt load", "44%", "20%", "15%"],
            ["History", "6 years", "12 years", "1 year"],
            ["Late payments", "1", "0", "2"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Asha has heavy debt (44%). Meena has hardly any (15%). Who gets more points on this card?"
          options={["Meena, because little debt is what matters", "Asha, although she loses 30 points for debt", "They get the same"]}
          answer={1}
          explanation="Asha gets 30 and Meena gets 20. Low debt earns Meena nothing on this card; it only saves her from losing points. Her two late payments cost 30, and her low income and short history earn nothing. Add it up below."
        />
        <CompareTable
          head={["Line", "Asha", "Ravi", "Meena"]}
          rows={[
            ["Start", "50", "50", "50"],
            ["Income", "+10", "+25", "0"],
            ["History", "+15", "+30", "0"],
            ["Debt", "−30", "0", "0"],
            ["Late", "−15", "0", "−30"],
            ["Total", "30", "105", "20"],
            ["Answer", "refuse", "approve", "refuse"],
          ]}
        />
        <p>
          Look at what you can say without any extra tool. Asha is refused mainly because of debt (−30), then one late payment (−15). She is 20
          points short. If her debt load fell to 40%, she would get 30 points back, reach 60 and pass. Removing the late payment alone gives 45, which
          is still short.
        </p>
        <p>
          Now ask the bank&apos;s black box. It also refuses Asha and Meena, and approves Ravi. But it would approve Asha if she had no late payment,
          and the card would not. So the card&apos;s reasons are the <em>card&apos;s</em> reasons. They are not proof of what goes on inside the box.
        </p>
        <p>Move the sliders below and watch which lines light up. Then find a person on whom the two disagree (try Asha with 0 late payments).</p>
        <PointsCard />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The points card", "scorecard"],
            ["The 50 you start with", "intercept, or base score"],
            ["The pass mark of 50", "decision threshold"],
            ["Reading why from the lit lines", "intrinsic interpretability"],
            ["A readable model that copies a black box", "surrogate model"],
            ["Share of people where copy and box agree", "fidelity"],
          ]}
        />
        <p>
          <strong>Intrinsic interpretability</strong> means the model is readable by the way it is built. The other road is{" "}
          <strong>post-hoc explanation</strong>: keep the black box and explain it afterwards. A surrogate is one post-hoc method. Our card agrees
          with the box for 219 of 240 applicants, so its fidelity is 91.3%.
        </p>
        <Callout kind="note" title="Going deeper: where do the points come from?">
          <p>
            We picked these round numbers to copy the box closely. Real credit scorecards are usually fitted: cut each input into ranges, fit a
            logistic regression on those ranges, then rescale the weights into whole points. Doctors use the same style of short score sheets to judge
            risk at the bedside.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: rule lists">
          <p>
            A <strong>rule list</strong> is another readable form: if-then rules checked from top to bottom, where the first match wins. For example:
            “if debt load is over 40% and income is under ₹50k, refuse; else if late payments are 3 or more, refuse; else approve.” The rule that fired
            is the reason.
          </p>
        </Callout>
      </Section>

      <Section id="linear" title="Family 1: the linear model" eyebrow="Basics">
        <p>
          Think of an auto fare: ₹30 to get in, plus ₹15 for each kilometre. You can read it at once. A <strong>linear model</strong> works the same
          way. It multiplies each input by a number, adds the results, and adds a starting value.
        </p>
        <Formula
          label="Linear model"
          tex={String.raw`\hat y = b + w_1x_1 + w_2x_2 + \dots + w_px_p`}
          where={[
            [String.raw`\hat y`, "the model's answer (say “y-hat”)"],
            [String.raw`x_j`, "input number j"],
            [String.raw`w_j`, "its weight"],
            [String.raw`b`, "the starting value (intercept)"],
            [String.raw`p`, "how many inputs there are"],
          ]}
        >
          <strong>In words:</strong> start value, plus each input times its weight. For the auto: fare = 30 + 15 × km.
        </Formula>
        <p>
          How to read it: a <strong>weight</strong> is the change in the answer when that input goes up by 1 <em>and the other inputs stay put</em>.
          The product weight × value is that input&apos;s share of this one answer.
        </p>
      </Section>

      <Section id="logistic" title="Family 2: logistic regression and odds" eyebrow="Basics">
        <p>
          For yes-or-no questions you know <strong>logistic regression</strong>. It takes the same weighted sum and squeezes it into a chance between
          0 and 1. So the weights do not add to the chance. They add to the <strong>log-odds</strong>.
        </p>
        <p>
          <strong>Odds</strong> compare yes with no. A chance of 20% means 20 yes for every 80 no, so the odds are 20 ÷ 80 = 0.25. Odds are not the
          chance itself. Log-odds is the natural logarithm of the odds.
        </p>
        <Formula
          label="Logistic regression"
          tex={String.raw`\log\frac{p}{1-p} = b + \sum_j w_j x_j \qquad\Rightarrow\qquad x_j \to x_j+1 \;\text{ multiplies the odds by } e^{w_j}`}
          phoneTex={String.raw`\begin{aligned}\log\tfrac{p}{1-p} &= b + \textstyle\sum_j w_j x_j\\ x_j \to x_j+1 &:\ \text{odds} \times e^{w_j}\end{aligned}`}
          where={[
            [String.raw`p`, "the chance of yes"],
            [String.raw`\tfrac{p}{1-p}`, "the odds"],
            [String.raw`\textstyle\sum_j`, "add up over all inputs"],
            [String.raw`e^{w_j}`, "the odds ratio of input j (e is about 2.718)"],
          ]}
        >
          <strong>In words:</strong> add 1 to an input, and the odds are multiplied by e to the power of its weight. That multiplier is the{" "}
          <strong>odds ratio</strong>. A weight of 0.7 gives e^0.7 ≈ 2, so the odds double.
        </Formula>
        <p>Doubling the odds is not doubling the chance:</p>
        <CompareTable
          head={["Chance before", "Odds", "Odds × 2", "Chance after"]}
          rows={[
            ["20%", "0.25", "0.5", "33%"],
            ["80%", "4", "8", "89%"],
          ]}
        />
        <p>
          A logistic regression fitted to the bank&apos;s 240 past applicants (who repaid, who did not) gives late payments a weight of −0.86. Since
          e^−0.86 ≈ 0.42, one more late payment multiplies the odds of repaying by about 0.42, with the other facts unchanged.
        </p>
      </Section>

      <Section id="units" title="Which input matters most? Careful with units" eyebrow="Core">
        <p>
          The same fitted model has these weights when income is written in thousands of rupees: income 0.031, debt load −0.086, history 0.30, late
          payments −0.86. Income looks tiny. But “+1” means ₹1,000 here, a very small raise.
        </p>
        <QuickCheck
          kind="predict"
          question="We now write income in lakhs (₹42k becomes 0.42 lakh) and fit the same model. What changes?"
          options={[
            "The predictions change a little",
            "Nothing at all changes",
            "Predictions stay the same, but income jumps from the smallest weight to the biggest",
          ]}
          answer={2}
          explanation="One lakh is 100 thousands, so “+1” is now 100 times bigger and the weight becomes 100 times bigger: 0.031 turns into 3.06. The chances do not move. Switch units below to see it."
        />
        <p>Switch the unit and watch the income bar and the three chances. Then turn on standardized weights (explained just below the figure).</p>
        <UnitTrap />
        <p>
          Two fair ways to compare. First, <strong>standardize</strong> each input: subtract its average and divide by its spread (standard
          deviation). Then “+1” means “one typical step” for every input. Here the weights become history 1.20, debt −1.18, late −0.86, income 0.63.
          Second, for one person, compare <strong>weight × (value − average value)</strong>: how far that fact moves this answer away from an average
          applicant&apos;s.
        </p>
        <Trap
          title="“the biggest weight is the most important input”"
          wrong="Late payments have weight −0.86 and income 0.031, so late payments matter about 28 times more."
          right="Write income in lakhs and its weight is 3.06, the biggest of all. Standardized, late payments (0.86) and income (0.63) are fairly close."
          why="A weight is “change per 1 unit”. Choose another unit and you choose another number, while the model stays the same."
        />
        <Callout kind="pitfall" title="Twin inputs make single weights shaky">
          <p>
            Suppose the model has monthly income (in thousands) and also yearly income, which is always 12 times the monthly one. Weights of 0.031 and
            0 give the same answers as 0.091 and −0.005, because 0.091 − 12 × 0.005 = 0.031. The data cannot choose between them. This is{" "}
            <strong>collinearity</strong>: when inputs move together, a single weight can be large, small or even have the “wrong” sign.
          </p>
        </Callout>
      </Section>

      <Section id="tree" title="Family 3: the small decision tree" eyebrow="Basics">
        <p>
          Think of a help desk: one question, then the next one depends on your answer. A <strong>decision tree</strong> does this. The path from the
          top to the final box (a <strong>leaf</strong>) is the reason for the answer.
        </p>
        <p>
          The tree below was grown from the 240 past applicants by <strong>CART</strong>, the usual tree-growing method. It picks, at each box, the
          question that splits repaid and not repaid most cleanly. Pick a person and follow the lit path. Then change to 3 questions.
        </p>
        <TreePath />
        <p>
          Three questions can already give eight leaves. Ten questions can give over a thousand. Each path is still readable, but nobody can hold the
          whole model in mind. A tree is readable <em>only while it is small</em>. A small tree can also flip to a different first question when the
          data change a little, so do not treat its questions as laws.
        </p>
      </Section>

      <Section id="gam" title="Family 4: one curve per input" eyebrow="Core">
        <p>
          A straight line says each extra ₹1,000 of income helps the same amount, forever. Real effects often bend: more money helps a lot when you
          have little, and less later. So replace each weight with a <strong>curve</strong>. Read the curve to see what the input adds, then add the
          curves up.
        </p>
        <p>
          This is a <strong>generalized additive model (GAM)</strong>. “Additive” means the parts are added. “Generalized” means the sum can be a
          score that is then turned into a chance, as in logistic regression.
        </p>
        <Formula
          label="Generalized additive model"
          tex={String.raw`g\big(\mathbb E[y]\big) = b + f_1(x_1) + f_2(x_2) + \dots + f_p(x_p)`}
          where={[
            [String.raw`\mathbb E[y]`, "the expected (average) outcome; for yes/no it is the chance p"],
            [String.raw`g`, "the link: log-odds for yes/no, nothing at all for plain numbers"],
            [String.raw`f_j`, "the curve for input j"],
            [String.raw`b`, "the starting score"],
          ]}
        >
          <strong>In words:</strong> score = start + what each curve says for this person&apos;s value. For Asha, with curves fitted to copy the black
          box&apos;s score (its log-odds), the total is −0.55, a chance of 36.6% (the box says 38.6%).
        </Formula>
        <p>
          Pick an input and slide the marker. Compare the solid curve with the dashed straight line. Look for income flattening out, and for debt
          falling steeply near 40%.
        </p>
        <CurveReader />
        <p>
          Going from ₹25k to ₹45k adds 0.77 to the score, but going from ₹100k to ₹120k adds only 0.08. The straight line adds 0.42 both times. For
          debt, 20% to 30% takes away 0.29, while 40% to 50% takes away 0.93. That steep part is the “cliff” a linear model would miss.
        </p>
        <p>
          An <strong>Explainable Boosting Machine (EBM)</strong> is a popular GAM. It learns the curves with many tiny trees, each looking at one
          input, taking turns round after round. It can also add a few curves for pairs of inputs. That matters here, because in the bank&apos;s box a
          late payment hurts more when the history is short. Such a team effect is called an <strong>interaction</strong>.
        </p>
        <p>
          You can also force common sense into a model. A <strong>monotonic constraint</strong> says a curve may only go one way, for example “more
          late payments may never raise the score”. It stops odd wiggles caused by a few unusual rows. Several boosting libraries support it too.
        </p>
      </Section>

      <Section id="when" title="When is readable enough?" eyebrow="Interview favourite">
        <p>Here is how the models on this page do on the 240 applicants:</p>
        <CompareTable
          head={["Model", "Right"]}
          rows={[
            ["Points card", "76.3%"],
            ["Logistic reg.", "77.1%"],
            ["Small tree", "77.5%"],
            ["Black box", "77.5%"],
          ]}
          caption="Share of people where approve or refuse matched what happened."
        />
        <p>
          Read this with care. The people are made up, and the box is the formula that made their outcomes. The regression and the tree are also
          scored on the very rows they learned from, which flatters them. In real work, compare on rows the models have not seen.
        </p>
        <p>
          Still, the lesson is a common one. For many decisions on <strong>tables of data</strong> (rows and named columns), a good readable model is
          about as accurate as a black box. So try the readable one first. Prefer it when a mistake is costly: loans, medicine, courts, jobs. Cynthia
          Rudin argued in 2019 that for such high-stakes choices we should use interpretable models instead of explaining black boxes afterwards.
        </p>
        <p>
          It does not work everywhere. For <strong>images, sound and language</strong>, a single pixel or letter means little on its own. Deep
          networks are far ahead there, and we explain them after training.
        </p>
        <CompareTable
          head={["Model", "How you read it", "Weak spot"]}
          rows={[
            ["Linear", "weight per unit, others fixed", "straight lines only; units and twin inputs"],
            ["Logistic", "odds ratio e^weight", "odds are easy to mistake for chance"],
            ["Small tree / rule list", "the path or the rule that fired", "coarse steps; grows unreadable"],
            ["GAM / EBM", "one curve per input", "interactions must be added on purpose"],
            ["Scorecard", "add up the points", "ranges with hard edges"],
          ]}
        />
        <Trap
          title="“a readable model is automatically right, or shows cause and effect”"
          wrong="I can read that debt has a negative weight, so the model is correct, and paying off debt will make this person repay."
          right="Readable tells you what the model does. Test how often it is right. For cause and effect you need an experiment or a careful causal study."
          why="The logistic regression here is readable and still wrong about 23 people in 100. Its weights describe patterns in past rows."
        />
        <CodeBlock
          title="Two readable models in scikit-learn"
          code={`import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier, export_text

# 2,000 made-up past applicants
rng = np.random.default_rng(0)
n = 2000
names = ["income_k", "debt_pct", "history_yrs", "late"]
X = np.c_[rng.uniform(15, 120, n), rng.uniform(0, 70, n),
          rng.integers(0, 21, n), rng.poisson(0.9, n)]
true_log_odds = (0.02 * X[:, 0] - 3.0 * (X[:, 1] > 40)
                 + 0.3 * np.minimum(X[:, 2], 8) - 0.8 * X[:, 3] - 1.2)
repaid = rng.random(n) < 1 / (1 + np.exp(-true_log_odds))

# logistic regression on standardized inputs (mean 0, spread 1)
scaler = StandardScaler().fit(X)
model = LogisticRegression().fit(scaler.transform(X), repaid)
for name, w in zip(names, model.coef_[0]):
    print(f"{name:12s} weight {w:+.2f}   odds ratio {np.exp(w):.2f}")

asha = [[42, 44, 6, 1]]
p = model.predict_proba(scaler.transform(asha))[0, 1]
print(f"Asha: {p:.1%} chance of repaying\\n")

# a tree two questions deep, printed as text
tree = DecisionTreeClassifier(max_depth=2, random_state=0).fit(X, repaid)
print(export_text(tree, feature_names=names))`}
          output={`income_k     weight +0.63   odds ratio 1.89
debt_pct     weight -1.23   odds ratio 0.29
history_yrs  weight +0.57   odds ratio 1.77
late         weight -0.79   odds ratio 0.45
Asha: 17.7% chance of repaying

|--- debt_pct <= 40.00
|   |--- history_yrs <= 4.50
|   |   |--- class: False
|   |--- history_yrs >  4.50
|   |   |--- class: True
|--- debt_pct >  40.00
|   |--- late <= 0.50
|   |   |--- class: False
|   |--- late >  0.50
|   |   |--- class: False`}
        />
        <p>
          One question in this tree looks pointless: both of its boxes say False. It is there because one box is more certain than the other. This
          script makes its own data, so its numbers differ from the figures. Because the inputs are standardized, each odds ratio is for one
          standard deviation, not for one rupee or one year. scikit-learn also shrinks logistic weights a little by default (L2 regularization).
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How do you read a weight in a linear model?", back: "The change in the answer when that input goes up by 1 and all other inputs stay the same." },
            { front: "What does e^weight mean in logistic regression?", back: "The odds ratio: the number the odds are multiplied by when that input goes up by 1. It does not multiply the probability." },
            { front: "The formula of a GAM?", back: "g(E[y]) = b + f₁(x₁) + f₂(x₂) + … + fₚ(xₚ)\nOne curve per input, added up. For yes/no, g is the log-odds." },
            { front: "Why can't you compare raw weights to rank inputs?", back: "A weight is per 1 unit. Change ₹ thousand to ₹ lakh and the weight grows 100×, while predictions stay the same." },
            { front: "Why can a GAM bend and still be readable?", back: "Each input keeps its own curve, and the curves are only added. You can look at one curve at a time." },
            { front: "My model is readable, so is it correct and causal?", back: "No. Readable shows what the model does. Accuracy needs testing, and cause needs an experiment or a causal study." },
            { front: "A surrogate explains a black box. Are its reasons the box's reasons?", back: "Not necessarily. They are the surrogate's reasons. Check its fidelity: how often it agrees with the box." },
            { front: "Chance is 20% and the odds ratio is 2. New chance?", back: "Odds 0.2 ÷ 0.8 = 0.25. Doubled: 0.5. Chance = 0.5 ÷ 1.5 ≈ 33%, not 40%." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "Where the log-odds and the weights come from." },
            { href: "/machine-learning/decision-trees", title: "Decision trees", why: "How CART chooses each question." },
            { href: "/machine-learning/regularization", title: "Regularization", why: "Calms shaky weights when inputs move together." },
            { href: "/interpretability/feature-importance", title: "Feature importance", why: "Ranking inputs when the model has no weights to read." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Two roads", body: "Intrinsic: build a model you can read. Post-hoc: explain a black box afterwards." },
            { title: "Linear and logistic", body: "Weight = change per 1 unit, others fixed. In logistic regression it is on log-odds; e^w is the odds ratio." },
            { title: "Comparing inputs", body: "Standardize first, or compare weight × (value − average) for one person. Watch for collinearity." },
            { title: "Trees, rules, scorecards", body: "The path, the rule or the points are the reason. Keep them short." },
            { title: "GAM and EBM", body: "One curve per input, added up. Monotonic constraints keep curves sensible." },
            { title: "When to use", body: "On tabular, high-stakes problems try readable models first. Images, sound and language usually need deep networks." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What makes a model interpretable? Give examples.",
            a: (
              <p>
                <strong>In short:</strong> a person can follow how inputs become the output. Examples are sparse linear and logistic regression, short
                trees, rule lists, scorecards and GAMs. This is intrinsic interpretability, as opposed to post-hoc methods such as SHAP or LIME, which
                explain a model after it is trained. Size matters: a tree with a thousand leaves or a regression with 5,000 inputs is not readable in
                practice.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "A logistic regression has weight 0.7 on “years employed”. Explain it to a manager.",
            a: (
              <p>
                <strong>In short:</strong> each extra year about doubles the odds of the yes outcome, if everything else stays the same. Precisely,
                e^0.7 ≈ 2.01 is the odds ratio. It is not “twice as likely”: from a 20% chance it gives about 33%, from 80% about 89%. It is a pattern
                the model found, not proof that staying employed causes the outcome.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Which feature matters most in your linear model? Can you read it off the coefficients?",
            a: (
              <p>
                <strong>In short:</strong> not from raw coefficients, because they depend on units. Standardize the inputs, or look at how much weight ×
                value varies across the data. Even then, correlated inputs share credit in unstable ways, so check variance inflation factors (VIF, a
                measure of how well other inputs predict this one). Also say what “matters” means: for one person, for the whole data set, or for
                accuracy.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is a GAM, and how does an EBM differ from ordinary gradient boosting?",
            a: (
              <p>
                <strong>In short:</strong> a GAM adds one learned curve per feature, so it can bend and still be read. Classic GAMs (Hastie and
                Tibshirani) use smooth splines. An EBM learns each curve with boosted shallow trees that use one feature at a time, cycling through
                the features with a small learning rate, and can add selected pairs (GA²M). Ordinary boosting lets each tree mix many features, so
                there is no single curve to read.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "You fit a small tree to mimic a neural network. What can and can't you claim?",
            a: (
              <p>
                <strong>In short:</strong> you can describe the tree, and say how often it agrees with the network (fidelity, measured on unseen
                data). You cannot claim the network reasons that way. Where they disagree, the tree&apos;s explanation is wrong about the network, and
                those cases may be the ones that matter. High fidelity on average can hide poor fidelity for a small group.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Is there always a trade-off between accuracy and interpretability?",
            a: (
              <p>
                <strong>In short:</strong> no. On many tabular problems with meaningful features, logistic regression, GAMs or short rule lists come
                close to complex models, so measure the gap before assuming it. Rudin (2019) argues that for high-stakes decisions one should look for
                an accurate interpretable model, since a post-hoc explanation can be unfaithful. The gap is usually large for images, audio and text.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A regulator wants reasons for each refused loan. How would you design the model?",
            a: (
              <p>
                <strong>In short:</strong> use a readable model and give the few facts that pulled this score down the most. For example a scorecard or
                a monotonic GAM: rank each feature&apos;s contribution against a reference applicant and report the top ones as reason codes. Add
                monotonic constraints so reasons make sense, remove features that must not be used and check for stand-ins for them, test accuracy and
                fairness by group, and word reasons as what the model saw, not as causes.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
