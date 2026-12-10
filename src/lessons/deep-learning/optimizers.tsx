import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AdamInternals, MomentumCloseUp, OptimizerRace, ScheduleLab } from "./widgets/optimizers";

export default function Lesson() {
  return (
    <>
      <Lead>
        Training a network means walking downhill on a loss surface you can only feel locally, through a noisy gradient. Plain gradient descent works on a
        round bowl and struggles everywhere else. Momentum, RMSProp and Adam are small, cheap fixes for specific failure modes, and each is a few lines of
        state per parameter.
      </Lead>

      <Section id="race" title="Why plain SGD struggles, and the race" eyebrow="Basics">
        <p>
          Stochastic gradient descent steps against the (mini-batch) gradient. It has one knob, the learning rate, and it must serve every direction at once.
        </p>
        <Formula
          tex={String.raw`\theta_{t+1} = \theta_t - \eta\, g_t, \qquad g_t = \nabla_\theta \mathcal{L}(\theta_t) + \text{noise}`}
          label="SGD"
          where={[
            [String.raw`\eta`, "learning rate"],
            [String.raw`g_t`, "mini-batch gradient at step t"],
          ]}
        />
        <p>Three geometries break it, and you should be able to name them in an interview:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Ravines</strong> (ill-conditioning): steep across, shallow along. A rate small enough to be stable across the walls crawls along the floor.
          </li>
          <li>
            <strong>Saddle points and plateaus</strong>: the gradient is near zero but the point is not a minimum. SGD slows to a crawl before it finds the way down.
          </li>
          <li>
            <strong>Noise</strong>: mini-batch gradients jitter, so SGD with a fixed rate keeps bouncing around the minimum instead of settling.
          </li>
        </ul>
        <OptimizerRace />
        <Callout kind="tip" title="Things to try">
          On the ravine, compare SGD with Momentum, then raise the learning rate until SGD zig-zags and diverges while Adam still behaves. On the saddle, notice how
          long SGD sits near the ridge. On the noisy bowl, lower the rate and watch the jitter shrink. Then swap surfaces: no optimizer wins on all four, and that
          is the honest answer to &ldquo;which is best?&rdquo;.
        </Callout>
      </Section>

      <Section id="momentum" title="Momentum and Nesterov" eyebrow="Smoothing the path">
        <p>
          Momentum keeps an exponential moving sum of past gradients, the velocity, and steps along it. Components that keep their sign (along the ravine) add up.
          Components that alternate in sign (across the ravine) cancel. This is the PyTorch convention, where the buffer is a sum, not an average:
        </p>
        <Formula
          tex={String.raw`v_{t} = \beta\, v_{t-1} + g_t, \qquad \theta_{t+1} = \theta_t - \eta\, v_t`}
          label="Momentum (heavy ball)"
          where={[
            [String.raw`\beta`, "momentum, usually 0.9"],
            [String.raw`v_t`, "velocity buffer"],
          ]}
        >
          With a constant gradient the velocity converges to <Tex>{String.raw`g/(1-\beta)`}</Tex>, so β = 0.9 gives an effective rate about 10 times larger along consistent directions.
        </Formula>
        <MomentumCloseUp />
        <p>
          Eliminating the velocity gives a two-step recurrence on a quadratic with curvature h:
          <Tex>{String.raw`x_{t+1} = (1+\beta-\eta h)\,x_t - \beta\, x_{t-1}`}</Tex>. When the roots are complex the iterate rings and contracts at rate
          <Tex>{String.raw`\sqrt{\beta}`}</Tex> per step, and the method is stable up to <Tex>{String.raw`\eta h < 2(1+\beta)`}</Tex>, twice the budget of plain SGD at β = 0. More momentum is not
          always faster on a given direction: set η near the limit and compare β = 0 with β = 0.9 in the figure.
        </p>
        <Formula
          tex={String.raw`v_t = \beta\, v_{t-1} + g_t, \qquad \theta_{t+1} = \theta_t - \eta\,(g_t + \beta\, v_t)`}
          label="Nesterov (look-ahead) momentum"
        >
          Nesterov evaluates the gradient where the velocity is about to carry you, which acts as a correction when you are overshooting. The form above is the standard
          rewrite used by PyTorch (<code>nesterov=True</code>), so the gradient is still taken at the current parameters.
        </Formula>
        <QuickCheck
          question="Along a long, shallow valley floor the gradient keeps the same sign. With β = 0.9 the velocity eventually reaches roughly what multiple of the gradient?"
          options={["0.9", "1 (no change)", "10", "100"]}
          answer={2}
          explanation="The geometric series 1 + β + β² + ... equals 1/(1-β) = 10. That is the speed-up along consistent directions; across the walls the sign flips and the sum stays small."
        />
      </Section>

      <Section id="adaptive" title="RMSProp, Adam and AdamW" eyebrow="Per-parameter step sizes">
        <p>
          Momentum fixes the direction but still uses one scale for every parameter. Adaptive methods divide each coordinate by a running estimate of its gradient
          magnitude, so a coordinate with huge gradients takes small steps and a coordinate with tiny gradients takes bigger ones.
        </p>
        <Formula
          tex={String.raw`s_t = \rho\, s_{t-1} + (1-\rho)\, g_t^2, \qquad \theta_{t+1} = \theta_t - \frac{\eta}{\sqrt{s_t} + \epsilon}\, g_t`}
          label="RMSProp"
          where={[
            [String.raw`s_t`, "running mean of squared gradients (per coordinate)"],
            [String.raw`\rho`, "decay, usually 0.9 (PyTorch default alpha 0.99)"],
          ]}
        />
        <p>Adam combines momentum (first moment) with RMSProp (second moment), plus a bias correction:</p>
        <Formula
          tex={String.raw`m_t = \beta_1 m_{t-1} + (1-\beta_1) g_t, \quad v_t = \beta_2 v_{t-1} + (1-\beta_2) g_t^2`}
          label="Adam: moving averages"
        />
        <Formula
          tex={String.raw`\hat m_t = \frac{m_t}{1-\beta_1^{\,t}}, \quad \hat v_t = \frac{v_t}{1-\beta_2^{\,t}}, \qquad \theta_{t+1} = \theta_t - \eta\, \frac{\hat m_t}{\sqrt{\hat v_t} + \epsilon}`}
          label="Adam: bias correction and update"
          where={[
            [String.raw`\beta_1, \beta_2`, "defaults 0.9 and 0.999"],
            [String.raw`\epsilon`, "1e-8, avoids division by zero"],
          ]}
        >
          Both averages start at zero, so early on they are biased toward zero. Because <Tex>{String.raw`\mathbb{E}[m_t] = (1-\beta_1^t)\,\mathbb{E}[g]`}</Tex> for a stationary gradient, dividing by
          <Tex>{String.raw`1-\beta^t`}</Tex> removes the bias exactly. The correction matters most for the second moment, because β₂ = 0.999 takes about a thousand steps to warm up.
        </Formula>
        <AdamInternals />
        <Callout kind="intuition" title="What the figure shows">
          Without correction, step 1 gives m/√v = 0.1g / (0.032|g|), about 3.2 times too large: the tiny v is the culprit. With correction the first step is exactly
          η·sign(g). Later, the update <Tex>{String.raw`\hat m/\sqrt{\hat v}`}</Tex> is roughly a signal-to-noise ratio: near ±1 when the gradient is consistent, small when it is
          pure noise. So Adam&apos;s step is bounded by about η per coordinate, which is why one learning rate works across very differently scaled parameters. Turn on the spike and
          see how long a large gradient inflates v̂ and shrinks the steps that follow (the memory of β₂).
        </Callout>

        <h3 className="mt-8 text-lg font-semibold text-zinc-900">AdamW: decoupled weight decay</h3>
        <p>
          L2 regularization adds <Tex>{String.raw`\lambda\theta`}</Tex> to the gradient. Under SGD that is the same as shrinking the weights. Under Adam the added term passes through the
          adaptive division, so weights with large gradient history get <em>less</em> decay and the effective regularization depends on the optimizer state. AdamW applies the decay outside
          the adaptive step:
        </p>
        <Formula
          tex={String.raw`\text{Adam + L2:}\;\; g_t \leftarrow g_t + \lambda\theta_t \;\Rightarrow\; \theta_{t+1} = \theta_t - \eta\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}`}
          label="Coupled (L2)"
        />
        <Formula
          tex={String.raw`\text{AdamW:}\;\; \theta_{t+1} = \theta_t - \eta\left(\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon} + \lambda\,\theta_t\right)`}
          label="Decoupled"
        />
        <CompareTable
          head={["", "SGD", "Momentum", "RMSProp", "Adam", "AdamW"]}
          rows={[
            ["Per-parameter scale", "no", "no", "yes", "yes", "yes"],
            ["Direction smoothing", "no", "yes", "no", "yes", "yes"],
            ["Extra state per weight", "0", "1", "1", "2", "2"],
            ["Weight decay behaves as", "L2 = decay", "L2 = decay", "L2 coupled", "L2 coupled", "true decay"],
          ]}
          caption="Optimizer state is memory: Adam stores two extra tensors the size of the model."
        />
      </Section>

      <Section id="schedules" title="Schedules and choosing an optimizer" eyebrow="Practice">
        <p>
          The learning rate should not be constant. Large early steps explore and cross barriers, small late steps settle into a minimum and average out gradient noise. A
          schedule is the cheapest way to get both.
        </p>
        <ScheduleLab />
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Step decay</strong>: multiply by γ every N epochs. Classic for ResNets with SGD. Simple, but the cliffs are arbitrary.
          </li>
          <li>
            <strong>Cosine</strong>: smooth decay to near zero. A strong default with no extra hyperparameter.
          </li>
          <li>
            <strong>Warmup + cosine</strong>: start tiny and ramp up. Adam&apos;s v̂ estimate is noisy in the first steps and Transformers are fragile early, so warmup is standard for them.
          </li>
          <li>
            <strong>One-cycle</strong>: ramp up to a large peak, then anneal far below the start. It trains fast in few epochs, often with a higher peak rate than you would otherwise dare.
          </li>
        </ul>
        <QuickCheck
          question="Why is learning-rate warmup especially common with Adam on Transformers?"
          options={[
            "Adam cannot use a learning rate larger than 1e-6",
            "Early second-moment estimates are noisy and early gradients are large, so full-size steps can destabilize training",
            "Warmup replaces the need for bias correction",
            "Warmup reduces the number of parameters",
          ]}
          answer={1}
          explanation="At the start v̂ is based on very few gradients and the network is far from a good region, so large adaptive steps can blow up. Ramping the rate lets the statistics settle first."
        />
        <Callout kind="note" title="A practical default">
          Start with AdamW (lr 1e-3 for small nets, 3e-4 to 1e-4 for Transformers, weight decay 0.01 to 0.1), warmup then cosine decay, and gradient clipping at 1.0. For image
          classification where you can afford tuning, SGD with Nesterov momentum 0.9 and step or cosine decay often generalizes slightly better. Tune the learning rate first: it matters more than
          the choice of optimizer.
        </Callout>
        <CodeBlock
          lang="python"
          title="AdamW with warmup + cosine in PyTorch"
          highlightLines={[4, 8, 9, 10, 15, 16]}
          code={`import torch
from torch.optim.lr_scheduler import LinearLR, CosineAnnealingLR, SequentialLR

decay = [p for n, p in model.named_parameters() if p.ndim >= 2]      # weights
no_decay = [p for n, p in model.named_parameters() if p.ndim < 2]    # biases, norms
opt = torch.optim.AdamW(
    [{"params": decay, "weight_decay": 0.01}, {"params": no_decay, "weight_decay": 0.0}],
    lr=3e-4, betas=(0.9, 0.999), eps=1e-8,
)
warmup = LinearLR(opt, start_factor=0.01, total_iters=500)
cosine = CosineAnnealingLR(opt, T_max=total_steps - 500)
sched = SequentialLR(opt, [warmup, cosine], milestones=[500])

for x, y in loader:
    opt.zero_grad(set_to_none=True)
    loss = loss_fn(model(x), y)
    loss.backward()
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    opt.step()
    sched.step()   # per step, because the schedule is defined in steps`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "SGD", body: "One global step size. Slow in ravines, stalls near saddles, jitters under noise. Often the best generalizer once tuned." },
            { title: "Momentum / Nesterov", body: "Velocity sums past gradients: consistent directions accelerate (up to 1/(1-β)), oscillating ones cancel." },
            { title: "RMSProp / Adam", body: "Divide by the root of a running mean of squared gradients: per-parameter steps of roughly η. Adam adds momentum and bias correction." },
            { title: "AdamW", body: "Applies weight decay directly to the weights, not through the gradient, so decay is not rescaled by the adaptive denominator." },
            { title: "Schedules", body: "Warmup for stability, then cosine or step decay for convergence. Tune the peak learning rate before anything else." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is the learning rate the most important hyperparameter?",
            a: "It sets the step scale for every update. Too small and training crawls or stalls in flat regions; too large and the loss oscillates or diverges. The stable range for a quadratic is below 2/λ_max of the Hessian, so it is also tied to the sharpest direction of the loss. Other choices, such as optimizer type or batch size, mostly shift the best learning rate rather than replace it.",
          },
          {
            level: "Easy",
            q: "What does momentum do, and what does β control?",
            a: "It keeps an exponentially weighted sum of past gradients and steps along it. Components that keep their sign accumulate (speed-up up to 1/(1-β)) while sign-flipping components cancel, which damps zig-zagging in ravines. Larger β means longer memory and more smoothing, but slower response to changes and more overshoot risk.",
          },
          {
            level: "Medium",
            q: "Write Adam's update and explain why bias correction is needed.",
            a: "m_t = β1 m_{t-1} + (1-β1) g_t, v_t = β2 v_{t-1} + (1-β2) g_t². Then m̂ = m/(1-β1^t), v̂ = v/(1-β2^t) and θ ← θ - η m̂/(√v̂ + ε). Both averages are initialized at zero, so early values are shrunk toward zero (E[m_t] = (1-β1^t)E[g]). Without correction, v is especially too small at first (β2 = 0.999), which inflates the step m/√v to about three times too large at step 1.",
          },
          {
            level: "Medium",
            q: "Why does Adam have an approximately scale-free step, and what is the downside?",
            a: "The update m̂/√v̂ has magnitude near 1 when gradients are consistent, so each parameter moves about η per step regardless of its gradient scale. That helps with badly scaled or sparse features. Downsides: it can generalize worse than tuned SGD on some vision tasks, the noise-dominated case (m̂ ≈ 0) shrinks steps in a way that can stall, and it stores two extra tensors per parameter.",
          },
          {
            level: "Medium",
            q: "What is the difference between L2 regularization and weight decay, and why does AdamW exist?",
            a: "With plain SGD, adding λθ to the gradient is identical to decaying the weights by a factor each step. With Adam the λθ term is divided by √v̂, so parameters with large gradient history are regularized less, and the effective strength depends on optimizer state. AdamW subtracts ηλθ directly from the weights, decoupled from the adaptive scaling, which makes the decay hyperparameter behave consistently and improves generalization in practice, especially for Transformers.",
          },
          {
            level: "Hard",
            q: "A Transformer trains fine with SGD-like settings but its loss spikes or diverges in the first few hundred Adam steps. What do you try?",
            a: "Add learning-rate warmup (linear over hundreds to a few thousand steps) because early v̂ is noisy and early gradients are large; lower the peak learning rate; clip gradients (norm 1.0); consider a smaller β2 (0.95 is common for large LMs, since 0.999 is slow to forget a spike) and a slightly larger ε; check normalization placement and initialization. Warmup is the first fix, since it directly addresses the unreliable second-moment estimate.",
          },
        ]}
      />
    </>
  );
}
