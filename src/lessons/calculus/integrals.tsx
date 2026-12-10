import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AccumulationFTC, AreaUnderDensity, MonteCarloIntegration, RiemannSums } from "./widgets/integrals";

export default function Integrals() {
  return (
    <>
      <Lead>
        <p>
          An integral adds up infinitely many infinitely thin pieces. In data science that sum shows up everywhere: a probability is an area under a
          density, an expectation is an integral, ROC AUC is an area, and the normalizing constant that makes Bayesian inference hard is an integral
          nobody can do by hand. After this lesson you can approximate an integral with sums, explain the fundamental theorem, and choose between
          quadrature and Monte Carlo.
        </p>
      </Lead>

      <Section id="riemann-sums" title="Area as the limit of a sum" eyebrow="Basics">
        <p>
          Chop [a, b] into n strips of width Δx, approximate each strip by a rectangle whose height is f at some sample point, and add up the
          rectangles. As the strips get thinner the total converges to the area under the curve, which is what the integral sign means: the
          elongated S is a stylized &quot;sum&quot;.
        </p>
        <Formula
          label="Riemann sum and the definite integral"
          tex={String.raw`\int_a^b f(x)\,dx = \lim_{n\to\infty} \sum_{i=1}^{n} f(x_i^{*})\,\Delta x, \qquad \Delta x = \frac{b-a}{n}`}
          where={[
            [String.raw`x_i^{*}`, "sample point in strip i (left end, right end, middle…)"],
            [String.raw`f(x_i^{*})\,\Delta x`, "area of one rectangle: height × width"],
          ]}
        >
          For a continuous f, every choice of sample points gives the same limit. The choice only changes how fast you get there.
        </Formula>
        <RiemannSums />
        <CompareTable
          head={["Rule", "Height of each strip", "Error", "Exact for"]}
          rows={[
            ["Left / right", "f at one endpoint", "≈ (b−a)·|f(b)−f(a)| / (2n): O(1/n)", "Constants"],
            ["Midpoint", "f at the center", "≈ (b−a)³ f″ / (24n²): O(1/n²)", "Straight lines"],
            ["Trapezoid", "Average of both endpoints", "≈ (b−a)³ f″ / (12n²), opposite sign: O(1/n²)", "Straight lines"],
            ["Simpson", "(2·midpoint + trapezoid) / 3", "O(1/n⁴)", "Cubics"],
          ]}
        />
        <QuickCheck
          question="f is increasing on [a, b]. The left Riemann sum is…"
          options={["An overestimate of the area", "An underestimate of the area", "Exact once n ≥ 2", "Over or under depending on the curvature"]}
          answer={1}
          explanation={
            <>
              On each strip an increasing function is smallest at its left end, so every left rectangle fits under the curve: the sum underestimates.
              The right sum overestimates, and the true area is trapped between them. Curvature decides the sign of the midpoint and trapezoid errors,
              not of the endpoint sums.
            </>
          }
        />
      </Section>

      <Section id="fundamental-theorem" title="The fundamental theorem of calculus" eyebrow="Core">
        <p>
          Fix the left end a and let the right end x vary. The area so far is a new function, the <strong>accumulation function</strong>{" "}
          <Tex>{String.raw`A(x) = \int_a^x f(t)\,dt`}</Tex>. Move x a little to the right and you add a sliver of width Δx and height about f(x), so{" "}
          <Tex>{String.raw`\Delta A \approx f(x)\,\Delta x`}</Tex>. Divide by Δx and let it shrink: the rate at which area accumulates is the height of
          the curve.
        </p>
        <Formula
          label="Fundamental theorem of calculus"
          tex={String.raw`\frac{d}{dx}\int_a^x f(t)\,dt = f(x) \qquad\text{and}\qquad \int_a^b f(x)\,dx = F(b) - F(a)\ \text{ for any } F \text{ with } F' = f`}
        >
          Differentiation and integration undo each other. The second form is how we compute integrals by hand: find an antiderivative F and subtract
          its values at the ends. Example: <Tex>{String.raw`\int_0^2 x^2\,dx = \left[\tfrac{x^3}{3}\right]_0^2 = \tfrac{8}{3}`}</Tex>, the value the
          Riemann sums above converged to.
        </Formula>
        <AccumulationFTC />
        <p>
          Notice the <strong>signed</strong> area: where f dips below the axis, the region counts as negative and A(x) goes down. So{" "}
          <Tex>{String.raw`\int_0^{2\pi}\sin x\,dx = 0`}</Tex> even though plenty of area is shaded. If you want total area regardless of sign, integrate{" "}
          <Tex>|f|</Tex>. Peaks and valleys of A sit exactly where f crosses zero, which is just &quot;A′ = f = 0&quot;.
        </p>
        <Callout kind="tip" title="Antiderivatives worth knowing">
          <p>
            <Tex>{String.raw`\int x^n dx = \frac{x^{n+1}}{n+1}\ (n \ne -1)`}</Tex>, <Tex>{String.raw`\int \frac{dx}{x} = \ln|x|`}</Tex>,{" "}
            <Tex>{String.raw`\int e^{x}dx = e^{x}`}</Tex>, <Tex>{String.raw`\int \sin x\,dx = -\cos x`}</Tex>, plus a constant C each time. And
            integration by parts, <Tex>{String.raw`\int u\,dv = uv - \int v\,du`}</Tex>, which is the product rule read backwards (it is how you get
            the mean of an exponential distribution).
          </p>
        </Callout>
      </Section>

      <Section id="probability" title="Probability is area" eyebrow="Core">
        <p>
          A continuous random variable is described by a density p(x). Densities are not probabilities; <em>areas under them</em> are. The CDF{" "}
          <Tex>{String.raw`F(x) = P(X \le x)`}</Tex> is exactly the accumulation function of the density, so by the fundamental theorem{" "}
          <Tex>{String.raw`F'(x) = p(x)`}</Tex>, and interval probabilities are differences of the CDF.
        </p>
        <Formula
          label="Densities, CDFs and expectations"
          tex={String.raw`P(a < X < b) = \int_a^b p(x)\,dx = F(b) - F(a), \qquad \int_{-\infty}^{\infty} p(x)\,dx = 1, \qquad \mathbb E[g(X)] = \int g(x)\,p(x)\,dx`}
        />
        <AreaUnderDensity />
        <QuickCheck
          question="A density p(x) equals 3 at x = 0.2. What follows?"
          options={[
            "It is not a valid density, since probabilities can't exceed 1",
            "P(X = 0.2) = 3",
            "Nothing is wrong: for a small width δ, P(0.2 < X < 0.2 + δ) ≈ 3δ",
            "X must be discrete",
          ]}
          answer={2}
          explanation={
            <>
              A density is probability <em>per unit of x</em>. It can be any non-negative height as long as the total area is 1, e.g. Uniform(0, 1/3)
              has height 3. For a continuous variable P(X = 0.2) = 0 exactly; only intervals carry probability, about p(x)·δ for a thin one.
            </>
          }
        />
      </Section>

      <Section id="numerical-integration" title="When you can't integrate by hand" eyebrow="Advanced">
        <p>
          Most integrals in ML have no closed form: the evidence <Tex>{String.raw`p(x) = \int p(x\mid\theta)\,p(\theta)\,d\theta`}</Tex>, an expected loss
          over a data distribution, an expectation under a neural network&apos;s output. In one or two dimensions, grid rules like the trapezoid rule
          are excellent. In high dimensions they collapse: 10 points per axis in 20 dimensions is 10²⁰ evaluations. <strong>Monte Carlo</strong>{" "}
          integration replaces the grid with random samples:
        </p>
        <Formula
          label="Monte Carlo estimate of an expectation"
          tex={String.raw`\mathbb E_{p}[g(X)] = \int g(x)\,p(x)\,dx \;\approx\; \frac{1}{n}\sum_{i=1}^{n} g(x_i),\quad x_i \sim p, \qquad \text{standard error} = \frac{\sigma_g}{\sqrt n}`}
        >
          The error shrinks like 1/√n <em>whatever the dimension</em>. That is slow (4× the samples to halve the error) but dimension-free, which is
          why sampling dominates in high dimensions.
        </Formula>
        <MonteCarloIntegration />
        <Callout kind="intuition" title="You already use Monte Carlo every training step">
          <p>
            The training loss is an expectation over the data distribution. A minibatch average is a Monte Carlo estimate of it, and so is the
            minibatch gradient. Its noise shrinks like 1/√(batch size), which is exactly the batch-size vs gradient-noise trade-off of SGD.
          </p>
        </Callout>
        <CodeBlock
          title="Three ways to compute the same integral"
          code={`import numpy as np
from scipy import integrate

f = lambda x: np.exp(-x**2)

x = np.linspace(-2, 2, 101)
trap = np.trapezoid(f(x), x)          # trapezoid rule on a grid (np.trapz in NumPy < 2)
quad = integrate.quad(f, -2, 2)[0]    # adaptive quadrature: 1.7641627815...

rng = np.random.default_rng(0)
u = rng.uniform(-2, 2, 100_000)
mc = (2 - -2) * f(u).mean()           # Monte Carlo: (b - a) * average of f at random points`}
          highlightLines={[12]}
        />
        <p>
          The last line is the &quot;sample-mean&quot; Monte Carlo estimator, (b − a) times the average of f at uniform points. It has lower variance
          than the hit-or-miss darts in the figure, but both converge at the same 1/√n rate.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Definition", body: "∫ₐᵇ f dx = limit of Σ f(xᵢ*)Δx. Signed: area below the axis counts as negative." },
            { title: "Rules of thumb", body: "Left/right sums: error O(1/n). Midpoint and trapezoid: O(1/n²). Simpson: O(1/n⁴)." },
            { title: "Fundamental theorem", body: "d/dx ∫ₐˣ f = f(x), and ∫ₐᵇ f = F(b) − F(a) for any antiderivative F." },
            { title: "Probability", body: "P(a<X<b) = ∫ p = F(b) − F(a); densities can exceed 1; P(X = x) = 0 for continuous X; CDF′ = density." },
            { title: "Expectations", body: "E[g(X)] = ∫ g p dx. Minibatch averages are Monte Carlo estimates of it." },
            { title: "Numerics", body: "Grids for 1–3 dimensions; Monte Carlo (error σ/√n, dimension-free) beyond that." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does ∫ₐᵇ f(x) dx represent, and what happens when f is negative?",
            a: (
              <p>
                The signed area between the curve and the x-axis from a to b: the limit of sums of f(x)Δx. Regions below the axis contribute negatively,
                so ∫₀^2π sin x dx = 0. If you want the geometric area, integrate |f|. Physically it is accumulation: integrate a velocity and you get net
                displacement, not distance travelled.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "State the fundamental theorem of calculus. Why does it matter?",
            a: (
              <p>
                Part 1: if A(x) = ∫ₐˣ f(t)dt then A′(x) = f(x). Part 2: ∫ₐᵇ f = F(b) − F(a) for any antiderivative F. It links slopes and areas, so an
                area problem becomes an antiderivative problem. In probability it says the CDF is the integral of the density and the density is the
                derivative of the CDF.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Can a probability density exceed 1? What is P(X = x) for a continuous random variable?",
            a: (
              <p>
                Yes. A density is probability per unit length, constrained only to be non-negative and integrate to 1: Uniform(0, 0.5) has height 2,
                and a Normal with σ = 0.1 peaks near 4. For continuous X, P(X = x) = 0 for every single x, because a line has zero area; only intervals
                have positive probability. This is also why likelihoods (density values) can be greater than 1 and log-likelihoods positive.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Find the mean of an Exponential(λ) distribution.",
            a: (
              <p>
                E[X] = ∫₀^∞ x·λe^(−λx) dx. Integrate by parts with u = x, dv = λe^(−λx)dx: [−x e^(−λx)]₀^∞ + ∫₀^∞ e^(−λx) dx = 0 + 1/λ. So the mean
                waiting time is 1/λ: at 4 arrivals per hour you wait 15 minutes on average.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is d/dx of ∫₀^(x²) e^(−t²) dt?",
            a: (
              <p>
                Let G(u) = ∫₀ᵘ e^(−t²)dt, so G′(u) = e^(−u²) by the fundamental theorem. The expression is G(x²), so by the chain rule its derivative is
                G′(x²)·2x = 2x·e^(−x⁴). There is no closed form for the integral itself, yet its derivative is easy.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How is ROC AUC computed in practice, and what does it mean as an integral?",
            a: (
              <p>
                AUC = ∫₀¹ TPR d(FPR): the area under the curve traced by (FPR, TPR) as the threshold sweeps. With finitely many scores the curve is
                piecewise linear, so libraries compute it exactly with the trapezoid rule over the sorted points. Probabilistically it equals P(score of
                a random positive &gt; score of a random negative), the Mann–Whitney U statistic divided by n₊n₋.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why does Monte Carlo integration beat grid quadrature in high dimensions?",
            a: (
              <p>
                A grid rule with error O(h^k) needs n = (1/h)^d points in d dimensions, so its error in terms of the budget n is O(n^(−k/d)): for the
                trapezoid rule (k = 2) in 20 dimensions that is n^(−0.1), hopeless. Monte Carlo&apos;s error is σ/√n for any d because it only relies on
                the variance of the integrand under the sampling distribution. Variance reduction (importance sampling, control variates, stratification)
                shrinks σ; quasi-Monte Carlo improves the rate for smooth integrands.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why is the posterior hard to compute in Bayesian inference, and how do practitioners get around it?",
            a: (
              <p>
                Bayes gives p(θ|x) = p(x|θ)p(θ) / p(x), where the evidence p(x) = ∫ p(x|θ)p(θ)dθ is an integral over every parameter, typically
                thousands of dimensions with no closed form. MCMC sidesteps it because acceptance ratios only involve the unnormalized posterior (p(x)
                cancels). Variational inference turns integration into optimization of a lower bound (the ELBO), whose gradient is itself estimated by
                Monte Carlo. Conjugate priors are the special cases where the integral is analytic.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
