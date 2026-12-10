import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import Link from "next/link";
import { Tex } from "@/components/math/tex";
import { FlexibilityLab, NoFreeLunchArena, ProblemSorter, SplitAnimator, WorkflowStepper } from "./widgets/ml-foundations";

export default function MlFoundations() {
  return (
    <>
      <Lead>
        <p>
          Most ML interviews open with framing, not algorithms: what kind of problem is this, how would you split the data, and how do you know the
          model will work on data it has never seen? Get these wrong and no model can save you. By the end you&apos;ll be able to classify a problem,
          design a leak-free split, read a train-vs-test error curve, and walk an interviewer through the whole workflow.
        </p>
      </Lead>

      <Section id="problem-types" title="What kind of problem is it?" eyebrow="Basics">
        <p>
          Machine learning means learning a mapping from data instead of writing it by hand. The first question is what feedback the data gives you:
        </p>
        <ul>
          <li>
            <strong>Supervised learning</strong>: every example comes with the answer (a label). Learn <Tex>{String.raw`f: x \mapsto y`}</Tex> from
            pairs <Tex>{String.raw`(x_i, y_i)`}</Tex>. <em>Classification</em> predicts a discrete label, <em>regression</em> a number, and{" "}
            <em>ranking</em> an order of items.
          </li>
          <li>
            <strong>Unsupervised learning</strong>: no labels. Find structure: clusters, low-dimensional representations, or unusual points (anomaly
            detection).
          </li>
          <li>
            <strong>Reinforcement learning</strong>: an agent takes actions and receives rewards, often delayed. Nobody tells it the right action; it
            has to explore.
          </li>
        </ul>
        <p>
          A fourth label you&apos;ll hear is <strong>self-supervised</strong> learning: the labels are carved out of the data itself, like predicting
          the next word of a sentence. That is how large language models are pre-trained.
        </p>
        <ProblemSorter />
        <CompareTable
          head={["Problem", "Target", "Typical loss", "Typical metric", "Example"]}
          rows={[
            ["Classification", "Discrete label", "Cross-entropy (log loss)", "Precision/recall, F1, ROC-AUC", "Spam vs not spam"],
            ["Regression", "Real number", "Squared or absolute error", "RMSE, MAE, R²", "House price"],
            ["Ranking", "Order of items per query/user", "Pairwise or listwise loss", "NDCG@k, MAP, recall@k", "Search results"],
            ["Clustering", "None", "Within-cluster distance, likelihood", "Silhouette, downstream usefulness", "Customer segments"],
            ["Reinforcement", "Reward signal", "Negative expected return", "Cumulative reward, regret", "Game playing, bandits"],
          ]}
        />
      </Section>

      <Section id="splits" title="Train, validation and test sets" eyebrow="Basics">
        <p>
          What we care about is the <strong>expected error on new data</strong> drawn from the same distribution, not the error on data we trained
          on. We can&apos;t compute it, so we estimate it on held-out examples:
        </p>
        <Formula
          label="True risk vs training error"
          tex={String.raw`R(f) = \mathbb{E}_{(x,y)\sim \mathcal D}\big[L(y, f(x))\big] \qquad \hat R_{\text{train}}(f) = \frac{1}{n}\sum_{i=1}^{n} L\big(y_i, f(x_i)\big)`}
          where={[
            [String.raw`\mathcal D`, "the (unknown) distribution data comes from"],
            [String.raw`L`, "loss for one prediction, e.g. squared error"],
            [String.raw`R(f)`, "what we want: average loss on future data"],
            [String.raw`\hat R_{\text{train}}`, "what we can see: average loss on training data"],
          ]}
        >
          Training error is biased downward because the model was chosen to make it small. An average over data the model never touched is an
          unbiased estimate of R(f), which is the whole point of holding data out.
        </Formula>
        <p>
          The three sets have three jobs. The <strong>training set</strong> fits parameters. The <strong>validation set</strong> chooses between
          models and hyperparameters. The <strong>test set</strong> is opened once, at the end, to report how the final choice will perform. Common
          splits are 60/20/20 for medium data and 98/1/1 for millions of rows; with small data, replace the fixed validation set by
          cross-validation.
        </p>
        <SplitAnimator />
        <Callout kind="pitfall">
          <p>
            A random split is only right when rows are independent. If the data has <strong>time order</strong>, split by time (train on the past,
            test on the future). If several rows belong to the same <strong>user, patient or session</strong>, keep each group entirely on one side,
            or the model is graded on people it has already seen.
          </p>
        </Callout>
        <CodeBlock
          title="A stratified 60/20/20 split in scikit-learn"
          code={`from sklearn.model_selection import train_test_split

# 1) carve off the test set first, keeping the class ratio
X_tmp, X_test, y_tmp, y_test = train_test_split(
    X, y, test_size=0.20, stratify=y, random_state=42)

# 2) split the rest into train / validation (0.25 * 0.8 = 0.2)
X_train, X_val, y_train, y_val = train_test_split(
    X_tmp, y_tmp, test_size=0.25, stratify=y_tmp, random_state=42)

# grouped data: GroupShuffleSplit / GroupKFold(groups=user_id)
# time-ordered data: split on a date, or TimeSeriesSplit`}
          highlightLines={[5]}
        />
        <QuickCheck
          question="You try 50 hyperparameter settings and keep the one with the best test-set accuracy: 91%. Is 91% a fair estimate of production accuracy?"
          options={[
            "Yes: the test set was never used for training",
            "No: choosing the best of 50 on the test set makes 91% optimistic",
            "Yes, as long as the split was stratified",
            "No, but only because 50 is too few settings",
          ]}
          answer={1}
          explanation={
            <>
              Selecting the maximum of 50 noisy scores picks up lucky noise, so the winning score is biased upward. The test set has become a
              validation set. Tune on validation data (or with cross-validation) and keep a separate, untouched test set for the final number.
            </>
          }
        />
      </Section>

      <Section id="generalization" title="Generalization: the only score that counts" eyebrow="Core">
        <p>
          A model <strong>underfits</strong> when it is too rigid to capture the signal (high error everywhere) and <strong>overfits</strong> when it
          is flexible enough to memorize noise (low training error, high test error). The difference is the generalization gap:
        </p>
        <Formula
          label="Generalization gap"
          tex={String.raw`\text{gap}(f) = R_{\text{test}}(f) - \hat R_{\text{train}}(f)`}
        >
          A small gap with high errors means underfitting: add flexibility or features. A large gap means overfitting: get more data, regularize, or
          simplify. No model can push test error below the irreducible noise in the labels.
        </Formula>
        <FlexibilityLab />
        <p>
          Notice two things. Training error never goes up as degree increases: a degree-6 polynomial can always mimic a degree-5 one by setting the
          top coefficient to zero. Test error is U-shaped: first it falls (less bias), then it rises (more variance). The{" "}
          <Link href="/machine-learning/bias-variance">bias–variance lesson</Link> takes this curve apart.
        </p>
        <QuickCheck
          question="Training error is 1% and validation error is 24%. Which change is most likely to help?"
          options={["A bigger, more flexible model", "Train for more epochs", "More training data or stronger regularization", "Remove the validation set and train on it too"]}
          answer={2}
          explanation={
            <>
              A huge gap between train and validation error is the signature of overfitting (high variance). More data, regularization, a simpler
              model, or early stopping shrink the gap. A bigger model or longer training would make it worse.
            </>
          }
        />
      </Section>

      <Section id="no-free-lunch" title="No free lunch, and why baselines come first" eyebrow="Core">
        <p>
          The <strong>no free lunch theorem</strong> (Wolpert, 1996) says that averaged over <em>all</em> possible problems, every learning
          algorithm has the same expected performance on unseen data. A model only wins because its assumptions, its{" "}
          <strong>inductive bias</strong>, match the problem at hand: linear models assume a linear boundary, k-NN assumes nearby points share labels,
          trees assume axis-aligned splits, CNNs assume local translation-invariant patterns.
        </p>
        <NoFreeLunchArena />
        <SubHeading>Baselines</SubHeading>
        <p>
          Before any real model, compute what a trivial rule scores. It is your sanity check and the bar to clear. Typical baselines: the majority
          class (classification), the training mean or median (regression), the last observed value or same-day-last-week (forecasting), and a
          one-line business heuristic.
        </p>
        <CodeBlock
          title="Always print the baseline next to your model"
          code={`from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, average_precision_score

for name, model in [("baseline", DummyClassifier(strategy="most_frequent")),
                    ("logreg", LogisticRegression(C=100))]:
    model.fit(X_train, y_train)
    acc = accuracy_score(y_val, model.predict(X_val))
    ap = average_precision_score(y_val, model.predict_proba(X_val)[:, 1])
    print(f"{name:9s} accuracy={acc:.3f}  PR-AUC={ap:.3f}")`}
          output={`baseline  accuracy=0.900  PR-AUC=0.100
logreg    accuracy=0.931  PR-AUC=0.737`}
        />
        <p>
          These are the numbers for the rare-positives dataset above (120 training rows, 1,000 held-out rows): 3 points of accuracy over
          &quot;always negative&quot;, but PR-AUC jumps from 0.10 (the positive rate, which is what a constant score earns) to 0.74. When positives
          are rare, that second number is the one that matters.
        </p>
      </Section>

      <Section id="workflow" title="The workflow, end to end" eyebrow="In practice">
        <p>
          &quot;How would you build a model for X?&quot; is really a question about process. Walk through these steps in order and name the trap at
          each one.
        </p>
        <WorkflowStepper />
        <CodeBlock
          title="The skeleton of a leak-free project"
          code={`from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.model_selection import GridSearchCV

pre = ColumnTransformer([
    ("num", StandardScaler(), num_cols),
    ("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols),
])
pipe = Pipeline([("pre", pre), ("model", HistGradientBoostingClassifier())])

search = GridSearchCV(pipe, {"model__learning_rate": [0.03, 0.1],
                             "model__max_depth": [3, None]},
                      cv=5, scoring="average_precision")
search.fit(X_train, y_train)          # all fitting happens inside CV folds
print(search.score(X_test, y_test))   # touch the test set once`}
          highlightLines={[16, 17]}
        />
        <Callout kind="tip">
          <p>
            In a design interview, spend the first minutes on framing: the target, how labels are obtained, the split strategy and the metric. Saying
            &quot;I would split by time and compare against a seasonal-naive baseline&quot; signals more experience than naming a fancy model.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Frame first", body: "Classification, regression, ranking, clustering or RL decides the loss, metric, validation and model family." },
            { title: "Three sets, three jobs", body: "Train fits parameters, validation picks models and hyperparameters, test is opened once for the final estimate." },
            { title: "Split like production", body: "Shuffle i.i.d. data, stratify classes, split by time for forecasting and by group for repeated entities." },
            { title: "Generalization gap", body: "Test minus train error. Large gap: overfitting (more data, regularize). Both high: underfitting (more capacity, features)." },
            { title: "No free lunch", body: "No model is best everywhere. Wins come from assumptions that match the data; try a few model families." },
            { title: "Baseline first", body: "Majority class, mean, last value. If you can't beat it clearly, the model isn't learning anything useful." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between a validation set and a test set?",
            a: (
              <p>
                Both are held out from training. The validation set is used repeatedly to make decisions: model choice, hyperparameters, early
                stopping, feature selection. Because decisions are optimized against it, its score becomes optimistic. The test set is used once, after
                every decision is frozen, so its score is an unbiased estimate of performance on new data. With small data, cross-validation replaces
                the single validation set.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Explain supervised, unsupervised and reinforcement learning with one example each.",
            a: (
              <p>
                Supervised: learn from labeled pairs, e.g. predict house prices from features (regression) or spam vs not spam (classification).
                Unsupervised: no labels, find structure, e.g. cluster customers into segments or detect anomalous transactions. Reinforcement: an agent
                acts and gets rewards, e.g. a bandit choosing which ad to show to maximize clicks, or a policy learning to play a game.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your fraud model has 99.2% accuracy. Is that good?",
            a: (
              <p>
                Unknown until you compare it with the baseline. If 99% of transactions are legitimate, predicting &quot;legit&quot; for everything
                scores 99%, so 99.2% may mean the model catches almost no fraud. Report precision, recall and PR-AUC for the fraud class, the confusion
                matrix at the operating threshold, and ideally the dollar value of caught vs missed fraud.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you split data for a model that forecasts next week's sales per store?",
            a: (
              <p>
                By time, never randomly: train on weeks up to T, validate on the weeks after, and test on the most recent period. For tuning, use
                rolling-origin (forward-chaining) validation such as <code>TimeSeriesSplit</code>, possibly with a gap so lagged features can&apos;t
                straddle the boundary. If the model must generalize to new stores, also hold out entire stores. Compare against a seasonal-naive
                baseline (same week last year or last week&apos;s sales).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How big should the test set be?",
            a: (
              <p>
                Big enough that the metric&apos;s sampling error is small compared with the differences you care about. For accuracy p on n
                independent examples the standard error is <Tex>{String.raw`\sqrt{p(1-p)/n}`}</Tex>: at p = 0.9 and n = 1,000 that is about 0.95
                points, so a 95% interval is roughly ±1.9 points. To tell apart models that differ by 1 point you need several thousand test examples
                (or a paired comparison on the same examples). With rare positives, what matters is the number of positives, not total rows.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "State the no free lunch theorem. What does it mean for practice?",
            a: (
              <p>
                Averaged uniformly over all possible target functions, every learning algorithm has the same expected off-training-set error, so no
                algorithm is universally best. In practice real problems are not uniformly random: they have smoothness, sparsity, locality or
                hierarchy. An algorithm wins when its inductive bias matches that structure. Consequences: try a few model families, prefer models
                whose assumptions you can justify, and let validation, not reputation, pick the winner.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Offline, the model looked great. In production it underperforms. What could have happened?",
            a: (
              <>
                <p>Work through the pipeline from data to serving:</p>
                <ul>
                  <li>Leakage: features that encode the label or the future, or preprocessing fit on all data before splitting.</li>
                  <li>Wrong split: random split on time-ordered or grouped data, so the test set resembled training far more than production does.</li>
                  <li>Train/serve skew: features computed differently online (different code, missing values, stale caches).</li>
                  <li>Distribution shift: new users, seasonality, a changed product, or the model&apos;s own feedback loop changing behavior.</li>
                  <li>Overfitting to the test set through many rounds of tuning on it.</li>
                </ul>
                <p>Diagnose by logging production features and predictions and comparing their distributions with training.</p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
