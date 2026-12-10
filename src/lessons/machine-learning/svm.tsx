import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { LiftToThirdDimension, MarginExplorer, RbfBoundary, SoftMargin } from "./widgets/svm";

export default function Lesson() {
  return (
    <>
      <Lead>
        Many lines can separate two classes; a support vector machine picks the one with the widest empty street between them. Only the
        few points touching that street matter, which makes the model sparse and robust. Add a slack penalty for noisy data and a kernel
        for curved boundaries, and you have the classic SVM.
      </Lead>

      <Section id="max-margin" title="The widest street" eyebrow="Basics">
        <p>
          For a line <Tex>{String.raw`w^\top x + b = 0`}</Tex> the distance from a point to the line is <Tex>{String.raw`|w^\top x + b|/\lVert w\rVert`}</Tex>.
          The <strong>margin</strong> is the gap between the two classes measured through the closest points on each side. Rescale{" "}
          <Tex>w</Tex> and <Tex>b</Tex> so the closest points satisfy <Tex>{String.raw`y_i(w^\top x_i + b) = 1`}</Tex> (labels{" "}
          <Tex>{String.raw`y_i \in \{-1,+1\}`}</Tex>); the street is then exactly <Tex>{String.raw`2/\lVert w\rVert`}</Tex> wide, so maximising the
          margin means minimising <Tex>{String.raw`\lVert w\rVert`}</Tex>.
        </p>
        <Formula
          tex={String.raw`\min_{w,b}\ \tfrac12\lVert w\rVert^2 \quad\text{s.t.}\quad y_i\,(w^\top x_i + b)\ \ge\ 1\ \ \forall i`}
          label="Hard-margin SVM (primal)"
          where={[
            [String.raw`w`, "normal vector of the separating hyperplane"],
            [String.raw`2/\lVert w\rVert`, "street width"],
            [String.raw`y_i \in \{-1,+1\}`, "class labels"],
          ]}
        />
        <p>
          Try it. Drag the two violet handles to reposition the line, or drag any point; the street grows until it touches the nearest
          points. Turn on the SVM solution to compare with the true optimum.
        </p>
        <MarginExplorer />
        <Callout kind="intuition" title="Only the rim matters">
          Drag a point that is far from the street: nothing changes, not even the optimal line. Move one of the ringed points and the
          whole solution shifts. Those boundary points are the <em>support vectors</em>; the rest of the data could be deleted without
          changing the model.
        </Callout>
        <QuickCheck
          question="A hard-margin SVM is trained, then you delete every training point that is not a support vector and retrain. What happens to the decision boundary?"
          options={["It rotates slightly", "It is exactly the same", "The margin gets wider", "The model becomes unstable"]}
          answer={1}
          explanation="The solution is determined entirely by the support vectors (the points with nonzero dual multipliers). Removing non-support points leaves every constraint that matters intact, so the same w and b remain optimal."
        />
      </Section>

      <Section id="soft-margin" title="Soft margins and the hinge loss" eyebrow="Real data">
        <p>
          Real classes overlap, so a perfectly clean street may not exist. The soft-margin SVM lets points violate the margin and charges
          them their <strong>hinge loss</strong>: zero if the point is outside the street on the correct side, growing linearly as it
          moves inside or across.
        </p>
        <Formula
          tex={String.raw`\min_{w,b}\ \tfrac12\lVert w\rVert^2 + C\sum_{i=1}^{n}\underbrace{\max\!\big(0,\ 1 - y_i(w^\top x_i + b)\big)}_{\xi_i\ \text{(hinge loss / slack)}}`}
          label="Soft-margin SVM (primal)"
          where={[
            [String.raw`\xi_i`, "slack of point i; 0 outside the street, above 1 if misclassified"],
            [String.raw`C`, "price of slack: large C punishes violations, small C prefers a wide street"],
          ]}
        />
        <SoftMargin />
        <Callout kind="tip" title="C is the inverse of regularisation">
          Small C means strong regularisation (a wide street, more violations, higher bias). Large C approaches the hard-margin SVM
          (narrow street, fits the noise, higher variance). Choose it by cross-validation on a log grid such as 10<sup>-2</sup> to 10<sup>3</sup>.
        </Callout>
        <QuickCheck
          question="Moving C from 0.01 to 100 on overlapping data. What generally happens?"
          options={[
            "The street widens and training error rises",
            "The street narrows, fewer points violate it, and the model fits noise more closely",
            "Nothing: C only affects the speed of training",
            "The number of features doubles",
          ]}
          answer={1}
          explanation="Larger C makes each unit of slack more expensive, so the optimiser shrinks the street to push violations toward zero. That lowers training error but can hurt test accuracy."
        />
      </Section>

      <Section id="dual" title="The dual and why support vectors matter" eyebrow="Under the hood">
        <p>
          Solving the optimisation through Lagrange multipliers <Tex>{String.raw`\alpha_i`}</Tex> gives the dual problem. The data enter only through dot
          products <Tex>{String.raw`x_i^\top x_j`}</Tex>, which is exactly what makes kernels possible.
        </p>
        <Formula
          tex={String.raw`\max_{\alpha}\ \sum_i \alpha_i - \tfrac12\sum_{i,j}\alpha_i\alpha_j\,y_i y_j\,K(x_i,x_j) \quad\text{s.t.}\quad 0\le\alpha_i\le C,\ \ \sum_i \alpha_i y_i = 0`}
          label="Dual"
          where={[
            [String.raw`K(x_i,x_j)`, "kernel; the plain dot product for a linear SVM"],
            [String.raw`w = \sum_i \alpha_i y_i x_i`, "weights are a combination of training points"],
          ]}
        >
          Prediction is <Tex>{String.raw`f(x)=\sum_i \alpha_i y_i K(x_i,x)+b`}</Tex>, then take the sign.
        </Formula>
        <p>The KKT conditions sort every point into one of three groups:</p>
        <CompareTable
          head={["Multiplier", "Margin condition", "Role"]}
          rows={[
            [<Tex key="a">{String.raw`\alpha_i = 0`}</Tex>, <Tex key="b">{String.raw`y_i f(x_i) \ge 1`}</Tex>, "Outside the street, irrelevant to the model"],
            [<Tex key="c">{String.raw`0<\alpha_i<C`}</Tex>, <Tex key="d">{String.raw`y_i f(x_i) = 1`}</Tex>, "Exactly on the street edge: a free support vector"],
            [<Tex key="e">{String.raw`\alpha_i = C`}</Tex>, <Tex key="f">{String.raw`y_i f(x_i) \le 1`}</Tex>, "Inside the street or misclassified: a bounded support vector"],
          ]}
        />
        <p>
          Only points with <Tex>{String.raw`\alpha_i>0`}</Tex> appear in the prediction sum, so prediction cost scales with the number of support vectors,
          not with <Tex>n</Tex>. A very high support-vector fraction is a warning sign: the model is nearly memorising the data.
        </p>
      </Section>

      <Section id="kernels" title="The kernel trick" eyebrow="Advanced">
        <p>
          Concentric classes cannot be split by any line. But add a third feature <Tex>{String.raw`z = x^2 + y^2`}</Tex> and the inner disc sits low while the
          outer ring floats high: a flat plane now separates them, and projected back down that plane is a circle. A kernel computes the
          dot product in such a lifted space <em>without ever building the lifted features</em>.
        </p>
        <LiftToThirdDimension />
        <Formula
          tex={String.raw`K(x,x')=\varphi(x)^\top\varphi(x') \qquad K_{\text{RBF}}(x,x')=\exp\!\big(-\gamma\,\lVert x-x'\rVert^2\big)`}
          label="Kernel and the RBF kernel"
          where={[
            [String.raw`\varphi`, "feature map (implicit, can be infinite-dimensional for RBF)"],
            [String.raw`\gamma`, "inverse width: bigger gamma means a more local kernel"],
          ]}
        />
        <p>
          Use the dials below on a data set no line can separate. A tiny <Tex>{String.raw`\gamma`}</Tex> behaves almost linearly; a huge <Tex>{String.raw`\gamma`}</Tex> draws
          a small island around every training point. <Tex>C</Tex> then controls how much slack the surface may buy.
        </p>
        <RbfBoundary />
        <Callout kind="pitfall" title="Scale your features first">
          RBF and linear kernels both rely on distances and dot products, so a feature measured in thousands drowns out one measured in
          fractions. Always standardise (zero mean, unit variance) inside a pipeline, fitting the scaler on the training fold only.
        </Callout>
        <QuickCheck
          question="An RBF SVM scores 100% on training data and 71% on validation data. Which change most plausibly helps?"
          options={["Increase gamma", "Increase C", "Decrease gamma and/or decrease C", "Remove feature scaling"]}
          answer={2}
          explanation="Perfect training accuracy with poor validation accuracy is overfitting. A smaller gamma gives a smoother, less local boundary and a smaller C tolerates more slack; either reduces variance."
        />
      </Section>

      <Section id="practice" title="In practice" eyebrow="Applied">
        <CodeBlock
          lang="python"
          title="RBF SVM with scaling and a grid search"
          code={`from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.model_selection import GridSearchCV

pipe = make_pipeline(StandardScaler(), SVC(kernel="rbf"))
grid = {
    "svc__C": [0.1, 1, 10, 100],
    "svc__gamma": [0.01, 0.1, 1, "scale"],
}
search = GridSearchCV(pipe, grid, cv=5, scoring="f1_macro")
search.fit(X_train, y_train)

print(search.best_params_)
print("n support vectors:", search.best_estimator_["svc"].n_support_)`}
        />
        <p>
          In scikit-learn, <code>gamma=&quot;scale&quot;</code> uses <code>1 / (n_features * X.var())</code>, a sensible default. SVC does not output probabilities by
          default; <code>probability=True</code> adds an internal cross-validated Platt scaling step, which is slow. For hundreds of thousands
          of rows, switch to <code>LinearSVC</code> or <code>SGDClassifier(loss=&quot;hinge&quot;)</code>: kernel SVM training is roughly quadratic in <Tex>n</Tex>.
        </p>
        <CompareTable
          caption="SVM versus logistic regression"
          head={["", "Linear SVM", "Logistic regression"]}
          rows={[
            ["Loss", "Hinge: exactly zero beyond the margin", "Log loss: never exactly zero"],
            ["Depends on", "Only support vectors", "Every training point"],
            ["Outputs", "Signed distance to the boundary", "Calibrated probabilities"],
            ["Nonlinearity", "Kernels (costly for large n)", "Needs hand-made features"],
            ["Best when", "Medium n, clean margin, many features", "Need probabilities or very large n"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Margin", body: "Street width is 2/||w|| when the closest points satisfy y(w.x+b) = 1. Maximise it by minimising ||w||." },
            { title: "Support vectors", body: "Points with alpha > 0 (on or inside the street) alone define the model; everything else can be dropped." },
            { title: "Soft margin", body: "Hinge loss max(0, 1 - y f(x)) plus 1/2||w||^2. Small C = wide street, high bias; large C = narrow street, high variance." },
            { title: "Kernel trick", body: "The dual uses only dot products, so K(x,x') replaces them. RBF: exp(-gamma ||x-x'||^2); big gamma means local, wiggly boundaries." },
            { title: "Practice", body: "Standardise features, tune C and gamma on a log grid with cross-validation, and use LinearSVC for large n." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a support vector?",
            a: "A training point lying on the margin boundary or inside it (or misclassified), with a nonzero dual multiplier. These are the only points that influence the decision boundary and the prediction.",
          },
          {
            level: "Easy",
            q: "Why do SVMs need feature scaling?",
            a: "The margin is a geometric distance and the kernel depends on distances or dot products. A feature with a large numeric range dominates both, so the street is effectively measured along that axis only. Standardise inside a pipeline.",
          },
          {
            level: "Medium",
            q: "Explain the effect of C and gamma on an RBF SVM.",
            a: "C is the cost of margin violations: small C gives a wide, smooth, high-bias model; large C fits training points harder. Gamma sets the kernel width: small gamma gives a smooth, nearly linear surface; large gamma makes each point only influence its neighbourhood, producing islands and overfitting. They interact, so tune them together on a log grid.",
          },
          {
            level: "Medium",
            q: "SVM versus logistic regression: when would you pick each?",
            a: "Both are linear classifiers with different losses: hinge versus log loss. Logistic regression gives calibrated probabilities and scales to huge data. An SVM, especially with a kernel, can model nonlinear boundaries and does well with many features and moderate n, but gives no probabilities natively and trains in roughly O(n^2) to O(n^3) time.",
          },
          {
            level: "Hard",
            q: "What is the kernel trick, and why does it work?",
            a: "The dual problem and the prediction function depend on the inputs only through dot products x_i . x_j. Replace them with K(x_i, x_j) = phi(x_i) . phi(x_j) and you are effectively running a linear SVM in feature space without computing phi. For RBF, phi is infinite-dimensional, yet K costs one exponential. Any symmetric positive semi-definite K (Mercer) corresponds to some phi.",
          },
          {
            level: "Hard",
            q: "Derive why the margin is 2/||w||.",
            a: "Scale w, b so the closest positive and negative points satisfy w.x + b = +1 and -1. The distance from a point x to the plane w.x + b = 0 is |w.x + b|/||w||, so each class is 1/||w|| from the plane and the total street is 2/||w||. Maximising the margin is therefore the same as minimising ||w||, or 1/2||w||^2 for a smooth convex objective.",
          },
        ]}
      />
    </>
  );
}
