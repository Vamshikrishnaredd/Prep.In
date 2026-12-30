import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { NoiseColumn, ShuffleLab, TwinColumns } from "./widgets/feature-importance";

/** One column is mixed up between three people, and the score falls. */
function ShufflePicture() {
  return (
    <svg
      viewBox="0 0 240 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A column of three debt values is mixed up between three people, and the model's score falls from 6 out of 6 to 2 out of 6"
    >
      <text x={45} y={18} fontSize={11} textAnchor="middle" fill="#52525b">
        real debt
      </text>
      <text x={195} y={18} fontSize={11} textAnchor="middle" fill="#52525b">
        shuffled
      </text>
      <path d="M72 45 L168 115" stroke="#ea580c" strokeWidth={2} fill="none" />
      <path d="M72 80 L168 45" stroke="#ea580c" strokeWidth={2} fill="none" />
      <path d="M72 115 L168 80" stroke="#ea580c" strokeWidth={2} fill="none" />
      {[
        [30, "20", "55"],
        [65, "55", "30"],
        [100, "30", "20"],
      ].map(([y, before, after]) => (
        <g key={String(y)}>
          <rect x={18} y={Number(y)} width={54} height={28} rx={5} fill="#ffedd5" />
          <rect x={168} y={Number(y)} width={54} height={28} rx={5} fill="#ffedd5" />
          <text x={45} y={Number(y) + 19} fontSize={13} textAnchor="middle" fill="#18181b">
            {before}
          </text>
          <text x={195} y={Number(y) + 19} fontSize={13} textAnchor="middle" fill="#18181b">
            {after}
          </text>
        </g>
      ))}
      <text x={45} y={155} fontSize={13} textAnchor="middle" fill="#16a34a">
        6 of 6 right
      </text>
      <text x={195} y={155} fontSize={13} textAnchor="middle" fill="#dc2626">
        2 of 6 right
      </text>
    </svg>
  );
}

