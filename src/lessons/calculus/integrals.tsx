import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AccumulationFTC, AreaUnderDensity, MonteCarloIntegration, RiemannSums } from "./widgets/integrals";

/** The speed line 2t with one strip per second. 1 second = 50 px, 1 m/s = 16 px. */
function SpeedStripsPicture() {
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A rising speed line with flat strips under it, and small triangles left over between the strips and the line"
    >
      {[2, 4, 6].map((speed, i) => (
        <rect key={speed} x={80 + 50 * i} y={150 - 16 * speed} width={50} height={16 * speed} fill="#c7d2fe" stroke="#4f46e5" />
      ))}
      <path d="M30 150H80V118ZM80 118H130V86ZM130 86H180V54ZM180 54H230V22Z" fill="#fdba74" />
      <line x1={30} y1={150} x2={232} y2={150} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={30} y1={150} x2={30} y2={20} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={30} y1={150} x2={230} y2={22} stroke="#18181b" strokeWidth={2.5} />
      <text x={105} y={139} fontSize={11} textAnchor="middle" fill="#3730a3">
        2 m
      </text>
      <text x={155} y={129} fontSize={11} textAnchor="middle" fill="#3730a3">
        4 m
      </text>
      <text x={205} y={115} fontSize={11} textAnchor="middle" fill="#3730a3">
        6 m
      </text>
      <text x={40} y={52} fontSize={11} fill="#c2410c">
        orange: missed
      </text>
      <text x={35} y={16} fontSize={10} fill="#52525b">
        speed ↑
      </text>
      <text x={24} y={26} fontSize={10} textAnchor="end" fill="#52525b">
        8
      </text>
      <text x={30} y={163} fontSize={10} textAnchor="middle" fill="#52525b">
        0
      </text>
      <text x={230} y={163} fontSize={10} textAnchor="middle" fill="#52525b">
        4
      </text>
      <text x={130} y={175} fontSize={10} textAnchor="middle" fill="#52525b">
        seconds →
      </text>
    </svg>
  );
}

