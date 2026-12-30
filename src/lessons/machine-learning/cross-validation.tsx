import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CVVariants, KFoldRotation, LeakageDemo, NestedCV } from "./widgets/cross-validation";

/** Five rounds: in each round a different fifth (orange) is the test part. */
function FiveRoundsPicture() {
  return (
    <svg
      viewBox="0 0 240 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five rows of five blocks. In each row a different block is orange, used for testing. The other four are blue, used for training."
    >
      {[0, 1, 2, 3, 4].map((round) => (
        <g key={round}>
          <text x={4} y={21 + round * 23} fontSize={10} fill="#52525b">
            {`round ${round + 1}`}
          </text>
          {[0, 1, 2, 3, 4].map((part) => (
            <rect key={part} x={50 + part * 37} y={8 + round * 23} width={34} height={19} rx={3} fill={part === round ? "#ea580c" : "#c7d2fe"} />
          ))}
        </g>
      ))}
      <text x={50} y={138} fontSize={10} fill="#c2410c">
        orange: test
      </text>
      <text x={232} y={138} fontSize={10} textAnchor="end" fill="#4338ca">
        blue: learn from
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A student takes one mock test and scores 90. Is that their real level? Maybe the paper happened to be easy for them. Five mock tests with
          different questions tell you much more.
        </p>
        <p>
          A computer model, a program that learns from examples, is the same. <strong>Cross-validation</strong> tests it five times, on different parts of your data, and takes the average. The second
          half of this lesson is about a trap: the exam paper was already in the practice book. The mock score looks wonderful, and the real exam is a
          shock.
        </p>
      </Lead>

      <BigIdea
        hook="Take turns: hide one part, learn from the rest, test on the hidden part. Then average the scores."
        because="Every row gets one turn as an unseen question, so one lucky or unlucky split cannot decide your score."
        mnemonic="Whatever learns from data must learn inside the training part."
      >
        <FiveRoundsPicture />
      </BigIdea>

      <Section id="by-hand" title="One hundred questions, five mock tests" eyebrow="Start here">
        <p>
          You have 100 solved questions. Each one is a <strong>row</strong> of your data: one example with its correct answer. A <strong>model</strong>{" "}
          is a program that learns from examples and then answers new ones. Learning is called <strong>training</strong>. <strong>Testing</strong> means
          asking it rows it has not seen and counting the right answers.
        </p>
        <p>
          Cut the 100 rows into 5 parts of 20. In round 1, train on 80 rows and test on rows 1–20. In round 2, start afresh and test on rows 21–40.
          Carry on until every part has been the test once.
        </p>
        <QuickCheck
          kind="predict"
          question="Across the five rounds, how often is each row used for testing, and how often for training?"
          options={["Tested once, trained on once", "Tested once, trained on 4 times", "Tested 4 times, trained on once", "Tested 5 times, trained on 5 times"]}
          answer={1}
          explanation="Each row sits in exactly one part. It is tested in that part's round, and it is a training row in the other 4 rounds. So 100 rows give you 100 test answers, without ever testing a model on a row it learned from."
        />
        <CompareTable
          head={["Round", "Tests on", "Right", "Score"]}
          rows={[
            ["1", "rows 1–20", "16 of 20", "80%"],
            ["2", "rows 21–40", "18 of 20", "90%"],
            ["3", "rows 41–60", "14 of 20", "70%"],
            ["4", "rows 61–80", "17 of 20", "85%"],
            ["5", "rows 81–100", "15 of 20", "75%"],
          ]}
          caption="The other 80 rows are the training rows in each round. The results are made up to keep the sums easy."
        />
        <p>
          The average is (80 + 90 + 70 + 85 + 75) ÷ 5 = <strong>80%</strong>. A typical score sits about <strong>7 points</strong> away from it (the sum
          is shown below). If you had split only once, you might have reported 70% or 90%, depending on luck.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["One of the 5 parts", "fold", "j (which one)"],
            ["The whole take-turns method, with 5 parts", "k-fold cross-validation (CV)", "k = 5"],
            ["The part you test on in one round", "validation fold", "—"],
            ["80%, 90%, … one per round", "validation score", "scoreⱼ"],
            ["80%, the average", "CV score, or CV estimate", "CV̂"],
            ["About 7 points, the typical distance", "standard deviation of the scores", "std"],
          ]}
        />
      </Section>

      <Section id="roles" title="Train, validation, test: three jobs" eyebrow="Basics">
        <p>
          Think of a student with a practice book, weekly mock tests and one final exam. Each has a different job, and your data is split the same way.
        </p>
        <ul>
          <li>
            <strong>Training data</strong>: the practice book. The model learns its <strong>parameters</strong> (the numbers inside it) from these rows.
          </li>
          <li>
            <strong>Validation data</strong>: the mock tests. You look at these scores while you make choices: which kind of model, which{" "}
            <strong>features</strong> (input columns), which <strong>hyperparameters</strong> (settings that you pick before training).
          </li>
          <li>
            <strong>Test data</strong>: the final exam. You use it once, at the very end, to report how your final choice will do on new data.
          </li>
        </ul>
        <p>
          Each time you look at a score and change something, that data becomes a slightly less fair judge. You start to fit your choices to it. CV
          replaces the single validation set with k of them, taking turns.
        </p>
        <p>
          In the figure, the model is “3-nearest neighbours”. To label a new dot, it looks at the 3 closest training dots and takes the majority. Press
          the step buttons and watch how the score changes from fold to fold. <strong>Accuracy</strong> means the share of right answers.
        </p>
        <KFoldRotation />
        <Formula
          label="The CV estimate and its spread"
          tex={String.raw`\widehat{\text{CV}} = \frac{1}{k}\sum_{j=1}^{k} \text{score}_j \qquad \text{std} = \sqrt{\frac{1}{k}\sum_{j=1}^{k}\left(\text{score}_j-\widehat{\text{CV}}\right)^2}`}
          where={[
            [String.raw`\text{score}_j`, "score on fold j, from a model trained on the other k − 1 folds"],
            [String.raw`k`, "the number of folds"],
            [String.raw`\sum`, "add up over all the folds"],
            [String.raw`\widehat{\text{CV}}`, "the average score; the hat means “estimated from data”"],
          ]}
        >
          <strong>In words:</strong> average the scores. For the spread, take each score minus the average: 0, 10, −10, 5, −5. Square them: 0, 100, 100,
          25, 25, which adds to 250. Divide by 5 to get 50, then take the square root: about 7.1.
        </Formula>
      </Section>

      <Section id="choosing-k" title="How many folds?" eyebrow="Core">
        <p>
          With k folds, each model trains on <Tex>{String.raw`(k-1)/k`}</Tex> of the rows. With k = 5 that is 80 of our 100 rows.
        </p>
        <ul>
          <li>
            <strong>Small k</strong> (2 or 3): each model sees much less data than your final model will. So the score is usually too low. We say it is{" "}
            <strong>pessimistic</strong>, or has high <strong>bias</strong> (a lean in one direction).
          </li>
          <li>
            <strong>Large k</strong>: each model sees nearly everything, so bias is low. But you train k models, so the cost grows with k. The models are
            also almost identical, so their mistakes move together.
          </li>
          <li>
            <strong>Leave-one-out (LOO)</strong>: the extreme case, k = n, where n is the number of rows. Each test part is a single row.
          </li>
        </ul>
        <CompareTable
          head={["k", "Training size", "Bias of estimate", "Cost", "Typical use"]}
          rows={[
            ["2 to 3", "50 to 67%", "pessimistic", "cheap", "huge models, a quick check"],
            ["5 or 10", "80 to 90%", "small", "moderate", "the usual choice"],
            ["n (LOO)", "n − 1 rows", "lowest", "n fits", "tiny datasets, models with a LOO shortcut formula"],
          ]}
          caption="A “fit” is one round of training."
        />
        <p>In the figure above, drag k to 15. Each fold shrinks to 2 dots, so a fold can only score 0, 50 or 100. Press play and look at the spread.</p>
        <Trap
          title="“std ÷ √k tells me how sure I can be”"
          wrong="Our std is 7.1 and k = 5, so the average is good to about 7.1 ÷ √5 ≈ 3.2 points."
          right="Treat 7.1 as a rough guide only. If a small gap between two models matters, repeat CV with different shuffles (RepeatedKFold)."
          why="Dividing by √k assumes the 5 scores are independent. They are not: any two training sets share most of their rows. The result usually looks more certain than it is."
        />
        <QuickCheck
          question="You go from 5-fold to 20-fold CV on the same data. What most likely happens?"
          options={[
            "The estimate becomes less pessimistic, but the run takes about 4 times longer",
            "The estimate becomes more pessimistic and the run is faster",
            "The estimate is unchanged because the data is the same",
            "The folds become independent, so the std halves",
          ]}
          answer={0}
          explanation="Each model trains on 95% of the rows instead of 80%, so the score is less pessimistic. You train 20 models instead of 5. The training sets still overlap heavily, so the folds are not independent."
        />
      </Section>

      <Section id="variants" title="Cut the data the way real life will" eyebrow="Core">
        <p>
          Plain k-fold shuffles the rows and deals them into folds. That is fair only if rows are interchangeable. Often they are not. Ask one question:{" "}
          <strong>what will be new when the model is used for real?</strong>
        </p>
        <CompareTable
          head={["Your situation", "What to do", "Its name"]}
          rows={[
            ["Only a few rows are fraud (a rare class)", "Give every fold about the same share of each class", "stratified k-fold"],
            ["One customer has many rows", "Keep all of a customer's rows in one fold", "grouped k-fold"],
            ["Rows have a time order", "Train on the past, test on what comes next", "time-series split"],
          ]}
        />
        <p>
          In the figure, each small box is a row and each line is one fold. Switch between the four ways to cut. A red number below means that something
          is wrong. (“Positive” means the rare class you are looking for.)
        </p>
        <CVVariants />
        <Callout kind="intuition" title="The mock test must look like the exam">
          If the model will score brand-new users, the validation users must be unseen (grouped). If it predicts next week, validation rows must come
          after the training rows (time). A split that is easier than real life gives a score that will not survive launch.
        </Callout>
      </Section>

      <Section id="leakage" title="Data leakage: the answers were in the practice book" eyebrow="Core">
        <p>
          If the exam questions are in your practice book, your mock score says nothing. <strong>Data leakage</strong> is the same: something from
          outside the training rows shapes the model. Then the validation score is too good.
        </p>
        <p>
          Here is a tiny invented case. Eight students passed or failed. You have two columns of pure nonsense, A (“wore blue?”) and B (“even roll
          number?”). The rule is “yes means pass”. Rows 1–4 are for training and rows 5–8 for testing. You want to keep the better column.
        </p>
        <CompareTable
          head={["Column", "Rows 1–4", "Rows 5–8", "All 8"]}
          rows={[
            ["A", "3 right", "4 right", "7 right"],
            ["B", "4 right", "2 right", "6 right"],
          ]}
          caption="How often each column's guess was right."
        />
        <ul>
          <li>
            <strong>Leaky</strong>: you pick using all 8 rows. A wins (7 against 6). On rows 5–8 it scores 4 of 4 = <strong>100%</strong>.
          </li>
          <li>
            <strong>Honest</strong>: you pick using rows 1–4 only. B wins (4 against 3). On rows 5–8 it scores 2 of 4 = <strong>50%</strong>, no better
            than a coin.
          </li>
        </ul>
        <p>
          The 100% came from letting the test answers choose the column. With hundreds of columns, some column is almost sure to look good by luck.
        </p>
        <QuickCheck
          kind="predict"
          question="60 rows, 200 columns of random numbers, random yes/no answers. You keep the 10 columns that match the answers best (using all rows), then run 5-fold CV. Accuracy?"
          options={["About 50%, because there is nothing to learn", "About 55%, a tiny bit of luck", "Around 80%", "Below 50%"]}
          answer={2}
          explanation="Around 80%, on data with nothing in it. The 10 columns were chosen with the help of every validation answer. The figure below shows it, next to the honest way, which lands near 50%."
        />
        <p>
          In the figure, each dot is one random dataset. Red dots choose columns first (leaky). Blue dots choose again inside each training part
          (honest). Move the sliders and compare the two averages.
        </p>
        <LeakageDemo />
        <p>
          The rule: <strong>anything that learns from data must be fitted on the training fold only</strong>, then applied to the validation fold. To{" "}
          <strong>fit</strong> means to work out its numbers from data. Examples:
        </p>
        <ul>
          <li>
            a <strong>scaler</strong> (learns each column&apos;s average and spread, to put columns on the same scale)
          </li>
          <li>
            an <strong>imputer</strong> (learns what to put into empty cells)
          </li>
          <li>
            <strong>PCA</strong> (learns how to squeeze many columns into a few)
          </li>
          <li>
            a <strong>feature selector</strong> (learns which columns to keep)
          </li>
          <li>
            a <strong>target encoder</strong> (turns a category such as city into the average answer for that city)
          </li>
        </ul>
        <p>Two other leaks to look for: a column that is the answer in disguise, and copies of the same row on both sides.</p>
        <Callout kind="note" title="Going deeper: not all leaks are equally big">
          <p>
            Scaling with all rows leaks only an average and a spread, so the damage is usually small. Choosing features, target encoding and tuning on
            the test set use the answers (the <strong>labels</strong>). There the damage can be huge, above all with many columns and few rows.
          </p>
        </Callout>
        <QuickCheck
          question="Using the full dataset, you drop columns that barely move together with y, the answer (low correlation). Then you run 10-fold CV on the rest. What is wrong?"
          options={[
            "Nothing: choosing features is not a model, so it cannot leak",
            "The choice used the validation answers, so the CV score is too high",
            "10 folds are too few for feature selection",
            "Correlation is the wrong measure; any other measure would be safe",
          ]}
          answer={1}
          explanation="Correlation says how strongly a column moves together with y. Any step that looks at y must be redone inside each training fold. Otherwise the validation rows helped to choose the columns, even though no model trained on them."
        />
      </Section>

      <Section id="pipelines" title="Pipelines and nested CV" eyebrow="Advanced">
        <p>
          Doing every step inside every fold by hand is easy to get wrong. So you pack the steps and the model into one object, a{" "}
          <strong>Pipeline</strong>. CV then refits the whole package on each training part. This is the standard cure for preprocessing leakage.
        </p>
        <p>
          There is one more trap. Suppose you try 12 settings and report the best CV score. That is like taking the best of 12 mock tests: it flatters
          you. (Trying every listed setting like this is called a <strong>grid search</strong>.) <strong>Nested CV</strong> fixes it with two loops. The <strong>inner loop</strong> picks the settings using only the outer training
          rows. The <strong>outer loop</strong> scores that whole “pick, then train” routine on rows the picking never saw.
        </p>
        <p>
          In the code below, C sets how strongly the model is held back from fitting every detail, and{" "}
          <code>select__k</code> is how many columns to keep (not the number of folds).
        </p>
        <CodeBlock
          lang="python"
          title="Leak-free CV and tuning on 100 rows"
          code={`from sklearn.datasets import make_classification
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import (StratifiedKFold, GridSearchCV,
                                     cross_val_score)

# 100 made-up rows, 30 columns, only 5 of them useful
X, y = make_classification(n_samples=100, n_features=30,
                           n_informative=5, random_state=0)

pipe = Pipeline([
    ("scale", StandardScaler()),
    ("select", SelectKBest(f_classif, k=10)),
    ("clf", LogisticRegression(max_iter=1000)),
])

inner = StratifiedKFold(5, shuffle=True, random_state=0)
outer = StratifiedKFold(5, shuffle=True, random_state=1)

# inner loop: tune C and the number of features (4 x 3 = 12 settings)
search = GridSearchCV(
    pipe,
    {"clf__C": [0.01, 0.1, 1, 10], "select__k": [5, 10, 20]},
    cv=inner, scoring="accuracy",
)

# outer loop: honest score of the whole "tune then fit" routine
scores = cross_val_score(search, X, y, cv=outer, scoring="accuracy")
print(scores.mean().round(3), scores.std().round(3))

# the flattering number: the best of the 12 settings
print(search.fit(X, y).best_score_.round(3))`}
          output={"0.78 0.068\n0.85"}
        />
        <p>
          The best single score says 85%. The honest nested score says 78%. In the figure below, pick an outer fold. The red rows are locked away
          while the inner loop chooses k, the number of neighbours.
        </p>
        <NestedCV />
        <Callout kind="tip" title="Which model do you ship?">
          Nested CV measures how good your tuning routine is. It does not hand you a final model. To ship, run GridSearchCV once on all the training
          data. It retrains the winner on all of it. Report the nested score as your honest claim.
        </Callout>
        <Formula
          label="The safe order of work"
          tex={String.raw`\begin{aligned} \text{training data} &\xrightarrow{\text{CV}} \text{choose} \\ &\xrightarrow{\text{retrain}} \text{final model} \\ &\xrightarrow{\text{once}} \text{test score} \end{aligned}`}
        >
          <strong>In words:</strong> make all your choices with CV on the training data. Retrain the chosen model on all of it. Only then open the test
          data, once.
        </Formula>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is the k-fold CV score?", back: "The average of k scores. Each comes from a model trained on the other k − 1 folds and tested on the one left out." },
            { front: "With k folds, what share of the rows does each model train on?", back: "(k − 1) ÷ k. For k = 5 that is 80%. For k = 10 it is 90%." },
            { front: "What is the safe order: CV, test set, final model?", back: "1. Make choices with CV on the training data.\n2. Retrain the winner on all of it.\n3. Score once on the test set." },
            { front: "Why use k folds instead of one split?", back: "One split can be lucky or unlucky. With k folds every row is tested once, you average k scores, and you see how much they vary." },
            { front: "Why is the best score from a grid search too high?", back: "You picked the winner of many tries on the same folds, so some of its score is luck. Nested CV scores the picking itself on unseen rows." },
            { front: "Can you choose features on all the rows, then cross-validate?", back: "No. The validation answers helped choose, so the score is inflated. Choose again inside each training fold, for example with a Pipeline." },
            { front: "Is std ÷ √k the true uncertainty of a CV score?", back: "No. The fold scores share training rows, so they are not independent. It usually looks more certain than it is." },
            { front: "Fold scores 60, 70, 80. Mean and std?", back: "Mean = 70. Squares of the gaps: 100, 0, 100. Average ≈ 66.7, so std ≈ 8.2." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/bias-variance", title: "Bias and variance", why: "CV is how you see whether a model is too simple or too flexible." },
            { href: "/machine-learning/regularization", title: "Regularization", why: "The strength of the penalty is usually chosen by CV." },
            { href: "/machine-learning/classification-metrics", title: "Classification metrics", why: "What to measure on each fold when accuracy is not enough." },
            { href: "/machine-learning/feature-engineering", title: "Feature engineering", why: "Scalers and encoders are where leaks usually hide." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "CV score = mean of k folds", body: "Each row is tested once. Report the mean and the spread. The folds share training data, so the spread can understate the doubt." },
            { title: "Choosing k", body: "5 or 10 is usual. Small k is pessimistic. Leave-one-out has very little bias but costs n fits, and can vary a lot for unstable models." },
            { title: "Split like real life", body: "Stratified for rare classes, grouped for repeated people, time-series split for ordered data. Never shuffle time." },
            { title: "Fit everything inside the fold", body: "Scalers, imputers, selectors and encoders go into a Pipeline, so each training fold fits its own copy." },
            { title: "Tune inside, test once", body: "A tuned CV score flatters. Use nested CV to judge the routine, and keep a final untouched test set." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why use k-fold CV instead of a single train/validation split?",
            a: (
              <p>
                <strong>In short:</strong> one split can be lucky or unlucky. A single split gives one noisy estimate, and its validation rows never
                train the model. k-fold uses every row for both jobs, in turns, and averages k estimates. The number is more stable and you also see
                the spread.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "When would you use stratified k-fold?",
            a: (
              <p>
                For classification with rare classes. It keeps the share of each class about the same in every fold. So no fold ends up with zero
                positives (given at least k of them), and scores such as recall (the share of positives you catch) or AUC (how well positives are
                ranked above negatives) can be computed and compared.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does the choice of k affect bias and variance of the CV estimate?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> small k leans pessimistic; large k leans less but costs more.
                </p>
                <p>
                  Small k trains on less data than the final model will use, so the estimate has higher bias. Large k trains on almost all the data, so
                  bias drops. But the k training sets overlap heavily, so the fold errors are strongly correlated, and for unstable models (small data
                  changes, big model changes) the estimate can have higher variance, meaning it jumps more from dataset to dataset. 5 or 10 is the usual
                  compromise, and cost grows linearly with k.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Customers each have many rows. How should you cross-validate?",
            a: (
              <p>
                Use GroupKFold with the customer id as the group. Otherwise the same customer appears in both training and validation, the model can
                recognize individuals, and the score overstates how well it will do on new customers. The split should mirror how the model is used.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why is time-series data cross-validated differently, and how?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> you must not learn from the future.
                </p>
                <p>
                  Shuffled folds let the model train on the future and predict the past, which never happens in real use and leaks trends. Use an
                  expanding or rolling window: train on everything (or the last stretch) before a cutoff and validate on the block right after it
                  (TimeSeriesSplit). Optionally leave a gap to avoid leakage from lagged features (columns built from earlier values).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "You tuned hyperparameters with GridSearchCV and report its best_score_. What is wrong, and what is the fix?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> you reported the winner&apos;s lucky score.
                </p>
                <p>
                  best_score_ is the maximum over many candidates scored on the same folds, so it is optimistically biased. Use nested CV (the inner
                  loop tunes, the outer loop scores the whole routine) or hold out a test set that was never used for tuning. Then retrain on all the
                  training data to get the final model.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
