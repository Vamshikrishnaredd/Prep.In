import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { OverfitLab, RegressionTreeLab, SplitFinder, TreeGrower } from "./widgets/decision-trees";

export default function DecisionTrees() {
  return (
    <>
      <Lead>
        <p>
          A decision tree is a flowchart learned from data: ask a yes/no question about one feature, follow the branch, repeat until a leaf gives
          the answer. Trees are interpretable, need no feature scaling, and are the building block of random forests and gradient boosting, so
          interviewers expect you to explain exactly how a split is chosen, why trees overfit, and how to stop them. By the end you will be able to
          compute Gini and information gain by hand and pick the right complexity control.
        </p>
      </Lead>

      <Section id="the-model" title="Twenty questions with data" eyebrow="Basics">
        <p>
          A trained tree is a set of nested if/else rules. Each internal node tests one feature against a threshold (<Tex>{String.raw`x_j \le t`}</Tex>
          ), each leaf stores a prediction: the majority class of its training points for classification, their mean for regression. Because every
          test involves a single feature, the leaves carve the feature space into <strong>axis-aligned boxes</strong>, and the model is a constant
          inside each box.
        </p>
        <p>
          Learning a tree means choosing the questions. Finding the best possible tree is NP-hard, so every practical algorithm (CART, ID3, C4.5) is{" "}
          <strong>greedy</strong>: pick the single best split for the current node, then recurse on each side. &quot;Best&quot; is defined by how much
          the split reduces impurity.
        </p>
      </Section>

      <Section id="impurity" title="Choosing a split: impurity and information gain" eyebrow="Core">
        <p>
          Impurity measures how mixed a node is. With class proportions <Tex>{String.raw`p_k`}</Tex> in a node, the two standard measures are:
        </p>
        <Formula
          label="Gini impurity and entropy"
          tex={String.raw`G = 1 - \sum_{k} p_k^2 \qquad\qquad H = -\sum_{k} p_k \log_2 p_k`}
          where={[
            [String.raw`p_k`, "fraction of the node's points in class k"],
            [String.raw`G`, "chance two random draws from the node disagree"],
            [String.raw`H`, "bits needed to encode a random point's class"],
          ]}
        >
          Both are 0 for a pure node and largest for an even mix: for two classes at 50/50, G = 0.5 and H = 1 bit.
        </Formula>
        <p>
          A split sends <Tex>{String.raw`n_L`}</Tex> points left and <Tex>{String.raw`n_R`}</Tex> right. Its quality is the drop in impurity, with each
          child weighted by its share of the points:
        </p>
        <Formula
          label="Information gain (impurity decrease)"
          tex={String.raw`\Delta I = I(\text{parent}) - \left(\frac{n_L}{n}\, I(L) + \frac{n_R}{n}\, I(R)\right)`}
        >
          With entropy this is the classic <em>information gain</em> of ID3/C4.5; with Gini it is what CART and scikit-learn use by default. The
          weighting matters: a tiny pure child barely helps if the other child is still a big mixed bag.
        </Formula>
        <SplitFinder />
        <QuickCheck
          question="A node has 10 blue and 10 orange points. Split A gives (1 blue | 9 blue, 10 orange). Split B gives (8 blue, 2 orange | 2 blue, 8 orange). Which has the larger Gini gain?"
          options={["A, because it creates a perfectly pure child", "B", "They are equal", "Neither: both gains are zero"]}
          answer={1}
          explanation={
            <>
              Parent Gini is 0.5. Split A: the pure child holds 1 point; the other has Gini 1 − (9/19)² − (10/19)² ≈ 0.499, weighted 19/20 → 0.474, so
              the gain is only ≈ 0.026. Split B: both children have Gini 1 − 0.8² − 0.2² = 0.32, so the gain is 0.5 − 0.32 = 0.18, about seven times
              larger.
            </>
          }
        />
        <CompareTable
          head={["Criterion", "Formula", "Notes"]}
          rows={[
            ["Gini", "1 − Σ pₖ²", "Default in CART/scikit-learn; no logarithms, so slightly faster"],
            ["Entropy", "−Σ pₖ log₂ pₖ", "ID3/C4.5; trees are nearly identical to Gini in practice"],
            ["Misclassification", "1 − maxₖ pₖ", "Fine for pruning, poor for growing: not strictly concave, so it often can't tell good splits apart"],
            ["MSE (regression)", "mean of (y − ȳ)²", "Leaf predicts the mean; split = largest variance reduction"],
          ]}
        />
      </Section>

      <Section id="growing" title="Growing the tree" eyebrow="Core">
        <StepsList
          items={[
            { title: "Start with all training points in the root." },
            {
              title: "Search every candidate split.",
              body: "For each feature, sort the node's values and try the midpoint between each pair of consecutive distinct values. Class counts update incrementally as you sweep, so one feature costs O(n log n).",
            },
            { title: "Keep the split with the largest impurity decrease.", body: "If no split helps, or a stopping rule fires, make the node a leaf." },
            { title: "Recurse on both children.", body: "Stop at max_depth, when a node is pure, or when a split would leave fewer than min_samples_leaf points on a side." },
          ]}
        />
        <TreeGrower />
        <Callout kind="pitfall" title="Greedy can be blind">
          <p>
            On XOR-shaped data (class = whether x₁ and x₂ have the same sign), every single split leaves both children 50/50, so the first split has
            essentially zero gain even though two splits would classify perfectly. Greedy growth with a &quot;stop if gain is tiny&quot; rule never
            starts. Growing deep and pruning afterwards, or using ensembles, avoids this trap.
          </p>
        </Callout>
        <p>
          Two more consequences of axis-aligned splits: a diagonal boundary has to be approximated by a staircase of many small boxes, and the tree
          is invariant to any monotone transform of a feature (log, rank, scaling), because only the ordering of values matters.
        </p>
      </Section>

      <Section id="overfitting" title="Depth is a variance knob" eyebrow="Advanced">
        <p>
          An unrestricted tree keeps splitting until every leaf is pure, which on noisy data means carving out a box around every mislabeled point.
          Training accuracy hits 100% and the model has memorized noise. A small change in the data can also change the root split, and with it the
          entire tree below: trees have <strong>low bias and high variance</strong>.
        </p>
        <OverfitLab />
        <SubHeading>Pre-pruning vs post-pruning</SubHeading>
        <p>
          <strong>Pre-pruning</strong> stops growth early: <code>max_depth</code>, <code>min_samples_leaf</code>, <code>min_samples_split</code>,{" "}
          <code>max_leaf_nodes</code>, <code>min_impurity_decrease</code>. <strong>Post-pruning</strong> grows the full tree and then cuts back the
          branches that don&apos;t pay for themselves. CART&apos;s cost-complexity pruning penalizes the number of leaves:
        </p>
        <Formula
          label="Cost-complexity pruning"
          tex={String.raw`R_\alpha(T) = R(T) + \alpha\,|\text{leaves}(T)|, \qquad g(t) = \frac{R(t) - R(T_t)}{|\text{leaves}(T_t)| - 1}`}
          where={[
            [String.raw`R(T)`, "total (weighted) impurity or error of the tree's leaves"],
            [String.raw`T_t`, "the subtree rooted at node t"],
            [String.raw`g(t)`, "impurity saved per extra leaf by keeping t's subtree"],
            [String.raw`\alpha`, "price of one leaf (ccp_alpha)"],
          ]}
        >
          Repeatedly collapse the &quot;weakest link&quot;, the internal node with the smallest g(t). This yields a nested sequence of subtrees,
          one per range of α. Pick α by cross-validation.
        </Formula>
        <QuickCheck
          question="A fully grown tree scores 100% on training data and 69% on test data. Which change is most likely to raise test accuracy?"
          options={["Switch from Gini to entropy", "Increase min_samples_leaf (or raise ccp_alpha)", "Standardize the features", "Add more depth"]}
          answer={1}
          explanation={
            <>
              The gap is variance, so reduce complexity: bigger leaves, shallower trees or cost-complexity pruning. Gini vs entropy almost never
              changes the tree much, and scaling has no effect at all because splits depend only on the order of feature values.
            </>
          }
        />
      </Section>

      <Section id="regression-trees" title="Regression trees" eyebrow="Core">
        <p>
          For a numeric target the impurity is the variance of y in the node, and each leaf predicts the mean of its points (the constant that
          minimizes squared error). A split is scored by how much it reduces the weighted variance:
        </p>
        <Formula
          label="Regression split criterion"
          tex={String.raw`\min_{j,\,t}\;\Big[\sum_{i \in L}(y_i - \bar y_L)^2 + \sum_{i \in R}(y_i - \bar y_R)^2\Big]`}
        >
          Equivalently, maximize the variance reduction. Using absolute error instead makes each leaf predict the median, which is more robust to
          outliers.
        </Formula>
        <RegressionTreeLab />
        <Callout kind="note">
          <p>
            A regression tree can never predict outside the range of training targets: beyond the last split the prediction is flat. That is why
            tree models struggle with trends (sales growing over time) unless you model the trend separately or difference the target.
          </p>
        </Callout>
      </Section>

      <Section id="in-practice" title="In practice" eyebrow="In practice">
        <CodeBlock
          title="Fit, inspect and prune with scikit-learn"
          code={`from sklearn.tree import DecisionTreeClassifier, export_text
from sklearn.model_selection import GridSearchCV

tree = DecisionTreeClassifier(criterion="gini", max_depth=4, min_samples_leaf=5, random_state=0)
tree.fit(X_train, y_train)
print(export_text(tree, feature_names=["x1", "x2"]))   # the learned if/else rules

# Post-pruning: candidate alphas from the full tree, then cross-validate.
path = DecisionTreeClassifier(random_state=0).cost_complexity_pruning_path(X_train, y_train)
search = GridSearchCV(DecisionTreeClassifier(random_state=0),
                      {"ccp_alpha": path.ccp_alphas}, cv=5).fit(X_train, y_train)
search.best_params_`}
          highlightLines={[8, 9, 10]}
        />
        <CompareTable
          head={["Strength", "Weakness"]}
          rows={[
            ["Readable rules; easy to explain to stakeholders", "High variance: small data changes reshape the tree"],
            ["No scaling; robust to monotone transforms and outliers in X", "Axis-aligned staircase boundaries; poor on diagonal structure"],
            ["Handles mixed feature types and interactions automatically", "Greedy, not globally optimal"],
            ["Fast prediction: O(depth)", "Piecewise constant: no extrapolation, no smoothness"],
          ]}
        />
        <Callout kind="tip">
          <p>
            When asked &quot;how would you improve a single tree?&quot;, the strong answer is: tune depth / leaf size / ccp_alpha with
            cross-validation, and if you need accuracy rather than a readable model, average many trees (random forest, reduces variance) or add
            them sequentially (gradient boosting, reduces bias).
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Model", body: "Nested threshold tests on single features; axis-aligned boxes; constant prediction per leaf." },
            { title: "Split score", body: "Gain = parent impurity − size-weighted child impurity. Gini 1 − Σp², entropy −Σp log₂ p." },
            { title: "Greedy growth", body: "Best split per node, recurse. Sort each feature once: O(n log n) per feature per node." },
            { title: "Overfitting", body: "Deep trees memorize noise (100% train). Control with max_depth, min_samples_leaf, ccp_alpha." },
            { title: "Regression", body: "Impurity = variance, leaf = mean; step-function fit that cannot extrapolate." },
            { title: "Invariances", body: "No scaling needed; any monotone transform of a feature gives the same tree." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Gini impurity or entropy: which would you use and does it matter?",
            a: (
              <p>
                Both are zero for pure nodes, maximal for uniform mixes and strictly concave, so they rank splits almost identically; studies find
                they disagree on only a few percent of splits. Gini avoids logarithms, so it is slightly cheaper and is scikit-learn&apos;s default.
                Entropy has the information-theory interpretation (information gain). I&apos;d use Gini and tune depth or leaf size, which matter far
                more.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Do decision trees need feature scaling or normalization?",
            a: (
              <p>
                No. A split <Tex>{String.raw`x_j \le t`}</Tex> only depends on the ordering of the values of <Tex>{String.raw`x_j`}</Tex>, so any
                strictly monotone transform (standardizing, log, rank) produces the same partitions with transformed thresholds. Scaling matters for
                distance- and gradient-based models, not trees.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does a tree find the best threshold for a continuous feature efficiently?",
            a: (
              <p>
                Sort the node&apos;s points by that feature (O(n log n)), then sweep left to right, moving one point at a time from the right child to
                the left and updating class counts (or running sums of y and y²) in O(1). Evaluate impurity at each boundary between distinct values
                and use the midpoint as the threshold. Total O(n log n) per feature per node; histogram-based implementations (LightGBM, sklearn&apos;s
                HistGradientBoosting) bin features first to make it O(n + bins).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why is misclassification rate a poor criterion for growing a tree?",
            a: (
              <p>
                It is piecewise linear rather than strictly concave, so it often can&apos;t distinguish splits. Example: parent (400, 400). Split A
                gives (300, 100) and (100, 300); split B gives (200, 400) and (200, 0). Both have misclassification 200/800 = 0.25, but split B
                produced a pure node, which is more useful for further growth. Gini rates B better (0.333 vs 0.375 weighted impurity). Misclassification
                is still a reasonable criterion for pruning.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why are decision trees called high-variance models, and how do you fix that?",
            a: (
              <p>
                The structure is hierarchical and greedy: a small perturbation of the training set can change the root split, and every split below
                it changes too. Deep trees also fit noise. Fixes: limit complexity (depth, leaf size, cost-complexity pruning chosen by CV), or
                average many decorrelated trees (bagging/random forests), which reduces variance without adding much bias.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What does a regression tree leaf predict, and what is minimized when choosing splits?",
            a: (
              <p>
                With squared-error loss the leaf predicts the mean of its training targets, and the split minimizes the total within-child sum of
                squared errors (equivalently, maximizes variance reduction). With absolute-error loss the leaf predicts the median. The resulting
                model is piecewise constant and cannot extrapolate beyond the range of the training targets.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Explain cost-complexity pruning and how you would choose α.",
            a: (
              <p>
                Grow a full tree, then minimize <Tex>{String.raw`R_\alpha(T) = R(T) + \alpha |T|`}</Tex> over subtrees. For every internal node compute{" "}
                <Tex>{String.raw`g(t) = (R(t) - R(T_t))/(|T_t| - 1)`}</Tex>, the impurity it saves per extra leaf, and collapse the node with the
                smallest g (the weakest link); repeat. This produces a nested sequence of trees with increasing α breakpoints. Choose α by
                cross-validation over those breakpoints (in scikit-learn: <code>cost_complexity_pruning_path</code> then a grid search on{" "}
                <code>ccp_alpha</code>), often with the one-standard-error rule to prefer the simpler tree.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Can a greedy tree fail on a problem that a depth-2 tree solves perfectly? Give an example.",
            a: (
              <p>
                Yes: XOR. With points in four quadrants and label = sign(x₁·x₂), any single threshold on x₁ or x₂ leaves each child with a roughly
                50/50 mix, so the first split has near-zero gain and a stopping rule like min_impurity_decrease kills growth at the root. Yet splitting
                on x₁ at 0 and then x₂ at 0 classifies perfectly. Finding optimal trees is NP-hard, so we accept greedy growth, grow deep and prune
                back, or use ensembles.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
