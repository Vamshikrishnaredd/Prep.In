import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BuildUp, ErrorVsOrder, LinearVsQuadratic, TaylorExplorer } from "./widgets/taylor-series";

/** A 5 × 5 square grown by d on two sides: two strips and one tiny corner. d is drawn large so you can see it. */
function GrowingSquarePicture() {
  return (
    <svg
      viewBox="0 0 220 215"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A 5 by 5 square of area 25. Each side grows by d, which adds two thin strips of 5 times d and a tiny corner of d times d."
    >
      {[
        [20, 55, 140, 140, "#e0e7ff"],
        [20, 15, 140, 40, "#ffedd5"],
        [160, 55, 40, 140, "#ffedd5"],
        [160, 15, 40, 40, "#fbcfe8"],
      ].map(([x, y, w, h, fill]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill={String(fill)} stroke="#4f46e5" />
      ))}
      <g fontSize={11} textAnchor="middle" fill="#18181b">
        <text x={90} y={130} fontSize={14}>area 25</text>
        <text x={90} y={39}>5 × d</text>
        <text x={180} y={128}>5 × d</text>
        <text x={180} y={39}>d × d</text>
        <text x={90} y={209}>side 5</text>
        <text x={180} y={209}>d</text>
      </g>
    </svg>
  );
}