export default function Integrals() {
  return (
    <>
      <Lead>
        <p>
          A cyclist starts from rest and gets faster every second. How far do they ride in 4 seconds? “Speed × time” needs one speed, and here the
          speed keeps changing.
        </p>
        <p>
          The trick is to cut the time into tiny pieces and add up the distance of each piece. That adding up is called an <strong>integral</strong>.
          The same idea gives chances, averages and many scores in data science.
        </p>
      </Lead>

      <BigIdea
        hook="Cut into thin strips, add up the strips, then make the strips thinner. The total settles on the area under the line."
        because="Over a very short time the speed hardly changes. So “speed × time” is nearly right for each strip, and the small errors shrink as the strips get thinner."
      >
        <SpeedStripsPicture />
      </BigIdea>

      <Section id="by-hand" title="A cyclist who speeds up" eyebrow="Start here">
        <p>
          After t seconds the cyclist&apos;s speed is 2 × t metres per second (m/s). So it is 0 at the start, then 2, 4, 6 and 8 m/s after each
          second.
        </p>
        <p>
          Cut the 4 seconds into four pieces of 1 second. Pretend the speed stays the same inside each piece. Use the speed at the start of the
          piece, or the speed at the end.
        </p>
        <CompareTable
          head={["Second", "1st", "2nd", "3rd", "4th", "Total"]}
          rows={[
            ["Start speed", "0 m", "2 m", "4 m", "6 m", "12 m"],
            ["End speed", "2 m", "4 m", "6 m", "8 m", "20 m"],
          ]}
          caption="Each cell is speed × 1 second."
        />
        <p>The start speeds give too little, 12 m. The end speeds give too much, 20 m. The true distance is in between.</p>
        <QuickCheck
          kind="predict"
          question="Now cut the time into half-second pieces instead. What happens to the two guesses?"
          options={["They get closer together", "They stay the same", "They get further apart", "Both become 0"]}
          answer={0}
          explanation="They get closer: 14 m and 18 m. Each piece is shorter, so the speed changes less inside it. The table below goes further."
        />
        <CompareTable
          head={["Piece", "Low guess", "High guess", "Gap"]}
          rows={[
            ["1 s", "12 m", "20 m", "8 m"],
            ["0.5 s", "14 m", "18 m", "4 m"],
            ["0.25 s", "15 m", "17 m", "2 m"],
            ["0.1 s", "15.6 m", "16.4 m", "0.8 m"],
          ]}
        />
        <p>
          The two guesses squeeze in on <strong>16 m</strong>. You can check it with a picture. The area under the speed line is a triangle: 4
          seconds wide and 8 m/s tall. Its area is 4 × 8 ÷ 2 = 16.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["One piece: speed × short time", "rectangle strip", "f(t) × Δt"],
            ["Adding up all the strips", "Riemann sum", "Σ"],
            ["16 m, where the sums settle", "integral", "∫"],
            ["The triangle under the speed line", "area under the curve", "∫ f"],
          ]}
        />
        <p>
          Here f(t) means “the speed at time t”. Δ (“delta”) means a small step, so Δt is a short time. Σ (“sigma”) means “add them all up”. We
          write the result as <Tex>{String.raw`\int_0^4 2t\,dt = 16`}</Tex>. Read it as “the integral from 0 to 4 of 2t is 16”.
        </p>
      </Section>

      <Section id="riemann-sums" title="Area as the limit of a sum" eyebrow="Basics">
        <p>
          The same plan works for any curve y = f(x). Say you want the area between x = a and x = b. Cut that stretch into n strips, each Δx wide.
          Turn each strip into a rectangle. Take its height from the curve, then add all the areas.
        </p>
        <p>
          With thinner strips the total creeps towards one value. A value you get closer and closer to is called a <strong>limit</strong>. This
          limit is the integral. The sign ∫ is a stretched letter S, for “sum”.
        </p>
        <Formula
          label="Riemann sum and the definite integral"
          tex={String.raw`\int_a^b f(x)\,dx = \lim_{n\to\infty} \sum_{i=1}^{n} f(x_i^{*})\,\Delta x, \qquad \Delta x = \frac{b-a}{n}`}
          where={[
            [String.raw`\int_a^b`, "the integral from a (left end) to b (right end)"],
            [String.raw`f(x)\,dx`, "height times a very thin width"],
            [String.raw`\lim_{n\to\infty}`, "the value it settles on as n grows without end (∞ is “infinity”)"],
            [String.raw`\sum_{i=1}^{n}`, "add up strips number 1 to n"],
            [String.raw`x_i^{*}`, "“x i star”: the point in strip i where you read the height"],
            [String.raw`f(x_i^{*})\,\Delta x`, "area of one rectangle: height × width"],
            [String.raw`\Delta x`, "“delta x”: the width of one strip"],
          ]}
        >
          <strong>In words:</strong> height × width for every strip, added up, with thinner and thinner strips. For the cyclist with 4 strips and
          start speeds: (0 + 2 + 4 + 6) × 1 = 12. With thinner strips it reaches 16.
        </Formula>
        <p>
          You can read the height at the left edge, the right edge or the middle. If f has no jumps (it is <strong>continuous</strong>), all of
          them reach the same limit. Some get there much faster.
        </p>
        <p>
          In the figure, pick a curve and a rule, then add strips. Watch how fast the error falls. One curve is eˣ, where e is a fixed number near
          2.718. Another uses sin, the wave from school trigonometry, with π ≈ 3.14.
        </p>
        <RiemannSums />
        <p>
          The <strong>trapezoid rule</strong> joins the two edge heights with a slanted top. <strong>Simpson&apos;s rule</strong> mixes the middle
          and trapezoid answers. For x² from 0 to 2 with 4 strips, the true area is 8/3 ≈ 2.667. Left gives 1.75, right 3.75, middle 2.625 and
          trapezoid 2.75.
        </p>
        <CompareTable
          head={["Rule", "Height of each strip", "Typical error", "Exact for"]}
          rows={[
            ["Left / right", "f at one edge", "shrinks like 1/n", "flat lines"],
            ["Midpoint", "f in the middle", "shrinks like 1/n²", "straight lines"],
            ["Trapezoid", "average of both edges", "shrinks like 1/n²", "straight lines"],
            ["Simpson", "(2 × midpoint + trapezoid) ÷ 3", "shrinks like 1/n⁴", "curves up to x³"],
          ]}
          caption="1/n² means: twice the strips, about a quarter of the error. The faster rates need a smooth curve."
        />
        <p>
          For the cyclist the middle speeds are 1, 3, 5 and 7. They add to exactly 16, because the speed line is straight. What one half of a strip
          misses, the other half gets extra.
        </p>
        <QuickCheck
          question="f is increasing on [a, b]. The left Riemann sum is…"
          options={["An overestimate of the area", "An underestimate of the area", "Exact once n ≥ 2", "Over or under depending on the curvature"]}
          answer={1}
          explanation={
            <>
              An increasing curve is lowest at the left edge of each strip. So every left rectangle fits under it, and the sum is too small. This holds
              however the curve bends. The right sum is too big, so the true area sits between the two.
            </>
          }
        />
        <Callout kind="note" title="Going deeper: how big are the errors?">
          <p>
            For a smooth f, the left or right error is about <Tex>{String.raw`(b-a)\,|f(b)-f(a)| / (2n)`}</Tex>. We write this as O(1/n), “of order
            1/n”. The midpoint error is about <Tex>{String.raw`(b-a)^3 f'' / (24n^2)`}</Tex>. The trapezoid error is about{" "}
            <Tex>{String.raw`(b-a)^3 f'' / (12n^2)`}</Tex>, on the opposite side. Both are O(1/n²), and Simpson is O(1/n⁴). Here f″ says how sharply
            the curve bends. The bars | | mean “drop the minus sign”.
          </p>
        </Callout>
      </Section>

      <Section id="fundamental-theorem" title="The fundamental theorem of calculus" eyebrow="Core">
        <p>
          The cyclist&apos;s distance after t seconds is t²: after 4 seconds, 16 m. Now ask how fast that distance grows. The{" "}
          <Link href="/calculus/derivatives" className="text-indigo-700 underline">
            slope
          </Link>{" "}
          of t² is 2t, which is the speed. So adding up undoes taking the slope.
        </p>
        <p>
          This works for any curve with no jumps. Fix the left end a and let the right end x move. The area so far is called the{" "}
          <strong>accumulation function</strong> <Tex>{String.raw`A(x)=\int_a^x f(t)\,dt`}</Tex>. Move x a little and you add a thin strip, about f(x) tall and Δx wide. So{" "}
          <Tex>{String.raw`\Delta A \approx f(x)\,\Delta x`}</Tex> (≈ means “about”). The area grows at a rate equal to the height of the curve.
        </p>
        <Formula
          label="Fundamental theorem of calculus"
          tex={String.raw`\frac{d}{dx}\int_a^x f(t)\,dt = f(x) \qquad\text{and}\qquad \int_a^b f(x)\,dx = F(b) - F(a)\ \text{ for any } F \text{ with } F' = f`}
          phoneTex={String.raw`\begin{gathered} \frac{d}{dx}\int_a^x f(t)\,dt = f(x) \\[4pt] \int_a^b f(x)\,dx = F(b) - F(a) \\ \text{for any } F \text{ with } F' = f \end{gathered}`}
          where={[
            [String.raw`\tfrac{d}{dx}`, "“d by d x”: the slope as x moves"],
            [String.raw`t`, "a stand-in letter that runs from a to x"],
            [String.raw`F`, "any function whose slope is f, written F′ = f"],
          ]}
        >
          <strong>In words:</strong> the slope of the area so far is the height of the curve. And to get an area, take F at the right end minus F
          at the left end. For the cyclist, F(t) = t², so the distance is 4² − 0² = 16.
        </Formula>
        <p>
          Such an F is called an <strong>antiderivative</strong>: you run the slope rule backwards to find it. Another one: x³/3 has slope x². So
          <Tex>{String.raw`\int_0^2 x^2\,dx = \left[\tfrac{x^3}{3}\right]_0^2 = \tfrac{8}{3}`}</Tex>, the value the strips were heading to.
        </p>
        <p>
          In the figure, drag the right end x. Watch the running total below rise while the curve is above zero, and fall while it is below.
        </p>
        <AccumulationFTC />
        <p>
          Area below the axis counts as minus. This is called <strong>signed</strong> area, or net area. A speed below 0 means riding back. One full
          wave of sin x has as much above as below, so <Tex>{String.raw`\int_0^{2\pi}\sin x\,dx = 0`}</Tex>. To count everything as plus, integrate |f| instead.
        </p>
        <p>The running total has its peaks and valleys where f crosses zero. That is where its slope, f, is 0.</p>
        <p>
          The <strong>average</strong> value of f is the integral divided by the width. The cyclist&apos;s average speed is 16 ÷ 4 = 4 m/s.
        </p>
        <Trap
          title="“the integral of speed is always the distance ridden”"
          wrong="Ride out for 4 s (16 m), then back at 4 m/s for 2 s. The integral is 16 + 8 = 24 m."
          right="The ride back counts as minus: 16 − 8 = 8 m from the start. For the full 24 m ridden, integrate |speed|."
          why="A plain integral adds with signs. It tells you the net change."
        />
        <Callout kind="tip" title="Antiderivatives worth knowing">
          <p>
            <Tex>{String.raw`\int x^n dx = \frac{x^{n+1}}{n+1}\ (n \ne -1)`}</Tex>, <Tex>{String.raw`\int \frac{dx}{x} = \ln|x|`}</Tex>,{" "}
            <Tex>{String.raw`\int e^{x}dx = e^{x}`}</Tex>, <Tex>{String.raw`\int \sin x\,dx = -\cos x`}</Tex>. Add a constant C each time, because a
            constant has slope 0. Here ln is the logarithm to base e, and cos is the partner wave of sin.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: integration by parts">
          <p>
            <Tex>{String.raw`\int u\,dv = uv - \int v\,du`}</Tex>. Here u and v are two functions of x, and du and dv are their small changes. It
            is the product rule (the slope of u × v) read backwards. It is how you get the average of an exponential waiting time.
          </p>
        </Callout>
      </Section>

      <Section id="probability" title="Probability is area" eyebrow="Core">
        <p>
          A bus comes at some moment in the next half hour, any moment as likely as another. The chance of one exact instant is 0. Only a stretch of
          time has a chance.
        </p>
        <p>
          A number that luck decides is called a <strong>random variable</strong>, X. Here X is the wait in hours, from 0 to 0.5. A curve p(x),
          called the <strong>density</strong>, says how much chance there is per unit of x. The <em>area under it</em> is the chance. Here the
          curve is flat at height 2.
        </p>
        <p>
          The running total of that area is the <strong>CDF</strong> (cumulative distribution function). It is written{" "}
          <Tex>{String.raw`F(x) = P(X \le x)`}</Tex>: the chance that X is at most x. So it is an accumulation function, and its slope is the
          density: <Tex>{String.raw`F'(x) = p(x)`}</Tex>.
        </p>
        <Formula
          label="Densities, CDFs and expectations"
          tex={String.raw`P(a < X < b) = \int_a^b p(x)\,dx = F(b) - F(a), \qquad \int_{-\infty}^{\infty} p(x)\,dx = 1, \qquad \mathbb E[g(X)] = \int g(x)\,p(x)\,dx`}
          phoneTex={String.raw`\begin{gathered} P(a<X<b) = \int_a^b p(x)\,dx \\ = F(b)-F(a) \\[4pt] \int_{-\infty}^{\infty} p(x)\,dx = 1 \\[4pt] \mathbb E[g(X)] = \int g(x)\,p(x)\,dx \end{gathered}`}
          where={[
            [String.raw`P(a<X<b)`, "the chance that X lands between a and b"],
            [String.raw`p(x)`, "the density at x"],
            [String.raw`F`, "the CDF"],
            [String.raw`\pm\infty`, "minus and plus infinity: the whole number line"],
            [String.raw`g(X)`, "any number you work out from X"],
            [String.raw`\mathbb E`, "the expected value: the average over very many tries"],
          ]}
        >
          <strong>In words:</strong> chance = area, so the chance of waiting between 0.1 and 0.3 hours is 2 × 0.2 = 0.4. All the area together is
          1: here 2 × 0.5. An average is an integral too: the average wait is 0.25 hours.
        </Formula>
        <p>In the figure, drag the two ends. Compare the shaded area on top with the rise of the CDF below.</p>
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
              A density is chance <em>per unit of x</em>. δ (“delta”) is a tiny width, so the chance is about 3 × δ. The height can be anything from 0
              up, if the total area is 1. A flat density on 0 to 1/3 has height 3. The chance of exactly 0.2 is 0.
            </>
          }
        />
      </Section>

      <Section id="numerical-integration" title="When you can't integrate by hand" eyebrow="Advanced">
        <p>
          Often no neat antiderivative exists. People then say there is no <strong>closed form</strong>. In machine learning, the settings of a model
          are called θ (“theta”). A key example is the <strong>evidence</strong>, how likely the data x is over all settings:{" "}
          <Tex>{String.raw`p(x) = \int p(x\mid\theta)\,p(\theta)\,d\theta`}</Tex>. The bar | means “given”. Average errors over data are integrals too.
        </p>
        <p>
          With one or two inputs, strips (a grid) work very well. This is called <strong>quadrature</strong>.
        </p>
        <p>
          With many inputs, a grid blows up. 10 points per input, with 20 inputs, is 10²⁰ points. Instead, pick random points and average the
          heights. This is called <strong>Monte Carlo</strong> integration.
        </p>
        <Formula
          label="Monte Carlo estimate of an expectation"
          tex={String.raw`\mathbb E_{p}[g(X)] = \int g(x)\,p(x)\,dx \;\approx\; \frac{1}{n}\sum_{i=1}^{n} g(x_i),\quad x_i \sim p, \qquad \text{standard error} = \frac{\sigma_g}{\sqrt n}`}
          phoneTex={String.raw`\begin{gathered} \mathbb E_{p}[g(X)] = \int g(x)\,p(x)\,dx \\ \approx \frac{1}{n}\sum_{i=1}^{n} g(x_i), \quad x_i \sim p \\[4pt] \text{standard error} = \frac{\sigma_g}{\sqrt n} \end{gathered}`}
          where={[
            [String.raw`\mathbb E_{p}[g(X)]`, "the average of g when X follows the density p"],
            [String.raw`x_i \sim p`, "random draws from p (∼ means “drawn from”)"],
            [String.raw`n`, "the number of random points"],
            [String.raw`\sigma_g`, "“sigma g”: the typical spread of the values of g"],
            [String.raw`\text{standard error}`, "the typical wobble of your estimate"],
          ]}
        >
          <strong>In words:</strong> draw many random points, work out g at each, and average. For the cyclist, pick random moments between 0 and 4.
          The average speed comes out near 4, and 4 × 4 s ≈ 16 m.
        </Formula>
        <p>
          The wobble shrinks like 1/√n, for any number of inputs, if σ is a finite number. That is slow: 4 times the points halves the error. But a
          grid gets far slower as inputs are added.
        </p>
        <p>
          The figure throws random darts into a box. The share under the curve, times the box area, estimates the integral. Add darts and watch the
          estimate settle.
        </p>
        <MonteCarloIntegration />
        <Callout kind="intuition" title="You already use Monte Carlo every training step">
          <p>
            A model learns by shrinking its average error over all data, the <strong>loss</strong>. Each step looks at a small random handful of rows,
            a <strong>minibatch</strong>. Its average is a Monte Carlo estimate of the loss. So is its <strong>gradient</strong> (the slopes that say
            which way to adjust the model). The noise shrinks like 1/√(batch size).
          </p>
        </Callout>
        <p>
          The code does both examples. <code>quad</code> is SciPy&apos;s careful strip method, which picks its own points. The function{" "}
          <Tex>{String.raw`e^{-x^2}`}</Tex> is a bell shape with no neat antiderivative.
        </p>
        <CodeBlock
          title="Three ways to compute the same integral"
          code={`import numpy as np
from scipy import integrate

# the cyclist: speed 2t for 4 seconds
starts = np.arange(4)                 # 0, 1, 2, 3
print((2 * starts).sum(), (2 * (starts + 1)).sum(), (2 * (starts + 0.5)).sum())

f = lambda x: np.exp(-x**2)

x = np.linspace(-2, 2, 101)
trap = integrate.trapezoid(f(x), x)   # trapezoid rule on a grid
quad = integrate.quad(f, -2, 2)[0]    # adaptive quadrature

rng = np.random.default_rng(0)
u = rng.uniform(-2, 2, 100_000)
mc = (2 - -2) * f(u).mean()           # Monte Carlo: (b - a) * average of f at random points
print(f"trapezoid {trap:.5f}, quad {quad:.5f}, Monte Carlo {mc:.3f}")`}
          output={`12 20 16.0
trapezoid 1.76414, quad 1.76416, Monte Carlo 1.768`}
          highlightLines={[16]}
        />
        <p>
          The Monte Carlo line is the width b − a times the average height at random points. It wobbles less than counting darts. Both improve at the
          same 1/√n rate.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is an integral, in one picture?", back: "Very many thin strips added up: the area under a curve, with area below the axis counted as minus." },
            { front: "Fundamental theorem: how do you get an area without strips?", back: "Find F with slope f. The area from a to b is F(b) − F(a).\nAlso, the slope of the area so far is f(x)." },
            { front: "Cyclist speed is 2t. Distance in the first 3 seconds?", back: "F(t) = t², so 3² − 0² = 9 m. The average speed is 9 ÷ 3 = 3 m/s." },
            { front: "Error of left, midpoint and Simpson sums with n strips?", back: "For smooth curves, usually: left or right like 1/n, midpoint and trapezoid like 1/n², Simpson like 1/n⁴." },
            { front: "Why can a density be bigger than 1?", back: "It is chance per unit of width. Only area is a chance. A flat density on 0 to 0.5 has height 2 and total area 1." },
            { front: "Why use random points when there are many inputs?", back: "A grid needs points in every direction, so it explodes. Random points keep a 1/√n error rate in any number of inputs." },
            { front: "Is the integral of speed always the distance ridden?", back: "No. It is the net change. Riding back counts as minus. Integrate |speed| for the full distance." },
            { front: "Do 4 times more random points make the error 4 times smaller?", back: "No. The error shrinks like 1/√n, so 4 times the points only halves it." },
          ]}
        />
        <Connections
          items={[
            { href: "/calculus/derivatives", title: "Derivatives", why: "The slope is the move that integration undoes." },
            { href: "/probability/continuous-distributions", title: "Continuous distributions", why: "Every chance there is an area under a density." },
            { href: "/probability/lln-clt", title: "Law of large numbers and CLT", why: "Why averaging random points settles, and how much it wobbles." },
            { href: "/statistics/bayesian-inference", title: "Bayesian inference", why: "Its hardest step is an integral over all the unknown settings." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Definition", body: "∫ f from a to b = the limit of Σ height × width. Area below the axis counts as minus." },
            { title: "Speed of the rules", body: "Smooth curves: left/right error 1/n. Midpoint and trapezoid 1/n². Simpson 1/n⁴." },
            { title: "Fundamental theorem", body: "The slope of the area so far is f(x). The area from a to b is F(b) − F(a), where F′ = f." },
            { title: "Probability", body: "Chance = area under the density = F(b) − F(a). A density can exceed 1. For continuous X, P(X = x) = 0." },
            { title: "Averages", body: "E[g(X)] = ∫ g p dx. A minibatch average is a Monte Carlo estimate of such an average." },
            { title: "Computing it", body: "Grids for 1–3 inputs. Monte Carlo (error σ/√n in any number of inputs) beyond that." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does ∫ₐᵇ f(x) dx represent, and what happens when f is negative?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is the area under the curve, where parts below the axis count as minus.
                </p>
                <p>
                  Precisely, it is the signed area from a to b: the limit of sums of f(x)Δx. So ∫₀^2π sin x dx = 0. For the plain geometric area,
                  integrate |f|. Integrate a velocity (speed with a direction) and you get the net change of position, not the distance travelled.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "State the fundamental theorem of calculus. Why does it matter?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> adding up and taking slopes undo each other.
                </p>
                <p>
                  Take f with no jumps. Part 1: if A(x) = ∫ₐˣ f(t)dt then A′(x) = f(x). Part 2: ∫ₐᵇ f = F(b) − F(a) for any antiderivative F. So an
                  area problem becomes a search for F. In probability, the CDF is the integral of the density, and the density is its slope.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Can a probability density exceed 1? What is P(X = x) for a continuous random variable?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> yes, it can exceed 1, and the chance of one exact value is 0.
                </p>
                <p>
                  A density is chance per unit length. It must be 0 or more and have total area 1. A flat density on 0 to 0.5 has height 2. A bell
                  curve with σ = 0.1 peaks near 4. P(X = x) = 0 because a line has no area. So likelihoods (density values) can exceed 1, and
                  log-likelihoods (their logarithms) can be positive.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Find the mean of an Exponential(λ) distribution.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the average wait is 1/λ, where λ (“lambda”) is the number of arrivals per unit of time.
                </p>
                <p>
                  The density is λe^(−λx) for x ≥ 0, so E[X] = ∫₀^∞ x·λe^(−λx) dx. Integrate by parts with u = x and dv = λe^(−λx)dx: [−x
                  e^(−λx)]₀^∞ + ∫₀^∞ e^(−λx) dx = 0 + 1/λ. At 4 arrivals per hour you wait 15 minutes on average.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is d/dx of ∫₀^(x²) e^(−t²) dt?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is 2x·e^(−x⁴).
                </p>
                <p>
                  Let G(u) = ∫₀ᵘ e^(−t²)dt. The theorem gives G′(u) = e^(−u²). Our expression is G(x²). The chain rule (slope of the outer function
                  times slope of the inner one) gives G′(x²)·2x. The integral itself has no closed form, yet its slope is easy.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How is ROC AUC computed in practice, and what does it mean as an integral?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is the chance that a random “yes” case gets a higher score than a random “no” case.
                </p>
                <p>
                  The ROC curve plots TPR (share of real yes cases caught) against FPR (share of no cases wrongly flagged) as the cut-off score
                  moves. AUC = ∫₀¹ TPR d(FPR), the area under it. With finitely many scores the curve is made of straight pieces, so the trapezoid
                  rule is exact. It equals the Mann–Whitney U statistic divided by n₊n₋, the counts of yes and no cases. A tied pair counts half.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why does Monte Carlo integration beat grid quadrature in high dimensions?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a grid needs hugely more points for each extra input, and random points keep the same error rate.
                </p>
                <p>
                  Let h be the grid spacing and d the number of dimensions (inputs). A rule with error O(h^k) needs n = (1/h)^d points on a unit
                  cube. So its error is O(n^(−k/d)). For the trapezoid rule (k = 2) with d = 20 that is n^(−0.1), hopeless. Monte Carlo has σ/√n for
                  any d, when σ is finite. Variance reduction (importance sampling, control variates, stratification) shrinks σ. Quasi-Monte Carlo
                  spreads points evenly and improves the rate for smooth functions.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why is the posterior hard to compute in Bayesian inference, and how do practitioners get around it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it needs an integral over every unknown setting of the model, so people sample or approximate.
                </p>
                <p>
                  The posterior is what you believe about the settings θ (“theta”) after seeing data x. Bayes gives p(θ|x) = p(x|θ)p(θ) / p(x). The
                  bar means “given”. The evidence p(x) = ∫ p(x|θ)p(θ)dθ can span thousands of dimensions, with no closed form. MCMC (a random walk
                  over θ) avoids it, because p(x) cancels when two points are compared. Variational inference tunes a simpler curve by raising a
                  lower bound, the ELBO, estimated by Monte Carlo. With special matching priors (conjugate priors) the integral is solved exactly.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
