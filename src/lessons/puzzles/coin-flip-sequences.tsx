import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { MarkovChain, PatternRace, PenneyGame, SelfOverlap } from "./widgets/coin-flip-sequences";

export default function CoinFlipSequences() {
  return (
    <>
      <Lead>
        <p>
          &quot;How many flips, on average, until you see two heads in a row?&quot; is the gateway question to Markov chains and first-step analysis, the
          most reusable technique in quant and data-science puzzle interviews. The twist that makes it memorable: HH and HT are equally likely on any two
          flips, yet you wait 6 flips for HH and only 4 for HT. By the end you&apos;ll be able to set up the equations for any pattern in under a minute,
          explain the difference with self-overlap, and win Penney&apos;s game.
        </p>
      </Lead>

      <Section id="guess" title="Guess, then race" eyebrow="Basics">
        <QuickCheck
          question="You flip a fair coin repeatedly. On average, which takes longer to appear for the first time: HH or HT?"
          options={["HT takes longer", "HH takes longer", "Same: both have probability 1/4 per pair, so both take 4", "Same: both take 6"]}
          answer={1}
          explanation={
            <>
              HH takes 6 flips on average, HT only 4. The per-position probability is the same (1/4), but what happens after a near-miss differs. Waiting
              for HT, once you&apos;ve seen an H you never lose it: another H still leaves you one step away. Waiting for HH, a T after your H throws you
              back to the start.
            </>
          }
        />
        <PatternRace />
        <p>
          The simulation agrees with the theory, and it shows more than the means: HH waits are far more spread out (standard deviation ≈ 4.7 vs 2.0),
          because a long run of HT…HT… near-misses keeps resetting you.
        </p>
      </Section>

      <Section id="first-step" title="First-step analysis: the method" eyebrow="Core">
        <p>
          Define states by how much of the pattern you currently hold, and let <Tex>{String.raw`E_s`}</Tex> be the expected number of <em>additional</em>{" "}
          flips needed from state s. Condition on the next flip: you always spend one flip, then land in a new state with probability 1/2 each.
        </p>
        <StepsList
          items={[
            { title: "Name the states", body: "For HH: ∅ (nothing useful), H (one head), HH (done). For HT: ∅, H, HT." },
            { title: "Draw the transitions", body: "Each state has an H-arrow and a T-arrow. A mismatch falls back to the longest prefix of the pattern that is still a suffix of what you've seen." },
            { title: "Write one equation per state", body: "E_s = 1 + ½ E_(after H) + ½ E_(after T), with E = 0 at the finished state." },
            { title: "Solve from the end", body: "Usually substitution in two lines. Answer = E_∅." },
          ]}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Formula
            label="HH"
            tex={String.raw`\begin{aligned} E_\varnothing &= 1 + \tfrac12 E_H + \tfrac12 E_\varnothing \\ E_H &= 1 + \tfrac12\cdot 0 + \tfrac12 E_\varnothing \end{aligned}\;\Rightarrow\; E_\varnothing = 2 + E_H = 3 + \tfrac12 E_\varnothing \Rightarrow E_\varnothing = 6`}
          >
            A T after H sends you all the way back: the ½ E_∅ term in the second line is the costly reset.
          </Formula>
          <Formula
            label="HT"
            tex={String.raw`\begin{aligned} E_\varnothing &= 1 + \tfrac12 E_H + \tfrac12 E_\varnothing \\ E_H &= 1 + \tfrac12 E_H + \tfrac12\cdot 0 \end{aligned}\;\Rightarrow\; E_H = 2,\; E_\varnothing = 2 + E_H = 4`}
          >
            An H after H keeps you at H (a self-loop), so progress is never lost: wait 2 for the first H, then 2 more for a T.
          </Formula>
        </div>
        <MarkovChain />
        <Callout kind="tip">
          <p>
            Say the setup out loud before solving: &quot;Let E₀ be the expected flips from scratch and E₁ the expected flips given my last flip was H.
            Conditioning on the next flip…&quot; Interviewers care far more about the clean state definition than the algebra.
          </p>
        </Callout>
      </Section>

      <Section id="overlap" title="Why HT is faster: self-overlap" eyebrow="Intuition">
        <p>
          There is a beautiful shortcut (due to Conway) that skips the equations entirely. Slide the pattern over itself; every shift where the tail matches the
          head contributes <Tex>{String.raw`2^{\text{overlap}}`}</Tex>:
        </p>
        <Formula
          label="Expected waiting time for a pattern (fair coin)"
          tex={String.raw`E[T_A] = \sum_{k=1}^{L} 2^k\,\mathbb 1\{\text{the last } k \text{ flips of } A \text{ equal its first } k\}`}
          where={[
            [String.raw`L`, "pattern length (k = L always counts)"],
            [String.raw`\text{HH}`, "overlaps at k = 1, 2 → 2 + 4 = 6"],
            [String.raw`\text{HT}`, "only k = 2 → 4"],
            [String.raw`\text{HTH}`, "k = 1, 3 → 2 + 8 = 10"],
          ]}
        >
          With a coin of heads-probability p, replace 2^k by 1/P(first k flips of A); e.g. E[HH] = 1/p + 1/p², E[HT] = 1/(p(1−p)).
        </Formula>
        <SelfOverlap />
        <CompareTable
          head={["Pattern", "Self-overlaps", "Expected flips", "Pattern", "Self-overlaps", "Expected flips"]}
          rows={[
            ["HHH", "1, 2, 3", "14", "HTH", "1, 3", "10"],
            ["HHT", "3", "8", "HTT", "3", "8"],
            ["THH", "3", "8", "THT", "1, 3", "10"],
            ["TTH", "3", "8", "TTT", "1, 2, 3", "14"],
          ]}
          caption="n heads in a row: 2 + 4 + … + 2ⁿ = 2ⁿ⁺¹ − 2."
        />
        <QuickCheck
          question="Same coin, same sequence of flips: which appears first more often, HH or HT?"
          options={["HT, since it has a shorter expected wait", "HH", "They're equally likely to appear first", "Depends on the first flip"]}
          answer={2}
          explanation={
            <>
              50/50. Neither can happen before the first H; at that point the very next flip decides (H → HH wins, T → HT wins). Expected waiting times and
              &quot;who comes first&quot; are different questions: HH&apos;s longer wait comes from its bad failure mode, which never matters in a head-to-head
              race starting at the first H. With length-3 patterns the race question gets wild: that&apos;s Penney&apos;s game.
            </>
          }
        />
      </Section>

      <Section id="penney" title="Penney's game: the non-transitive race" eyebrow="Advanced">
        <p>
          Two players pick length-3 patterns and flip one shared coin until one pattern appears. If you pick first, the second player can always beat you,
          by at least 2:1, with one rule: take your first two flips and put the opposite of your middle flip in front.
        </p>
        <PenneyGame />
        <Formula
          label="Conway's odds for a race between A and B"
          tex={String.raw`\frac{P(B \text{ before } A)}{P(A \text{ before } B)} = \frac{AA - AB}{BB - BA}, \qquad XY = \sum_{k} 2^{k-1}\,\mathbb 1\{\text{last } k \text{ of } X = \text{first } k \text{ of } Y\}`}
        >
          Example: A = HHH, B = THH. AA = 4 + 2 + 1 = 7, AB = 0, BB = 4, BA = 3 (the &quot;HH&quot; end of THH overlaps the &quot;HH&quot; start of HHH: 2 + 1).
          Odds (7 − 0) : (4 − 3) = 7 : 1, so THH wins 7/8 of the time. Intuitively, HHH can only win if the first three flips are HHH; any earlier T means
          THH arrives the moment HH is completed.
        </Formula>
        <CodeBlock
          title="Waiting times and Penney odds in Python"
          code={`def corr(x, y):
    """Conway correlation: sum of 2^(k-1) where the last k of x == the first k of y."""
    return sum(2 ** (k - 1) for k in range(1, min(len(x), len(y)) + 1) if x[-k:] == y[:k])

def expected_wait(a):             # fair coin
    return 2 * corr(a, a)

def p_b_beats_a(a, b):
    num, den = corr(a, a) - corr(a, b), corr(b, b) - corr(b, a)
    return num / (num + den)

print(expected_wait("HH"), expected_wait("HT"), expected_wait("HTH"))
print(p_b_beats_a("HHH", "THH"), p_b_beats_a("HTH", "HHT"))`}
          output={`6 4 10
0.875 0.6666666666666666`}
        />
      </Section>

      <Section id="under-pressure" title="Talking it through under pressure" eyebrow="In practice">
        <SubHeading>A 60-second script for &quot;expected flips until HH&quot;</SubHeading>
        <ol>
          <li>&quot;I&apos;ll condition on the first flip(s). Let x be the expected flips from scratch, y the expected flips given I just saw an H.&quot;</li>
          <li>&quot;From scratch: one flip, then I&apos;m at H or back at scratch: x = 1 + y/2 + x/2.&quot;</li>
          <li>&quot;From H: one flip, then I&apos;m done or back at scratch: y = 1 + x/2.&quot;</li>
          <li>&quot;Substituting: x = 2 + y = 3 + x/2, so x = 6. Sanity check: it should exceed 4, the 1/p for a 1/4 event, because HH clumps.&quot;</li>
        </ol>
        <Callout kind="pitfall">
          <p>
            &quot;The chance of HH on any pair is 1/4, so the wait is 4&quot; is the classic wrong answer. Consecutive pairs overlap and are not independent
            trials, so the geometric-distribution formula 1/p does not apply. It happens to be right for HT only because HT can&apos;t overlap itself.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Numbers", body: "H: 2, HT: 4, HH: 6, HHT: 8, HTH: 10, HHH: 14. n heads in a row: 2ⁿ⁺¹ − 2." },
            { title: "Method", body: "States = longest matched prefix. E_s = 1 + ½E_(H) + ½E_(T), E_done = 0. Solve from the end." },
            { title: "Shortcut", body: "E = Σ 2^k over the k where the pattern's last k flips equal its first k (k = L always counts)." },
            { title: "Why HH is slower", body: "Self-overlap clumps occurrences; same long-run rate means longer gaps. A failure from H resets HH but not HT." },
            { title: "Race ≠ wait", body: "HH vs HT on one sequence is 50/50 even though the waits are 6 vs 4." },
            { title: "Penney", body: "Beat XYZ with (not Y)XY. Second player wins 2/3 to 7/8. No pattern is best." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Expected number of flips until the first head? Until HT?",
            a: (
              <p>
                First head: geometric with p = 1/2, so 2. HT: wait for an H (2 flips on average), then wait for a T (2 more); once you hold an H, extra H&apos;s
                don&apos;t hurt. Total 4.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Expected number of flips until HH? Derive it.",
            a: (
              <p>
                Let x = expected flips from scratch, y = expected flips given the last flip was H. x = 1 + ½y + ½x and y = 1 + ½·0 + ½x. Then x = 2 + y and y
                = 1 + x/2, so x = 3 + x/2 and x = 6. Variance is 22 (vs 4 for HT), so HH waits are also much more erratic.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Expected flips until n heads in a row?",
            a: (
              <p>
                E_n = 2ⁿ⁺¹ − 2. Recurrence: to get n in a row you first need n − 1 in a row (E_(n−1) flips), then one more flip: heads (done) or tails (start over):
                E_n = E_(n−1) + 1 + ½E_n, so E_n = 2E_(n−1) + 2. With E_0 = 0: 2, 6, 14, 30… Same as the overlap formula 2 + 4 + … + 2ⁿ.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "The coin lands heads with probability p. Expected flips until HH and until HT?",
            a: (
              <p>
                HH: x = 1 + p·y + (1−p)x, y = 1 + (1−p)x → E = (1 + p)/p². HT: wait 1/p for an H, then 1/(1−p) for a T → E = 1/(p(1−p)). At p = 1/2 these give
                6 and 4. Note HT is symmetric in p and 1−p; HH is not.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Expected flips until HTH? Explain the overlap formula.",
            a: (
              <p>
                10. HTH overlaps itself at k = 1 (H…H) and k = 3, so E = 2 + 8. The proof is a martingale: before every flip a new gambler stakes $1 on the
                pattern, betting fair odds and letting winnings ride (doubling at each correct flip). When the pattern first appears at time T, the casino has
                taken in T dollars, and the only gamblers still holding money are those whose start lines up with a self-overlap: the one who started k flips
                ago holds 2^k. The game is fair, so E[T] = Σ 2^k over the self-overlaps.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Penney's game: I choose HHH. What do you choose, and what's your win probability?",
            a: (
              <p>
                THH, winning 7/8. HHH can only win if the first three flips are HHH (probability 1/8): otherwise there is a T somewhere before the first HHH,
                and the first time HH follows a T, THH has just appeared. In general, respond to XYZ with (not Y)XY; the second player always wins with
                probability between 2/3 and 7/8.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Two players flip until HH or HT appears on the same sequence. Who's favored? Then: HH vs TH?",
            a: (
              <p>
                HH vs HT: 50/50, decided by the flip after the first H. HH vs TH: TH wins 3/4. HH wins only if the first two flips are HH; any T before that
                guarantees TH appears before HH (the first H after a T completes TH). Expected waiting time does not determine who wins a race.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
