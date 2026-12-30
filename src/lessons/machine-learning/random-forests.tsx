import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AveragingLab, BootstrapLab, ForestLab, ImportanceLab } from "./widgets/random-forests";

/** Three different trees vote on the same question, and the majority wins. */
function VotingTreesPicture() {
  const trees = [
    { x: 45, vote: "yes" },
    { x: 125, vote: "no" },
    { x: 205, vote: "yes" },
  ];
  return (
    <svg viewBox="0 0 250 180" className="h-auto w-full max-w-sm" role="img" aria-label="Three small trees vote yes, no and yes. The majority answer is yes.">
      {trees.map(({ x, vote }) => (
        <g key={x}>
          <line x1={x} y1={24} x2={x - 20} y2={60} stroke="#a1a1aa" strokeWidth={2} />
          <line x1={x} y1={24} x2={x + 20} y2={60} stroke="#a1a1aa" strokeWidth={2} />
          <circle cx={x} cy={24} r={9} fill="#4f46e5" />
          <circle cx={x - 20} cy={60} r={7} fill="#c7d2fe" />
          <circle cx={x + 20} cy={60} r={7} fill="#c7d2fe" />
          <text x={x} y={90} fontSize={14} fontWeight={700} textAnchor="middle" fill={vote === "yes" ? "#c2410c" : "#1d4ed8"}>
            {vote}
          </text>
          <line x1={x} y1={98} x2={125} y2={134} stroke="#a1a1aa" strokeWidth={1.5} />
        </g>
      ))}
      <rect x={50} y={136} width={150} height={32} rx={8} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.5} />
      <text x={125} y={157} fontSize={13} fontWeight={700} textAnchor="middle" fill="#9a3412">
        2 of 3 say yes
      </text>
    </svg>
  );
}

