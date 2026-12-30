import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AdamInternals, MomentumCloseUp, OptimizerRace, ScheduleLab } from "./widgets/optimizers";

/** The valley loss = w², with the first four positions from w = 10 and step size 0.1. 1 unit of w = 10 px. */
function HillPicture() {
  // [x, y, w]
  const pts = [
    [220, 40, "10"],
    [200, 80, "8"],
    [184, 105, "6.4"],
    [171, 121, "5.12"],
  ];
  return (
    <svg
      viewBox="0 0 250 175"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A U-shaped valley with four dots walking down its right side, at w equals 10, 8, 6.4 and 5.12. The steps get shorter as the ground gets flatter."
    >
      <path d="M10 17 Q120 283 230 17" fill="none" stroke="#a1a1aa" strokeWidth={2} />
      <polyline points="220,40 200,80 184,105 171,121" fill="none" stroke="#ea580c" strokeWidth={2} />
      {pts.map(([x, y, w]) => (
        <g key={w}>
          <circle cx={x} cy={y} r={4} fill="#18181b" />
          <text x={Number(x) + 8} y={Number(y) + 4} fontSize={10} fill="#18181b">
            {w}
          </text>
        </g>
      ))}
      <text x={120} y={166} fontSize={10} textAnchor="middle" fill="#52525b">
        lowest point: w = 0
      </text>
      <text x={16} y={14} fontSize={10} fill="#52525b">
        height = loss
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You stand on a hill in thick fog and want to reach the bottom. You cannot see it. You can only feel how the ground slopes under your feet. How
          big should each step be, and what if the valley is long and narrow?
        </p>
        <p>
          Training a model is this walk. The height is the <strong>loss</strong>: a number that says how wrong the model is. Your position is the model&apos;s
          adjustable numbers. An <strong>optimizer</strong> is the rule for taking the next step.
        </p>
      </Lead>

      <BigIdea
        hook="Feel the slope, step downhill, repeat. A better optimizer remembers earlier slopes to choose a better step."
        because="The slope tells you which way is down from where you stand. It does not tell you how far to go, so memory of past slopes helps."
      >
        <HillPicture />
      </BigIdea>

      <Section id="by-hand" title="Walking down one small valley" eyebrow="Start here">
        <p>
          There is one number to adjust, <Tex>w</Tex>. The loss is <Tex>w²</Tex>, so the best value is 0. The slope of this valley at any point is{" "}
          <Tex>2w</Tex>. Each step follows one rule:
        </p>
        <p>
          <strong>new w = old w − step size × slope</strong>
        </p>
        <p>Start at w = 10 with a step size of 0.1. A steeper slope gives a bigger step:</p>
        <CompareTable
          head={["Step", "w before", "Slope 2w", "w after"]}
          rows={[
            ["1", "10", "20", "10 − 2 = 8"],
            ["2", "8", "16", "8 − 1.6 = 6.4"],
            ["3", "6.4", "12.8", "6.4 − 1.28 = 5.12"],
          ]}
          caption="The loss falls from 100 to 64, then 40.96, then 26.2144."
        />
        <QuickCheck
          kind="predict"
          question="Same valley, same start at w = 10, but the step size is now 1.1. What happens?"
          options={["It reaches 0 much faster", "It moves just like before, only quicker", "It gets further from 0 with every step", "It stops at the first step"]}
          answer={2}
          explanation="Each step jumps over the bottom and lands higher on the other wall: 10, then −12, then 14.4, then −17.28. A step that is too big makes training blow up (diverge)."
        />

        <SubHeading>A ball that remembers its speed</SubHeading>
        <p>
          A rolling ball does not stop and think at every point. It keeps some of its speed. So keep 0.9 of the old speed and add the new slope. Then step
          by 0.1 × speed.
        </p>
        <CompareTable
          head={["Step", "Speed", "w with speed", "w without"]}
          rows={[
            ["1", "0 + 20 = 20", "8", "8"],
            ["2", "18 + 16 = 34", "4.6", "6.4"],
            ["3", "30.6 + 9.2 = 39.8", "0.62", "5.12"],
          ]}
          caption="Speed = 0.9 × old speed + slope. The slope is 2w at the current position of the ball."
        />
        <p>
          The ball is far ahead after three steps. But it cannot stop at once. Step 4 takes it past the bottom, to about −3.09. Speed helps on a long
          slope, and it can overshoot.
        </p>

        <SubHeading>Every knob gets its own step size</SubHeading>
        <p>
          Now there are two adjustable numbers. Call them knobs. The slope for one is 100 and for the other 0.01. Both use step size 0.1.
        </p>
        <QuickCheck
          kind="predict"
          question="Plain steps move the first knob 10,000 times further than the second. What does Adam, the most popular upgrade, do on its first step?"
          options={["Also 10,000 times further", "100 times further", "About the same distance for both", "It moves only the steep knob"]}
          answer={2}
          explanation="About 0.1 for both. Adam divides each knob's slope by the usual size of that knob's slope. The table below shows it."
        />
        <CompareTable
          head={["Knob slope", "Plain step", "Adam step 1"]}
          rows={[
            ["100", "0.1 × 100 = 10", "about 0.1"],
            ["0.01", "0.001", "about 0.1"],
          ]}
          caption="On its first step Adam moves each knob by 0.1 × slope ÷ size of the slope."
        />

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The knobs you adjust (w)", "parameters, or weights", "θ, w"],
            ["The slope, for all knobs together", "gradient", "g"],
            ["The step size", "learning rate", "η (“eta”)"],
            ["The plain rule", "gradient descent", ""],
            ["Keeping speed", "momentum", "β (how much is kept)"],
            ["Dividing by the usual slope size", "RMSProp", ""],
            ["Speed and dividing together", "Adam", ""],
          ]}
        />
        <p>
          In real training the slope comes from data. Say you have 1,000 examples. Using all of them for one step is <strong>batch</strong> gradient
          descent. Using a random handful, say 100, is a <strong>mini-batch</strong>. It is faster, but the slope is a bit noisy. Gradient descent on random
          mini-batches is called <strong>SGD</strong> (stochastic gradient descent; stochastic means random). One pass through all the data is an{" "}
          <strong>epoch</strong>: here, 10 steps.
        </p>
        <p>
          Three more names come later. <strong>Weight decay</strong> shrinks the weights a little at every step. <strong>AdamW</strong> is Adam with that
          shrinking done properly. A <strong>learning rate schedule</strong> changes the step size during training, and <strong>warmup</strong> means
          starting it small.
        </p>
        <CodeBlock lang="python" title="The three walks in plain Python" code={`w = 10.0
plain = [w]
for step in range(3):
    w -= 0.1 * (2 * w)
    plain.append(round(w, 2))
print("plain   ", plain)

w, v = 10.0, 0.0
momentum = [w]
for step in range(4):
    v = 0.9 * v + 2 * w          # remember 90% of the old speed
    w -= 0.1 * v
    momentum.append(round(w, 2))
print("momentum", momentum)

for g in [100, 0.01]:            # two knobs, very different slopes
    m, s = 0.1 * g, 0.001 * g * g                  # Adam's two averages
    m_hat, s_hat = m / (1 - 0.9), s / (1 - 0.999)  # bias correction
    adam_step = 0.1 * m_hat / (s_hat ** 0.5 + 1e-8)
    print("slope", g, "plain step", round(0.1 * g, 4), "Adam step", round(adam_step, 4))`} output={`plain    [10.0, 8.0, 6.4, 5.12]
momentum [10.0, 8.0, 4.6, 0.62, -3.09]
slope 100 plain step 10.0 Adam step 0.1
slope 0.01 plain step 0.001 Adam step 0.1`} />
      </Section>

      <Section id="race" title="Why plain SGD struggles, and the race" eyebrow="Basics">
        <p>Plain SGD has one step size. That one number must suit every direction at once. The rule is the one you used:</p>
        <Formula
          tex={String.raw`\theta_{t+1} = \theta_t - \eta\, g_t, \qquad g_t = \nabla_\theta \mathcal{L}(\theta_t) + \text{noise}`}
          label="SGD"
          where={[
            [String.raw`\theta_t`, "all the parameters at step number t"],
            [String.raw`\eta`, "learning rate"],
            [String.raw`g_t`, "mini-batch gradient at step t"],
            [String.raw`\mathcal{L}`, "the loss"],
            [String.raw`\nabla_\theta \mathcal{L}`, "gradient: the slope of the loss for every parameter"],
          ]}
        >
          <strong>In words:</strong> new position = old position − learning rate × noisy slope. In the valley: 10 − 0.1 × 20 = 8 (with no noise).
        </Formula>
        <p>Three shapes of ground cause trouble. Interviewers like to hear all three:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Ravines</strong>: a narrow valley, steep across and gentle along. A step small enough to be safe across crawls along. The maths word is{" "}
            <strong>ill-conditioning</strong>.
          </li>
          <li>
            <strong>Saddle points and plateaus</strong>: flat spots that are not the bottom. A saddle goes up one way and down another, like a horse saddle.
            The slope is near zero there, so SGD crawls.
          </li>
          <li>
            <strong>Noise</strong>: mini-batch slopes jitter. With a fixed step size, SGD keeps bouncing around the bottom instead of settling.
          </li>
        </ul>
        <p>
          The figure is a map seen from above, like a hiking map. Each grey line joins points of equal height. Press <strong>Play</strong> and watch which
          dot reaches the white circle (the lowest point) first.
        </p>
        <OptimizerRace />
        <Callout kind="tip" title="Things to try">
          On the banana, raise the learning rate to 0.03: SGD and Momentum blow up, Adam does not. On the saddle, watch how long SGD stays near the flat
          middle. On the noisy bowl, lower the rate and watch the jitter shrink. Then change the map: the leader changes. So the honest answer to
          &ldquo;which is best?&rdquo; is &ldquo;it depends&rdquo;.
        </Callout>
      </Section>

      <Section id="momentum" title="Momentum and Nesterov" eyebrow="Smoothing the path">
        <p>
          Think of the rolling ball again. In a ravine, the slope across keeps changing sign: left, right, left. Those pushes cancel each other. The slope
          along the floor always points the same way. Those pushes add up.
        </p>
        <p>
          The remembered speed is called the <strong>velocity</strong>. It is a running sum of past gradients in which old ones fade. The formula below is
          the one PyTorch (a popular deep-learning library) uses.
        </p>
        <Formula
          tex={String.raw`v_{t} = \beta\, v_{t-1} + g_t, \qquad \theta_{t+1} = \theta_t - \eta\, v_t`}
          label="Momentum (heavy ball)"
          where={[
            [String.raw`\beta`, "momentum: the share of old speed that is kept, usually 0.9"],
            [String.raw`v_t`, "velocity at step t"],
          ]}
        >
          <strong>In words:</strong> new speed = 0.9 × old speed + slope, then step by learning rate × speed. In the valley the speeds were 20, 34 and
          39.8. If the slope g never changes, the speed grows towards <Tex>{String.raw`g/(1-\beta)`}</Tex>, which is 10 times g for β = 0.9.
        </Formula>
        <QuickCheck
          question="Along a long, gentle valley floor the slope keeps the same sign and size. With β = 0.9, the velocity ends up at about what multiple of the slope?"
          options={["0.9", "1 (no change)", "10", "100"]}
          answer={2}
          explanation="The sum 1 + 0.9 + 0.9² + … equals 1 ÷ (1 − 0.9) = 10. Across the ravine the sign keeps flipping, so the sum stays small."
        />
        <p>
          The next figure shows only the steep direction. Set the learning rate to 0.19. Then compare momentum 0, 0.5 and 0.9, and watch how fast each
          settles at 0.
        </p>
        <MomentumCloseUp />
        <Trap
          title="“more momentum is always faster”"
          wrong="β = 0.9 gives 10 times the speed, so it must beat β = 0.5 everywhere."
          right="In the figure at learning rate 0.19, each step in the long run multiplies the distance to the bottom by 0.71 with β = 0.5, 0.90 with β = 0 and 0.95 with β = 0.9. Smaller is faster."
          why="A heavy ball in a steep direction swings past the bottom again and again. Momentum pays off where the slope keeps one sign."
        />
        <p>
          <strong>Nesterov momentum</strong> looks ahead. It reads the slope where the speed is about to carry you, so it can brake earlier.
        </p>
        <Formula
          tex={String.raw`v_t = \beta\, v_{t-1} + g_t, \qquad \theta_{t+1} = \theta_t - \eta\,(g_t + \beta\, v_t)`}
          label="Nesterov (look-ahead) momentum"
        >
          <strong>In words:</strong> update the speed as before, then step by the current slope plus 0.9 × the new speed. This is the rewritten form
          PyTorch uses (<code>nesterov=True</code>), so the slope is still measured where you stand.
        </Formula>
        <Callout kind="note" title="Going deeper: when the ball swings">
          <p>
            Take one direction with curvature h (how fast the slope changes there) and remove v from the formulas. You get{" "}
            <Tex>{String.raw`x_{t+1} = (1+\beta-\eta h)\,x_t - \beta\, x_{t-1}`}</Tex>. When the roots of this recurrence are complex, the position swings
            and shrinks by <Tex>{String.raw`\sqrt{\beta}`}</Tex> per step. It stays stable while <Tex>{String.raw`\eta h < 2(1+\beta)`}</Tex>. Plain SGD
            needs <Tex>{String.raw`\eta h < 2`}</Tex>, so momentum in this form allows up to (1 + β) times more.
          </p>
        </Callout>
      </Section>

      <Section id="adaptive" title="RMSProp, Adam and AdamW" eyebrow="Per-parameter step sizes">
        <p>
          Momentum improves the direction. It still uses one step size for every knob. <strong>Adaptive</strong> methods keep a memory, for each knob, of
          how big its slopes usually are. Then they divide the slope by that size. Huge slopes give small steps, and tiny slopes give bigger ones.
        </p>
        <p>
          <strong>RMSProp</strong> remembers the average of the squared slopes. Squaring removes the sign, so only the size is left.
        </p>
        <Formula
          tex={String.raw`s_t = \rho\, s_{t-1} + (1-\rho)\, g_t^2, \qquad \theta_{t+1} = \theta_t - \frac{\eta}{\sqrt{s_t} + \epsilon}\, g_t`}
          label="RMSProp"
          where={[
            [String.raw`s_t`, "running average of squared slopes, one per knob"],
            [String.raw`\rho`, "how much of the old average is kept, usually 0.9 (PyTorch calls it alpha, default 0.99)"],
            [String.raw`\epsilon`, "a tiny number that stops division by zero"],
          ]}
        >
          <strong>In words:</strong> divide the learning rate by the root of the average squared slope. On step 1 with ρ = 0.9 and η = 0.1, the slope 100
          and the slope 0.01 both move their knob by about 0.316.
        </Formula>
        <p>
          <strong>Adam</strong> keeps two running averages. One is of the slopes (the direction, like momentum). One is of the squared slopes (the size,
          like RMSProp).
        </p>
        <Formula
          tex={String.raw`m_t = \beta_1 m_{t-1} + (1-\beta_1) g_t, \quad v_t = \beta_2 v_{t-1} + (1-\beta_2) g_t^2`}
          label="Adam: moving averages"
          where={[
            [String.raw`m_t`, "average slope (the “first moment”)"],
            [String.raw`v_t`, "average squared slope (the “second moment”; not the velocity here)"],
          ]}
        >
          <strong>In words:</strong> each new average keeps most of the old one and mixes in a little of the new value. For slope 100 on step 1: m = 0.1 ×
          100 = 10 and v = 0.001 × 10,000 = 10.
        </Formula>
        <p>
          Both averages start at 0. So at first they are far too small: m is 10 although the slope is 100. Adam fixes this by dividing by how much of the
          average has been filled so far. This is the <strong>bias correction</strong>.
        </p>
        <Formula
          tex={String.raw`\hat m_t = \frac{m_t}{1-\beta_1^{\,t}}, \quad \hat v_t = \frac{v_t}{1-\beta_2^{\,t}}, \qquad \theta_{t+1} = \theta_t - \eta\, \frac{\hat m_t}{\sqrt{\hat v_t} + \epsilon}`}
          label="Adam: bias correction and update"
          where={[
            [String.raw`\hat m_t, \hat v_t`, "the corrected averages (say “m-hat”, “v-hat”)"],
            [String.raw`\beta_1, \beta_2`, "defaults 0.9 and 0.999"],
            [String.raw`\beta_1^{\,t}`, "β₁ multiplied by itself t times"],
            [String.raw`\epsilon`, "1e-8 (0.00000001), avoids division by zero"],
          ]}
        >
          <strong>In words:</strong> correct both averages, then step by learning rate × average slope ÷ usual slope size. Step 1: m̂ = 10 ÷ 0.1 = 100 and
          v̂ = 10 ÷ 0.001 = 10,000, so the step is 0.1 × 100 ÷ 100 = 0.1.
        </Formula>
        <p>In the figure, look at step 1 in the third chart. Then switch on the spike and watch what follows step 50.</p>
        <AdamInternals />
        <Callout kind="intuition" title="What the figure shows">
          Without correction, step 1 gives m/√v = 0.1g ÷ (0.032 × |g|), about 3.2 times too large, because v starts so small. With correction the first
          step is almost exactly η in size, in the direction opposite to g. Later, <Tex>{String.raw`\hat m/\sqrt{\hat v}`}</Tex> is close to +1 or −1 when the
          slopes agree, and small when they are mostly noise. So a step is usually no bigger than about η. That is why one learning rate works for knobs on
          very different scales. After the spike, β₂’s long memory keeps v̂ large and the next steps small.
        </Callout>

        <SubHeading>AdamW: weight decay done properly</SubHeading>
        <p>
          Large weights often go with overfitting (learning the training data too closely). One cure adds a penalty on large weights, called{" "}
          <strong>L2 regularization</strong>. In the gradient, it adds <Tex>{String.raw`\lambda\theta`}</Tex>. Here λ (“lambda”) is the strength.
        </p>
        <p>
          With plain SGD this is the same as shrinking every weight a little: <strong>weight decay</strong>. With Adam it is not. The added term gets divided
          by the usual slope size too. So weights with large past gradients are shrunk <em>less</em>. <strong>AdamW</strong> shrinks the weights
          separately, outside the division.
        </p>
        <Formula
          tex={String.raw`\text{Adam + L2:}\;\; g_t \leftarrow g_t + \lambda\theta_t \;\Rightarrow\; \theta_{t+1} = \theta_t - \eta\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}`}
          label="Coupled (L2)"
        >
          <strong>In words:</strong> add the penalty to the slope first, then let Adam rescale everything.
        </Formula>
        <Formula
          tex={String.raw`\text{AdamW:}\;\; \theta_{t+1} = \theta_t - \eta\left(\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon} + \lambda\,\theta_t\right)`}
          label="Decoupled"
        >
          <strong>In words:</strong> take the normal Adam step, and separately remove η × λ × the weight.
        </Formula>
        <Trap
          title="“in Adam, L2 regularization and weight decay are the same”"
          wrong="A weight is 10, the data slope is 0, η = 0.1 and λ = 0.01. Adam + L2 shrinks it by ηλθ = 0.01."
          right="Adam + L2 moves it by about 0.1 on step 1, because Adam rescales the small slope λθ = 0.1 up to a full step. AdamW moves it by ηλθ = 0.01."
          why="Adam's first step has size η for any slope that is not tiny, so here λ barely changes it."
        />
        <CompareTable
          head={["", "SGD", "Momentum", "RMSProp", "Adam", "AdamW"]}
          rows={[
            ["Own step size", "no", "no", "yes", "yes", "yes"],
            ["Smooth path", "no", "yes", "no", "yes", "yes"],
            ["Extra memory", "0", "1", "1", "2", "2"],
            ["L2 / decay", "same thing", "L2 in speed", "L2 rescaled", "L2 rescaled", "true decay"],
          ]}
          caption="Extra memory = extra numbers stored per weight. Adam keeps two extra copies as big as the model."
        />
      </Section>

      <Section id="schedules" title="Schedules and choosing an optimizer" eyebrow="Practice">
        <p>
          When you park a car, you drive fast at first and creep at the end. Training works the same way. Big early steps cover ground. Small late steps
          settle into the bottom and average out the noise. A plan for the step size over time is a <strong>schedule</strong>.
        </p>
        <p>Pick a schedule in the figure and move the epoch slider to read the step size at that moment.</p>
        <ScheduleLab />
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Step decay</strong>: multiply the rate by a factor γ (“gamma”) every N epochs. Classic for ResNets (a family of image networks) with SGD.
            Simple, but the sudden drops are arbitrary.
          </li>
          <li>
            <strong>Cosine</strong>: a smooth fall to near zero, along the curve of a cosine. A strong default with little to tune.
          </li>
          <li>
            <strong>Warmup + cosine</strong>: start tiny, ramp up, then fall. It is standard for Transformers (the networks behind chatbots), which are
            fragile early on.
          </li>
          <li>
            <strong>One-cycle</strong>: ramp up to a large peak, then fall far below the start. It can train well in few epochs, often with a higher peak
            than you would otherwise dare.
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
          explanation="At the start v̂ rests on very few gradients, and the network is far from a good region. Full-size adaptive steps can blow up. Ramping the rate lets the averages settle first."
        />
        <Callout kind="note" title="A practical default">
          Start with AdamW: learning rate 1e-3 (0.001) for small nets, 1e-4 to 3e-4 for Transformers, weight decay 0.01 to 0.1. Add warmup, then cosine
          decay. Add <strong>gradient clipping</strong> at 1.0, which shortens any gradient longer than 1. For image classification with time to tune, SGD
          with Nesterov momentum 0.9 and step or cosine decay often does slightly better on new data. Tune the learning rate first: it usually matters more
          than the choice of optimizer.
        </Callout>
        <p>
          Here it is in PyTorch, on a tiny made-up problem. The rate is 3e-3, which suits a small net. Watch it rise for 500 steps, then fall.
        </p>
        <CodeBlock
          lang="python"
          title="AdamW with warmup + cosine in PyTorch"
          highlightLines={[11, 13, 14, 17, 19, 28]}
          code={`import torch
from torch.optim.lr_scheduler import LinearLR, CosineAnnealingLR, SequentialLR

torch.manual_seed(0)
x = torch.randn(256, 4)                              # made-up data
y = x @ torch.tensor([[2.0], [-1.0], [0.5], [3.0]])
model = torch.nn.Sequential(torch.nn.Linear(4, 16), torch.nn.ReLU(), torch.nn.Linear(16, 1))
loss_fn = torch.nn.MSELoss()
total_steps = 2000

decay = [p for n, p in model.named_parameters() if p.ndim >= 2]      # weights
no_decay = [p for n, p in model.named_parameters() if p.ndim < 2]    # biases, norms
opt = torch.optim.AdamW(
    [{"params": decay, "weight_decay": 0.01}, {"params": no_decay, "weight_decay": 0.0}],
    lr=3e-3, betas=(0.9, 0.999), eps=1e-8,
)
warmup = LinearLR(opt, start_factor=0.01, total_iters=500)
cosine = CosineAnnealingLR(opt, T_max=total_steps - 500)
sched = SequentialLR(opt, [warmup, cosine], milestones=[500])

for step in range(1, total_steps + 1):
    opt.zero_grad(set_to_none=True)
    loss = loss_fn(model(x), y)
    loss.backward()
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    lr = opt.param_groups[0]["lr"]                   # the rate used in this step
    opt.step()
    sched.step()   # per step, because the schedule is defined in steps
    if step in (1, 250, 501, 1250, 2000):
        print(f"step {step:4d}  lr {lr:.6f}  loss {loss.item():.4f}")`}
          output={`step    1  lr 0.000030  loss 13.2490
step  250  lr 0.001509  loss 6.2937
step  501  lr 0.003000  loss 0.0394
step 1250  lr 0.001503  loss 0.0014
step 2000  lr 0.000000  loss 0.0010`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "The gradient descent step?", back: "new w = old w − learning rate × gradient" },
            { front: "The momentum step (PyTorch form)?", back: "v = β × old v + g\nw = old w − learning rate × v" },
            { front: "What does Adam step by?", back: "learning rate × m̂ ÷ (√v̂ + ε)\nm̂: corrected average slope. v̂: corrected average squared slope." },
            { front: "Why does Adam correct its averages?", back: "Both start at 0, so early on they are too small. Dividing by 1 − βᵗ removes that shrinking." },
            { front: "Why does momentum help in a ravine?", back: "Slopes that flip sign across the ravine largely cancel. Slopes that agree along the floor add up, to at most 1 ÷ (1 − β) times one slope." },
            { front: "Is more momentum always faster?", back: "No. In a steep direction it can swing past the bottom for longer. It helps most where the slope keeps one sign." },
            { front: "With Adam, is adding L2 the same as weight decay?", back: "No. Adam rescales the added λθ, so weights with large gradients are shrunk less. AdamW applies the decay separately." },
            { front: "Loss w², start w = 10, learning rate 1.1. Next two values?", back: "Slope 20, so w = 10 − 22 = −12.\nSlope −24, so w = −12 + 26.4 = 14.4. It diverges." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/backpropagation", title: "Backpropagation", why: "It computes the gradient that every optimizer here uses." },
            { href: "/deep-learning/training-stability", title: "Training stability", why: "Gradient clipping and careful starting weights stop steps from blowing up." },
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "The same downhill walk on a narrow valley, and why scaling the inputs rounds it out." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "SGD", body: "One step size for all. Slow in ravines, crawls near saddles, jitters under noise. When tuned well it can do very well on new data." },
            { title: "Momentum / Nesterov", body: "Keep part of the old speed. Agreeing slopes speed up (up to 1/(1−β) times), flipping slopes cancel. Nesterov looks ahead." },
            { title: "RMSProp / Adam", body: "Divide by the usual size of each knob's slope, so steps are about η. Adam adds momentum and bias correction." },
            { title: "AdamW", body: "Shrinks the weights directly, not through the gradient, so the decay is not rescaled." },
            { title: "Schedules", body: "Warmup for a safe start, then cosine or step decay to settle. Tune the peak learning rate before anything else." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is the learning rate the most important hyperparameter?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it sets the size of every step, so a bad value ruins training whatever else you choose.
                </p>
                <p>
                  A hyperparameter is a setting you pick before training. Too small a rate and training crawls or stalls in flat regions. Too large and the
                  loss swings or diverges. On a quadratic (bowl-shaped) loss, plain gradient descent is stable only below 2/λ_max, where λ_max is the largest
                  curvature (the largest eigenvalue of the Hessian, the table of second derivatives). So the sharpest direction sets the limit. Other choices,
                  such as optimizer or batch size, mostly move the best learning rate rather than remove the need to tune it.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What does momentum do, and what does β control?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it keeps part of the previous step&apos;s speed, and β says how much.
                </p>
                <p>
                  The velocity is an exponentially weighted sum of past gradients (older ones count less and less). Components that keep their sign build up,
                  to at most 1/(1−β) times one gradient. Components that flip sign cancel, which calms zig-zags in ravines. A larger β means longer memory and
                  more smoothing, but slower reaction to change and more risk of overshooting.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Write Adam's update and explain why bias correction is needed.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> average the slopes and their squares, correct both for starting at zero, and divide one by the root of the other.
                </p>
                <p>
                  m_t = β1 m_(t−1) + (1−β1) g_t and v_t = β2 v_(t−1) + (1−β2) g_t². Then m̂ = m/(1−β1^t), v̂ = v/(1−β2^t) and θ ← θ − η m̂/(√v̂ + ε). Both
                  averages start at zero, so early values are too small: if the gradient&apos;s average stays the same, E[m_t] = (1−β1^t) E[g], where E[·]
                  means the expected (average) value. Without correction, v is especially small at first (β2 = 0.999), which makes the step m/√v about three
                  times too large at step 1.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does Adam have an approximately scale-free step, and what is the downside?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it divides each gradient by its own usual size, so the size mostly cancels.
                </p>
                <p>
                  m̂/√v̂ has size near 1 when gradients are consistent, so each parameter moves about η per step whatever the scale of its gradient. That helps
                  with badly scaled or rarely active (sparse) features. Downsides: it can do worse on new data than well-tuned SGD on some vision tasks. When
                  noise dominates, m̂ is near 0 and the steps shrink, which can stall progress. It also stores two extra numbers per parameter.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is the difference between L2 regularization and weight decay, and why does AdamW exist?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> L2 changes the gradient, weight decay shrinks the weight directly, and Adam treats the two differently.
                </p>
                <p>
                  With plain SGD, adding λθ to the gradient is identical to multiplying the weights by (1 − ηλ) before the step. With Adam the λθ term is
                  divided by √v̂, so parameters with a large gradient history are regularized less, and the strength depends on the optimizer&apos;s memory.
                  AdamW subtracts ηλθ from the weights itself, outside the adaptive scaling. The decay setting then behaves consistently, and in practice this
                  often generalizes better (does better on new data), especially for Transformers.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A Transformer trains fine with SGD-like settings but its loss spikes or diverges in the first few hundred Adam steps. What do you try?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> add warmup first, then make the steps gentler.
                </p>
                <p>
                  Warm up the learning rate linearly over hundreds to a few thousand steps, because early v̂ is noisy and early gradients are large. Lower the
                  peak rate and clip gradients (norm, or length, at 1.0). Consider a smaller β2 (0.95 is common for large language models, because 0.999 is
                  slow to forget a spike) and a slightly larger ε. Check where the normalization layers sit and how the weights are initialized. Warmup comes
                  first because it deals directly with the unreliable second-moment estimate.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
