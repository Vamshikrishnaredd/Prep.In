import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BuildUp, ErrorVsOrder, LinearVsQuadratic, TaylorExplorer } from "./widgets/taylor-series";

export default function Lesson() {
  return (
    <>
      <Lead>
        A Taylor series replaces a complicated function with a polynomial that matches its value, slope, curvature and so on at one point. Polynomials are
        easy to evaluate, differentiate and minimize, which is why this one idea sits behind gradient descent, Newton&apos;s method, and half the
        &quot;≈&quot; signs you meet in machine learning.
      </Lead>

      <Section id="idea" title="Match the derivatives at a point" eyebrow="Basics">
        <p>
          Pick a point <Tex>a</Tex>. A degree-0 polynomial can only match the value <Tex>f(a)</Tex>: a flat line. Degree 1 also matches the slope: the tangent
          line. Degree 2 matches the curvature too, and so on. Each extra term pins down one more derivative, so the polynomial hugs the function more tightly
          and for longer.
        </p>
        <Formula
          tex={String.raw`P_n(x)=\sum_{k=0}^{n}\frac{f^{(k)}(a)}{k!}(x-a)^k=f(a)+f'(a)(x-a)+\frac{f''(a)}{2}(x-a)^2+\cdots`}
          label="Taylor polynomial of order n about a"
          where={[
            ["f^{(k)}(a)", "k-th derivative of f evaluated at a"],
            ["k!", "factorial; it cancels the k factors that differentiating (x−a)^k produces"],
            ["a = 0", "the special case is called the Maclaurin series"],
          ]}
        />
        <p>
          The <Tex>{String.raw`1/k!`}</Tex> is not decoration. Differentiate <Tex>{String.raw`(x-a)^k`}</Tex> exactly <Tex>k</Tex> times and you get{" "}
          <Tex>{String.raw`k!`}</Tex>, so dividing by it makes the <Tex>k</Tex>-th derivative of the polynomial equal <Tex>{String.raw`f^{(k)}(a)`}</Tex>.
        </p>
        <TaylorExplorer />
        <Callout kind="intuition" title="Local, not global">
          The polynomial is built entirely from information at one point. Close to <Tex>a</Tex> it is excellent; far away it is unconstrained and, for a
          polynomial, shoots off to ±∞. Moving <Tex>a</Tex> moves the sweet spot. That is exactly why optimizers re-expand around every new iterate.
        </Callout>
        <QuickCheck
          question={
            <>
              What is the coefficient of <Tex>x^3</Tex> in the Maclaurin series of <Tex>{String.raw`\sin x`}</Tex>?
            </>
          }
          options={[<Tex key="a">{String.raw`+\tfrac{1}{3}`}</Tex>, <Tex key="b">{String.raw`-\tfrac{1}{6}`}</Tex>, <Tex key="c">{String.raw`+\tfrac{1}{6}`}</Tex>, <Tex key="d">{String.raw`-\tfrac{1}{3}`}</Tex>]}
          answer={1}
          explanation="The third derivative of sin x is −cos x, which equals −1 at 0. Divide by 3! = 6 to get −1/6."
        />
      </Section>

      <Section id="series" title="Maclaurin series you should know cold" eyebrow="Core">
        <p>
          Letting <Tex>n\to\infty</Tex> gives the Taylor <em>series</em>. Whether it actually equals the function depends on the radius of convergence{" "}
          <Tex>R</Tex>: the series converges for <Tex>{String.raw`|x-a|<R`}</Tex> and diverges for <Tex>{String.raw`|x-a|>R`}</Tex>. Watch the terms arrive one at a
          time:
        </p>
        <BuildUp />
        <CompareTable
          caption="Maclaurin series (a = 0)"
          head={["Function", "Series", "Radius R"]}
          rows={[
            [<Tex key="1">{String.raw`e^x`}</Tex>, <Tex key="2">{String.raw`\sum_{n\ge0}\frac{x^n}{n!}`}</Tex>, "∞"],
            [<Tex key="3">{String.raw`\sin x`}</Tex>, <Tex key="4">{String.raw`\sum_{n\ge0}\frac{(-1)^n x^{2n+1}}{(2n+1)!}=x-\frac{x^3}{6}+\frac{x^5}{120}-\cdots`}</Tex>, "∞"],
            [<Tex key="5">{String.raw`\cos x`}</Tex>, <Tex key="6">{String.raw`\sum_{n\ge0}\frac{(-1)^n x^{2n}}{(2n)!}=1-\frac{x^2}{2}+\frac{x^4}{24}-\cdots`}</Tex>, "∞"],
            [<Tex key="7">{String.raw`\frac{1}{1-x}`}</Tex>, <Tex key="8">{String.raw`\sum_{n\ge0}x^n=1+x+x^2+\cdots`}</Tex>, "1"],
            [<Tex key="9">{String.raw`\ln(1+x)`}</Tex>, <Tex key="10">{String.raw`\sum_{n\ge1}\frac{(-1)^{n+1}x^n}{n}=x-\frac{x^2}{2}+\frac{x^3}{3}-\cdots`}</Tex>, "1"],
            [<Tex key="11">{String.raw`(1+x)^{\alpha}`}</Tex>, <Tex key="12">{String.raw`1+\alpha x+\frac{\alpha(\alpha-1)}{2}x^2+\cdots`}</Tex>, "1"],
            [<Tex key="13">{String.raw`\sigma(x)=\frac{1}{1+e^{-x}}`}</Tex>, <Tex key="14">{String.raw`\frac12+\frac{x}{4}-\frac{x^3}{48}+\frac{x^5}{480}-\cdots`}</Tex>, "π"],
            [<Tex key="15">{String.raw`\ln(1+e^{x})`}</Tex>, <Tex key="16">{String.raw`\ln 2+\frac{x}{2}+\frac{x^2}{8}-\frac{x^4}{192}+\cdots`}</Tex>, "π"],
          ]}
        />
        <Callout kind="tip" title="Where the radius comes from">
          The radius is the distance from <Tex>a</Tex> to the nearest singularity, <em>including complex ones</em>. For <Tex>{String.raw`1/(1-x)`}</Tex> the pole is
          at 1 and for <Tex>{String.raw`\ln(1+x)`}</Tex> the log blows up at −1, so <Tex>R=1</Tex>. The sigmoid is perfectly smooth on the real line, yet its
          series dies at <Tex>{String.raw`|x|=\pi`}</Tex> because the denominator <Tex>{String.raw`1+e^{-x}`}</Tex> vanishes at <Tex>{String.raw`x=\pm i\pi`}</Tex>.
          Recentring at <Tex>a</Tex> gives <Tex>{String.raw`R=\sqrt{a^2+\pi^2}`}</Tex>.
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
          explanation="1 + e^(−x) = 0 at x = ±iπ (and odd multiples). The nearest singularity to 0 sits at distance π, and that caps the radius, even though real-line behaviour looks harmless."
        />
      </Section>

      <Section id="remainder" title="How wrong is the polynomial?" eyebrow="Core">
        <p>
          Stopping at order <Tex>n</Tex> leaves a remainder. The Lagrange form says the error is the <em>next</em> term, but with the derivative evaluated at some
          unknown point between <Tex>a</Tex> and <Tex>x</Tex>:
        </p>
        <Formula
          tex={String.raw`R_n(x)=f(x)-P_n(x)=\frac{f^{(n+1)}(\xi)}{(n+1)!}(x-a)^{n+1},\qquad \xi\in(a,x)`}
          label="Lagrange remainder"
        />
        <p>
          Bound the derivative by <Tex>M</Tex> on that interval and you get a usable guarantee:{" "}
          <Tex>{String.raw`|R_n(x)|\le \dfrac{M\,|x-a|^{n+1}}{(n+1)!}`}</Tex>. For example, <Tex>{String.raw`e^1`}</Tex> with <Tex>n=5</Tex> gives{" "}
          <Tex>{String.raw`P_5(1)=2.71667`}</Tex>, and the bound is <Tex>{String.raw`e/720\approx0.0038`}</Tex>; the true error is 0.0016.
        </p>
        <p>
          In Big-O language, the error after keeping terms through order <Tex>n</Tex> is <Tex>{String.raw`O(|x-a|^{n+1})`}</Tex>. Halve the distance and a
          first-order approximation (error <Tex>{String.raw`\sim h^2`}</Tex>) gets 4× better, a second-order one (<Tex>{String.raw`\sim h^3`}</Tex>) gets 8× better.
          That is the intuition behind &quot;second-order methods converge quadratically&quot;.
        </p>
        <ErrorVsOrder />
        <Callout kind="pitfall" title="Convergent is not the same as fast">
          Inside the radius the error is guaranteed to shrink, but near the edge it shrinks painfully slowly: ln(1+x) at x = 0.95 needs dozens of terms. Outside the
          radius, more terms make things <em>worse</em>. A Taylor polynomial is a local tool, not an interpolation scheme.
        </Callout>
      </Section>

      <Section id="ml" title="Where machine learning uses it" eyebrow="Advanced">
        <p>
          <strong>Gradient descent is a first-order Taylor method.</strong> Near the current weights <Tex>w</Tex>, approximate the loss by its tangent:{" "}
          <Tex>{String.raw`L(w+\delta)\approx L(w)+\nabla L(w)^{\top}\delta`}</Tex>. This is linear in <Tex>\delta</Tex>, so it has no minimum; you can always
          make it lower by going farther downhill. To keep the approximation honest you cap the step with a learning rate <Tex>\eta</Tex>. In effect the loss is
          modelled as <Tex>{String.raw`L(w)+\nabla L^{\top}\delta+\tfrac{1}{2\eta}\|\delta\|^2`}</Tex>, whose minimum is the familiar{" "}
          <Tex>{String.raw`\delta=-\eta\nabla L`}</Tex>.
        </p>
        <p>
          <strong>Newton&apos;s method is the second-order version.</strong> Keep one more term and the model becomes a parabola with a real vertex:
        </p>
        <Formula
          tex={String.raw`L(w+\delta)\approx L(w)+\nabla L^{\top}\delta+\tfrac12\,\delta^{\top}H\,\delta\;\;\Longrightarrow\;\;\delta^{*}=-H^{-1}\nabla L,\quad H=\nabla^2L(w)`}
          label="Newton step"
          where={[
            ["H", "Hessian: matrix of second derivatives, the multivariable curvature"],
            ["\\delta^{*}", "jump to the vertex of the local quadratic"],
          ]}
        />
        <LinearVsQuadratic />
        <p>
          On an exactly quadratic loss, Newton lands on the minimum in one step; gradient descent needs a step size under <Tex>{String.raw`2/\lambda_{\max}(H)`}</Tex> to
          avoid diverging, and crawls along flat directions. The price is that you must form and solve with <Tex>H</Tex>: <Tex>{String.raw`O(d^2)`}</Tex> memory and{" "}
          <Tex>{String.raw`O(d^3)`}</Tex> time for <Tex>d</Tex> parameters, which is why deep learning uses approximations (L-BFGS, Adam&apos;s diagonal scaling,
          K-FAC) instead. Newton also needs <Tex>H\succ0</Tex>: near a saddle or maximum, the quadratic model&apos;s vertex is a maximum and the step goes the wrong
          way.
        </p>
        <Callout kind="note" title="Everyday approximations that are just first terms">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <Tex>{String.raw`\log(1+x)\approx x`}</Tex> and <Tex>{String.raw`e^x-1\approx x`}</Tex> for small <Tex>x</Tex>; this is why numerical libraries
              ship <code>log1p</code> and <code>expm1</code> (computing <code>log(1 + 1e-10)</code> naively loses most digits).
            </li>
            <li>
              Small angles: <Tex>{String.raw`\sin\theta\approx\theta`}</Tex>, <Tex>{String.raw`\cos\theta\approx1-\theta^2/2`}</Tex>.
            </li>
            <li>
              Sigmoid near 0: <Tex>{String.raw`\sigma(x)\approx\tfrac12+\tfrac{x}{4}`}</Tex>; the slope <Tex>{String.raw`\sigma'=\sigma(1-\sigma)`}</Tex> peaks at 1/4,
              which is why logistic-regression Hessians are bounded by <Tex>{String.raw`\tfrac14X^{\top}X`}</Tex>.
            </li>
            <li>
              Softplus <Tex>{String.raw`\ln(1+e^x)`}</Tex> is <Tex>{String.raw`\approx e^{x}`}</Tex> for very negative x and <Tex>{String.raw`\approx x`}</Tex> for
              large x: a smooth ReLU. Near 0 it is <Tex>{String.raw`\ln2+x/2+x^2/8`}</Tex>.
            </li>
            <li>
              Delta method: <Tex>{String.raw`\operatorname{Var}\,g(X)\approx g'(\mu)^2\operatorname{Var}X`}</Tex>, a first-order Taylor expansion of a statistic.
            </li>
          </ul>
        </Callout>
        <CodeBlock
          lang="python"
          title="Series with sympy, Newton with numpy"
          code={`import numpy as np
import sympy as sp

x = sp.symbols("x")
print(sp.series(sp.exp(x), x, 0, 6))
print(sp.series(1 / (1 + sp.exp(-x)), x, 0, 6))  # sigmoid

# Newton's method on a 1-D loss using f'(w) and f''(w)
f1 = lambda w: 1 / (1 + np.exp(-w)) - 0.9  # derivative of softplus(w) - 0.9 w
f2 = lambda w: np.exp(-w) / (1 + np.exp(-w)) ** 2
w = 0.0
for _ in range(6):
    w -= f1(w) / f2(w)  # jump to the vertex of the local parabola
print(w)  # ~ log(9) = 2.197, the point where sigmoid(w) = 0.9`}
          output={`1 + x + x**2/2 + x**3/6 + x**4/24 + x**5/120 + O(x**6)
1/2 + x/4 - x**3/48 + x**5/480 + O(x**6)`}
        />
        <QuickCheck
          question="You run Newton's method on a loss that is exactly a convex quadratic. How many iterations to reach the minimum?"
          options={["One", "About log(1/ε)", "As many as the dimension", "It diverges unless η is small"]}
          answer={0}
          explanation="The second-order Taylor polynomial equals the loss exactly, so the vertex of the local parabola is the true minimum. One Newton step gets there from anywhere."
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The formula", body: "P_n(x) = Σ f⁽ᵏ⁾(a)/k! · (x−a)ᵏ. It matches f and its first n derivatives at a; a = 0 gives the Maclaurin series." },
            { title: "Memorize", body: "eˣ, sin, cos (R = ∞); 1/(1−x), ln(1+x) (R = 1); (1+x)^α ≈ 1 + αx; σ(x) ≈ ½ + x/4." },
            { title: "Error", body: "Remainder is the next term with f⁽ⁿ⁺¹⁾ at some ξ: error = O(|x−a|ⁿ⁺¹). Inside the radius R more terms help, outside they hurt." },
            { title: "Radius of convergence", body: "Distance from a to the nearest singularity, complex ones included (σ has poles at ±iπ, so R = π at a = 0)." },
            { title: "Optimization", body: "Gradient descent = first-order model + step size; Newton = second-order model, step −H⁻¹∇L. Fast and curvature-aware, but O(d³) and only valid where H ≻ 0." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Write the Taylor series of f about a and explain the k! in the denominator.",
            a: "f(x) = Σ f⁽ᵏ⁾(a)/k! · (x−a)ᵏ. Differentiating (x−a)ᵏ k times gives k!, so dividing by k! makes the k-th derivative of the polynomial equal f⁽ᵏ⁾(a). That is what 'matching derivatives at a' means.",
          },
          {
            level: "Easy",
            q: "Show that gradient descent is a first-order Taylor method.",
            a: "Expand L(w+δ) ≈ L(w) + ∇Lᵀδ. This is linear, so it is unbounded below; adding the penalty ‖δ‖²/(2η) keeps it trustworthy and gives the minimizer δ = −η∇L. So η is the inverse of an assumed curvature.",
          },
          {
            level: "Medium",
            q: "Derive the Newton update from a second-order Taylor expansion.",
            a: "L(w+δ) ≈ L + gᵀδ + ½δᵀHδ. Set the gradient in δ to zero: g + Hδ = 0, so δ = −H⁻¹g. It is the vertex of the local parabola, and it is exact (one step) when L is quadratic.",
          },
          {
            level: "Medium",
            q: "Why use log1p(x) instead of log(1 + x) for tiny x?",
            a: "For |x| below machine epsilon scale, 1 + x rounds to 1 (or loses most of x's digits) before the log is taken. log1p evaluates the function via its series log(1+x) = x − x²/2 + … so it keeps full relative accuracy. Same story for expm1.",
          },
          {
            level: "Hard",
            q: "The sigmoid is infinitely differentiable on the real line. Why does its Maclaurin series diverge for |x| > π?",
            a: "Radius of convergence is set by singularities in the complex plane. 1 + e^(−x) vanishes at x = ±iπ, so σ has poles there, distance π from 0. Real-line smoothness says nothing about that. (Being analytic at a point also is not enough for the series to converge everywhere.)",
          },
          {
            level: "Hard",
            q: "Why do deep-learning optimizers rarely use full Newton steps even though they converge in far fewer iterations?",
            a: "The Hessian has d² entries and solving with it costs O(d³); d is in the millions or billions. The loss is also non-convex, so H can be indefinite, and then the quadratic model's stationary point is a saddle or maximum. Practical methods approximate curvature cheaply (diagonal scaling in Adam, quasi-Newton L-BFGS, Hessian-vector products, K-FAC) or damp it (H + λI).",
          },
        ]}
      />
    </>
  );
}
