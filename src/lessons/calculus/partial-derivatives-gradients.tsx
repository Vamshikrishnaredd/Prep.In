import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import Link from "next/link";
import { DirectionalDial, GradientExplorer, GuessTheGradient } from "./widgets/partial-derivatives-gradients";

/** A garden 3 m by 2 m (1 m = 50 px) with one thin strip for “longer” and one for “wider”. */
function GardenPicture() {
  return (
    <svg
      viewBox="0 0 260 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A garden 3 metres long and 2 metres wide. A thin strip on the right makes it longer. A thin strip on top makes it wider."
    >
      <rect x={30} y={50} width={150} height={100} fill="#f4f4f5" stroke="#52525b" strokeWidth={1.5} />
      <rect x={30} y={38} width={150} height={12} fill="#ea580c" />
      <rect x={180} y={50} width={12} height={100} fill="#2563eb" />
      <text x={105} y={28} fontSize={11} textAnchor="middle" fill="#c2410c">
        a bit wider: this strip
      </text>
      <text x={198} y={96} fontSize={11} fill="#1d4ed8">
        a bit
      </text>
      <text x={198} y={110} fontSize={11} fill="#1d4ed8">
        longer
      </text>
      <text x={105} y={104} fontSize={11} textAnchor="middle" fill="#27272a">
        garden
      </text>
      <text x={105} y={165} fontSize={11} textAnchor="middle" fill="#52525b">
        length 3 m
      </text>
      <text x={24} y={104} fontSize={11} textAnchor="end" fill="#52525b">
        2 m
      </text>
    </svg>
  );
}

