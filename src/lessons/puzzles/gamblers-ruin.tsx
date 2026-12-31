import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CasinoEdge, RandomWalkPaths, RichOpponent, TheoryVsSim } from "./widgets/gamblers-ruin";

/** Money 0 to 3, a player on 1, a wall at each end and the two moves of one toss. */
function StepsPicture() {
  return (
    <svg
      viewBox="0 0 250 130"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Four steps marked 0, 1, 2 and 3. A player stands on 1. Walls at 0 and 3. One arrow goes left and one goes right, each with chance one half."
    >
      <line x1={35} y1={90} x2={215} y2={90} stroke="#a1a1aa" strokeWidth={2} />
      <line x1={35} y1={30} x2={35} y2={96} stroke="#e11d48" strokeWidth={5} />
      <line x1={215} y1={30} x2={215} y2={96} stroke="#059669" strokeWidth={5} />
      {[95, 155].map((x) => (
        <circle key={x} cx={x} cy={90} r={4} fill="#52525b" />
      ))}
      <circle cx={95} cy={56} r={8} fill="#4f46e5" />
      <line x1={95} y1={64} x2={95} y2={84} stroke="#4f46e5" strokeWidth={3} />
      <path d="M 84 56 L 46 56 M 54 50 L 46 56 L 54 62" fill="none" stroke="#e11d48" strokeWidth={2.5} />
      <path d="M 106 56 L 144 56 M 136 50 L 144 56 L 136 62" fill="none" stroke="#059669" strokeWidth={2.5} />
      {[
        [65, 44, "#be123c", "1/2"],
        [125, 44, "#047857", "1/2"],
        [35, 112, "#18181b", "0"],
        [95, 112, "#18181b", "1"],
        [155, 112, "#18181b", "2"],
        [215, 112, "#18181b", "3"],
        [35, 20, "#be123c", "broke"],
        [215, 20, "#047857", "goal"],
      ].map(([x, y, fill, label]) => (
        <text key={`${x}-${y}`} x={x} y={y} fontSize={11} textAnchor="middle" fill={String(fill)}>
          {label}
        </text>
      ))}
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You have $20. You bet $1 on a fair coin toss. Heads, you win $1. Tails, you lose $1. You keep going until you have $100 or nothing.
        </p>
        <p>
          What is the chance you end with nothing? And how long will the game take? This old puzzle is called the gambler&apos;s ruin.
        </p>
      </Lead>

      <BigIdea
        hook="Ask what one toss does. After it you face the same puzzle again, only with $1 more or $1 less."
        because="The coin has no memory. Only the money you hold right now matters for what comes next."
      >
        <StepsPicture />
      </BigIdea>

      <Section id="by-hand" title="A tiny game: $1 in hand, $3 wanted" eyebrow="Start here">
        <p>
          Shrink the puzzle. You have 1 coin and want 3. A fair coin gives heads half the time and tails half the time. Heads adds 1 coin, and tails
          takes 1. You stop at 0 or 3.
        </p>
        <QuickCheck
          kind="predict"
          question="You have 1 coin and want 3. What is the chance you get there?"
          options={["1/2, the coin is fair", "1/3", "1/4, you need two heads in a row"]}
          answer={1}
          explanation="It is 1/3. Two heads in a row give only 1/4. But you can also come back to 1 coin and try again. The table counts it."
        />
        <p>Play 4 games on paper, with each possible start happening as often as expected:</p>
        <CompareTable
          head={["First tosses", "Games of 4", "Result"]}
          rows={[
            ["Tails", "2", "0: lost"],
            ["Heads, heads", "1", "3: won"],
            ["Heads, tails", "1", "back to 1"],
          ]}
        />
        <p>
          The last game starts all over, so it favours nobody. Among the 3 finished games, 1 is won. So the chance is <strong>1/3</strong>.
        </p>
        <p>
          Start with 2 coins instead, and it is the mirror picture: the chance is 2/3. So here the chance is <strong>what you have ÷ what you want</strong>.
          This works only for a fair coin.
        </p>
        <p>
          How long does it take? From 1 or from 2, each toss ends the game with chance 1/2. Such a wait is 2 tosses on average. An <strong>average</strong>{" "}
          is the mean over very many games.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The coins you hold now", "state", "i"],
            ["The goal, 3 coins", "target", "N"],
            ["Ending at 0 coins", "ruin", "—"],
            ["0 and 3, where the game stops", "absorbing walls", "—"],
            ["Chance of heads", "win chance", "p"],
            ["Chance of tails, 1 − p", "loss chance", "q"],
            ["Asking what one toss does", "first-step analysis", "—"],
          ]}
        />
        <p>Money that goes up and down by random steps is called a <strong>random walk</strong>.</p>
      </Section>

      <Section id="guess" title="Now the big game: make your guess" eyebrow="Basics">
        <p>Fair coin, $1 per bet. You start with $20 and stop at $100 or $0. Pick a number before you touch anything.</p>
        <QuickCheck
          kind="predict"
          question="With a fair coin, starting at $20 and playing until you hit $0 or $100, what is the chance you are ruined?"
          options={["50%, because the game is fair", "20%", "80%", "About 99%, the house always wins"]}
          answer={2}
          explanation={
            <>
              It is 80%. You reach the goal with chance 20 ÷ 100 = 20%. “Fair” means your <em>average</em> final money stays $20. The figure below lets you watch this.
            </>
          }
        />
        <p>It is the tiny game, only bigger. Press Play 25 games and compare the wins with the formula.</p>
        <RandomWalkPaths />
        <Callout kind="intuition" title="A small edge per bet is a huge edge per game">
          Set the goal to 20 and the start to 10. Move the win chance from 0.50 to 0.45. Your chance of reaching $20 falls from 50% to about 12%. Each bet is
          only a bit worse, but you make many bets. The small losses add up before luck can save you.
        </Callout>
        <Trap
          title="“the coin is fair, so my chance is 50-50”"
          wrong="Start with $20, goal $100. The coin is fair, so I win half the time."
          right="You win 20 ÷ 100 = 20% of the time. A fair coin makes the average money fair, not the chance of winning."
          why="A win brings $80 and a loss costs $20. For the average to stay even, losses must be 4 times as common."
        />
      </Section>

      <Section id="derivation" title="Ask what one toss does" eyebrow="Core">
        <p>
          Write <Tex>{String.raw`P_i`}</Tex> for the chance of reaching the goal when you hold $i. One bet happens. With chance p you now hold i + 1. With
          chance q you hold i − 1. Then the same question starts again.
        </p>
        <Formula
          tex={String.raw`P_i = p\,P_{i+1} + q\,P_{i-1},\qquad P_0 = 0,\; P_N = 1`}
          label="One-step rule, with the two ends"
          where={[
            [String.raw`P_i`, "chance of reaching the goal from $i"],
            [String.raw`p,\ q`, "chance to win one bet, and to lose it"],
            [String.raw`P_0,\ P_N`, "the ends: already broke, already there"],
          ]}
        >
          <strong>In words:</strong> in the tiny game, from 1 coin: half of 0 (broke) plus half of the chance from 2. From 2: half of the chance from 1
          plus half of 1. Together they give 1/3 and 2/3.
        </Formula>
        <p>
          A rule that links each value to its neighbours is called a <strong>recurrence</strong>. Here is how to solve it.
        </p>
        <StepsList
          items={[
            {
              title: "Fair game, p = q = 1/2",
              body: (
                <>
                  Here <Tex>{String.raw`P_{i+1}-P_i = P_i-P_{i-1}`}</Tex>: every step up adds the same amount. N equal steps go from 0 to 1,
                  so <Tex>{String.raw`P_i = i/N`}</Tex>.
                </>
              ),
            },
            {
              title: "Unfair game, p ≠ q",
              body: (
                <>
                  Try <Tex>{String.raw`P_i = r^i`}</Tex>, a number r multiplied by itself i times. The rule holds when{" "}
                  <Tex>{String.raw`p r^2 - r + q = 0`}</Tex>. That gives r = 1 or <Tex>{String.raw`r = q/p`}</Tex>. So{" "}
                  <Tex>{String.raw`P_i = A + B r^i`}</Tex>, where A and B are two numbers to find.
                </>
              ),
            },
            {
              title: "Use the two ends",
              body: (
                <>
                  <Tex>{String.raw`P_0=0 \Rightarrow A=-B`}</Tex> and <Tex>{String.raw`P_N=1 \Rightarrow B = 1/(r^N-1)`}</Tex>. Put both back to get the formula below.
                </>
              ),
            },
          ]}
        />
        <Formula
          tex={String.raw`P(\text{reach }N)=\begin{cases}\dfrac{i}{N}, & p=\tfrac12\\[2ex] \dfrac{1-(q/p)^{i}}{1-(q/p)^{N}}, & p\neq\tfrac12\end{cases}`}
          label="Chance of reaching the goal"
          where={[
            ["i", "money you start with"],
            ["N", "goal, where you stop as a winner"],
            ["q/p", "lose chance divided by win chance"],
          ]}
        >
          <strong>In words:</strong> fair coin: 20 ÷ 100 = 0.2. Unfair coin, say p = 1/3 in the tiny game: q/p = 2, so (1 − 2) ÷ (1 − 8) = 1/7. Ruin is 1
          minus the chance of reaching the goal.
        </Formula>
        <p>Press Simulate and check that the dots sit close to the curve.</p>
        <TheoryVsSim />
        <Callout kind="note" title="Going deeper: the shortcut with no recurrence">
          In a fair game, your expected (average) money never changes. Such a quantity is called a <strong>martingale</strong>. So the average money at the
          end is still i. The end is N with chance P, or 0. So N × P = i, and P = i/N. This step is valid here because the game ends in finite expected
          time and your money stays between 0 and N.
        </Callout>
      </Section>

      <Section id="duration" title="How long does it last?" eyebrow="Core">
        <p>
          Use the same trick. Write <Tex>{String.raw`D_i`}</Tex> for the average number of bets left when you hold $i. You make one bet, then you are at i +
          1 or i − 1.
        </p>
        <Formula
          tex={String.raw`D_i = 1 + pD_{i+1} + qD_{i-1},\qquad D_0 = D_N = 0`}
          label="One-step rule for the length"
          where={[
            [String.raw`D_i`, "average bets left from $i"],
            ["1", "the bet you make now"],
          ]}
        >
          <strong>In words:</strong> tiny game, from 1: D = 1 + half of 0 + half of the wait from 2. The wait from 2 equals D too. So D = 1 + D/2, and D =
          2 tosses.
        </Formula>
        <QuickCheck
          question="Fair game, goal $20. You start with $5. How many bets do you expect before the game ends?"
          options={["5", "20", "75", "100"]}
          answer={2}
          explanation={
            <>
              It is 5 × 15 = 75: your distance to $0 times your distance to the goal. It fits the rule, because{" "}
              <Tex>{String.raw`D_i = i(N-i)`}</Tex> solves <Tex>{String.raw`D_i = 1 + \tfrac12 D_{i+1} + \tfrac12 D_{i-1}`}</Tex> and is 0 at both ends.
            </>
          }
        />
        <Formula
          tex={String.raw`D_i = i(N-i)\ \ (p=\tfrac12),\qquad D_i = \frac{i}{q-p}-\frac{N}{q-p}\cdot\frac{1-(q/p)^i}{1-(q/p)^N}\ \ (p\ne\tfrac12)`}
          label="Average length of a game"
          where={[
            ["i", "money you start with"],
            ["N", "goal"],
            ["q-p", "average money lost per bet"],
          ]}
        >
          <strong>In words:</strong> fair: 1 × (3 − 1) = 2 tosses, as before. From $20 to $100: 20 × 80 = 1,600 bets. Unfair, p = 1/3 in the tiny game: 1 ×
          3 − 3 × 3 × 1/7 = 12/7 bets.
        </Formula>
        <p>A fair game lasts longest from the middle: N²/4 bets on average. Double the goal and that grows 4 times.</p>
        <Callout kind="pitfall" title="Average is not typical">
          A few very long games pull the average up. In the first figure, press Play 25 games and watch some wander much longer than the rest.
        </Callout>
      </Section>

      <Section id="casino" title="Playing against the casino" eyebrow="Advanced">
        <p>
          In a casino, you win a bet a bit less than half the time. A bet on red in American roulette wins 18 times in 38, about 47.4%. You have $50 and
          want $100. Is it better to bet small or big?
        </p>
        <p>Each bar is a stake size. Try the other presets too.</p>
        <CasinoEdge />
        <Trap
          title="“small bets are the safe way to double my money”"
          wrong="On roulette, bet $1 at a time and go slowly from $50 to $100."
          right="With $1 bets you win less than 1% of the time. One bet of $50 wins 47.4% of the time."
          why="The casino's small advantage, the house edge, acts on every bet. Fewer bets cost less. With p = 0.51 the edge is yours, and small bets are better."
        />
        <SubHeading>A casino that never runs out of money</SubHeading>
        <p>
          Now remove the goal. You play until you are broke. With a fair coin, i ÷ N shrinks to 0 as N grows. So ruin is certain. With p below 1/2, it is
          certain too.
        </p>
        <p>
          With p above 1/2, you may never go broke. Your ruin chance is <Tex>{String.raw`(q/p)^i`}</Tex>, so you play forever with chance{" "}
          <Tex>{String.raw`1-(q/p)^i`}</Tex>. Press Start and watch 1,000 fair players.
        </p>
        <RichOpponent />
        <Callout kind="note" title="Going deeper: everyone loses, yet the average holds">
          The expected money of a player stays at $i after any fixed number of bets. Still, each player is ruined sooner or later. More players sit at $0,
          while the few left hold more and more. The average time until ruin is infinite. A fair walk on a line always comes back to 0, but it can be very
          slow. This is called being <strong>recurrent</strong>.
        </Callout>
      </Section>

      <Section id="code" title="Check it in code" eyebrow="Practice">
        <p>
          This code computes the ruin chance twice: by the formula, and by playing 1,000 games. It prints i, N, the formula and the simulation.
        </p>
        <CodeBlock
          title="Simulate and compare with the formula"
          lang="python"
          code={`import random

def ruin_prob(i, N, p):
    q = 1 - p
    if abs(p - q) < 1e-12:          # fair coin
        return 1 - i / N
    r = q / p
    return 1 - (1 - r**i) / (1 - r**N)

def simulate(i, N, p, games=1000):
    ruined = 0
    for _ in range(games):
        w = i                       # money right now
        while 0 < w < N:
            w += 1 if random.random() < p else -1
        ruined += (w == 0)          # True counts as 1
    return ruined / games

random.seed(1)                      # same random numbers each run
for i, N, p in [(1, 3, 0.5), (20, 100, 0.5), (50, 100, 18/38)]:
    print(i, N, round(ruin_prob(i, N, p), 3), simulate(i, N, p))`}
          output={`1 3 0.667 0.682
20 100 0.8 0.805
50 100 0.995 0.995`}
        />
        <p>
          <strong>In words:</strong> <code>random.random()</code> is a number from 0 up to 1, below p with chance p. The formula says 0.667 for the tiny
          game and 0.8 for the big one. The simulations come close.
        </p>
      </Section>

      <Section id="variants" title="Follow-ups interviewers like" eyebrow="Advanced">
        <KeyIdeas
          items={[
            {
              title: "Bigger stakes",
              body: "Bet $b each time and count money in units of b: start i/b, goal N/b (when both are whole numbers). Fair coin: same chance, fewer bets. Odds against you: bigger bets are better.",
            },
            {
              title: "Only one wall",
              body: "There is a floor at 0 and no goal. With p = 1/2 or less, ruin is certain. With p above 1/2, the ruin chance is (q/p)^i.",
            },
            {
              title: "Two players with a and b dollars",
              body: "Set N = a + b. In a fair game, the first player wins everything with chance a/(a+b). More money means better odds.",
            },
            {
              title: "A bet can be a draw",
              body: "A draw changes no money, so it only delays the game. For the winning chance, use p/(p+q) and q/(p+q), where p and q are the win and loss chances.",
            },
            {
              title: "The whole spread of game lengths",
              body: "The one-step rule gives the average. For the chance of each length, use harder tools: the reflection principle (flipping paths) or generating functions (series that store the chances).",
            },
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Fair coin: chance of reaching N from i?", back: "i ÷ N: what you have ÷ what you want. Ruin is 1 − i/N." },
            { front: "Fair coin: average number of bets from i?", back: "i × (N − i): distance to broke × distance to the goal." },
            { front: "Unfair coin: chance of reaching N from i?", back: "(1 − (q/p)^i) ÷ (1 − (q/p)^N), with q = 1 − p." },
            { front: "Why can you write an equation for the chance from i?", back: "One bet takes you to i + 1 or i − 1, then the same puzzle starts again: P(i) = p·P(i+1) + q·P(i−1)." },
            { front: "Why bet big when the odds are against you?", back: "You pay the house edge on every bet. Fewer bets means the edge acts fewer times." },
            { front: "A fair coin means a 50-50 chance to reach the goal?", back: "No. It means the average money stays the same. From $20 to $100 you win only 20%." },
            { front: "Fair game against endless money: can you last forever?", back: "No. Ruin has chance 1, but the average time until ruin is infinite." },
            { front: "You have 1 coin, want 3, fair coin. Chance and average length?", back: "Chance 1/3. Average length 2 tosses." },
          ]}
        />
        <Connections
          items={[
            { href: "/puzzles/coin-flip-sequences", title: "Coin flip sequences", why: "The same trick: ask what one toss does." },
            { href: "/probability/markov-chains", title: "Markov chains", why: "Moving between states with no memory, with absorbing states." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Set up the rule", body: "Ask what one bet does: P_i = pP_{i+1} + qP_{i−1}, with P_0 = 0 and P_N = 1." },
            { title: "Fair game", body: "Reach N: i/N. Ruin: 1 − i/N. Average length: i(N − i). Average money stays the same." },
            { title: "Unfair game", body: "Reach N: (1 − (q/p)^i)/(1 − (q/p)^N). A tiny edge on each bet grows large over many bets." },
            { title: "Endless house", body: "Ruin is certain when p ≤ 1/2. When p > 1/2, the ruin chance is (q/p)^i." },
            { title: "Betting plan", body: "Odds against you: bet big, few times. Odds for you: bet small, many times." },
          ]}
        />
      </Section>

      <Section id="interview" title="Interview questions" eyebrow="Practice">
        <InterviewQuestions
          items={[
            {
              level: "Easy",
              q: "A fair coin game, you start with $3, target $10. What is the chance you reach $10?",
              a: (
                <>
                  <strong>In short:</strong> 30%. In a fair game the chance is i/N = 3/10. It works because your average money never changes.
                </>
              ),
            },
            {
              level: "Easy",
              q: "How would you talk through this problem out loud?",
              a: (
                <>
                  <strong>In short:</strong> name the chance from each amount, then ask what one bet does. State the two walls, 0 and N, and the win chance
                  p. Write P_i = pP_{"{i+1}"} + qP_{"{i−1}"}, with P_0 = 0 and P_N = 1. Solve it: a straight line if fair, powers of q/p if not. Then
                  check: the ends are right, and more money gives a better chance. As p gets close to 1/2, the unfair formula gets close to i/N.
                </>
              ),
            },
            {
              level: "Medium",
              q: "Why is the answer i/N for a fair game without solving the recurrence?",
              a: (
                <>
                  <strong>In short:</strong> a fair game does not change your average money. So the average at the end is still i. The end is N with chance
                  P, or 0, so N × P = i. Precisely: your money is a martingale and the stopping time has a finite average. So the optional stopping theorem
                  gives E[W_T] = i, where W_T is the money at the end.
                </>
              ),
            },
            {
              level: "Medium",
              q: "Roulette, p = 18/38. You have $50 and want $100. $1 bets or one $50 bet?",
              a: (
                <>
                  <strong>In short:</strong> one $50 bet. It wins with chance 18/38, about 47.4%. With $1 bets the chance is (1 − r^50)/(1 − r^100), with
                  r = 20/18. That is under 1%. When the odds are against you, make as few bets as you can.
                </>
              ),
            },
            {
              level: "Hard",
              q: "Fair game against an infinitely rich house: is ruin certain, and what is the expected time to ruin?",
              a: (
                <>
                  <strong>In short:</strong> yes, ruin is certain, but the expected time is infinite. Let N grow without limit: the ruin chance 1 − i/N goes
                  to 1. The average length i(N − i) grows without limit too. Many games end quickly, but a few last extremely long.
                </>
              ),
            },
            {
              level: "Hard",
              q: "Derive the expected duration of a fair game and explain its shape.",
              a: (
                <>
                  <strong>In short:</strong> it is i(N − i), an arch that is highest in the middle. The rule is D_i = 1 + ½D_{"{i+1}"} + ½D_{"{i−1}"},
                  with D_0 = D_N = 0. So the change from one step to the next drops by 2 each time. A curve like that is a downward parabola through both
                  ends. The top is N²/4, so time grows with the square of the distance, as in diffusion (slow spreading).
                </>
              ),
            },
          ]}
        />
      </Section>
    </>
  );
}
