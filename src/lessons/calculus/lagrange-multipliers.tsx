import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { KktActiveInactive, ParallelGradients, RidgeConstraint, ShadowPrice } from "./widgets/lagrange-multipliers";

/** Length across, width up. The fence line x + y = 10 touches the curve of area 25 at (5, 5). 1 m = 13 px. */
function TouchingPicture() {
  return (
    <svg
      viewBox="0 0 260 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A straight line for 10 metres of fence touches the curve of area 25 at one point, length 5 and width 5. Both arrows at that point go the same way."
    >
      <line x1={40} y1={150} x2={232} y2={150} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={40} y1={150} x2={40} y2={16} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={40} y1={20} x2={170} y2={150} stroke="#ea580c" strokeWidth={3} />
      <polyline points="73,20 79,42 92,69 105,85 121,98 148,111 170,118" fill="none" stroke="#2563eb" strokeWidth={2.5} />
      <line x1={105} y1={85} x2={128} y2={62} stroke="#18181b" strokeWidth={2} />
      <polygon points="134,56 130,66 124,60" fill="#18181b" />
      <circle cx={105} cy={85} r={4} fill="#18181b" />
      <text x={98} y={101} fontSize={11} textAnchor="end" fill="#18181b">
        5 × 5
      </text>
      <text x={138} y={54} fontSize={11} fill="#18181b">
        both point this way
      </text>
      <text x={150} y={101} fontSize={11} fill="#1d4ed8">
        area 25
      </text>
      <text x={46} y={140} fontSize={11} fill="#c2410c">
        10 m of fence
      </text>
      <text x={232} y={165} fontSize={10} textAnchor="end" fill="#52525b">
        length →
      </text>
      <text x={45} y={13} fontSize={10} fill="#52525b">
        width ↑
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Your garden sits in the corner of two walls. So you only need a fence on the two open sides. You have 10 metres of fence. Which shape gives the
          biggest garden?
        </p>
        <p>
          This is a “find the best, but obey a rule” problem. A method called Lagrange multipliers solves it. It also tells you what one more metre of
          fence is worth.
        </p>
      </Lead>

      <BigIdea
        hook="At the best point allowed by a rule, you cannot gain by sliding along the rule. There, the two “uphill arrows” lie along the same line."
        because="One arrow shows where your score grows fastest. The other shows where the rule's number grows fastest. If they pointed different ways, one small slide would still improve your score."
      >
        <TouchingPicture />
      </BigIdea>

      <Section id="by-hand" title="The biggest garden with 10 m of fence" eyebrow="Start here">
        <p>
          The rule is: length + width = 10. The score is the area: length × width. Try a few shapes.
        </p>
        <CompareTable
          head={["Length (m)", "Width (m)", "Area (m²)"]}
          rows={[
            ["1", "9", "9"],
            ["2", "8", "16"],
            ["3", "7", "21"],
            ["4", "6", "24"],
            ["5", "5", "25"],
            ["6", "4", "24"],
          ]}
        />
        <p>
          The best is <strong>5 × 5 = 25 m²</strong>. Why there? One more metre of length adds a strip as long as the width. So it adds “width” square
          metres. One more metre of width adds “length” square metres.
        </p>
        <p>
          Take the 3 × 7 garden. Length is worth 7 and width is worth 3. So move 0.1 m of fence from width to length. The area goes from 21 to 3.1 × 6.9 =
          21.39. You can keep gaining until both are worth the same. That happens when length = width = 5.
        </p>
        <QuickCheck
          kind="predict"
          question="A friend gives you 1 m more fence. About how much more area can you get?"
          options={["About 1 m²", "About 5 m²", "About 10 m²", "About 25 m²"]}
          answer={1}
          explanation="About 5 m². The best shape is now 5.5 × 5.5 = 30.25 m², which is 5.25 m² more than 25. With a tiny step of 0.1 m you gain 0.5025 m², so the rate at the start is 5 per metre."
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <p>Call the length x and the width y.</p>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The area x × y, which you want big", "objective", "f"],
            ["The rule x + y = 10", "constraint", "g = c"],
            ["The best shape, 5 by 5", "constrained optimum", "x*, y* (“x star”)"],
            ["What one more metre is worth: 5", "Lagrange multiplier", "λ (“lambda”)"],
            ["The worth of length and of width: (y, x)", "gradient of f", "∇f (“nabla f”)"],
            ["The list for x + y: (1, 1)", "gradient of g", "∇g"],
          ]}
        />
        <p>
          A <strong>gradient</strong> is the list of slopes, one per input: how fast a value grows when only that input grows. As an arrow, it points
          straight uphill. At 5 × 5, (5, 5) = 5 × (1, 1). Same direction, and λ = 5.
        </p>
      </Section>

      <Section id="geometry" title="Why the two arrows must line up" eyebrow="Basics">
        <p>
          Picture a hiking map. You want the highest point of a fixed path. While the path crosses a height line, you are still going up or down. At the
          top, it only <em>touches</em> a height line.
        </p>
        <p>
          Here the height is f and the path is the curve g(x, y) = c. A height line of f is a <strong>contour</strong>. At the best point, contour and
          path share a <strong>tangent</strong>: a straight line running the same way as both.
        </p>
        <p>
          A gradient always sticks out at a right angle from its own height lines. So ∇f and ∇g both stand at a right angle to that shared tangent. That
          makes them <strong>parallel</strong>: same direction, or exactly opposite.
        </p>
        <Formula
          label="Lagrange condition"
          tex={String.raw`\nabla f(x^*) = \lambda\,\nabla g(x^*), \qquad g(x^*) = c`}
          where={[
            [String.raw`x^*`, "the best point; here x stands for all the inputs together"],
            [String.raw`\nabla f`, "“nabla f”: the uphill arrow of the score"],
            [String.raw`\nabla g`, "the uphill arrow of the rule"],
            [String.raw`\lambda`, "“lambda”: how many times ∇g fits into ∇f"],
            [String.raw`c`, "the value the rule must equal"],
          ]}
        >
          <strong>In words:</strong> score arrow = number × rule arrow, and the rule holds: (5, 5) = 5 × (1, 1) and 5 + 5 = 10.
        </Formula>
        <p>
          Drag the point along the orange rule. Watch the angle between the arrows. It reaches 0° or 180° only where f stops changing as you slide.
        </p>
        <ParallelGradients />
        <Trap
          title="“parallel arrows mean I found the maximum”"
          wrong="You find one point on x² + y² = 1 where the two arrows line up. You call it the maximum of x + y."
          right="Find every such point and compare. x + y is +1.414 at one and −1.414 at the other. So one is the highest point and the other is the lowest."
          why="The condition only finds candidates. In the garden, 5 × 5 is a maximum because both ends (0 × 10, 10 × 0) have area 0."
        />
        <Callout kind="note" title="Going deeper: when the test can fail">
          <p>
            It needs smooth f and g, and ∇g ≠ 0 at the point. (This is a <strong>constraint qualification</strong>.) If ∇g = 0, “parallel” tells you
            nothing. To sort the candidates, compare their f values or check that the problem has a suitable{" "}
            <Link href="/calculus/convexity-hessian" className="text-indigo-700 underline">bowl shape</Link>.
          </p>
        </Callout>
      </Section>

      <Section id="lagrangian" title="The recipe, in one function" eyebrow="Mechanics">
        <p>
          You can pack the score and the rule into one function, called the <strong>Lagrangian</strong>. Think of it as the score minus a charge for
          breaking the rule. λ is the price per unit.
        </p>
        <p>
          Then set all its slopes to zero, one input at a time, λ included. Such a slope is a <strong>partial derivative</strong>:{" "}
          <Tex>{String.raw`\partial\mathcal L/\partial x=0`}</Tex>, <Tex>{String.raw`\partial\mathcal L/\partial y=0`}</Tex>,{" "}
          <Tex>{String.raw`\partial\mathcal L/\partial \lambda=0`}</Tex>.
        </p>
        <Formula
          label="The Lagrangian"
          tex={String.raw`\mathcal{L}(x,y,\lambda) = f(x,y) - \lambda\,\big(g(x,y)-c\big), \qquad \nabla_{x,y,\lambda}\,\mathcal{L}=0`}
          where={[
            [String.raw`\mathcal{L}`, "“script L”: the Lagrangian"],
            [String.raw`x,\ y`, "the two inputs (length and width)"],
            [String.raw`\lambda`, "the multiplier, treated as one more unknown"],
            [String.raw`g(x,y)-c`, "how far the rule is from being met"],
            [String.raw`\nabla_{x,y,\lambda}\mathcal{L}=0`, "all three slopes are zero"],
          ]}
        >
          <strong>In words:</strong> the garden gives x·y − λ(x + y − 10). ∂L/∂x = y − λ = 0 and ∂L/∂y = x − λ = 0. ∂L/∂λ = 0 gives back x + y = 10. So
          x = y = λ = 5.
        </Formula>
        <p>
          <strong>Example.</strong> Now use only 4 m of fence: maximise <Tex>{String.raw`xy`}</Tex> with <Tex>{String.raw`x+y=4`}</Tex>. It is the first
          problem in the figure above.
        </p>
        <StepsList
          items={[
            { title: "Write both gradients", body: <Tex>{String.raw`\nabla f=(y,\,x),\quad \nabla g=(1,\,1)`}</Tex> },
            { title: "Set ∇f = λ∇g", body: <Tex>{String.raw`y=\lambda,\quad x=\lambda`}</Tex> },
            { title: "Use the rule", body: <Tex>{String.raw`x+y=4 \Rightarrow 2\lambda=4 \Rightarrow \lambda=2`}</Tex> },
            { title: "Read off the answer", body: <Tex>{String.raw`x^*=y^*=2,\quad f^*=4,\quad \lambda=2`}</Tex> },
          ]}
        />
        <p>
          <strong>A second example.</strong> Make <Tex>{String.raw`f=x+y`}</Tex> big on the circle <Tex>{String.raw`x^2+y^2=1`}</Tex>. Here{" "}
          <Tex>{String.raw`(1,1)=\lambda(2x,2y)`}</Tex>, so <Tex>{String.raw`x=y`}</Tex>. Then <Tex>{String.raw`2x^2=1`}</Tex>. The two candidates are{" "}
          <Tex>{String.raw`\pm(1/\sqrt2,\,1/\sqrt2)`}</Tex>, with <Tex>{String.raw`f=\pm\sqrt2`}</Tex>. For the maximum, take the larger one.
        </p>
      </Section>

      <Section id="shadow-price" title="What λ means: the price of the rule" eyebrow="Intuition">
        <p>
          You are offered more fence. How much should you pay for it? Write <Tex>{String.raw`f^*(c)`}</Tex> for the best score when the rule&apos;s number
          is c. The multiplier is the slope of that best score.
        </p>
        <p>
          It is called the <strong>shadow price</strong>: what one more unit of the limit would buy you, for a small change.
        </p>
        <Formula
          label="Envelope (shadow price) result"
          tex={String.raw`\frac{d f^*}{dc} = \lambda`}
          where={[
            [String.raw`f^*(c)`, "the best score at rule number c"],
            [String.raw`c`, "the limit (metres of fence, money, …)"],
            [String.raw`\tfrac{d}{dc}`, "the slope as c changes (a derivative)"],
            [String.raw`\lambda`, "the multiplier at the best point"],
          ]}
        >
          <strong>In words:</strong> the best score rises by about λ for each extra unit of c. In the garden λ = 5, so going from 10 m to 11 m adds about 5
          m². The true gain is 5.25, because λ itself grows along the way.
        </Formula>
        <p>
          A large λ (plus or minus) means the rule costs you a lot. λ = 0 means a small change to it barely matters. Slide c and compare the dashed
          line&apos;s slope with λ.
        </p>
        <ShadowPrice />
        <Callout kind="note" title="Going deeper: a short proof, and the sign of λ">
          <p>
            If the best point <Tex>{String.raw`x^*(c)`}</Tex> moves smoothly with c, the chain rule gives{" "}
            <Tex>{String.raw`\tfrac{d}{dc}f(x^*(c)) = \nabla f\cdot x^{*\prime} = \lambda\,\nabla g\cdot x^{*\prime} = \lambda\,\tfrac{d}{dc}g(x^*(c)) = \lambda`}</Tex>.
            The last step holds because <Tex>{String.raw`g(x^*(c))=c`}</Tex> for every c. Here <Tex>{String.raw`x^{*\prime}`}</Tex> is how fast the best point
            moves.
          </p>
          <p>
            Some books write <Tex>{String.raw`f+\lambda(g-c)`}</Tex> instead of <Tex>{String.raw`f-\lambda(g-c)`}</Tex>. That flips the sign of λ but gives
            the same x*. With the minus sign used here, λ equals df*/dc exactly. Pick one and stick to it.
          </p>
        </Callout>
      </Section>

      <Section id="kkt" title="“At most” rules: the KKT conditions" eyebrow="Advanced">
        <p>
          Many rules say “at most”. You may spend <em>up to</em> ₹500. Write such a rule as <Tex>{String.raw`h(x)\le 0`}</Tex>. Now there are two cases.
        </p>
        <ul>
          <li>
            <strong>Inactive</strong>: the best point without the rule already obeys it. Ignore the rule.
          </li>
          <li>
            <strong>Active</strong>: it does not. The answer is pushed to the edge, where <Tex>{String.raw`h(x)=0`}</Tex>.
          </li>
        </ul>
        <p>
          The <strong>KKT conditions</strong> (Karush–Kuhn–Tucker) cover both cases at once. They are written for making f small. The multiplier is now
          called μ (“mu”).
        </p>
        <Formula
          label="KKT (with L = f + μh)"
          tex={String.raw`\min f(x)\ \text{s.t.}\ h(x)\le 0:\quad \nabla f+\mu\nabla h=0,\quad h\le 0,\quad \mu\ge 0,\quad \mu\,h(x)=0`}
          phoneTex={String.raw`\begin{gathered}\min f(x)\ \text{s.t.}\ h(x)\le 0\\ \nabla f+\mu\nabla h=0\\ h\le 0,\quad \mu\ge 0\\ \mu\,h(x)=0\end{gathered}`}
          where={[
            [String.raw`\text{s.t.}`, "“subject to”: while obeying"],
            [String.raw`h(x)`, "the rule, met when it is zero or below"],
            [String.raw`\mu`, "“mu”: the multiplier of this rule"],
            [String.raw`\nabla f,\ \nabla h`, "uphill arrows of the score and the rule"],
          ]}
        >
          <strong>In words:</strong> the arrows balance, the rule is obeyed, the price is not negative, and price × rule = 0. In the figure&apos;s default,
          the point sits on the circle (h = 0) with μ = 0.58.
        </Formula>
        <p>
          Their formal names, in order: <strong>stationarity</strong>, <strong>primal feasibility</strong> (the rule), <strong>dual feasibility</strong>{" "}
          (μ ≥ 0) and <strong>complementary slackness</strong>. The last one says: either the rule is tight (h = 0) or its price is zero (μ = 0). So a rule with room to spare has no price: if you may spend ₹500 and
          only want ₹300, one more rupee of limit is worth nothing.
        </p>
        <p>
          Why can μ not be negative? At an active best point, <Tex>{String.raw`-\nabla f=\mu\nabla h`}</Tex>. Downhill for f points <em>out</em> of the
          allowed region, and the wall stops you. A negative μ would mean you gain by moving inward. Then the wall is not holding you.
        </p>
        <p>Drag the violet dot, the best point without the rule. Move it in and out of the shaded disk and watch μ.</p>
        <KktActiveInactive />
        <CompareTable
          head={["", "Inactive", "Active"]}
          rows={[
            ["Solution", "Inside: same as without the rule", "On the edge: h(x*) = 0"],
            ["Multiplier", "μ = 0", "μ ≥ 0, usually above 0"],
            ["Gradients", "∇f = 0", "−∇f, ∇h: same way"],
            ["Loosen the limit a little", "No change", "f* falls at rate μ"],
          ]}
        />
        <QuickCheck
          question="You minimize a convex f subject to h(x) ≤ 0, and the unconstrained minimizer happens to satisfy h < 0. What are its KKT multiplier and the solution?"
          options={["μ > 0 and the solution is on the boundary", "μ = 0 and the solution is the unconstrained minimizer", "μ < 0 and the problem is infeasible", "μ is undefined"]}
          answer={1}
          explanation="Complementary slackness: h < 0 forces μ = 0. Then stationarity becomes ∇f = 0. “Convex” means bowl-shaped. When f and h are both convex, a point that passes KKT is the best of all."
        />
        <Callout kind="note" title="Going deeper: when is KKT enough?">
          <p>
            For smooth problems, a best point must pass KKT, provided a constraint qualification holds. For convex problems a common one is{" "}
            <strong>Slater&apos;s condition</strong>: some point obeys every “at most” rule with room to spare. If f and every h are convex, passing KKT is
            also enough. This is why problems like SVMs and ridge regression can be solved reliably.
          </p>
        </Callout>
      </Section>

      <Section id="ml" title="Where machine learning uses it" eyebrow="Applications">
        <p>Many models are “make something best, within a rule”. Four examples:</p>
        <ul className="my-3 list-disc space-y-1 pl-5">
          <li>
            <strong>SVM</strong> (support vector machine: splits two groups with the widest gap). Each training point gives one rule with its own
            multiplier α<sub>i</sub> (“alpha”). Only points on the edge of the gap can have α above 0. These are the <strong>support vectors</strong>. The
            version solved in the α&apos;s is called the <strong>dual</strong>.
          </li>
          <li>
            <strong>Maximum entropy</strong>: pick chances p<sub>i</sub> that are as evenly spread as possible (the score is called entropy, H). The rules:{" "}
            <Tex>{String.raw`\sum p_i=1`}</Tex> (they add up to 1) and set averages of chosen features f<sub>k</sub> must match the data. The answer is the{" "}
            <strong>softmax</strong> shape <Tex>{String.raw`p_i\propto e^{\sum_k\lambda_k f_k(i)}`}</Tex> (∝ means “in proportion to”). The λ<sub>k</sub> are
            the multipliers.
          </li>
          <li>
            <strong>Regularisation</strong> (keeping a model&apos;s weights small): the penalty strength λ is the multiplier of a size limit. Ridge, lasso and
            “trust regions” work this way.
          </li>
          <li>
            <strong>PCA</strong> (finding the direction in which data spreads most): make <Tex>{String.raw`w^\top\Sigma w`}</Tex>, the spread along arrow w,
            as big as possible with length <Tex>{String.raw`\|w\|=1`}</Tex>. The multiplier turns out to be an eigenvalue.
          </li>
        </ul>
        <p>
          <strong>Ridge, or L2.</strong> A model has weights w, and ‖w‖ is the length of that list. Two problems sit side by side: “make the squared error
          small with <Tex>{String.raw`\|w\|^2\le t`}</Tex>” and “make the error plus <Tex>{String.raw`\lambda\|w\|^2`}</Tex> small”. They give the same
          weights when λ matches the budget t. A smaller budget means a larger λ.
        </p>
        <p>
          <strong>Lasso, or L1</strong>, limits the sum of the sizes of the weights instead. Its allowed region has corners on the axes. The error
          contours tend to touch at a corner, which sets some weights to exactly 0.
        </p>
        <p>In the figure, shrink the budget and watch λ grow.</p>
        <RidgeConstraint />
        <p>
          The same maths in Python. SciPy only makes things small, so to maximise we minimise minus the score.
        </p>
        <CodeBlock
          lang="python"
          title="Optimising with rules in SciPy"
          code={`import numpy as np
from scipy.optimize import minimize

# 1) maximize x*y  s.t.  x + y = 4   (minimize the negative)
res = minimize(lambda v: -v[0] * v[1], x0=[1.0, 0.5],
               constraints=[{"type": "eq", "fun": lambda v: v[0] + v[1] - 4}],
               method="SLSQP")
print(res.x.round(4), round(-res.fun, 4))

# 2) the garden: 10 m of fence, then 11 m
def best_area(fence):
    res = minimize(lambda v: -v[0] * v[1], x0=[1.0, 2.0],
                   constraints=[{"type": "eq", "fun": lambda v: v[0] + v[1] - fence}],
                   method="SLSQP")
    return -res.fun

print(round(best_area(10), 2), round(best_area(11), 2))

# 3) closest point to (3, 1) inside x^2 + y^2 <= 4
#    scipy's "ineq" means fun(v) >= 0, so write 4 - x^2 - y^2 >= 0
res = minimize(lambda v: (v[0] - 3) ** 2 + (v[1] - 1) ** 2, x0=[0.0, 0.0],
               constraints=[{"type": "ineq", "fun": lambda v: 4 - v[0] ** 2 - v[1] ** 2}],
               method="SLSQP")
print(res.x.round(3), round(res.fun, 3))`}
          output={`[2. 2.] 4.0
25.0 30.25
[1.897 0.632] 1.351`}
          highlightLines={[6, 17, 22]}
        />
        <p>
          In the last run the rule is active. Its multiplier is <Tex>{String.raw`\mu=\|p\|/R-1=\sqrt{10}/2-1\approx0.58`}</Tex>, where p = (3, 1) and R = 2
          is the disk&apos;s radius. The KKT figure shows the same number at its start.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is true at a best point on a rule g = c?", back: "∇f = λ∇g and g = c.\nThe two uphill arrows lie along one line (needs ∇g ≠ 0)." },
            { front: "How do you write the Lagrangian?", back: "L = f − λ(g − c).\nSet the slopes in x, y and λ to zero." },
            { front: "What are the KKT conditions for min f with h ≤ 0?", back: "∇f + μ∇h = 0\nh ≤ 0\nμ ≥ 0\nμ × h = 0" },
            { front: "Why must the arrows line up at the best point?", back: "If ∇f leaned along the rule, a small slide that way would still improve f while obeying the rule." },
            { front: "Why is μ never negative for “min f with h ≤ 0”?", back: "A negative μ would mean moving inside the allowed region lowers f. Then you would not be stuck on the edge." },
            { front: "Do parallel gradients prove you have the maximum?", back: "No. They only give candidates. It could be a maximum, a minimum or neither. Compare or check further." },
            { front: "Does every limit have a positive price?", back: "No. A limit with room to spare has μ = 0. Loosening it a little changes nothing." },
            { front: "Fence: x + y = 10, area xy. Best shape and λ?", back: "5 × 5 = 25 m², λ = 5.\nWith 11 m the best is 30.25 m²: 5.25 more, close to λ." },
          ]}
        />
        <Connections
          items={[
            { href: "/calculus/partial-derivatives-gradients", title: "Gradients", why: "The uphill arrows compared here." },
            { href: "/machine-learning/regularization", title: "Regularisation", why: "Size limits on weights." },
            { href: "/machine-learning/svm", title: "SVMs", why: "Support vectors have tight rules." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Parallel arrows", body: <><Tex>{String.raw`\nabla f=\lambda\nabla g`}</Tex>: the contour of f touches the rule.</> },
            { title: "Lagrangian", body: <><Tex>{String.raw`\nabla\mathcal L=0`}</Tex> for <Tex>{String.raw`\mathcal L=f-\lambda(g-c)`}</Tex>. Compare all candidates.</> },
            { title: "Shadow price", body: <>λ = df*/dc: the worth of a slightly looser limit, per unit.</> },
            { title: "KKT", body: "Arrows balance, rule obeyed, μ ≥ 0, μ·h = 0. Inactive rules have μ = 0." },
            { title: "ML links", body: "Ridge: λ prices a size limit. SVM: support vectors have α > 0. Maximum entropy: softmax. PCA: max wᵀΣw with ‖w‖ = 1." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why must ∇f be parallel to ∇g at a constrained optimum?",
            a: (
              <>
                <strong>In short:</strong> otherwise you could still slide along the rule and do better. If ∇f had a part along the tangent of the rule, that
                slide would change f while staying allowed. So ∇f is perpendicular to the tangent, which is the direction of ∇g (given ∇g ≠ 0).
              </>
            ),
          },
          {
            level: "Easy",
            q: "What does the multiplier λ mean?",
            a: (
              <>
                <strong>In short:</strong> it is what one more unit of the limit is worth. Precisely, df*/dc = λ, the shadow price. A large |λ| means the rule
                is expensive. λ = 0 means a small change in the limit barely moves the best value.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Maximize x + y subject to x² + y² = 1. Walk me through it.",
            a: (
              <>
                <strong>In short:</strong> the best value is √2. Set (1, 1) = λ(2x, 2y), so x = y = 1/(2λ). The rule gives 2x² = 1, so x = y = ±1/√2. The
                maximum is +√2 at (1/√2, 1/√2), with λ = 1/√2. The minimum is −√2 at the opposite point.
              </>
            ),
          },
          {
            level: "Medium",
            q: "State the KKT conditions and explain complementary slackness.",
            a: (
              <>
                <strong>In short:</strong> only a rule that is tight can push on the answer. For min f with h ≤ 0: ∇f + μ∇h = 0, h ≤ 0, μ ≥ 0 and μh = 0.
                The last one is complementary slackness: each rule is either tight or has multiplier zero.
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does ridge regression relate to constrained least squares?",
            a: (
              <>
                <strong>In short:</strong> a penalty on large weights and a limit on their size are two views of one problem. Minimising loss + λ‖w‖² is the
                Lagrangian form of minimising loss with ‖w‖² ≤ t. For every t above 0 and below the squared length of the unpenalised weights, some λ &gt; 0
                gives the same answer. λ falls as t grows, and it is the shadow price of the budget.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why do only support vectors matter in an SVM?",
            a: (
              <>
                <strong>In short:</strong> points with room to spare get zero weight. Hard-margin SVM minimises ½‖w‖² with y<sub>i</sub>(w·x<sub>i</sub> + b)
                ≥ 1 for every point, where y<sub>i</sub> is +1 or −1. Stationarity gives w = Σ α<sub>i</sub> y<sub>i</sub> x<sub>i</sub>. Complementary
                slackness says α<sub>i</sub>[y<sub>i</sub>(w·x<sub>i</sub> + b) − 1] = 0. So a point beyond the margin has α<sub>i</sub> = 0. Only points on
                the margin can have α<sub>i</sub> &gt; 0 and shape the answer. The same tool explains PCA: max wᵀΣw with ‖w‖ = 1 gives Σw = λw, so w is an
                eigenvector.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
