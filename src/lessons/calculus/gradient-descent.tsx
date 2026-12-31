import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BatchVsStochastic, GradientDescent1D, GradientDescent2D, LearningRateSchedules } from "./widgets/gradient-descent";

/** The bowl (x − 3)² and the settings 7, 5, 4, 3.5. 1 setting = 26 px, 1 unit of discomfort = 8 px. */
function ShowerBowlPicture() {
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A bowl curve. A dot jumps from 7 to 5, 4 and 3.5, towards the bottom at 3"
    >
      <polyline
        points="20,22 33,52 46,78 59,100 72,118 85,132 98,142 111,148 124,150 137,148 150,142 163,132 176,118 189,100 202,78 215,52 228,22"
        fill="none"
        stroke="#4f46e5"
        strokeWidth={2.5}
      />
      <path d="M225 25 Q 180 45 175 108" fill="none" stroke="#ea580c" strokeWidth={2} />
      <polygon points="176,115 171,105 180,105" fill="#ea580c" />
      <path d="M172 116 Q 154 114 151 133" fill="none" stroke="#ea580c" strokeWidth={2} />
      <polygon points="150,139 147,130 155,131" fill="#ea580c" />
      <circle cx={228} cy={22} r={4} fill="#18181b" />
      <circle cx={176} cy={118} r={4} fill="#18181b" />
      <circle cx={150} cy={142} r={4} fill="#18181b" />
      <circle cx={137} cy={148} r={3} fill="#18181b" />
      <text x={216} y={18} fontSize={11} textAnchor="end" fill="#18181b">
        start at 7
      </text>
      <text x={188} y={127} fontSize={11} fill="#18181b">
        5
      </text>
      <text x={157} y={155} fontSize={11} fill="#18181b">
        4
      </text>
      <text x={140} y={165} fontSize={10} textAnchor="middle" fill="#18181b">
        3.5
      </text>
      <text x={112} y={166} fontSize={11} textAnchor="end" fill="#4338ca">
        best: 3
      </text>
      <text x={140} y={62} fontSize={11} textAnchor="middle" fill="#c2410c">
        big jump first
      </text>
      <text x={34} y={18} fontSize={10} fill="#52525b">
        discomfort ↑
      </text>
      <text x={232} y={174} fontSize={10} textAnchor="end" fill="#52525b">
        knob setting →
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You are in a new shower. The water feels wrong, and the knob has no marks you trust. You do not know the perfect setting. You only feel how bad
          it is now, and which way makes it worse. How do you find the right spot?
        </p>
        <p>
          You turn the other way, a bit, and feel again. A computer does the same to improve a model. This is called <strong>gradient descent</strong>:
          walking downhill one step at a time. It trains most models, including neural networks.
        </p>
      </Lead>

      <BigIdea
        hook="Feel the slope, step the opposite way, and repeat."
        because="The slope tells you which way the error goes up. So the other way goes down, as long as your step is not too long."
      >
        <ShowerBowlPicture />
      </BigIdea>

      <Section id="by-hand" title="Find the right shower setting" eyebrow="Start here">
        <p>
          The knob can be set to any number. Setting 3 is perfect, but you do not know that. At setting x, your discomfort is (x − 3)². You start at x = 7,
          so your discomfort is 4² = 16.
        </p>
        <p>
          You also feel the <strong>slope</strong>: how fast the discomfort grows as you turn the knob up. Here it is 2 × (x − 3). At 7 that is 8. A plus sign means “turn down”. Use this rule:
        </p>
        <p>
          <strong>new x = old x − step size × slope</strong>
        </p>
        <p>With step size 0.25, the first move is 7 − 0.25 × 8 = 5. Then you feel the slope again.</p>
        <CompareTable head={["Setting x", "Slope", "Next x", "Discomfort at x"]} rows={[["7", "8", "5", "16"], ["5", "4", "4", "4"], ["4", "2", "3.5", "1"], ["3.5", "1", "3.25", "0.25"]]} />
        <p>
          The distance to 3 halves each time: 4, 2, 1, 0.5, 0.25. The steps shrink by themselves, because the slope gets smaller near the bottom.
        </p>
        <QuickCheck
          kind="predict"
          question="Now use step size 1. Where do you land from x = 7?"
          options={["At 3, perfect", "At −1, as far off on the other side", "At 5", "At 8"]}
          answer={1}
          explanation="7 − 1 × 8 = −1. That is 4 below 3, as far off as before. The slope there is −8, so the next step is −1 + 8 = 7. You jump between 7 and −1 for ever."
        />
        <p>
          A step of 1.1 is worse. From 7 you visit −1.8, then 8.76, then −3.912, then about 11.29. Each jump lands farther from 3. You are running away.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The discomfort, (x − 3)²", "loss function", "f(x)"],
            ["How fast it grows, and which way", "gradient (slope)", "f′(x) or ∇f"],
            ["The step size, such as 0.25", "learning rate", "η (“eta”)"],
            ["new x = old x − η × slope", "update rule", ""],
            ["Settling down on 3", "convergence", ""],
            ["Running away", "divergence", ""],
          ]}
        />
      </Section>

      <Section id="update-rule" title="The update rule and the learning rate" eyebrow="Basics">
        <p>
          Real models turn many knobs at once. These knobs are the <strong>parameters</strong>. The <strong>gradient</strong> <Tex>{String.raw`\nabla f`}</Tex>{" "}
          (“nabla f”) is the list of slopes, one per knob. It points straight uphill, so you step the opposite way.
        </p>
        <Formula
          tex={String.raw`\theta_{t+1} = \theta_t - \eta\,\nabla f(\theta_t)`}
          label="Gradient descent"
          where={[
            [String.raw`\theta`, "“theta”: the parameters, the knobs you tune"],
            [String.raw`t`, "the step number: 0, 1, 2, …"],
            [String.raw`\eta`, "“eta”: the learning rate (step size)"],
            [String.raw`f`, "the loss: how bad things are"],
            [String.raw`\nabla f`, "“nabla f”: the gradient of the loss"],
          ]}
        >
          <strong>In words:</strong> new setting = old setting − learning rate × slope. In the shower: 7 − 0.25 × 8 = 5.
        </Formula>
        <p>
          How bendy is the bowl? Measure how fast the slope itself changes. This number is the <strong>curvature</strong>, written{" "}
          <Tex>{String.raw`L = f''`}</Tex> (“f double prime”). The shower slope 2 × (x − 3) grows by 2 for each 1 you turn, so L = 2.
        </p>
        <p>
          Near the bottom, a smooth bowl usually looks like a U-shaped curve called a parabola. There, one step multiplies your distance from the bottom
          by <Tex>{String.raw`1 - \eta L`}</Tex>. A tiny ηL crawls. Up to 1 it converges on one side. From 1 to 2 it zig-zags inward. At 2 it bounces for ever, and above 2 it diverges.
        </p>
        <p>In the figure, move the learning rate and press Play.</p>
        <GradientDescent1D />
        <QuickCheck
          question={
            <>
              For <Tex>{String.raw`f(x) = 5x^2`}</Tex>, the slope is <Tex>{String.raw`10x`}</Tex>. Below which learning rate does gradient descent still settle
              down?
            </>
          }
          options={[<Tex key="a">{String.raw`\eta < 0.1`}</Tex>, <Tex key="b">{String.raw`\eta < 0.2`}</Tex>, <Tex key="c">{String.raw`\eta < 0.5`}</Tex>, <Tex key="d">{String.raw`\eta < 1`}</Tex>]}
          answer={1}
          explanation="The update is x ← x − η × 10x = (1 − 10η)x. The distance shrinks only if 1 − 10η lies between −1 and 1, so 0 < η < 0.2. The fastest choice is η = 0.1 (= 1 ÷ L), which lands on the bottom in one step."
        />
      </Section>

      <Section id="why-two-over-l" title="Why η must stay below 2/L" eyebrow="Intuition">
        <p>
          Take the simplest bowl, <Tex>{String.raw`f(x) = \tfrac{L}{2}x^2`}</Tex>, with its bottom at 0. Its slope is <Tex>{String.raw`Lx`}</Tex>. So every
          step only rescales x: it multiplies x by the same number.
        </p>
        <Formula
          tex={String.raw`x_{t+1} = x_t - \eta L x_t = (1-\eta L)\,x_t \;\Rightarrow\; x_t = (1-\eta L)^t x_0`}
          phoneTex={String.raw`\begin{gathered} x_{t+1} = (1-\eta L)\,x_t \\ x_t = (1-\eta L)^t x_0 \end{gathered}`}
          label="Steps on a parabola"
          where={[
            [String.raw`x_t`, "the distance from the bottom after t steps"],
            [String.raw`x_0`, "the distance at the start"],
            [String.raw`\eta`, "“eta”: the learning rate"],
            [String.raw`L`, "the curvature of the bowl"],
          ]}
        >
          <strong>In words:</strong> each step multiplies the distance by 1 − ηL. In the shower, 1 − 0.25 × 2 = 0.5, so 4 becomes 2, then 1. With η = 1 the
          factor is −1. With η = 1.1 it is −1.2. With η = 0.5 it is 0.
        </Formula>
        <p>
          The distance shrinks only when that factor lies between −1 and 1. That means <Tex>{String.raw`0 < \eta < 2/L`}</Tex>. For the shower, η
          must stay below 2 ÷ 2 = 1.
        </p>
        <Callout kind="intuition" title="Why narrow valleys are slow">
          In a long, narrow valley, say the curvature is 12 across and 1 along. Then η must stay below 2 ÷ 12 ≈ 0.167. With η = 0.15, the distance along the floor only shrinks to 0.85 of
          itself per step. The ratio of the two curvatures, 12 ÷ 1 = 12, is the <strong>condition number</strong>. The bigger it is, the more steps you
          need. Putting all inputs on a similar scale (<strong>feature scaling</strong>) often shrinks it.
        </Callout>
        <Callout kind="note" title="Going deeper: any smooth bowl, many directions">
          <p>
            For a smooth function that is not a parabola, take L as the largest curvature anywhere. Its formal name is the Lipschitz constant of the
            gradient. Then <Tex>{String.raw`\eta \le 1/L`}</Tex> guarantees that no step makes the loss go up.
          </p>
          <p>
            With many parameters, the table of all second derivatives is the <strong>Hessian</strong>. It has special directions (eigenvectors), each with
            its own curvature <Tex>{String.raw`\lambda`}</Tex> (“lambda”). Near the bottom, the largest, <Tex>{String.raw`\lambda_{\max}`}</Tex>, sets the
            limit <Tex>{String.raw`\eta < 2/\lambda_{\max}`}</Tex>. The smallest, <Tex>{String.raw`\lambda_{\min}`}</Tex>, sets the speed: each step multiplies
            that distance by <Tex>{String.raw`1-\eta\lambda_{\min}`}</Tex>.
          </p>
          <p>
            The condition number is <Tex>{String.raw`\kappa = \lambda_{\max}/\lambda_{\min}`}</Tex> (“kappa”). On a parabola-shaped bowl, the best fixed rate is{" "}
            <Tex>{String.raw`2/(\lambda_{\max}+\lambda_{\min})`}</Tex>. Each step then multiplies the error by at most <Tex>{String.raw`\tfrac{\kappa-1}{\kappa+1}`}</Tex>.
          </p>
        </Callout>
      </Section>

      <Section id="two-d" title="Two dimensions, momentum, and when to stop" eyebrow="Core">
        <p>
          With two knobs, the loss is a landscape. A <strong>contour line</strong> joins points of the same height, as on a hiking map. Each plain step goes
          at a right angle to the line you stand on.
        </p>
        <p>
          In a long valley, that direction points mostly across it. So you zig-zag between the walls and creep along the floor. A heavy ball rolls better:
          it keeps some of its speed. That is <strong>momentum</strong>.
        </p>
        <Formula
          tex={String.raw`v \leftarrow \beta v - \eta\nabla f,\; x \leftarrow x + v`}
          label="Momentum"
          where={[
            [String.raw`v`, "velocity: the move you are about to make"],
            [String.raw`\beta`, "“beta”: how much of the last move you keep, from 0 to below 1"],
            [String.raw`\eta\nabla f`, "learning rate × gradient, the plain step"],
            [String.raw`\leftarrow`, "“becomes”"],
          ]}
        >
          <strong>In words:</strong> keep part of the last move, add the new downhill step, then move. In the shower with β = 0.5: the first move is −2, to 5.
          The next is 0.5 × (−2) − 0.25 × 4 = −2, to 3. The kept speed then carries you past, to 2.
        </Formula>
        <p>
          Side-to-side parts of the moves cancel. Parts along the floor add up. When do you stop? In the
          figure, try the three stop rules. ‖∇f‖ means the length of the gradient: how steep it is here.
        </p>
        <GradientDescent2D />
        <p>Stop rules:</p>
        <ul>
          <li>
            <strong>Small gradient</strong>: the honest test that the ground is flat here.
          </li>
          <li>
            <strong>Small change in loss</strong>: easy to fool (see below).
          </li>
          <li>
            <strong>Step budget</strong>: stop after a set number of steps, as a safety net.
          </li>
          <li>
            <strong>Early stopping</strong>: in machine learning, stop when the score on held-back data stops improving.
          </li>
        </ul>
        <Trap
          title="“the loss hardly changed, so we are at the bottom”"
          wrong="The last step changed the loss by less than 0.000001. We have found the minimum."
          right="Check the gradient too. A flat stretch (plateau) or a tiny learning rate also gives tiny changes, far from any minimum."
          why="A small change can mean a short step or flat ground, not nearness."
        />
        <p>
          Some landscapes are <strong>non-convex</strong> (not one single bowl). There are several valleys, with no promise you reach the lowest. You may settle in a <strong>local minimum</strong> (the bottom of a nearby dip). Or stall at a <strong>saddle</strong>: flat,
          but downhill in one direction and uphill in another. Your start point helps decide where you end.
        </p>
        <QuickCheck
          question="You raise the learning rate. The loss used to fall smoothly. Now it swings wildly and then shows NaN (“not a number”). What happened?"
          options={[
            "The gradient became zero",
            "η went past about 2 ÷ (largest curvature), so each step overshoots by more than it gains",
            "The model reached a local minimum",
            "Momentum was too small",
          ]}
          answer={1}
          explanation="Past that limit, each step multiplies the error in the steepest direction by a number bigger than 1 in size. The loss grows until the computer cannot store it."
        />
      </Section>

      <Section id="stochastic" title="Stochastic gradient descent and schedules" eyebrow="In practice">
        <p>
          Real loss is usually an average over many examples. Say four people share the shower. Their best settings are 1, 2, 4 and 5. At 7, their slopes are
          12, 10, 6 and 4. The average is 8, the same slope as before.
        </p>
        <p>
          With a million examples, that average is slow to compute. So ask only a few, picked at random. This is <strong>stochastic gradient descent</strong>{" "}
          (<strong>SGD</strong>; stochastic means random). The few you ask are a <strong>minibatch</strong>.
        </p>
        <Formula
          tex={String.raw`\theta_{t+1}=\theta_t-\eta\,\frac{1}{|B|}\sum_{i\in B}\nabla \ell_i(\theta_t),\qquad \mathbb{E}[g_B]=\nabla f`}
          phoneTex={String.raw`\begin{gathered} \theta_{t+1}=\theta_t-\eta\,g_B \\ g_B=\frac{1}{|B|}\sum_{i\in B}\nabla \ell_i(\theta_t) \\ \mathbb{E}[g_B]=\nabla f \end{gathered}`}
          label="Minibatch SGD"
          where={[
            [String.raw`\theta_t`, "the parameters after t steps"],
            [String.raw`\eta`, "“eta”: the learning rate"],
            [String.raw`B,\ |B|`, "the minibatch, and how many examples are in it"],
            [String.raw`\ell_i`, "the loss on example i"],
            [String.raw`\nabla`, "“nabla”: take the gradient (all the slopes)"],
            [String.raw`\textstyle\sum`, "add up over the minibatch"],
            [String.raw`g_B`, "the gradient averaged over the minibatch"],
            [String.raw`\mathbb{E}`, "expected value: the average over all random picks"],
            [String.raw`\nabla f`, "the true gradient, using all examples"],
          ]}
        >
          <strong>In words:</strong> step with the average slope of a few examples. Ask one person at 7 and you hear 12, 10, 6 or 4. On average you hear 8,
          the true slope. That is called <strong>unbiased</strong>.
        </Formula>
        <p>
          In the next figure, press Play. Compare the smooth blue path (all data) with the wobbly orange one (a minibatch).
        </p>
        <BatchVsStochastic />
        <p>
          The wobble does not stop at the bottom. At setting 3, the four slopes are 4, 2, −2 and −4. Their average is 0, but one person still pushes you
          away. So with a fixed η, you usually keep jiggling around the minimum. A bigger η or a smaller minibatch means a bigger jiggle.
        </p>
        <p>
          The cure is a <strong>schedule</strong>: change η as you train. Take big steps early for speed, and small steps late to calm the noise.{" "}
          <strong>Warmup</strong> starts tiny and grows, which is standard for large models. <strong>Cosine decay</strong>, a smooth slide down to zero, is
          a common default.
        </p>
        <p>Pick a schedule and compare where its loss ends.</p>
        <LearningRateSchedules />
        <Callout kind="note" title="Going deeper: how fast does it converge?">
          <p>
            Here <Tex>{String.raw`O(1/t)`}</Tex> (“order 1 over t”) means: ten times more steps, about ten times less error. All these need suitable learning rates.
          </p>
          <p>
            If the loss is convex (one bowl) and smooth, full-data descent has error <Tex>{String.raw`O(1/t)`}</Tex>. If it is also strongly convex (never too flat), error shrinks by a steady factor, like <Tex>{String.raw`\left(1-\tfrac{1}{\kappa}\right)^t`}</Tex>.
            SGD with a shrinking η is slower per step, about <Tex>{String.raw`O(1/\sqrt t)`}</Tex> for convex losses in general. But each step is far cheaper.
          </p>
        </Callout>
      </Section>

      <Section id="code" title="In code" eyebrow="Implementation">
        <p>First, the shower with three step sizes.</p>
        <CodeBlock
          lang="python"
          title="shower.py"
          code={`def descend(lr, x=7.0, steps=4):
    path = [x]
    for _ in range(steps):
        slope = 2 * (x - 3)
        x = x - lr * slope          # the update rule
        path.append(x)
    return [round(v, 3) for v in path]

for lr in [0.25, 1, 1.1]:
    print(lr, descend(lr))`}
          output={`0.25 [7.0, 5.0, 4.0, 3.5, 3.25]
1 [7.0, -1.0, 7.0, -1.0, 7.0]
1.1 [7.0, -1.8, 8.76, -3.912, 11.294]`}
        />
        <p>Now SGD for a line fit. The loss is the average squared miss. The made-up data have intercept 0.5, slope 1.5 and noise.</p>
        <CodeBlock
          lang="python"
          title="sgd_linear_regression.py"
          highlightLines={[9, 10, 11]}
          code={`import numpy as np

def sgd(X, y, lr=0.05, batch=16, epochs=50, seed=0):
    rng = np.random.default_rng(seed)
    n, d = X.shape
    w = np.zeros(d)
    for _ in range(epochs):
        for idx in np.array_split(rng.permutation(n), max(1, n // batch)):
            Xb, yb = X[idx], y[idx]
            grad = 2 * Xb.T @ (Xb @ w - yb) / len(idx)   # d/dw of mean squared error
            w -= lr * grad                                # the update rule
    return w

data = np.random.default_rng(1)
x = data.uniform(-2, 2, 100)
y = 0.5 + 1.5 * x + data.normal(0, 0.8, 100)
X = np.c_[np.ones(100), x]                                # column of 1s = intercept
print("SGD  ", sgd(X, y).round(2))
print("exact", np.linalg.lstsq(X, y, rcond=None)[0].round(2))`}
          output={`SGD   [0.45 1.49]
exact [0.45 1.5 ]`}
        />
        <p>
          An <strong>epoch</strong> is one full pass over the data.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "What is the gradient descent update rule?", back: "new θ = old θ − η × gradient. Step against the slope; η (“eta”) sets how long the step is." },
            { front: "On a parabola with curvature L, what does one step do?", back: "Multiplies the distance to the bottom by 1 − ηL." },
            { front: "Which learning rates converge on that parabola?", back: "0 < η < 2 ÷ L. At η = 1 ÷ L it lands on the bottom in one step." },
            { front: "Why do the steps shrink near a minimum, even with a fixed η?", back: "The step is η × gradient, and on a smooth function the gradient shrinks to 0 at the bottom." },
            { front: "Why does SGD with a fixed η keep jiggling?", back: "Each minibatch gradient is noisy, even at the bottom. Shrink η, or use bigger batches, to calm it." },
            { front: "Does a bigger learning rate always get there faster?", back: "No. Past 1 ÷ L it starts to overshoot. At 2 ÷ L it bounces for ever, and above that it runs away." },
            { front: "The loss hardly changed in one step. Are we at the minimum?", back: "Not proven. A flat plateau or a tiny η does this too. Check the gradient." },
            { front: "Loss (x − 3)², start at 7, η = 0.25. First two settings?", back: "Slope 8: 7 − 2 = 5. Slope 4: 5 − 1 = 4." },
          ]}
        />
        <Connections
          items={[
            { href: "/calculus/partial-derivatives-gradients", title: "Gradients", why: "One slope per knob, collected into one arrow that points uphill." },
            { href: "/calculus/convexity-hessian", title: "Convexity and the Hessian", why: "When there is only one valley, and how bendy it is." },
            { href: "/deep-learning/optimizers", title: "Optimizers", why: "Momentum, Adam and friends: smarter ways to take the same downhill step." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Update rule", body: "θ ← θ − η∇f(θ). Step against the gradient." },
            { title: "Stability limit", body: "On a parabola, error × (1 − ηL) per step: converges exactly when 0 < η < 2/L. In 1-D, η = 1/L takes one step." },
            { title: "Narrow valleys", body: "A large κ = λmax/λmin means zig-zags. Scale features or add momentum." },
            { title: "SGD", body: "Noisy but right on average. A fixed η leaves a noise floor, so shrink it (cosine, step, warmup)." },
            { title: "Many valleys", body: "Non-convex: you may end in a local minimum or saddle. Stop on gradient size, held-back data or a step budget." },
          ]}
        />
        <CompareTable
          caption="Batch vs minibatch vs pure SGD"
          head={["Variant", "Cost per step", "Gradient noise", "Typical use"]}
          rows={[
            ["Full batch", "n examples", "None", "Small data, convex problems"],
            ["Minibatch", "B examples", "Moderate; variance ∝ 1/B", "Deep learning default"],
            ["Pure SGD (B = 1)", "1 example", "High", "Data arriving one by one (online)"],
          ]}
        />
        <p>n = all examples, B = batch size, ∝ means “grows in step with”.</p>
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Write the gradient descent update and explain the role of the learning rate.",
            a: (
              <p>
                <strong>In short:</strong> step against the slope, and η sets how far. θ ← θ − η∇f(θ). The gradient points where the loss rises fastest, so we
                go the opposite way. Too small an η is slow. Too large an η overshoots and can diverge.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Why does gradient descent slow down near a minimum even with a fixed learning rate?",
            a: (
              <p>
                <strong>In short:</strong> the slope fades there, so the steps fade too. The step is η times the gradient, and on a smooth function the
                gradient shrinks to zero at a minimum. So a small enough fixed η can work on full data.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "For f(x) = (L/2)x², derive the condition on η for convergence.",
            a: (
              <p>
                <strong>In short:</strong> η must be between 0 and 2/L. The update is x ← x − ηLx = (1 − ηL)x, so after t steps x = (1 − ηL)ᵗ × x₀. This goes to
                0 exactly when |1 − ηL| &lt; 1 (from a non-zero start). Below 1/L it stays on one side. Between 1/L and 2/L it flips sides while shrinking. At
                η = 1/L it reaches the minimum in one step.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why is SGD with a constant learning rate not guaranteed to converge to the minimum, and how do you fix it?",
            a: (
              <p>
                <strong>In short:</strong> the random noise keeps kicking you, even at the bottom. Minibatch gradients still vary from batch to batch there, so
                each step adds noise of size proportional to η. The parameters jiggle in a “noise ball” around the minimum. Fixes: shrink η (step, cosine,
                1/t), grow the batch size, or average the parameters over steps.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "What is the condition number and why does it control gradient descent's speed?",
            a: (
              <p>
                <strong>In short:</strong> it says how stretched the valley is. It is κ = λmax/λmin, the largest over the smallest curvature (Hessian
                eigenvalues) at the minimum. Stability forces η &lt; 2/λmax. Each step then multiplies the error in the flattest direction by (1 − ηλmin), close to 1. So you need on
                the order of κ steps. With the best fixed rate that factor is (κ − 1)/(κ + 1). Feature scaling, preconditioning (reshaping the valley), momentum and second-derivative methods all help.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Does momentum change which minimum you converge to, and why does it help in narrow valleys?",
            a: (
              <p>
                <strong>In short:</strong> the flat points stay the same, but your route to them can change. Stopping still needs a zero gradient. On a
                non-convex loss, the different path may end in a different valley. In narrow valleys, velocity builds up along the floor, while the
                side-to-side parts cancel. That acts like a bigger step where the ground is flat. On parabola-shaped bowls, well-tuned heavy-ball momentum
                needs about √κ steps instead of about κ.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
