import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import Link from "next/link";
import { DerivativeTracer, FiniteDifferenceError, SecantToTangent, WhereDerivativesFail } from "./widgets/derivatives";

function BallPicture() {
  return (
    <svg
      viewBox="0 0 240 200"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Curve with slopes 5 and 4"
    >
      <line x1={30} y1={180} x2={232} y2={180} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={30} y1={180} x2={30} y2={8} stroke="#a1a1aa" strokeWidth={1.5} />
      <polyline points="30,180 60,176 90,163 120,142 150,112 180,74 210,27 216,17" fill="none" stroke="#18181b" strokeWidth={2} />
      <line x1={126} y1={146} x2={222} y2={10} stroke="#ea580c" strokeWidth={2} strokeDasharray="6 4" />
      <line x1={90} y1={180} x2={222} y2={30} stroke="#4f46e5" strokeWidth={2.5} />
      <circle cx={150} cy={112} r={4} fill="#18181b" />
      <circle cx={210} cy={27} r={4} fill="#ea580c" />
      <text x={174} y={66} fontSize={15} fontWeight={700} textAnchor="end" fill="#c2410c">
        5
      </text>
      <text x={204} y={76} fontSize={15} fontWeight={700} fill="#4338ca">
        4
      </text>
      <text x={158} y={132} fontSize={11} fill="#52525b">
        t = 2
      </text>
      <text x={232} y={194} fontSize={10} textAnchor="end" fill="#52525b">
        time →
      </text>
      <text x={36} y={18} fontSize={10} fill="#52525b">
        metres ↑
      </text>
    </svg>
  );
}