/** Function, its series about 0, and the radius R. */
const SERIES_ROWS = [
  [<Tex key="1">{String.raw`e^x`}</Tex>, <Tex key="2">{String.raw`\sum_{n\ge0}\frac{x^n}{n!}`}</Tex>, "∞"],
  [<Tex key="3">{String.raw`\sin x`}</Tex>, <Tex key="4">{String.raw`\sum_{n\ge0}\frac{(-1)^n x^{2n+1}}{(2n+1)!}=x-\frac{x^3}{6}+\frac{x^5}{120}-\cdots`}</Tex>, "∞"],
  [<Tex key="5">{String.raw`\cos x`}</Tex>, <Tex key="6">{String.raw`\sum_{n\ge0}\frac{(-1)^n x^{2n}}{(2n)!}=1-\frac{x^2}{2}+\frac{x^4}{24}-\cdots`}</Tex>, "∞"],
  [<Tex key="7">{String.raw`\frac{1}{1-x}`}</Tex>, <Tex key="8">{String.raw`\sum_{n\ge0}x^n=1+x+x^2+\cdots`}</Tex>, "1"],
  [<Tex key="9">{String.raw`\ln(1+x)`}</Tex>, <Tex key="10">{String.raw`\sum_{n\ge1}\frac{(-1)^{n+1}x^n}{n}=x-\frac{x^2}{2}+\frac{x^3}{3}-\cdots`}</Tex>, "1"],
  [<Tex key="11">{String.raw`(1+x)^{\alpha}`}</Tex>, <Tex key="12">{String.raw`1+\alpha x+\frac{\alpha(\alpha-1)}{2}x^2+\cdots`}</Tex>, "1"],
  [<Tex key="13">{String.raw`\sigma(x)=\frac{1}{1+e^{-x}}`}</Tex>, <Tex key="14">{String.raw`\frac12+\frac{x}{4}-\frac{x^3}{48}+\frac{x^5}{480}-\cdots`}</Tex>, "π"],
  [<Tex key="15">{String.raw`\ln(1+e^{x})`}</Tex>, <Tex key="16">{String.raw`\ln 2+\frac{x}{2}+\frac{x^2}{8}-\frac{x^4}{192}+\cdots`}</Tex>, "π"],
];

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>What is √26? You have no calculator. You do know that √25 = 5, so the answer is a bit over 5. But how far over?</p>
        <p>
          A <strong>Taylor series</strong> answers questions like this. It builds a simple copy of a hard curve at an easy point. The same idea is used to train
          machine learning models.
        </p>
      </Lead>

      <BigIdea
        hook="Start at an easy point nearby. Correct your guess with the slope, and then with how the slope bends."
        because="Up close, a smooth curve looks almost like a straight line. A gently bent curve (a parabola) copies it even better."
        mnemonic="Value, slope, bend: match them one at a time."
      >
        <GrowingSquarePicture />
      </BigIdea>

      <Section id="by-hand" title="√26 with a square" eyebrow="Start here">
        <p>
          A square with side 5 has area 25. A square with area 26 has side √26. So make each side a little longer, by d.
        </p>
        <StepsList
          items={[
            { title: "Look at what was added", body: "Two thin strips of 5 × d, so 10d. Plus a tiny corner d × d." },
            { title: "Forget the corner at first", body: "The two strips must add 1 to the area: 10d = 1." },
            { title: "Solve", body: "d = 0.1. So √26 is about 5.1." },
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Is 5.1 a little too big or a little too small?"
          options={["Too big", "Too small", "Exactly right", "Cannot say"]}
          answer={0}
          explanation="Too big. We forgot the corner. A side of 5.1 gives an area of 5.1² = 26.01, which is 0.01 more than we wanted. The next steps fix it."
        />
        <p>
          The corner is about 0.1² = 0.01. So the strips only need to add 1 − 0.01. Each 1 of d gives 10 of area, so take 0.01 ÷ 10 = 0.001 off d. The
          new guess is <strong>5.099</strong>.
        </p>
        <CompareTable
          head={["Guess", "Value", "Off by"]}
          rows={[
            ["Strips only", "5.1", "0.00098"],
            ["With corner", "5.099", "0.00002"],
            ["Real √26", "5.09902", "0"],
          ]}
        />
        <p>Now try the same two recipes farther out.</p>
        <CompareTable
          head={["x", "First guess", "Second", "Real √x"]}
          rows={[
            ["26", "5.1", "5.099", "5.09902"],
            ["30", "5.5", "5.475", "5.4772"],
            ["36", "6.1", "5.979", "6"],
          ]}
          caption="A local copy: very good near 25, worse far away."
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["√x, the hard curve", "the function", "f(x)"],
            ["25, the easy point", "expansion point", "a"],
            ["0.1, the slope of √x at 25", "first derivative", "f′(a)"],
            ["5 + (x − 25)/10", "first-order (linear) approximation", "P₁(x)"],
            ["5 + (x − 25)/10 − (x − 25)²/1000", "second-order Taylor polynomial", "P₂(x)"],
          ]}
        />
        <p>
          Where do 10 and 1000 come from? A <Link href="/calculus/derivatives" className="text-indigo-700 underline">derivative</Link> f′ (“f prime”)
          is the slope at one point. For √x it is 1/(2√x), so f′(25) = 1/10 = 0.1. The <strong>second derivative</strong> f″ says how fast the slope
          itself changes. Here f″(25) = −0.002. Half of that is −0.001 = −1/1000. That is the corner fix.
        </p>
      </Section>

      <Section id="idea" title="Match the derivatives at a point" eyebrow="Basics">
        <p>
          A <strong>polynomial</strong> is a sum of numbers times powers of x, such as 5 + 2x + 3x². It needs only adding and multiplying. The highest
          power is its <strong>order</strong> (or degree).
        </p>
        <p>
          Pick a point a. Order 0 matches only the value f(a): a flat line. Order 1 also matches the slope: the tangent line, which touches the curve at
          a. Order 2 also matches the bend (curvature). Each further term matches one more derivative, so the copy usually stays close for longer.
        </p>
        <p>
          <Tex>{String.raw`\Sigma`}</Tex> means “add these up”. <Tex>{String.raw`k!`}</Tex> (“k factorial”) means multiply 1 to k, so 3! = 6.{" "}
          <Tex>{String.raw`f^{(k)}`}</Tex> means “take the derivative k times”.
        </p>
        <Formula
          tex={String.raw`P_n(x)=\sum_{k=0}^{n}\frac{f^{(k)}(a)}{k!}(x-a)^k=f(a)+f'(a)(x-a)+\frac{f''(a)}{2}(x-a)^2+\cdots`}
          label="Taylor polynomial of order n about a"
          where={[
            ["P_n(x)", "the copy, of order n"],
            ["k", "counts the terms from 0 to n"],
            ["x", "where you want the answer"],
            ["a", "the easy point"],
            ["f^{(k)}(a)", "k-th derivative at a (order 0 is f itself)"],
            ["k!", "factorial (0! = 1)"],
            ["a = 0", "called the Maclaurin series"],
          ]}
        >
          <strong>In words:</strong> value, plus slope × step, plus half the bend × step². For √26: 5 + 0.1 × 1 + (−0.002 ÷ 2) × 1² = 5.099.
        </Formula>
        <p>
          Why divide by <Tex>{String.raw`k!`}</Tex>? Take the derivative of <Tex>{String.raw`(x-a)^k`}</Tex> exactly <Tex>k</Tex> times. You get{" "}
          <Tex>{String.raw`k!`}</Tex>. For example, (x − 25)² gives 2. Dividing by <Tex>{String.raw`k!`}</Tex> cancels it. Then the copy has the same{" "}
          <Tex>k</Tex>-th derivative as <Tex>f</Tex> at <Tex>a</Tex>.
        </p>
        <p>
          In the figure, raise the order and drag a. Watch where the copy stays on the curve. (ln is the natural
          logarithm. The sigmoid is an S-shaped curve that runs from 0 to 1.)
        </p>
        <TaylorExplorer />
        <Callout kind="intuition" title="Local, not global">
          Far from <Tex>a</Tex>, a polynomial of order 1 or more runs off to ±∞. Move <Tex>a</Tex> and the good region moves. So training methods build a
          fresh copy at every step.
        </Callout>
        <QuickCheck
          question={
            <>
              What is the coefficient of <Tex>x^3</Tex> (the number in front of it) in the Maclaurin series of <Tex>{String.raw`\sin x`}</Tex>?
            </>
          }
          options={[<Tex key="a">{String.raw`+\tfrac{1}{3}`}</Tex>, <Tex key="b">{String.raw`-\tfrac{1}{6}`}</Tex>, <Tex key="c">{String.raw`+\tfrac{1}{6}`}</Tex>, <Tex key="d">{String.raw`-\tfrac{1}{3}`}</Tex>]}
          answer={1}
          explanation="The third derivative of sin x is −cos x, which equals −1 at 0. Divide by 3! = 6 to get −1/6."
        />
      </Section>

      <Section id="series" title="Maclaurin series you should know cold" eyebrow="Core">
        <p>
          If you never stop adding terms, you get the Taylor <strong>series</strong>. It settles on a value (converges) when{" "}
          <Tex>{String.raw`|x-a|<R`}</Tex> and breaks down (diverges) when <Tex>{String.raw`|x-a|>R`}</Tex>. <Tex>R</Tex> is the{" "}
          <strong>radius of convergence</strong>.
        </p>
        <p>Press play. Look for the green lines at distance R.</p>
        <BuildUp />
        <p>These all start at a = 0. The letter α (“alpha”) is any fixed power, and e ≈ 2.718.</p>
        <CompareTable caption="Maclaurin series (a = 0)" head={["Function", "Series", "Radius R"]} rows={SERIES_ROWS} />
        <Callout kind="tip" title="Where the radius comes from">
          <p>
            <Tex>R</Tex> is the distance from <Tex>a</Tex> to the nearest point where the function breaks. That point is called a{" "}
            <strong>singularity</strong>. At x = 1, <Tex>{String.raw`1/(1-x)`}</Tex> divides by zero. At x = −1, <Tex>{String.raw`\ln(1+x)`}</Tex>{" "}
            needs ln 0. Both are 1 away from 0, so <Tex>R=1</Tex>.
          </p>
          <p>
            The break point can be hidden among the <strong>complex numbers</strong> (numbers that also use i, where i² = −1). The sigmoid looks smooth
            for every ordinary x. But its bottom part <Tex>{String.raw`1+e^{-x}`}</Tex> is zero at <Tex>{String.raw`x=\pm i\pi`}</Tex>. So its series
            fails beyond <Tex>{String.raw`|x|=\pi`}</Tex>.
          </p>
        </Callout>
        <QuickCheck
          question={
            <>
              The sigmoid has no real singularity, yet its Maclaurin series only converges for <Tex>{String.raw`|x|<\pi`}</Tex>. Why?
            </>
          }
          options={[
            "Its derivatives grow too fast to be summed",
            "It has poles at ±iπ in the complex plane, and R is the distance to the nearest one",
            "Sigmoid is not infinitely differentiable at 0",
            "Convergence radius is always π for bounded functions",
          ]}
          answer={1}
          explanation="1 + e^(−x) = 0 at x = ±iπ (and other odd multiples). Such a break point is called a pole. The nearest one is π away from 0, and that caps the radius."
        />
        <Callout kind="note" title="Going deeper: fine print on the radius">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              If you start the sigmoid at <Tex>a</Tex> instead of 0, then <Tex>{String.raw`R=\sqrt{a^2+\pi^2}`}</Tex>.
            </li>
            <li>
              If α is 0, 1, 2 and so on, <Tex>{String.raw`(1+x)^{\alpha}`}</Tex> is already a polynomial. Then the series stops and works for every x.
            </li>
            <li>
              A series can converge and still give the wrong value. The classic case is <Tex>{String.raw`e^{-1/x^2}`}</Tex>, set to 0 at x = 0. All its
              derivatives at 0 are zero. The functions in the table do not behave like this inside R.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section id="remainder" title="How wrong is the polynomial?" eyebrow="Core">
        <p>
          What is left over after order <Tex>n</Tex> is the <strong>remainder</strong>, or error. It looks like the <em>next</em> term, but with the
          derivative taken at an unknown point <Tex>{String.raw`\xi`}</Tex> (“ksi”).
        </p>
        <Formula
          tex={String.raw`R_n(x)=f(x)-P_n(x)=\frac{f^{(n+1)}(\xi)}{(n+1)!}(x-a)^{n+1},\qquad \xi\in(a,x)`}
          label="Lagrange remainder"
          where={[
            ["R_n(x)", "what is left over (not the radius R)"],
            ["n+1", "the first order you skipped"],
            [String.raw`\xi`, "an unknown point between a and x"],
          ]}
        >
          <strong>In words:</strong> for √26 with n = 1, the error is about −0.002 ÷ 2 × 1² = −0.001. So 5.1 is too big by about 0.001. The true gap is
          0.00098.
        </Formula>
        <p>
          You do not know <Tex>{String.raw`\xi`}</Tex>. But suppose that derivative is never bigger than <Tex>M</Tex> in size between a and x. Then you
          get a promise: <Tex>{String.raw`|R_n(x)|\le \dfrac{M\,|x-a|^{n+1}}{(n+1)!}`}</Tex>.
        </p>
        <p>
          Example: <Tex>{String.raw`e^1`}</Tex> with <Tex>n=5</Tex> gives <Tex>{String.raw`P_5(1)=2.71667`}</Tex>. The promise is{" "}
          <Tex>{String.raw`e/720\approx0.0038`}</Tex>. The true error is 0.0016.
        </p>
        <p>
          <strong>Big-O</strong> says it shortly: the error is <Tex>{String.raw`O(|x-a|^{n+1})`}</Tex> when you are close. Halve the distance for √x
          near 25. The order 1 error drops about 4× (0.00098 to 0.00025). The order 2 error drops about 8×.
        </p>
        <p>In the next figure, slide x past the radius and see the error line turn upward.</p>
        <ErrorVsOrder />
        <Trap
          title="“more terms always give a better answer”"
          wrong="ln(1+x) at x = 2: 12 terms must beat 3 terms."
          right="3 terms give 2.67. 12 terms give about −220. The true value is ln 3 ≈ 1.10."
          why="R = 1 here. Even inside R, the error can shrink very slowly: x = 0.95 needs dozens of terms. A Taylor polynomial is a local tool, not a curve through many points."
        />
      </Section>

      <Section id="ml" title="Where machine learning uses it" eyebrow="Advanced">
        <p>
          A model has settings called <strong>weights</strong> <Tex>w</Tex>. The <strong>loss</strong> <Tex>L(w)</Tex> says how wrong it is. Training
          looks for a step <Tex>{String.raw`\delta`}</Tex> (“delta”) that lowers the loss.
        </p>
        <p>
          <strong>Gradient descent is a first-order Taylor method.</strong> The <strong>gradient</strong> <Tex>{String.raw`\nabla L`}</Tex> (“nabla L”)
          is the list of slopes, one per weight. The tangent copy of the loss is{" "}
          <Tex>{String.raw`L(w+\delta)\approx L(w)+\nabla L(w)^{\top}\delta`}</Tex>. Here <Tex>{String.raw`\nabla L^{\top}\delta`}</Tex> means: multiply
          each slope by its step, then add.
        </p>
        <p>
          This has no bottom, so you add a fee for long steps: <Tex>{String.raw`L(w)+\nabla L^{\top}\delta+\tfrac{1}{2\eta}\|\delta\|^2`}</Tex>. Here{" "}
          <Tex>{String.raw`\|\delta\|^2`}</Tex> is the step length squared. The number <Tex>{String.raw`\eta`}</Tex> (“eta”) is the{" "}
          <strong>learning rate</strong>, which sets how big a step you take. The lowest point of this new copy is{" "}
          <Tex>{String.raw`\delta=-\eta\nabla L`}</Tex>.
        </p>
        <p>
          <strong>Newton&apos;s method is the second-order version.</strong> Keep one more term. Now the copy is a bowl-shaped curve (when it bends
          upward), and you can jump to its lowest point.
        </p>
        <Formula
          tex={String.raw`L(w+\delta)\approx L(w)+\nabla L^{\top}\delta+\tfrac12\,\delta^{\top}H\,\delta\;\;\Longrightarrow\;\;\delta^{*}=-H^{-1}\nabla L,\quad H=\nabla^2L(w)`}
          phoneTex={String.raw`\begin{gathered}L(w+\delta)\approx L+\nabla L^{\top}\delta+\tfrac12\delta^{\top}H\delta\\ \delta^{*}=-H^{-1}\nabla L\\ H=\nabla^2L(w)\end{gathered}`}
          label="Newton step"
          where={[
            ["L", "the loss, at weights w"],
            [String.raw`\delta`, "the step you add"],
            [String.raw`\nabla L`, "the list of slopes"],
            ["H", "Hessian: the table of all second derivatives"],
            [String.raw`\nabla^2`, "“take all second derivatives”"],
            [String.raw`{}^{\top}`, "turns a list on its side, to multiply"],
            [String.raw`H^{-1}`, "undoes H (one weight: 1 ÷ H)"],
            [String.raw`\delta^{*}`, "the best step"],
          ]}
        >
          <strong>In words:</strong> step = −slope ÷ bend. Take the loss L(w) = w³/3 − 26w, whose slope is w² − 26. At w = 5 the slope is −1 and the bend
          is 10. The step is 1 ÷ 10 = 0.1, so you land on 5.1: our first guess for √26.
        </Formula>
        <p>Press both step buttons from the same start. Then drag the point to a flat part.</p>
        <LinearVsQuadratic />
        <p>
          If the loss is exactly a bowl (<strong>convex quadratic</strong>), Newton needs one step. The price is <Tex>H</Tex>: with <Tex>d</Tex>{" "}
          weights, <Tex>{String.raw`O(d^2)`}</Tex> memory and <Tex>{String.raw`O(d^3)`}</Tex> time. So deep learning uses cheaper stand-ins. Newton
          also needs <Tex>{String.raw`H\succ0`}</Tex> (curving upward in every direction). Near a peak or a saddle (up one way, down another), it can
          jump the wrong way.
        </p>
        <Callout kind="note" title="Going deeper: step sizes and cheaper stand-ins">
          On a quadratic bowl, keep <Tex>{String.raw`\eta`}</Tex> under <Tex>{String.raw`2/\lambda_{\max}(H)`}</Tex> or gradient descent blows up. Even with a safe size, it crawls along flat directions.{" "}
          <Tex>{String.raw`\lambda_{\max}`}</Tex> is the strongest bend in any direction. The usual stand-ins for Newton are L-BFGS, Adam&apos;s
          per-weight scaling and K-FAC.
        </Callout>
        <Callout kind="note" title="Everyday approximations that are just first terms">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              For small <Tex>x</Tex>: <Tex>{String.raw`\log(1+x)\approx x`}</Tex> and <Tex>{String.raw`e^x-1\approx x`}</Tex> (log is the natural log).
              Code libraries have <code>log1p</code> and <code>expm1</code> for these. Plain <code>log(1 + 1e-10)</code> gets only about 7 digits right.
            </li>
            <li>
              Small angles, in radians: <Tex>{String.raw`\sin\theta\approx\theta`}</Tex>, <Tex>{String.raw`\cos\theta\approx1-\theta^2/2`}</Tex>.
            </li>
            <li>
              Sigmoid near 0: <Tex>{String.raw`\sigma(x)\approx\tfrac12+\tfrac{x}{4}`}</Tex>. Its slope{" "}
              <Tex>{String.raw`\sigma'=\sigma(1-\sigma)`}</Tex> is never above 1/4. So the Hessian in logistic regression is at most{" "}
              <Tex>{String.raw`\tfrac14X^{\top}X`}</Tex> (X is the data table).
            </li>
            <li>
              Softplus <Tex>{String.raw`\ln(1+e^x)`}</Tex> is <Tex>{String.raw`\approx e^{x}`}</Tex> for very negative x and{" "}
              <Tex>{String.raw`\approx x`}</Tex> for large x. It is a smooth ReLU (the function max(0, x)). Near 0 it is{" "}
              <Tex>{String.raw`\ln2+x/2+x^2/8`}</Tex>.
            </li>
            <li>
              Delta method: <Tex>{String.raw`\operatorname{Var}\,g(X)\approx g'(\mu)^2\operatorname{Var}X`}</Tex>. Var is the spread, μ (“mu”) the
              average, g any smooth function. It is a first-order copy, good when X stays near μ.
            </li>
          </ul>
        </Callout>
        <CodeBlock
          lang="python"
          title="Series with sympy, Newton with numpy"
          code={`import numpy as np
import sympy as sp

x, t = sp.symbols("x t")
print(sp.series(sp.sqrt(25 + t), t, 0, 3))  # t = x - 25
d = 1  # x = 26
print(5 + d / 10, round(5 + d / 10 - d**2 / 1000, 5), round(np.sqrt(26), 5))

print(sp.series(sp.exp(x), x, 0, 6))
print(sp.series(1 / (1 + sp.exp(-x)), x, 0, 6))  # sigmoid

# Newton's method on a 1-D loss using f'(w) and f''(w)
f1 = lambda w: 1 / (1 + np.exp(-w)) - 0.9  # derivative of softplus(w) - 0.9 w
f2 = lambda w: np.exp(-w) / (1 + np.exp(-w)) ** 2
w = 0.0
for _ in range(6):
    w -= f1(w) / f2(w)  # jump to the bottom of the local parabola
print(round(w, 4))  # log(9) = 2.1972, the point where sigmoid(w) = 0.9`}
          output={`5 + t/10 - t**2/1000 + O(t**3)
5.1 5.099 5.09902
1 + x + x**2/2 + x**3/6 + x**4/24 + x**5/120 + O(x**6)
1/2 + x/4 - x**3/48 + x**5/480 + O(x**6)
2.1972`}
        />
        <QuickCheck
          question="You run Newton's method on a loss that is exactly a convex quadratic. How many iterations to reach the minimum?"
          options={["One", "About log(1/ε)", "As many as the dimension", "It diverges unless η is small"]}
          answer={0}
          explanation="The second-order copy equals the loss exactly, so the bottom of the copy is the true minimum. One Newton step gets there from anywhere."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "The Taylor polynomial of order 2 about a?", back: "f(a) + f′(a)(x − a) + f″(a)(x − a)²/2" },
            { front: "The Newton step?", back: "δ = −H⁻¹∇L. With one weight: −slope ÷ bend. It finds a bottom only if the bend is upward." },
            { front: "Shortcuts near 0 for eˣ, ln(1+x), sin x and the sigmoid?", back: "eˣ ≈ 1 + x\nln(1+x) ≈ x\nsin x ≈ x\nσ(x) ≈ ½ + x/4" },
            { front: "Why divide the k-th term by k! ?", back: "The k-th derivative of (x − a)ᵏ is k!. Dividing cancels it, so the derivatives match at a." },
            { front: "Why does gradient descent need a learning rate?", back: "A straight copy has no bottom. The rate limits how far you trust it." },
            { front: "Do more terms always give a better answer?", back: "No. Outside the radius of convergence, adding terms makes the error grow in the long run." },
            { front: "Is a Taylor polynomial good everywhere?", back: "No. It is local. The √x copy built at 25 gives 6.1 for √36 at order 1, but the answer is 6." },
            { front: "√26 from √25 = 5?", back: "First order: 5 + 1/10 = 5.1\nSecond order: 5.1 − 1/1000 = 5.099\nReal: 5.09902" },
          ]}
        />
        <Connections
          items={[
            { href: "/calculus/derivatives", title: "Derivatives", why: "The slope used in every first-order copy." },
            { href: "/calculus/gradient-descent", title: "Gradient descent", why: "Walking downhill on a fresh first-order copy at each step." },
            { href: "/calculus/convexity-hessian", title: "Convexity and the Hessian", why: "The table of bends that decides if the second-order copy is a bowl." },
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "Its sigmoid has the slope of at most 1/4 used above." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The formula", body: "Pₙ(x) = Σ f⁽ᵏ⁾(a)/k! · (x−a)ᵏ. It matches f and its first n derivatives at a. With a = 0 it is called Maclaurin." },
            { title: "Memorize", body: "eˣ, sin, cos (R = ∞). 1/(1−x), ln(1+x) (R = 1). (1+x)^α ≈ 1 + αx. σ(x) ≈ ½ + x/4." },
            { title: "Error", body: "The next term, with f⁽ⁿ⁺¹⁾ at some ξ: O(|x−a|ⁿ⁺¹). More terms help inside R, hurt outside." },
            { title: "Radius of convergence", body: "Distance from a to the nearest break point, complex ones included. σ has them at ±iπ, so R = π at a = 0." },
            { title: "Optimization", body: "Gradient descent: first-order copy plus a step size. Newton: second-order copy, step −H⁻¹∇L. Costs O(d³) and needs H ≻ 0." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Write the Taylor series of f about a and explain the k! in the denominator.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> k! keeps each derivative the right size.
                </p>
                <p>
                  f(x) = Σ f⁽ᵏ⁾(a)/k! · (x−a)ᵏ, where the series converges to f. Taking the derivative of (x−a)ᵏ k times gives k!. So dividing by k!
                  makes the k-th derivative of the polynomial equal f⁽ᵏ⁾(a).
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Show that gradient descent is a first-order Taylor method.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it takes a limited step down a straight copy of the loss.
                </p>
                <p>
                  Expand L(w+δ) ≈ L(w) + ∇Lᵀδ. This is linear, so it has no lowest value (if ∇L is not 0). Adding the fee ‖δ‖²/(2η) keeps the step
                  short. The minimizer is then δ = −η∇L. So η is one divided by an assumed curvature.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Derive the Newton update from a second-order Taylor expansion.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> copy the loss with a parabola and jump to its flat point.
                </p>
                <p>
                  L(w+δ) ≈ L + gᵀδ + ½δᵀHδ, where g is the gradient. Set the slope in δ to zero: g + Hδ = 0, so δ = −H⁻¹g. This needs H to have an
                  inverse, and it is a minimum when H ≻ 0. Then it is exact (one step) if L is quadratic.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why use log1p(x) instead of log(1 + x) for tiny x?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> adding 1 first throws away digits of x.
                </p>
                <p>
                  Near machine epsilon (about 10⁻¹⁶, the smallest gap the computer can see next to 1), 1 + x rounds to 1 or loses most of x&apos;s
                  digits. log1p works from x itself, in effect like the series x − x²/2 + …, so it keeps full relative accuracy. Same story for expm1.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "The sigmoid is infinitely differentiable on the real line. Why does its Maclaurin series diverge for |x| > π?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it breaks at complex points that are π away from 0.
                </p>
                <p>
                  The radius of convergence is set by singularities in the complex plane. 1 + e^(−x) is zero at x = ±iπ, so σ has poles there. Being
                  smooth on the real line says nothing about that. Being analytic (equal to its series near a point) also does not mean the series
                  converges everywhere.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why do deep-learning optimizers rarely use full Newton steps even though they converge in far fewer iterations?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the Hessian is far too big, and the loss is not one simple bowl.
                </p>
                <p>
                  The Hessian has d² entries and solving with it costs O(d³), with d in the millions or billions. The loss is also non-convex, so H can
                  be indefinite. Then the quadratic model&apos;s flat point is a saddle or a maximum. Practical methods estimate the bend cheaply
                  (diagonal scaling in Adam, quasi-Newton L-BFGS, Hessian-vector products, K-FAC) or damp it (H + λI).
                </p>
                <p>Near a good minimum of a smooth loss, each step roughly squares the error (quadratic convergence).</p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
