import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import Link from "next/link";
import { Tex } from "@/components/math/tex";
import { FlexibilityLab, NoFreeLunchArena, ProblemSorter, SplitAnimator, WorkflowStepper } from "./widgets/ml-foundations";

/** Marks of two students on the 20 practice questions and on 20 new ones. 1 mark = 6 px. */
function TwoStudentsPicture() {
  // [x, marks out of 20, colour]
  const bars: [number, number, string][] = [
    [34, 20, "#a1a1aa"],
    [66, 8, "#4f46e5"],
    [146, 18, "#a1a1aa"],
    [178, 17, "#4f46e5"],
  ];
  return (
    <svg
      viewBox="0 0 240 190"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="The student who learnt by heart scores 20 on practice questions and 8 on new ones. The student who learnt the method scores 18 and 17."
    >
      <rect x={34} y={6} width={10} height={10} fill="#a1a1aa" />
      <text x={48} y={15} fontSize={10} fill="#52525b">
        practice questions
      </text>
      <rect x={146} y={6} width={10} height={10} fill="#4f46e5" />
      <text x={160} y={15} fontSize={10} fill="#52525b">
        new questions
      </text>
      {bars.map(([x, marks, colour]) => (
        <g key={x}>
          <rect x={x} y={160 - marks * 6} width={28} height={marks * 6} fill={colour} />
          <text x={x + 14} y={155 - marks * 6} fontSize={11} textAnchor="middle" fill="#18181b">
            {marks}
          </text>
        </g>
      ))}
      <line x1={20} y1={160} x2={220} y2={160} stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={64} y={175} fontSize={11} textAnchor="middle" fill="#18181b">
        learnt by heart
      </text>
      <text x={176} y={175} fontSize={11} textAnchor="middle" fill="#18181b">
        learnt the method
      </text>
    </svg>
  );
}