export default function FeatureImportance() {
  return (
    <>
      <Lead>
        <p>
          How much does a cricket team depend on one player? One way to find out is to play a match without that player. If the team does much worse,
          the player mattered a lot.
        </p>
        <p>
          We can ask a model the same question about each column of its data. A trained model expects every column, so we cannot take one away.
          Instead we scramble it. The model still gets a number, but it is the wrong person&apos;s number.
        </p>
      </Lead>

      <BigIdea
        hook="Mix up one column and see how much worse the model gets. The bigger the fall, the more the model leans on that column."
        because="Shuffling keeps the same numbers in the column but breaks the link between each number and its own row. A model that never used the column does not notice."
      >
        <ShufflePicture />
      </BigIdea>

      <Section id="by-hand" title="Six applicants, one tiny rule" eyebrow="Start here">
        <p>
          A bank has six past loan applicants. “Debt” is the share of income that already goes to other loans, in percent. “Income” is in thousands of
          rupees a month. The bank&apos;s whole model is one rule: <strong>approve if debt is below 40</strong>. All people here are made up.
        </p>
        <CompareTable
          head={["Person", "Income", "Debt", "Repaid?", "Rule says"]}
          rows={[
            ["1", "30", "20", "yes", "approve"],
            ["2", "80", "55", "no", "refuse"],
            ["3", "45", "30", "yes", "approve"],
            ["4", "60", "45", "no", "refuse"],
            ["5", "90", "25", "yes", "approve"],
            ["6", "35", "50", "no", "refuse"],
          ]}
          caption="The rule is right when it approves someone who repaid, or refuses someone who did not. It is right 6 times out of 6."
        />
        <p>
          Now <strong>shuffle</strong> the income column: deal the same six incomes back to the six people in a random order. Every other column stays
          where it is.
        </p>
        <QuickCheck
          kind="predict"
          question="Income surely matters for repaying a loan. After you shuffle the income column, how many of the 6 does this rule still get right?"
          options={["About 3 of 6", "None", "All 6", "About 1 of 6"]}
          answer={2}
          explanation="All 6. The rule never reads income, so scrambled incomes change nothing. We are measuring what this model uses, not what matters in real life."
        />
        <p>Next, put income back and shuffle the debt column instead. Here is one shuffle:</p>
        <CompareTable
          head={["Person", "Own debt", "Dealt debt", "Repaid?", "Right?"]}
          rows={[
            ["1", "20", "55", "yes", "no"],
            ["2", "55", "30", "no", "no"],
            ["3", "30", "20", "yes", "yes"],
            ["4", "45", "45", "no", "yes"],
            ["5", "25", "50", "yes", "no"],
            ["6", "50", "25", "no", "no"],
          ]}
          caption="The rule now reads the dealt debt. Only persons 3 and 4 come out right: 2 of 6."
        />
        <StepsList
          items={[
            { title: "Score before", body: "6 of 6 right." },
            { title: "Score after shuffling income", body: "6 of 6. Fall = 0. The rule does not lean on income." },
            { title: "Score after shuffling debt", body: "2 of 6. Fall = 4 of 6, about 67 percentage points. The rule leans on debt." },
          ]}
        />
        <p>
          Another shuffle of debt could give 0, 2, 4 or 6 right, depending on luck. If you average over every possible order, you get 3 of 6. So on
          average the fall is 3 of 6, or 50 points. That is why we shuffle many times.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A column, such as debt", "feature", "j"],
            ["The score with nothing shuffled (6 of 6)", "baseline score", "s"],
            ["The score after one shuffle (2 of 6)", "shuffled score", "s with j, k"],
            ["How many shuffles you do", "repeats", "K"],
            ["The fall in score, averaged over shuffles", "permutation importance", "I with j"],
          ]}
        />
        <p>
          “Permutation” means a re-ordering, so a shuffle is a permutation. An <strong>importance</strong> is a number that says how much the model
          depends on a feature.
        </p>
      </Section>

      <Section id="permutation" title="Permutation importance" eyebrow="Core">
        <p>
          The recipe works for any model: a line, a forest of trees, a neural network. You only need to ask it for predictions. We call this{" "}
          <strong>model-agnostic</strong>: it does not care what is inside.
        </p>
        <Formula
          label="Permutation importance of feature j"
          tex={String.raw`I_j = s - \frac{1}{K}\sum_{k=1}^{K} s_{j,k}`}
          where={[
            [String.raw`I_j`, "the importance of feature j"],
            [String.raw`s`, "the baseline score: nothing shuffled"],
            [String.raw`s_{j,k}`, "the score when column j is shuffled for the k-th time"],
            [String.raw`K`, "how many times you shuffle"],
            [String.raw`\textstyle\sum`, "add up over the K shuffles"],
          ]}
        >
          <strong>In words:</strong> score before, minus the average score after shuffling. In the six-person case, if two shuffles of debt gave 2 of 6
          and 4 of 6, the average is 3 of 6, and the importance is 6 of 6 − 3 of 6 = 50 points.
        </Formula>
        <p>
          The score can be any measure you care about. With <strong>accuracy</strong> (the share of right answers), importance is the fall. With{" "}
          <strong>log loss</strong> (how surprised the model is by what really happened, lower is better), importance is the rise. Log loss also notices
          when a chance moves from 90% to 60% without changing the yes or no.
        </p>
        <p>
          Below is a bigger loan model. It reads four facts and gives the chance that a person repays. The bank approves at 50% or more. The model and
          its 240 applicants are made up. Press <strong>Shuffle</strong> a few times for one column, then shuffle every column. Look for two things:
          which bar is tallest, and how far the dots of one column spread.
        </p>
        <ShuffleLab />
        <p>
          The dots do not agree with each other. So always report the average <em>and</em> the spread, for example the standard deviation (the typical
          distance of a dot from the average). If one feature&apos;s dots overlap another&apos;s a lot, do not claim a firm ranking.
        </p>
        <p>
          A dot can fall slightly below zero: the model scored a little better with the wrong numbers. That is luck. A small negative importance means{" "}
          <strong>noise around zero</strong>, not a harmful feature that you have proved.
        </p>
        <SubHeading>Use rows the model has not seen</SubHeading>
        <p>
          Give a student the exact questions from practice, and a high mark may only show memory. A model is the same. <strong>Held-out data</strong> means
          rows you kept aside and never trained on. On training rows, importance shows what the model memorised. On held-out rows, it shows what helps
          it predict new cases.
        </p>
        <Callout kind="note" title="Going deeper: history and impossible people">
          <p>
            Breiman described shuffling for random forests in 2001, using the rows each tree had not seen (“out-of-bag” rows). Fisher, Rudin and
            Dominici (2019) studied the idea for any model and called it <strong>model reliance</strong>.
          </p>
          <p>
            One weakness: shuffling can build rows that never happen, such as a 19-year-old with 20 years of credit history. The model has to guess
            there. <strong>Conditional permutation importance</strong> (Strobl and others, 2008) shuffles only among similar rows to reduce this.
          </p>
        </Callout>
      </Section>

      <Section id="impurity" title="The importance that trees give you for free" eyebrow="Pitfall 1">
        <p>
          A <strong>decision tree</strong> asks yes-or-no questions, such as “is debt below 40?”. Each question is a <strong>split</strong>. A good split
          sorts people into groups that are less mixed: more of one group repaid, more of the other did not.
        </p>
        <p>
          That mixedness is called <strong>impurity</strong>. A group that is half yes and half no is very impure. A group that is all yes is pure. Gini
          impurity and entropy are two common ways to measure it.
        </p>
        <p>
          While a tree is built, you can add up how much impurity each feature&apos;s splits removed. This is <strong>impurity importance</strong>, also
          called <strong>mean decrease in impurity (MDI)</strong>. A <strong>random forest</strong> is many trees that vote; it averages the number over
          its trees. In scikit-learn, this is what <code>feature_importances_</code> returns.
        </p>
        <Formula
          label="Mean decrease in impurity, one tree"
          tex={String.raw`\text{MDI}_j = \sum_{t\,\in\, T_j} \frac{n_t}{n}\,\Delta i_t`}
          where={[
            [String.raw`T_j`, "all the splits that use feature j"],
            [String.raw`n_t / n`, "the share of training rows that reach split t"],
            [String.raw`\Delta i_t`, "how much impurity split t removes"],
          ]}
        >
          <strong>In words:</strong> for every question about feature j, take the impurity it removed, count it more if many rows passed through, and add
          it all up. scikit-learn then rescales the features so that they add to 1.
        </Formula>
        <p>
          It is free, because training already computed it. But it has a bias. A column with many different values offers many places to cut. Among so
          many tries, some cut will sort the training rows well by pure luck.
        </p>
        <QuickCheck
          kind="predict"
          question="We add a random “lucky number” (1 to 9999) to the loan data and grow a deep tree. What impurity importance can the lucky number get?"
          options={["Exactly 0, it is random", "Under 1%", "More than late payments, a real feature"]}
          answer={2}
          explanation="More than late payments. Deep in the tree only a few people are left, and some lucky number happens to separate them. Drag the depth slider below and watch."
        />
        <p>
          Below, a real tree is grown in your browser. Start at depth 2, then drag the depth to 10. Watch the red bar on the left and on the right. Then
          switch the random column to a coin flip.
        </p>
        <NoiseColumn />
        <p>
          At depth 2 the lucky number gets nothing. At depth 10 it takes about 15% of the impurity importance, far more than late payments at about 6%.
          Its permutation importance stays near zero, here slightly below. A coin flip has only two values, so it has only one place to cut, and it
          collects much less.
        </p>
        <p>
          Look also at the training score: it reaches 100% while the held-out score does not improve. The tree is <strong>overfitting</strong>:
          memorising its training rows. Impurity importance is computed on those same rows, so it rewards the memorising. An ID number, a timestamp or
          any noisy measurement can climb the chart this way.
        </p>
        <SubHeading>Boosted trees: gain, split count, cover</SubHeading>
        <p>
          XGBoost and LightGBM build trees one after another, each fixing the mistakes of the ones before. They offer several built-in importances. All
          are read from the training of the trees.
        </p>
        <CompareTable
          head={["Name", "What it counts", "Watch out"]}
          rows={[
            ["Gain", "How much the training loss (the error) fell at splits on the feature: XGBoost averages per split, LightGBM adds up", "Still measured on training data"],
            ["Split count (“weight” in XGBoost, “split” in LightGBM)", "How many times the feature was used to split", "Favours columns with many values"],
            ["Cover (XGBoost)", "How many rows reach those splits; rows the model is unsure about can count more", "Says reach, not usefulness"],
          ]}
          caption="The same model can rank features differently under each one, so say which one you used."
        />
        <Callout kind="note" title="Going deeper: the study of this bias">
          <p>
            Strobl and others (2007) showed that random forest importance can favour features with many values or many categories. They proposed
            unbiased split selection and sampling without replacement.
          </p>
        </Callout>
      </Section>

      <Section id="twins" title="Twin columns share the credit" eyebrow="Pitfall 2">
        <p>
          Two teammates can both keep wicket. Rest one, and the team barely suffers, because the other covers. You might wrongly decide that neither of
          them matters.
        </p>
        <p>
          Columns do this too. When two say nearly the same thing, we call them <strong>correlated</strong>: knowing one tells you much about the other.
          Shuffle one, and the model can still lean on the other.
        </p>
        <p>
          In the toy below, drag the slider from a useless twin to an exact copy of debt load. Watch the first bar and the third bar.
        </p>
        <TwinColumns />
        <p>
          With a useless twin, shuffling debt costs about 12 accuracy points. With an exact copy, it costs less than half of that. Debt did not become
          less useful. Its credit is now split. Shuffling both together, with the same shuffle, shows what the pair is worth.
        </p>
        <Trap
          title="“its importance is near zero, so the column is useless”"
          wrong="Monthly EMI and debt load both score low, so delete both."
          right="They may be covering for each other. Shuffle them together as one group, or delete one, retrain and compare."
          why="Permutation importance asks what one column adds while all the others stay. A twin that stays can do most of its work."
        />
        <SubHeading>Drop it and retrain</SubHeading>
        <p>
          The most direct test is <strong>drop-column importance</strong>: delete the column, train a new model, and see how much the held-out score
          falls. In the six-person case, delete debt. The best rule left, such as “approve if income is below 50”, gets 4 of 6. So the drop-column
          importance of debt is 2 of 6. That odd rule shows how little six rows can tell you.
        </p>
        <p>
          It is the most honest answer to “do we need this column?”, and the most expensive: one new training run per column. It also answers a
          different question. Permutation asks what <em>this trained model</em> uses. Drop-column asks what a new model would lose.
        </p>
        <CompareTable
          head={["Method", "Retrains?", "Data", "Main risk"]}
          rows={[
            ["Impurity (MDI)", "No, free", "Training", "Flatters many-valued columns"],
            ["Permutation", "No", "Held-out", "Twins hide each other"],
            ["Drop-column", "Yes, once per column", "Held-out", "Slow; twins replace each other"],
          ]}
        />
      </Section>

      <Section id="meaning" title="What an importance does not say" eyebrow="Pitfall 3">
        <p>
          An importance is one number with <strong>no direction</strong>. “Late payments: 6 points” does not say whether more late payments raise or
          lower the chance. It only says that the model leans on that column. To see the direction, you need another tool, such as partial dependence or
          SHAP values (both have their own lessons).
        </p>
        <p>
          It is also not <strong>cause and effect</strong>. It describes the model, not the world. Say “the model relies on debt load”, not “debt causes
          people to default”.
        </p>
        <p>
          And it is <strong>global</strong>: one number for all applicants together. It cannot tell one person why they were refused. That is a{" "}
          <strong>local</strong> explanation.
        </p>
        <Trap
          title="“income is important, so raising income will get you approved”"
          wrong="Income has a high importance, so tell every refused applicant to earn more."
          right="Check this person. For one made-up applicant, Asha, income must rise from ₹42k to ₹65k a month, but lowering debt from 44% to 39% is also enough."
          why="Importance averages over everyone and has no direction. What would change one decision is a different question."
        />
        <SubHeading>The whole thing in Python</SubHeading>
        <p>
          This script builds 1,000 made-up applicants and adds a random <code>lucky</code> column. It trains a random forest, then prints both
          importances side by side. Compare the last row.
        </p>
        <CodeBlock
          title="Impurity against permutation importance"
          code={`import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.model_selection import train_test_split

# 1,000 made-up loan applicants, plus one column of pure noise
rng = np.random.default_rng(0)
n = 1000
income = rng.uniform(15, 120, n)          # ₹ thousands a month
debt = rng.uniform(0, 70, n)              # % of income
history = rng.integers(0, 21, n)          # years
late = rng.poisson(0.9, n)                # late payments
lucky = rng.integers(1, 10_000, n)        # random: means nothing

score = (-0.4 + 2.2 * (1 - np.exp(-(income - 15) / 30))
         - 2.4 / (1 + np.exp(-(debt - 40) / 5))
         + 0.15 * np.minimum(history, 8) - 0.8 * np.minimum(late, 4))
repaid = rng.random(n) < 1 / (1 + np.exp(-score))

names = ["income", "debt", "history", "late", "lucky"]
X = np.column_stack([income, debt, history, late, lucky])
X_train, X_test, y_train, y_test = train_test_split(X, repaid, random_state=0)

forest = RandomForestClassifier(n_estimators=200, random_state=0)
forest.fit(X_train, y_train)
print("train", forest.score(X_train, y_train), "test", forest.score(X_test, y_test))

# held-out rows, each column shuffled 30 times
result = permutation_importance(forest, X_test, y_test, scoring="accuracy",
                                n_repeats=30, random_state=0)

print(f"{'column':8} {'impurity':>8}  permutation (mean ± std)")
for i, name in enumerate(names):
    print(f"{name:8} {forest.feature_importances_[i]:8.3f}  "
          f"{result.importances_mean[i]:6.3f} ± {result.importances_std[i]:.3f}")`}
          output={`train 1.0 test 0.724
column   impurity  permutation (mean ± std)
income      0.233   0.030 ± 0.020
debt        0.329   0.118 ± 0.025
history     0.160   0.039 ± 0.013
late        0.099   0.076 ± 0.014
lucky       0.179   0.001 ± 0.012`}
        />
        <p>
          Impurity importance puts the random column third, above history and late payments. Permutation importance on held-out rows puts it at about
          zero. The exact numbers can differ a little between library versions.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Formula for permutation importance?", back: "Baseline score − average score over K shuffles of that column. For a loss such as log loss: average shuffled loss − baseline loss." },
            { front: "What is impurity importance (MDI)?", back: "The impurity removed by all splits on a feature, weighted by the share of rows reaching each split. It comes from training data." },
            { front: "What is drop-column importance?", back: "Delete the column, retrain, and measure how much the held-out score falls. Direct, but it costs one training run per column." },
            { front: "Why compute permutation importance on held-out data?", back: "On training data it shows what the model memorised. Held-out rows show what helps it predict new cases." },
            { front: "Why shuffle each column many times?", back: "One shuffle depends on luck. Report the average and the spread. A slightly negative value means noise around zero." },
            { front: "A random ID tops feature_importances_. Is it useful?", back: "Not proven. Impurity importance flatters columns with many values. Check permutation importance on held-out data." },
            { front: "A column scores near zero. Is it useless?", back: "Not always. A correlated twin can cover for it. Shuffle the group together, or drop one and retrain." },
            { front: "Accuracy 0.90; shuffled 0.80, 0.84, 0.82. Importance?", back: "Average shuffled = 0.82.\nImportance = 0.90 − 0.82 = 0.08." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/random-forests", title: "Random forests", why: "Where impurity importance and out-of-bag shuffling come from." },
            { href: "/interpretability/pdp-ice-ale", title: "PDP, ICE and ALE", why: "Adds the direction: how the prediction moves as a feature changes." },
            { href: "/interpretability/shap", title: "SHAP", why: "Explains one person at a time, and averages of its sizes give another global ranking." },
            { href: "/machine-learning/feature-engineering", title: "Feature engineering", why: "Where you decide which columns to keep, group or remove." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Permutation importance", body: "Baseline score minus the average score after shuffling one column. Works with any model." },
            { title: "How to run it", body: "Held-out data, a metric that matches your goal, many repeats, and report the spread." },
            { title: "Impurity (MDI), gain", body: "Free with trees, read from training. It can reward noisy columns with many values." },
            { title: "Drop-column", body: "Retrain without the column. Most direct answer to “do we need it?”, and most expensive." },
            { title: "Correlated features", body: "They share or hide credit. Shuffle them as a group, or remove one and retrain." },
            { title: "Limits", body: "No direction, not cause and effect, and one global number, not a reason for one person." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How does permutation importance work?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> mix up one column and see how much worse the model gets.
                </p>
                <p>
                  Score the trained model on held-out data. Shuffle one column, score again, and take the difference. Repeat several times and report
                  the mean and spread. Do this for each column. No retraining is needed, so it works with any model.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "A feature has importance −0.002. What does that mean?",
            a: (
              <p>
                The model scored a tiny bit better with that column shuffled. With a value this small, read it as zero plus sampling noise. Check the
                spread over repeats. If it stays clearly negative on large held-out data, try removing the feature and retraining.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your random forest says a customer ID is the most important feature. What is going on?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the built-in score is fooled by a column with a different value on every row.
                </p>
                <p>
                  <code>feature_importances_</code> is mean decrease in impurity on training data. A high-cardinality column (many distinct values)
                  offers many cut points, so deep trees use it to memorise rows. Remove the ID, limit depth or leaf size, and use permutation
                  importance on held-out data. If the ID still helps there, look for <strong>leakage</strong>: for example, IDs assigned in an order
                  that reveals the answer.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Permutation importance or drop-column importance: which would you use?",
            a: (
              <p>
                Permutation to explain the model I already have: it is cheap and needs no retraining. Drop-column to decide whether to keep a feature:
                it measures what a freshly trained model loses, at the price of one training run per column (and noise from retraining, so fix seeds or
                use cross-validation).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How do correlated features affect importance, and what do you do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they share the credit, so each can look weak although the pair is strong.
                </p>
                <p>
                  Shuffling one leaves its information in the other. It also creates unlikely rows, so the model is tested where it saw little data.
                  Cluster the correlated features (for example by rank correlation) and shuffle each cluster together, or keep one per cluster and
                  retrain, or use conditional permutation importance. Impurity importance also splits credit, because each tree picks one of the twins.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A feature is very important in your model. Can you tell the business to change it to change outcomes?",
            a: (
              <p>
                No. Importance says the model relies on it, not the direction and not causation. A column can be important because it tracks a hidden
                cause. To claim an effect of changing it, you need an experiment such as an A/B test, or a causal analysis with its assumptions stated.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "In XGBoost, weight, gain and cover rank the features differently. Which do you report?",
            a: (
              <p>
                Weight counts splits, gain is the average loss reduction of those splits, and cover is the average sum of second derivatives of the
                loss over the rows reaching them. They measure different things, so they can disagree. Gain is usually the closest of the three to usefulness, but all come
                from training. I would report permutation importance on held-out data, or mean absolute SHAP values if the question is how much each
                feature moves predictions, and name the method.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
