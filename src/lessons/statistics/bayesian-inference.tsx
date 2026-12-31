import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BayesianAB, BetaCoinUpdater, CredibleVsConfidence, PosteriorPredictive, PriorStrength } from "./widgets/bayesian-inference";

function BeliefPicture() {
  const before = [20, 20, 20, 20, 20];
  const after = [0, 15, 40, 45, 0];
  return (
    <svg
      viewBox="0 0 240 172"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five bags: 20 percent each before; 0, 15, 40, 45, 0 after red, red, yellow"
    >
      <text x={8} y={46} fontSize={11} fill="#52525b">
        before
      </text>
      {before.map((v, i) => (
        <g key={i}>
          <rect x={64 + 36 * i} y={50 - v} width={24} height={v} fill="#a1a1aa" />
          <text x={76 + 36 * i} y={46 - v} fontSize={10} textAnchor="middle" fill="#52525b">
            {v}
          </text>
        </g>
      ))}
      <line x1={60} y1={50} x2={236} y2={50} stroke="#a1a1aa" />
      <text x={8} y={76} fontSize={11} fill="#52525b">
        you draw
      </text>
      <circle cx={80} cy={72} r={7} fill="#dc2626" />
      <circle cx={98} cy={72} r={7} fill="#dc2626" />
      <circle cx={116} cy={72} r={7} fill="#eab308" />
      <line x1={148} y1={58} x2={148} y2={86} stroke="#4f46e5" strokeWidth={2.5} />
      <path d="M142 80 L148 89 L154 80 Z" fill="#4f46e5" />
      <text x={8} y={140} fontSize={11} fill="#52525b">
        after
      </text>
      {after.map((v, i) => (
        <g key={i}>
          <rect x={64 + 36 * i} y={150 - v} width={24} height={v} fill="#4f46e5" />
          <text x={76 + 36 * i} y={146 - v} fontSize={10} textAnchor="middle" fill="#3730a3">
            {v}
          </text>
          <text x={76 + 36 * i} y={164} fontSize={10} textAnchor="middle" fill="#52525b">
            {i}
          </text>
        </g>
      ))}
      <line x1={60} y1={150} x2={236} y2={150} stroke="#a1a1aa" />
      <text x={8} y={164} fontSize={10} fill="#52525b">
        red in bag
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A closed bag holds four sweets, some red, some yellow. You may draw one, look, put it back and repeat. After three draws, how
          many red sweets do you think are inside?
        </p>
        <p>
          You cannot be certain, but you can change how much you believe each answer after every draw. This is{" "}
          <strong>Bayesian inference</strong>.
        </p>
      </Lead>

      <BigIdea
        hook="Start with a belief, and let every observation push it towards the explanations that fit."
        because="A bag that often gives the colour you saw gains chance. A bag that can never give that colour drops to zero."
      >
        <BeliefPicture />
      </BigIdea>

      <Section id="by-hand" title="Which bag is it?" eyebrow="Start here">
        <p>
          There are five possible bags: 0 to 4 red sweets. You know nothing yet, so each starts at 20%.
        </p>
        <p>
          One rule covers every draw. Multiply each bag&apos;s chance by how often that bag gives the colour you saw. Then <strong>rescale</strong>: divide
          all five results by their total, so they add up to 100% again.
        </p>
        <p>You draw a red sweet. The bag with 1 red gives red 1 time in 4. The bag with 2 red gives it 2 times in 4.</p>
        <CompareTable
          head={["Red in bag", "0", "1", "2", "3", "4"]}
          rows={[
            ["Gives red", "0/4", "1/4", "2/4", "3/4", "4/4"],
            ["× 20%", "0%", "5%", "10%", "15%", "20%"],
            ["÷ 50%", "0%", "10%", "20%", "30%", "40%"],
          ]}
          caption="Row two totals 50%."
        />
        <p>Draw red again.</p>
        <QuickCheck
          kind="predict"
          question="After two reds, the all-red bag leads with 53%. The next sweet is yellow. What is the all-red bag's chance now?"
          options={["About 40%", "About 25%", "About 10%", "0%"]}
          answer={3}
          explanation="0%. A bag with only red sweets can never give a yellow one."
        />
        <CompareTable
          head={["Red in bag", "0", "1", "2", "3", "4"]}
          rows={[
            ["Start", "20%", "20%", "20%", "20%", "20%"],
            ["After red", "0%", "10%", "20%", "30%", "40%"],
            ["After red", "0%", "3.3%", "13.3%", "30%", "53.3%"],
            ["After yellow", "0%", "15%", "40%", "45%", "0%"],
          ]}
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The share of red sweets in the bag", "parameter", "θ (“theta”)"],
            ["What you saw: red, red, yellow", "data", "D"],
            ["The chances before a draw", "prior", "p(θ)"],
            ["How often a bag gives that colour", "likelihood", "p(D | θ)"],
            ["The chances after the draw", "posterior", "p(θ | D)"],
            ["Rescaling to 100%", "normalising", "÷ p(D)"],
          ]}
        />
        <p>
          A <strong>parameter</strong> is an unknown true number. The bar | means “given”. So p(θ | D) is how much you believe in θ, given what
          you saw. And <strong>yesterday&apos;s posterior is today&apos;s prior</strong>.
        </p>
      </Section>

      <Section id="update" title="Prior times likelihood is posterior" eyebrow="Basics">
        <p>
          The rule you used on the bag is <strong>Bayes&apos; rule</strong>: <Tex>{String.raw`p(\theta\mid D)\propto p(D\mid\theta)\,p(\theta)`}</Tex>. The sign ∝
          means “equal, apart from the rescaling”.
        </p>
        <Formula
          label="Bayes' rule for a parameter"
          tex={String.raw`p(\theta\mid D)=\frac{p(D\mid\theta)\,p(\theta)}{p(D)}\;\propto\;p(D\mid\theta)\,p(\theta)`}
          where={[
            [String.raw`\theta`, "the unknown number (here: the red share)"],
            [String.raw`D`, "the data you saw"],
            [String.raw`p(D)`, "the total you divide by, so that all chances add up to 100%"],
          ]}
        >
          <strong>In words:</strong> new belief = old belief × fit with the data, then rescaled. For the 3-red bag on the first draw: 20% × 3/4 = 15%,
          and 15% ÷ 50% = 30%.
        </Formula>
        <SubHeading>When θ can be any share</SubHeading>
        <p>
          A coin&apos;s chance of heads can be any number from 0 to 1. So the belief becomes a <strong>curve</strong>{" "}
          over all those shares. Higher means more believable. The area under a stretch is the chance that θ is there.
        </p>
        <p>
          The usual choice is the <strong>Beta distribution</strong>. Two numbers, α (“alpha”) and β (“beta”), set its shape. They work like counts of
          heads and tails that you have already seen. Beta(1, 1) is flat. To update, add new heads to α and new tails to β.
        </p>
        <Formula
          tex={String.raw`\theta\sim\mathrm{Beta}(\alpha,\beta),\quad k\mid\theta\sim\mathrm{Bin}(n,\theta)\;\Longrightarrow\;\theta\mid k\sim\mathrm{Beta}(\alpha+k,\;\beta+n-k)`}
          phoneTex={String.raw`\begin{gathered}\theta\sim\mathrm{Beta}(\alpha,\beta)\\ k\mid\theta\sim\mathrm{Bin}(n,\theta)\\ \Downarrow\\ \theta\mid k\sim\mathrm{Beta}(\alpha+k,\;\beta+n-k)\end{gathered}`}
          label="Beta-binomial conjugacy"
          where={[
            [String.raw`\sim`, "“follows this distribution” (which values turn up, and how often)"],
            [String.raw`\mathrm{Bin}(n,\theta)`, "binomial: the count of heads in n flips, each heads with chance θ"],
            [String.raw`\alpha,\beta`, "prior pseudo-heads and pseudo-tails (imaginary ones)"],
            [String.raw`k,\;n-k`, "observed heads and tails"],
          ]}
        >
          <strong>In words:</strong> start at Beta(1, 1) and treat red as heads. Red, red, yellow gives Beta(1 + 2, 1 + 1) = Beta(3, 2). A prior is
          called <strong>conjugate</strong> when the posterior is the same kind of curve. Then updating is only adding counts.
        </Formula>
        <p>Add flips. Watch the blue curve narrow.</p>
        <BetaCoinUpdater />
        <Callout kind="intuition" title="A Beta prior is imaginary data">
          Beta(30, 30) says you have already watched 60 fair flips. So a handful of new flips barely moves you.
        </Callout>
        <QuickCheck
          question="Prior Beta(3, 7). You then observe 12 heads and 8 tails. What is the posterior?"
          options={["Beta(12, 8)", "Beta(15, 15)", "Beta(15, 20)", "Beta(4, 8)"]}
          answer={1}
          explanation="Add heads to alpha and tails to beta: Beta(3 + 12, 7 + 8) = Beta(15, 15)."
        />
      </Section>

      <Section id="prior-strength" title="Strong priors, weak priors, and the data" eyebrow="Intuition">
        <p>
          A shopkeeper tells you that half-red bags are the most common. So you start at 0%, 25%, 50%, 25%, 0% and draw the same three sweets.
        </p>
        <CompareTable
          head={["Red in bag", "0", "1", "2", "3", "4"]}
          rows={[
            ["Equal start", "0%", "15%", "40%", "45%", "0%"],
            ["Shop start", "0%", "10.7%", "57.1%", "32.1%", "0%"],
          ]}
          caption="Same data, another start, another answer."
        />
        <p>
          More data makes the start matter less. Use the <strong>posterior mean</strong>: the average
          θ, where each θ counts by its chance. It is a <strong>weighted average</strong> of your old belief and the data.
        </p>
        <Formula
          tex={String.raw`\mathbb{E}[\theta\mid k]=\frac{\alpha+k}{\alpha+\beta+n}=\underbrace{\frac{\alpha+\beta}{\alpha+\beta+n}}_{w}\cdot\frac{\alpha}{\alpha+\beta}+(1-w)\cdot\frac{k}{n}`}
          phoneTex={String.raw`\begin{gathered}\mathbb{E}[\theta\mid k]=\frac{\alpha+k}{\alpha+\beta+n}\\ =w\cdot\frac{\alpha}{\alpha+\beta}+(1-w)\cdot\frac{k}{n}\\ w=\frac{\alpha+\beta}{\alpha+\beta+n}\end{gathered}`}
          label="Posterior mean as shrinkage"
          where={[
            [String.raw`\mathbb{E}[\theta\mid k]`, "E means average: the average θ after seeing k heads"],
            [String.raw`w`, "the weight of the prior, from 0 to 1"],
            [String.raw`k/n`, "the share of heads you saw"],
          ]}
        >
          <strong>In words:</strong> for Beta(3, 2) the prior Beta(1, 1) has mean 1/2 and the data share is 2/3. The weight w is 2 ÷ 5 = 0.4. So the mean
          is 0.4 × 1/2 + 0.6 × 2/3 = 0.6. This pull towards the prior is called <strong>shrinkage</strong>.
        </Formula>
        <p>
          As n grows, w goes to 0, so the posterior mean nears k/n. That is the <strong>maximum likelihood estimate (MLE)</strong>: the θ
          under which your data are most probable. So priors usually stop mattering.
        </p>
        <p>Press Play. Watch the two come together.</p>
        <PriorStrength />
        <Trap
          title="“enough data will fix any starting belief”"
          wrong="The all-red bag starts at 0%. After 100 reds in a row, its chance will climb."
          right="It stays at 0%, because 0 × anything is 0. A prior of zero is forever."
          why="Give a small chance to every value you cannot rule out."
        />
      </Section>

      <Section id="intervals" title="Credible intervals vs confidence intervals" eyebrow="Interpretation">
        <p>
          “The share is 0.6” hides how unsure you are. So give a range. For Beta(3, 2), the middle 95% of the curve runs from about 0.19 to 0.93. It
          is wide, because you saw only three draws.
        </p>
        <p>
          This is a <strong>95% credible interval</strong>. It says: given the prior and the data, θ is in this range with probability 0.95.
        </p>
        <p>
          A <strong>95% confidence interval</strong> uses no prior. Its promise is about the recipe: repeat the study many times, and about 95% of the
          ranges catch the true θ.
        </p>
        <p>
          The figure compares it with two confidence recipes, Wald and Wilson. Wald is “share ± 1.96 standard errors” (the{" "}
          <strong>standard error</strong> is the usual wobble of the share). Set successes to 0 and watch Wald shrink to nothing.
        </p>
        <CredibleVsConfidence />
        <CompareTable
          head={["", "Credible interval", "Confidence interval"]}
          rows={[
            ["What is treated as random", "The parameter (your uncertainty)", "The data (repeated sampling)"],
            ["Reads as", "P(θ in interval | data) = 95%", "Procedure covers θ 95% of the time"],
            ["Needs a prior", "Yes", "No"],
            ["Small samples", "Sensible, pulled toward the prior", "Can behave badly (Wald at k = 0)"],
          ]}
        />
        <QuickCheck
          question="Which statement is a valid reading of a 95% credible interval [0.31, 0.52]?"
          options={[
            "95% of future experiments will give an estimate in [0.31, 0.52]",
            "Given the model, prior and data, there is a 95% probability that the parameter lies in [0.31, 0.52]",
            "The method that built it catches the truth in 95% of repeated samples, but this one range either does or does not",
            "The true value is 0.415 with 95% probability",
          ]}
          answer={1}
          explanation="A credible interval is a direct chance statement about the parameter, given your prior and data. The third option describes a confidence interval, which is a promise about the method."
        />
      </Section>

      <Section id="predictive" title="Posterior predictive" eyebrow="Prediction">
        <p>
          What is the chance that the next sweet is red? You might trust only the favourite bag, with 3 red, and say 75%. But the other bags are still
          possible. Count each bag&apos;s answer by its chance:
        </p>
        <p>
          0.15 × 1/4 + 0.40 × 2/4 + 0.45 × 3/4 = <strong>57.5%</strong>
        </p>
        <p>
          This average is the <strong>posterior predictive</strong>. Treating one θ as certain is the <strong>plug-in</strong> way. For Beta(3, 2)
          and two more draws, compare them. The plug-in uses θ = 0.6.
        </p>
        <CompareTable
          head={["Reds in next 2", "0", "1", "2"]}
          rows={[
            ["Plug-in", "16%", "48%", "36%"],
            ["Predictive", "20%", "40%", "40%"],
          ]}
          caption="The predictive puts more on the ends, because θ is unsure."
        />
        <p>
          The predictive count follows the <strong>beta-binomial</strong> distribution. It is at least as spread out as a binomial with the same average.
        </p>
        <Formula
          tex={String.raw`p(\tilde k\mid k)=\int_0^1 \binom{m}{\tilde k}\theta^{\tilde k}(1-\theta)^{m-\tilde k}\,\mathrm{Beta}(\theta;\alpha',\beta')\,d\theta,\qquad P(\text{next}=H)=\frac{\alpha'}{\alpha'+\beta'}`}
          phoneTex={String.raw`\begin{gathered}p(\tilde k\mid k)=\int_0^1 \binom{m}{\tilde k}\theta^{\tilde k}(1-\theta)^{m-\tilde k}\\ \times\,\mathrm{Beta}(\theta;\alpha',\beta')\,d\theta\\ P(\text{next}=H)=\frac{\alpha'}{\alpha'+\beta'}\end{gathered}`}
          label="Posterior predictive"
          where={[
            [String.raw`\tilde k,\;m`, "heads among the next m flips"],
            [String.raw`\int_0^1 \ldots d\theta`, "add up over every share θ from 0 to 1"],
            [String.raw`\binom{m}{\tilde k}`, "the number of ways to place those heads among m flips"],
            [String.raw`\alpha',\beta'`, "posterior parameters, α + k and β + n − k"],
          ]}
        >
          <strong>In words:</strong> work out the binomial chance for each θ, then average with the posterior as weights. For Beta(3, 2) the next one is
          red with chance 3 ÷ (3 + 2) = 60%. With a flat prior this is <strong>Laplace&apos;s rule of succession</strong>: (k + 1)/(n + 2).
        </Formula>
        <p>Make “flips seen” small, then large.</p>
        <PosteriorPredictive />
        <Callout kind="note" title="Going deeper: one number from a posterior">
          The <strong>MAP</strong> (“maximum a posteriori”) is the θ at the top of the posterior. For the bag it is 0.75. The posterior mean is 0.575,
          because it counts the other bags too.
        </Callout>
      </Section>

      <Section id="ab" title="Bayesian A/B testing" eyebrow="Application">
        <p>
          A shop shows page A to some visitors, page B to others. Which page makes more of them buy? That share is the <strong>conversion rate</strong>,
          and each page (an <strong>arm</strong>) gets its own Beta posterior.
        </p>
        <p>
          The computer then picks one possible rate for A and one for B, many times. This is <strong>Monte Carlo</strong> sampling. Five made-up picks:
        </p>
        <CompareTable
          head={["Pick", "1", "2", "3", "4", "5"]}
          rows={[
            ["A (%)", "10", "11", "9", "10", "12"],
            ["B (%)", "12", "10", "11", "13", "11"],
            ["Lost with B", "0", "1", "0", "0", "1"],
          ]}
        />
        <p>
          B wins 3 of 5, so P(B &gt; A) is about 60%. The <strong>expected loss</strong> of choosing B is what you give up on average: (0 + 1 + 0
          + 0 + 1) ÷ 5 = 0.4 percentage points. The <strong>relative lift</strong> is (B − A) ÷ A.
        </p>
        <p>Add days of visitors. Watch the curves narrow.</p>
        <BayesianAB />
        <Callout kind="tip" title="Decide with loss, not only probability">
          P(B &gt; A) = 90% sounds decisive. But if the loss from shipping a worse B is tiny, shipping can still be right. Many teams set a loss limit in
          advance.
        </Callout>
        <CodeBlock
          lang="python"
          title="Beta-binomial updates and an A/B test in numpy/scipy"
          code={`import numpy as np
from scipy import stats

# The bag: theta is the red share
theta = np.array([0, 0.25, 0.5, 0.75, 1])
belief = np.full(5, 0.2)                      # the prior
for colour in ["red", "red", "yellow"]:
    belief = belief * (theta if colour == "red" else 1 - theta)
    belief = belief / belief.sum()            # rescale to 100%
    print(colour, (100 * belief).round(1))
print("next is red:", round(float(belief @ theta), 3))

# Any share: flat prior, then 2 red and 1 yellow
post = stats.beta(1 + 2, 1 + 1)
low, high = post.interval(0.95)               # 95% credible interval
print("mean", round(post.mean(), 3), "interval", round(low, 3), round(high, 3))

# A coin: prior Beta(2, 2), then 7 heads in 10 flips
a0, b0, k, n = 2, 2, 7, 10
post = stats.beta(a0 + k, b0 + n - k)
low, high = post.interval(0.95)
print("mean", round(post.mean(), 3), "interval", round(low, 3), round(high, 3))

# Heads in the next 20 flips (beta-binomial)
pred = stats.betabinom(20, a0 + k, b0 + n - k)
print("heads", round(pred.mean(), 2), "SD", round(pred.std(), 2))

# A/B test with flat Beta(1, 1) priors
rng = np.random.default_rng(0)
cA, nA, cB, nB = 120, 1200, 141, 1200
A = rng.beta(1 + cA, 1 + nA - cA, 100_000)
B = rng.beta(1 + cB, 1 + nB - cB, 100_000)
print("P(B > A) =", round(float((B > A).mean()), 3))
print("95% interval of the lift:", np.percentile((B - A) / A, [2.5, 97.5]).round(3))
print("expected loss of shipping B:", round(float(np.maximum(A - B, 0).mean()), 5))`}
          output={`red [ 0. 10. 20. 30. 40.]
red [ 0.   3.3 13.3 30.  53.3]
yellow [ 0. 15. 40. 45.  0.]
next is red: 0.575
mean 0.6 interval 0.194 0.932
mean 0.643 interval 0.386 0.861
heads 12.86 SD 3.23
P(B > A) = 0.915
95% interval of the lift: [-0.066  0.479]
expected loss of shipping B: 0.00049`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Bayes' rule in one line?", back: "Posterior ∝ likelihood × prior.\nMultiply each old chance by how well it fits the data, then rescale to 100%." },
            { front: "How do you update a Beta(α, β) prior with k heads in n flips?", back: "Beta(α + k, β + n − k): add heads to α and tails to β." },
            { front: "Chance that the next flip is heads, with a Beta(α, β) posterior?", back: "α ÷ (α + β). With a flat Beta(1, 1) start this is (k + 1) ÷ (n + 2)." },
            { front: "Why do two people with different priors usually end up agreeing?", back: "The prior's weight is (α + β) ÷ (α + β + n). As the data count n grows, it goes to 0." },
            {
              front: "Why is the predictive spread wider than the plug-in spread?",
              back: "The plug-in treats one θ as certain. The predictive also counts your doubt about θ.",
            },
            { front: "Does a 95% confidence interval hold θ with 95% chance?", back: "No. 95% of ranges built that way catch θ. The direct 95% chance for θ is a credible interval." },
            { front: "Will enough data revive a value that has a prior of 0?", back: "No. 0 × any likelihood is still 0. Keep a small chance for everything you cannot rule out." },
            {
              front: "Bag chances 0, 15, 40, 45, 0% for 0 to 4 red (of 4). Next is red?",
              back: "0.15 × 1/4 + 0.40 × 2/4 + 0.45 × 3/4 = 57.5%. Not 75%, which trusts only the favourite bag.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/bayes-theorem", title: "Bayes' theorem", why: "The same rule for a medical test." },
            { href: "/statistics/maximum-likelihood", title: "Maximum likelihood", why: "The same bag, with no prior." },
            { href: "/statistics/confidence-intervals", title: "Confidence intervals", why: "The other kind of 95% range." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Posterior ∝ likelihood × prior", body: "Multiply, then rescale to 100%. The rescaling constant is rarely needed. Conjugate pairs give a direct formula." },
            { title: "Beta-binomial", body: "Beta(α, β) plus k heads in n flips gives Beta(α + k, β + n − k). The prior is α + β imaginary flips." },
            { title: "Shrinkage", body: "Posterior mean mixes the prior mean and k/n. The data weight n/(α + β + n) tends to 1." },
            { title: "Credible vs confidence", body: "Credible: a chance for θ. Confidence: how often the method catches θ." },
            { title: "Predictive and A/B", body: "Average over the posterior, not one plug-in value. For A/B, sample both to get P(B > A), lift and expected loss." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            q: "State Bayes' theorem for a parameter and name each term.",
            level: "Easy",
            a: (
              <p>
                <strong>In short:</strong> new belief is old belief times fit, rescaled. p(θ | D) = p(D | θ) p(θ) / p(D). The prior p(θ) is belief
                before data. The likelihood p(D | θ) scores how well θ explains the data. p(D) is the normalizing constant. The posterior p(θ | D) is
                the updated belief.
              </p>
            ),
          },
          {
            q: "You have a Beta(2, 8) prior on a click rate and see 5 clicks in 20 impressions. What is the posterior and its mean?",
            level: "Easy",
            a: (
              <>
                <p>
                  <strong>In short:</strong> add the clicks and non-clicks to the two numbers.
                </p>
                <p>
                  Beta(2 + 5, 8 + 15) = Beta(7, 23), with mean 7/30 ≈ 0.233. That is between the prior mean 0.2 and the MLE 0.25, closer to the MLE:
                  20 real views outweigh 10 imaginary ones.
                </p>
              </>
            ),
          },
          {
            q: "How does the choice of prior affect the result as data accumulate?",
            level: "Medium",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it matters less and less.
                </p>
                <p>
                  The posterior mean gives the prior the weight (α + β)/(α + β + n), so its influence fades like 1/n. With enough data, reasonable priors
                  give nearly identical posteriors. The exceptions are priors that give zero probability to the truth, and tiny datasets where the prior
                  dominates.
                </p>
              </>
            ),
          },
          {
            q: "Explain the difference between a credible interval and a confidence interval, and when they roughly agree.",
            level: "Medium",
            a: (
              <>
                <p>
                  <strong>In short:</strong> one is a chance statement about the parameter, the other is about the method.
                </p>
                <p>
                  A credible interval holds the parameter with a stated posterior probability. A confidence interval promises long-run coverage; one
                  computed interval either holds the truth or not.
                </p>
                <p>
                  With lots of data and a diffuse (nearly flat) prior, the posterior is close to a bell curve centred at the MLE. Then the two intervals
                  nearly match in numbers, though their meanings stay different.
                </p>
              </>
            ),
          },
          {
            q: "How would you run a Bayesian A/B test and what decision rule would you use?",
            level: "Medium",
            a: (
              <>
                <p>
                  <strong>In short:</strong> get a posterior for each page, compare random draws, and ship when the expected loss is small.
                </p>
                <p>
                  Model each arm&apos;s conversions as binomial with a Beta prior. Each posterior is then Beta(α + conversions, β + failures). Draw many
                  samples from both. Compute P(B &gt; A), the credible interval of the relative lift, and the expected loss of choosing B. Ship when the
                  expected loss is below a limit agreed in advance.
                </p>
                <p>
                  The posterior is meaningful at any time, so watching it is less awkward than with p-values planned for one fixed sample size. Stopping
                  rules still need care, and priors should be sensible.
                </p>
              </>
            ),
          },
          {
            q: "Why is the posterior predictive wider than a plug-in prediction, and what is MAP versus the posterior mean?",
            level: "Hard",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the predictive also counts your doubt about θ. MAP is the peak of the posterior, the mean is its average.
                </p>
                <p>
                  The plug-in binomial fixes θ at an estimate. The posterior predictive integrates (adds up) over θ, so it adds parameter uncertainty to
                  sampling noise. The result is a beta-binomial with extra variance that shrinks as n grows.
                </p>
                <p>
                  MAP is the posterior mode. For Beta(α&apos;, β&apos;) with both above 1 it is (α&apos; − 1)/(α&apos; + β&apos; − 2). It equals the MLE
                  under a flat prior. It is not invariant to reparameterization: rewrite θ as, say, log-odds and the peak can land elsewhere.
                </p>
                <p>
                  The posterior mean α&apos;/(α&apos; + β&apos;) makes the expected squared error smallest. The posterior median does that for absolute
                  error.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
