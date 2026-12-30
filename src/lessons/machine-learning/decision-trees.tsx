import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { OverfitLab, RegressionTreeLab, SplitFinder, TreeGrower } from "./widgets/decision-trees";

/** Eight shoppers sorted by one question. A filled dot bought, a hollow dot did not. */
function ShoppersPicture() {
  // [x, y, bought]
  const dots: [number, number, boolean][] = [
    ...[64, 80, 96, 112].map((x): [number, number, boolean] => [x, 38, true]),
    ...[128, 144, 160, 176].map((x): [number, number, boolean] => [x, 38, false]),
    [46, 128, false],
    [66, 128, false],
    ...[146, 164, 182, 200].map((x): [number, number, boolean] => [x, 120, true]),
    [164, 138, false],
    [182, 138, false],
  ];
  return (
    <svg
      viewBox="0 0 240 172"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Eight shoppers, four who bought and four who did not, are sorted by the question Visited before. The No group holds two who did not buy. The Yes group holds four who bought and two who did not."
    >
      <rect x={48} y={8} width={144} height={42} rx={8} fill="#f4f4f5" stroke="#a1a1aa" />
      <text x={120} y={22} fontSize={11} textAnchor="middle" fill="#18181b" fontWeight={700}>
        Visited before?
      </text>
      <line x1={92} y1={50} x2={56} y2={98} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={148} y1={50} x2={173} y2={98} stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={62} y={76} fontSize={11} textAnchor="end" fill="#52525b">
        no
      </text>
      <text x={171} y={76} fontSize={11} fill="#52525b">
        yes
      </text>
      <rect x={24} y={98} width={64} height={52} rx={8} fill="#fff7ed" stroke="#ea580c" />
      <rect x={130} y={98} width={86} height={52} rx={8} fill="#eef2ff" stroke="#4f46e5" />
      {dots.map(([x, y, bought]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={6} fill={bought ? "#4f46e5" : "#ffffff"} stroke={bought ? "#4f46e5" : "#ea580c"} strokeWidth={2} />
      ))}
      <text x={56} y={165} fontSize={10} textAnchor="middle" fill="#52525b">
        fully sorted
      </text>
      <text x={173} y={165} fontSize={10} textAnchor="middle" fill="#52525b">
        still mixed
      </text>
    </svg>
  );
}

/** The eight shoppers of the worked example. */
const SHOPPERS = [
  ["1", "yes", "yes", "yes"],
  ["2", "yes", "yes", "yes"],
  ["3", "yes", "yes", "yes"],
  ["4", "yes", "no", "no"],
  ["5", "no", "yes", "yes"],
  ["6", "no", "yes", "no"],
  ["7", "no", "yes", "no"],
  ["8", "no", "no", "no"],
];

