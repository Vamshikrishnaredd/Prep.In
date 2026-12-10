import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { KktActiveInactive, ParallelGradients, RidgeConstraint, ShadowPrice } from "./widgets/lagrange-multipliers";

export default function Lesson() {
  return (
    <>
      <Lead>
        Gradient descent assumes you can go anywhere. Real problems come with rules: weights must sum to one, a budget cannot be exceeded, a margin must be respected. Lagrange multipliers turn
        &ldquo;optimize on a constraint&rdquo; into a single geometric fact: at the best point, the contour of the objective just kisses the constraint curve, so the two gradients line up.
      </Lead>

      <Section id="geometry" title="Why the gradients must be parallel" eyebrow="Basics">
        <p>
          Maximize <Tex>{String.raw`f(x,y)`}</Tex> while staying on the curve <Tex>{String.raw`g(x,y)=c`}</Tex>. Walk along the curve. If <Tex>{String.raw`\nabla f`}</Tex> has any component along the
          direction you are walking, f is still changing, so you are not at an optimum. At a constrained optimum the walking direction is exactly the direction in which f does not change, i.e. the
          tangent to a contour of f.
        </p>
        <p>
          But the tangent to the constraint is also perpendicular to <Tex>{String.raw`\nabla g`}</Tex>, and the tangent to the contour is perpendicular to <Tex>{String.raw`\nabla f`}</Tex>. Two curves
          sharing a tangent line means their normals are parallel:
        </p>
        <Formula tex={String.raw`\nabla f(x^*) = \lambda\,\nabla g(x^*), \qquad g(x^*) = c`} label="Lagrange condition">
          The scalar <Tex>{String.raw`\lambda`}</Tex> is the Lagrange multiplier: how many units of gradient length of g you need to match f.
        </Formula>
        <p>Drag the point and watch the angle. It only closes to 0° (or 180°) where f stops changing along the curve.</p>
        <ParallelGradients />
        <Callout kind="pitfall" title="Parallel is necessary, not sufficient">
          The condition finds <em>candidates</em>. On a circle, f = x + y has two parallel-gradient points: the maximum and the minimum (the figure flags which one you landed on). Evaluate f at every
          candidate, or check convexity, before declaring a winner. It also needs <Tex>{String.raw`\nabla g \neq 0`}</Tex> at the point (a constraint qualification), otherwise &ldquo;parallel&rdquo; says nothing.
        </Callout>
      </Section>

      <Section id="lagrangian" title="The Lagrangian and a worked example" eyebrow="Mechanics">
        <p>
          Bundle the objective and constraint into one function and set all its partial derivatives to zero, including the one with respect to <Tex>{String.raw`\lambda`}</Tex>:
        </p>
        <Formula tex={String.raw`\mathcal{L}(x,y,\lambda) = f(x,y) - \lambda\,\big(g(x,y)-c\big), \qquad \nabla_{x,y,\lambda}\,\mathcal{L}=0`}>
          <Tex>{String.raw`\partial\mathcal L/\partial x=0`}</Tex> and <Tex>{String.raw`\partial\mathcal L/\partial y=0`}</Tex> give <Tex>{String.raw`\nabla f=\lambda\nabla g`}</Tex>;{" "}
          <Tex>{String.raw`\partial\mathcal L/\partial \lambda=0`}</Tex> just gives back the constraint <Tex>{String.raw`g=c`}</Tex>.
        </Formula>
        <p>
          <strong>Example.</strong> Maximize <Tex>{String.raw`xy`}</Tex> subject to <Tex>{String.raw`x+y=4`}</Tex> (the first problem in the figure).
        </p>
        <StepsList
          items={[
            { title: "Write the gradients", body: <Tex>{String.raw`\nabla f=(y,\,x),\quad \nabla g=(1,\,1)`}</Tex> },
            { title: "Set ∇f = λ∇g", body: <Tex>{String.raw`y=\lambda,\quad x=\lambda`}</Tex> },
            { title: "Impose the constraint", body: <Tex>{String.raw`x+y=4 \Rightarrow 2\lambda=4 \Rightarrow \lambda=2`}</Tex> },
            { title: "Read off the answer", body: <Tex>{String.raw`x^*=y^*=2,\quad f^*=4,\quad \lambda=2`}</Tex> },
          ]}
        />
        <p>
          Same recipe on the unit circle with <Tex>{String.raw`f=x+y`}</Tex>: <Tex>{String.raw`(1,1)=\lambda(2x,2y)`}</Tex> forces <Tex>{String.raw`x=y`}</Tex>, so{" "}
          <Tex>{String.raw`2x^2=1`}</Tex> and the candidates are <Tex>{String.raw`\pm(1/\sqrt2,\,1/\sqrt2)`}</Tex> with <Tex>{String.raw`f=\pm\sqrt2`}</Tex>. Pick the larger one for the maximum.
        </p>
        <QuickCheck
          question={<>Maximize <Tex>{String.raw`xy`}</Tex> subject to <Tex>{String.raw`x+y=10`}</Tex>. Roughly how much larger does the optimal value get if the constraint becomes <Tex>{String.raw`x+y=11`}</Tex>?</>}
          options={["About 1", "About 5", "About 10", "About 25"]}
          answer={1}
          explanation={<>At the optimum x = y = 5 and λ = 5. The optimum is 25 now and 30.25 at c = 11, a gain of 5.25 ≈ λ · Δc. The multiplier is the marginal value of relaxing the constraint (next section).</>}
        />
      </Section>

      <Section id="shadow-price" title="What λ means: the shadow price" eyebrow="Intuition">
        <p>
          Let <Tex>{String.raw`f^*(c)`}</Tex> be the best value of f on <Tex>{String.raw`g=c`}</Tex>. Then the multiplier is its slope:
        </p>
        <Formula tex={String.raw`\frac{d f^*}{dc} = \lambda`} label="Envelope / shadow-price result">
          Quick proof: <Tex>{String.raw`\tfrac{d}{dc}f(x^*(c)) = \nabla f\cdot x^{*\prime} = \lambda\,\nabla g\cdot x^{*\prime} = \lambda\,\tfrac{d}{dc}g(x^*(c)) = \lambda`}</Tex>, because{" "}
          <Tex>{String.raw`g(x^*(c))=c`}</Tex> for every c.
        </Formula>
        <p>
          In economics this is the shadow price: if c is a budget, λ is how much extra objective one more unit of budget buys. A big λ means the constraint is binding hard; λ = 0 means it costs you nothing.
        </p>
        <ShadowPrice />
        <Callout kind="tip" title="Sign conventions">
          Texts differ: <Tex>{String.raw`f-\lambda(g-c)`}</Tex> versus <Tex>{String.raw`f+\lambda(g-c)`}</Tex> flip the sign of λ but give the same x*. With the minus convention used here, λ equals
          df*/dc exactly, which is why it is worth fixing one convention and sticking to it.
        </Callout>
      </Section>

      <Section id="kkt" title="Inequalities and the KKT conditions" eyebrow="Advanced">
        <p>
          Real constraints are often &ldquo;at most&rdquo;: <Tex>{String.raw`h(x)\le 0`}</Tex>. Now there are two cases. Either the unconstrained optimum is already feasible (the constraint is{" "}
          <em>inactive</em>, ignore it) or it is not, and the answer is pushed to the boundary (<em>active</em>, solve with equality). The KKT conditions encode this either/or in one line.
        </p>
        <Formula tex={String.raw`\min f(x)\ \text{s.t.}\ h(x)\le 0:\quad \nabla f+\mu\nabla h=0,\quad h\le 0,\quad \mu\ge 0,\quad \mu\,h(x)=0`} label="KKT (with L = f + μh)">
          Stationarity, primal feasibility, dual feasibility, and <strong>complementary slackness</strong>: either the constraint is tight (h = 0) or its multiplier is zero (μ = 0). Never a loose constraint with a
          non-zero price.
        </Formula>
        <p>
          Why <Tex>{String.raw`\mu\ge 0`}</Tex>? At an active optimum, <Tex>{String.raw`-\nabla f=\mu\nabla h`}</Tex>: the downhill direction of f points <em>out</em> of the feasible set, the same way as the outward
          normal, and the wall is what stops you. A negative μ would mean f wants to go inward, so the constraint would not be binding after all.
        </p>
        <KktActiveInactive />
        <CompareTable
          head={["", "Inactive", "Active"]}
          rows={[
            ["Solution", "Interior: same as unconstrained optimum", "On the boundary: h(x*) = 0"],
            ["Multiplier", "μ = 0", "μ > 0"],
            ["Gradients", "∇f = 0", "−∇f parallel to ∇h, same direction"],
            ["Effect of loosening it", "None", "f* improves at rate μ"],
          ]}
        />
        <QuickCheck
          question="You minimize a convex f subject to h(x) ≤ 0, and the unconstrained minimizer happens to satisfy h < 0. What are its KKT multiplier and the solution?"
          options={["μ > 0 and the solution is on the boundary", "μ = 0 and the solution is the unconstrained minimizer", "μ < 0 and the problem is infeasible", "μ is undefined"]}
          answer={1}
          explanation="Complementary slackness: h < 0 forces μ = 0, and stationarity then reduces to ∇f = 0. For convex problems, a point satisfying KKT is a global optimum."
        />
        <Callout kind="note" title="When KKT is enough">
          In general KKT is necessary (under a constraint qualification such as Slater&rsquo;s condition). For convex f and convex feasible set it is also sufficient, which is why convex problems like SVMs and ridge
          regression can be solved reliably.
        </Callout>
      </Section>

      <Section id="ml" title="Where machine learning uses it" eyebrow="Applications">
        <SubList />
        <RidgeConstraint />
        <p>
          <strong>Ridge / L2.</strong> &ldquo;Minimize squared error subject to <Tex>{String.raw`\|w\|^2\le t`}</Tex>&rdquo; and &ldquo;minimize squared error plus <Tex>{String.raw`\lambda\|w\|^2`}</Tex>&rdquo; are the
          same problem: λ is the multiplier of the budget constraint, and a smaller budget means a larger λ. The same view explains lasso: an L1 ball has corners on the axes, so the loss ellipse tends to touch it at a
          corner and zero out coefficients.
        </p>
        <CodeBlock
          lang="python"
          title="Constrained optimization with scipy"
          code={`import numpy as np
from scipy.optimize import minimize

# 1) maximize x*y  s.t.  x + y = 4   (minimize the negative)
res = minimize(lambda v: -v[0] * v[1], x0=[1.0, 0.5],
               constraints=[{"type": "eq", "fun": lambda v: v[0] + v[1] - 4}],
               method="SLSQP")
print(res.x.round(4), -res.fun)

# 2) closest point to (3, 1) inside x^2 + y^2 <= 4
#    scipy's "ineq" means fun(v) >= 0, so write 4 - x^2 - y^2 >= 0
res = minimize(lambda v: (v[0] - 3) ** 2 + (v[1] - 1) ** 2, x0=[0.0, 0.0],
               constraints=[{"type": "ineq", "fun": lambda v: 4 - v[0] ** 2 - v[1] ** 2}],
               method="SLSQP")
print(res.x.round(3), round(res.fun, 3))`}
          output={`[2. 2.] 4.0
[1.897 0.632] 1.351`}
          highlightLines={[6, 13]}
        />
        <p>
          In the second run the constraint is active, and the multiplier is <Tex>{String.raw`\mu=\|p\|/R-1=\sqrt{10}/2-1\approx0.58`}</Tex>: exactly what the KKT figure shows with its defaults.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Parallel gradients", body: <>At a constrained optimum <Tex>{String.raw`\nabla f=\lambda\nabla g`}</Tex>: the contour of f is tangent to the constraint.</> },
            { title: "Lagrangian", body: <>Solve <Tex>{String.raw`\nabla\mathcal L=0`}</Tex> for <Tex>{String.raw`\mathcal L=f-\lambda(g-c)`}</Tex>; the λ-equation returns the constraint. Compare all candidates.</> },
            { title: "Shadow price", body: <>λ = df*/dc: the value of relaxing the constraint by one unit.</> },
            { title: "KKT", body: "Stationarity, feasibility, μ ≥ 0, and complementary slackness μ·h = 0: active (μ > 0, on the boundary) or inactive (μ = 0, interior)." },
            { title: "ML links", body: "Ridge = constrained least squares with λ as the multiplier; SVM dual (support vectors have α > 0); max-entropy gives softmax; PCA is max wᵀΣw s.t. ‖w‖ = 1." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why must ∇f be parallel to ∇g at a constrained optimum?",
            a: <>If ∇f had a component along the constraint&rsquo;s tangent, moving that way would still change f while staying feasible. So ∇f must be perpendicular to the tangent, i.e. along the normal, which is ∇g.</>,
          },
          {
            level: "Easy",
            q: "What does the multiplier λ mean?",
            a: <>It is the sensitivity of the optimal value to the constraint level: df*/dc = λ (shadow price). Large |λ| means the constraint is expensive; λ = 0 means it does not bind.</>,
          },
          {
            level: "Medium",
            q: "Maximize x + y subject to x² + y² = 1. Walk me through it.",
            a: <>(1,1) = λ(2x,2y) gives x = y = 1/(2λ). The constraint gives 2x² = 1, so x = y = ±1/√2. The maximum is +√2 at (1/√2, 1/√2), with λ = 1/√2; the minimum is −√2 at the opposite point.</>,
          },
          {
            level: "Medium",
            q: "State the KKT conditions and explain complementary slackness.",
            a: <>For min f s.t. h ≤ 0: ∇f + μ∇h = 0, h ≤ 0, μ ≥ 0, μh = 0. Complementary slackness says each constraint is either tight or has zero multiplier, so only active constraints exert force on the solution.</>,
          },
          {
            level: "Medium",
            q: "How does ridge regression relate to constrained least squares?",
            a: <>Minimizing loss + λ‖w‖² is the Lagrangian of minimizing loss s.t. ‖w‖² ≤ t. For every t below the unregularized norm there is a λ ≥ 0 with the same solution (and λ decreases as t grows); λ is the shadow price of the weight budget. For convex problems the two forms are equivalent.</>,
          },
          {
            level: "Hard",
            q: "Why do only support vectors matter in an SVM?",
            a: <>Hard-margin SVM minimizes ½‖w‖² s.t. y_i(w·x_i + b) ≥ 1. Stationarity gives w = Σ α_i y_i x_i, and complementary slackness says α_i[y_i(w·x_i + b) − 1] = 0. Points strictly outside the margin have slack, so α_i = 0; only points on the margin (active constraints) have α_i &gt; 0 and shape the solution. The same Lagrangian also shows PCA: max wᵀΣw s.t. ‖w‖ = 1 gives Σw = λw, an eigenvector.</>,
          },
        ]}
      />
    </>
  );
}

function SubList() {
  return (
    <ul className="my-3 list-disc space-y-1 pl-5">
      <li>
        <strong>SVM dual:</strong> margin constraints each get a multiplier α<sub>i</sub>; complementary slackness leaves non-zero α only on support vectors.
      </li>
      <li>
        <strong>Maximum entropy:</strong> maximize H(p) subject to <Tex>{String.raw`\sum p_i=1`}</Tex> and matching feature averages; the multipliers give the exponential-family / softmax form{" "}
        <Tex>{String.raw`p_i\propto e^{\sum_k\lambda_k f_k(i)}`}</Tex>.
      </li>
      <li>
        <strong>Regularization:</strong> penalty strength λ is the multiplier of a norm budget (ridge, lasso, trust regions).
      </li>
      <li>
        <strong>PCA:</strong> maximize <Tex>{String.raw`w^\top\Sigma w`}</Tex> s.t. <Tex>{String.raw`\|w\|=1`}</Tex>: the multiplier is the eigenvalue.
      </li>
    </ul>
  );
}
