import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DistributionExplorer, DistributionMatch, Memoryless, PoissonLimit } from "./widgets/discrete-distributions";

/** Three snack packets (one with a toy) and the chance of 0, 1, 2 or 3 toys. */
function PacketsPicture() {
  // [left edge of the bar, height, percent, number of toys]
  const bars = [
    [30, 45, "30%", "0"],
    [80, 66, "44%", "1"],
    [130, 33, "22%", "2"],
    [180, 6, "4%", "3"],
  ] as const;
  return (
    <svg
      viewBox="0 0 240 190"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three snack packets, one with a star toy inside, above four bars: 0 toys 30 percent, 1 toy 44 percent, 2 toys 22 percent, 3 toys 4 percent"
    >
      {[50, 100, 150].map((x) => (
        <rect key={x} x={x} y={8} width={40} height={50} rx={5} fill="#eef2ff" stroke="#4f46e5" strokeWidth={2} />
      ))}
      <polygon points="120,20 124,29 134,30 126,36 129,46 120,40 111,46 114,36 106,30 116,29" fill="#ea580c" />
      {bars.map(([x, h, percent, toys]) => (
        <g key={toys}>
          <rect x={x} y={160 - h} width={32} height={h} fill="#4f46e5" />
          <text x={x + 16} y={154 - h} fontSize={11} textAnchor="middle" fill="#18181b">
            {percent}
          </text>
          <text x={x + 16} y={173} fontSize={11} textAnchor="middle" fill="#52525b">
            {toys}
          </text>
        </g>
      ))}
      <line x1={20} y1={160} x2={222} y2={160} stroke="#a1a1aa" strokeWidth={1.5} />
      <text x={120} y={187} fontSize={11} textAnchor="middle" fill="#52525b">
        number of toys in 3 packets
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          One snack packet in three holds a toy. You buy 3 packets. How many toys will you get? Luck decides, so there is no single answer. But you can
          list every possible answer and how often it happens.
        </p>
        <p>
          That list is called a <strong>distribution</strong>. A few stories come up again and again: one yes-or-no try, a count of wins, a wait for
          the first win, and a count of rare events. Learn the story, and you know which formula to use.
        </p>
      </Lead>

      <BigIdea
        hook="First name the story, then the distribution follows: one try, wins in n tries, tries until a win, or rare events in a window."
        because="Each story fixes what luck can change. So it fixes which numbers can turn up, and how often."
      >
        <PacketsPicture />
      </BigIdea>

      <Section id="by-hand" title="Three packets, counted by hand" eyebrow="Start here">
        <p>
          Each packet holds a toy with chance 1/3. One packet tells you nothing about the next. In words, the packets are independent.
        </p>
        <QuickCheck
          kind="predict"
          question="You buy 3 packets. What is the most likely number of toys?"
          options={["0 toys", "1 toy", "2 toys", "3 toys"]}
          answer={1}
          explanation="1 toy, with 12 chances out of 27. The count is below."
        />
        <p>
          Picture each packet as 3 equal cases: 1 with a toy and 2 without. Three packets give 3 × 3 × 3 = 27 equal cases.
        </p>
        <CompareTable
          head={["Toys", "Cases of 27", "Chance"]}
          rows={[
            ["0", "8", "30%"],
            ["1", "12", "44%"],
            ["2", "6", "22%"],
            ["3", "1", "4%"],
          ]}
          caption="Percents are rounded."
        />
        <p>
          Why 12 cases for 1 toy? The toy can be in packet 1, 2 or 3. If it is in packet 1, that packet has 1 case. The other two have 2 empty cases
          each: 1 × 2 × 2 = 4. Three places × 4 = 12.
        </p>
        <p>
          Over very many trips you average 3 × 1/3 = <strong>1 toy</strong>.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A number that luck decides: your toys", "random variable", "X"],
            ["One packet: toy (1) or no toy (0)", "Bernoulli trial", "Bernoulli(1/3)"],
            ["Toys in 3 packets", "binomial variable", "Binomial(3, 1/3)"],
            ["The chance of each number", "PMF (probability mass function)", "P(X = k)"],
            ["The average, 1 toy", "expected value, or mean", "E[X] or μ (“mu”)"],
            ["Average squared distance from the mean", "variance", "Var(X)"],
          ]}
        />
        <p>
          For your packets the variance is 3 × 1/3 × 2/3 = <strong>2/3</strong>. Its square root, about 0.82 toys, is the{" "}
          <strong>standard deviation (SD)</strong>: a typical distance from the average.
        </p>
      </Section>

      <Section id="families" title="Four stories, four distributions" eyebrow="Basics">
        <p>The letter p is the chance of a “success”, meaning the thing you are counting.</p>

        <SubHeading>One try: Bernoulli</SubHeading>
        <p>
          You open one packet. You write 1 for a toy and 0 for none. This yes-or-no number is a <strong>Bernoulli(p)</strong> variable.
        </p>
        <Formula
          label="Bernoulli"
          tex={String.raw`\begin{gathered}X\sim\text{Bernoulli}(p)\\ P(X=1)=p,\quad P(X=0)=1-p\\ E[X]=p,\quad \operatorname{Var}(X)=p(1-p)\end{gathered}`}
          where={[
            ["X", "the random variable: 1 for success, 0 for failure"],
            [String.raw`\sim`, "“follows”: X has this distribution"],
            ["p", "chance of success on one try"],
            [String.raw`P(\cdot)`, "“the chance of”"],
            ["E[X]", "“E of X”: the average over very many tries"],
            [String.raw`\operatorname{Var}(X)`, "variance: average squared distance from that average"],
          ]}
        >
          <strong>In words:</strong> one packet has a toy with chance 1/3. The average is 1/3 and the variance is 1/3 × 2/3 = 2/9.
        </Formula>

        <SubHeading>Wins in n tries: binomial</SubHeading>
        <p>
          Now open n packets and count the toys. Adding up n independent Bernoulli(p) variables gives a <strong>binomial(n, p)</strong> variable.
        </p>
        <Formula
          label="Binomial"
          tex={String.raw`\begin{gathered}P(X=k)=\binom{n}{k}p^k(1-p)^{n-k}\\ E[X]=np,\quad \operatorname{Var}(X)=np(1-p)\end{gathered}`}
          where={[
            ["n", "number of tries, fixed in advance"],
            ["k", "number of successes: 0, 1, …, n"],
            ["p", "chance of success, the same on every try"],
            [String.raw`\binom{n}{k}`, "“n choose k”: the number of ways to pick which k tries succeed"],
          ]}
        >
          <strong>In words:</strong> ways × chance of each way. For 1 toy in 3 packets: 3 × 1/3 × (2/3)² = 12/27, about 44%.
        </Formula>

        <SubHeading>Tries until the first win: geometric</SubHeading>
        <p>
          Now keep buying until the first toy. The number of packets you buy is a <strong>geometric(p)</strong> variable.
        </p>
        <Formula
          label="Geometric"
          tex={String.raw`\begin{gathered}P(X=k)=(1-p)^{k-1}p,\quad k\ge1\\ E[X]=\frac1p,\quad \operatorname{Var}(X)=\frac{1-p}{p^2}\end{gathered}`}
          where={[
            ["k", "the try on which the first success comes: 1, 2, 3, …"],
            ["p", "chance of success on each try, tries independent"],
          ]}
        >
          <strong>In words:</strong> fail k − 1 times, then succeed. The first toy comes in packet 1 with chance 33.3%, packet 2 with 2/3 × 1/3 =
          22.2%, packet 3 with 14.8%. On average you buy 1 ÷ 1/3 = 3 packets. The variance is (2/3) ÷ (1/9) = 6.
        </Formula>

        <SubHeading>Rare events in a window: Poisson</SubHeading>
        <p>
          A big shop sells very many packets of another snack, where toys are very rare. On average 1 toy goes out per day. The day&apos;s count is,
          very nearly, a <strong>Poisson(λ)</strong> variable (say “pwah-son”). This needs independent events at a steady average rate.
        </p>
        <Formula
          label="Poisson"
          tex={String.raw`\begin{gathered}P(X=k)=\frac{e^{-\lambda}\lambda^k}{k!}\\ E[X]=\lambda,\quad \operatorname{Var}(X)=\lambda\end{gathered}`}
          where={[
            [String.raw`\lambda`, "“lambda”: the average number of events per window (a day, an hour, a page)"],
            ["k", "number of events: 0, 1, 2, …"],
            ["e", "a fixed number, about 2.718"],
            ["k!", "“k factorial”: k × (k − 1) × … × 1, and 0! = 1"],
          ]}
        >
          <strong>In words:</strong> with λ = 1, a day has 0 toys with chance 36.8% and 1 toy with 36.8%. It has 2 toys with 18.4% and 3 with 6.1%.
        </Formula>

        <p>
          Your 3 packets also average 1 toy. Their chances are 29.6, 44.4, 22.2 and 3.7%. Those are quite different from the Poisson ones. Three tries
          are too few, and 1/3 is not rare.
        </p>
        <p>
          In the figure, set Binomial, n = 3 and p = 0.33. The bars come out close to your packet chances. Then click a bar, switch stories, and draw
          samples.
        </p>
        <DistributionExplorer />
        <Callout kind="tip" title="Things to notice">
          The binomial variance np(1 − p) is largest at p = 0.5 and shrinks toward 0 and 1. The Poisson variance equals its mean. That gives a quick
          check on real counts. If the variance is much larger than the mean, a plain Poisson is wrong. Such data is called{" "}
          <strong>overdispersed</strong> (too spread out). The geometric is always highest at k = 1, however small p is.
        </Callout>
        <QuickCheck
          question="You flip a fair coin until the first head. What is the expected number of flips, and the chance it takes exactly 3 flips?"
          options={["2 flips; 1/8", "2 flips; 1/4", "1 flip; 1/8", "3 flips; 1/8"]}
          answer={0}
          explanation={
            <>
              Geometric with p = 1/2. The average is 1/p = 2. Exactly 3 flips means tails, tails, head: (1/2)² × 1/2 = 1/8.
            </>
          }
        />
      </Section>

      <Section id="poisson-limit" title="Where the Poisson comes from" eyebrow="Core">
        <p>
          Think of calls reaching a help desk in one hour. Cut the hour into n tiny slots. Each slot gets a call with chance λ/n, independent of the
          others. So the number of calls is binomial(n, λ/n).
        </p>
        <p>
          The average stays λ, however finely you cut. As n grows, this binomial gets closer and closer to Poisson(λ). That is called the{" "}
          <strong>Poisson limit</strong>.
        </p>
        <Formula
          label="Poisson limit"
          tex={String.raw`\binom{n}{k}\Big(\frac{\lambda}{n}\Big)^k\Big(1-\frac{\lambda}{n}\Big)^{n-k}\ \xrightarrow{\,n\to\infty\,}\ \frac{e^{-\lambda}\lambda^k}{k!}`}
          where={[
            ["n", "number of slots (tries)"],
            ["k", "number of events"],
            [String.raw`\lambda/n`, "chance of an event in one slot"],
            [String.raw`n\to\infty`, "“n goes to infinity”: n grows without end"],
            [String.raw`\binom{n}{k}`, "“n choose k”: ways to pick the k slots"],
            ["e", "a fixed number, about 2.718"],
            ["k!", "“k factorial”: k × (k − 1) × … × 1"],
          ]}
        >
          <strong>In words:</strong> with λ = 1 and k = 0, three slots give (2/3)³ = 29.6%. Very many slots give e⁻¹ = 36.8%.
        </Formula>
        <p>
          Set λ to 1 and drag n down to 3: that is your 3 packets. Then press Play and watch the blue bars move onto the orange marks.
        </p>
        <PoissonLimit />
        <Callout kind="intuition" title="When to use the shortcut">
          A rule of thumb: n ≥ 20 and p ≤ 0.05. More loosely, n is large, p is small and np is moderate. Then Poisson(np) can stand in for
          binomial(n, p).
        </Callout>
        <Callout kind="note" title="Going deeper: the proof and the error bound">
          <p>
            Three pieces give the limit: <Tex>{String.raw`\tfrac{n!}{(n-k)!\,n^k}\to1`}</Tex>, <Tex>{String.raw`(1-\lambda/n)^n\to e^{-\lambda}`}</Tex>{" "}
            and <Tex>{String.raw`(1-\lambda/n)^{-k}\to1`}</Tex>.
          </p>
          <p>
            <strong>Le Cam&apos;s bound</strong> caps the error. It uses the total variation distance: add the gaps between the two sets of chances,
            then halve. That distance is at most np² = λ²/n. So halving p, with λ fixed, halves the cap.
          </p>
        </Callout>
      </Section>

      <Section id="memoryless" title="Geometric: no memory" eyebrow="Core">
        <p>
          You bought 3 packets and found no toy. That happens with chance 8/27, about 30%. Is a toy now “due”? No. The next packet still has chance
          1/3.
        </p>
        <p>
          So from now on you still expect 3 more packets, the same as at the start. A wait that forgets its past is called{" "}
          <strong>memoryless</strong>. The tries must be independent with the same p.
        </p>
        <Formula
          label="Memorylessness"
          tex={String.raw`P(X>s+t\mid X>s)=\frac{(1-p)^{s+t}}{(1-p)^{s}}=(1-p)^t=P(X>t)`}
          where={[
            ["X", "the try on which the first success comes"],
            ["s", "failed tries so far"],
            ["t", "further tries you ask about"],
            ["X>s", "the first s tries all failed"],
            [String.raw`\mid`, "“given”: look only at cases where this happened"],
            ["p", "chance of success on each try"],
          ]}
        >
          <strong>In words:</strong> after 3 empty packets, the chance of 3 more empty ones is (2/3)³ = 8/27. That is the same as for your first 3.
        </Formula>
        <QuickCheck
          kind="predict"
          question="A server request fails with chance 0.1, each one independently. You have seen 20 successes in a row. How many more requests do you expect until the first failure?"
          options={["Fewer than 10, a failure is overdue", "Exactly 10", "More than 10, the server is on a lucky streak", "Cannot be known"]}
          answer={1}
          explanation="Exactly 10. The remaining wait is geometric(0.1) again, with average 1/0.1 = 10. The 20 successes change nothing. Try it in the figure below."
        />
        <p>
          Set p = 0.33 and s = 3, then press the button. The orange bars slide onto the dashed blue ones. Then switch to the uniform wait and compare.
        </p>
        <Memoryless />
        <Trap
          title="“no toy for a long time, so one is due”"
          wrong="3 empty packets, so the next one has a better chance than 1/3."
          right="The next packet has chance 1/3, and you still expect 3 more packets."
          why="The packets are independent. The old ones cannot change the new one."
        />
        <Callout kind="note" title="Going deeper: the only one">
          Among waits counted 1, 2, 3, …, only the geometric is memoryless. For waits measured in continuous time, the exponential distribution plays
          that role.
        </Callout>
      </Section>

      <Section id="which" title="Picking the right distribution" eyebrow="Advanced">
        <p>
          Ask three questions. Is it one try or many? Is the number of tries fixed, or are you waiting? Do you put each thing back after you draw it?
          The table adds two more stories.
        </p>
        <CompareTable
          caption="p = chance of success, n = tries or draws. N = size of the group, K = successes in it, r = successes you wait for."
          head={["Distribution", "What it counts", "What it needs", "Mean · Variance"]}
          rows={[
            ["Bernoulli(p)", "One try: 1 or 0", "Two outcomes", <Tex key="a">{String.raw`p\ \cdot\ p(1-p)`}</Tex>],
            ["Binomial(n, p)", "Successes in n tries", "Fixed n, independent, same p", <Tex key="b">{String.raw`np\ \cdot\ np(1-p)`}</Tex>],
            ["Geometric(p)", "Tries to the first success", "Independent, same p", <Tex key="c">{String.raw`\tfrac1p\ \cdot\ \tfrac{1-p}{p^2}`}</Tex>],
            ["Poisson(λ)", "Events in a window", "Independent events, steady rate", <Tex key="d">{String.raw`\lambda\ \cdot\ \lambda`}</Tex>],
            ["Hypergeometric(N, K, n)", "Successes in n draws, not put back", "A finite group", <Tex key="e">{String.raw`n\tfrac KN\ \cdot\ n\tfrac KN\tfrac{N-K}{N}\tfrac{N-n}{N-1}`}</Tex>],
            ["Negative binomial(r, p)", "Tries to the r-th success", "Independent, same p", <Tex key="f">{String.raw`\tfrac rp\ \cdot\ \tfrac{r(1-p)}{p^2}`}</Tex>],
          ]}
        />
        <p className="mt-3">
          Adding counts links the family. All the variables added here must be independent. n Bernoulli(p) variables make a binomial(n, p). r
          geometric(p) waits make a negative binomial. Two Poisson counts make a Poisson: the rates λ₁ and λ₂ add to λ₁ + λ₂.
        </p>
        <DistributionMatch />
        <Trap
          title="“any count of successes is binomial”"
          wrong="2 cards from 52, both aces: (4/52)² = 1/169, about 0.59%."
          right="Without putting the first card back: 4/52 × 3/51 = 1/221, about 0.45%."
          why="The first card changes the deck, so the draws are not independent. This is the hypergeometric story."
        />
        <Callout kind="pitfall" title="Two more traps">
          <p>
            The geometric can start at 1 or at 0. Here, and in scipy, k counts all tries, so it starts at 1. Some books count only the failures. Then
            it starts at 0 and the mean is (1 − p)/p.
          </p>
          <p>Do not use a Poisson when events come in bunches, such as bursts of web traffic.</p>
        </Callout>
        <p>
          The code first prints your packets: toys, the binomial chance, then the Poisson chance. After that come other questions, a check of the
          Poisson shortcut and a simulation.
        </p>
        <CodeBlock
          lang="python"
          title="The same numbers in scipy.stats"
          code={`from scipy import stats

# your 3 packets: toys, binomial chance, Poisson chance
for k in range(4):
    print(k, round(stats.binom.pmf(k, n=3, p=1/3), 3), round(stats.poisson.pmf(k, mu=1), 3))

print(round(stats.binom.pmf(3, n=10, p=0.3), 4))  # P(X = 3)
print(round(stats.binom.cdf(3, n=10, p=0.3), 4))  # P(X <= 3)
print(round(stats.geom.pmf(3, p=0.5), 4))         # first success on try 3
print(round(stats.poisson.pmf(2, mu=3), 4))       # P(X = 2), lambda = 3
print(round(stats.poisson.sf(5, mu=3), 4))        # P(X > 5), the "survival function"

# Poisson in place of binomial(1000, 0.003): the biggest gap
k = range(0, 10)
gap = max(abs(stats.binom.pmf(k, 1000, 0.003) - stats.poisson.pmf(k, 3)))
print(round(gap, 5))

# Simulate: the average and the variance should both be near lambda = 4
x = stats.poisson.rvs(mu=4, size=100_000, random_state=0)
print(x.mean(), x.var())`}
          output={`0 0.296 0.368
1 0.444 0.368
2 0.222 0.184
3 0.037 0.061
0.2668
0.6496
0.125
0.224
0.0839
0.00034
3.99579 3.9883522759`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Chance of k successes in n independent tries (binomial)?", back: "(n choose k) × pᵏ × (1 − p)ⁿ⁻ᵏ\nMean np, variance np(1 − p)." },
            { front: "Geometric: chance, mean and variance?", back: "P(X = k) = (1 − p)ᵏ⁻¹ × p, for k = 1, 2, …\nMean 1/p, variance (1 − p)/p²." },
            { front: "Poisson: chance of k events, mean and variance?", back: "e^(−λ) × λᵏ ÷ k!\nMean λ, variance λ." },
            { front: "Why does a Poisson show up for calls in an hour?", back: "Cut the hour into many tiny slots, each with a small chance of a call. The count is binomial, and it gets close to Poisson." },
            { front: "Why is the geometric wait memoryless?", back: "The tries are independent with the same p. Past failures change nothing about the next try." },
            { front: "3 packets without a toy. Is a toy now due?", back: "No. The next packet still has chance 1/3, and you still expect 3 more packets." },
            { front: "Is every count of successes binomial?", back: "No. It needs a fixed n, independent tries and the same p. Drawing without putting back breaks this: it is hypergeometric." },
            { front: "3 packets, toy chance 1/3. Chance of exactly 1 toy?", back: "3 × 1/3 × (2/3)² = 12/27, about 44%." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/counting", title: "Counting", why: "Where “n choose k” comes from." },
            { href: "/probability/random-variables", title: "Random variables", why: "Expected value and variance in general." },
            { href: "/probability/continuous-distributions", title: "Continuous distributions", why: "The exponential is the memoryless wait in continuous time." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Match the story first", body: "One try: Bernoulli. Fixed n, count successes: binomial. Tries to the first success: geometric. Count in a window at a steady rate: Poisson." },
            { title: "Know mean and variance", body: "Binomial np and np(1 − p). Geometric 1/p and (1 − p)/p². Poisson λ and λ. Bernoulli is a binomial with n = 1." },
            { title: "Binomial → Poisson", body: "With n large, p small and np = λ fixed, binomial(n, p) ≈ Poisson(λ). The total variation error is at most λ²/n." },
            { title: "Geometric is memoryless", body: "P(X > s + t | X > s) = P(X > t). Past failures never make a success due." },
            { title: "Sums", body: "If independent: binomials with the same p add up to a binomial, and Poisson counts add (rates add). r geometrics give a negative binomial, not a geometric." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "You roll a fair die until the first six. What is the expected number of rolls, and its variance?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 6 rolls on average, with variance 30.
                </p>
                <p>
                  This is geometric with p = 1/6: E = 1/p = 6 and Var = (1 − p)/p² = (5/6)/(1/36) = 30. The variance is large next to the mean, so a
                  six can take much longer than 6 rolls.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "A call center gets 4 calls per minute on average (Poisson). What is the chance of no calls in a given minute?",
            a: (
              <p>
                <strong>In short:</strong> about 1.8%. For a Poisson, P(0) = e^(−λ), so P(X = 0) = e^(−4) ≈ 0.0183.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why is the variance of a Poisson equal to its mean? Derive it from the binomial.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when each try is very rare, the binomial variance becomes almost the same as its mean.
                </p>
                <p>
                  Binomial(n, λ/n) has mean λ and variance n · (λ/n)(1 − λ/n) = λ(1 − λ/n). As n grows, 1 − λ/n goes to 1, so the variance tends to
                  λ. So count data with a variance well above its mean points to overdispersion, for example events coming in bunches.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Emails arrive as a Poisson process with rate 6 per hour. 10 emails arrived in a two-hour window. How would you model the count in the first hour?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> each of the 10 emails is a fair coin toss between the two hours.
                </p>
                <p>
                  A Poisson process means emails come independently at a steady rate. The two-hour total is Poisson(12). Given a total of 10, each
                  email falls in the first hour with chance 1/2, independently. So the first-hour count is binomial(10, 1/2). The key fact:
                  independent Poisson counts, given their sum, are binomial.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Explain memorylessness. A coin has shown tails 9 times in a row. What is the chance of heads next, and what does it say about a geometric variable?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the chance of heads is still p, 1/2 for a fair coin. The past does not count.
                </p>
                <p>
                  For a geometric wait, P(X &gt; s + t | X &gt; s) = (1 − p)^t = P(X &gt; t). After s failures, the remaining wait has the same
                  geometric distribution. It is the whole-number version of the exponential&apos;s memorylessness, and the only such law on 1, 2, 3, ….
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "If X ~ Poisson(λ₁) and Y ~ Poisson(λ₂) are independent, what is the distribution of X + Y? Prove it.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is Poisson(λ₁ + λ₂): the rates add.
                </p>
                <p>
                  Sum over every way to split n between X and Y. P(X + Y = n) = Σ_k e^(−λ₁)λ₁^k/k! · e^(−λ₂)λ₂^(n−k)/(n−k)! =
                  e^(−(λ₁+λ₂))/n! · Σ_k C(n,k) λ₁^k λ₂^(n−k) = e^(−(λ₁+λ₂))(λ₁+λ₂)^n/n!.
                </p>
                <p>The last step is the binomial theorem. So two merged streams of rare events have the summed rate.</p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
