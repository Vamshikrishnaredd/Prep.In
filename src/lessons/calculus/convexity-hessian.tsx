
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ChordTest, CriticalPointClassifier, IllConditioning, QuadraticExplorer } from "./widgets/convexity-hessian";

/** Left: the bowl x², string from x = 0 to x = 4. Right: a road 5 m, 9 m, 5 m high, with its string. */
function BowlAndRoadPicture() {
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Left: a bowl with a string above it. Right: a road with a hump that pokes up through its string"
    >
      <path d="M13 32 Q65 208 117 32" fill="none" stroke="#4f46e5" strokeWidth={3} />
      <line x1={65} y1={120} x2={117} y2={32} stroke="#ea580c" strokeWidth={2} />
      <line x1={91} y1={76} x2={91} y2={98} stroke="#71717a" strokeWidth={1.5} strokeDasharray="3 3" />
      <circle cx={91} cy={76} r={3.5} fill="#ea580c" />
      <circle cx={91} cy={98} r={3.5} fill="#4f46e5" />
      <path d="M145 100 C165 100 175 60 195 60 C215 60 225 100 245 100" fill="none" stroke="#4f46e5" strokeWidth={3} />
      <line x1={145} y1={100} x2={245} y2={100} stroke="#ea580c" strokeWidth={2} />
      <line x1={195} y1={60} x2={195} y2={100} stroke="#71717a" strokeWidth={1.5} strokeDasharray="3 3" />
      <circle cx={195} cy={60} r={3.5} fill="#4f46e5" />
      <circle cx={195} cy={100} r={3.5} fill="#ea580c" />
      <text x={65} y={14} fontSize={11} textAnchor="middle" fill="#18181b">
        bowl: convex
      </text>
      <text x={195} y={14} fontSize={11} textAnchor="middle" fill="#18181b">
        road: not convex
      </text>
      <text x={85} y={74} fontSize={10} textAnchor="end" fill="#c2410c">
        8
      </text>
      <text x={96} y={111} fontSize={10} fill="#4338ca">
        4
      </text>
      <text x={195} y={52} fontSize={10} textAnchor="middle" fill="#4338ca">
        9
      </text>
      <text x={195} y={115} fontSize={10} textAnchor="middle" fill="#c2410c">
        5
      </text>
      <text x={130} y={144} fontSize={10} textAnchor="middle" fill="#52525b">
        orange = the string
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Drop a ball into a bowl. It always rolls to the same lowest point. Now drop it on a bumpy road. It stops in the nearest dip, which may not be
          the lowest one. How can you tell a bowl from a bumpy road without seeing the whole shape?
        </p>
        <p>
          Training a model is like dropping that ball, to make the error small. So the shape matters.
        </p>
      </Lead>

      <BigIdea
        hook="In a bowl, a string stretched between two points never goes below the surface. Then every dip is the lowest dip."
        because="A bowl only bends upwards, so it has no second, deeper dip."
      >
        <BowlAndRoadPicture />
      </BigIdea>

      <Section id="by-hand" title="A string on a bowl, then on a road" eyebrow="Start here">
        <p>
          Take a bowl whose height is x², which means x × x. Stretch a string from the point at x = 0 to the point at x = 4. The string is a straight
          line. Now compare the two heights in the middle, at x = 2.
        </p>
        <StepsList
          items={[
            { title: "The two ends", body: "At x = 0 the height is 0. At x = 4 it is 16. The string is tied there." },
            { title: "The string in the middle", body: "Halfway between 0 and 16: (0 + 16) ÷ 2 = 8." },
            { title: "The bowl in the middle", body: "2² = 4. The bowl is below the string." },
          ]}
        />
        <QuickCheck
          kind="predict"
          question="A road is 5 m high at 0 km, 9 m high at 2 km and 5 m high at 4 km. You stretch a string from 0 km to 4 km. Is the road at 2 km above or below the string?"
          options={["Above", "Below", "Exactly on it", "Cannot say"]}
          answer={0}
          explanation="Above. Both ends are 5 m high, so the string is 5 m high everywhere. The road is at 9 m and pokes through. So this road is not bowl-shaped."
        />
        <p>
          Be careful with what a test proves. A bowl must pass for <em>every</em> string. So one string that fails proves “not a bowl”. One string that
          passes proves nothing.
        </p>
        <p>
          There is a second test. The <strong>slope</strong> is how much the height changes when x goes up by 1, measured at one point. For x² the slope
          is 2x. It is 0 at x = 0 and 8 at x = 4. So the slope grows by 2 for each step of 1. So the shape keeps bending upwards.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The height at each x", "function", "f(x)"],
            ["The string between two points", "chord", ""],
            ["A shape that passes for every string", "convex function", ""],
            ["The bottom of one dip", "local minimum", ""],
            ["The lowest point of all", "global minimum", ""],
            ["The slope at one point (2x)", "derivative", "f′(x)"],
            ["How fast the slope changes (2)", "second derivative", "f″(x)"],
          ]}
        />
      </Section>

      <Section id="convex" title="What convex means" eyebrow="Basics">
        <p>
          A function is <strong>convex</strong> if the chord between any two points on its graph lies on or above the graph. A point partway along is
          written tx + (1 − t)y. Here t says how much of x to mix in. With t = 0.5 you are exactly halfway.
        </p>
        <Formula
          tex={String.raw`f\big(tx + (1-t)y\big) \;\le\; t\,f(x) + (1-t)\,f(y)`}
          label="Convexity (chord definition)"
          where={[
            ["f", "the function: it gives the height"],
            [String.raw`x,\ y`, "the two places where the string is tied"],
            ["t", "a number from 0 to 1: how far from y towards x"],
            [String.raw`tx+(1-t)y`, "a point between x and y"],
            [String.raw`\le`, "is less than or equal to"],
          ]}
        >
          <strong>In words:</strong> the surface is never higher than the string. For x² with ends 4 and 0 and t = 0.5: f(2) = 4, and the string is 0.5 ×
          16 + 0.5 × 0 = 8. Indeed 4 ≤ 8. 
        </Formula>
        <p>
          With one variable there is the shortcut you saw. Suppose f″ (“f double prime”, the second derivative) exists on an interval. Then f is convex
          there exactly when <Tex>{String.raw`f''(x) \ge 0`}</Tex> at every point. (An interval is an unbroken stretch of the number line.)
        </p>
        <p>
          Pick a curve and drag the dots. Red shading shows where the curve pokes above the chord. It can only appear if the stretch
          contains places with f″ below 0.
        </p>
        <ChordTest />
        <Trap
          title="one string passed, so the function is convex"
          wrong={<p>For x³, tie the string from 0 to 2. In the middle the string is 4 and the curve is 1. It passes, so x³ is convex.</p>}
          right={<p>Tie it from −2 to 0. In the middle the string is −4 and the curve is −1. The curve is above, so x³ is not convex on the whole line.</p>}
          why="Convex is a promise about every string. One failure breaks it."
        />
        <Callout kind="pitfall" title="Three surprises in that figure">
          <Tex>{String.raw`|x|`}</Tex> (x without its sign) is convex, though its sharp corner at 0 has no second derivative.{" "}
          <Tex>{String.raw`x^4`}</Tex> is <strong>strictly convex</strong> (curve strictly below each chord), though <Tex>{String.raw`f''(0)=0`}</Tex>.{" "}
          <Tex>{String.raw`x^3`}</Tex> and <Tex>{String.raw`\sin x`}</Tex> (a wave) are convex only on pieces, such as <Tex>{String.raw`x\ge 0`}</Tex> and{" "}
          <Tex>{String.raw`[\pi, 2\pi]`}</Tex>. So always say <em>where</em>: that region is the <strong>domain</strong>.
        </Callout>
        <QuickCheck
          question={<>A function is convex on the whole number line. At one point <Tex>{String.raw`x_0`}</Tex> its slope is <Tex>{String.raw`f'(x_0)=0`}</Tex>. What can you say?</>}
          options={[
            "x0 is a local minimum, but there might be a lower one elsewhere",
            "x0 is a global minimum",
            "x0 might be a saddle point",
            "Nothing, you also need f'' > 0 at x0",
          ]}
          answer={1}
          explanation="It is a global minimum. A convex curve never goes below its tangent line (the line that touches it with the same slope). At x0 that line is flat, so no point is lower than f(x0). You do not need f'' > 0: x^4 has f''(0) = 0."
        />
      </Section>

      <Section id="hessian" title="The Hessian: how it bends in every direction" eyebrow="Core">
        <p>
          Now use two inputs, x and y. Take the bowl f(x, y) = x² + 3y². Walk along x only: the second derivative is 2. Walk along y
          only: it is 6. This number is the <strong>curvature</strong>, how sharply the surface bends. Both are positive, so this is a bowl.
        </p>
        <p>
          A <strong>partial derivative</strong> is the slope when only one input moves. It is written with ∂ (“partial”). The{" "}
          <strong>Hessian</strong> is the table of all second partial derivatives. For this bowl it is H = [[2, 0], [0, 6]]. The zeros say that moving in y does not change the slope in x.
        </p>
        <p>
          The <strong>eigenvalues</strong> of the Hessian are the curvatures along its own main directions. The directions themselves are its{" "}
          <strong>eigenvectors</strong>. Here the main directions are x and y, so the eigenvalues are 2 and 6.
        </p>
        <p>
          Not every surface is a bowl. Take f = x² − y², shaped like a curved crisp or a mountain pass. From the middle, 1 step along x goes up by 1.
          One step along y goes down by 1. The curvatures are 2 and −2. The middle is neither a dip nor a peak: it is a <strong>saddle</strong>.
        </p>
        <Formula
          tex={String.raw`H_{ij}=\frac{\partial^2 f}{\partial x_i\,\partial x_j},\qquad f \text{ convex} \iff H(x)\succeq 0 \ \ \forall x`}
          label="Second-order convexity test"
          where={[
            [String.raw`H_{ij}`, "the entry of the table in row i, column j"],
            [String.raw`x_i,\ x_j`, "input number i and input number j"],
            [String.raw`\frac{\partial^2 f}{\partial x_i\,\partial x_j}`, "take the slope in one input, then the slope of that in the other"],
            [String.raw`\iff`, "exactly when (each side implies the other)"],
            [String.raw`H(x)\succeq 0`, "positive semidefinite (PSD): every eigenvalue is 0 or more"],
            [String.raw`\forall x`, "at every point x"],
          ]}
        >
          <strong>In words:</strong> convex means exactly that no eigenvalue is negative anywhere. For x² + 3y² they are 2 and 6 at every
          point, so it is convex. This needs second derivatives with no jumps, on a domain with no dents or holes.
        </Formula>
        <p>
          The curvature along any other direction v is <Tex>{String.raw`v^\top H v`}</Tex>. Here v is a step of length 1, and ᵀ (“transpose”) lays the
          list on its side so the multiplication works. For v = (0.6, 0.8) it is 2 × 0.36 + 6 × 0.64 = 4.56.
        </p>
        <p>
          If every eigenvalue is above 0, H is <strong>positive definite</strong> (<Tex>{String.raw`H\succ 0`}</Tex>). If that holds everywhere, the function is strictly convex.
        </p>
        <QuickCheck
          kind="predict"
          question={<>A surface is <Tex>{String.raw`\tfrac12x^\top Hx`}</Tex> with Hessian <Tex>{String.raw`H=\begin{pmatrix}1&3\\3&1\end{pmatrix}`}</Tex>. Both numbers on the diagonal are positive. Is it convex?</>}
          options={["Yes, the diagonal entries are positive", "No: eigenvalues are 4 and -2, it is a saddle", "Yes, the matrix is symmetric", "No: its determinant is positive"]}
          answer={1}
          explanation="No. The eigenvalues are 1 + 3 = 4 and 1 - 3 = -2. The diagonal only checks the x and y directions. The 3s create a slanted direction that goes down. The determinant is 1 - 9 = -8. Try b = 3 in the figure below."
        />
        <p>
          The figure shows <Tex>{String.raw`f=\tfrac12 x^\top H x`}</Tex>, a <strong>quadratic</strong> (only squares and products of two inputs). Its
          Hessian is the same everywhere. Move a, b and c. Watch the shape change between bowl, saddle, dome and flat valley. The flat rings are{" "}
          <strong>contour lines</strong>: points at the same height.
        </p>
        <QuadraticExplorer />
        <Callout kind="intuition" title="Reading the two eigenvalues">
          Both positive: a bowl (lowest point). Both negative: a dome (highest point). One of each: a saddle. One zero and one positive: a flat valley.
          In this figure the lowest points then form a whole line, so it is convex but not strictly. For a 2 × 2 table, a negative{" "}
          <strong>determinant</strong> (ad − bc) already means a saddle.
        </Callout>
      </Section>

      <Section id="critical" title="Flat points: dip, peak or saddle?" eyebrow="Core">
        <p>
          The <strong>gradient</strong> <Tex>{String.raw`\nabla f`}</Tex> (“nabla f”) is the list of all the slopes. It points straight uphill. Where it
          is zero, the ground is flat and a downhill walker stops. Such a place is a <strong>critical point</strong>. The Hessian there says what kind it
          is.
        </p>
        <CompareTable
          head={["Hessian at a critical point", "Verdict"]}
          rows={[
            [<><Tex>{String.raw`H\succ 0`}</Tex>: all eigenvalues positive</>, "local minimum"],
            [<><Tex>{String.raw`H\prec 0`}</Tex>: all eigenvalues negative</>, "local maximum"],
            ["eigenvalues of both signs", "saddle point"],
            ["a zero eigenvalue, and the rest of one sign", "no verdict: look further (x⁴, or a flat valley)"],
          ]}
        />
        <p>Drag the red probe near a critical point. Then read the verdict.</p>
        <CriticalPointClassifier />
        <Callout kind="note" title="Going deeper: Rosenbrock, a hard test for optimizers">
          The Rosenbrock function is a famous test for <strong>optimizers</strong> (methods that search for the lowest point). Its minimum at
          (1, 1) has two positive eigenvalues, but one is about 2500 times the other. So the valley is a very thin, curved banana. That ratio is the
          subject of the next section.
        </Callout>
        <Callout kind="note" title="Going deeper: saddles with very many inputs">
          With <Tex>{String.raw`d`}</Tex> inputs, a critical point has <Tex>{String.raw`d`}</Tex> eigenvalues. Suppose each sign were a coin flip. Then
          the chance that all are positive (a true minimum) is about <Tex>{String.raw`2^{-d}`}</Tex>. A neural network can have millions of inputs to
          tune (its parameters). So almost every critical point of its <strong>loss</strong> (error score) is expected to be a saddle. The minima that do
          exist tend to have similar loss values. So people worry more about saddles and flat stretches than about bad local minima. Two things help to escape. One is noise in the steps (SGD uses a few examples at a time). The other is momentum (keeping some of the last step). This is a rough argument, not a proof.
        </Callout>
      </Section>

      <Section id="conditioning" title="Long narrow bowls: the condition number" eyebrow="Advanced">
        <p>
          <strong>Gradient descent</strong> walks downhill: each step is the gradient times a small number η (“eta”), the <strong>learning rate</strong>.
          In x² + 3y² the y direction is three times as curved as x. A step that suits y is timid for x. A step that suits x may overshoot in y.
        </p>
        <p>
          The <strong>condition number</strong> <Tex>{String.raw`\kappa`}</Tex> (“kappa”) measures this: the biggest curvature divided by the smallest.
          Here it is 6 ÷ 2 = 3. A round bowl has κ = 1.
        </p>
        <p>
          In general, say every eigenvalue, everywhere, lies between m and L, with m above 0. Such a function is <strong>strongly convex</strong> (at
          least m of bend) and <strong>smooth</strong> (at most L). Then κ = L ÷ m. Keep <Tex>{String.raw`\eta<2/L`}</Tex>, or the steep direction can
          blow up. But then, along the flattest direction, each step removes at most a share of about{" "}
          <Tex>{String.raw`\eta m \le 2/\kappa`}</Tex> of the distance left.
        </p>
        <Formula
          tex={String.raw`\text{GD, }\eta=\tfrac{2}{L+m}:\quad \|x_k-x^*\| \le \left(\frac{\kappa-1}{\kappa+1}\right)^{k}\|x_0-x^*\|,\qquad \text{Newton: } x_{k+1}=x_k-H^{-1}\nabla f(x_k)`}
          label="How fast gradient descent closes in, and the Newton step"
          where={[
            ["GD", "short for gradient descent"],
            [String.raw`\eta`, "the learning rate (“eta”)"],
            [String.raw`L,\ m`, "the largest and smallest curvature"],
            [String.raw`\kappa`, "condition number L/m (1 = perfectly round bowl)"],
            [String.raw`x_0,\ x_k,\ x_{k+1}`, "the start, and the position after k or k + 1 steps"],
            [String.raw`x^*`, "“x star”: the lowest point"],
            [String.raw`\|\cdot\|`, "length: here, the distance between two points"],
            [String.raw`H^{-1}\nabla f`, "the gradient divided by the curvature (H⁻¹ is the inverse of H)"],
          ]}
        >
          <strong>In words:</strong> take x² + 3y². Here η = 2 ÷ (6 + 2) = 0.25. The factor is (3 − 1) ÷ (3 + 1) = 0.5. So after each step you are at most
          half as far from the bottom. Newton divides the slope 2x by 2 and the slope 6y by 6. It lands on (0, 0) in one step.
        </Formula>
        <p>
          Push κ up and press play. The orange path zig-zags across the narrow valley and creeps along it. <strong>Newton&apos;s step</strong>{" "}
          divides by the curvature in each main direction. That turns the stretched rings into circles. So on a bowl-shaped quadratic it reaches the
          bottom in one step, whatever κ is.
        </p>
        <IllConditioning />
        <Callout kind="tip" title="Why we do not always use Newton">
          With <Tex>{String.raw`d`}</Tex> inputs the Hessian has d × d entries. That needs <Tex>{String.raw`O(d^2)`}</Tex> memory and{" "}
          <Tex>{String.raw`O(d^3)`}</Tex> time to solve with: too much for large models. So people copy the idea cheaply. <strong>Standardizing</strong> the
          inputs (subtract the average, divide by the spread) usually makes the bowl rounder. <strong>Momentum</strong> keeps part of the last step.{" "}
          <strong>Adam</strong> rescales each parameter&apos;s step, a kind of <strong>preconditioner</strong>. <strong>L-BFGS</strong> estimates
          curvature from recent gradients. <strong>L2 regularization</strong> (the penalty λ × squared weights) adds 2λI (λ is “lambda”) to H, which raises m.
        </Callout>
        <QuickCheck
          question="Linear regression fits a line by making the error small. Its Hessian is XᵀX ÷ n (X is the table of inputs, n rows). You standardize the inputs, then run gradient descent. What happens to this Hessian?"
          options={[
            "Its eigenvalues all become exactly 1",
            "Its condition number usually drops, so one learning rate suits all directions",
            "It becomes indefinite",
            "Nothing: the Hessian does not depend on the data scale",
          ]}
          answer={1}
          explanation="The scales of the inputs set the eigenvalues. After standardizing, every diagonal entry is equal (the table becomes the correlation matrix). That usually, though not always, shrinks the condition number. The eigenvalues are all 1 only if the inputs are uncorrelated (do not move together)."
        />
      </Section>

      <Section id="ml-losses" title="Which training errors are bowls?" eyebrow="In practice">
        <p>
          A model has numbers to tune, called its <strong>parameters</strong> or weights. The loss tells how wrong the model is. The question is whether
          the loss is convex in those numbers.
        </p>
        <CompareTable
          head={["Model / loss", "Convex in the parameters?", "Why"]}
          rows={[
            ["Linear regression (MSE, the average squared error)", "Yes", <>Hessian <Tex key="1">{String.raw`2X^\top X/n \succeq 0`}</Tex></>],
            ["Ridge regression (MSE + λ × squared weights)", "Strongly convex", <>the penalty adds <Tex key="2">{String.raw`2\lambda I`}</Tex>, so every eigenvalue is at least 2λ (λ above 0)</>],
            [
              "Logistic regression (log loss, for yes/no answers)",
              "Yes",
              <>Hessian <Tex key="3">{String.raw`X^\top S X`}</Tex>, <Tex key="3b">{String.raw`S=\mathrm{diag}\big(p_i(1-p_i)\big)\succeq 0`}</Tex> (p: predicted chance)</>,
            ],
            ["Linear SVM (hinge loss + L2)", "Yes", "a maximum of straight-line functions is convex, plus a quadratic; it has a corner at the hinge"],
            ["Lasso (penalty on sizes, L1)", "Yes", "a sum of convex parts; no Hessian at the corners, still convex"],
            ["Neural networks", "No", "layers of curved steps; swapping hidden units gives copies of a solution, and halfway between two copies is usually much worse"],
            ["k-means, GMM via EM, matrix factorization (grouping and splitting methods)", "No", "unknowns multiply each other; many local minima, so the starting point matters"],
          ]}
        />
        <Callout kind="intuition" title="Convex in what?">
          Logistic regression is convex in the weights, not in the inputs. “Convex” is always about the thing you are tuning. It buys you a promise:
          every local minimum is global. If the function is smooth and has a lowest point, gradient descent with a safe step heads there. Deep networks
          are not convex. They often train well anyway, but with no such promise.
        </Callout>
        <p>The code checks a logistic Hessian. Then it measures our bowl and saddle by nudging the inputs a tiny step h.</p>
        <CodeBlock
          lang="python"
          title="Hessians checked with eigenvalues"
          code={`import numpy as np

def logistic_hessian(X, w):
    p = 1 / (1 + np.exp(-X @ w))      # predicted probabilities
    S = np.diag(p * (1 - p))          # weights in (0, 1/4]
    return X.T @ S @ X / len(X)       # H = X^T S X / n

rng = np.random.default_rng(0)
X = rng.normal(size=(200, 3))
w = rng.normal(size=3)

H = logistic_hessian(X, w)
lam = np.linalg.eigvalsh(H)           # symmetric -> use eigvalsh, sorted ascending
print(lam.min() >= -1e-12)            # True: positive semidefinite, so convex
print("condition number:", round(lam.max() / lam.min(), 2))

# For a generic function, take a finite-difference Hessian
def num_hessian(f, x, h=1e-4):
    d = len(x); H = np.zeros((d, d))
    for i in range(d):
        for j in range(d):
            ei, ej = np.eye(d)[i] * h, np.eye(d)[j] * h
            H[i, j] = (f(x+ei+ej) - f(x+ei-ej) - f(x-ei+ej) + f(x-ei-ej)) / (4*h*h)
    return H

bowl = lambda v: v[0]**2 + 3 * v[1]**2
saddle = lambda v: v[0]**2 - v[1]**2
for name, f in [("bowl", bowl), ("saddle", saddle)]:
    ev = np.linalg.eigvalsh(num_hessian(f, np.zeros(2)))
    print(name, "eigenvalues:", ev.round(3))`}
          output={`True
condition number: 2.34
bowl eigenvalues: [2. 6.]
saddle eigenvalues: [-2.  2.]`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer before you turn each card.</p>
        <RecallCards
          cards={[
            { front: "What is the string test for a convex function?", back: "The chord between ANY two points lies on or above the graph: f(tx + (1−t)y) ≤ t f(x) + (1−t) f(y), for t from 0 to 1." },
            { front: "Bowl x², string from x = 0 to x = 4. String and bowl heights at x = 2?", back: "String: (0 + 16) ÷ 2 = 8. Bowl: 2² = 4. The bowl is below the string." },
            { front: "What do the Hessian eigenvalues say at a flat point?", back: "All positive: local minimum. All negative: local maximum. Both signs: saddle. A zero with the rest of one sign: no verdict." },
            { front: "What is the condition number? Find it for x² + 3y².", back: "Largest curvature ÷ smallest (for a bowl). Here 6 ÷ 2 = 3. A round bowl has 1." },
            { front: "Why is a flat point of a convex function the global minimum?", back: "A convex curve never goes below its tangent line. At a flat point that line is level, so nothing is lower." },
            { front: "Why does gradient descent crawl in a long, narrow bowl?", back: "The step must be small enough for the steepest direction. It is then tiny for the flattest direction." },
            { front: "One string lies above the curve. Is the function convex?", back: "Not proved. Every string must pass. One failing string proves “not convex”; one passing string proves nothing." },
            { front: "Strictly convex means f″ > 0 everywhere. True?", back: "No. f″ > 0 everywhere is enough, but not needed: x⁴ is strictly convex and f″(0) = 0." },
          ]}
        />
        <Connections
          items={[
            { href: "/calculus/partial-derivatives-gradients", title: "Partial derivatives and gradients", why: "Where the slopes come from." },
            { href: "/calculus/gradient-descent", title: "Gradient descent", why: "The ball rolling downhill, step by step." },
            { href: "/linear-algebra/eigenvalues-eigenvectors", title: "Eigenvalues and eigenvectors", why: "The curvature directions." },
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "A real model whose loss is convex." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Convex = chords above the graph", body: "f(tx+(1−t)y) ≤ t f(x) + (1−t) f(y). Or H is PSD everywhere. Name the domain." },
            { title: "Convex means local = global", body: "A zero gradient is a global minimum. Strictly convex: at most one." },
            { title: "Eigenvalues are curvatures", body: "All positive: min. All negative: max. Mixed: saddle. A zero with one sign: no verdict." },
            { title: "Many inputs mean saddles", body: "Random signs give about 2^−d chance of a true minimum." },
            { title: "κ = L/m sets the speed", body: "Keep η < 2/L. With η = 2/(L+m), shrink factor (κ−1)/(κ+1). Newton and rescaling help." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Is a function with a single critical point that is a local minimum necessarily globally minimal?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, not with two or more inputs. Convexity is what gives that promise.
                </p>
                <p>
                  Example: f(x, y) = x² + y²(1 + x)³ has exactly one critical point, a local minimum at (0, 0). Yet it goes down without limit. If f is
                  convex, any local minimum is global.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How do you check convexity of a twice-differentiable function?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> check that it never bends downwards, in any direction, anywhere.
                </p>
                <p>
                  Show that the Hessian is positive semidefinite at every point of the convex domain: all eigenvalues 0 or more. You can also check that
                  all principal minors (determinants of the sub-tables on the diagonal) are 0 or more. The leading ones alone are not enough. With one
                  variable this is f″ ≥ 0. A positive definite Hessian everywhere gives strict convexity; a Cholesky factorization succeeding is a quick
                  test for positive definite.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is logistic regression's loss convex? What about with L2 regularization?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> yes, it is a bowl, and the L2 penalty makes it a bowl with one definite bottom.
                </p>
                <p>
                  The Hessian is XᵀSX (divided by n for an average), with S = diag(p(1 − p)) ≥ 0, so it is PSD. It need not be strongly convex. With
                  separable data (a line splits the classes perfectly) there is no finite minimizer. With collinear columns (copies of each other) a
                  minimizer is not unique. Adding λ‖w‖² adds 2λI, making it strongly convex with a unique solution.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "At a critical point the Hessian has eigenvalues 3, 1 and -0.5. What is it, and can gradient descent get stuck there?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is a saddle, and gradient descent can linger there but usually gets away.
                </p>
                <p>
                  The signs are mixed. Exactly at the point the gradient is zero, so nothing moves. But the downward-bending direction is unstable: a tiny
                  push (such as SGD noise) grows along it. With a small enough step and a random start, gradient descent almost surely avoids strict
                  saddles, although it can spend a long time near them.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why does a high condition number slow down gradient descent, and name three remedies.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> one step size must serve a steep direction and a flat one, so the flat one crawls.
                </p>
                <p>
                  The step must be below 2/L for the steepest direction. Progress in the flattest direction is then about ηm, under 2/κ per step, so you
                  need on the order of κ log(1/ε) steps to reach accuracy ε. The path zig-zags.
                </p>
                <p>
                  Remedies: standardize or whiten the features; momentum or Nesterov (Nesterov needs on the order of √κ); preconditioning such as Adam,
                  Newton or L-BFGS; or regularization to raise m.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why is Newton's method not used to train large neural networks, and what does it do on a quadratic?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it solves a bowl in one step, but it is too expensive for big networks and can head the wrong way.
                </p>
                <p>
                  On a quadratic with a positive definite H, x − H⁻¹∇f lands on the minimizer in one step, whatever the conditioning (it does not care how
                  you rescale the axes). But H is d × d: O(d²) memory and O(d³) to solve. In a neural net H usually has negative eigenvalues, so the step
                  can head to a saddle or a maximum. Fixes include damping, a trust region (limit the step), Gauss-Newton and K-FAC (cheaper stand-ins for
                  H).
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
