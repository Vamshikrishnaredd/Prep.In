import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AveragingLab, BootstrapLab, ForestLab, ImportanceLab } from "./widgets/random-forests";

export default function RandomForests() {
  return (
    <>
      <Lead>
        <p>
          A fully grown decision tree has low bias and very high variance. Bagging trains many trees on bootstrap resamples and averages them;
          random forests also restrict each split to a random subset of features so the trees make different mistakes. The result is one of the
          most reliable off-the-shelf models in ML. Interviewers want the mechanics (bootstrap, out-of-bag error, max_features), the reason it works
          (the variance of a correlated average), and the traps in its feature importances.
        </p>
      </Lead>

      <Section id="bagging" title="Bootstrap aggregating (bagging)" eyebrow="Basics">
        <p>
          Bagging is three lines of pseudocode: draw B bootstrap samples of the training set, fit one deep tree on each, and predict by majority vote
          (classification) or by averaging (regression). A bootstrap sample has the same size n as the data but is drawn <em>with replacement</em>,
          so it contains duplicates and misses some rows entirely.
        </p>
        <Formula
          label="Chance a given row is left out of a bootstrap sample"
          tex={String.raw`P(\text{row } i \text{ never drawn}) = \left(1 - \tfrac{1}{n}\right)^{n} \;\xrightarrow{\;n\to\infty\;}\; e^{-1} \approx 0.368`}
        >
          Each of the n draws misses row i with probability 1 − 1/n, independently. So each tree sees about 63.2% of the distinct rows; the other
          36.8% are its <strong>out-of-bag (OOB)</strong> rows, a free validation set for that tree.
        </Formula>
        <BootstrapLab />
        <QuickCheck
          question="You bootstrap a dataset of 1,000,000 rows. Roughly how many distinct rows end up in the sample?"
          options={["About 1,000,000: every row appears once", "About 632,000", "About 500,000", "About 368,000"]}
          answer={1}
          explanation={
            <>
              Each row is missed with probability (1 − 1/n)ⁿ ≈ 1/e ≈ 0.368, so about 63.2% of rows (≈ 632,000) appear at least once. The sample still
              has 1,000,000 entries; the difference is made up of duplicates.
            </>
          }
        />
      </Section>

      <Section id="why-it-works" title="Why averaging reduces variance" eyebrow="Core">
        <p>
          Think of each tree&apos;s prediction at a fixed test point as a random variable (random because of its bootstrap sample and random
          feature choices) with variance <Tex>{String.raw`\sigma^2`}</Tex>, and any two trees as correlated with coefficient ρ. The average of B such
          trees has variance:
        </p>
        <Formula
          label="Variance of an average of correlated predictors"
          tex={String.raw`\operatorname{Var}\!\left(\frac{1}{B}\sum_{b=1}^{B} T_b(x)\right) = \rho\,\sigma^2 + \frac{1-\rho}{B}\,\sigma^2`}
          where={[
            [String.raw`\sigma^2`, "variance of one tree's prediction"],
            [String.raw`\rho`, "correlation between two trees' predictions"],
            [String.raw`B`, "number of trees"],
          ]}
        >
          The second term vanishes as B grows, which is why more trees never hurt. The first term is a floor set by how similar the trees are. The
          expected value (the bias) of the average equals that of one tree, so bagging reduces variance, not bias: it works best on low-bias,
          high-variance learners like deep trees.
        </Formula>
        <AveragingLab />
      </Section>

      <Section id="random-forest" title="Random forests: decorrelate the trees" eyebrow="Core">
        <p>
          Bagged trees are highly correlated: if one feature is very strong, almost every tree splits on it at the root and the trees look alike.
          Breiman&apos;s fix: at <strong>every split</strong>, only consider a random subset of <Tex>m</Tex> of the <Tex>p</Tex> features (
          <code>max_features</code>). Strong features are sometimes unavailable, other features get a chance, and the trees disagree more. Each tree
          gets a bit worse; the average gets better because ρ drops.
        </p>
        <ForestLab />
        <SubHeading>Out-of-bag error</SubHeading>
        <p>
          For every training row, collect the votes of only the trees that did <em>not</em> see it (about a third of them) and compare the majority
          with the true label. The OOB error is a nearly unbiased estimate of test error that costs nothing extra: no hold-out set, no
          cross-validation loop. It tends to be slightly pessimistic for small forests, since each row is judged by only about B/3 trees.
        </p>
        <QuickCheck
          question="You raise n_estimators from 100 to 2,000 on a random forest. What happens to test error?"
          options={[
            "It rises: more trees means more capacity and overfitting",
            "It typically levels off and stays flat; you mostly pay in compute",
            "It keeps falling toward zero",
            "It oscillates because each tree is random",
          ]}
          answer={1}
          explanation={
            <>
              Adding trees only shrinks the (1 − ρ)σ²/B term, so the error converges to a limit instead of rising. Overfitting in a forest comes
              from the individual trees (and noisy labels), controlled by max_features, min_samples_leaf or max_depth, not from the number of
              trees.
            </>
          }
        />
        <CompareTable
          head={["Hyperparameter", "Effect", "Typical setting"]}
          rows={[
            ["n_estimators", "More trees → lower variance, plateaus; cost grows linearly", "200–1000; check the OOB curve has flattened"],
            ["max_features", "Smaller → less correlated, individually weaker trees", "√p (classification); p/3 to p (regression)"],
            ["max_depth / min_samples_leaf", "Limits each tree; helps with noisy labels", "Fully grown trees are the default and often fine"],
            ["max_samples", "Bootstrap size per tree; smaller = faster, more diverse", "Full n by default; 0.5–0.8 for big data"],
            ["class_weight", "Reweights classes inside each tree", "\"balanced_subsample\" for imbalanced data"],
          ]}
        />
      </Section>

      <Section id="importance" title="Feature importance and its traps" eyebrow="Advanced">
        <p>Forests come with two standard importance measures, and they answer different questions:</p>
        <Formula
          label="Mean decrease in impurity (MDI) and permutation importance"
          tex={String.raw`\text{MDI}(j) = \frac{1}{B}\sum_{b}\sum_{t \in T_b:\, v(t)=j} \frac{n_t}{n}\,\Delta I(t) \qquad \text{PI}(j) = \text{score}(X) - \text{score}(X^{(j)}_{\text{shuffled}})`}
          where={[
            [String.raw`v(t)`, "feature used at node t"],
            [String.raw`\Delta I(t)`, "impurity decrease of that split"],
            [String.raw`X^{(j)}_{\text{shuffled}}`, "data with column j randomly permuted"],
          ]}
        >
          MDI is computed from the training process for free. Permutation importance is computed on data you choose (ideally held-out) and measures
          how much the model actually relies on a feature for its predictions.
        </Formula>
        <ImportanceLab />
        <Callout kind="pitfall" title="Three traps interviewers probe">
          <ul>
            <li>
              <strong>High-cardinality bias.</strong> MDI is measured on training data, and a continuous or many-valued feature offers many split
              points, so deep trees find lucky splits in pure noise. Binary or low-cardinality features are under-credited.
            </li>
            <li>
              <strong>Correlated features share or hide credit.</strong> With a near-duplicate, MDI splits the credit between the twins, and
              permutation importance shrinks for both because the model can lean on the other copy. Permute correlated groups together, or cluster
              features first.
            </li>
            <li>
              <strong>Importance is not causation</strong>, and permutation on training data inherits the model&apos;s overfitting. Use held-out
              data, and SHAP values if you need per-prediction attributions.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section id="in-practice" title="In practice" eyebrow="In practice">
        <CodeBlock
          title="Random forest with OOB score and permutation importance"
          code={`from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance

rf = RandomForestClassifier(
    n_estimators=500,
    max_features="sqrt",        # m = sqrt(p) features tried at each split
    min_samples_leaf=1,
    oob_score=True,             # free validation estimate from out-of-bag rows
    n_jobs=-1,                  # trees are independent: train in parallel
    random_state=0,
).fit(X_train, y_train)

print(rf.oob_score_)                       # OOB accuracy
rf.feature_importances_                    # MDI: biased toward high-cardinality features
pi = permutation_importance(rf, X_valid, y_valid, n_repeats=10, random_state=0)
pi.importances_mean`}
          highlightLines={[6, 8, 15]}
        />
        <CompareTable
          head={["", "Single deep tree", "Bagging", "Random forest", "Gradient boosting"]}
          rows={[
            ["Trees built", "One", "Independently, in parallel", "Independently, in parallel", "Sequentially, each fixes the last"],
            ["Randomness", "None", "Bootstrap rows", "Bootstrap rows + random features per split", "Optional row/column subsampling"],
            ["Mainly reduces", "—", "Variance", "Variance (more, via lower ρ)", "Bias (and variance with shrinkage)"],
            ["Overfits with more trees?", "—", "No", "No", "Yes, without early stopping"],
            ["Tuning effort", "Medium", "Low", "Low", "Higher (learning rate, depth, rounds)"],
          ]}
        />
        <Callout kind="tip">
          <p>
            A random forest is the answer to &quot;give me a strong baseline on tabular data with almost no tuning&quot;. Mention that it needs no
            scaling, parallelizes trivially, gives an OOB estimate for free, and that gradient boosting usually wins once you invest in tuning.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Bagging", body: "B deep trees on bootstrap samples; vote or average. Reduces variance, not bias." },
            { title: "Bootstrap", body: "n draws with replacement; each row out-of-bag with probability (1 − 1/n)ⁿ ≈ 36.8%." },
            { title: "Variance formula", body: "Var(avg) = ρσ² + (1 − ρ)σ²/B. More trees kill the second term; decorrelation lowers the floor." },
            { title: "Random forest", body: "Random subset of max_features at every split (√p for classification) to decorrelate trees." },
            { title: "OOB error", body: "Score each row with the trees that didn't see it: free, nearly unbiased test estimate." },
            { title: "Importances", body: "MDI is biased toward high-cardinality features; prefer permutation importance on held-out data." },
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
                Both train many trees on bootstrap samples and average them. A random forest adds feature randomness: each split may only choose among
                a random subset of max_features features. That decorrelates the trees (otherwise a dominant feature puts the same split at the root
                of every tree), which lowers the variance floor ρσ² of the average. Bagging is the special case max_features = p.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Can a random forest overfit by adding too many trees?",
            a: (
              <p>
                No. Adding trees only reduces the (1 − ρ)σ²/B part of the variance; the test error converges to a limit (Breiman showed the
                generalization error converges as B → ∞). A forest can still overfit through its individual trees, e.g. on noisy labels, which you
                control with min_samples_leaf, max_depth or max_features. Contrast with boosting, which does overfit as rounds increase.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is out-of-bag error and why can you trust it?",
            a: (
              <p>
                Each tree&apos;s bootstrap misses about 36.8% of the rows. For each training row, aggregate predictions only from trees for which it
                was out-of-bag and compare with the label; averaging over rows gives the OOB error. Those trees never saw that row, so it behaves like
                a held-out estimate (close to leave-one-out-style CV) without extra training. It is slightly pessimistic for small B because each row
                is scored by only about B/3 trees.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does max_features trade off bias and variance?",
            a: (
              <p>
                Smaller max_features makes trees less correlated (lower ρ, so the average has lower variance) but each tree is weaker, since the best
                feature is often unavailable at a split. Too small hurts when only a few of many features are informative: most splits then see only
                noise features. Too large reverts to bagging with correlated trees. Defaults √p (classification) are good starts; tune with OOB error.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your forest's feature_importances_ ranks a random ID-like column highly. Why, and what do you do?",
            a: (
              <p>
                Impurity-based importance is computed on the training data and favors features with many unique values: deep trees can always find
                some split of a high-cardinality column that reduces training impurity, even if it is noise. Use permutation importance on a
                validation set (shuffling the ID column won&apos;t hurt held-out accuracy), drop identifier columns, or use SHAP. Also check for leakage:
                an ID that is genuinely predictive often encodes time or source.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Derive the variance of the average of B identically distributed predictors with variance σ² and pairwise correlation ρ.",
            a: (
              <p>
                <Tex>{String.raw`\operatorname{Var}\big(\tfrac1B\sum_b T_b\big) = \tfrac{1}{B^2}\big[\sum_b \operatorname{Var}(T_b) + \sum_{b\ne c}\operatorname{Cov}(T_b,T_c)\big] = \tfrac{1}{B^2}\big[B\sigma^2 + B(B-1)\rho\sigma^2\big]`}</Tex>{" "}
                <Tex>{String.raw`= \rho\sigma^2 + \tfrac{1-\rho}{B}\sigma^2`}</Tex>. With independent trees (ρ = 0) the variance falls as σ²/B; with
                correlated trees it plateaus at ρσ². This is the whole motivation for random feature subsets.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Random forest or gradient boosting for a new tabular problem? Defend your choice.",
            a: (
              <p>
                Random forest: few hyperparameters, robust defaults, parallel training, free OOB estimate, and it does not overfit with more trees, so
                it is the fast, safe baseline. Gradient boosting (XGBoost/LightGBM/CatBoost) reduces bias sequentially and usually reaches higher
                accuracy once tuned (learning rate, depth, rounds with early stopping), handles large data efficiently with histogram splits, but is
                easier to overfit and needs a validation set. I&apos;d start with a forest for a baseline and importance sanity checks, then tune
                boosting if the extra accuracy matters.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Training a forest on 50M rows × 400 features is too slow. What levers do you have?",
            a: (
              <p>
                Trees are independent, so parallelize (n_jobs, or distributed training). Subsample rows per tree (max_samples), reduce max_features,
                cap depth or raise min_samples_leaf (fewer, larger leaves), and use fewer trees once the OOB curve flattens. Histogram/binned split
                finding (as in LightGBM&apos;s random-forest mode) cuts the per-split cost from sorting to O(n + bins). Downsampling the majority class
                also helps with heavy imbalance.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