export default function DecisionTrees() {
  return (
    <>
      <Lead>
        <p>
          A shop wants to guess whether a visitor will buy something. It may ask only yes/no questions, like in the game of twenty questions. Which
          question should it ask first?
        </p>
        <p>
          A decision tree learns the answer from past shoppers. It picks the question that sorts buyers from non-buyers best. Then it does the same
          again inside each group, until it can make a guess.
        </p>
      </Lead>

      <BigIdea
        hook="Keep asking the yes/no question that leaves the groups least mixed."
        because="A group with only buyers, or only non-buyers, is easy to guess. A group that is half and half is a coin toss."
      >
        <ShoppersPicture />
      </BigIdea>

      <Section id="by-hand" title="Eight shoppers, two questions" eyebrow="Start here">
        <p>Here are eight past shoppers. Four of them bought something.</p>
        <CompareTable head={["Shopper", "Student?", "Visited?", "Bought?"]} rows={SHOPPERS} caption="“Visited?” means: has this person visited before?" />
        <p>Each question cuts the eight shoppers into two groups:</p>
        <CompareTable
          head={["Question", "Yes group", "No group"]}
          rows={[
            ["Student?", "3 buy, 1 not", "1 buy, 3 not"],
            ["Visited?", "4 buy, 2 not", "0 buy, 2 not"],
          ]}
        />
        <p>
          Now guess the bigger side in each group. “Student?” gets 6 of the 8 shoppers right. “Visited?” also gets 6 right. So each question makes 2
          mistakes.
        </p>
        <QuickCheck
          kind="predict"
          question="Both questions make 2 mistakes. Which one is the better first question?"
          options={[
            "“Student?”, because both of its groups lean clearly one way",
            "“Visited?”, because one of its groups is completely sorted",
            "They are exactly as good as each other",
            "Neither question helps at all",
          ]}
          answer={1}
          explanation="“Visited?”. The group of 2 is finished: nobody in it bought, so no more questions are needed there. Counting mistakes cannot see this. We need a number for how mixed a group is."
        />
        <p>
          Here is that number. Pick a shopper from a group, put them back, and pick again. What is the chance that one bought and the other did not? A
          sorted group gives 0. A half-and-half group gives 0.5. You get it as 1 − (share who bought)² − (share who did not)².
        </p>
        <StepsList
          items={[
            { title: "Before any question", body: "4 buy and 4 do not. Mix = 1 − 0.5² − 0.5² = 0.5." },
            {
              title: "After “Student?”",
              body: "Each group is 3 against 1. Mix = 1 − 0.75² − 0.25² = 0.375. Both groups have it, so the average is 0.375.",
            },
            {
              title: "After “Visited?”",
              body: "The group of 2 has mix 0. The group of 6 has mix 1 − (4/6)² − (2/6)² = 0.444. A bigger group counts more: (2 × 0 + 6 × 0.444) ÷ 8 = 0.333.",
            },
            { title: "Pick the lower mix", body: "0.333 is below 0.375, so “Visited?” wins." },
          ]}
        />
        <p>
          The group of 6 is still mixed, so ask again inside it. “Student?” splits it into 3 students, who all bought, and 3 others, of whom 1 bought.
          The mix falls from 0.444 to (3 × 0 + 3 × 0.444) ÷ 6 = 0.222.
        </p>
        <p>
          Shoppers 5, 6 and 7 gave the same two answers, but only 5 bought. You could ask a third question, such as “Did they wear red?”. It might
          separate shopper 5 by pure luck. The tree would then learn an accident, not a pattern.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Student? and Visited?: the things you know", "features, or inputs"],
            ["Bought or not: the thing you want to guess", "class, or label"],
            ["Any box in the flowchart, with its shoppers", "node (the first one is the root)"],
            ["Cutting a group in two with a question", "split"],
            ["A final box, where you make the guess", "leaf"],
            ["How mixed a group is", "impurity"],
            ["This way of measuring it: 0.5, 0.375, 0.333", "Gini impurity"],
            ["Another way to measure mixing (not used yet)", "entropy"],
            ["How much the mix fell: 0.5 − 0.333 = 0.167", "information gain, or impurity decrease"],
            ["2: the most questions asked in a row", "depth"],
            ["Learning accidents, like the red clothes", "overfitting"],
            ["Cutting off questions that are not worth keeping", "pruning"],
          ]}
        />
      </Section>

      <Section id="the-model" title="A tree is a flowchart of questions" eyebrow="Basics">
        <p>
          Think of a help-line script: “Is the light on? If no, check the plug.” You follow the answers until you reach advice. A trained tree is the
          same thing, written as nested if/else rules.
        </p>
        <p>
          Each inside node asks about <strong>one feature only</strong>. With numbers, the question is “is feature x<sub>j</sub> at most t?”, written{" "}
          <Tex>{String.raw`x_j \le t`}</Tex>. The cut-off t is called the <strong>threshold</strong>. Each leaf stores its answer:
        </p>
        <ul>
          <li>
            <strong>Classification</strong> (guess a category): the most common class in the leaf.
          </li>
          <li>
            <strong>Regression</strong> (guess a number): the average of the numbers in the leaf.
          </li>
        </ul>
        <p>
          Draw two numeric features on a chart. A question on one feature is a straight cut, either upright or flat. So the leaves are rectangles,
          called <strong>axis-aligned boxes</strong>. Inside one box, the answer is the same everywhere.
        </p>
        <p>
          The tree takes the best question it can see right now, and never goes back to change it. This is called being <strong>greedy</strong>.
        </p>
        <Callout kind="note" title="Going deeper: why greedy?">
          <p>
            Finding the best possible tree is NP-hard: as far as anyone knows, no fast method always finds it. So the well-known recipes (CART, ID3,
            C4.5) are all greedy.
          </p>
        </Callout>
      </Section>

      <Section id="impurity" title="How to score a question" eyebrow="Core">
        <p>
          A good question leaves groups that are less mixed than before. You measured that with <strong>Gini impurity</strong>. The other common
          measure is <strong>entropy</strong>: roughly, how many yes/no answers you still need to learn a shopper&apos;s class.
        </p>
        <Formula
          label="Gini impurity and entropy"
          tex={String.raw`G = 1 - \sum_{k} p_k^2 \qquad\qquad H = -\sum_{k} p_k \log_2 p_k`}
          where={[
            [String.raw`p_k`, "the share of the node that belongs to class k"],
            [String.raw`\sum_k`, "add this up over all classes"],
            [String.raw`\log_2`, "the power of 2 that gives the number; log₂ 0.5 = −1"],
            [String.raw`G`, "chance that two random picks from the node differ"],
            [String.raw`H`, "average number of bits (yes/no answers) still needed"],
          ]}
        >
          <strong>In words:</strong> square each class share, add them, and take the total away from 1. That is Gini. For 3 buyers and 1 other it is 1
          − 0.75² − 0.25² = 0.375, and the entropy is about 0.81 bits. Both are 0 for a sorted (“pure”) node. Both are largest for an even mix: with
          two classes, G = 0.5 and H = 1.
        </Formula>
        <p>
          To score a split, compare the mix before and after. Each new group counts by its size. The two new groups are called the{" "}
          <strong>children</strong>, and the group you cut is the <strong>parent</strong>.
        </p>
        <Formula
          label="Information gain (impurity decrease)"
          tex={String.raw`\Delta I = I(\text{parent}) - \left(\frac{n_L}{n}\, I(L) + \frac{n_R}{n}\, I(R)\right)`}
          where={[
            [String.raw`I`, "impurity, measured by G or H"],
            [String.raw`L,\ R`, "the left and right children"],
            [String.raw`n_L,\ n_R,\ n`, "points on the left, on the right, and in the parent"],
            [String.raw`\Delta I`, "the change in impurity: the gain"],
          ]}
        >
          <strong>In words:</strong> mix before − average mix after, where bigger groups count more. For “Visited?”: 0.5 − (2/8 × 0 + 6/8 × 0.444) =
          0.167. For “Student?” it is only 0.125.
        </Formula>
        <QuickCheck
          kind="predict"
          question="A node has 10 blue and 10 orange points. Split A gives (1 blue | 9 blue, 10 orange). Split B gives (8 blue, 2 orange | 2 blue, 8 orange). Which has the larger Gini gain?"
          options={["A, because it creates a perfectly pure child", "B", "They are equal", "Neither: both gains are zero"]}
          answer={1}
          explanation={
            <>
              B, by about seven times. In A the pure child holds only 1 point. The other 19 still have Gini ≈ 0.499, so the gain is 0.5 − 19/20 ×
              0.499 ≈ 0.026. In B both children have Gini 1 − 0.8² − 0.2² = 0.32, so the gain is 0.5 − 0.32 = 0.18. A sorted group helps only as much
              as it is big. Try it in the figure below.
            </>
          }
        />
        <p>Drag the cutting line. Watch how the two groups change, and find the spot where the gain is highest.</p>
        <SplitFinder />
        <CompareTable
          head={["Measure", "Formula", "Notes"]}
          rows={[
            ["Gini", "1 − Σ pₖ²", "Used by CART, and the default in scikit-learn. No logarithms, so slightly faster."],
            ["Entropy", "−Σ pₖ log₂ pₖ", "Used by ID3 and C4.5. In practice the trees are nearly the same as with Gini."],
            ["Misclassification", "1 − largest pₖ", "The share of mistakes. Fine for pruning, poor for growing: it often cannot tell splits apart."],
            ["MSE (for numbers)", "average of (y − ȳ)²", "The leaf answers with the average ȳ. MSE means mean squared error."],
          ]}
        />
        <Callout kind="note" title="Going deeper: C4.5 and gain ratio">
          <p>
            ID3 picks the split with the largest information gain. That favours features with very many values, such as a customer ID. C4.5 therefore
            divides the gain by how finely the split cuts the data. This is the <strong>gain ratio</strong>.
          </p>
        </Callout>
      </Section>

      <Section id="growing" title="Growing the tree" eyebrow="Core">
        <p>You already did the whole method with eight shoppers. A computer repeats it like this:</p>
        <StepsList
          items={[
            { title: "Put all the training rows in the root.", body: "Training rows are the past examples that the tree learns from." },
            {
              title: "Try every possible question.",
              body: "For each feature, sort the values in the node. Try a cut halfway between each two neighbouring different values.",
            },
            { title: "Keep the question with the largest gain.", body: "If no question helps, or a stopping rule applies, the node becomes a leaf." },
            {
              title: "Do the same inside each child.",
              body: "Stop at a set depth (max_depth), when a node is pure, or when a cut would leave too few rows on one side (min_samples_leaf).",
            },
          ]}
        />
        <p>Press Next and watch one question at a time. See how each question cuts only its own box.</p>
        <TreeGrower />
        <Trap
          title="“if no single question helps now, asking more will not help”"
          wrong="The class is “blue if x₁ and x₂ have the same sign”, with equal numbers in all four quarters. Every first cut leaves each side about half blue, so stop."
          right="Cut x₁ at 0, then cut x₂ at 0 on both sides. All four boxes are pure. The first cut gained nothing, yet it made the second cuts possible."
          why="This is the XOR pattern. A greedy tree scores one question at a time, so it cannot see that two questions work together. A rule like “stop if the gain is tiny” stops it at the root."
        />
        <p>Straight cuts have two more effects:</p>
        <ul>
          <li>A slanted border must be built like a staircase, from many small boxes.</li>
          <li>
            Only the <em>order</em> of a feature&apos;s values matters. Scaling, taking a log or ranking keeps the order, so the training rows are
            grouped the same way. A change like this, which never swaps or merges values, is called <strong>strictly monotone</strong>.
          </li>
        </ul>
      </Section>

      <Section id="overfitting" title="How deep should the tree be?" eyebrow="Advanced">
        <p>
          A student who memorises last year&apos;s answer key scores full marks on that paper and poorly on a new one. A tree with no limits does the
          same. It keeps splitting until every leaf is pure. It even draws a box around a wrongly labelled point. This is <strong>overfitting</strong>.
        </p>
        <p>
          Change a few training rows and the first question may change. Then every question below it changes too. A model whose answers swing with the
          sample has <strong>high variance</strong>. A deep tree is flexible enough to follow almost any pattern, which is called{" "}
          <strong>low bias</strong>.
        </p>
        <Trap
          title="“100% on the training data means a great tree”"
          wrong="The full tree gets every training row right, so use it."
          right="Judge it on rows it has not seen (test data). In the code further down, the full tree scores 100% in training and 79% in testing. A 3-leaf tree scores 84% and 85%."
          why="A full tree can reach 100% by memorising noise (chance accidents in the data), as long as no two identical rows have different labels."
        />
        <p>Move the slider. Watch the two accuracy lines and notice where they drift apart.</p>
        <OverfitLab />

        <SubHeading>Stop early, or cut back later</SubHeading>
        <p>
          <strong>Pre-pruning</strong> means stopping the growth early. The settings are <code>max_depth</code>, <code>min_samples_leaf</code> (fewest
          rows in a leaf), <code>min_samples_split</code> (fewest rows needed to split), <code>max_leaf_nodes</code> and{" "}
          <code>min_impurity_decrease</code> (smallest gain worth taking).
        </p>
        <p>
          <strong>Post-pruning</strong> means growing the full tree first, then cutting branches that do not earn their place. The idea is to charge a
          price for every leaf. CART calls this <strong>cost-complexity pruning</strong>.
        </p>
        <Formula
          label="Cost-complexity pruning"
          tex={String.raw`R_\alpha(T) = R(T) + \alpha\,|\text{leaves}(T)|, \qquad g(t) = \frac{R(t) - R(T_t)}{|\text{leaves}(T_t)| - 1}`}
          where={[
            [String.raw`R(T)`, "the leftover impurity (or error) in all the leaves of tree T, weighted by size"],
            [String.raw`R(t)`, "the same for node t, if it were a leaf"],
            [String.raw`T_t`, "the branch that starts at node t"],
            [String.raw`|\text{leaves}|`, "the number of leaves"],
            [String.raw`g(t)`, "impurity saved by each extra leaf of that branch"],
            [String.raw`\alpha`, "the price of one leaf (ccp_alpha)"],
          ]}
        >
          <strong>In words:</strong> a branch must save more impurity per extra leaf than the price α. Take the second shopper question. Without it,
          that node holds 6/8 × 0.444 = 0.333. With it, 0.167 remains. It adds 1 leaf, so g = 0.167. If α is larger than that, cut it.
        </Formula>
        <p>
          The method cuts the branch with the smallest g(t) first, called the <strong>weakest link</strong>. Then it repeats. A higher α gives a
          smaller tree. Choose α by <strong>cross-validation</strong>: hold back a part of the training data, test on it, and take turns.
        </p>
        <QuickCheck
          question="A fully grown tree scores 100% on training data and 69% on test data. Which change is most likely to raise test accuracy?"
          options={["Switch from Gini to entropy", "Increase min_samples_leaf (or raise ccp_alpha)", "Standardize the features", "Add more depth"]}
          answer={1}
          explanation={
            <>
              The big gap means high variance, so make the tree simpler: bigger leaves, less depth, or pruning. Gini or entropy rarely changes much.
              Standardizing (rescaling the features) does nothing, because a tree uses only the order of the values.
            </>
          }
        />
      </Section>

      <Section id="regression-trees" title="Trees that guess a number" eyebrow="Core">
        <p>
          Suppose four flats of size 1, 2, 3 and 4 rent for ₹10, 12, 20 and 22 thousand. With no question, your best single guess is the average, 16.
          Ask “is the size at most 2?” and you can guess 11 for the small flats and 21 for the large ones.
        </p>
        <p>
          So a <strong>regression tree</strong> measures the mix by how spread out the numbers are. It picks the cut that leaves the smallest total of
          squared misses. Each leaf answers with its average.
        </p>
        <Formula
          label="Regression split rule"
          tex={String.raw`\min_{j,\,t}\;\Big[\sum_{i \in L}(y_i - \bar y_L)^2 + \sum_{i \in R}(y_i - \bar y_R)^2\Big]`}
          where={[
            [String.raw`\min_{j,\,t}`, "try every feature j and threshold t, keep the smallest"],
            [String.raw`y_i`, "the real number for row i"],
            [String.raw`\bar y_L,\ \bar y_R`, "the average on the left and on the right"],
            [String.raw`i \in L`, "row i is in the left group"],
          ]}
        >
          <strong>In words:</strong> in each group, square every miss from the group&apos;s average, and add them all. With one group of four flats the
          total is 36 + 16 + 16 + 36 = 104. After the cut it is 1 + 1 + 1 + 1 = 4. This is the same as cutting the variance (the average squared
          spread) as much as possible.
        </Formula>
        <p>Drag a point, then raise the depth. Watch the flat steps move.</p>
        <RegressionTreeLab />
        <Callout kind="note" title="Going deeper: limits of a staircase">
          <p>
            A regression tree never predicts above the highest or below the lowest training value. Past the last cut, the line stays flat. So it cannot
            follow a trend, such as sales that keep growing. Handle the trend separately, or predict the change from one period to the next. You can
            also score splits by absolute error (miss without its sign). Then each leaf answers with the middle value (median), which odd points
            disturb less.
          </p>
        </Callout>
      </Section>

      <Section id="in-practice" title="In practice" eyebrow="In practice">
        <p>First, the eight shoppers. The library finds the same two questions that you did.</p>
        <CodeBlock
          title="The eight shoppers in Python"
          code={`import numpy as np
from sklearn.tree import DecisionTreeClassifier, export_text

# the eight shoppers: [student, visited before]  (1 = yes)
X = np.array([[1, 1], [1, 1], [1, 1], [1, 0],
              [0, 1], [0, 1], [0, 1], [0, 0]])
buys = np.array([1, 1, 1, 0, 1, 0, 0, 0])

tree = DecisionTreeClassifier(criterion="gini", max_depth=2, random_state=0)
tree.fit(X, buys)
print(export_text(tree, feature_names=["student", "visited"]))
print(tree.tree_.impurity.round(3))
print(tree.cost_complexity_pruning_path(X, buys).ccp_alphas.round(3))`}
          output={`|--- visited <= 0.50
|   |--- class: 0
|--- visited >  0.50
|   |--- student <= 0.50
|   |   |--- class: 0
|   |--- student >  0.50
|   |   |--- class: 1

[0.5   0.    0.444 0.444 0.   ]
[0.    0.167 0.167]`}
          highlightLines={[9, 10]}
        />
        <p>
          “visited &lt;= 0.50” means the answer was no. The last line lists the leaf prices at which something gets cut. Pruning needs more than eight
          rows to choose a price, so the next example uses 400 made-up points.
        </p>
        <CodeBlock
          title="Prune with cross-validation"
          code={`from sklearn.datasets import make_moons
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.tree import DecisionTreeClassifier

X, y = make_moons(n_samples=400, noise=0.45, random_state=0)
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

full = DecisionTreeClassifier(random_state=0).fit(X_train, y_train)
print(full.get_n_leaves(), round(full.score(X_train, y_train), 2), round(full.score(X_test, y_test), 2))

# the prices (alphas) at which the full tree loses another branch
path = full.cost_complexity_pruning_path(X_train, y_train)
search = GridSearchCV(DecisionTreeClassifier(random_state=0),
                      {"ccp_alpha": path.ccp_alphas}, cv=5)
search.fit(X_train, y_train)
best = search.best_estimator_
print(best.get_n_leaves(), round(best.score(X_train, y_train), 2), round(best.score(X_test, y_test), 2))`}
          output={`55 1.0 0.79
3 0.84 0.85`}
          highlightLines={[12, 13, 14]}
        />
        <CompareTable
          head={["Strength", "Weakness"]}
          rows={[
            ["Rules you can read and explain to anyone", "High variance: a small change in data can reshape the tree"],
            ["No scaling needed; odd extreme values in the features matter little", "Slanted patterns need a staircase of boxes"],
            [
              "Handles features that work together, and numbers beside categories (scikit-learn's basic tree needs text turned into numbers)",
              "Greedy, so not always the best tree",
            ],
            ["Fast to predict: one question per level", "Flat steps: no smooth curve, nothing beyond the data"],
          ]}
        />
        <Callout kind="tip">
          <p>
            Asked how to improve one tree? Say: tune depth, leaf size or ccp_alpha with cross-validation. If accuracy matters more than readable rules,
            use many trees (an <strong>ensemble</strong>). A random forest averages them, which lowers variance. Gradient boosting adds them one after
            another, which lowers bias.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is the Gini impurity of a node?", back: "1 − (sum of the squared class shares). It is the chance that two random picks from the node differ." },
            { front: "How do you score a split?", back: "Gain = parent impurity − child impurities averaged by size. Pick the largest gain." },
            { front: "What does a leaf predict?", back: "Classification: the most common class. Regression with squared error: the average." },
            {
              front: "Why does a tree not need feature scaling?",
              back: "A question like x ≤ t uses only the order of the values. Scaling keeps the order, so the groups stay the same.",
            },
            {
              front: "Why does a deep tree change so much with new data?",
              back: "A change in an early question changes every question below it. Small leaves also follow noise. This is high variance.",
            },
            {
              front: "100% training accuracy. Is the tree good?",
              back: "Not shown. A full tree can memorise noise. Check on unseen data, then limit depth or leaf size, or prune.",
            },
            {
              front: "No single split helps. Can two splits still help?",
              back: "Yes. In the XOR pattern one cut leaves both sides about half and half, but two levels of cuts separate the classes.",
            },
            { front: "A node has 3 buyers and 1 non-buyer. Gini?", back: "1 − 0.75² − 0.25² = 0.375." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/random-forests", title: "Random forests", why: "Many different trees averaged, to calm the high variance." },
            { href: "/machine-learning/gradient-boosting", title: "Gradient boosting", why: "Small trees added one by one, each fixing the misses so far." },
            { href: "/machine-learning/bias-variance", title: "Bias and variance", why: "Tree depth is a clear dial between the two." },
            { href: "/machine-learning/cross-validation", title: "Cross-validation", why: "How you choose depth, leaf size or ccp_alpha fairly." },
            { href: "/interpretability/readable-models", title: "Models you can read", why: "When a small tree is its own explanation, and when it is not." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Model", body: "A flowchart of questions, one feature each. The leaves are boxes, with one answer per box." },
            { title: "Split score", body: "Gain = parent impurity − size-weighted child impurity. Gini 1 − Σp², entropy −Σp log₂ p." },
            { title: "Greedy growth", body: "Best split for each node, then repeat in the children. Sorting one feature in a node costs about n log n steps." },
            { title: "Overfitting", body: "Deep trees memorise noise. Control with max_depth, min_samples_leaf or ccp_alpha." },
            { title: "Regression", body: "Impurity = variance, leaf = average. The fit is flat steps and cannot go beyond the training values." },
            { title: "Scaling", body: "Not needed. A strictly monotone change of a feature groups the training rows the same way." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Gini impurity or entropy: which would you use and does it matter?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it rarely matters. I would use Gini and spend my effort on depth and leaf size.
                </p>
                <p>
                  Both are zero for pure nodes, largest for even mixes and strictly concave (a curve that bulges upward), so they rank splits almost
                  the same way. Studies find they disagree on only a few percent of splits. Gini avoids logarithms and is scikit-learn&apos;s default.
                  Entropy has a meaning from information theory (information gain).
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Do decision trees need feature scaling or normalization?",
            a: (
              <p>
                <strong>In short:</strong> no. A split <Tex>{String.raw`x_j \le t`}</Tex> depends only on the order of the values of{" "}
                <Tex>{String.raw`x_j`}</Tex>. So any strictly monotone change (standardizing, log, rank) gives the same groups of training rows, with
                changed thresholds. Scaling matters for models that use distances or gradients.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does a tree find the best threshold for a continuous feature efficiently?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> sort once, then walk along the values and update the counts as you go.
                </p>
                <p>
                  Sort the node&apos;s points by that feature (O(n log n), meaning the work grows a little faster than the number of points n). Then
                  move one point at a time from the right child to the left, updating class counts (or running sums of y and y²) in O(1), a fixed small
                  cost. Score each boundary between different values and use the midpoint. That is O(n log n) per feature per node. Histogram methods
                  (LightGBM, scikit-learn&apos;s HistGradientBoosting) first group the values into bins, so each node costs about O(n + bins).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why is misclassification rate a poor criterion for growing a tree?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it can rate two splits as equal when one is clearly more useful.
                </p>
                <p>
                  Parent (400, 400). Split A gives (300, 100) and (100, 300). Split B gives (200, 400) and (200, 0). Both make 200 mistakes in 800,
                  which is 0.25. But B produced a pure node. Gini sees it: 0.333 for B against 0.375 for A. The reason is that the mistake rate is made
                  of straight lines (piecewise linear), not strictly concave. It is still reasonable for pruning.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why are decision trees called high-variance models, and how do you fix that?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a small change in the data can give a very different tree.
                </p>
                <p>
                  The questions are stacked and chosen greedily. If the root question changes, everything below changes. Deep trees also fit noise.
                  Fixes: limit depth or leaf size, prune with a price chosen by cross-validation, or average many trees that differ from each other
                  (bagging, random forests). Averaging lowers variance without adding much bias.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What does a regression tree leaf predict, and what is minimized when choosing splits?",
            a: (
              <p>
                With squared error, the leaf predicts the average of its training values. The split minimizes the total squared miss inside the two
                children, which is the same as reducing variance the most. With absolute error, the leaf predicts the median. The result is a set of
                flat steps, so it cannot go beyond the range of the training values.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Explain cost-complexity pruning and how you would choose α.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> charge α for every leaf, cut the branches that are not worth it, and pick α on held-back data.
                </p>
                <p>
                  Grow a full tree, then minimize <Tex>{String.raw`R_\alpha(T) = R(T) + \alpha |T|`}</Tex> over its subtrees, where |T| is the number
                  of leaves. For every inside node compute <Tex>{String.raw`g(t) = (R(t) - R(T_t))/(|T_t| - 1)`}</Tex>. Collapse the node with the
                  smallest g (the weakest link), and repeat. This gives a sequence of smaller and smaller trees, each best for a range of α. Choose α
                  by cross-validation (in scikit-learn, <code>cost_complexity_pruning_path</code> then a grid search on <code>ccp_alpha</code>). The
                  one-standard-error rule prefers the simplest tree whose score is within one standard error of the best.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Can a greedy tree fail on a problem that a depth-2 tree solves perfectly? Give an example.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> yes, on XOR, where the two features matter only together.
                </p>
                <p>
                  Put points in four quadrants and label them by the sign of x₁·x₂. Any one threshold leaves each child close to 50/50, so the first
                  gain is near zero and a rule like min_impurity_decrease stops at the root. Yet cutting x₁ at 0 and then x₂ at 0 is perfect. Remedies:
                  let the tree grow deeper and prune back, or use ensembles whose trees have at least two levels. One-question trees cannot capture
                  XOR.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
