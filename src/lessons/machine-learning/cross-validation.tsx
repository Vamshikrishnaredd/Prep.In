import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CVVariants, KFoldRotation, LeakageDemo, NestedCV } from "./widgets/cross-validation";

export default function Lesson() {
  return (
    <>
      <Lead>
        One train/test split gives you one number, and that number depends on which rows happened to land where. Cross-validation reuses the data: it
        rotates the held-out piece, trains k times, and averages. The second half of the story is leakage, the many quiet ways information from the
        validation rows slips into training and makes your score a lie.
      </Lead>

      <Section id="roles" title="Train, validation, test: three jobs" eyebrow="Basics">
        <p>
          Training data fits the parameters. Validation data is what you look at while making choices: which model, which hyperparameters, which features.
          Test data is touched once, at the very end, to report how the final choice will do on new data. Each time you peek at a score and change
          something, a little of that data stops being a fair judge.
        </p>
        <p>
          Cross-validation replaces the single validation set with k of them, so every row gets to be validation exactly once. Step through the rotation
          below and watch the score move from fold to fold.
        </p>
        <KFoldRotation />
        <Formula
          tex={String.raw`\widehat{\text{CV}} = \frac{1}{k}\sum_{j=1}^{k} \text{score}_j \qquad \text{spread} = \sqrt{\frac{1}{k}\sum_{j=1}^{k}\left(\text{score}_j-\widehat{\text{CV}}\right)^2}`}
          label="The CV estimate"
          where={[
            [String.raw`\text{score}_j`, "metric on fold j, from a model trained on the other k-1 folds"],
            [String.raw`k`, "number of folds"],
          ]}
        />
      </Section>

      <Section id="choosing-k" title="Choosing k and trusting the number" eyebrow="Core">
        <p>
          Each model trains on a fraction <Tex>{String.raw`(k-1)/k`}</Tex> of the data. Small k (2 or 3) trains on much less data than your final model will see,
          so the estimate is pessimistic. Large k trains on nearly everything, so bias is low, but the k models are almost identical and their errors are
          highly correlated, and the cost grows linearly in k. Leave-one-out is the extreme case with k = n.
        </p>
        <p>Drag k to 15 in the figure above and watch each fold shrink to two points: the per-fold scores jump in coarse steps and the spread widens.</p>
        <CompareTable
          head={["k", "Training size", "Bias of estimate", "Cost", "Typical use"]}
          rows={[
            ["2 to 3", "50 to 67%", "pessimistic", "cheap", "huge models, quick sanity check"],
            ["5 or 10", "80 to 90%", "small", "moderate", "the default"],
            ["n (LOO)", "n - 1 rows", "lowest", "n fits", "tiny datasets, models with closed-form LOO"],
          ]}
          caption="Folds trade bias against cost; 5 or 10 is the usual compromise."
        />
        <Callout kind="pitfall" title="The std is not a standard error">
          The k fold scores share training data, so they are not independent. Dividing their std by <Tex>{String.raw`\sqrt{k}`}</Tex> understates the real
          uncertainty. Treat the spread as a rough guide, and repeat CV with different shuffles (RepeatedKFold) if a decision hinges on a small gap.
        </Callout>
        <QuickCheck
          question="You go from 5-fold to 20-fold CV on the same data. What most likely happens?"
          options={[
            "The estimate becomes less pessimistic, but the run takes about 4 times longer",
            "The estimate becomes more pessimistic and the run is faster",
            "The estimate is unchanged because the data is the same",
            "The folds become independent so the std shrinks by sqrt(4)",
          ]}
          answer={0}
          explanation="Each model trains on 95% instead of 80% of the rows, so the pessimism shrinks, and you fit 20 models instead of 5. The folds still share most of their training data, so they are not independent."
        />
      </Section>

      <Section id="variants" title="Splitters that respect the data" eyebrow="Core">
        <p>
          Shuffled k-fold assumes rows are interchangeable. They often are not. Rare classes need stratification, repeated users need grouping, and anything
          with a time order needs a split that never trains on the future. Switch splitters and compare the red readouts.
        </p>
        <CVVariants />
        <Callout kind="intuition" title="Ask: how will the model be used?">
          Pick the splitter that mimics deployment. If the model will score brand-new users, validation users must be unseen (group). If it predicts next
          week, validation must come after training (time). A random split that is easier than reality gives a score that will not survive launch.
        </Callout>
      </Section>

      <Section id="leakage" title="Data leakage: when the validation set whispers to the model" eyebrow="Core">
        <p>
          Leakage means information from outside the training fold shapes the model. Obvious cases: a feature that is a disguised label, or duplicates across
          folds. The sneaky case is preprocessing. Anything that learns from data (a scaler, an imputer, a PCA, a feature selector, a target encoder) must be
          fit on the training fold only, then applied to the validation fold.
        </p>
        <p>
          The demo uses features and labels that are pure coin flips. Selecting the features that correlate best with the label, then running CV, scores far
          above 50%. Selecting inside each fold scores about 50%, which is the truth.
        </p>
        <LeakageDemo />
        <Callout kind="pitfall" title="Mild leaks still add up">
          Fitting a StandardScaler on all rows leaks only a mean and a std, so the damage is usually small. Feature selection, target encoding, and tuning on
          the test set leak the labels, and the damage can be huge when there are many candidate features and few rows.
        </Callout>
        <QuickCheck
          question="You drop columns with low correlation to y using the full dataset, then run 10-fold CV on the remaining columns. What is wrong?"
          options={[
            "Nothing, feature selection is not a model so it cannot leak",
            "The selection used the validation labels, so the CV score is optimistic",
            "10 folds are too few for feature selection",
            "Correlation is the wrong criterion, any other criterion would be safe",
          ]}
          answer={1}
          explanation="Any step that looks at y must be refit inside each training fold. Otherwise the validation rows helped choose the features, and the score is inflated even though no model ever saw those rows directly."
        />
      </Section>

      <Section id="pipelines" title="Pipelines and nested CV" eyebrow="Advanced">
        <p>
          A scikit-learn <code>Pipeline</code> bundles preprocessing and the model so that <code>cross_val_score</code> refits every step on each training
          fold. That is the standard cure for preprocessing leakage.
        </p>
        <CodeBlock
          lang="python"
          title="Leak-free CV and tuning"
          code={`from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import (StratifiedKFold, GridSearchCV,
                                     cross_val_score)

pipe = Pipeline([
    ("scale", StandardScaler()),
    ("select", SelectKBest(f_classif, k=10)),
    ("clf", LogisticRegression(max_iter=1000)),
])

inner = StratifiedKFold(5, shuffle=True, random_state=0)
outer = StratifiedKFold(5, shuffle=True, random_state=1)

# inner loop: tune C and the number of features
search = GridSearchCV(
    pipe,
    {"clf__C": [0.01, 0.1, 1, 10], "select__k": [5, 10, 20]},
    cv=inner, scoring="roc_auc",
)

# outer loop: honest score of the whole "tune then fit" procedure
scores = cross_val_score(search, X, y, cv=outer, scoring="roc_auc")
print(scores.mean(), scores.std())`}
        />
        <p>
          A <code>GridSearchCV</code> score is the best of many tries, so it is biased upward: you picked the winner using those same folds. Nested CV fixes
          this. The inner loop chooses hyperparameters using only the outer training rows; the outer loop scores that whole procedure on rows the tuning never
          saw. Pick an outer fold and inspect what each loop sees.
        </p>
        <NestedCV />
        <Callout kind="tip" title="Which model do you ship?">
          Nested CV estimates how well the tuning procedure performs. It does not give a final model. To ship, run GridSearchCV once on all the training data,
          refit the winner, and use the nested score as your honest performance claim.
        </Callout>
        <Formula
          tex={String.raw`\text{train} \;\xrightarrow{\text{CV for choices}}\; \text{pick model} \;\xrightarrow{\text{refit}}\; \text{final model} \;\xrightarrow{\text{once}}\; \text{test score}`}
          label="The only safe order of operations"
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "CV score = mean of k folds", body: "Each row validates once. Report mean and spread, and remember the folds share training data, so the spread understates uncertainty." },
            { title: "Larger k, less bias, more cost", body: "k = 5 or 10 is the default. Small k is pessimistic; leave-one-out is nearly unbiased but expensive and high variance on some models." },
            { title: "Match the splitter to deployment", body: "Stratified for imbalance, group for repeated entities, time-series split for ordered data. Never shuffle time." },
            { title: "Fit everything inside the fold", body: "Scalers, imputers, selectors and encoders belong in a Pipeline so each training fold fits its own copy." },
            { title: "Tune inside, test once", body: "A tuned CV score is optimistic. Use nested CV to evaluate the procedure, and keep a final untouched test set for the shipped model." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "Why use k-fold CV instead of a single train/validation split?", a: "A single split gives one noisy estimate that depends on which rows landed in validation, and it wastes data that never trains the model. k-fold uses every row for both training and validation across the rotation and averages k estimates, giving a more stable number and a sense of the spread." },
          { level: "Easy", q: "When would you use stratified k-fold?", a: "For classification with imbalanced or rare classes. It keeps the class proportions about the same in every fold, so no fold ends up with zero positives and per-fold metrics such as recall or AUC are defined and comparable." },
          { level: "Medium", q: "How does the choice of k affect bias and variance of the CV estimate?", a: "Small k trains on less data than the final model will use, so the estimate is pessimistic (higher bias). Large k trains on almost all the data, so bias drops, but the k training sets overlap heavily, so the fold errors are strongly correlated and the estimate can have higher variance for unstable models. 5 or 10 is the usual compromise, and cost grows linearly with k." },
          { level: "Medium", q: "Customers each have many rows. How should you cross-validate?", a: "Use GroupKFold with customer id as the group. Otherwise the same customer appears in both training and validation, the model can recognize individuals, and the score overstates performance on new customers. The splitter should mirror how the model is used in production." },
          { level: "Medium", q: "Why is time-series data cross-validated differently, and how?", a: "Shuffled folds let the model train on the future and predict the past, which breaks causality and leaks trends. Use an expanding or rolling window: train on everything before a cutoff and validate on the block right after it (TimeSeriesSplit), optionally with a gap to avoid leakage from lagged features." },
          { level: "Hard", q: "You tuned hyperparameters with GridSearchCV and report its best_score_. What is wrong, and what is the fix?", a: "best_score_ is the maximum over many candidates evaluated on the same folds, so it is optimistically biased: you selected the winner partly by its luck on those folds. Use nested CV (inner loop tunes, outer loop scores the whole procedure) or hold out a test set that was never used for tuning. Then refit on all training data to produce the final model." },
        ]}
      />
    </>
  );
}