export default function PartialDerivativesGradients() {
  return (
    <>
      <Lead>
        <p>
          Your garden is 3 m long and 2 m wide. You can stretch it a little, either in length or in width. Which choice gives you more new ground? To
          answer, you change one side at a time and watch the area.
        </p>
        <p>
          A computer model does the same with its many settings. It asks how fast its error changes when each setting moves alone, then uses all the
          answers to improve.
        </p>
      </Lead>

      <BigIdea
        hook="Move one input at a time and measure how fast the output changes. Put those slopes in one list, and that list points straight uphill."
        because="For a tiny step on a smooth function, the total change is very nearly the separate changes added up. So the list tells you the gain in any direction."
      >
        <GardenPicture />
      </BigIdea>

      <Section id="by-hand" title="One garden, two ways to grow it" eyebrow="Start here">
        <p>Area is length × width. Your garden has 3 × 2 = 6 m².</p>
        <QuickCheck
          kind="predict"
          question="You can add 1 cm to only one side. Which side adds more area?"
          options={["The length", "The width", "Both the same", "Neither"]}
          answer={1}
          explanation="The width. A wider garden gains a thin strip that runs along the 3 m length: 3 × 0.01 = 0.03 m². A longer garden gains a strip along the 2 m width: 2 × 0.01 = 0.02 m². The table shows it with bigger steps."
        />
        <CompareTable
          head={["Change", "New size", "Area", "Gain"]}
          rows={[
            ["Start", "3 × 2", "6", "0"],
            ["1 m longer", "4 × 2", "8", "2"],
            ["1 m wider", "3 × 3", "9", "3"],
            ["Both +0.01 m", "3.01 × 2.01", "6.0501", "0.0501"],
          ]}
          caption="Sizes in metres, areas in m². Each row starts again from 3 × 2."
        />
        <p>
          So each extra metre of length adds 2 m², and each extra metre of width adds 3 m². Now change both a little. You would guess 2 × 0.01 + 3 × 0.01 = <strong>0.05</strong>. The true gain is 0.0501. The missing 0.0001 is the tiny corner square, 0.01 × 0.01.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Area worked out from length l and width w", "a function of two inputs", "A(l, w) = l × w"],
            ["2: gain per metre of length, width held still", "partial derivative for l", "∂A/∂l = w = 2"],
            ["3: gain per metre of width, length held still", "partial derivative for w", "∂A/∂w = l = 3"],
            ["The two slopes written as one list", "gradient", "∇A = (2, 3)"],
          ]}
        />
        <p>
          A <strong>slope</strong> is how much the output changes when an input goes up by 1. The sign ∂ is a curly d, read “partial”. It
          warns you that other inputs are being held still. The sign ∇ is read “nabla”.
        </p>
      </Section>

      <Section id="partials" title="One variable at a time" eyebrow="Basics">
        <p>
          Think of hilly ground. Your position has two numbers, x (east) and y (north). The height there is f(x, y). Walk only east and you see one
          thin cut through the hills, called a <strong>slice</strong>. It is an ordinary curve with an ordinary slope.
        </p>
        <p>
          That slope is the <strong>partial derivative</strong> for x. Walk only north and you get the partial derivative for y.
        </p>
        <Formula
          label="Partial derivatives"
          tex={String.raw`\frac{\partial f}{\partial x}(x,y) = \lim_{h\to 0}\frac{f(x+h,\,y)-f(x,\,y)}{h}, \qquad \frac{\partial f}{\partial y}(x,y) = \lim_{h\to 0}\frac{f(x,\,y+h)-f(x,\,y)}{h}`}
          where={[
            [String.raw`f(x,y)`, "the output for inputs x and y"],
            [String.raw`h`, "a small step in one input"],
            [String.raw`\lim_{h\to 0}`, "the value you get closer and closer to as h shrinks to 0"],
            [String.raw`\partial f/\partial x`, "“partial f by partial x”: the slope when only x moves"],
            [String.raw`\partial f/\partial y`, "the slope when only y moves"],
          ]}
        >
          <strong>In words:</strong> nudge one input, divide the change in output by the nudge, and make the nudge tiny. For the garden’s length:
          ((3 + h) × 2 − 6) ÷ h = 2.
        </Formula>
        <p>
          In practice you skip the limit. Pick one input and treat every other input as a fixed number. Then use your usual{" "}
          <Link href="/calculus/derivatives" className="text-indigo-700 underline">derivative</Link> rules. Take <Tex>{String.raw`f = x^2 y + \sin y`}</Tex>.
        </p>
        <ul>
          <li>
            For x: <Tex>{String.raw`\partial f/\partial x = 2xy`}</Tex>. Here sin y is a fixed number, so its slope is 0.
          </li>
          <li>
            For y: <Tex>{String.raw`\partial f/\partial y = x^2 + \cos y`}</Tex>. Here x² is a fixed multiplier of y.
          </li>
        </ul>
      </Section>

      <Section id="gradient" title="The gradient lives on the contour map" eyebrow="Core">
        <p>
          A hiking map shows hills from above. Each line on it joins points of the same height. Such a line is a <strong>contour</strong>. For the
          garden, one contour holds every size with area 6, such as 3 × 2 and 4 × 1.5.
        </p>
        <p>
          Put the partial derivatives in one list and you get the <strong>gradient</strong>. A list like this is also called a <strong>vector</strong>,
          and you can draw it as an arrow on the map.
        </p>
        <Formula
          label="Gradient"
          tex={String.raw`\nabla f(x,y) = \begin{bmatrix} \partial f/\partial x \\ \partial f/\partial y \end{bmatrix}, \qquad \nabla_{\mathbf w} L = \begin{bmatrix} \partial L/\partial w_1 & \cdots & \partial L/\partial w_p \end{bmatrix}^{\!\top}`}
          where={[
            [String.raw`\nabla f`, "“nabla f” or “grad f”: the gradient of f"],
            [String.raw`L`, "the loss: a score of how wrong a model is"],
            [String.raw`\mathbf w`, "the model’s parameters (its adjustable numbers)"],
            [String.raw`w_1,\dots,w_p`, "those p parameters one by one"],
            [String.raw`{}^\top`, "“transpose”: write the row as a column"],
          ]}
        >
          <strong>In words:</strong> one slope per input, in order. For the 3 × 2 garden that is (2, 3).
        </Formula>
        <p>
          On a smooth surface, the arrow points the steepest way uphill. Its length is the slope in that direction. The garden’s arrow has length √(2²
          + 3²) = √13 ≈ 3.61.
        </p>
        <p>Drag the point below and watch the two slopes build the dark arrow.</p>
        <GradientExplorer />
        <p>
          Where the arrow is not zero, it crosses the contour at a right angle. Why? Walk along a contour and your height does not change, so the slope that way is 0. The
          slope along a direction <Tex>{String.raw`\mathbf t`}</Tex> is <Tex>{String.raw`\nabla f\cdot \mathbf t`}</Tex> (next section). The dot means:
          multiply matching entries and add. A result of 0 means the two arrows are at right angles.
        </p>
        <p>
          Where contours are packed tightly, the ground is steep and the arrow is long. Where the arrow is zero, the ground is flat. That is a{" "}
          <strong>critical point</strong>.
        </p>
        <Callout kind="note" title="Going deeper: kinds of flat point">
          <p>
            A critical point can be a peak, a pit, or a <strong>saddle</strong> (up one way, down another, like a horse’s saddle). It can also be a
            flat shelf that is none of these.
          </p>
        </Callout>
        <QuickCheck
          question="On a contour map with evenly spaced levels, the lines are bunched tightly together around point A and far apart around point B. What do you know?"
          options={["f is larger at A than at B", "|∇f| is larger at A than at B", "∇f points along the contour at A", "A is a local minimum"]}
          answer={1}
          explanation={
            <>
              |∇f| is the length of the gradient arrow. Close lines mean the height changes a lot over a short distance, so the slope is steep.
              Spacing says nothing about the height itself. The gradient also crosses contours at right angles instead of following them.
            </>
          }
        />
      </Section>

      <Section id="directional" title="Directional derivatives and steepest ascent" eyebrow="Core">
        <p>
          You are not forced to walk due east or due north. You can head any way you like. To compare directions fairly, take a step of the same
          length each time.
        </p>
        <p>
          An arrow of length 1 is a <strong>unit vector</strong>, written <Tex>{String.raw`\mathbf u`}</Tex>. The slope you feel walking that way is the{" "}
          <strong>directional derivative</strong>. For a smooth function, it is the dot product of the gradient with <Tex>{String.raw`\mathbf u`}</Tex>.
        </p>
        <Formula
          label="Directional derivative"
          tex={String.raw`D_{\mathbf u} f = \lim_{t\to 0}\frac{f(\mathbf p + t\mathbf u) - f(\mathbf p)}{t} = \nabla f \cdot \mathbf u = \lVert\nabla f\rVert\,\cos\theta`}
          where={[
            [String.raw`D_{\mathbf u} f`, "the slope in direction u"],
            [String.raw`\mathbf p`, "the point where you stand"],
            [String.raw`t`, "how far you walk"],
            [String.raw`\mathbf u`, "unit direction, ‖u‖ = 1"],
            [String.raw`\lVert\cdot\rVert`, "the length of an arrow"],
            [String.raw`\theta`, "“theta”: the angle between u and ∇f"],
          ]}
        >
          <strong>In words:</strong> gradient length × cos of your angle to it. Grow both garden sides equally, u = (1, 1) ÷ √2. The
          slope is (2 + 3) ÷ √2 ≈ 3.54.
        </Formula>
        <p>
          Other steps of the same tiny length: length only has slope 2, width only 3, and facing along (2, 3) gives 3.61. Going (3, −2), longer but
          narrower, gives 0: you are walking along the contour.
        </p>
        <p>
          The number cos θ is largest, 1, when you face the same way as the gradient. It is 0 at a right angle and −1 facing backwards. So{" "}
          <Tex>{String.raw`\nabla f`}</Tex> is the <strong>steepest ascent</strong> and <Tex>{String.raw`-\nabla f`}</Tex> is the{" "}
          <strong>steepest descent</strong>. Plain <Link href="/calculus/gradient-descent" className="text-indigo-700 underline">gradient descent</Link>{" "}
          steps that second way to make a loss smaller.
        </p>
        <p>Turn the purple arrow below. Look for the angle where the orange slope is largest, and where it is zero.</p>
        <DirectionalDial />
        <QuickCheck
          question="At a point, ∇f = (3, 4). What is the fastest possible rate of increase of f, and the rate of increase moving in the +x direction?"
          options={["7 and 3", "5 and 3", "5 and 4", "25 and 3"]}
          answer={1}
          explanation={
            <>
              The steepest rate is the arrow’s length, √(3² + 4²) = 5, along (3, 4)/5. Moving along u = (1, 0) gives ∇f·u = 3, which is ∂f/∂x.
              Every direction gives 5 cos θ, somewhere between −5 and 5.
            </>
          }
        />
        <Trap
          title="“the steepest way is the same in any units”"
          wrong="Measure the garden’s length in cm instead of m. The steepest direction should stay as it was."
          right="It changes. In metres the gradient is (2, 3). In centimetres it is (0.02, 3), which points almost only along the width."
          why="“Steepest” compares steps of equal length in your own units (the ordinary, Euclidean length). This is why we scale inputs before gradient descent. Methods such as Newton, natural gradient and Adam also rescale the gradient before stepping."
        />
      </Section>

      <Section id="read-the-map" title="Read gradients off a map" eyebrow="See it">
        <p>
          To sketch a gradient by eye, cross the contour at a right angle and point to higher ground. Aim the purple arrow that way, then press Reveal.
        </p>
        <GuessTheGradient />
      </Section>

      <Section id="ml-gradients" title="Gradients of real losses" eyebrow="In practice">
        <p>
          In machine learning, the inputs that we move are the model’s parameters. The output is the loss. Take{" "}
          <Link href="/machine-learning/linear-regression" className="text-indigo-700 underline">linear regression</Link>. It predicts by
          multiplying each input column (a <strong>feature</strong>) by a weight and adding.
        </p>
        <p>
          Its loss is the <strong>mean squared error</strong> (MSE): the average of (prediction − real value)². Each gap is a{" "}
          <strong>residual</strong>. The partial derivative for a weight is twice the average of residual × feature. In matrix form all of them come
          out at once.
        </p>
        <Formula
          label="Gradient of mean squared error"
          tex={String.raw`L(\mathbf w) = \frac{1}{n}\lVert X\mathbf w - \mathbf y\rVert^2 \quad\Longrightarrow\quad \nabla_{\mathbf w} L = \frac{2}{n}X^\top (X\mathbf w - \mathbf y)`}
          where={[
            [String.raw`X`, "the data table: n rows, one column per feature"],
            [String.raw`\mathbf y`, "the n real values"],
            [String.raw`\mathbf w`, "the weights, one per column"],
            [String.raw`n`, "the number of rows"],
            [String.raw`X\mathbf w - \mathbf y`, "residual vector (n entries)"],
            [String.raw`\lVert\cdot\rVert^2`, "square each entry and add them up"],
            [String.raw`X^\top(\cdot)`, "one dot product per feature: residuals weighted by that feature"],
          ]}
        >
          <strong>In words:</strong> take one row with features (3, 2), weights (1, 1) and real value 7. The prediction is 5, so the residual is −2.
          The gradient is 2 × (−2) × (3, 2) = (−12, −8).
        </Formula>
        <p>The code computes this in one line, then checks it by nudging one weight at a time.</p>
        <CodeBlock
          title="Vectorized gradient, checked numerically"
          code={`import numpy as np

area = lambda l, w: l * w
h = 0.001                                        # nudge one side of the garden
print(round((area(3 + h, 2) - area(3, 2)) / h, 3), round((area(3, 2 + h) - area(3, 2)) / h, 3))

rng = np.random.default_rng(0)
X = rng.normal(size=(100, 3)); y = rng.normal(size=100); w = rng.normal(size=3)

loss = lambda w: np.mean((X @ w - y) ** 2)
grad = 2 / len(y) * X.T @ (X @ w - y)            # all partials at once

h, num = 1e-6, np.zeros(3)
for j in range(3):                               # one partial at a time
    e = np.zeros(3); e[j] = h
    num[j] = (loss(w + e) - loss(w - e)) / (2 * h)

print(np.max(np.abs(grad - num)) < 1e-8)         # do they agree?`}
          highlightLines={[11]}
          output={`2.0 3.0
True`}
        />
        <p>
          A neural network layer gives many numbers, not one, so it needs a table of slopes. ℝⁿ means “a list of n numbers”.
        </p>
        <CompareTable
          head={["Object", "For f: ℝⁿ → ℝ (a loss)", "For F: ℝⁿ → ℝᵐ (a layer)"]}
          rows={[
            ["First derivative", "Gradient ∇f: n numbers", "Jacobian J: m × n matrix, Jᵢⱼ = ∂Fᵢ/∂xⱼ"],
            ["Second derivative", "Hessian H: n × n matrix of ∂²f/∂xᵢ∂xⱼ", "A third-order tensor, a 3-D block (rarely formed)"],
            ["What backprop computes", "∇f in a small multiple of the cost of one evaluation", "Vector–Jacobian products vᵀJ, usually never J itself"],
          ]}
          caption="Jᵢⱼ: slope of output i when input j moves. ∂²: a slope of a slope. Backprop: the method that gets gradients by working backwards."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is the partial derivative ∂f/∂x?", back: "The slope of f when only x moves. Every other input is held still, like a fixed number." },
            { front: "What is the gradient ∇f?", back: "All the partial derivatives in one list. On a smooth function it points steepest uphill, and its length is that steepest slope." },
            { front: "Slope of f in a unit direction u?", back: "D_u f = ∇f · u = |∇f| cos θ, where θ is the angle between u and ∇f (f smooth)." },
            { front: "Why does the gradient cross contour lines at right angles?", back: "Height does not change along a contour, so ∇f · tangent = 0. A zero dot product means a right angle." },
            { front: "Why is ∇f the steepest direction?", back: "The slope is |∇f| cos θ. cos θ is largest (1) when θ = 0, when you face along ∇f." },
            { front: "Both partials exist at a point. Must f be smooth (differentiable) there?", back: "No. Partials only check the axis directions. f = xy/(x² + y²), with f(0, 0) = 0, has both partials 0 at the origin but jumps there." },
            { front: "Does changing units leave steepest descent unchanged?", back: "No. Rescaling an input changes the gradient direction. Garden length in cm turns (2, 3) into (0.02, 3)." },
            { front: "Garden 3 × 2: add 0.01 to both sides. Predicted and true gain?", back: "Predicted: 2 × 0.01 + 3 × 0.01 = 0.05 m².\nTrue: 3.01 × 2.01 − 6 = 0.0501 m²." },
          ]}
        />
        <Connections
          items={[
            { href: "/calculus/chain-rule", title: "Chain rule", why: "How slopes pass through several steps, which is what backprop does." },
            { href: "/calculus/gradient-descent", title: "Gradient descent", why: "Repeated small steps along −∇f." },
            { href: "/calculus/convexity-hessian", title: "Convexity and the Hessian", why: "The second derivatives tell you which kind of flat point you found." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Partial derivative", body: "Slope when one input moves and the others are frozen. Differentiate, treating the rest as constants." },
            { title: "Gradient", body: "∇f = list of partials, same shape as the parameters. Direction = steepest ascent; length = that slope." },
            { title: "Contours", body: "∇f is at right angles to them. Tightly packed lines = long gradient. ∇f = 0 at peaks, pits and saddles." },
            { title: "Directional derivative", body: "D_u f = ∇f·u = |∇f| cos θ. Largest along ∇f, zero along the contour, lowest along −∇f." },
            { title: "MSE gradient", body: "∇_w (1/n)‖Xw − y‖² = (2/n) Xᵀ(Xw − y): residuals weighted by features." },
            { title: "Scale matters", body: "Rescaling changes the gradient direction. Standardize features (subtract the average, divide by the spread) or use methods that rescale steps." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Compute the gradient of f(x, y) = x²y + e^(xy).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> differentiate for one input while the other stays fixed, then list both answers.
                </p>
                <p>
                  ∂f/∂x = 2xy + y·e^(xy). The chain rule on e^(xy) gives the factor y. ∂f/∂y = x² + x·e^(xy). So ∇f = (2xy + y e^(xy), x² + x
                  e^(xy)). At (1, 0): ∇f = (0, 2).
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What does the gradient of a loss tell you, geometrically?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> which way the loss rises fastest, and how fast.
                </p>
                <p>
                  Its direction is in parameter space and its norm (length) is the largest rate of increase. It is at right angles to the contours. Gradient descent steps along −∇L, the locally steepest way down. ‖∇L‖ = 0 marks a critical point: minimum, maximum,
                  saddle or another flat spot.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Prove that the gradient is the direction of steepest ascent.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no unit direction can have a slope bigger than the gradient’s length, and only the gradient’s own
                  direction reaches it.
                </p>
                <p>
                  Take f differentiable and ∇f ≠ 0. The slope along a unit vector u is D_u f = ∇f·u. Cauchy–Schwarz says a dot product is at most
                  the product of the lengths: ∇f·u ≤ ‖∇f‖‖u‖ = ‖∇f‖. Equality holds exactly when u = ∇f/‖∇f‖. The minimum, −‖∇f‖, is along −∇f.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why is the gradient perpendicular to level curves?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> moving along a level curve does not change f, so the gradient has no part in that direction.
                </p>
                <p>
                  Describe the curve by a moving point r(t) with f(r(t)) = c for all t. The chain rule gives ∇f(r(t))·r′(t) = 0. The vector r′(t) is
                  tangent to the curve, so ∇f is at right angles to it. The same argument works for level surfaces in higher dimensions.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Derive the gradient of L(w) = (1/n)‖Xw − y‖².",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is (2/n)Xᵀ(Xw − y).
                </p>
                <p>
                  Expand: L = (1/n)(wᵀXᵀXw − 2yᵀXw + yᵀy). Two rules: ∇(wᵀAw) = (A + Aᵀ)w, which is 2XᵀXw for the symmetric A = XᵀX, and ∇(bᵀw)
                  = b. So ∇L = (1/n)(2XᵀXw − 2Xᵀy) = (2/n)Xᵀ(Xw − y). Setting it to zero gives the normal equations XᵀXw = Xᵀy. Component j is
                  twice the average of residual × feature j.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "If both partial derivatives exist at a point, is f differentiable there?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, because the two partials only look along the two axes.
                </p>
                <p>
                  Differentiable means that near the point, f looks like a flat plane. Take f(x, y) = xy/(x² + y²) with f(0, 0) = 0. On both axes f
                  is 0, so both partials at the origin are 0. Yet along y = x it equals 1/2, so f is not even continuous (it jumps) at the origin. It
                  is enough that the partials exist and are continuous near the point.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Gradient, Jacobian, Hessian: define each, give shapes, and say which ones deep learning frameworks actually compute.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> frameworks compute gradients, and get them without building the big tables.
                </p>
                <p>
                  For f: ℝⁿ → ℝ, the gradient has n entries. The Hessian is the n × n table ∂²f/∂xᵢ∂xⱼ, symmetric when the second partials are
                  continuous. For F: ℝⁿ → ℝᵐ the Jacobian is m × n.
                </p>
                <p>
                  Reverse mode does not normally build a layer’s Jacobian. It computes vector–Jacobian products vᵀJ. Chained, they give the gradient
                  of a single-number loss for roughly the cost of a few forward passes. A full Hessian needs O(n²) memory. So second-order methods use
                  Hessian-vector products (a double backward pass) or approximations such as L-BFGS or K-FAC.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "You measure one feature in millimeters instead of meters. What happens to gradient descent on a linear model, and why?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the loss surface gets very stretched, so training becomes much slower.
                </p>
                <p>
                  The feature values grow 1000×, so the best weight shrinks 1000×. That weight’s partial derivative (residual × feature) grows 1000×.
                  The contours become very long and thin, and the condition number (how lopsided the bowl is) shoots up. A learning rate small enough
                  for the steep direction crawls in the others. The gradient is not invariant to rescaling. Standardizing features makes contours much
                  rounder (fully round needs uncorrelated features). Newton-type and adaptive methods such as Adam partly make up for it by
                  rescaling.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
