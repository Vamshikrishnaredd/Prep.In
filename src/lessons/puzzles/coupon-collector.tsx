import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { RunsHistogram, StageTail, StickerAlbum, Variants } from "./widgets/coupon-collector";

export default function Lesson() {
  return (
    <>
      <Lead>
        You are filling an album with n different stickers, and every pack holds one sticker picked uniformly at
        random. How many packs until the album is full? The answer, n·Hₙ, is a few times larger than most people
        guess, because the last stickers are brutally slow to arrive.
      </Lead>

      <Section id="guess" title="Make your guess first" eyebrow="Basics">
        <p>
          Warm-up with the smallest interesting case: roll a fair die until every face has appeared at least once.
          Commit to a number before you read on.
        </p>
        <QuickCheck
          question="On average, how many rolls of a fair six-sided die until you have seen all six faces?"
          options={["About 6", "About 10", "About 15", "About 36"]}
          answer={2}
          explanation={
            <>
              6·H₆ = 6·(1 + 1/2 + 1/3 + 1/4 + 1/5 + 1/6) = 14.7 rolls. The first face is free (1 roll), the last takes
              6 rolls on average. The derivation below gets this in one line.
            </>
          }
        />
        <p>Now play it yourself. Open packs and watch which stage you are in.</p>
        <StickerAlbum />
        <Callout kind="intuition" title="The key observation: stages">
          Once you hold k distinct stickers, each new pack is a <em>new</em> sticker with probability (n-k)/n. Until
          that happens, every pack is a wasted duplicate. So the whole process splits into n consecutive waiting games,
          one per sticker, and each is just flipping a coin with success probability p = (n-k)/n until it lands
          heads.
        </Callout>
      </Section>

      <Section id="derivation" title="Linearity of expectation over geometric stages" eyebrow="The derivation">
        <p>
          Let T be the total number of draws and Tₖ the number of draws spent in stage k (while you hold k distinct
          stickers, k = 0, 1, ..., n-1). Then T = T₀ + T₁ + ... + Tₙ₋₁. Stage k ends at the first success, so
          Tₖ is geometric with p = (n-k)/n and mean 1/p.
        </p>
        <Formula
          tex={String.raw`\mathbb{E}[T]=\sum_{k=0}^{n-1}\mathbb{E}[T_k]=\sum_{k=0}^{n-1}\frac{n}{n-k}=n\sum_{j=1}^{n}\frac1j=n\,H_n`}
          label="Coupon collector"
          where={[
            ["T_k", "draws spent in stage k, geometric with success probability (n-k)/n"],
            ["H_n", "the n-th harmonic number, 1 + 1/2 + ... + 1/n"],
          ]}
        >
          Linearity of expectation needs no independence assumptions, so the sum is valid however the stages relate.
        </Formula>
        <p>
          For large n use <Tex>{String.raw`H_n \approx \ln n + \gamma + \tfrac{1}{2n}`}</Tex>, with Euler&apos;s constant γ ≈
          0.5772. So <Tex>{String.raw`\mathbb{E}[T]\approx n\ln n+\gamma n+\tfrac12`}</Tex>. For n = 100 that is about
          518.7 draws; for all 365 birthdays to appear among random people, about 2,365 people.
        </p>
        <StageTail />
        <Callout kind="tip" title="Why the tail dominates">
          The last j stages cost exactly n·H_j. With n = 50, the final five stickers account for about half of the
          expected total even though they are 10% of the album. The hardest coupon alone costs n draws on average.
        </Callout>
      </Section>

      <Section id="spread" title="Variance, tails and what really happens" eyebrow="Intermediate">
        <p>
          The stages are independent geometrics, so variances add too. A geometric with success probability p has
          variance (1-p)/p², which gives
        </p>
        <Formula
          tex={String.raw`\operatorname{Var}(T)=\sum_{k=0}^{n-1}\frac{n\,k}{(n-k)^2}=n^2\sum_{j=1}^{n}\frac1{j^2}-nH_n\;\le\;\frac{\pi^2}{6}\,n^2`}
          label="Variance"
        >
          The standard deviation is at most about 1.28·n, while the mean grows like n ln n, so relative fluctuations
          shrink as n grows. For the die: variance ≈ 39, sd ≈ 6.2, against a mean of 14.7.
        </Formula>
        <p>
          A clean tail bound comes from a union bound. After t draws a given coupon is still missing with probability
          (1-1/n)ᵗ ≤ e^(-t/n), so
        </p>
        <Formula
          tex={String.raw`P\big(T>n\ln n+c\,n\big)\;\le\;n\,e^{-(\ln n+c)}=e^{-c}`}
          label="Tail bound"
        >
          More precisely, (T - n ln n)/n converges to a Gumbel law: P(T ≤ n ln n + cn) → exp(-e^(-c)). Fluctuations are
          of order n, and the right tail is only exponentially thin.
        </Formula>
        <RunsHistogram />
        <Callout kind="note" title="Mean versus what you should budget">
          The mean is n·Hₙ, but to be 99% sure of finishing you budget about n ln(100 n), since e^(-c) = 0.01 gives c =
          ln 100 = 4.6. For the die that bound says at most 39 rolls is enough for 99% confidence (it is a union bound,
          so it is conservative).
        </Callout>
      </Section>

      <Section id="variants" title="Variants and follow-ups" eyebrow="Advanced">
        <p>
          Interviewers love to push on the setup. The two classic follow-ups are collecting several copies and
          unequal probabilities, and neither has a one-line answer, so know the shape of the result.
        </p>
        <Variants />
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>m complete sets.</strong> Asymptotically E[T] ≈ n ln n + (m-1) n ln ln n + n(γ - ln (m-1)!). Each
            extra copy costs about n ln ln n, a modest price compared with the first ln n.
          </li>
          <li>
            <strong>Unequal probabilities p₁...pₙ.</strong> Inclusion-exclusion gives the exact value
            <Tex>{String.raw`\mathbb{E}[T]=\sum_{\emptyset\ne S}(-1)^{|S|+1}\big/\textstyle\sum_{i\in S}p_i`}</Tex>. The
            uniform distribution is the best case; any skew makes the wait longer, dominated by the rarest coupon (about
            1/pₘᵢₙ).
          </li>
          <li>
            <strong>Distinct draws in a pack.</strong> Pulling several stickers per pack helps, but the same last
            stages still dominate, so a rough rule is n·Hₙ divided by the pack size (check with simulation).
          </li>
          <li>
            <strong>Expected distinct after t draws:</strong> n(1 - (1-1/n)ᵗ), a one-line indicator argument.
          </li>
        </ul>
      </Section>

      <Section id="ds" title="Where it shows up in data science" eyebrow="Connections">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>A/B bucket coverage.</strong> If users are hashed into n buckets, you need about n ln n users before
            every bucket has been seen once. An experiment with a few hundred users per day can still have empty
            buckets for days.
          </li>
          <li>
            <strong>Hashing and load balancing.</strong> Throwing m keys into n bins uniformly leaves no bin empty only
            once m is around n ln n, which is why a hash table sized to the data still has empty slots.
          </li>
          <li>
            <strong>Random testing and coverage.</strong> If a fuzzer hits each of n equally likely code paths at random,
            full coverage costs n·Hₙ runs, and the last few paths are the ones hidden bugs live in.
          </li>
          <li>
            <strong>Sampling and the unseen.</strong> How many random samples until every category (user segment, class
            label, SKU) appears? Rare categories dominate, the same story as the rare coupon above.
          </li>
        </ul>
        <CodeBlock
          lang="python"
          title="Simulate it"
          code={`import numpy as np

def collect(n, rng):
    seen = np.zeros(n, dtype=bool)
    draws = 0
    while not seen.all():
        seen[rng.integers(n)] = True
        draws += 1
    return draws

rng = np.random.default_rng(0)
n = 6
sims = np.array([collect(n, rng) for _ in range(50_000)])

H = sum(1 / k for k in range(1, n + 1))
print(sims.mean(), n * H)      # both about 14.7
print(sims.std())              # about 6.2 (theory sqrt(39))
print((sims > n * np.log(n) + 2 * n).mean())  # empirical tail, below e**-2 = 0.135`}
        />
      </Section>

      <Section id="interview" title="How to talk through it" eyebrow="Interview">
        <StepsList
          items={[
            { title: "Restate and sanity-check", body: "n equally likely coupons, draw with replacement, want expected draws to see all. For n = 1 the answer is 1; for n = 2 it is 3." },
            { title: "Split into stages", body: "While you have k distinct, a draw is new with probability (n-k)/n. Each stage is geometric." },
            { title: "Add by linearity", body: "Expected time is n/(n-k) per stage; summing gives n·Hₙ. Say out loud that no independence is needed for the expectation." },
            { title: "Give the number", body: "Use Hₙ ≈ ln n + γ: for a die 14.7, for 100 coupons about 519." },
            { title: "Offer the tail", body: "Mention variance below π²n²/6 and the union bound P(T > n ln n + cn) ≤ e^(-c), then volunteer a variant." },
          ]}
        />
        <Callout kind="pitfall" title="Common slips">
          Using p = 1/n for every stage (that is waiting for one specific coupon, not any new one); forgetting that the
          sum starts at k = 0; and answering n ln n without the γn term, which is off by 0.58n.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Stages", body: "With k coupons held, the next new one arrives after a geometric wait with p = (n-k)/n, mean n/(n-k)." },
            { title: "Expectation", body: "E[T] = n·Hₙ ≈ n ln n + γn + 1/2. Die: 14.7. Hundred coupons: about 519." },
            { title: "Last coupons dominate", body: "The last j stages cost n·H_j; the final one costs n draws on average." },
            { title: "Spread", body: "Var(T) = n²Σ1/j² - nHₙ ≤ π²n²/6, and P(T > n ln n + cn) ≤ e^(-c); T concentrates near n ln n up to order-n noise." },
            { title: "Variants", body: "m copies adds about n ln ln n per extra copy; unequal probabilities only increase the wait (uniform is the minimum)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            q: "How many rolls of a fair die, on average, until every face has shown up?",
            a: "6(1 + 1/2 + 1/3 + 1/4 + 1/5 + 1/6) = 14.7. Stage waits are 1, 1.2, 1.5, 2, 3, 6 for the 1st through 6th new face.",
            level: "Easy",
          },
          {
            q: "Why does the last coupon take so long compared with the first?",
            a: "With k coupons held, a draw is new with probability (n-k)/n, so the wait is n/(n-k). The first is 1 draw; the last is n draws on average. The last j stages cost n·H_j, which is a large share of the total.",
            level: "Easy",
          },
          {
            q: "The stages are not really separate experiments on the same draws. Why can you still add their expectations?",
            a: "Linearity of expectation holds for any random variables, dependent or not. Here T is literally the sum of the stage lengths, and each stage length is geometric with its own success probability. Independence is only needed later for the variance.",
            level: "Medium",
          },
          {
            q: "After t draws, what is the expected number of distinct coupons seen?",
            a: "Coupon i is missed with probability (1-1/n)^t, so by indicators the expected number seen is n(1 - (1-1/n)^t) ≈ n(1 - e^(-t/n)). Setting this to n - 1/2 gives t ≈ n ln(2n), the same scale as n ln n.",
            level: "Medium",
          },
          {
            q: "How many draws guarantee, with 99% probability, that all n coupons have appeared?",
            a: "Union bound: P(some coupon missing after t draws) ≤ n e^(-t/n). Setting this to 0.01 gives t = n ln(100n). For a die that is 6 ln 600 ≈ 38.4, so 39 rolls suffice. It is a bound, not exact; simulation shows the true 99th percentile is somewhat lower.",
            level: "Hard",
          },
          {
            q: "What changes if you need m copies of each coupon, or the coupons are not equally likely?",
            a: "For m copies, E[T] ≈ n ln n + (m-1) n ln ln n + n(γ - ln (m-1)!); no clean closed form, simulate to check. For unequal probabilities, E[T] = Σ over nonempty subsets S of (-1)^(|S|+1)/p(S) by inclusion-exclusion. The uniform case is the fastest and the rarest coupon dominates, roughly 1/p_min.",
            level: "Hard",
          },
        ]}
      />
    </>
  );
}