export default function MlFoundations() {
  return (
    <>
      <Lead>
        <p>
          Two students prepare for an exam from the same solved questions. One learns every answer by heart. The other learns how to solve them.
          Which one would you trust on a question they have never seen?
        </p>
        <p>
          A computer that learns from examples faces the same danger. This lesson shows how to catch it: keep some questions hidden, and test on
          them. You will also see the whole job of building such a system, step by step.
        </p>
      </Lead>

      <BigIdea
        hook="Judge a learner only on questions it has never seen."
        because="A good score on practised questions can come from memory alone. A good score on new questions shows that something general was learnt."
      >
        <TwoStudentsPicture />
      </BigIdea>

      <Section id="by-hand" title="Two students, two tests" eyebrow="Start here">
        <p>
          Both students study the same 20 solved questions. Then they take a first test with <strong>those same 20 questions</strong>. Student A,
          who learnt by heart, gets 20 out of 20. Student B, who learnt the method, gets 18 out of 20.
        </p>
        <QuickCheck
          kind="predict"
          question="Now both get 20 new questions of the same type. Student A scored higher on the first test. Who will probably score higher now?"
          options={["Student A: a perfect score shows real mastery", "Student B, by a wide margin", "About the same as each other", "Student A, but by only a little"]}
          answer={1}
          explanation="In our story, A gets 8 of 20 and B gets 17 of 20. A's perfect score came from memory, and memory does not help with a new question. The table below compares both tests."
        />
        <CompareTable
          head={["Student", "Same 20", "New 20", "Drop"]}
          rows={[
            ["A: by heart", "20/20 = 100%", "8/20 = 40%", "60 points"],
            ["B: method", "18/20 = 90%", "17/20 = 85%", "5 points"],
          ]}
          caption="“Points” means percentage points: 100% − 40% = 60 points."
        />
        <p>
          The first test put A ahead. The second test puts B far ahead. Only the second test tells you what happens in the real exam.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <p>
          <strong>Machine learning</strong> means that a computer works out a rule from examples, instead of a person writing the rule. Your two
          students have already shown you its main words.
        </p>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A student", "model: the thing that learns"],
            ["The 20 solved questions", "training data"],
            ["One question (with its details)", "an example; its details are features"],
            ["The correct answer to it", "label"],
            ["Studying", "training, or fitting"],
            ["Score on the same 20 (100%, 90%)", "training score"],
            ["20 new questions, kept hidden", "test set"],
            ["Score on them (40%, 85%)", "test score"],
            ["Great on old, poor on new (A)", "overfitting (memorising)"],
            ["The drop (60 points, 5 points)", "generalization gap"],
          ]}
        />
        <p>
          To <strong>generalize</strong> is to do well on new examples, not only on practised ones. That is the goal of all machine learning. One
          more word: the share of answers that are wrong is the <strong>error</strong>. A has 0% training error and 60% test error.
        </p>
      </Section>

      <Section id="problem-types" title="What kind of problem is it?" eyebrow="Basics">
        <p>
          Before you pick a method, ask one question: what does the data tell the computer about the right answer? Think of three ways to learn:
          with an answer key, with no answer key, or by trying and getting rewards.
        </p>
        <ul>
          <li>
            <strong>Supervised learning</strong>: every example comes with its answer (the label). The computer learns a rule{" "}
            <Tex>{String.raw`f`}</Tex> that turns an input <Tex>x</Tex> into an answer <Tex>y</Tex>. If the answer is a category, such as spam or
            not spam, it is <em>classification</em>. If it is a number, such as a price, it is <em>regression</em>. If it is an order, such as
            search results, it is <em>ranking</em>.
          </li>
          <li>
            <strong>Unsupervised learning</strong>: there are no labels. The computer looks for structure: groups of similar rows (
            <em>clustering</em>), a shorter description of each row with fewer numbers, or unusual rows (<em>anomaly detection</em>).
          </li>
          <li>
            <strong>Reinforcement learning</strong>: the learner, called an <em>agent</em>, takes actions and receives rewards, often much later.
            Nobody tells it the right action, so it has to try things out.
          </li>
        </ul>
        <p>
          You will also hear <strong>self-supervised learning</strong>. The labels are cut out of the data itself, for example by hiding the next
          word of a sentence and asking the model to guess it. That is how large language models get their first, main training.
        </p>
        <p>In the game below, read each story and pick its type. Look for what the answer looks like.</p>
        <ProblemSorter />
        <p>
          Each type is scored differently. The <strong>loss</strong> is the penalty the model tries to make small while it trains. The{" "}
          <strong>metric</strong> is the score that people read. The names in this table are for later lessons; you do not need them yet.
        </p>
        <CompareTable
          head={["Problem", "What you predict", "Typical loss", "Typical metric", "Example"]}
          rows={[
            ["Classification", "A category", "Cross-entropy (log loss)", "Precision/recall, F1, ROC-AUC", "Spam vs not spam"],
            ["Regression", "A number", "Squared or absolute error", "RMSE, MAE, R²", "House price"],
            ["Ranking", "An order of items for each query or user", "Pairwise or listwise loss", "NDCG@k, MAP, recall@k", "Search results"],
            ["Clustering", "Nothing given", "Distance inside each group, likelihood", "Silhouette, usefulness later on", "Customer groups"],
            ["Reinforcement", "Which action to take", "Negative expected return", "Total reward, regret", "Game playing, bandits"],
          ]}
          caption="A bandit is the simplest reinforcement problem: choose one option again and again, and learn from the reward."
        />
      </Section>

      <Section id="splits" title="Train, validation and test sets" eyebrow="Basics">
        <p>
          A teacher keeps the final exam paper secret. You should keep some rows of your data secret too. What you care about is the average error
          on <strong>new data of the same kind</strong>. You cannot measure that directly, so you estimate it on rows that were held back.
        </p>
        <Formula
          label="True error on new data vs training error"
          tex={String.raw`R(f) = \mathbb{E}_{(x,y)\sim \mathcal D}\big[L(y, f(x))\big] \qquad \hat R_{\text{train}}(f) = \frac{1}{n}\sum_{i=1}^{n} L\big(y_i, f(x_i)\big)`}
          where={[
            [String.raw`f`, "the model (the rule it has learnt)"],
            [String.raw`x,\ y`, "an input and its correct answer"],
            [String.raw`L`, "loss: the penalty for one prediction, e.g. 1 if wrong and 0 if right"],
            [String.raw`\mathcal D`, "the source that data comes from (nobody knows it exactly)"],
            [String.raw`\mathbb{E}`, "expected value: the average over everything that source could give"],
            [String.raw`R(f)`, "what you want: the average loss on future data (also called the risk)"],
            [String.raw`\hat R_{\text{train}}`, "what you can see: the average loss on the n training rows (the hat means “measured”)"],
          ]}
        >
          <strong>In words:</strong> the left side is the average penalty on all future questions. The right side is the average penalty on the
          practised ones. Student A has a right side of 0 ÷ 20 = 0, yet got 12 of 20 new questions wrong (0.6).
        </Formula>
        <p>
          The training error is usually too low, because the model was adjusted to make it small. The average over rows the model never touched
          does not lean either way. Statisticians call it an <strong>unbiased</strong> estimate. That is why you hold data back.
        </p>
        <p>In practice you cut the data into three parts, each with one job:</p>
        <CompareTable
          head={["Set", "Like a student's", "Its job"]}
          rows={[
            ["Training set", "textbook", "The model learns its numbers (its parameters) from it."],
            ["Validation set", "mock tests", "You compare models and settings on it."],
            ["Test set", "final exam", "Opened once, at the very end, to report how good the final choice is."],
          ]}
        />
        <p>
          A setting that you choose yourself before training, such as how flexible the model may be, is a <strong>hyperparameter</strong>. Common
          splits are 60/20/20 for medium data and 98/1/1 for millions of rows. With little data, replace the fixed validation set by{" "}
          <strong>cross-validation</strong>: cut the training data into a few parts, and let each part take one turn as the validation set.
        </p>
        <p>
          In the figure, step through the split. Then turn shuffling off and see what the test set gets. A <em>class</em> is one of the possible
          categories, and <em>positive</em> is the one you are looking for. <strong>Stratify</strong> means: keep the same share of each class in
          every part.
        </p>
        <SplitAnimator />
        <p>
          <em>Grouped</em> data means several rows come from one
          person. Here is a split in scikit-learn, a Python library, on 1,000 made-up rows.
        </p>
        <CodeBlock
          title="A stratified 60/20/20 split in scikit-learn"
          code={`import numpy as np
from sklearn.model_selection import train_test_split

# 1,000 made-up rows, 100 of them positive (10%)
X = np.arange(1000).reshape(-1, 1)
y = np.array([1] * 100 + [0] * 900)

# 1) set the test rows aside first, keeping the share of positives
X_tmp, X_test, y_tmp, y_test = train_test_split(
    X, y, test_size=0.20, stratify=y, random_state=42)

# 2) split the rest into train / validation (0.25 * 0.8 = 0.2)
X_train, X_val, y_train, y_val = train_test_split(
    X_tmp, y_tmp, test_size=0.25, stratify=y_tmp, random_state=42)

print(len(y_train), len(y_val), len(y_test))
print(y_train.sum(), y_val.sum(), y_test.sum())

# rows from the same person: GroupKFold().split(X, y, groups=user_id)
# rows in time order: split on a date, or use TimeSeriesSplit`}
          output={`600 200 200
60 20 20`}
          highlightLines={[9, 10]}
        />
        <Trap
          title="“a random split is always the fair way”"
          wrong="You shuffle three years of daily sales and take 20% of the days as the test set. The model has seen the day before and the day after each test day."
          right="Split by time: train on the first two and a half years, test on the last six months. If one patient or user has many rows, put all of them on the same side."
          why="A random split is right only when rows are independent (knowing one tells you nothing extra about another). Otherwise the model is tested on days or people it has partly seen."
        />
        <QuickCheck
          question="You try 50 different settings and keep the one with the best accuracy (share of right answers) on the test set: 91%. Is 91% a fair estimate for new data?"
          options={[
            "Yes: the test set was never used for training",
            "No: picking the best of 50 on the test set makes 91% too hopeful",
            "Yes, as long as the split was stratified",
            "No, but only because 50 is too few settings",
          ]}
          answer={1}
          explanation="Each score has some luck in it. If you take the highest of 50, you also pick up the luck. You used the test set to choose, so it is now a validation set. Choose on validation data (or by cross-validation) and keep a separate, untouched test set for the final number."
        />
      </Section>

      <Section id="generalization" title="Generalization: the only score that counts" eyebrow="Core">
        <p>
          A student can fail in two ways. One has barely studied and does badly on old and new questions alike. The other memorised the answers
          and does badly only on new ones. Models fail in the same two ways.
        </p>
        <ul>
          <li>
            <strong>Underfitting</strong>: the model is too simple to catch the real pattern (the <em>signal</em>). Error is high everywhere.
          </li>
          <li>
            <strong>Overfitting</strong>: the model is so flexible that it also memorises the random wobbles (the <em>noise</em>). Training error
            is low and test error is high.
          </li>
        </ul>
        <p>
          The distance between the two errors is the <strong>generalization gap</strong>:
        </p>
        <Formula
          label="Generalization gap"
          tex={String.raw`\text{gap}(f) = R_{\text{test}}(f) - \hat R_{\text{train}}(f)`}
          where={[
            [String.raw`R_{\text{test}}(f)`, "average error on the test set"],
            [String.raw`\hat R_{\text{train}}(f)`, "average error on the training set"],
          ]}
        >
          <strong>In words:</strong> test error minus training error. Student A: 60% − 0% = 60 points. Student B: 15% − 10% = 5 points.
        </Formula>
        <p>
          A small gap with high errors means underfitting: give the model more flexibility, or better features. A large gap means overfitting: get
          more data, make the model simpler, or <strong>regularize</strong> it (add a penalty for complicated answers). Some mistakes come from
          randomness in the labels themselves. No model can push the average test error below that <strong>irreducible noise</strong>.
        </p>
        <QuickCheck
          kind="predict"
          question="A model draws a curve through 16 points. You let the curve bend more and more. What happens to the error on new points?"
          options={[
            "It keeps falling, like the training error",
            "It falls for a while, then usually rises again",
            "It stays the same",
            "It rises from the very start",
          ]}
          answer={1}
          explanation="A curve that bends too little misses the pattern. A curve that bends too much chases the random wobbles of those 16 points. The best is in between. Try it below."
        />
        <p>
          Move the slider and watch the two error lines on the right. <em>Degree</em> says how much the curve may bend. <em>MSE</em> (mean squared
          error) is the average of the squared misses.
        </p>
        <FlexibilityLab />
        <p>
          Training error never goes up as the degree increases. A degree-6 curve can always copy a degree-5 one, by setting its extra term to
          zero. Test error usually makes a U shape. First it falls, because the model stops being too rigid (less <strong>bias</strong>). Then it
          rises, because the curve now changes a lot with the particular points it saw (more <strong>variance</strong>). The{" "}
          <Link href="/machine-learning/bias-variance">bias–variance lesson</Link> takes this curve apart. In real work you pick the degree on
          validation data, not on the test set.
        </p>
        <QuickCheck
          question="Training error is 1% and validation error is 24%. Which change is most likely to help?"
          options={["A bigger, more flexible model", "Train for longer", "More training data or stronger regularization", "Remove the validation set and train on it too"]}
          answer={2}
          explanation="A huge gap between training and validation error is the sign of overfitting (high variance). More data, regularization, a simpler model, or early stopping (stop training when validation error stops improving) shrink the gap. A bigger model or longer training would usually make it worse."
        />
      </Section>

      <Section id="no-free-lunch" title="No free lunch, and why baselines come first" eyebrow="Core">
        <p>
          Is there one best shoe? A running shoe is poor for snow. Learning methods are the same: each makes a guess about what the world looks
          like. The <strong>no free lunch theorem</strong> (Wolpert, 1996) says this: averaged over <em>all</em> possible problems, every learning
          method does equally well on unseen data.
        </p>
        <p>
          So a method wins only when its built-in assumptions, its <strong>inductive bias</strong>, fit your problem:
        </p>
        <CompareTable
          head={["Model", "What it assumes"]}
          rows={[
            ["Linear model", "A straight line (or flat surface) separates or predicts well."],
            ["k-nearest neighbors (k-NN)", "Points close together usually have the same label. It copies the k closest training points."],
            ["Decision tree", "Yes/no questions about one feature at a time can cut the data well."],
            ["CNN (a neural network for images)", "A small local pattern, such as an edge, means the same wherever it appears."],
          ]}
        />
        <p>
          In the figure, look at each cloud of points and guess the winner before you see the scores. A <strong>baseline</strong> is a rule that
          learns almost nothing, such as “always give the most common answer”. <em>Logistic regression</em> is a linear model that gives the
          probability of a class.
        </p>
        <NoFreeLunchArena />
        <SubHeading>Baselines</SubHeading>
        <p>
          Before any real model, work out what a trivial rule scores. It checks that your code makes sense, and it is the bar to clear. Typical
          baselines:
        </p>
        <ul>
          <li>classification: always answer the most common class (the majority class);</li>
          <li>regression: always answer the average or the median (middle value) of the training data;</li>
          <li>forecasting: repeat the last value, or the value of the same day last week;</li>
          <li>a one-line business rule that people already use.</li>
        </ul>
        <Trap
          title="“99% accuracy means a great model”"
          wrong="Out of 1,000 payments, 10 are fraud. Your model is right on 990, so it scores 99%. You ship it."
          right="A rule that says “never fraud” is also right on 990 of 1,000, and catches nothing. Count how many of the 10 frauds are caught, and how many alarms are false."
          why="When one class is rare, accuracy mostly counts the common class. Precision is the share of alarms that are real. Recall is the share of real cases that are caught."
        />
        <p>
          The code below makes data like the third dataset of the figure (10% positive) and prints a baseline next to a model.{" "}
          <strong>PR-AUC</strong> is one score for
          how well the positives are ranked above the rest; 1 is perfect.
        </p>
        <CodeBlock
          title="Always print the baseline next to your model"
          code={`import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, average_precision_score

rng = np.random.default_rng(0)

def make(n_neg, n_pos):  # two clouds of points, positives are rare
    X = np.vstack([rng.normal([-0.3, -0.2], 0.8, (n_neg, 2)),
                   rng.normal([1.0, 0.9], 0.55, (n_pos, 2))])
    return X, np.array([0] * n_neg + [1] * n_pos)

X_train, y_train = make(108, 12)   # 120 training rows, 10% positive
X_val, y_val = make(900, 100)      # 1,000 rows the models never see

for name, model in [("baseline", DummyClassifier(strategy="most_frequent")),
                    ("logreg", LogisticRegression(C=100))]:
    model.fit(X_train, y_train)
    acc = accuracy_score(y_val, model.predict(X_val))
    ap = average_precision_score(y_val, model.predict_proba(X_val)[:, 1])
    print(f"{name:9s} accuracy={acc:.3f}  PR-AUC={ap:.3f}")`}
          output={`baseline  accuracy=0.900  PR-AUC=0.100
logreg    accuracy=0.937  PR-AUC=0.746`}
        />
        <p>
          The model gains under 4 points of accuracy over “always negative”. But PR-AUC jumps from 0.10 to 0.75. A rule that gives everyone the
          same score earns a PR-AUC equal to the share of positives, here 0.10. When positives are rare, this second number is the one to watch.
        </p>
      </Section>

      <Section id="workflow" title="The workflow, end to end" eyebrow="In practice">
        <p>
          Cooking has an order: decide the dish, buy, prepare, cook, taste, serve. A machine learning project has an order too. “How would you
          build a model for X?” is really a question about this order, and about the trap at each step.
        </p>
        <p>
          Press Play, and watch when the test set is locked. <strong>Leakage</strong> means that information the model should not have, such as
          test rows or future facts, slips into training.
        </p>
        <WorkflowStepper />
        <p>
          One tool prevents much of this leakage. A <strong>pipeline</strong> chains the preparation steps and the model into one object. During
          cross-validation, every step then learns only from the training part. The example predicts whether made-up students pass.
        </p>
        <ul>
          <li>
            <code>StandardScaler</code> puts numbers on a common scale. Tree models do not need it. It is here so that you can swap in a linear model later.
          </li>
          <li>
            <code>OneHotEncoder</code> turns a word such as a city into columns of 0s and 1s.
          </li>
          <li>
            <code>HistGradientBoostingClassifier</code> is a model built from many small decision trees.
          </li>
          <li>
            <code>GridSearchCV</code> tries every listed setting with 5-part cross-validation.
          </li>
        </ul>
        <CodeBlock
          title="The skeleton of a leak-free project"
          code={`import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# made-up students: did they pass?
rng = np.random.default_rng(0)
X = pd.DataFrame({"hours": rng.uniform(0, 6, 500),
                  "city": rng.choice(["Pune", "Delhi", "Kochi"], 500)})
y = (X["hours"] + rng.normal(0, 1, 500) > 3).astype(int)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42)

pre = ColumnTransformer([
    ("num", StandardScaler(), ["hours"]),
    ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), ["city"]),
])
pipe = Pipeline([("pre", pre),
                 ("model", HistGradientBoostingClassifier(random_state=0))])

search = GridSearchCV(pipe, {"model__learning_rate": [0.03, 0.1],
                             "model__max_depth": [3, None]},
                      cv=5, scoring="average_precision")
search.fit(X_train, y_train)          # each CV fold fits its own scaler
print(round(search.score(X_test, y_test), 3))  # touch the test set once`}
          output={`0.955`}
          highlightLines={[27, 28]}
        />
        <Callout kind="tip">
          <p>
            In a design interview, spend the first minutes on the framing: what you predict, where the labels come from, how you split, and which
            score you report. “I would split by time and compare against last week&apos;s value” shows more experience than naming a fancy model.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is the generalization gap?", back: "Test error − training error. A large gap points to overfitting. A small gap with high errors points to underfitting." },
            { front: "Train, validation, test: what is each for?", back: "Train: the model learns from it.\nValidation: you choose models and settings.\nTest: used once, for the final report." },
            { front: "Standard error of an accuracy p measured on n examples?", back: "√(p(1 − p) ÷ n), for independent examples.\np = 0.9, n = 1,000 gives about 0.95 points." },
            { front: "Why is training score not enough to judge a model?", back: "The model was adjusted to do well on exactly those rows. It may have memorised them. Only unseen rows show how it does on new data." },
            { front: "Why open the test set only once?", back: "If you make choices using its score, you fit your choices to its luck. The score turns too hopeful: it is now a validation set." },
            { front: "Is a random split always safe?", back: "No. With time order, split by time. With many rows per person, keep each person on one side." },
            { front: "Is 99% accuracy good?", back: "You cannot tell without a baseline. If 99% of cases are one class, always guessing that class also scores 99%." },
            { front: "20/20 on practised questions, 8/20 on new ones. Gap, and name?", back: "100% − 40% = 60 points. This is overfitting: memorising instead of learning the method." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "Your first real model: learn from examples, score the misses." },
            { href: "/machine-learning/bias-variance", title: "Bias and variance", why: "Why test error makes a U shape as models get more flexible." },
            { href: "/machine-learning/cross-validation", title: "Cross-validation", why: "Every part of the data takes a turn as the mock test." },
            { href: "/machine-learning/classification-metrics", title: "Classification metrics", why: "Precision, recall and PR-AUC for rare classes, in detail." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Frame first", body: "Classification, regression, ranking, clustering or reinforcement? The type decides the loss, the score, the split and the kind of model." },
            { title: "Three sets, three jobs", body: "Train teaches the model. Validation chooses models and settings. Test is opened once for the final number." },
            { title: "Split like real use", body: "Independent rows: shuffle, and stratify the classes. Forecasting: split by time. Repeated people: split by group." },
            { title: "Generalization gap", body: "Test error minus training error. Large: overfitting (more data, regularize). Small but both high: underfitting (more flexibility, features)." },
            { title: "No free lunch", body: "No model is best everywhere. A model wins when its assumptions fit the data, so try a few kinds." },
            { title: "Baseline first", body: "Majority class, average, last value. If you cannot clearly beat it, the model is adding nothing useful." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between a validation set and a test set?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> validation is the mock test you may take many times. The test set is the final exam you take once.
                </p>
                <p>
                  Both are held out from training. The validation set is used again and again to make decisions: model choice, hyperparameters, early
                  stopping, feature selection. Because decisions are tuned against it, its score becomes too hopeful. The test set is used once,
                  after every decision is frozen, so its score is an unbiased estimate of performance on new data. With little data,
                  cross-validation replaces the single validation set.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Explain supervised, unsupervised and reinforcement learning with one example each.",
            a: (
              <p>
                Supervised: learn from examples that come with answers, such as predicting house prices (regression) or spam vs not spam
                (classification). Unsupervised: no answers, find structure, such as grouping customers or spotting unusual payments. Reinforcement:
                an agent acts and gets rewards, such as choosing which ad to show to get more clicks, or learning to play a game.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your fraud model has 99.2% accuracy. Is that good?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> you cannot say until you compare it with a rule that never raises an alarm.
                </p>
                <p>
                  If 99% of payments are honest, answering “honest” every time scores 99%. So 99.2% may mean that the model catches almost no fraud.
                  Report precision, recall and PR-AUC for the fraud class. Show the confusion matrix (counts of caught, missed and false alarms) at
                  the threshold you will use, meaning the probability above which you raise an alarm. If you can, add the money saved and lost.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How would you split data for a model that forecasts next week's sales per store?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> by time, never at random. Train on the past, check on what came after.
                </p>
                <p>
                  Train on weeks up to T, validate on the weeks after, and test on the most recent period. For tuning, use rolling-origin
                  (forward-chaining) validation, such as <code>TimeSeriesSplit</code>: the training window ends later each round, and you predict the
                  next block. Leave a gap if features built from past sales could reach across the boundary. If the model must work for new stores,
                  also hold out whole stores. Compare against a seasonal-naive baseline (the same week last year) or last week&apos;s sales.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How big should the test set be?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> big enough that luck moves the score much less than the differences you care about.
                </p>
                <p>
                  For an accuracy p on n independent examples, the standard error (the typical wobble of the score) is{" "}
                  <Tex>{String.raw`\sqrt{p(1-p)/n}`}</Tex>. At p = 0.9 and n = 1,000 it is about 0.95 points, so a 95% confidence interval (the likely range) is
                  roughly ±1.9 points. To tell apart models that differ by 1 point, you need several thousand test examples, or a paired comparison
                  on the same examples. With rare positives, what matters is the number of positives, not the total number of rows.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "State the no free lunch theorem. What does it mean for practice?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no method is best for every problem, so test a few on yours.
                </p>
                <p>
                  Averaged uniformly over all possible target functions (all possible true rules), every learning algorithm has the same expected
                  error on points outside the training set. Real problems are not picked uniformly at random. They have structure: smoothness (close
                  inputs give close answers), sparsity (few features matter), locality, or hierarchy. An algorithm wins when its inductive bias
                  matches that structure. So try a few model families, prefer assumptions you can defend, and let validation, not reputation, pick
                  the winner.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Offline, the model looked great. In production it underperforms. What could have happened?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the offline test did not look like real use, or the world changed. Check from data to live service:
                </p>
                <ul>
                  <li>Leakage: features that contain the answer or the future, or preparation steps fitted on all data before splitting.</li>
                  <li>Wrong split: a random split on time-ordered or grouped data, so the test set looked far more like training than real use does.</li>
                  <li>Train/serve skew: features computed differently in the live system (different code, missing values, old cached values).</li>
                  <li>Distribution shift: new users, seasons, a changed product, or the model&apos;s own decisions changing how people behave.</li>
                  <li>Overfitting to the test set through many rounds of tuning on it.</li>
                </ul>
                <p>To find the cause, record the live features and predictions and compare them with those from training.</p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
