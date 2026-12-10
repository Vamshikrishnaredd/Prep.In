import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CasinoEdge, RandomWalkPaths, RichOpponent, TheoryVsSim } from "./widgets/gamblers-ruin";

export default function Lesson() {
  return (
    <>
      <Lead>
        You walk into a casino with $i, bet $1 at a time, and stop when you are broke or reach $N. A coin that favors you with probability p decides each bet.
        What is the chance you go home rich, and how long does the evening last? It is the simplest model of a random walk between two absorbing barriers,
        and it hides three interview classics: a martingale argument, a difference equation, and the unsettling fact that a fair game against a deep-pocketed
        house still ruins you.
      </Lead>

      <Section id="guess" title="Make your guess first" eyebrow="Basics">
        <p>
          Fair coin, $1 per bet. You start with $20 and quit at $100. Before you touch anything, commit to a number.
        </p>
        <QuickCheck
          question="With a perfectly fair coin, starting at $20 and playing until you hit $0 or $100, what is the probability you are ruined?"
          options={["50%, because the game is fair", "20%", "80%", "About 99%, the house always wins"]}
          answer={2}
          explanation={
            <>
              Ruin has probability 1 − i/N = 1 − 20/100 = 80%. Fairness only means your <em>expected</em> final fortune stays at $20: 0.2 × $100 + 0.8 × $0 = $20.
              Being far from the target and close to the wall makes the wall the likelier exit.
            </>
          }
        />
        <p>Now watch the walk. Drag the sliders, then play one game, then 25, and compare the simulated frequency with the theory readout.</p>
        <RandomWalkPaths />
        <Callout kind="intuition" title="A small edge per bet is a huge edge per game">
          Set N = 20, i = 10 and slide p from 0.50 to 0.45. Each bet is only 10% worse than fair in odds, yet the chance of reaching $20 collapses from 50% to
          about 12%. The walls are close, so the many tiny steps of drift add up before the noise can rescue you.
        </Callout>
      </Section>

      <Section id="derivation" title="First-step analysis" eyebrow="Core">
        <p>
          Let <Tex>{String.raw`P_i`}</Tex> be the probability of reaching N before 0 starting from i, with q = 1 − p. Condition on the first bet: win and you are at
          i + 1, lose and you are at i − 1, and the process then restarts from there (the Markov property).
        </p>
        <Formula
          tex={String.raw`P_i = p\,P_{i+1} + q\,P_{i-1},\qquad P_0 = 0,\; P_N = 1`}
          label="Recurrence with boundary conditions"
        />
        <StepsList
          items={[
            {
              title: "Fair game, p = q = 1/2",
              body: (
                <>
                  Rearranging gives <Tex>{String.raw`P_{i+1}-P_i = P_i-P_{i-1}`}</Tex>: the increments are constant, so <Tex>{String.raw`P_i`}</Tex> is linear. With
                  P₀ = 0 and P_N = 1, <Tex>{String.raw`P_i = i/N`}</Tex>. (Shortcut: the fortune is a martingale, so E[final] = i; and E[final] = N · P_N, hence P_N = i/N.)
                </>
              ),
            },
            {
              title: "Unfair game, p ≠ q",
              body: (
                <>
                  Try <Tex>{String.raw`P_i = r^i`}</Tex>: it works when <Tex>{String.raw`p r^2 - r + q = 0`}</Tex>, whose roots are 1 and <Tex>{String.raw`r = q/p`}</Tex>. So{" "}
                  <Tex>{String.raw`P_i = A + B r^i`}</Tex>, and the two boundary conditions fix A and B.
                </>
              ),
            },
            {
              title: "Solve for the constants",
              body: (
                <>
                  <Tex>{String.raw`P_0=0 \Rightarrow A=-B`}</Tex> and <Tex>{String.raw`P_N=1 \Rightarrow B = 1/(r^N-1)`}</Tex>, giving the formula below.
                </>
              ),
            },
          ]}
        />
        <Formula
          tex={String.raw`P(\text{reach }N)=\begin{cases}\dfrac{i}{N}, & p=\tfrac12\\[2ex] \dfrac{1-(q/p)^{i}}{1-(q/p)^{N}}, & p\neq\tfrac12\end{cases}`}
          label="Gambler's ruin probability"
          where={[
            ["i", "starting fortune"],
            ["N", "target (absorbing upper barrier)"],
            ["q/p", "odds against you on each bet"],
          ]}
        >
          Ruin probability is 1 minus this.
        </Formula>
        <p>Check the formulas against brute force. The dots are simulated games from every starting fortune; they should hug the curves.</p>
        <TheoryVsSim />
        <QuickCheck
          question="Fair game, target N = 20. How many bets do you expect before the game ends if you start with $5?"
          options={["5", "20", "75", "100"]}
          answer={2}
          explanation={
            <>
              Expected duration is i(N − i) = 5 × 15 = 75. Verify the recurrence <Tex>{String.raw`D_i = 1 + \tfrac12 D_{i+1} + \tfrac12 D_{i-1}`}</Tex>: i(N − i) satisfies it because its second
              difference is −2. It peaks at i = N/2 with N²/4 bets, so the expected time scales with the <em>square</em> of the distance, the signature of diffusion.
            </>
          }
        />
      </Section>

      <Section id="duration" title="How long does it last?" eyebrow="Core">
        <p>
          The same trick works for the expected number of bets <Tex>{String.raw`D_i`}</Tex>: every first step costs one bet, so{" "}
          <Tex>{String.raw`D_i = 1 + pD_{i+1} + qD_{i-1}`}</Tex> with <Tex>{String.raw`D_0 = D_N = 0`}</Tex>.
        </p>
        <Formula
          tex={String.raw`D_i = i(N-i)\ \ (p=\tfrac12),\qquad D_i = \frac{i}{q-p}-\frac{N}{q-p}\cdot\frac{1-(q/p)^i}{1-(q/p)^N}\ \ (p\ne\tfrac12)`}
          label="Expected duration"
        />
        <Callout kind="pitfall" title="Expected is not typical">
          Durations have a very heavy right tail. Hit &ldquo;Play 25 games&rdquo; above with N = 20: most games end quickly, but a few wander for hundreds of
          bets. The mean is dominated by those stragglers.
        </Callout>
      </Section>

      <Section id="casino" title="Playing against the casino" eyebrow="Advanced">
        <p>
          A real casino game has p slightly below 1/2 (roulette on red is 18/38 = 47.4%). Suppose you arrive with $50 and want to double up. Does a cautious
          player have an advantage over a bold one?
        </p>
        <CasinoEdge />
        <Callout kind="intuition" title="Bold play wins when the odds are against you">
          Each bet is taxed by the house edge, so the fewer bets you place, the smaller the total tax. Betting everything at once gives you exactly p ≈ 47.4%;
          betting $1 at a time gives well under 1%. Flip the preset to the card counter (p = 0.51) and the advice reverses: small bets let the edge compound.
        </Callout>
        <SubHeading>An infinitely rich opponent</SubHeading>
        <p>
          Now let the house have unlimited money: N → ∞. For a fair coin, the survival chance <Tex>{String.raw`i/N`}</Tex> goes to 0, so ruin has probability 1.
          For p &lt; 1/2, <Tex>{String.raw`q/p>1`}</Tex> and again ruin is certain. For p &gt; 1/2 you survive forever with probability{" "}
          <Tex>{String.raw`1-(q/p)^i`}</Tex>, and are ruined with probability <Tex>{String.raw`(q/p)^i`}</Tex>.
        </p>
        <RichOpponent />
        <Callout kind="note" title="The paradox, resolved">
          The crowd&apos;s average fortune stays at $i forever (the fair game is a martingale), yet every individual is eventually ruined. There is no
          contradiction: as the ruined pile up at $0, the few survivors hold ever larger sums, and the time to be ruined has infinite expectation. The 1D
          symmetric random walk is recurrent: it returns to 0 with probability 1, just very slowly.
        </Callout>
      </Section>

      <Section id="code" title="Check it in code" eyebrow="Practice">
        <CodeBlock
          title="Simulate and compare with the formula"
          lang="python"
          code={`import random

def ruin_prob(i, N, p):
    q = 1 - p
    if abs(p - q) < 1e-12:
        return 1 - i / N
    r = q / p
    return 1 - (1 - r**i) / (1 - r**N)

def simulate(i, N, p, games=100_000):
    ruined = 0
    for _ in range(games):
        w = i
        while 0 < w < N:
            w += 1 if random.random() < p else -1
        ruined += (w == 0)
    return ruined / games

print(ruin_prob(20, 100, 0.5), simulate(20, 100, 0.5))
print(ruin_prob(50, 100, 18/38), simulate(50, 100, 18/38))`}
        />
      </Section>

      <Section id="variants" title="Follow-ups interviewers like" eyebrow="Advanced">
        <KeyIdeas
          items={[
            {
              title: "Unequal stakes",
              body: "Betting b per round just rescales: start i/b, target N/b. Fair game: nothing changes. Unfair game: bold play beats timid play (see the casino figure).",
            },
            {
              title: "Reflecting or one barrier",
              body: "With only a floor at 0 and p = 1/2 the walk is recurrent, so ruin is certain. With drift away from 0 (p > 1/2), ruin probability is (q/p)^i.",
            },
            {
              title: "Two players with fortunes a and b",
              body: "Set N = a + b. Player A wins everything with probability a/(a+b) in a fair game: your odds are proportional to your bankroll.",
            },
            {
              title: "Ties or multiple outcomes",
              body: "If a round can also be a draw with probability r, the draw just delays the game: condition on a non-draw and use p/(p+q) and q/(p+q).",
            },
            {
              title: "Hitting-time distributions",
              body: "For the full distribution of the ruin time use the reflection principle or generating functions; the mean alone comes from the recurrence.",
            },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Set up the recurrence", body: "Condition on the first step: P_i = pP_{i+1} + qP_{i−1}, with P_0 = 0, P_N = 1." },
            { title: "Fair game", body: "P(reach N) = i/N, P(ruin) = 1 − i/N, expected duration i(N − i). Fortune is a martingale." },
            { title: "Unfair game", body: "P(reach N) = (1 − (q/p)^i)/(1 − (q/p)^N). Tiny per-bet edges compound brutally." },
            { title: "Infinite house", body: "Ruin is certain when p ≤ 1/2; for p > 1/2 ruin probability is (q/p)^i." },
            { title: "Strategy", body: "Unfavorable odds: bet big, few rounds. Favorable odds: bet small, let the law of large numbers work." },
          ]}
        />
      </Section>

      <Section id="interview" title="Interview questions" eyebrow="Practice">
        <InterviewQuestions
          items={[
            {
              level: "Easy",
              q: "A fair coin game, you start with $3, target $10. What is the chance you reach $10?",
              a: "3/10 = 30%. In a fair game the fortune is a martingale, so P(reach N) = i/N.",
            },
            {
              level: "Easy",
              q: "How would you talk through this problem out loud?",
              a: "State the model (absorbing barriers 0 and N, win probability p). Define P_i. Condition on the first bet to get P_i = pP_{i+1} + qP_{i−1}. Name the boundary conditions, solve (linear if fair, geometric if not), then sanity-check: P_0 = 0, P_N = 1, monotone in i, and p = 1/2 recovers i/N as the limit of the other formula.",
            },
            {
              level: "Medium",
              q: "Why is the answer i/N for a fair game without solving the recurrence?",
              a: "Wealth W_t is a martingale and the stopping time is bounded in expectation, so E[W_T] = i by optional stopping. W_T is N with probability P and 0 otherwise, so N·P = i.",
            },
            {
              level: "Medium",
              q: "Roulette, p = 18/38. You have $50 and want $100. $1 bets or one $50 bet?",
              a: "One $50 bet wins with probability 18/38 ≈ 47.4%. Playing $1 at a time gives (1 − r^50)/(1 − r^100) with r = 20/18, which is under 1%. When the odds are against you, minimize the number of bets.",
            },
            {
              level: "Hard",
              q: "Fair game against an infinitely rich house: is ruin certain, and what is the expected time to ruin?",
              a: "Yes: let N → ∞ in 1 − i/N, giving ruin probability 1. The expected time to ruin is infinite (D_i = i(N − i) → ∞ as N grows). So you are surely ruined, but typically after an extremely long time with a heavy tail.",
            },
            {
              level: "Hard",
              q: "Derive the expected duration of a fair game and explain its shape.",
              a: "D_i = 1 + ½D_{i+1} + ½D_{i−1}, D_0 = D_N = 0. The second difference of D must equal −2, so D is a downward parabola through the endpoints: D_i = i(N − i). The maximum N²/4 at the center shows time grows with the square of the distance, as for diffusion.",
            },
          ]}
        />
      </Section>
    </>
  );
}