export default function Derivatives() {
  return (
    <>
      <Lead>
        <p>
          A ball rolls down a slope and gets faster all the time. How fast is it going at exactly 2 seconds? But in
          a single instant, no time passes and the ball moves no distance.
        </p>
        <p>
          The trick is to measure over a very short time, then a shorter one, and see where the answers head. That answer is called a{" "}
          <strong>derivative</strong>. Computers use it to learn.
        </p>
      </Lead>

      <BigIdea
        hook="A derivative is the slope at one point: how fast the output is changing right there."
        because="Zoom in far enough on a smooth curve and it looks like a straight line. The slope of that line is the derivative."
      >
        <BallPicture />
      </BigIdea>

      <Section id="by-hand" title="How fast is the ball at 2 seconds?" eyebrow="Start here">
        <p>
          After t seconds the ball has rolled t² metres. So it has rolled 1 m after 1 s, 4 m after 2 s and 9 m after 3 s.
        </p>
        <p>
          From 2 s to 3 s it rolls 9 − 4 = 5 metres in 1 second. So its average speed in that second is 5 m/s. But it was speeding up all that time.
        </p>
        <QuickCheck
          kind="predict"
          question="Make the time step smaller and smaller, starting at 2 s. Which speed do you get close to?"
          options={["0 m/s", "4 m/s", "5 m/s", "2 m/s"]}
          answer={1}
          explanation="4 m/s. The distance shrinks, but the time shrinks too. Their ratio does not go to 0. The table shows where it goes."
        />
        <CompareTable
          head={["From, to", "Time", "Metres", "Speed"]}
          rows={[
            ["2 to 3 s", "1 s", "5", "5"],
            ["2 to 2.1 s", "0.1 s", "0.41", "4.1"],
            ["2 to 2.01 s", "0.01 s", "0.0401", "4.01"],
          ]}
          caption="Speed = metres ÷ time, in m/s."
        />
        <p>
          The speeds 5, 4.1, 4.01 head for <strong>4</strong>. That is the number on the ball&apos;s speedometer at 2 seconds.
        </p>
        <p>
          Why 4? Call the time step h. The distance rolled in that step is (2 + h)² − 4 = 4h + h². Divide by h and you get 4 + h. As h shrinks to 0,
          only the 4 is left. The same steps at any time t give a speed of 2t.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The rule: time in, metres out", "function", "f(t) = t²"],
            ["The small time step", "step", "h"],
            ["Speed between two moments", "average rate", "(f(2+h) − f(2)) ÷ h"],
            ["The value the speeds head for", "limit", "lim"],
            ["The speed at exactly 2 s", "derivative at 2", "f′(2) = 4 (say “f prime of 2”)"],
          ]}
        />
      </Section>

      <Section id="secant-to-tangent" title="From average rate to instant rate" eyebrow="Basics">
        <p>
          On a graph, mark two points on the curve: P at x and Q at x + h. The straight line through them is called a <strong>secant</strong>. Its{" "}
          <strong>slope</strong> says how much the line goes up when you move 1 to the right. You get it as rise ÷ run.
        </p>
        <p>
          That slope is the average rate between P and Q. Now slide Q towards P. The line turns until it only touches the curve at P. That touching
          line is the <strong>tangent</strong>. Its slope is the derivative, the rate at that one instant.
        </p>
        <Formula
          label="Definition of the derivative"
          tex={String.raw`f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}`}
          where={[
            [String.raw`f`, "the function"],
            [String.raw`x`, "the point where you want the slope"],
            [String.raw`f'(x)`, "the derivative at x; also written df/dx"],
            [String.raw`h`, "the run: a small step, from either side"],
            [String.raw`f(x+h)-f(x)`, "the rise, also called Δy (“delta y”)"],
            [String.raw`\lim_{h \to 0}`, "where it heads as h nears 0"],
          ]}
        >
          <strong>In words:</strong> rise ÷ run, with a smaller and smaller run. For the ball at x = 2 with h = 0.01: (4.0401 − 4) ÷ 0.01 = 4.01,
          which is close to 4. You
          cannot put h = 0, because that gives 0 ÷ 0. For a derivative to exist, both sides must head for the same value.
        </Formula>
        <p>
          In the figure, press <strong>Animate h → 0</strong>. Watch the line through P and Q turn into the tangent. P starts at x = 1, where the slope
          is 2.
        </p>
        <SecantToTangent />
        <Formula
          label="The tangent as a guess"
          tex={String.raw`f(x+h) \approx f(x) + f'(x)\,h`}
          where={[
            [String.raw`\approx`, "is about equal to"],
            [String.raw`x,\ h`, "the point you know, and a small step"],
            [String.raw`f(x),\ f'(x)`, "the value and the slope there"],
          ]}
        >
          <strong>In words:</strong> new value ≈ old value + slope × step. For the ball, 4 + 4 × 0.1 = 4.4 m at 2.1 s. The truth is 4.41 m.
        </Formula>
        <Callout kind="note" title="Going deeper: what rests on this guess">
          <p>
            A function with a derivative is called <strong>differentiable</strong>.{" "}
            <Link href="/calculus/gradient-descent" className="text-indigo-700 underline">Gradient descent</Link>, Newton&apos;s method and
            backpropagation (how neural networks find their slopes) all use this guess.
          </p>
        </Callout>
        <QuickCheck
          question="For f(x) = x² at x = 3, what is the secant slope (f(3 + h) − f(3)) / h with h = 0.1?"
          options={["6", "6.1", "6.01", "0.61"]}
          answer={1}
          explanation={
            <>
              (3.1² − 9) / 0.1 = 0.61 / 0.1 = 6.1. For x² the secant slope is exactly 2x + h. So it is higher than the true derivative 6 by exactly h.
              This one-sided estimate is called a <strong>forward difference</strong>. Its error grows in step with h.
            </>
          }
        />
      </Section>

      <Section id="derivative-function" title="The derivative is itself a function" eyebrow="See it">
        <p>A speedometer shows a new number at every moment. For the ball, the speed at time t is 2t:</p>
        <CompareTable
          head={["Time t", "0", "1", "2", "3"]}
          rows={[
            ["Metres t²", "0", "1", "4", "9"],
            ["Speed 2t", "0", "2", "4", "6"],
          ]}
        />
        <p>
          So the slopes make a new function, <Tex>{String.raw`f'(x)`}</Tex>. Its <strong>sign</strong> says whether f rises (above 0) or falls (below
          0). Its <strong>size</strong> says how steep f is. Its <strong>zeros</strong> mark flat spots, where peaks and valleys can be.
        </p>
        <p>Drag the point along the top curve. Guess the shape of the bottom curve before you reveal it.</p>
        <DerivativeTracer />
        <Callout kind="note" title="Going deeper: softplus and the sigmoid">
          <p>
            <strong>ReLU</strong> is max(0, x). <strong>Softplus</strong> <Tex>{String.raw`\ln(1+e^x)`}</Tex> is a smooth version of it, with e ≈
            2.718. Its derivative is <Tex>{String.raw`\frac{e^x}{1+e^x} = \frac{1}{1+e^{-x}} = \sigma(x)`}</Tex>, the <strong>sigmoid</strong>, an
            S-shaped curve from 0 to 1. That is why the dots form an S. Logistic regression’s loss (penalty score) is softplus of minus the margin.
          </p>
        </Callout>
      </Section>

      <Section id="rules" title="The rules you should know cold" eyebrow="Core">
        <p>
          You rarely work out a limit by hand. A few ready-made rules do it for you. For the ball, the power rule turns t² into 2t at once.
        </p>
        <p>
          The last rows matter most in machine learning (ML). Here a and b are fixed numbers, and g is a second function. sin, cos and tanh are standard curves. The sign 𝟙[x&gt;0] means 1 if x is above 0, else 0.
        </p>
        <CompareTable
          head={["f(x)", "f′(x)", "Remember"]}
          rows={[
            [<Tex key="a">{String.raw`x^n`}</Tex>, <Tex key="b">{String.raw`n\,x^{n-1}`}</Tex>, "Power rule. √x gives 1/(2√x)."],
            [<Tex key="a">{String.raw`e^x,\; a^x`}</Tex>, <Tex key="b">{String.raw`e^x,\; a^x \ln a`}</Tex>, "eˣ is its own slope."],
            [<Tex key="a">{String.raw`\ln x`}</Tex>, <Tex key="b">{String.raw`1/x`}</Tex>, "This is why 1/p shows up in ML."],
            [<Tex key="a">{String.raw`\sin x,\; \cos x`}</Tex>, <Tex key="b">{String.raw`\cos x,\; -\sin x`}</Tex>, "Angles in radians."],
            [<Tex key="a">{String.raw`a f + b g`}</Tex>, <Tex key="b">{String.raw`a f' + b g'`}</Tex>, "Sum rule: slopes add up."],
            [<Tex key="a">{String.raw`f\,g`}</Tex>, <Tex key="b">{String.raw`f'g + f g'`}</Tex>, "Product rule."],
            [<Tex key="a">{String.raw`f/g`}</Tex>, <Tex key="b">{String.raw`(f'g - f g')/g^2`}</Tex>, "Quotient rule."],
            [<Tex key="a">{String.raw`f(g(x))`}</Tex>, <Tex key="b">{String.raw`f'(g(x))\,g'(x)`}</Tex>, "Chain rule: the next lesson."],
            [<Tex key="a">{String.raw`\sigma(x) = \frac{1}{1+e^{-x}}`}</Tex>, <Tex key="b">{String.raw`\sigma(x)\,(1-\sigma(x))`}</Tex>, "Sigmoid. Peaks at 1/4."],
            [<Tex key="a">{String.raw`\tanh x`}</Tex>, <Tex key="b">{String.raw`1-\tanh^2 x`}</Tex>, "Peaks at 1 when x = 0."],
            [<Tex key="a">{String.raw`\max(0, x)`}</Tex>, <Tex key="b">{String.raw`\mathbb 1[x>0]`}</Tex>, "ReLU. No slope at exactly 0."],
            [<Tex key="a">{String.raw`\ln(1+e^x)`}</Tex>, <Tex key="b">{String.raw`\sigma(x)`}</Tex>, "Softplus, a smooth ReLU."],
          ]}
        />
        <Callout kind="note" title="Going deeper: the sigmoid derivative in three lines">
          <p>
            Write <Tex>{String.raw`\sigma(x) = (1+e^{-x})^{-1}`}</Tex>. The <Link href="/calculus/chain-rule" className="text-indigo-700 underline">chain rule</Link>{" "}
            gives <Tex>{String.raw`\sigma'(x) = (1+e^{-x})^{-2}\, e^{-x}`}</Tex>. Split it into two parts:{" "}
            <Tex>{String.raw`\frac{1}{1+e^{-x}} \cdot \frac{e^{-x}}{1+e^{-x}} = \sigma(x)\,(1-\sigma(x))`}</Tex>.
          </p>
          <p>A number times (1 minus that number) is at most 1/4, reached at σ = 1/2 (x = 0). The power rule for any n, such as −1.5, needs x above 0.</p>
        </Callout>
      </Section>

      <Section id="non-differentiable" title="Where derivatives break" eyebrow="Core">
        <p>
          Walk across a V-shaped valley. The ground goes down, then up. What is the slope at the very bottom? A slope exists only if both sides
          give the same ordinary number.
        </p>
        <p>
          There are three common ways to fail. A <strong>corner</strong>: the two slopes disagree. A <strong>jump</strong>: the curve breaks, so it is
          not <strong>continuous</strong>. A <strong>vertical tangent</strong>: the slope grows without limit.
        </p>
        <p>Pick a function below and shrink h. See if the two slopes meet.</p>
        <WhereDerivativesFail />
        <p>
          If a function has a derivative, it is continuous. The reverse is not true: |x| (the size of x, without its sign) has no jump, yet no slope at
          0.
        </p>
        <p>
          In ML the best-known corner is ReLU at 0. Next comes the <strong>L1 penalty</strong> |w| at w = 0, a fee on the size of a model&apos;s
          setting w. There, training methods use a <strong>subgradient</strong>: any slope between the left and right slopes, used as a stand-in.
        </p>
        <QuickCheck
          question="Is g(x) = x·|x| differentiable at x = 0?"
          options={["No: it contains |x|, which has a corner at 0", "Yes, and g′(0) = 0", "Yes, and g′(0) = 1", "Only from the right"]}
          answer={1}
          explanation={
            <>
              Use the definition: (g(h) − g(0)) / h = h·|h| / h = |h|, which goes to 0 from both sides. Multiplying by x flattens the corner. In fact
              g′(x) = 2|x| everywhere. So a part with a corner does not always spoil the whole function.
            </>
          }
        />
      </Section>

      <Section id="numerical" title="Derivatives by computer" eyebrow="Advanced">
        <p>
          A program can get a derivative in three ways. <strong>Symbolic</strong>: apply the rules to the formula. <strong>Numerical</strong>: put in a
          small h and divide. <strong>Automatic differentiation</strong>: apply the chain rule to every operation the program runs, as PyTorch and JAX
          do.
        </p>
        <p>
          Numerical slopes are too slow and rough for training big models. But they are the usual way to test slopes that you coded yourself. A better
          version steps both ways, from 2 − h to 2 + h. It is called the <strong>central difference</strong>. For the ball, (4.41 − 3.61) ÷ 0.2 = 4
          exactly.
        </p>
        <Formula
          label="Forward vs central differences"
          tex={String.raw`\frac{f(x+h)-f(x)}{h} = f'(x) + \tfrac{h}{2}f''(x) + O(h^2), \qquad \frac{f(x+h)-f(x-h)}{2h} = f'(x) + \tfrac{h^2}{6}f'''(x) + O(h^4)`}
          where={[
            [String.raw`x,\ h`, "the point and the small step"],
            [String.raw`f'`, "the true slope you are after"],
            [String.raw`f''`, "the second derivative: how fast the slope changes"],
            [String.raw`f'''`, "the third derivative: how fast f″ changes"],
            [String.raw`O(h^2),\ O(h^4)`, "smaller left-over terms, which shrink like h² or h⁴"],
          ]}
        >
          <strong>In words:</strong> each estimate is the true slope plus an error. For the ball with h = 0.1, forward gives 4.1 (error 0.1 ÷ 2 × 2 =
          0.1). Central gives 4 (error 0, because f‴ = 0).
        </Formula>
        <p>
          So the central error shrinks like h², much faster than h. Then why not take h tiny? Guess first.
        </p>
        <QuickCheck
          kind="predict"
          question="A computer finds the slope of sin x with h = 0.000000000000001 (10⁻¹⁵). Compared with h = 0.00001, the answer is:"
          options={["Far more accurate", "Much worse", "Exactly the same", "Exactly right"]}
          answer={1}
          explanation="Much worse. A computer keeps only about 16 digits. With such a tiny h, the two values agree in almost all of them. The figure below shows this."
        />
        <p>Slide h from large to tiny. Watch the two errors fall and then rise again.</p>
        <FiniteDifferenceError />
        <Trap
          title="“A smaller h always gives a better slope”"
          wrong="Set h = 10⁻¹⁵ to make the estimate as sharp as possible."
          right="With numbers of ordinary size, use h ≈ 10⁻⁵ for central differences."
          why="Subtracting two nearly equal numbers throws away most of their digits. Dividing by a tiny h then blows up what is left."
        />
        <Callout kind="note" title="Going deeper: round-off">
          <p>
            In float64, the usual number type, ε ≈ 2.2 × 10⁻¹⁶ (machine epsilon). The <strong>round-off</strong> error grows like ε/h. The best h
            balances it against the <strong>truncation</strong> error, which comes from h not being 0.
          </p>
        </Callout>
        <CompareTable
          head={["", "Symbolic", "Numerical (finite differences)", "Automatic (reverse mode)"]}
          rows={[
            ["Accuracy", "Exact", "Rough: relative error about 1e−8 to 1e−11 in float64", "Exact, apart from round-off"],
            ["Cost for n settings", "Formulas can grow huge", "2n runs of the function (central)", "About 2–4 runs, for all slopes"],
            ["Loops and if-branches", "Poor", "Fine", "Fine"],
            ["Used for", "Working out formulas", "Testing slopes, closed-off code", "Training neural networks"],
          ]}
          caption="“Reverse mode” works backwards from the output, so one pass gives every slope."
        />
        <p>
          The code repeats the ball, then does a <strong>gradient check</strong>. The <strong>gradient</strong> is the list of all
          slopes, one for each input. The check compares your formula with central differences.
        </p>
        <CodeBlock
          title="The ball, then a gradient check"
          code={`import numpy as np

# the ball
def ball(t):
    return t ** 2

for h in [1, 0.1, 0.01]:
    print(h, round((ball(2 + h) - ball(2)) / h, 4))       # average speed
print(round((ball(2.1) - ball(1.9)) / 0.2, 4))            # central difference

# gradient check
def grad_check(f, grad_f, x, h=1e-5):
    num = np.zeros_like(x)
    for i in range(x.size):
        e = np.zeros_like(x)
        e.flat[i] = h
        num.flat[i] = (f(x + e) - f(x - e)) / (2 * h)
    ana = grad_f(x)
    # relative error
    return np.linalg.norm(ana - num) / max(np.linalg.norm(ana) + np.linalg.norm(num), 1e-12)

f = lambda w: np.sum(np.log1p(np.exp(w)))     # softplus, summed
grad_f = lambda w: 1 / (1 + np.exp(-w))       # its slope: the sigmoid
x = np.array([-2.0, -0.5, 0.0, 0.7, 3.0])
print(f"{grad_check(f, grad_f, x):.0e}")`}
          output={`1 5.0
0.1 4.1
0.01 4.01
4.0
2e-11`}
          highlightLines={[18, 21]}
        />
        <p>A tiny last number means the formula is right. Above 0.001 would mean a bug.</p>
        <Callout kind="tip">
          <p>
            Check in float64, on a few random settings, with dropout (random silencing of parts of a network) off. Stay away from corners such as ReLU
            at 0, which raise false alarms.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Definition of f′(x)?", back: "The limit of (f(x + h) − f(x)) ÷ h as h goes to 0: the slope of the tangent." },
            { front: "Guess f(x + h) from the slope?", back: "f(x) + f′(x) × h, for small h, where f is smooth." },
            { front: "Derivative of the sigmoid σ(x)?", back: "σ(x) × (1 − σ(x)). At most 1/4, at x = 0." },
            { front: "Why is a central difference usually better?", back: "Its h error cancels, so what is left shrinks like h²." },
            { front: "Why can a very small h give a worse slope?", back: "f(x + h) and f(x) agree in almost all digits, and dividing by a tiny h blows up the round-off." },
            { front: "No jump, so there must be a derivative?", back: "No. |x| has a corner at 0: left slope −1, right slope +1." },
            { front: "It contains |x|, so no derivative at 0?", back: "Not always. x × |x| has derivative 0 at 0." },
            { front: "A ball rolls t² metres. Speed at t = 2 s?", back: "4 m/s. The average from 2 to 2 + h is 4 + h, and h shrinks to 0." },
          ]}
        />
        <Connections
          items={[
            { href: "/calculus/chain-rule", title: "Chain rule", why: "Slopes of functions inside functions, the heart of backpropagation." },
            { href: "/calculus/partial-derivatives-gradients", title: "Partial derivatives and gradients", why: "The same slope when there are many inputs." },
            { href: "/calculus/gradient-descent", title: "Gradient descent", why: "Use the slope to step downhill and learn." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Definition", body: "f′(x) = lim (f(x+h) − f(x))/h: the slope of the tangent, the rate at one instant." },
            { title: "Up close", body: "f(x+h) ≈ f(x) + f′(x)h." },
            { title: "Reading f′", body: "Sign = rising or falling. Size = steepness. Zeros = flat spots." },
            { title: "When it fails", body: "Corners, jumps, vertical tangents. Use a subgradient at a corner." },
            { title: "ML derivatives", body: "σ′ = σ(1−σ) ≤ 1/4. tanh′ = 1 − tanh² ≤ 1. ReLU′ is 0 or 1. softplus′ = σ. (ln x)′ = 1/x." },
            { title: "By computer", body: "Central differences with h ≈ 1e−5. A relative error near 1e−7 or less usually means your gradient is right." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a derivative? What does f′(2) = 3 mean in plain words?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is how fast the output changes at one point.
                </p>
                <p>
                  Precisely, it is the limit of (f(x+h) − f(x))/h as h → 0, the slope of the tangent line. f′(2) = 3 means that near x = 2 the output
                  changes about 3 times as fast as the input. Nudge x by 0.01 and f moves by about +0.03. For a loss (the model&apos;s error score), it
                  says which way to move a setting, and how strongly.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Derive the derivative of the sigmoid. Why does its maximum value matter for deep networks?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the slope is never above 1/4, so learning signals fade through many layers.
                </p>
                <p>
                  σ(x) = 1/(1 + e⁻ˣ), so σ′(x) = e⁻ˣ/(1 + e⁻ˣ)² = σ(x)(1 − σ(x)). It peaks at 1/4 when x = 0 and is nearly 0 for large |x|
                  (saturation).
                  Backpropagation multiplies in one such factor per layer. So these factors alone shrink the gradient at least 4× per layer. The
                  weights also multiply in, but usually do not make up for it. This is <strong>vanishing gradients</strong>. It is a big reason ReLU
                  (slope exactly 1 when x is above 0) replaced sigmoids in the hidden layers.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is ReLU differentiable? What do deep learning frameworks do at 0, and does it matter?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> not at 0, but programs pick a value there and it rarely matters.
                </p>
                <p>
                  At 0 the left slope is 0 and the right slope is 1, a corner. Frameworks return a subgradient, by custom ReLU′(0) = 0. Any value in
                  [0, 1] is valid. The input to a ReLU rarely lands on exactly 0.0. In practice, step-by-step training on random batches (SGD) works
                  well with these subgradients.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Show that differentiable implies continuous. Is the converse true?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a slope means no jump, but no jump does not mean a slope.
                </p>
                <p>
                  Write f(x+h) − f(x) = h · [(f(x+h) − f(x))/h]. As h → 0 the bracket tends to f′(x), a finite number, and h tends to 0. So the product
                  tends to 0, which means f(x+h) → f(x). The converse (the reverse claim) is false: |x| is continuous but has a corner at 0.
                  Weierstrass even built a function that is continuous everywhere and differentiable nowhere.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is the derivative of xˣ?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is xˣ(ln x + 1), for x above 0.
                </p>
                <p>
                  The power rule needs a fixed exponent. The exponential rule needs a fixed base. Neither is fixed here. So rewrite xˣ = e^(x ln x) and
                  use the chain rule: d/dx = e^(x ln x) · (ln x + 1). The same “take logs first” trick is why we maximise log-likelihoods (logs of how
                  probable the data are): products become sums.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why use central differences rather than forward differences, and how do you pick h?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> central differences are far more accurate, with h around 1e−5.
                </p>
                <p>
                  A Taylor expansion (writing f near x as a sum of powers of h) gives the errors. Forward error ≈ (h/2)f″, which shrinks like h.
                  Central error ≈ (h²/6)f‴, which shrinks like h².
                  Round-off adds about ε|f|/h. Balancing the two, for numbers near size 1, gives h ≈ √ε ≈ 1e−8 for forward (error about 1e−8). For
                  central it gives h ≈ ∛ε, about 1e−5 (error about 1e−10 to 1e−11). Going much smaller makes the estimate worse.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "You hand-wrote the backward pass of a custom layer. How do you convince yourself it is correct?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> compare your slopes with slopes measured by small steps.
                </p>
                <p>
                  Use gradient checking. In float64, pick a small random input. For each setting (or a random few), get your gradient g_a and a
                  central-difference estimate g_n. Compare them with the relative error ‖g_a − g_n‖ / (‖g_a‖ + ‖g_n‖), where ‖ ‖ is the length of the
                  list of slopes.
                  Around 1e−7 or less is correct, 1e−4 is suspicious, and 1e−2 or more is a bug. Switch off dropout and other randomness. Avoid points
                  right at corners (ReLU, max). Check the loss with its penalty terms included, and use tiny shapes so the loop is cheap. PyTorch ships
                  this as <code>torch.autograd.gradcheck</code>.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "The L1 penalty λ|w| is not differentiable at w = 0. How do optimizers handle it, and why does that produce exact zeros?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a weak pull from the data cannot move a weight off 0, so it stays exactly 0.
                </p>
                <p>
                  Here λ (“lambda”) sets the size of the penalty, and w is a weight (a setting of the model). At w = 0, every slope from −λ to λ is a
                  valid subgradient of λ|w|. This whole set is the <strong>subdifferential</strong>. A weight is at its best when 0 is in “data slope +
                  penalty slopes”. At w = 0 that holds whenever |∂loss/∂w| ≤ λ, where ∂loss/∂w is the slope of the data loss for this weight.
                  Proximal gradient (ISTA) and coordinate descent (one weight at a time) use <strong>soft-thresholding</strong>: w ← sign(z)·max(|z| −
                  ηλ, 0). Here z is the weight after a plain step on the data loss, and η (“eta”) is the step size. It snaps small weights to exactly 0.
                  Plain subgradient descent usually jitters around 0 without landing on it. So solvers for Lasso (regression with an L1 penalty)
                  usually avoid it.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
