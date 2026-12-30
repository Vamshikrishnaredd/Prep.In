import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { LiftToThirdDimension, MarginExplorer, RbfBoundary, SoftMargin } from "./widgets/svm";

/** Red houses at 1 and 2, blue houses at 6 and 7, and a road from 2 to 6. 1 step = 30 px. */
function WidestRoadPicture() {
  return (
    <svg
      viewBox="0 0 260 120"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Two red houses at 1 and 2 and two blue houses at 6 and 7 on a line. A road 4 wide runs from 2 to 6, with its middle at 4."
    >
      <rect x={80} y={28} width={120} height={56} fill="#e4e4e7" />
      <line x1={20} y1={70} x2={245} y2={70} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={140} y1={28} x2={140} y2={84} stroke="#4f46e5" strokeWidth={3} />
      <rect x={43} y={63} width={14} height={14} fill="#dc2626" />
      <rect x={73} y={63} width={14} height={14} fill="#dc2626" />
      <rect x={193} y={63} width={14} height={14} fill="#2563eb" />
      <rect x={223} y={63} width={14} height={14} fill="#2563eb" />
      <text x={140} y={20} fontSize={11} textAnchor="middle" fill="#4338ca">
        border at 4
      </text>
      <text x={140} y={50} fontSize={11} textAnchor="end" dx={-6} fill="#3f3f46">
        road 4 wide
      </text>
      <text x={50} y={96} fontSize={11} textAnchor="middle" fill="#52525b">
        1
      </text>
      <text x={80} y={96} fontSize={11} textAnchor="middle" fill="#52525b">
        2
      </text>
      <text x={200} y={96} fontSize={11} textAnchor="middle" fill="#52525b">
        6
      </text>
      <text x={230} y={96} fontSize={11} textAnchor="middle" fill="#52525b">
        7
      </text>
      <text x={140} y={113} fontSize={10} textAnchor="middle" fill="#52525b">
        the houses at 2 and 6 touch the road
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Two villages face each other: one with red houses, one with blue houses. You must build a road between them, as wide as you can. Where do
          you put it, so that no house is too close to its middle?
        </p>
        <p>
          A <strong>support vector machine</strong> (SVM) answers this to sort things into two groups. It looks for the widest empty road between the
          groups. A new point gets the colour of the side it falls on.
        </p>
      </Lead>

      <BigIdea
        hook="Put the border in the middle of the widest empty road between the two groups. Only the points touching the road decide where it goes."
        because="A wide road leaves room for new points that land a little off. A point far behind the edge does not limit the width, so it has no say."
      >
        <WidestRoadPicture />
      </BigIdea>

      <Section id="by-hand" title="Four houses on one street" eyebrow="Start here">
        <p>
          Red houses stand at positions 1 and 2 on a line. Blue houses stand at 6 and 7. The border is one point on the line. The road reaches the same
          distance on both sides of it, until it touches a house. Try three borders:
        </p>
        <CompareTable
          head={["Border at", "3", "4", "5"]}
          rows={[
            ["Nearest house", "1 away", "2 away", "1 away"],
            ["Road width", "2", "4", "2"],
          ]}
        />
        <p>
          The border at <strong>4</strong> wins. The road is 4 wide and touches the houses at 2 and 6.
        </p>
        <QuickCheck
          kind="predict"
          question="The blue house at 7 moves far away, to 100. Where does the best border go?"
          options={["Far to the right, towards 50", "A little to the right of 4", "It stays at 4", "To the left of 4"]}
          answer={2}
          explanation="It stays at 4. The road is limited by the closest houses, at 2 and 6. The house at 100 is far behind the edge, so it changes nothing."
        />
        <p>Now move a house that touches the road. The blue house at 6 moves to 5:</p>
        <StepsList
          items={[
            { title: "Find the closest pair", body: "The last red house is at 2. The first blue house is now at 5." },
            { title: "Put the border halfway", body: "(2 + 5) ÷ 2 = 3.5." },
            { title: "Measure the road", body: "5 − 2 = 3. The road became narrower." },
          ]}
        />
        <p>
          One last step. We want a <strong>score</strong> for every position: 0 on the border, −1 on the red edge and +1 on the blue edge. For the first
          four houses the score is 0.5 × position − 2. At 2 it is −1, at 4 it is 0 and at 6 it is +1. A minus score means red. A plus score means blue.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Position of a house", "feature, or input", "x"],
            ["Red or blue, written as −1 or +1", "class label", "y"],
            ["0.5 in the score", "weight", "w"],
            ["−2 in the score", "bias, or intercept", "b"],
            ["The score 0.5x − 2", "decision function", "f(x) = wx + b"],
            ["The border, where the score is 0", "decision boundary", "f(x) = 0"],
            ["Width of the road", "margin", "2 / |w| = 4"],
            ["The houses at 2 and 6", "support vectors", ""],
          ]}
        />
      </Section>

      <Section id="max-margin" title="The widest road, with more inputs" eyebrow="Basics">
        <p>
          With two inputs, each house has two numbers, and the border is a straight line. With more inputs it is a flat sheet, called a{" "}
          <strong>hyperplane</strong>. The score is still “weights times inputs, plus b”. We write it <Tex>{String.raw`w^\top x + b`}</Tex>, where{" "}
          <Tex>{String.raw`w^\top x`}</Tex> means: multiply each input by its weight and add up.
        </p>
        <p>
          The distance from a point to the border is its score without the sign, divided by <Tex>{String.raw`\lVert w\rVert`}</Tex> (the length of the
          list of weights). The closest points score +1 or −1, so each is <Tex>{String.raw`1/\lVert w\rVert`}</Tex> away. The whole road is{" "}
          <Tex>{String.raw`2/\lVert w\rVert`}</Tex> wide. So a wide road means small weights.
        </p>
        <Formula
          tex={String.raw`\min_{w,b}\ \tfrac12\lVert w\rVert^2 \quad\text{s.t.}\quad y_i\,(w^\top x_i + b)\ \ge\ 1\ \ \forall i`}
          label="Hard-margin SVM (primal)"
          where={[
            [String.raw`w`, "the weights; they point straight across the road"],
            [String.raw`\min_{w,b}`, "choose w and b to make this as small as possible"],
            [String.raw`\text{s.t.}`, "“subject to”: while obeying this rule"],
            [String.raw`y_i \in \{-1,+1\}`, "the label of point i"],
            [String.raw`\forall i`, "for every point"],
          ]}
        >
          <strong>In words:</strong> make the weights as small as possible, but keep every point on its own side, outside the road. For the four houses,
          w = 0.5 and b = −2, so the road is 2 ÷ 0.5 = 4 wide. A smaller w would push a house inside the road.
        </Formula>
        <p>
          <strong>Hard margin</strong> means that no point may enter the road. In the figure, drag the two violet handles to move your line, or drag any
          point. Try to make your road as wide as possible, then press Snap to compare.
        </p>
        <MarginExplorer />
        <Callout kind="intuition" title="Only the points at the edge matter">
          Drag a point that is far from the road: the best line stays where it was, as long as the point stays outside the road on its own side. Move a
          point that touches the best road, and the answer usually changes. Those edge points are the <em>support vectors</em>.
        </Callout>
        <QuickCheck
          question="A hard-margin SVM is trained. Then you delete every training point that is not a support vector and train again. What happens to the border?"
          options={["It rotates slightly", "It is exactly the same", "The margin gets wider", "The model becomes unstable"]}
          answer={1}
          explanation="Only the support vectors limit the road. The other points were already obeying the rule with room to spare, so the same w and b are still the best."
        />
      </Section>

      <Section id="soft-margin" title="Soft margin: some houses may break the rule" eyebrow="Real data">
        <p>
          Now one stray red house stands at 5, next to the blue village. With a hard margin, the border must squeeze between 5 and 6. The road is only 1
          wide. Is one odd house worth that? A <strong>soft margin</strong> lets a house break the rule and charges a fine for it.
        </p>
        <p>
          The fine is called the <strong>hinge loss</strong>. A house on its own side, outside the road, pays 0. A house inside the road pays more the
          deeper it goes. It pays exactly 1 on the border and more than 1 on the wrong side. The fine is 1 − y × score, or 0 if that is below 0.
        </p>
        <p>
          Take a wide road with score 0.4 × position − 1.8. Its border is at 4.5 and it is 5 wide. The stray house at 5 scores +0.2 but is red, so it
          pays 1 − (−1 × 0.2) = 1.2. The house at 6 scores 0.6, so it pays 0.4. Total fines: 1.6.
        </p>
        <p>
          A number called <strong>C</strong> is the price of one unit of fine. The total cost is ½w² (small for a wide road) plus C × fines.
        </p>
        <CompareTable
          head={["", "Wide road", "Narrow road"]}
          rows={[
            ["Border at", "4.5", "5.5"],
            ["Width", "5", "1"],
            ["½w²", "0.08", "2"],
            ["Fines", "1.6", "0"],
            ["Cost, C = 0.1", "0.24", "2"],
            ["Cost, C = 10", "16.08", "2"],
          ]}
          caption="The lower cost wins. Cheap fines pick the wide road. Expensive fines pick the narrow one."
        />
        <Formula
          tex={String.raw`\min_{w,b}\ \tfrac12\lVert w\rVert^2 + C\sum_{i=1}^{n}\underbrace{\max\!\big(0,\ 1 - y_i(w^\top x_i + b)\big)}_{\xi_i\ \text{(hinge loss / slack)}}`}
          label="Soft-margin SVM (primal)"
          where={[
            [String.raw`\xi_i`, "“xi”, the slack (fine) of point i; 0 if it obeys the rule, above 1 if misclassified"],
            [String.raw`C`, "price of slack: large C punishes rule breaking, small C prefers a wide road"],
            [String.raw`\sum_{i=1}^{n}`, "add up over all n points"],
          ]}
        >
          <strong>In words:</strong> a cost for a narrow road, plus C times all the fines. For the wide road at C = 0.1: 0.08 + 0.1 × 1.6 = 0.24.
        </Formula>
        <QuickCheck
          kind="predict"
          question="You raise C from 0.01 to 100 on data where the two groups overlap. What usually happens?"
          options={[
            "The road widens and more training points are wrong",
            "The road narrows, the total fines shrink, and the border follows odd points more closely",
            "Nothing: C only changes the training speed",
            "The number of inputs doubles",
          ]}
          answer={1}
          explanation="A high C makes rule breaking expensive, so the road shrinks to cut the fines. That fits the training data more tightly, but it can do worse on new data. Try it in the figure below."
        />
        <p>Slide C from left to right. Watch the road width, the fines and the test accuracy (the share of new points it gets right).</p>
        <SoftMargin />
        <Trap
          title="“a large C means strong regularisation”"
          wrong="The model overfits, so raise C from 1 to 100 to hold it back."
          right="Lower C, for example from 1 to 0.1. Choose C by cross-validation (testing on held-back parts of the data) on a log grid (values that grow tenfold) such as 0.01, 0.1, 1, 10, 100, 1000."
          why="C is the price of fines, so it works the opposite way to regularisation (a pull towards a simpler model). Small C means a wide road and a simpler fit. A very small C can be too simple (high bias). A huge C behaves almost like a hard margin and can follow noise (high variance)."
        />
      </Section>

      <Section id="dual" title="Another way to solve it: the dual" eyebrow="Under the hood">
        <p>
          Give every training point a number <Tex>{String.raw`\alpha_i`}</Tex> (“alpha”): how hard it pushes on the road. It is zero for a point that
          does not push. For the four houses, the houses at 2 and 6 get α = 0.125 and the other two get 0.
        </p>
        <p>
          The weight is then built from the points: add up α × label × position. That gives 0.125 × (−1) × 2 + 0.125 × (+1) × 6 = 0.5. Solving for the
          alphas instead of w is called the <strong>dual problem</strong> (the version with w and b is the <strong>primal</strong>). The points appear in it only in pairs, multiplied together. That product is
          called a <strong>dot product</strong>: multiply matching numbers and add.
        </p>
        <Formula
          tex={String.raw`\max_{\alpha}\ \sum_i \alpha_i - \tfrac12\sum_{i,j}\alpha_i\alpha_j\,y_i y_j\,K(x_i,x_j) \quad\text{s.t.}\quad 0\le\alpha_i\le C,\ \ \sum_i \alpha_i y_i = 0`}
          label="Dual"
          where={[
            [String.raw`\alpha_i`, "the push of point i (a Lagrange multiplier)"],
            [String.raw`K(x_i,x_j)`, "the kernel; for a straight border it is the plain dot product"],
            [String.raw`w = \sum_i \alpha_i y_i x_i`, "weights are a mix of training points (plain dot product case)"],
            [String.raw`\sum_i \alpha_i y_i = 0`, "red pushes and blue pushes balance"],
          ]}
        >
          <strong>In words:</strong> find the pushes, each between 0 and C, that make this total as large as possible. A new point x gets the score{" "}
          <Tex>{String.raw`f(x)=\sum_i \alpha_i y_i K(x_i,x)+b`}</Tex>. Its sign gives the class. For the houses: 0.125 × 6x − 0.125 × 2x − 2 = 0.5x − 2.
        </Formula>
        <p>
          The rules that the best answer must obey are called the <strong>KKT conditions</strong>. They put every training point in one of three
          groups:
        </p>
        <CompareTable
          head={["Multiplier", "Margin condition", "Role"]}
          rows={[
            [<Tex key="a">{String.raw`\alpha_i = 0`}</Tex>, <Tex key="b">{String.raw`y_i f(x_i) \ge 1`}</Tex>, "Obeys the rule; does not shape the model"],
            [<Tex key="c">{String.raw`0<\alpha_i<C`}</Tex>, <Tex key="d">{String.raw`y_i f(x_i) = 1`}</Tex>, "Exactly on the road edge: a free support vector"],
            [<Tex key="e">{String.raw`\alpha_i = C`}</Tex>, <Tex key="f">{String.raw`y_i f(x_i) \le 1`}</Tex>, "On the edge, inside or wrong side: a bounded support vector"],
          ]}
          caption="y × f(x) is at least 1 when a point is on its own side, on the edge or beyond it."
        />
        <p>
          Only points with α above 0 appear in the score. So with a kernel, predicting takes longer when there are more support vectors. If most of your
          data are support vectors, be careful: the classes may overlap a lot, C may be very small, or the model may be memorising.
        </p>
      </Section>

      <Section id="kernels" title="The kernel trick: add a new number" eyebrow="Advanced">
        <p>
          New case. Red houses stand at −1 and 1. Blue houses stand at −3 and 3. Red is in the middle, so no single border on the line can separate
          them. Now give each house a second number: its position squared.
        </p>
        <CompareTable
          head={["Position x", "−3", "−1", "1", "3"]}
          rows={[
            ["Colour", "blue", "red", "red", "blue"],
            ["New x²", "9", "1", "1", "9"],
          ]}
        />
        <p>
          Red houses now sit at height 1 and blue houses at height 9. One border at x² = 5 separates them, with a road from 1 to 9. Back on the original
          line, x² = 5 means two borders, at about −2.24 and 2.24. A flat border in the new space is a bent one in the old space.
        </p>
        <p>
          In two dimensions, picture blue points in a disc and orange points in a ring around it. No straight line splits them. Add the height{" "}
          <Tex>{String.raw`z = x^2 + y^2`}</Tex> (here y is the second position, not the label). The disc stays low, the ring rises, and a flat sheet
          fits between them.
        </p>
        <p>Set “Lift amount” to 1, then move the plane height. Look for the circle that the flat sheet makes on the floor.</p>
        <LiftToThirdDimension />
        <p>
          Making many new numbers is expensive. But the dual only needs dot products. A <strong>kernel</strong> is a shortcut that gives the dot
          product in the new space without building the new numbers. For our line, the shortcut is x × x′ + x² × x′². For x = 1 and x′ = 3 it gives 3 +
          9 = 12. That equals (1, 1) · (3, 9) = 12. This is the <strong>kernel trick</strong>.
        </p>
        <p>
          The most common kernel is the <strong>RBF</strong> (radial basis function). It measures how alike two points are: 1 for the same point, near 0
          for points far apart.
        </p>
        <Formula
          tex={String.raw`K(x,x')=\varphi(x)^\top\varphi(x') \qquad K_{\text{RBF}}(x,x')=\exp\!\big(-\gamma\,\lVert x-x'\rVert^2\big)`}
          label="Kernel and the RBF kernel"
          where={[
            [String.raw`x,\ x'`, "two points"],
            [String.raw`\varphi`, "“phi”, the feature map: it builds the new numbers (infinitely many for RBF)"],
            [String.raw`\lVert x-x'\rVert`, "the distance between the two points"],
            [String.raw`\gamma`, "“gamma”: bigger means each point reaches less far"],
            [String.raw`\exp(u)`, "e (about 2.718) to the power u"],
          ]}
        >
          <strong>In words:</strong> alikeness falls quickly as the distance grows. With γ = 1, points 1 apart score 0.37. Points 3 apart score about
          0.0001.
        </Formula>
        <p>
          Try the two controls. A tiny γ gives an almost straight border. A huge γ draws a small island around single points. C still sets the price of
          rule breaking.
        </p>
        <RbfBoundary />
        <Trap
          title="“the SVM finds the right scale of each input by itself”"
          wrong="Feed salary in rupees and experience in years. Two people differ by ₹5,000 and 5 years."
          right="Standardise first: subtract each column's average and divide by its spread. Fit the scaler on the training part only, inside a pipeline."
          why="In the squared distance, salary adds 25,000,000 and experience adds 25. Salary decides almost everything. Linear kernels are affected too."
        />
        <QuickCheck
          question="An RBF SVM scores 100% on training data and 71% on validation data (data held back to check it). Which change is most likely to help?"
          options={["Increase gamma", "Increase C", "Decrease gamma and/or decrease C", "Remove feature scaling"]}
          answer={2}
          explanation="Perfect on training and poor on new data is overfitting. A smaller gamma gives a smoother border, and a smaller C allows more rule breaking. Either one helps."
        />
      </Section>

      <Section id="practice" title="In practice" eyebrow="Applied">
        <p>First, the houses. A huge C gives the hard margin. Then the stray red house at 5 is added.</p>
        <CodeBlock
          title="The four houses in Python"
          code={`import numpy as np
from sklearn.svm import SVC

houses = np.array([[1], [2], [6], [7]])
colour = np.array([-1, -1, 1, 1])                # -1 red, +1 blue

road = SVC(kernel="linear", C=1e6).fit(houses, colour)  # huge C: hard margin
w, b = road.coef_[0, 0], road.intercept_[0]
print("border:", round(float(-b / w), 2), " width:", round(float(2 / w), 2))
print("support vectors:", road.support_vectors_.ravel())

# add a stray red house at 5 and try two prices C
houses2 = np.array([[1], [2], [5], [6], [7]])
colour2 = np.array([-1, -1, -1, 1, 1])
for C in [0.1, 10]:
    m = SVC(kernel="linear", C=C).fit(houses2, colour2)
    w, b = m.coef_[0, 0], m.intercept_[0]
    print(f"C={C}: border {-b / w:.2f}, width {2 / w:.2f}")`}
          output={`border: 4.0  width: 4.0
support vectors: [2. 6.]
C=0.1: border 4.50, width 5.00
C=10: border 5.50, width 1.00`}
        />
        <p>
          On real data you do not know the best C and γ. A <strong>grid search</strong> tries every pair and keeps the best one. Here it scores each
          pair by F1, a mark from 0 to 1 that balances false alarms and misses.
        </p>
        <CodeBlock
          lang="python"
          title="RBF SVM with scaling and a grid search"
          code={`from sklearn.datasets import make_moons
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

# 200 points in two curved groups that overlap a little
X, y = make_moons(n_samples=200, noise=0.25, random_state=0)
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

pipe = make_pipeline(StandardScaler(), SVC(kernel="rbf"))
grid = {
    "svc__C": [0.1, 1, 10, 100],
    "svc__gamma": [0.01, 0.1, 1, "scale"],
}
search = GridSearchCV(pipe, grid, cv=5, scoring="f1_macro")
search.fit(X_train, y_train)

print(search.best_params_)
print("support vectors per class:", search.best_estimator_["svc"].n_support_)
print("test F1:", search.score(X_test, y_test).round(3))`}
          output={`{'svc__C': 10, 'svc__gamma': 1}
support vectors per class: [20 19]
test F1: 0.959`}
        />
        <Callout kind="note" title="Going deeper: defaults, probabilities and big data">
          <p>
            <code>gamma=&quot;scale&quot;</code> means <code>1 / (n_features * X.var())</code>, a sensible default (X.var() is the spread of the data).
          </p>
          <p>
            <code>SVC</code> gives scores, not probabilities. <code>probability=True</code> adds Platt scaling (an S-curve fitted to the scores by
            internal cross-validation), which is slow. Since version 1.9, scikit-learn deprecates it (it will be removed) in favour of{" "}
            <code>CalibratedClassifierCV(SVC(), ensemble=False)</code>.
          </p>
          <p>
            Kernel SVM training time grows at least with the square of the number of rows. For hundreds of thousands of rows, use{" "}
            <code>LinearSVC</code> or <code>SGDClassifier(loss=&quot;hinge&quot;)</code>.
          </p>
        </Callout>
        <p>
          <strong>Logistic regression</strong> is the other common way to draw a straight border. It outputs a probability, and its penalty is called log
          loss.
        </p>
        <CompareTable
          caption="SVM versus logistic regression"
          head={["", "Linear SVM", "Logistic regression"]}
          rows={[
            ["Loss", "Hinge: exactly zero beyond the margin", "Log loss: never exactly zero"],
            ["Depends on", "Only support vectors", "Every training point"],
            ["Outputs", "A signed score (grows with distance)", "Probabilities, usually well calibrated"],
            ["Curved borders", "Kernels (costly for many rows)", "Needs hand-made features"],
            ["Best when", "Medium data, clear gap, many features", "You need probabilities or have very many rows"],
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How wide is the road (margin)?", back: "2 ÷ ‖w‖, where ‖w‖ is the length of the weights. A wide road means small weights." },
            { front: "What is the hinge loss?", back: "max(0, 1 − y × score). It is 0 outside the road on the right side, and above 1 on the wrong side." },
            { front: "What does the soft-margin SVM make small?", back: "½‖w‖² + C × (sum of hinge losses)." },
            { front: "Why can you delete the points that are not support vectors?", back: "They obey the rule with room to spare, so they do not limit the road. The same border stays best." },
            { front: "Why does a kernel save work?", back: "The dual needs only dot products. A kernel gives the dot product in a bigger space without building that space." },
            { front: "Does a large C mean strong regularisation?", back: "No, the reverse. Large C: expensive fines, narrow road. Small C: wide road, stronger regularisation." },
            { front: "Can an RBF SVM skip feature scaling?", back: "No. It uses distances, so the column with the biggest numbers would decide almost everything." },
            { front: "Red at 1 and 2, blue at 5 and 7. Best border and road width?", back: "Closest pair: 2 and 5.\nBorder = 3.5, width = 3." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "The same weighted sum and border, but with a probability and a different loss." },
            { href: "/machine-learning/regularization", title: "Regularization", why: "½‖w‖² is the same fee on large weights as in ridge." },
            { href: "/machine-learning/feature-engineering", title: "Feature engineering", why: "Adding x² by hand is what a kernel does for you; scaling lives here too." },
            { href: "/machine-learning/knn", title: "k-nearest neighbours", why: "Another method built on distances, so it needs scaling too." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Margin", body: "Road width is 2/‖w‖ when the closest points satisfy y(w·x + b) = 1. Widen it by making ‖w‖ small." },
            { title: "Support vectors", body: "Points with α > 0 (on the edge, inside the road or on the wrong side) alone define the model." },
            { title: "Soft margin", body: "½‖w‖² plus C × hinge loss max(0, 1 − y f(x)). Small C: wide road, high bias. Large C: narrow road, high variance." },
            { title: "Kernel trick", body: "The dual uses only dot products, so K(x, x′) replaces them. RBF: exp(−γ‖x − x′‖²); big γ means a local, wiggly border." },
            { title: "Practice", body: "Standardise features, tune C and γ on a log grid with cross-validation, and use LinearSVC for very large data." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a support vector?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a training point that touches the road, enters it or is on the wrong side.
                </p>
                <p>These points have a nonzero dual multiplier α. They are the only points that shape the border and the prediction.</p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why do SVMs need feature scaling?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the road width is a distance, so a column with big numbers takes over.
                </p>
                <p>The margin and the kernel depend on distances or dot products. Standardise inside a pipeline.</p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Explain the effect of C and gamma on an RBF SVM.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> C is how much mistakes cost. Gamma is how far each point&apos;s influence reaches (large gamma, short
                  reach).
                </p>
                <p>
                  Small C gives a wide, smooth, high-bias model; large C fits the training points harder. Small gamma gives a smooth, nearly linear
                  border; large gamma makes islands and overfits. They interact, so tune them together on a log grid.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "SVM versus logistic regression: when would you pick each?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> logistic regression when you need probabilities or have huge data; a kernel SVM for curved borders on
                  medium data.
                </p>
                <p>
                  Both linear versions draw a straight border, with different losses: hinge versus log loss. An SVM also does well with many features,
                  but gives no probabilities natively. Kernel training costs roughly O(n²) to O(n³) time, where n is the number of rows.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is the kernel trick, and why does it work?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> get the result of a richer space without ever going there.
                </p>
                <p>
                  The dual problem and the prediction use the inputs only through dot products x_i · x_j. Replace them with K(x_i, x_j) = φ(x_i) ·
                  φ(x_j), and you are running a linear SVM in feature space without computing φ. For RBF, φ has infinitely many numbers, yet K costs one
                  distance and one exponential. Any symmetric positive semi-definite K (Mercer&apos;s condition) matches some φ.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Derive why the margin is 2/||w||.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> each edge is 1/‖w‖ from the border, and there are two edges.
                </p>
                <p>
                  Scale w and b so that the closest positive and negative points satisfy w·x + b = +1 and −1. The distance from a point x to the plane
                  w·x + b = 0 is |w·x + b| / ‖w‖. So each class is 1/‖w‖ from the plane, and the road is 2/‖w‖. Maximising the margin is the same as
                  minimising ‖w‖, or ½‖w‖², which is smooth and convex (a single bowl).
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
