import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DistributionEvolution, GamblersRuin, PageRankLab, WeatherChain } from "./widgets/markov-chains";

/** The two-kinds-of-day town: two circles and four arrows with their chances. */
function TwoDayTownPicture() {
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Two circles, sunny and rainy. Sunny stays sunny 80 percent and turns rainy 20 percent. Rainy turns sunny 40 percent and stays rainy 60 percent."
    >
      <path d="M58,58 C14,28 14,122 58,92" fill="none" stroke="#71717a" strokeWidth={4} />
      <polygon points="58,92 55,99 51,92" fill="#71717a" />
      <path d="M202,58 C246,28 246,122 202,92" fill="none" stroke="#71717a" strokeWidth={3} />
      <polygon points="202,92 205,99 209,92" fill="#71717a" />
      <path d="M100,55 Q130,30 160,55" fill="none" stroke="#4f46e5" strokeWidth={1.5} />
      <polygon points="160,55 151,53 157,47" fill="#4f46e5" />
      <path d="M160,95 Q130,120 100,95" fill="none" stroke="#4f46e5" strokeWidth={2} />
      <polygon points="100,95 109,97 103,103" fill="#4f46e5" />
      <circle cx={80} cy={75} r={28} fill="#fde68a" />
      <circle cx={180} cy={75} r={28} fill="#bfdbfe" />
      <text x={80} y={79} fontSize={12} textAnchor="middle" fill="#18181b">
        sunny
      </text>
      <text x={180} y={79} fontSize={12} textAnchor="middle" fill="#18181b">
        rainy
      </text>
      <text x={130} y={36} fontSize={11} textAnchor="middle" fill="#3730a3">
        20%
      </text>
      <text x={130} y={123} fontSize={11} textAnchor="middle" fill="#3730a3">
        40%
      </text>
      <text x={13} y={79} fontSize={11} textAnchor="middle" fill="#18181b">
        80%
      </text>
      <text x={247} y={79} fontSize={11} textAnchor="middle" fill="#18181b">
        60%
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          In your town a day is either sunny or rainy. Today is sunny. What is the chance of sun tomorrow? And on a day far in the future, does today
          still matter?
        </p>
        <p>
          A <strong>Markov chain</strong> is a way to answer this. Something jumps from one situation to another, and luck picks each jump. The chances
          for the next jump depend only on where you are now.
        </p>
      </Lead>

      <BigIdea
        hook="To guess the next step, look only at where you are now. After many steps, where you started often stops mattering."
        because="Every step mixes the chances from different starts a little more. In this town the two starts end up giving the same answer."
      >
        <TwoDayTownPicture />
      </BigIdea>

      <Section id="by-hand" title="A town with two kinds of day" eyebrow="Start here">
        <p>Here is how the weather moves in this town:</p>
        <CompareTable
          head={["Today", "Sun next", "Rain next"]}
          rows={[
            ["Sunny", "80%", "20%"],
            ["Rainy", "40%", "60%"],
          ]}
        />
        <p>
          Today is sunny, so tomorrow is sunny with chance <strong>80%</strong>. For the day after, split by what tomorrow turns out to be:
        </p>
        <ul>
          <li>Tomorrow sunny (80%), then sun again (80%): 0.8 × 80% = 64%.</li>
          <li>Tomorrow rainy (20%), then sun (40%): 0.2 × 40% = 8%.</li>
        </ul>
        <p>
          Add the two ways: 64% + 8% = <strong>72%</strong>. Repeat the same step and you get 68.8%, then 67.5%, 67.0% and 66.8%.
        </p>
        <QuickCheck
          kind="predict"
          question="Your friend starts from a rainy day. After many days, whose chance of sun is higher?"
          options={["Yours", "Your friend's", "Both the same", "Nobody can say"]}
          answer={2}
          explanation="Both the same. Your chance slides down and your friend's climbs up. Both head to 2/3, about 66.7%. The table below shows it."
        />
        <CompareTable
          head={["Days later", "You (sunny)", "Friend (rainy)"]}
          rows={[
            ["1", "80%", "40%"],
            ["2", "72%", "56%"],
            ["3", "68.8%", "62.4%"],
            ["4", "67.5%", "65.0%"],
            ["5", "67.0%", "66.0%"],
            ["6", "66.8%", "66.4%"],
          ]}
          caption="Each number is the chance of sun on that day."
        />
        <p>
          Why stop at 2/3? Take 30 days: 20 sunny and 10 rainy. The next days give 20 × 0.8 + 10 × 0.4 = 16 + 4 = <strong>20 sunny</strong> days. So a
          2 to 1 mix stays a 2 to 1 mix.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Sunny or rainy", "state", "i, j"],
            ["80%, 20%, 40%, 60%", "transition probability", "Pᵢⱼ"],
            ["The table of those four", "transition matrix", "P"],
            ["Only today matters", "Markov property", "—"],
            ["The mix 2/3 sunny, 1/3 rainy", "stationary distribution", "π (say “pi”)"],
          ]}
        />
      </Section>

      <Section id="basics" title="States, transitions and the Markov property" eyebrow="Basics">
        <p>
          A <strong>state</strong> is one situation you can be in. A <strong>matrix</strong> is a table of numbers. The{" "}
          <strong>transition matrix</strong> <Tex>P</Tex> lists the chance of every jump: <Tex>{String.raw`P_{ij} = \Pr(X_{t+1}=j \mid X_t=i)`}</Tex>.
        </p>
        <p>
          Read it as “the chance that the next state is j, given that the state is i now”. Each row adds up to 1, so the matrix is called{" "}
          <strong>row-stochastic</strong>. The <strong>Markov property</strong> says: once you know today, older days add nothing.
        </p>
        <Formula
          tex={String.raw`\Pr(X_{t+1}=j \mid X_t=i, X_{t-1}, \dots, X_0) = \Pr(X_{t+1}=j \mid X_t=i) = P_{ij}`}
          where={[
            [String.raw`\Pr`, "“the chance of”"],
            [String.raw`X_t`, "the state on day t. X₀ is the first day"],
            [String.raw`\mid`, "“given that”: look only at cases where this happened"],
            [String.raw`i,\ j`, "the state now and the next state"],
            [String.raw`P_{ij}`, "the chance of going from i to j"],
          ]}
        >
          <strong>In words:</strong> today is sunny, so tomorrow is sunny with chance 80%. It does not matter whether last week was wet or dry.
        </Formula>
        <p>
          The figure below has its own town, with three kinds of weather and its own numbers. Press <strong>Play</strong> and watch the orange dot. You
          can drag any number in the table. See how the share of days in each state settles down.
        </p>
        <WeatherChain />
        <Trap
          title="“memoryless means the days have nothing to do with each other”"
          wrong="Only the present counts, so today tells you nothing about tomorrow."
          right="Today matters a lot: sun tomorrow is 80% after sun and 40% after rain. What adds nothing is yesterday, once you know today."
          why="If the past two days matter, make the pair of days your state. Many processes become Markov when you widen the state like this."
        />
        <QuickCheck
          question={
            <>
              A chain has <Tex>{String.raw`P(\text{rain tomorrow}\mid\text{rain today})=0.4`}</Tex>. It rained today. What fact about last week changes
              that chance?
            </>
          }
          options={["A wet week raises it", "A dry week lowers it", "None at all", "It depends on how long the dry spell was"]}
          answer={2}
          explanation="This is the Markov property. Once you know today's state, older days don't count. The answer is still the Rainy row of P."
        />
      </Section>

      <Section id="distribution" title="Where are you after many steps?" eyebrow="Long run">
        <p>
          List the chance of each state on day t. That list is the <strong>distribution</strong>, written <Tex>{String.raw`\pi_t`}</Tex>. For
          tomorrow in our town it is (80% sunny, 20% rainy).
        </p>
        <p>
          One step means: multiply the list by the table. You did this for the day after tomorrow. Doing it t times is the same as using P multiplied by itself t times,
          written <Tex>{String.raw`P^t`}</Tex>.
        </p>
        <Formula
          tex={String.raw`\pi_{t+1} = \pi_t P \quad\Longrightarrow\quad \pi_t = \pi_0 P^{t}`}
          where={[
            [String.raw`\pi_t`, "the list of chances on day t (say “pi t”)"],
            [String.raw`\pi_0`, "the list on the first day. Sunny today is (1, 0)"],
            [String.raw`P`, "the transition matrix"],
            [String.raw`P^{t}`, "P used t times in a row"],
            [String.raw`\Longrightarrow`, "“so”"],
          ]}
        >
          <strong>In words:</strong> new sun = 0.8 × 80% + 0.2 × 40% = 72%. New rain = 0.8 × 20% + 0.2 × 60% = 28%.
        </Formula>
        <p>
          A mix that one more step leaves unchanged is a <strong>stationary distribution</strong>, written <Tex>{String.raw`\pi`}</Tex>. In our town it
          is (2/3, 1/3).
        </p>
        <Formula
          tex={String.raw`\pi P = \pi, \qquad \sum_i \pi_i = 1 \qquad\Longleftrightarrow\qquad (P^{\top}-I)\,\pi^{\top}=0`}
          where={[
            [String.raw`\pi`, "the long-run chances, written as a row"],
            [String.raw`\sum_i \pi_i`, "add up the chances of all states (Σ is “sigma”)"],
            [String.raw`\Longleftrightarrow`, "“says the same as”"],
            [String.raw`P^{\top}`, "P with rows turned into columns (the “transpose”)"],
            [String.raw`I`, "the identity matrix, which changes nothing"],
          ]}
        >
          <strong>In words:</strong> one step gives back the same mix. For sun: 2/3 × 0.8 + 1/3 × 0.4 = 2/3. And 2/3 + 1/3 = 1.
        </Formula>
        <Callout kind="note" title="Going deeper: the eigenvector name">
          <p>
            An <strong>eigenvector</strong> is a list that a matrix only stretches. The stretch factor is its <strong>eigenvalue</strong>. So π is a
            left eigenvector of P with eigenvalue 1, scaled to add up to 1. “Left” means π stands to the left of P. The transpose form is there because
            software usually finds right eigenvectors.
          </p>
        </Callout>
        <p>
          For the three-state weather figure above, <Tex>{String.raw`\pi = (6/13,\;4/13,\;3/13)\approx(0.462,\,0.308,\,0.231)`}</Tex>. That is where
          the shares of days end up.
        </p>
        <p>
          Below, press Play and watch the bars move to the black lines. Then switch to the other chains and see which ones fail to settle.
        </p>
        <DistributionEvolution />
        <SubHeading>When does the mix settle down?</SubHeading>
        <p>
          Three things can stop it. A <strong>return time</strong> is how many steps it takes to get back to a state. The <strong>gcd</strong> is the
          biggest whole number that divides all those times.
        </p>
        <CompareTable
          head={["Property", "Meaning", "What can go wrong without it"]}
          rows={[
            [
              <strong key="a">Irreducible</strong>,
              "Every state can reach every other state",
              "There can be several stationary mixes, so the end depends on the start (Reducible preset)",
            ],
            [
              <strong key="b">Aperiodic</strong>,
              <>No fixed beat: the gcd of return times is 1. In an irreducible chain, one state that can stay put is enough</>,
              "The mix can go back and forth for ever (Periodic preset)",
            ],
            [
              <strong key="c">Finite state space</strong>,
              "A limited number of states",
              "You can drift away for ever. A random walk on the whole numbers has no π",
            ],
          ]}
        />
        <p>
          A chain with all three is called <strong>ergodic</strong>. It has exactly one π, and <Tex>{String.raw`\pi_t \to \pi`}</Tex> from any start.
          The arrow means “gets closer and closer to”.
        </p>
        <p>
          How fast? In our town your gap to 2/3 was 13.3 points after 1 day and 5.3 points after 2. Each day it shrinks to 0.4 of what it was. That 0.4 is
          the second eigenvalue, <Tex>{String.raw`\lambda_2`}</Tex> (“lambda two”).
        </p>
        <Callout kind="note" title="Going deeper: the speed, and periodic chains">
          <p>
            In general the gap shrinks roughly like <Tex>{String.raw`\|\pi_t-\pi\| \sim |\lambda_2|^{t}`}</Tex>. Here <Tex>{String.raw`\lambda_2`}</Tex>{" "}
            is the second-largest eigenvalue by size, and the bars <Tex>{String.raw`|\;|`}</Tex> mean “size, ignoring the sign”. The Sticky preset has{" "}
            <Tex>{String.raw`|\lambda_2|=0.95`}</Tex>, so it forgets its start slowly. People say it “mixes” slowly.
          </p>
          <p>
            A periodic chain has another eigenvalue of size 1 (it is −1 when the beat is 2). So <Tex>{String.raw`|\lambda_2| = 1`}</Tex> and the gap
            need not shrink. Still, if the chain is finite and irreducible, the share of time in each state approaches π.
          </p>
        </Callout>
        <QuickCheck
          question="A two-state chain always swaps state: P = [[0,1],[1,0]]. What is true?"
          options={[
            "No stationary distribution exists",
            "π = (½, ½) is stationary, but starting in one state the mix never settles there",
            "It converges to π = (½, ½) from any start",
            "It is reducible",
          ]}
          answer={1}
          explanation="One step turns (½, ½) into (½, ½), so it is stationary. Both states reach each other, so it is the only one. But the chain has a beat of 2. Start in state 1 and the mix flips between (1,0) and (0,1) for ever."
        />
      </Section>

      <Section id="pagerank" title="PageRank: a surfer on the web" eyebrow="Application">
        <p>
          Picture someone clicking around the web without a plan. Pages they visit often are probably important. <strong>PageRank</strong> scores each
          page by the long-run share of time spent there. That is a stationary distribution.
        </p>
        <p>
          The surfer follows a random link on the page with chance d, called the <strong>damping</strong>. Otherwise they jump to any page at random.
          This jump is called <strong>teleporting</strong>.
        </p>
        <p>
          When d is below 1, every page can be reached from every page in one step. So the chain is irreducible and aperiodic, and π is unique.
        </p>
        <Formula
          tex={String.raw`G = d\,M + \frac{1-d}{N}\,\mathbf{1}\mathbf{1}^{\top}, \qquad r = rG`}
          where={[
            [String.raw`G`, "the surfer's full transition matrix"],
            [String.raw`d`, "damping, typically 0.85"],
            [String.raw`M`, "link matrix: each page splits its chance equally over its links"],
            [String.raw`N`, "the number of pages"],
            [String.raw`\mathbf{1}\mathbf{1}^{\top}`, "an N by N table filled with 1s"],
            [String.raw`r`, "the list of page ranks, which adds up to 1"],
          ]}
        >
          <strong>In words:</strong> take 5 pages and d = 0.85. Every page gets at least 0.15 ÷ 5 = 0.03 chance. From a page with two links, each linked page
          gets chance 0.85 ÷ 2 + 0.03 = 0.455. A page with no links (a “dangling” page) sends the surfer anywhere.
        </Formula>
        <p>
          To find r, start with equal ranks and apply <Tex>{String.raw`r \leftarrow rG`}</Tex> again and again. The arrow means “replace r with”. This is
          called <strong>power iteration</strong>. The gap to the answer shrinks by a factor of d or better each step. Huge webs never need a matrix
          inverse.
        </p>
        <p>In the figure, press Iterate. Then click one page and another to add or remove a link.</p>
        <PageRankLab />
        <Callout kind="tip" title="Try this">
          Remove every link into one page. If every page still has a link out, its rank falls to the floor (1 − d)/N. Then lower d
          toward 0.5. The ranks become more equal and settle faster, because there is more jumping.
        </Callout>
      </Section>

      <Section id="absorbing" title="Traps you never leave, and how long until you hit one" eyebrow="Advanced">
        <p>
          Some states are one-way doors. Once you go broke in a betting game, you stay broke. Such a state is an <strong>absorbing state</strong>: it
          has <Tex>{String.raw`P_{ii}=1`}</Tex>. The other states, which you leave for good sooner or later, are <strong>transient</strong>.
        </p>
        <p>
          If there is a limited number of states and each can reach a trap, you end up stuck with chance 1. List the transient states first. Then cut P
          into four blocks.
        </p>
        <Formula
          tex={String.raw`P=\begin{pmatrix} Q & R \\ 0 & I \end{pmatrix}, \qquad F=(I-Q)^{-1}, \qquad \mathbb{E}[\text{steps to absorption}]=F\mathbf{1}, \qquad B = FR`}
          where={[
            [String.raw`Q`, "jumps from transient states to transient states"],
            [String.raw`R`, "jumps from transient states into the traps"],
            [String.raw`0,\ I`, "a block of zeros, and the identity: a trap keeps you"],
            [String.raw`(\;)^{-1}`, "the inverse: the matrix that undoes it"],
            [String.raw`F_{ij}`, "average number of visits to j, starting from i (fundamental matrix)"],
            [String.raw`\mathbb{E}`, "the average over very many tries"],
            [String.raw`\mathbf{1}`, "a column of 1s, so F1 adds up each row"],
            [String.raw`B_{ik}`, "chance of ending in trap k, starting from i"],
          ]}
        >
          <strong>In words:</strong> bet $1 on a fair coin until you have $0 or $4. From $1 you visit $1, $2 and $3 on average 1.5, 1 and 0.5 times.
          That is 3 bets in all.
        </Formula>
        <p>
          This game is called the <strong>gambler&apos;s ruin</strong>: you bet 1 at a time until you reach a target N or lose everything. With a fair
          coin and a start of i, you reach N with chance i/N. The average number of bets is <Tex>{String.raw`i(N-i)`}</Tex>.
        </p>
        <p>In the figure, change the chance p of winning a bet. Compare the exact answer with many simulated games.</p>
        <GamblersRuin />
        <QuickCheck
          question="A fair game: you start with $3 and stop at $10 or $0. What is the chance of reaching $10, and the average number of bets?"
          options={["30% and 21 bets", "30% and 30 bets", "70% and 21 bets", "50% and 21 bets"]}
          answer={0}
          explanation="The chance is i/N = 3/10 = 30%. The average number of bets is i(N − i) = 3 × 7 = 21."
        />
      </Section>

      <Section id="detailed-balance" title="Detailed balance and code" eyebrow="Going further">
        <p>
          Think of two towns. If as many people move from the first to the second as move back, both sizes stay the same. A chain has{" "}
          <strong>detailed balance</strong> when this holds for every pair of states. Such a chain is called <strong>reversible</strong>.
        </p>
        <Formula
          tex={String.raw`\pi_i P_{ij} = \pi_j P_{ji} \quad \text{for all } i,j`}
          where={[
            [String.raw`\pi_i,\ \pi_j`, "the long-run share of time in states i and j"],
            [String.raw`P_{ij},\ P_{ji}`, "the chance of the jump there, and of the jump back"],
          ]}
        >
          <strong>In words:</strong> in our town, sun to rain is 2/3 × 0.2 = 2/15 of all days in the long run. Rain to sun is 1/3 × 0.4 = 2/15. They match.
        </Formula>
        <p>
          Add both sides over all i and you get <Tex>{String.raw`\pi P=\pi`}</Tex>. So detailed balance proves that π is stationary. The reverse is not
          true: a stationary π can lack this balance.
        </p>
        <Callout kind="note" title="Going deeper: where it is used">
          <p>
            <strong>MCMC</strong> (Markov chain Monte Carlo) draws samples from a hard distribution by building a chain whose π is that distribution.
            One method, <strong>Metropolis-Hastings</strong>, proposes a jump and then accepts or rejects it. Its acceptance rule is chosen so that
            detailed balance holds for the target.
          </p>
        </Callout>
        <p>
          The code finds π for our town and for the three-state weather. Then it solves the betting game with a target of 4.
        </p>
        <CodeBlock
          lang="python"
          title="Stationary distribution and expected absorption time"
          code={`import numpy as np

# Our town: sunny, rainy
T = np.array([[0.8, 0.2],
              [0.4, 0.6]])
day = np.array([1.0, 0.0])                 # today is sunny
day = day @ T @ T                          # two days later
print(day)                                 # 72% sun

# The three-state weather from the first figure
P = np.array([[0.7, 0.2, 0.1],
              [0.3, 0.4, 0.3],
              [0.2, 0.4, 0.4]])

# 1) Left eigenvector of P for eigenvalue 1 == right eigenvector of P.T
for M in (T, P):
    w, v = np.linalg.eig(M.T)
    pi = np.real(v[:, np.argmin(np.abs(w - 1))])
    pi /= pi.sum()
    print(pi)
print(np.linalg.matrix_power(P, 50)[0])    # every row of P^t tends to pi

# 2) Absorbing chain: fair gambler's ruin, target N=4, transient states 1,2,3
Q = np.array([[0, .5, 0], [.5, 0, .5], [0, .5, 0]])
F = np.linalg.inv(np.eye(3) - Q)           # fundamental matrix
print(F.sum(axis=1))                       # i * (N - i)`}
          output={"[0.72 0.28]\n[0.66666667 0.33333333]\n[0.46153846 0.30769231 0.23076923]\n[0.46153846 0.30769231 0.23076923]\n[3. 4. 3.]"}
        />
        <Trap
          title="“np.linalg.eig(P) gives me π”"
          wrong="Run eig on P and take the vector for eigenvalue 1. For our town it has two equal entries, so π = (½, ½)."
          right="Run eig on P.T, the transpose. Then divide by the sum. You get π = (2/3, 1/3)."
          why="eig finds column vectors v with Mv = λv. Here π is a row with πP = π. Some books and code use columns instead, so say which one you use."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What does the Markov property say?", back: "Once you know the state now, the older history adds nothing about the next step." },
            { front: "How do you get the chances after t steps?", back: "π_t = π₀ Pᵗ: multiply the starting row by the transition matrix t times." },
            { front: "Which equations give the stationary distribution?", back: "πP = π, and the entries of π add up to 1." },
            { front: "Why can two different starts end with the same chances?", back: "In an ergodic chain each step shrinks the difference. In the town it shrinks to 0.4 of itself each day." },
            { front: "Why does PageRank add random jumps?", back: "With d below 1, every page can reach every page. So there is one answer, and repeating the step finds it." },
            { front: "“A stationary π exists, so the chain settles there.” True?", back: "No. A chain that always swaps two states has π = (½, ½), but from one state it flips for ever." },
            { front: "“Memoryless means tomorrow ignores today.” True?", back: "No. Tomorrow depends on today. It is the days before today that add nothing." },
            { front: "Sun after sun 80%, after rain 40%. Today sunny. Sun in 2 days?", back: "0.8 × 0.8 + 0.2 × 0.4 = 0.64 + 0.08 = 72%." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/conditional-probability", title: "Conditional probability", why: "Every number in the table is a chance given today's state." },
            { href: "/linear-algebra/matrix-multiplication", title: "Matrix multiplication", why: "One step of the chain is one multiplication by P." },
            { href: "/linear-algebra/eigenvalues-eigenvectors", title: "Eigenvalues and eigenvectors", why: "π is the eigenvector for eigenvalue 1, and λ₂ sets the speed." },
            { href: "/probability/lln-clt", title: "Law of large numbers", why: "The same kind of settling down, for averages of many random draws." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Markov property", body: "Only the present matters for the next step. Each row of P adds to 1, and π_t = π_0 P^t." },
            { title: "Stationary distribution", body: "Solve πP = π with Σπ = 1. It is the left eigenvector for eigenvalue 1. A finite irreducible chain has exactly one." },
            { title: "When it settles", body: "Finite + irreducible + aperiodic gives π_t → π from any start, at a speed set by |λ₂|. A beat can stop it. Separate groups give several π." },
            { title: "Absorbing chains", body: "F = (I − Q)⁻¹ gives average visits, F·1 the average time until stuck, and FR the chance of each trap." },
            { title: "Detailed balance", body: "π_i P_ij = π_j P_ji implies πP = π. MCMC samplers use it to aim at a chosen distribution." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the Markov property, and what is a transition matrix?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the next state depends only on the current one, and a table lists those chances.
                </p>
                <p>
                  In symbols, <Tex>{String.raw`P(X_{t+1} \mid X_t, \dots, X_0) = P(X_{t+1} \mid X_t)`}</Tex>. The transition matrix stores{" "}
                  <Tex>{String.raw`P_{ij} = P(\text{next}=j \mid \text{now}=i)`}</Tex>. Every row is a probability distribution, so it adds to 1.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How do you compute the distribution after t steps?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> multiply the starting chances by the table, t times.
                </p>
                <p>
                  <Tex>{String.raw`\pi_t = \pi_0 P^t`}</Tex>. The entry (i, j) of <Tex>{String.raw`P^t`}</Tex> is the chance of going from i to j in
                  exactly t steps. The rule behind this is called Chapman-Kolmogorov: add over every possible state in between.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you find the stationary distribution, and when is it unique?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> find the mix that one step leaves unchanged.
                </p>
                <p>
                  Solve <Tex>{String.raw`\pi P = \pi`}</Tex> with <Tex>{String.raw`\sum \pi_i = 1`}</Tex>. You can take the eigenvector of the transpose
                  of P for eigenvalue 1. Or replace one equation of <Tex>{String.raw`(P^{\top} - I)\pi^{\top} = 0`}</Tex> by the sum-to-1 rule.
                </p>
                <p>With finitely many states, an irreducible chain has a unique π. If it is also aperiodic, the distribution converges to it.</p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Give a chain that has a stationary distribution but whose distribution does not converge to it.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> two states that always swap.
                </p>
                <p>
                  π = (½, ½) satisfies πP = π. But from state 1 the distribution goes (1,0), (0,1), and so on for ever. This chain is periodic, with an
                  eigenvalue −1 of size 1. The share of time in each state still converges to π (the ergodic theorem).
                </p>
                <p>A reducible chain is the other failure: the limit depends on the start.</p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does PageRank use a damping factor / teleportation?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> random jumps stop the surfer from getting stuck, so there is one clear ranking.
                </p>
                <p>
                  The raw web has dangling pages (no out-links) and closed clusters. Then the chain is not irreducible, and π may be non-unique or pile
                  up in traps. With teleporting (chance 1 − d, where d is below 1) every transition chance is positive. So the chain is irreducible and
                  aperiodic, π is unique, and power iteration converges at rate d per step or faster.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A fair gambler starts with $i and plays until reaching $N or $0. Find the win probability and the expected number of bets.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the win chance is i/N and the average number of bets is i(N − i).
                </p>
                <p>
                  Let <Tex>{String.raw`h_i`}</Tex> be the chance of reaching N from i. Look at the first bet:{" "}
                  <Tex>{String.raw`h_i = \tfrac12 h_{i+1} + \tfrac12 h_{i-1}`}</Tex>, with <Tex>{String.raw`h_0 = 0`}</Tex> and{" "}
                  <Tex>{String.raw`h_N = 1`}</Tex>. So h rises in equal steps: <Tex>{String.raw`h_i = i/N`}</Tex>.
                </p>
                <p>
                  For the number of bets, <Tex>{String.raw`t_i = 1 + \tfrac12 t_{i+1} + \tfrac12 t_{i-1}`}</Tex> with{" "}
                  <Tex>{String.raw`t_0 = t_N = 0`}</Tex>. The solution is <Tex>{String.raw`t_i = i(N-i)`}</Tex>. In matrix form,{" "}
                  <Tex>{String.raw`t = (I-Q)^{-1}\mathbf{1}`}</Tex>.
                </p>
                <p>
                  For a biased coin with win chance p, loss chance q and <Tex>{String.raw`r = q/p \neq 1`}</Tex>:{" "}
                  <Tex>{String.raw`h_i = (1-r^i)/(1-r^N)`}</Tex>.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