export default function RandomForests() {
  return (
    <>
      <Lead>
        <p>
          You want to know if a new film is good. One friend may be wrong. So you ask several friends and go with the majority. When does that help,
          and when is it no better than asking one?
        </p>
        <p>
          A random forest uses the same idea. Its “friends” are <strong>decision trees</strong>: each one asks yes/no questions about the data, one
          after another, until it reaches an answer. One tree is easily fooled. A forest builds many trees, makes each one different on purpose,
          and lets them vote.
        </p>
      </Lead>

      <BigIdea
        hook="Many decent trees that make different mistakes, voting together, usually beat one tree."
        because="When voters err in different places, the right ones can outvote the wrong ones. If they all copy each other, the vote adds nothing."
      >
        <VotingTreesPicture />
      </BigIdea>

      <Section id="by-hand" title="Ask a crowd of friends" eyebrow="Start here">
        <p>Each friend is right about a film 70% of the time. You ask three friends and take the majority.</p>
        <QuickCheck
          kind="predict"
          question="The three friends decide on their own. How often is the majority right?"
          options={["70%: the same as one friend", "About 78%", "100%: two of three can't be wrong", "Less than 70%: more people, more confusion"]}
          answer={1}
          explanation="78.4%. The majority is right when at least two friends are right. The table counts every way that can happen."
        />
        <CompareTable
          head={["Friend 1", "Friend 2", "Friend 3", "Chance"]}
          rows={[
            ["right", "right", "right", "0.343"],
            ["right", "right", "wrong", "0.147"],
            ["right", "wrong", "right", "0.147"],
            ["wrong", "right", "right", "0.147"],
          ]}
          caption="Multiply the three chances: 0.7 × 0.7 × 0.7 = 0.343, and 0.7 × 0.7 × 0.3 = 0.147. Add the four rows: 0.784."
        />
        <p>Now change one thing at a time:</p>
        <ul>
          <li>
            <strong>Five friends</strong> who decide on their own: the majority is right <strong>83.7%</strong> of the time.
          </li>
          <li>
            <strong>All of them copy one friend</strong>: the majority is right 70% of the time. No gain at all.
          </li>
          <li>
            <strong>Poor friends</strong>, each right only 40% of the time: three of them get it right just 35.2% of the time. Worse than one.
          </li>
        </ul>
        <p>
          So a crowd helps when its members are <strong>decent and different</strong>. That is the whole recipe.
        </p>

        <SubHeading>How do you make trees different?</SubHeading>
        <p>
          Train every tree on the same table and you get copies. So a forest changes two things. First, the <strong>rows</strong> (the examples).
          Each tree draws its own list of rows, one at a time, putting each row back before the next draw. Here are three trees and a table of 5
          rows:
        </p>
        <CompareTable
          head={["Tree", "Rows drawn", "Left out"]}
          rows={[
            ["1", "2, 5, 2, 1, 4", "3"],
            ["2", "1, 1, 3, 5, 3", "2, 4"],
            ["3", "4, 2, 5, 5, 3", "1"],
          ]}
          caption="Each tree gets 5 picks. Some rows repeat, so some rows are missing."
        />
        <p>
          Second, the <strong>columns</strong> (the facts about each row). Say there are 4: income, debt, age and job. Each time a tree chooses its
          next question, it may look at only 2 of them, picked at random. One time it gets debt and age, the next time income and job.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A crowd whose answers are combined", "ensemble", "B trees"],
            ["Rows drawn with replacement (put back each time)", "bootstrap sample", "n rows"],
            ["Bootstrap samples, one tree each, then combine", "bagging", ""],
            ["Only some columns at each question", "random feature subset", "m of p columns"],
            ["The rows a tree never drew", "out-of-bag (OOB) rows", ""],
            ["The answer most trees give (for a number: the average)", "majority vote (or average)", ""],
            ["How much an answer changes with different training data", "variance", "σ²"],
            ["How much two trees err together", "correlation", "ρ (“rho”)"],
          ]}
        />
        <p>
          A <strong>feature</strong> is the usual word for a column the model learns from. A forest that predicts a number averages instead of
          voting: trees that say 40, 50 and 60 give 50.
        </p>
      </Section>

      <Section id="bagging" title="Bagging: one bootstrap sample per tree" eyebrow="Basics">
        <p>
          A deep tree (one that keeps asking until almost every row is sorted) learns its training data very closely, random quirks (<strong>noise</strong>) included. Change a few
          rows and it can change a lot. <strong>Bagging</strong> (short for bootstrap aggregating) calms this down in three steps:
        </p>
        <ul>
          <li>Draw B bootstrap samples, each with n rows, the same size as the data.</li>
          <li>Grow one deep tree on each sample.</li>
          <li>Combine: majority vote for classes (yes/no, cat/dog), average for numbers.</li>
        </ul>
        <p>How many rows does one tree miss?</p>
        <Formula
          label="Chance that a given row is left out of a bootstrap sample"
          tex={String.raw`P(\text{row } i \text{ never drawn}) = \left(1 - \tfrac{1}{n}\right)^{n} \;\xrightarrow{\;n\to\infty\;}\; e^{-1} \approx 0.368`}
          where={[
            [String.raw`n`, "number of rows, and also number of picks"],
            [String.raw`1 - \tfrac1n`, "chance that one pick misses row i"],
            [String.raw`e^{-1}`, "1 ÷ 2.718…, about 0.368"],
          ]}
        >
          <strong>In words:</strong> one pick misses your row with chance 1 − 1/n. All n picks must miss it, so multiply that n times. With 5 rows:
          (4/5)⁵ = 32.8%. With many rows it settles near 36.8%. So each tree sees about 63.2% of the different rows. The rest are its out-of-bag
          rows.
        </Formula>
        <QuickCheck
          kind="predict"
          question="You bootstrap 1,000,000 rows: a million picks. About how many different rows end up in the sample?"
          options={["About 1,000,000: every row appears once", "About 632,000", "About 500,000", "About 368,000"]}
          answer={1}
          explanation="About 632,000. Each row is missed with chance about 0.368. The sample still has a million entries; the rest are repeats. Watch it happen with fewer rows below."
        />
        <p>
          Draw one sample and watch which rows are never picked. Then add 1,000 samples and see where the left-out share settles.
        </p>
        <BootstrapLab />
      </Section>

      <Section id="why-it-works" title="Why averaging steadies the answer" eyebrow="Core">
        <p>
          Friends who think alike make the same mistake together. Trees do too. Averaging cancels the part of their errors that differs, but not
          the part they share. Say each tree&apos;s answer for one new case has <strong>variance</strong> <Tex>{String.raw`\sigma^2`}</Tex> (how much
          it jumps around from one training run to another). Say any two trees have <strong>correlation</strong> ρ: 0 means unrelated, 1 means exact
          copies.
        </p>
        <Formula
          label="Variance of an average of correlated predictors"
          tex={String.raw`\operatorname{Var}\!\left(\frac{1}{B}\sum_{b=1}^{B} T_b(x)\right) = \rho\,\sigma^2 + \frac{1-\rho}{B}\,\sigma^2`}
          where={[
            [String.raw`T_b(x)`, "what tree number b says for the case x"],
            [String.raw`\textstyle\sum`, "add up over all trees"],
            [String.raw`\operatorname{Var}`, "variance"],
            [String.raw`\sigma^2`, "variance of one tree"],
            [String.raw`\rho`, "correlation between two trees"],
            [String.raw`B`, "number of trees"],
          ]}
        >
          <strong>In words:</strong> the wobble of the average = a shared part that stays + a private part that shrinks as you add trees. With σ² =
          1, ρ = 0.3 and 25 trees: 0.3 + 0.7 ÷ 25 = 0.328. With 100 trees: 0.307. It can never go below 0.3, the floor ρσ².
        </Formula>
        <p>
          Set ρ, then raise the number of trees. Watch the big dots (forest averages) pull together, and see where they stop.
        </p>
        <AveragingLab />
        <Callout kind="note" title="Going deeper: variance, not bias">
          <p>
            <strong>Bias</strong> is how far off a model is on average, over many training runs. The average of the trees has the same expected
            answer as one bagged tree. So bagging lowers variance but not bias. It works best on models with low bias and high variance, such as
            deep trees.
          </p>
        </Callout>
      </Section>

      <Section id="random-forest" title="Random forests: stop the trees copying" eyebrow="Core">
        <p>
          Suppose one column is far stronger than the others. Nearly every bagged tree asks about it first, at the top (the <strong>root</strong>).
          The trees look alike, so ρ stays high. Breiman&apos;s fix: at <strong>every split</strong> (every question), a tree may choose only from{" "}
          <Tex>m</Tex> random columns out of <Tex>p</Tex>. The setting is called <code>max_features</code>.
        </p>
        <p>
          The strong column is now often missing, so other columns get a turn. Each tree gets a bit worse. The forest usually gets better, because ρ
          drops.
        </p>
        <p>
          Press <strong>Grow the forest</strong>. Watch the ragged edges of one tree smooth out. Then switch max_features between 2 (bagging) and 1,
          and compare the correlation.
        </p>
        <ForestLab />

        <SubHeading>Out-of-bag error: a free test</SubHeading>
        <p>
          In the 5-row table, only tree 1 never saw row 3. So only tree 1 may vote on row 3 when we test it. Do this for every row: let the trees
          that did not draw it vote, and compare with the true answer. The share of wrong rows is the <strong>out-of-bag error</strong>.
        </p>
        <p>
          It estimates the error on new data, with no rows set aside and no extra training. It tends to be a little too gloomy for small forests,
          because only about a third of the trees judge each row.
        </p>
        <Trap
          title="“more trees will make the forest overfit”"
          wrong="The error on new data is bad, so cut from 500 trees to 50 to stop overfitting."
          right="Keep enough trees for the OOB error to level off. To reduce overfitting (memorising noise), limit each tree: raise min_samples_leaf, lower max_depth or max_features."
          why="Extra trees only shrink the (1 − ρ)σ²/B part, so the error settles at a limit instead of rising. Past that point you mostly pay in computing time."
        />
        <p>
          The main <strong>hyperparameters</strong> (settings you choose before training):
        </p>
        <CompareTable
          head={["Hyperparameter", "Effect", "Typical setting"]}
          rows={[
            ["n_estimators: number of trees", "More trees → steadier, then flat; cost grows in a straight line", "200–1000; check that the OOB curve is flat"],
            ["max_features: columns per split", "Smaller → less alike, but each tree is weaker", "√p for classes; p/3 to p for numbers"],
            ["max_depth / min_samples_leaf: tree size", "Limits each tree; helps if some answers are wrong", "Fully grown trees are the default and often fine"],
            ["max_samples: rows per tree", "Smaller = faster and more varied", "All n by default; 0.5–0.8 for big data"],
            ["class_weight: extra weight for a class", "Changes how much each class counts in a tree", "\"balanced_subsample\" when one class is rare"],
          ]}
        />
      </Section>

      <Section id="importance" title="Which columns mattered? Two ways to ask" eyebrow="Advanced">
        <p>
          Think of a team, and two ways to judge a player. You can count what they did during practice. Or you can take them out of a match and see
          how much the score drops. Forests offer both.
        </p>
        <ul>
          <li>
            <strong>Mean decrease in impurity (MDI)</strong>: while building, how much did splits on this column tidy up the groups? (
            <strong>Impurity</strong> measures how mixed the classes in a group are.)
          </li>
          <li>
            <strong>Permutation importance</strong>: shuffle the column&apos;s values among the rows. How much does the score drop?
          </li>
        </ul>
        <Formula
          label="The two importance scores for column j"
          tex={String.raw`\text{MDI}(j) = \frac{1}{B}\sum_{b}\sum_{t \in T_b:\, v(t)=j} \frac{n_t}{n}\,\Delta I(t) \qquad \text{PI}(j) = \text{score}(X) - \text{score}(X^{(j)}_{\text{shuffled}})`}
          where={[
            [String.raw`t \in T_b`, "a split point t in tree b"],
            [String.raw`v(t)`, "the column that split asks about"],
            [String.raw`\tfrac{n_t}{n}`, "share of rows that reach it"],
            [String.raw`\Delta I(t)`, "how much the impurity falls there"],
            [String.raw`X^{(j)}_{\text{shuffled}}`, "the data with column j shuffled"],
          ]}
        >
          <strong>In words:</strong> MDI adds up the tidying done by every split on column j, then averages over the trees. It comes free with
          training. PI is the score before shuffling minus the score after. If a model scores 0.95, and 0.50 with column j shuffled, then PI = 0.45.
          Use rows the model has not trained on (<strong>held-out</strong> data).
        </Formula>
        <p>
          Below, only x₁ and x₂ really matter. See what each method says about the noise columns. Then add a near-copy of x₁.
        </p>
        <ImportanceLab />
        <Trap
          title="“a high feature_importances_ score means the column is useful”"
          wrong="An ID-like column of random numbers ranks high, so it must carry a signal."
          right="Check permutation importance on held-out data. Shuffling a useless ID column should barely change the score."
          why="MDI is measured on training rows. A column with many different values (high cardinality) offers many places to split, so deep trees find lucky ones. Yes/no columns get too little credit."
        />
        <Trap
          title="“a low permutation score means the column does not matter”"
          wrong="Height in cm and height in inches both score near zero, so drop both."
          right="Shuffle related columns together, or group them first. Each one looks unimportant because the model can lean on its twin."
          why="With a near-copy, MDI splits the credit between the twins, and permutation importance falls for both."
        />
        <Callout kind="note" title="Going deeper: what importance cannot tell you">
          <p>
            Importance is not causation: it describes what the model uses, not what causes the outcome. Permutation on training data also inherits
            the model&apos;s overfitting. If you need to explain one single prediction, use <strong>SHAP values</strong> (a way to share that
            prediction&apos;s credit among the columns).
          </p>
        </Callout>
      </Section>

      <Section id="in-practice" title="In practice" eyebrow="In practice">
        <p>In this run on made-up data, the OOB accuracy lands very close to the accuracy on unseen rows.</p>
        <CodeBlock
          title="Random forest with OOB score and permutation importance"
          code={`from sklearn.datasets import make_classification
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.model_selection import train_test_split

# made-up data: 1,000 rows, 5 columns, only the first 2 carry a signal
X, y = make_classification(n_samples=1000, n_features=5, n_informative=2,
                           n_redundant=0, shuffle=False, random_state=0)
X_train, X_valid, y_train, y_valid = train_test_split(X, y, random_state=0)

rf = RandomForestClassifier(
    n_estimators=500,           # 500 trees
    max_features="sqrt",        # m = sqrt(p) features tried at each split
    min_samples_leaf=1,         # trees grow all the way down
    oob_score=True,             # score each row with trees that never saw it
    n_jobs=-1,                  # trees are independent: train in parallel
    random_state=0,
).fit(X_train, y_train)

print(round(rf.oob_score_, 3))                 # out-of-bag accuracy
print(round(rf.score(X_valid, y_valid), 3))    # accuracy on unseen rows
print(rf.feature_importances_.round(2))        # MDI importance
pi = permutation_importance(rf, X_valid, y_valid, n_repeats=10, random_state=0)
print(pi.importances_mean.round(3))            # permutation importance`}
          output={`0.953
0.952
[0.07 0.84 0.03 0.03 0.03]
[ 0.012  0.448 -0.001 -0.004 -0.004]`}
          highlightLines={[13, 15]}
        />
        <p>
          Next to its relatives (<strong>boosting</strong> builds trees one after another, each correcting the errors so far):
        </p>
        <CompareTable
          head={["", "Single deep tree", "Bagging", "Random forest", "Gradient boosting"]}
          rows={[
            ["Trees built", "One", "Independently, in parallel", "Independently, in parallel", "One after another"],
            ["Randomness", "Little or none", "Random rows", "Random rows + random columns per split", "Optional random rows or columns"],
            ["Mainly reduces", "—", "Variance", "Variance (more, via lower ρ)", "Bias (and variance with small steps)"],
            ["Overfits with more trees?", "—", "No", "No", "It can, without early stopping"],
            ["Tuning effort", "Medium", "Low", "Low", "Higher (step size, depth, rounds)"],
          ]}
          caption="Early stopping means: stop adding trees when the score on held-out rows stops improving."
        />
        <Callout kind="tip">
          <p>
            A random forest is a strong first model for table data with little tuning. It needs no column scaling. Gradient boosting often wins once
            you spend time tuning.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Variance of an average of B correlated trees?", back: "ρσ² + (1 − ρ)σ²/B\nMore trees shrink the second part. The first part is the floor." },
            { front: "Chance a row is left out of a bootstrap sample of n rows?", back: "(1 − 1/n)ⁿ, which tends to 1/e ≈ 36.8%. So a tree sees about 63.2% of the different rows." },
            { front: "How many columns per split (common starting point)?", back: "√p for classification; p/3 to p for regression. Tune it with the OOB error." },
            { front: "Why pick random columns at each split?", back: "So one strong column cannot make all trees alike. Lower correlation ρ lowers the floor ρσ²." },
            { front: "Why can you trust the out-of-bag error?", back: "Each row is judged only by trees that never drew it, so it acts like unseen data." },
            { front: "Do more trees make a forest overfit?", back: "No. The error levels off. Overfitting comes from the single trees, so limit their size if needed." },
            { front: "Is a high impurity (MDI) importance proof a column is useful?", back: "No. Columns with many values can score high by luck. Check permutation importance on held-out data." },
            { front: "3 independent voters, each right 70%. Majority right?", back: "0.7³ + 3 × 0.7² × 0.3 = 0.343 + 0.441 = 0.784." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/decision-trees", title: "Decision trees", why: "The single tree that the forest is made of." },
            { href: "/machine-learning/bias-variance", title: "Bias and variance", why: "Bagging attacks the variance half of the error." },
            { href: "/machine-learning/gradient-boosting", title: "Gradient boosting", why: "Trees again, but built one after another to fix mistakes." },
            { href: "/interpretability/feature-importance", title: "Feature importance", why: "The two scores above, and their traps, in more depth." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Bagging", body: "B deep trees on bootstrap samples; vote or average. Lowers variance, not bias." },
            { title: "Bootstrap", body: "n draws with replacement; each row is out-of-bag with chance (1 − 1/n)ⁿ ≈ 36.8%." },
            { title: "Variance formula", body: "Var(avg) = ρσ² + (1 − ρ)σ²/B. More trees shrink the second term; less alike trees lower the floor." },
            { title: "Random forest", body: "A random subset of max_features columns at every split (√p for classification) makes trees less alike." },
            { title: "OOB error", body: "Score each row with the trees that didn't draw it: a free estimate of error on new data." },
            { title: "Importances", body: "MDI favours columns with many values; prefer permutation importance on held-out data." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between bagging and a random forest?",
            a: (
              <p>
                <strong>In short:</strong> a forest also randomises the columns. Both train many trees on bootstrap samples and combine them. In a
                random forest each split may choose only among max_features random columns. That makes the trees less alike (otherwise one strong
                column sits at the root of nearly every tree), which lowers the variance floor ρσ². Bagging is the special case max_features = p.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Can a random forest overfit by adding too many trees?",
            a: (
              <p>
                <strong>In short:</strong> no. More trees only shrink the (1 − ρ)σ²/B part of the variance, and Breiman showed that the error on new
                data converges to a limit as B → ∞. A forest can still overfit through its individual trees, for example on noisy labels. Control
                that with min_samples_leaf, max_depth or max_features. Boosting is different: it can overfit as rounds increase.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is out-of-bag error and why can you trust it?",
            a: (
              <p>
                <strong>In short:</strong> it is the error measured on rows each tree never saw. A bootstrap sample misses about 36.8% of the rows.
                For each row, combine only the trees that missed it and compare with the label; average over all rows. It behaves like a held-out
                estimate (close to leave-one-out cross-validation, where each row is tested by a model trained without it) with no extra training. It
                is slightly pessimistic for small B, because each row is scored by only about B/3 trees.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does max_features trade off bias and variance?",
            a: (
              <p>
                <strong>In short:</strong> smaller means more varied but weaker trees. Lower ρ lowers the variance of the average, but the best column
                is often unavailable at a split. Too small hurts when only a few of many columns carry signal: most splits then see only noise. Too
                large goes back to bagging with similar trees. √p is a good start for classification; tune with the OOB error.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your forest's feature_importances_ ranks a random ID-like column highly. Why, and what do you do?",
            a: (
              <p>
                <strong>In short:</strong> impurity importance rewards columns with many different values. It is computed on training data, and deep
                trees can usually find a split in such a column that lowers training impurity, even if it is noise. Use permutation importance on a
                validation set (shuffling a noise ID won&apos;t hurt held-out accuracy), drop identifier columns, or use SHAP. Also check for leakage
                (the answer sneaking into an input): an ID that really predicts often encodes time or source.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Derive the variance of the average of B identically distributed predictors with variance σ² and pairwise correlation ρ.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the variance of a sum is all the variances plus all the covariances (how much pairs move together), and
                  here there are B of the first and B(B − 1) of the second.
                </p>
                <p>
                  <Tex>{String.raw`\operatorname{Var}\big(\tfrac1B\sum_b T_b\big) = \tfrac{1}{B^2}\big[\sum_b \operatorname{Var}(T_b) + \sum_{b\ne c}\operatorname{Cov}(T_b,T_c)\big] = \tfrac{1}{B^2}\big[B\sigma^2 + B(B-1)\rho\sigma^2\big]`}</Tex>{" "}
                  <Tex>{String.raw`= \rho\sigma^2 + \tfrac{1-\rho}{B}\sigma^2`}</Tex>. With uncorrelated trees (ρ = 0) the variance falls as σ²/B;
                  with correlated trees it levels off at ρσ². That is the reason for random feature subsets.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Random forest or gradient boosting for a new tabular problem? Defend your choice.",
            a: (
              <p>
                <strong>In short:</strong> forest first, boosting if the extra accuracy matters. A forest has few hyperparameters, robust defaults,
                parallel training, a free OOB estimate and does not overfit with more trees, so it is a fast, safe baseline. Gradient boosting
                (XGBoost, LightGBM, CatBoost) reduces bias step by step and usually reaches higher accuracy once tuned (learning rate, depth, rounds
                with early stopping). It handles large data well with histogram splits, but overfits more easily and needs a validation set.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Training a forest on 50M rows × 400 features is too slow. What levers do you have?",
            a: (
              <p>
                <strong>In short:</strong> more machines, fewer rows, smaller trees. Trees are independent, so train them in parallel (n_jobs, or
                several machines). Use fewer rows per tree (max_samples), lower max_features, cap depth or raise min_samples_leaf, and stop adding
                trees once the OOB curve flattens. Histogram split finding (putting values into bins, as in LightGBM&apos;s random-forest mode) cuts
                the per-split cost from sorting to O(n + bins). Downsampling the majority class also helps with heavy imbalance.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
