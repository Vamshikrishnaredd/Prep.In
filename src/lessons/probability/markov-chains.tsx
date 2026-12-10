import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DistributionEvolution, GamblersRuin, PageRankLab, WeatherChain } from "./widgets/markov-chains";

export default function Lesson() {
  return (
    <>
      <Lead>
        A Markov chain is a random process that hops between states where the next hop depends only on where you are now, not how you got there. That
        one assumption turns questions about the long-run future into linear algebra: a matrix, its powers, and its eigenvector for eigenvalue 1.
      </Lead>

      <Section id="basics" title="States, transitions and the Markov property" eyebrow="Basics">
        <p>
          Pick a set of states and a <strong>transition matrix</strong> <Tex>P</Tex> where <Tex>{String.raw`P_{ij} = \Pr(X_{t+1}=j \mid X_t=i)`}</Tex>. Each
          row is a probability distribution, so rows sum to 1 (a <em>row-stochastic</em> matrix). The <strong>Markov property</strong> says the history adds
          nothing once the present is known:
        </p>
        <Formula tex={String.raw`\Pr(X_{t+1}=j \mid X_t=i, X_{t-1}, \dots, X_0) = \Pr(X_{t+1}=j \mid X_t=i) = P_{ij}`} />
        <p>
          Play with the weather chain below. Drag any weight in the matrix: the rows renormalize on their own. Watch the token follow the rows, and watch
          the share of time in each state settle onto a fixed set of values.
        </p>
        <WeatherChain />
        <Callout kind="intuition" title="Memoryless does not mean independent">
          Tomorrow depends strongly on today. What the Markov property removes is the dependence on <em>yesterday given today</em>. Many non-Markov
          processes become Markov if you widen the state (for example, use the last two days as the state).
        </Callout>
        <QuickCheck
          question={
            <>
              A chain has <Tex>{String.raw`P(\text{rain tomorrow}\mid\text{rain today})=0.4`}</Tex>. Given it rained today, what extra information about
              last week changes that probability?
            </>
          }
          options={["It raises it if last week was wet", "It lowers it if last week was dry", "None at all", "It depends on how long the dry spell was"]}
          answer={2}
          explanation="By the Markov property, once today's state is known the earlier history is irrelevant: the answer is still the Rainy row of P."
        />
      </Section>

      <Section id="distribution" title="Distributions over time and the stationary distribution" eyebrow="Long run">
        <p>
          Instead of one token, track the whole distribution as a row vector <Tex>{String.raw`\pi_t`}</Tex>. One step is a vector-matrix product, so t steps
          are a matrix power:
        </p>
        <Formula tex={String.raw`\pi_{t+1} = \pi_t P \quad\Longrightarrow\quad \pi_t = \pi_0 P^{t}`} />
        <p>
          A <strong>stationary distribution</strong> is a fixed point: it does not change when you apply one more step. It is a <em>left</em> eigenvector of
          P with eigenvalue 1, normalized to sum to 1.
        </p>
        <Formula
          tex={String.raw`\pi P = \pi, \qquad \sum_i \pi_i = 1 \qquad\Longleftrightarrow\qquad (P^{\top}-I)\,\pi^{\top}=0`}
          where={[
            [String.raw`\pi`, "row vector of long-run state probabilities"],
            [String.raw`P^{\top}`, "transpose, because eigenvectors are usually right eigenvectors"],
          ]}
        />
        <p>
          For the weather chain this solves to <Tex>{String.raw`\pi = (6/13,\;4/13,\;3/13)\approx(0.462,\,0.308,\,0.231)`}</Tex>, which is exactly where the
          token&apos;s time shares in the figure above end up. Now watch the whole distribution flow there, then break it with chains that violate the
          conditions below.
        </p>
        <DistributionEvolution />
        <SubHeading>When does the distribution converge?</SubHeading>
        <CompareTable
          head={["Property", "Meaning", "What fails if you lack it"]}
          rows={[
            [<strong key="a">Irreducible</strong>, "Every state can reach every other state", "Several stationary distributions; the limit depends on the start (Reducible preset)"],
            [<strong key="b">Aperiodic</strong>, <>The gcd of return times is 1 (a self-loop is enough)</>, "The distribution oscillates and never settles (Periodic preset)"],
            [<strong key="c">Finite state space</strong>, "Finitely many states", "Chains can drift off to infinity (a random walk on the integers has no π)"],
          ]}
        />
        <p>
          A finite, irreducible, aperiodic chain is <strong>ergodic</strong>: it has a unique π, and <Tex>{String.raw`\pi_t \to \pi`}</Tex> from any start.
          The speed is set by the second-largest eigenvalue modulus, <Tex>{String.raw`\|\pi_t-\pi\| \sim |\lambda_2|^{t}`}</Tex>: the Sticky preset has{" "}
          <Tex>{String.raw`|\lambda_2|=0.95`}</Tex> and mixes slowly. A periodic chain has an eigenvalue at −1, so |λ₂| = 1 and nothing converges, although
          time averages still approach π.
        </p>
        <QuickCheck
          question="A two-state chain always swaps state: P = [[0,1],[1,0]]. What is true?"
          options={[
            "No stationary distribution exists",
            "π = (½, ½) is stationary but the distribution never converges to it from a point start",
            "It converges to π = (½, ½) from any start",
            "It is reducible",
          ]}
          answer={1}
          explanation="(½, ½) satisfies πP = π, and the chain is irreducible, so it is the unique π. But the chain has period 2 (eigenvalue −1), so starting at state 1 the distribution flips between (1,0) and (0,1) forever."
        />
      </Section>

      <Section id="pagerank" title="PageRank: a surfer on the web" eyebrow="Application">
        <p>
          PageRank is a stationary distribution. Model a surfer who follows a random out-link with probability d and teleports to a uniformly random page
          otherwise. The teleport makes the chain irreducible and aperiodic (every entry of G is positive), so a unique π exists. You never invert a
          matrix at web scale; you just <strong>power-iterate</strong> <Tex>{String.raw`r \leftarrow rG`}</Tex>, and the error shrinks by about d each step.
        </p>
        <Formula
          tex={String.raw`G = d\,M + \frac{1-d}{N}\,\mathbf{1}\mathbf{1}^{\top}, \qquad r = rG`}
          where={[
            [String.raw`M`, "link matrix: row i spreads 1/outdegree over its links (dangling pages jump anywhere)"],
            [String.raw`d`, "damping, typically 0.85"],
          ]}
        />
        <PageRankLab />
        <Callout kind="tip" title="Try this">
          Remove all links into one page and watch its rank fall to the teleport floor (1 − d)/N. Then lower d toward 0.5: ranks flatten toward uniform and
          convergence is faster, because teleporting mixes the chain.
        </Callout>
      </Section>

      <Section id="absorbing" title="Absorbing chains and expected time" eyebrow="Advanced">
        <p>
          An <strong>absorbing state</strong> has <Tex>{String.raw`P_{ii}=1`}</Tex>. If every state can reach one, the chain eventually gets stuck. Order the
          states so that the transient ones come first and write
        </p>
        <Formula
          tex={String.raw`P=\begin{pmatrix} Q & R \\ 0 & I \end{pmatrix}, \qquad F=(I-Q)^{-1}, \qquad \mathbb{E}[\text{steps to absorption}]=F\mathbf{1}, \qquad B = FR`}
          where={[
            [String.raw`Q`, "transitions among transient states"],
            [String.raw`F_{ij}`, "expected visits to j starting from i (fundamental matrix)"],
            [String.raw`B_{ik}`, "probability of ending in absorbing state k from i"],
          ]}
        />
        <p>
          The gambler&apos;s ruin is the classic example. With a fair coin, a target of N and a start of i, you reach N with probability i/N and the expected
          number of bets is <Tex>{String.raw`i(N-i)`}</Tex>. Change p and compare the exact answer (one linear solve) with simulation.
        </p>
        <GamblersRuin />
        <QuickCheck
          question="Fair gambler's ruin with target $10 starting from $3. What is the probability of reaching $10, and the expected number of bets?"
          options={["30% and 21 bets", "30% and 30 bets", "70% and 21 bets", "50% and 21 bets"]}
          answer={0}
          explanation="P = i/N = 3/10 = 30%. Expected duration is i(N − i) = 3 × 7 = 21 bets."
        />
      </Section>

      <Section id="detailed-balance" title="Detailed balance and code" eyebrow="Going further">
        <p>
          A distribution π satisfies <strong>detailed balance</strong> (the chain is <em>reversible</em>) if the flow from i to j equals the flow back:
        </p>
        <Formula tex={String.raw`\pi_i P_{ij} = \pi_j P_{ji} \quad \text{for all } i,j`} />
        <p>
          Summing over i gives <Tex>{String.raw`\pi P=\pi`}</Tex>, so detailed balance is a sufficient (not necessary) check for stationarity. It is the
          design principle behind MCMC: the Metropolis-Hastings acceptance rule is chosen precisely so that detailed balance holds for the target
          distribution.
        </p>
        <CodeBlock
          lang="python"
          title="Stationary distribution and expected absorption time"
          code={`import numpy as np

P = np.array([[0.7, 0.2, 0.1],
              [0.3, 0.4, 0.3],
              [0.2, 0.4, 0.4]])

# 1) Left eigenvector of P for eigenvalue 1 == right eigenvector of P.T
w, v = np.linalg.eig(P.T)
pi = np.real(v[:, np.argmin(np.abs(w - 1))])
pi /= pi.sum()
print(pi)                                  # [0.4615 0.3077 0.2308]
print(np.linalg.matrix_power(P, 50)[0])    # same: every row of P^t converges to pi

# 2) Absorbing chain: fair gambler's ruin, target N=4, transient states 1,2,3
Q = np.array([[0, .5, 0], [.5, 0, .5], [0, .5, 0]])
F = np.linalg.inv(np.eye(3) - Q)           # fundamental matrix
print(F.sum(axis=1))                       # [3. 4. 3.] = i * (N - i)`}
          output={"[0.46153846 0.30769231 0.23076923]\n[0.46153846 0.30769231 0.23076923]\n[3. 4. 3.]"}
        />
        <Callout kind="pitfall" title="Row versus column conventions">
          Most probability texts use row-stochastic P and row vectors (πP). Many ML and physics codes use column-stochastic matrices and column vectors
          (Pπ). State your convention before computing, and remember that <code>np.linalg.eig</code> returns right eigenvectors, hence the transpose.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Markov property", body: "The future depends on the past only through the present. Rows of P sum to 1; π_t = π_0 P^t." },
            { title: "Stationary distribution", body: "Solve πP = π with Σπ = 1: the left eigenvector for eigenvalue 1. Unique when the chain is irreducible." },
            { title: "Convergence needs ergodicity", body: "Irreducible + aperiodic (+ finite) gives π_t → π from any start, at rate |λ₂|^t. Periodicity gives an eigenvalue −1; reducibility gives several π." },
            { title: "Absorbing chains", body: "F = (I − Q)⁻¹ gives expected visits, F·1 gives expected time to absorption, FR gives absorption probabilities." },
            { title: "Detailed balance", body: "π_i P_ij = π_j P_ji implies πP = π. It is how MCMC samplers are built to target a chosen distribution." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the Markov property, and what is a transition matrix?",
            a: "The next state depends only on the current state: P(X_{t+1} | X_t, ..., X_0) = P(X_{t+1} | X_t). The transition matrix stores P_ij = P(next = j | now = i); every row is a probability distribution, so rows sum to 1.",
          },
          {
            level: "Easy",
            q: "How do you compute the distribution after t steps?",
            a: "Multiply the initial row vector by P repeatedly: π_t = π_0 P^t. The entry (i, j) of P^t is the probability of going from i to j in exactly t steps (Chapman-Kolmogorov).",
          },
          {
            level: "Medium",
            q: "How do you find the stationary distribution, and when is it unique?",
            a: "Solve πP = π with Σπ_i = 1, e.g. as the left eigenvector for eigenvalue 1 (eigenvector of P-transpose), or replace one equation of (P^T − I)π = 0 by the normalization. It is unique when the chain is irreducible (finite state space). For aperiodic irreducible chains the distribution also converges to it.",
          },
          {
            level: "Medium",
            q: "Give a chain that has a stationary distribution but whose distribution does not converge to it.",
            a: "A periodic chain, such as the two-state chain that always swaps. π = (½, ½) satisfies πP = π, but starting from state 1 the distribution alternates (1,0), (0,1), ... forever. The eigenvalue −1 has modulus 1. The fraction of time in each state still converges to π (ergodic theorem). A reducible chain is the other failure: the limit depends on the start.",
          },
          {
            level: "Medium",
            q: "Why does PageRank use a damping factor / teleportation?",
            a: "The raw web graph has dangling pages (no out-links) and closed clusters, so the chain is not irreducible and π may be non-unique or concentrate on traps. Teleporting with probability 1 − d makes every transition probability positive, which guarantees an irreducible aperiodic chain, a unique π, and power iteration that converges at rate d per step.",
          },
          {
            level: "Hard",
            q: "A fair gambler starts with $i and plays until reaching $N or $0. Find the win probability and the expected number of bets.",
            a: "Let h_i = P(reach N). Conditioning on the first bet, h_i = ½h_{i+1} + ½h_{i−1} with h_0 = 0, h_N = 1, so h is linear: h_i = i/N. For the expected duration, t_i = 1 + ½t_{i+1} + ½t_{i−1} with t_0 = t_N = 0, whose solution is t_i = i(N − i). In matrix form this is t = (I − Q)^{-1} 1. For a biased coin with q/p = r ≠ 1, h_i = (1 − r^i)/(1 − r^N).",
          },
        ]}
      />
    </>
  );
}
