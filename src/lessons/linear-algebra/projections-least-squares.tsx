import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ClosestPointOnLine, NormalEquationsMeters, ProjectionMatrixLab, RegressionAsProjection } from "./widgets/projections-least-squares";

/** A road along (2, 1), a house at (3, 4) and the closest point (4, 2). 1 square = 40 px, (0, 0) is at (30, 180). */
function HouseAndRoadPicture() {
  return (
    <svg
      viewBox="0 0 260 200"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A slanted road and a house above it. The shortest path from the house meets the road at a right angle. The path straight down is longer."
    >
      <line x1={30} y1={180} x2={250} y2={70} stroke="#4f46e5" strokeWidth={3} />
      <line x1={150} y1={20} x2={150} y2={120} stroke="#a1a1aa" strokeWidth={1.5} strokeDasharray="2 4" />
      <line x1={150} y1={20} x2={190} y2={100} stroke="#ea580c" strokeWidth={2.5} strokeDasharray="6 4" />
      <polyline points="181,104 177,96 186,91" fill="none" stroke="#ea580c" strokeWidth={1.5} />
      <circle cx={30} cy={180} r={4} fill="#18181b" />
      <circle cx={150} cy={20} r={5} fill="#18181b" />
      <circle cx={190} cy={100} r={5} fill="#ea580c" />
      <text x={140} y={20} fontSize={11} textAnchor="end" fill="#18181b">
        house (3, 4)
      </text>
      <text x={178} y={56} fontSize={11} fill="#c2410c">
        2.24
      </text>
      <text x={143} y={74} fontSize={11} textAnchor="end" fill="#52525b">
        2.5
      </text>
      <text x={203} y={128} fontSize={11} textAnchor="middle" fill="#c2410c">
        closest (4, 2)
      </text>
      <text x={248} y={94} fontSize={11} textAnchor="end" fill="#4338ca">
        road
      </text>
      <text x={40} y={194} fontSize={10} fill="#52525b">
        start (0, 0)
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Your house stands a little way off a straight road. You want the shortest walk to it. Which spot on the road do you head for?
        </p>
        <p>
          The same question hides inside <strong>linear regression</strong>, the method that draws a best straight line through data. There the
          “road” is everything your model can predict, and the “house” is what really happened. The best model is the closest spot.
        </p>
      </Lead>

      <BigIdea
        hook="The closest point is where your path meets the road at a right angle. Best fit is that same closest point."
        because="If your path leaned along the road, you could slide a little that way and make the walk shorter. At a right angle there is nothing left to gain."
      >
        <HouseAndRoadPicture />
      </BigIdea>

      <Section id="by-hand" title="From a house to a road" eyebrow="Start here">
        <p>
          On a map, 1 square is 100 m. A road starts at (0, 0) and runs along the arrow <strong>a = (2, 1)</strong>: 2 squares right for every 1
          square up. Your house is at <strong>b = (3, 4)</strong>.
        </p>
        <QuickCheck
          kind="predict"
          question="At the closest point of the road, how does your path meet the road?"
          options={["At a right angle", "Straight up and down on the map", "Straight left and right on the map", "Any angle: it depends on the house"]}
          answer={0}
          explanation="At a right angle. The numbers below show it for this road and this house."
        />
        <p>
          Every spot on the road is some number <strong>w</strong> times (2, 1). The gap is the house minus the spot. To compare walks, we square the
          two parts of the gap and add them.
        </p>
        <CompareTable
          head={["w", "Spot", "Gap", "Distance²"]}
          rows={[
            ["1", "(2, 1)", "(1, 3)", "10"],
            ["2", "(4, 2)", "(−1, 2)", "5"],
            ["3", "(6, 3)", "(−3, 1)", "10"],
          ]}
        />
        <p>
          The walk is shortest at w = 2. The distance is √5 ≈ 2.24 squares, about 224 m. Now test the angle. Multiply matching entries of the road
          (2, 1) and the path (−1, 2), then add: 2 × (−1) + 1 × 2 = <strong>0</strong>. A result of 0 means a right angle.
        </p>
        <p>There is also a quick way to get w, with no guessing:</p>
        <ul>
          <li>House with road: b · a = 3 × 2 + 4 × 1 = 10.</li>
          <li>Road with itself: a · a = 2 × 2 + 1 × 1 = 5.</li>
          <li>
            Divide: w = 10 ÷ 5 = <strong>2</strong>.
          </li>
        </ul>

        <SubHeading>The surprise: you have fitted a model</SubHeading>
        <p>
          Read the same numbers as data. Point 1 has input x = 2 and real value y = 3. Point 2 has x = 1 and y = 4. The model says: prediction = w ×
          x.
        </p>
        <CompareTable
          head={["w", "Predicts", "Misses", "Sum of sq."]}
          rows={[
            ["1", "2 and 1", "1 and 3", "10"],
            ["2", "4 and 2", "−1 and 2", "5"],
            ["3", "6 and 3", "−3 and 1", "10"],
          ]}
          caption="A miss is the real value minus the prediction. The last column adds up the squared misses."
        />
        <p>
          It is the same table. The best weight is 2 again. Picking the smallest sum of squared misses is called <strong>least squares</strong>. It
          is the right-angle path to the road.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["An arrow, or list of numbers", "vector", "a, b"],
            ["Multiply matching entries, add", "dot product", "a · b or aᵀb"],
            ["The closest spot (4, 2)", "projection (the “shadow”)", "ŷ (“y-hat”)"],
            ["The gap (−1, 2)", "residual, or error", "e = b − ŷ"],
            ["At a right angle (dot product 0)", "perpendicular, or orthogonal", "⟂"],
            ["The best number 2", "least-squares weight", "ŵ (“w-hat”)"],
          ]}
        />
      </Section>

      <Section id="closest-point" title="The closest point on a line" eyebrow="Basics">
        <p>
          The road trick works for any line through (0, 0) and any point. The squared distance <Tex>{String.raw`\|\mathbf b-w\mathbf a\|^2`}</Tex>, as w changes, draws a U-shaped curve (a parabola). At
          its bottom the curve is flat, and there the gap is at a right angle to the line.
        </p>
        <p>
          Drag the orange point along the line. Watch the curve on the right, and stop where the number “gap · a” reads 0.
        </p>
        <ClosestPointOnLine />
        <Formula
          tex={String.raw`\hat w=\frac{\mathbf a^\top \mathbf b}{\mathbf a^\top \mathbf a},\qquad \mathrm{proj}_{\mathbf a}(\mathbf b)=\hat w\,\mathbf a,\qquad \mathbf a^\top(\mathbf b-\hat w\,\mathbf a)=0`}
          label="Projection onto a line"
          where={[
            [String.raw`\mathbf a`, "the direction of the line (the road, not all zeros)"],
            [String.raw`\mathbf b`, "the point you start from (the house)"],
            [String.raw`\mathbf a^\top \mathbf b`, "dot product of a and b; ᵀ (“transpose”) lays a on its side"],
            [String.raw`\hat w`, "“w-hat”: the best multiple of a"],
            [String.raw`\mathrm{proj}`, "projection"],
          ]}
        >
          <strong>In words:</strong> w = 10 ÷ 5 = 2, so the closest point is 2 × (2, 1) = (4, 2). The leftover (−1, 2) has dot product 0 with (2, 1).
        </Formula>
        <QuickCheck
          question={<>Project b = (2, 4) onto the line through a = (1, 1). What is the projected point?</>}
          options={["(2, 2)", "(3, 3)", "(4, 4)", "(1, 1)"]}
          answer={1}
          explanation="w = (2 + 4) ÷ 2 = 3. The point is 3 × (1, 1) = (3, 3). Check: the gap (2, 4) − (3, 3) = (−1, 1) has dot product −1 + 1 = 0 with a."
        />
      </Section>

      <Section id="regression-as-projection" title="Regression is a projection" eyebrow="Core idea">
        <p>
          Now use three data points. Write the three real values as one list, <Tex>{String.raw`\mathbf y=(y_1,y_2,y_3)`}</Tex>. That list is one point
          in a 3-D space (<Tex>{String.raw`\mathbb R^3`}</Tex>), with one axis per data point.
        </p>
        <p>
          The model is a line: prediction = β₀ + β₁ × x. In symbols: <Tex>{String.raw`X\beta=\beta_0\mathbf 1+\beta_1\mathbf x`}</Tex>. Here β (“beta”) means the weights: β₀ is the start, β₁ the slope. The inputs go
          in a table <Tex>X</Tex> with two columns: all 1s, and the x values. Each column is an arrow in the same 3-D space.
        </p>
        <p>
          Any prediction is β₀ times the first arrow plus β₁ times the second. All such points form a flat sheet, a plane. It is called the{" "}
          <strong>column space</strong> of X: everything the columns can build. Real data is usually noisy, so y sticks out off the plane. The best you
          can do is the point of the plane closest to y.
        </p>
        <p>Drag the data on the left. Then turn the 3-D view until you see the right angle.</p>
        <RegressionAsProjection />
        <p>
          The starting data is x = (0, 1, 2) and y = (0.5, 2.5, 2). The best line is about 0.92 + 0.75x. The misses are about (−0.42, 0.83, −0.42).
        </p>
        <Callout kind="intuition" title="Why squares and right angles go together">
          The squared length of the gap y − Xβ is the sum of the squared misses. The closest point of a flat sheet is always where the gap meets it at a
          right angle. So “make the sum of squares small” and “make the gap perpendicular to every column” say the same thing. If you add up the sizes
          of the misses instead (absolute error), this picture is lost: no dot products, and no direct formula.
        </Callout>
        <Trap
          title="“least squares measures each dot’s distance at a right angle to the line”"
          wrong="On the x–y plot, draw a path from each dot to the line, at a right angle. Make those short."
          right="On that plot the misses are vertical. With the line y = 2x, the dot (2, 3) misses by −1 and the dot (1, 4) misses by 2."
          why="The right angle lives in the other picture, with one axis per data point. There y = (3, 4) is one point, and it drops onto (4, 2)."
        />
        <Callout kind="note" title="Two facts you can read off the figure">
          The misses have dot product 0 with each column. For the column of 1s, that says the misses add up to 0. For the x column, add that first fact. Then the
          misses do not rise or fall with x in your data: they are uncorrelated with x. Both hold for every least-squares fit
          with a column of 1s, even when the model is poor.
        </Callout>
      </Section>

      <Section id="normal-equations" title="The normal equations" eyebrow="Core idea">
        <p>
          At the closest point, the gap <Tex>{String.raw`\mathbf e=\mathbf y-X\beta`}</Tex> is at a right angle to every column. That gives one equation
          per column: <Tex>{String.raw`\mathbf e\perp\text{every column of }X`}</Tex>. Written all at once it is <Tex>{String.raw`X^\top(\mathbf y-X\beta)=\mathbf 0`}</Tex>. Move the terms around and you get the{" "}
          <strong>normal equations</strong>. (“Normal” is an old word for “at a right angle”.)
        </p>
        <p>Move the line by hand until both meters read 0. Each meter is one of these equations.</p>
        <NormalEquationsMeters />
        <Formula
          tex={String.raw`X^\top X\,\hat\beta = X^\top \mathbf y\quad\Longrightarrow\quad \hat\beta=(X^\top X)^{-1}X^\top \mathbf y`}
          label="Normal equations and the least-squares solution"
          where={[
            [String.raw`X\in\mathbb R^{n\times p}`, "the input table: n rows, p columns, no column built from the others"],
            [String.raw`\mathbf y`, "the list of n real values"],
            [String.raw`X^\top`, "X with rows turned into columns"],
            [String.raw`X^\top X`, "p × p table of dot products between columns (the Gram matrix)"],
            [String.raw`X^\top\mathbf y`, "dot product of each column with y: how much they line up"],
            [String.raw`\hat\beta`, "“beta-hat”: the best weights"],
            [String.raw`(\cdot)^{-1}`, "inverse: the matrix that undoes another one"],
          ]}
        >
          <strong>In words:</strong> for the house data, X is one column (2, 1). Then XᵀX = 5 and Xᵀy = 10, so 5w = 10 and w = 2.
        </Formula>
        <Callout kind="note" title="Going deeper: calculus gives the same equations">
          The squared error is <Tex>{String.raw`\|\mathbf y-X\beta\|^2`}</Tex>, where <Tex>{String.raw`\|\cdot\|`}</Tex> means length. Its gradient (the
          list of its slopes, one per weight) is <Tex>{String.raw`-2X^\top(\mathbf y-X\beta)`}</Tex>. At the bottom all slopes are zero, which gives the
          normal equations again.
        </Callout>
        <QuickCheck
          question="X has 100 rows and 3 columns, and no column is built from the others. What is the shape of XᵀX, and how many equations are there?"
          options={["100 × 100, 100 equations", "3 × 3, 3 equations", "3 × 100, 3 equations", "100 × 3, 100 equations"]}
          answer={1}
          explanation="XᵀX is (3 × 100)(100 × 3) = 3 × 3: one equation for each weight. More rows of data change the numbers inside, not the size of the system."
        />
      </Section>

      <Section id="projection-matrix" title="The projection matrix" eyebrow="Advanced">
        <p>
          Is there one table of numbers that sends any point straight to its closest point? Yes. For the road it is (1/5) × [[4, 2], [2, 1]] = [[0.8,
          0.4], [0.4, 0.2]]. It sends the house (3, 4) to (4, 2). It sends (4, 2) to (4, 2), because that point is already on the road.
        </p>
        <p>
          This is the <strong>projection matrix</strong> P. For a whole table, put the best weights back into Xβ:{" "}
          <Tex>{String.raw`\hat{\mathbf y}=X\hat\beta=X(X^\top X)^{-1}X^\top\mathbf y`}</Tex>. For a single column it is{" "}
          <Tex>{String.raw`\mathbf a\mathbf a^\top/\mathbf a^\top\mathbf a`}</Tex>. Then <Tex>{String.raw`\hat{\mathbf y}=P\mathbf y`}</Tex>. Statisticians call
          it the <strong>hat matrix</strong>, because it turns y into ŷ (“puts the hat on y”).
        </p>
        <p>Press “Apply once”, then “Apply again”. Look for what moves the second time.</p>
        <ProjectionMatrixLab />
        <Formula
          tex={String.raw`P=X(X^\top X)^{-1}X^\top,\qquad P^2=P,\qquad P^\top=P,\qquad \operatorname{tr}P=\operatorname{rank}X=p`}
          label="Properties of the hat matrix"
          where={[
            [String.raw`P`, "the projection matrix, so ŷ = Py"],
            [String.raw`X`, "the input table, with p columns, none built from the others"],
            [String.raw`P^2=P`, "projecting twice changes nothing (idempotent)"],
            [String.raw`P^\top=P`, "P is symmetric: this makes the path meet at a right angle"],
            [String.raw`\operatorname{tr}P`, "trace: the sum of the diagonal entries"],
            [String.raw`\operatorname{rank}X`, "how many directions the columns really cover"],
          ]}
        >
          <strong>In words:</strong> for the road, P = [[0.8, 0.4], [0.4, 0.2]]. Its trace is 0.8 + 0.2 = 1, and the road is 1 direction.
        </Formula>
        <p>
          The other part is <Tex>{String.raw`I-P`}</Tex>, where <Tex>I</Tex> is the matrix that changes nothing. It gives the gap:{" "}
          <Tex>{String.raw`\mathbf e=(I-P)\mathbf y`}</Tex>. The two parts are at a right angle, so Pythagoras works:{" "}
          <Tex>{String.raw`\|\mathbf y\|^2=\|\hat{\mathbf y}\|^2+\|\mathbf e\|^2`}</Tex>. For the house: 25 = 20 + 5.
        </p>
        <Callout kind="note" title="Going deeper: eigenvalues and leverage">
          An eigenvector is an arrow that keeps its direction, and its eigenvalue is how many times longer it gets. P has only two eigenvalues: 1 for
          arrows in the column space (kept) and 0 for arrows at a right angle to it (removed). The diagonal entries <Tex>{String.raw`h_{ii}`}</Tex> are
          the <strong>leverages</strong>: how strongly point i pulls its own prediction. They add up to p. For the road they are 0.8 and 0.2.
        </Callout>
        <QuickCheck
          question="A matrix M satisfies M² = M but M ≠ Mᵀ. What can you say about it?"
          options={[
            "It is not a projection of any kind",
            "It is an oblique (slanted) projection",
            "It is an orthogonal (right-angle) projection",
            "It must be the identity",
          ]}
          answer={1}
          explanation="M² = M means doing it twice is the same as once, so it is a projection. Without symmetry, the points travel along a slanted path instead of a right-angle one. Least squares always uses the symmetric, right-angle one."
        />
      </Section>

      <Section id="ml-connection" title="From geometry to machine learning" eyebrow="In practice">
        <p>
          The normal equations explain the answer. Computers usually do not solve them that way. They work on X directly, with methods called{" "}
          <strong>QR</strong> or <strong>SVD</strong>, which break X into simpler pieces.
        </p>
        <p>
          Why? Suppose two inputs are nearly copies of each other, like two roads pointing almost the same way. Together they describe the plane badly.
          A tiny change in y can then swing the weights wildly. How badly small errors can grow is measured by the <strong>condition number</strong>{" "}
          <Tex>{String.raw`\kappa`}</Tex> (“kappa”): the largest stretch of X ÷ its smallest. Building <Tex>{String.raw`X^\top X`}</Tex> squares it:{" "}
          <Tex>{String.raw`\kappa(X^\top X)=\kappa(X)^2`}</Tex>. So 100 becomes 10,000.
        </p>
        <p>
          <strong>Ridge regression</strong> calms the weights by also charging for large ones, with a strength λ (“lambda”) that you choose.
        </p>
        <Formula
          label="Ridge regression"
          tex={String.raw`\hat\beta_{\text{ridge}}=(X^\top X+\lambda I)^{-1}X^\top\mathbf y`}
          where={[
            [String.raw`\lambda`, "“lambda”: how strongly large weights are punished, above 0"],
            [String.raw`I`, "identity: 1s on the diagonal, 0s elsewhere"],
          ]}
        >
          <strong>In words:</strong> for the house data with λ = 5, w = 10 ÷ (5 + 5) = 1. Ridge pulls the weight from 2 down towards 0.
        </Formula>
        <p>
          Adding λI raises every eigenvalue of <Tex>{String.raw`X^\top X`}</Tex> by λ. So it can always be inverted, even with more columns than rows
          (p &gt; n), and the condition number falls. The price is a small <strong>bias</strong> (a steady lean): the fit is no longer the exact
          right-angle projection. It is pulled towards zero, most along the weak directions.
        </p>
        <CodeBlock
          lang="python"
          title="The house, then three ways to solve a line fit"
          code={`import numpy as np

# the house and the road
a = np.array([2.0, 1.0])
b = np.array([3.0, 4.0])
w = (b @ a) / (a @ a)
P = np.outer(a, a) / (a @ a)
print(w, P @ b)

# the three points from the 3-D figure
x = np.array([0.0, 1.0, 2.0])
y = np.array([0.5, 2.5, 2.0])
X = np.column_stack([np.ones_like(x), x])   # design matrix [1, x]

# 1) normal equations (fine for teaching, worse numerically)
beta_ne = np.linalg.solve(X.T @ X, X.T @ y)

# 2) lstsq: SVD-based, the one to use
beta_ls, *_ = np.linalg.lstsq(X, y, rcond=None)

# 3) ridge: add lambda * I (usually do not penalize the intercept)
lam = 0.1
beta_r = np.linalg.solve(X.T @ X + lam * np.eye(2), X.T @ y)

e = y - X @ beta_ls
print(np.round(beta_ls, 4), np.allclose(beta_ne, beta_ls))
print(np.round(beta_r, 4))
print(np.round(X.T @ e, 10))   # right angles: ~[0, 0]`}
          output={`2.0 [4. 2.]
[0.9167 0.75  ] True
[0.8811 0.7562]
[0. 0.]`}
        />
        <Trap
          title="“if XᵀX has no inverse, there is no best fit”"
          wrong="Add a second column (4, 2), twice the first. Now XᵀX cannot be inverted, so nothing can be predicted."
          right="The closest point is still (4, 2). Weights (2, 0), (0, 1) and many others all reach it."
          why="A copied column adds no new direction. It happens with duplicated features, or a 0/1 column for every category plus a column of 1s (the dummy-variable trap). Drop a column, use lstsq (it picks the smallest weights, the pseudo-inverse answer), or add ridge."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Where is the closest point of a line or plane?", back: "Where the gap meets it at a right angle: the gap has dot product 0 with every direction in it." },
            { front: "Projection of b onto the line of a?", back: "w = (a · b) ÷ (a · a), and the point is w × a." },
            { front: "The normal equations?", back: "XᵀXβ = Xᵀy. They say Xᵀ(y − Xβ) = 0: the misses are at a right angle to every column." },
            { front: "Why is least squares a projection?", back: "The sum of squared misses is the squared distance from y to the prediction. The smallest one is the closest point the columns can build." },
            { front: "Why not build XᵀX and invert it in code?", back: "It squares the condition number, so small errors grow much more. Use QR or SVD (lstsq) on X." },
            { front: "Are the least-squares misses drawn at a right angle to the line on the x–y plot?", back: "No. They are vertical. The right angle is in the space with one axis per data point." },
            { front: "Two columns are exact copies. Is there still a best prediction?", back: "Yes, one best prediction. But many weight lists give it, and XᵀX has no inverse." },
            { front: "Road along (2, 1), house at (3, 4). Closest point?", back: "w = 10 ÷ 5 = 2, so (4, 2). The gap is (−1, 2), and the distance is √5 ≈ 2.24." },
          ]}
        />
        <Connections
          items={[
            { href: "/linear-algebra/vectors-and-dot-product", title: "Vectors and the dot product", why: "The dot product is the right-angle test used all through this lesson." },
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "The same best line, seen on the x–y plot with its misses." },
            { href: "/machine-learning/regularization", title: "Regularization", why: "Ridge in full: how a fee on large weights calms shaky fits." },
            { href: "/linear-algebra/pca", title: "PCA", why: "There the gaps really are at a right angle to the line in the data plot." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Fitting is projecting", body: "Least squares finds ŷ = Xβ, the closest point to y that the columns of X can build. The misses e = y − ŷ are at a right angle to all of them." },
            { title: "Normal equations", body: "Xᵀe = 0 becomes XᵀXβ = Xᵀy: one equation per column. Setting all slopes of the squared error to zero gives the same." },
            { title: "Hat matrix", body: "P = X(XᵀX)⁻¹Xᵀ is symmetric with P² = P, eigenvalues 0 and 1, and trace p (independent columns). ŷ = Py, e = (I − P)y." },
            { title: "Free facts", body: "With a column of 1s, the misses add to zero and are uncorrelated with every input. Total spread = explained + leftover (SST = SSR + SSE), by Pythagoras." },
            { title: "Numbers and ridge", body: "κ(XᵀX) = κ(X)², so solve with QR or SVD. Ridge adds λI to XᵀX: a little bias for much steadier weights." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain linear regression geometrically.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it finds the closest point to the real values that the model can reach.
                </p>
                <p>
                  The columns of X span a flat subspace of Rⁿ (all the points they can build). The list y is a point of Rⁿ that usually is not in it.
                  Ordinary least squares (OLS) takes the orthogonal projection of y onto that column space. The residual is perpendicular to every
                  column.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Derive the normal equations.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> make the misses at a right angle to every column.
                </p>
                <p>
                  Minimize ‖y − Xβ‖². The gradient is −2Xᵀ(y − Xβ). Setting it to zero gives XᵀXβ = Xᵀy. This is the same as Xᵀ(y − Xβ) = 0. If the
                  columns of X are independent (full column rank), β = (XᵀX)⁻¹Xᵀy.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why do OLS residuals sum to zero when there is an intercept?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the misses are at a right angle to the column of 1s.
                </p>
                <p>
                  The intercept column is all ones, and the residual e is orthogonal to every column. So 1ᵀe = Σeᵢ = 0, where Σ means “add up”. Without
                  an intercept this is not guaranteed.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What are the properties of the hat matrix, and what do its diagonal entries mean?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it turns y into the predictions, and its diagonal shows how much each point pulls its own prediction.
                </p>
                <p>
                  P = X(XᵀX)⁻¹Xᵀ is symmetric and P² = P. So it is an orthogonal projection, with eigenvalues 0 and 1 and trace p (for independent
                  columns). The entry h_ii, between 0 and 1, is the leverage of point i: how much ŷᵢ depends on yᵢ. Points with h_ii far above the
                  average p ÷ n deserve a closer look.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why is inverting XᵀX a bad idea numerically, and what do you do instead?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it makes rounding errors much worse, so work on X itself.
                </p>
                <p>
                  Forming XᵀX squares the condition number, so nearly collinear (almost copied) inputs can lose about twice as many digits. Use a QR
                  factorization (X = QR, with Q’s columns at right angles; solve Rβ = Qᵀy) or an SVD (lstsq). For badly conditioned problems, add ridge.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How does ridge regression change the geometry, and why is XᵀX + λI always invertible?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> ridge pulls the fit towards zero, and adding λ leaves no direction squashed flat.
                </p>
                <p>
                  XᵀX is positive semi-definite: its eigenvalues are 0 or more. Adding λI with λ &gt; 0 raises them all to at least λ, so it is
                  positive definite and invertible, even when p &gt; n. The fit is no longer the exact projection. SVD splits X into directions, each
                  with a stretch σ (“sigma”, the singular value). Along each one the fit is multiplied by σ²/(σ² + λ). So weak, noisy directions are
                  damped the most. For the house data, σ² = 5 and λ = 5 give one half.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
