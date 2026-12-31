import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { RunsHistogram, StageTail, StickerAlbum, Variants } from "./widgets/coupon-collector";

/** Average boxes spent waiting for each of 3 toys: 1, 1.5 and 3. 1 box = 30 px. */
function ThreeWaitsPicture() {
  return (
    <svg
      viewBox="0 0 240 160"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three bars for 3 toys: the first new toy takes 1 box, the second 1.5 boxes, the third 3 boxes, 5.5 boxes in all"
    >
      <rect x={25} y={90} width={50} height={30} rx={3} fill="#a5b4fc" />
      <rect x={95} y={75} width={50} height={45} rx={3} fill="#818cf8" />
      <rect x={165} y={30} width={50} height={90} rx={3} fill="#4f46e5" />
      <line x1={15} y1={120} x2={225} y2={120} stroke="#a1a1aa" strokeWidth={1.5} />
      <g fontSize={11} textAnchor="middle" fill="#18181b">
        <text x={50} y={83}>1 box</text>
        <text x={120} y={68}>1.5</text>
        <text x={190} y={23}>3</text>
        <text x={50} y={134}>1st toy</text>
        <text x={120} y={134}>2nd toy</text>
        <text x={190} y={134}>3rd toy</text>
        <text x={120} y={154} textAnchor="middle" fontWeight={700}>1 + 1.5 + 3 = 5.5 boxes</text>
      </g>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Every box of cereal has one toy inside. There are several different toys, and you want all of them. Each box holds any one of them with
          the same chance, whatever you got before. How many boxes will you open, on average, until you have the full set?
        </p>
        <p>
          This puzzle is called the <strong>coupon collector</strong>. “Coupon” means the thing you collect: a toy, a sticker, a face of a die.
          Most people guess too low.
        </p>
      </Lead>

      <BigIdea
        hook="Cut the collection into waits: one wait for each new toy. Find each average wait, then add them."
        because="The fewer toys you are missing, the more boxes hold one you already have. So each wait is longer than the one before."
      >
        <ThreeWaitsPicture />
      </BigIdea>

      <Section id="by-hand" title="Two toys, then three" eyebrow="Start here">
        <p>
          Start with 2 different toys. “On average” means: repeat the whole collection very many times, and take the mean number of boxes.
        </p>
        <StepsList
          items={[
            { title: "The first toy", body: "The first box always brings a new toy. That is 1 box." },
            {
              title: "The second toy",
              body: "Now only every second box is the missing toy, on average. Open 100 boxes and about 50 of them are hits. So one hit costs 100 ÷ 50 = 2 boxes.",
            },
            { title: "Add", body: "1 + 2 = 3 boxes for both toys." },
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Now there are 3 toys. How much of all your boxes go into waiting for the very last toy?"
          options={["About a third: it is 1 toy of 3", "Under a third", "More than half", "Almost all of them"]}
          answer={2}
          explanation="More than half: 3 boxes out of 5.5 on average. The table shows each wait."
        />
        <CompareTable
          head={["Toy you wait for", "Chance", "Boxes"]}
          rows={[
            ["1st new", "3 of 3", "1"],
            ["2nd new", "2 of 3", "1.5"],
            ["3rd new", "1 of 3", "3"],
            ["All three", "", "5.5"],
          ]}
          caption="“Chance” is the chance that one box brings something new. “Boxes” is the average wait."
        />
        <p>
          Why 1.5? In 300 boxes, about 200 bring something new, and 300 ÷ 200 = 1.5. So turn the chance upside down.
        </p>
        <Trap
          title="“3 toys, so about 3 boxes”"
          wrong="There are 3 toys and each box gives 1 toy, so 3 boxes should do it."
          right="Repeats waste boxes. The average is 1 + 1.5 + 3 = 5.5 boxes."
          why="3 boxes are enough only if no toy repeats. That happens with chance 3/3 × 2/3 × 1/3 = 2/9."
        />

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Number of different toys", "number of coupons", "n"],
            ["Toys you already hold", "collected so far", "k"],
            ["The wait for one new toy", "a stage", "Tₖ"],
            ["All the boxes you opened", "total draws", "T"],
            ["Average over very many tries", "expected value", "E[ ]"],
            ["1 ÷ chance = average wait", "geometric wait", "1/p"],
            ["Adding the average waits", "linearity of expectation", "E[T]"],
          ]}
        />
        <p>
          A <strong>geometric wait</strong> means this: you try again and again, each try works with the same chance p, and tries do not affect each
          other. You count tries up to the first success. Its average is 1/p. Each toy is one <strong>draw</strong>.
        </p>
        <p>
          Also, 5.5 = 3 × (1 + 1/2 + 1/3). The bracket is the <strong>harmonic number</strong> H₃, and Hₙ = 1 + 1/2 + … + 1/n.
        </p>
      </Section>

      <Section id="guess" title="Make your guess first" eyebrow="Basics">
        <p>Now a bigger case: roll a fair die until every face has shown up at least once. Guess a number before you read on.</p>
        <QuickCheck
          kind="predict"
          question="On average, how many rolls of a fair six-sided die until you have seen all six faces?"
          options={["About 6", "About 10", "About 15", "About 36"]}
          answer={2}
          explanation={
            <>
              6·H₆ = 6·(1 + 1/2 + 1/3 + 1/4 + 1/5 + 1/6) = 14.7 rolls. The first face is free (1 roll), the last takes
              6 rolls on average. It is the toy puzzle with 6 toys.
            </>
          }
        />
        <p>
          It is the 3-toy trick, only bigger. Now open packs and watch the orange bars.
        </p>
        <StickerAlbum />
        <Callout kind="intuition" title="The key idea: stages">
          Holding k different stickers, you get a new one with chance p = (n − k)/n. So the job is n waits in a row. Each is like tossing a coin
          until heads, where heads has chance p.
        </Callout>
      </Section>

      <Section id="derivation" title="Add up the waits" eyebrow="The derivation">
        <p>
          Call the total number of packs T. Call the packs spent while you hold k stickers Tₖ, for k = 0, 1, …, n − 1. Then T = T₀ + T₁ + … +
          Tₙ₋₁. The average of a sum is the sum of the averages. This is <strong>linearity of expectation</strong>.
        </p>
        <Formula
          tex={String.raw`\mathbb{E}[T]=\sum_{k=0}^{n-1}\mathbb{E}[T_k]=\sum_{k=0}^{n-1}\frac{n}{n-k}=n\sum_{j=1}^{n}\frac1j=n\,H_n`}
          label="Coupon collector"
          where={[
            [String.raw`\mathbb{E}[\,]`, "the average over very many tries"],
            [String.raw`\textstyle\sum`, "add up all the terms"],
            ["T_k", "packs spent while you hold k stickers"],
            ["n/(n-k)", "1 divided by the chance (n − k)/n"],
            ["H_n", "the harmonic number 1 + 1/2 + … + 1/n"],
          ]}
        >
          <strong>In words:</strong> add the average waits. For 3 toys, the waits are 3/3, 3/2 and 3/1. That is 1 + 1.5 + 3 = 5.5 = 3 × H₃.
        </Formula>
        <p>
          For a large n you do not need to add all the fractions. Here ln is the natural logarithm, and γ (“gamma”, about 0.5772) is a fixed
          number called Euler&apos;s constant.
        </p>
        <Formula
          label="Shortcut for large n"
          tex={String.raw`H_n\approx\ln n+\gamma+\tfrac{1}{2n}\quad\Rightarrow\quad\mathbb{E}[T]\approx n\ln n+\gamma n+\tfrac12`}
        >
          <strong>In words:</strong> for n = 100: 460.5 + 57.7 + 0.5 = 518.7 packs. For all 365 birthdays to appear, you need about 2,365 random
          people, if all birthdays are equally likely.
        </Formula>
        <p>Move the slider to color the last few stages red.</p>
        <StageTail />
        <Callout kind="tip" title="Why the end takes most of the time">
          The last j stages cost n × H<sub>j</sub>. With n = 50, the last five stickers (10% of the album) take about half of all packs.
        </Callout>
      </Section>

      <Section id="spread" title="How far can one try be from the average?" eyebrow="Intermediate">
        <p>
          One run can be much faster or slower than average. The <strong>variance</strong> is the average squared distance from the mean. Its square root is the <strong>standard deviation</strong> (sd), a typical distance.
        </p>
        <p>
          A geometric wait with chance p has variance (1 − p)/p². The stages do not affect each other (they are <strong>independent</strong>), so
          their variances add.
        </p>
        <Formula
          tex={String.raw`\operatorname{Var}(T)=\sum_{k=0}^{n-1}\frac{n\,k}{(n-k)^2}=n^2\sum_{j=1}^{n}\frac1{j^2}-nH_n\;\le\;\frac{\pi^2}{6}\,n^2`}
          label="Variance"
        >
          <strong>In words:</strong> for 3 toys, the stages give 0 + 0.75 + 6 = 6.75, so the sd is about 2.6. For the die, the variance is about
          39 and the sd about 6.2, against a mean of 14.7.
        </Formula>
        <p>The sd is at most about 1.28 × n. The mean grows faster, like n ln n.</p>
        <p>
          How likely is a very long run? After t packs, one given sticker is still missing with chance (1 − 1/n)ᵗ. This is at most e^(−t/n), where
          e is about 2.718. There are n stickers, so add this chance n times. The sum can only be too big, never too small. This is the{" "}
          <strong>union bound</strong>.
        </p>
        <Formula
          tex={String.raw`P\big(T>n\ln n+c\,n\big)\;\le\;n\,e^{-(\ln n+c)}=e^{-c}`}
          label="Tail bound"
          where={[
            ["P(\\,)", "the chance of what is inside"],
            ["c", "how many extra rounds of n packs you allow"],
          ]}
        >
          <strong>In words:</strong> the chance of needing more than n ln n + cn packs is at most e^(−c). For the die and c = 2: 10.75 + 12 = 22.75
          rolls, and the chance of needing more is at most 13.5%.
        </Formula>
        <p>Add many runs, then move the tail marker.</p>
        <RunsHistogram />
        <Callout kind="note" title="Average is not a budget">
          To be 99% sure of finishing, plan for about n ln(100n), which is c = ln 100 ≈ 4.6. For the die, 39 rolls are enough. The true number is
          a bit lower: 36.
        </Callout>
        <Callout kind="note" title="Going deeper: the exact shape for large n">
          As n grows, the chance P(T ≤ n ln n + cn) tends to exp(−e^(−c)). This shape is called the <strong>Gumbel law</strong>. The spread is of
          size n, and the chance of very long runs falls exponentially.
        </Callout>
      </Section>

      <Section id="variants" title="Variants and follow-ups" eyebrow="Advanced">
        <p>
          Interviewers often ask for several copies of each, or make some stickers rare. Neither answer is as neat as n × Hₙ. Try both.
        </p>
        <Variants />
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>m complete sets.</strong> For large n, each extra copy costs about n ln ln n more packs (ln of ln n). That is small next to the
            n ln n of the first set.
          </li>
          <li>
            <strong>Unequal chances.</strong> Equal chances give the shortest wait. A rare sticker with chance p<sub>min</sub> needs at least
            1/p<sub>min</sub> packs on average. If it is far rarer than the rest, it decides most of the total.
          </li>
          <li>
            <strong>Several different stickers per pack.</strong> You need fewer packs, but the end is still slow. A rough rule is n × Hₙ divided by
            the pack size. Check it by simulation (let the computer play many times).
          </li>
          <li>
            <strong>Different stickers after t packs.</strong> On average n(1 − (1 − 1/n)ᵗ). Each sticker is present with chance 1 − (1 − 1/n)ᵗ,
            and you add these n chances.
          </li>
        </ul>
        <Callout kind="note" title="Going deeper: the two formulas">
          <p>For m copies and large n: E[T] ≈ n ln n + (m − 1) n ln ln n + n(γ − ln (m − 1)!).</p>
          <p>
            For unequal chances, <strong>inclusion–exclusion</strong> gives an exact sum over every non-empty group S of stickers:
          </p>
          <Tex>{String.raw`\mathbb{E}[T]=\sum_{\emptyset\ne S}(-1)^{|S|+1}\big/\textstyle\sum_{i\in S}p_i`}</Tex>
        </Callout>
      </Section>

      <Section id="ds" title="Where it shows up in data science" eyebrow="Connections">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>A/B test groups.</strong> Say users are sent at random into n buckets (groups). You need about n ln n users before no bucket is
            empty. With 1,000 buckets and 300 users a day, that takes weeks.
          </li>
          <li>
            <strong>Hashing and load balancing.</strong> Throw m keys at random into n bins. All bins get something only when m is around n ln n. So a
            hash table as big as its data still has empty slots.
          </li>
          <li>
            <strong>Random testing.</strong> A fuzzer is a tool that throws random inputs at a program. If each run hits one of n equally likely code
            paths, covering all of them costs n × Hₙ runs on average.
          </li>
          <li>
            <strong>Sampling.</strong> How many random samples until every category (user type, label, product) appears? Rare categories take the
            longest, like the rare sticker.
          </li>
        </ul>
        <p>
          This code plays the die game, then the 3-toy game, 50,000 times each. <code>rng.integers(n)</code> picks a whole number from 0 to n − 1.
        </p>
        <CodeBlock
          lang="python"
          title="Simulate it"
          code={`import numpy as np

def collect(n, rng):
    seen = np.zeros(n, dtype=bool)   # n times False
    draws = 0
    while not seen.all():
        seen[rng.integers(n)] = True
        draws += 1
    return draws

rng = np.random.default_rng(0)      # fixed seed: same output each run
n = 6
sims = np.array([collect(n, rng) for _ in range(50_000)])

H = sum(1 / k for k in range(1, n + 1))
print(sims.mean(), n * H)
print(sims.std())
print((sims > n * np.log(n) + 2 * n).mean())   # share of long runs

toys = np.array([collect(3, rng) for _ in range(50_000)])
print(toys.mean())`}
          output={`14.70268 14.7
6.246128466306149
0.10538
5.51246`}
        />
        <p>
          <strong>In words:</strong> the die needs 14.70 rolls on average (theory 14.7), with sd 6.2. About 10.5% of runs pass 22.75 rolls, under
          the 13.5% bound. Three toys need 5.51 boxes, close to 5.5.
        </p>
      </Section>

      <Section id="interview" title="How to talk through it" eyebrow="Interview">
        <StepsList
          items={[
            { title: "Restate and check small cases", body: "n equally likely coupons, repeats allowed, count draws until you see all. For n = 1 the answer is 1. For n = 2 it is 3." },
            { title: "Split into stages", body: "While you hold k different ones, a draw is new with chance (n − k)/n. Each stage is a geometric wait." },
            { title: "Add the averages", body: "Each stage costs n/(n − k) on average. The sum is n × Hₙ. Say that adding averages needs no independence." },
            { title: "Give the number", body: "Use Hₙ ≈ ln n + γ, plus 1/2 in the total. For a die it is 14.7. For 100 coupons it is about 519." },
            { title: "Talk about spread", body: "The variance is below π²n²/6, and P(T > n ln n + cn) ≤ e^(−c). Then offer a variant." },
          ]}
        />
        <Trap
          title="“each new one is a 1 in n chance”"
          wrong="Each new toy has chance 1/3, so each wait is 3 boxes: 3 × 3 = 9."
          right="Any missing toy will do. The chances are 3/3, 2/3, 1/3, so the waits are 1, 1.5 and 3: total 5.5."
          why="1/n is the chance of one particular toy. Only the last stage is like that."
        />
        <p>Two more slips: forgetting stage k = 0, and answering only n ln n, which misses about 0.58 × n.</p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Average draws to collect all n equally likely coupons?", back: "n × Hₙ, where Hₙ = 1 + 1/2 + … + 1/n." },
            { front: "You hold k of n. Average wait for a new one?", back: "n ÷ (n − k) draws, because the chance of a new one is (n − k) ÷ n." },
            { front: "Shortcut for n × Hₙ when n is large?", back: "n ln n + 0.58n + 0.5" },
            { front: "Why can you add the average waits?", back: "The average of a sum is the sum of the averages. This holds even if the parts affect each other." },
            { front: "Why is the end of the collection slow?", back: "Few toys are missing, so most boxes are repeats. The very last one costs n boxes on average." },
            { front: "“n toys need about n boxes.” True?", back: "No. Repeats waste boxes. The average is n × Hₙ: for 3 toys it is 5.5." },
            { front: "“Each new toy has chance 1/n.” True?", back: "No. With k held, any of the n − k missing toys counts. Only the last has chance 1/n." },
            { front: "3 toys: average boxes, stage by stage?", back: "1 + 1.5 + 3 = 5.5. The last toy alone takes 3." },
          ]}
        />
        <Connections
          items={[
            { href: "/puzzles/birthday-paradox", title: "Birthday paradox", why: "The flip side: how soon does the first repeat appear?" },
            { href: "/puzzles/coin-flip-sequences", title: "Coin flip sequences", why: "Waiting times again, counted step by step." },
            { href: "/dsa/hash-maps", title: "Hash maps", why: "Keys fall into slots like toys into boxes, so some slots stay empty." },
            { href: "/system-design/load-balancing", title: "Load balancing", why: "Random requests over servers: some get none for a while." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Stages", body: "With k coupons held, the next new one has chance (n − k)/n. The average wait is n/(n − k)." },
            { title: "Average", body: "E[T] = n × Hₙ ≈ n ln n + γn + 1/2. Die: 14.7. 100 coupons: about 519." },
            { title: "The end is slow", body: "The last j stages cost n × H_j. The final one costs n draws on average." },
            { title: "Spread", body: "Var(T) = n²Σ1/j² − nHₙ ≤ π²n²/6. P(T > n ln n + cn) ≤ e^(−c). T stays near n ln n, give or take a few times n." },
            { title: "Variants", body: "Each extra copy adds about n ln ln n (large n). Unequal chances only make the wait longer." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            q: "How many rolls of a fair die, on average, until every face has shown up?",
            a: (
              <>
                <strong>In short:</strong> 14.7 rolls. It is 6(1 + 1/2 + 1/3 + 1/4 + 1/5 + 1/6). The waits for the 1st to 6th new face are 1, 1.2,
                1.5, 2, 3 and 6.
              </>
            ),
            level: "Easy",
          },
          {
            q: "Why does the last coupon take so long compared with the first?",
            a: (
              <>
                <strong>In short:</strong> at the end, almost every draw is a repeat. With k held, a draw is new with chance (n − k)/n, so the wait
                is n/(n − k). The first takes 1 draw and the last takes n on average. The last j stages cost n × H_j.
              </>
            ),
            level: "Easy",
          },
          {
            q: "The stages all come from the same run of draws. Why can you still add their averages?",
            a: (
              <>
                <strong>In short:</strong> averages always add. Linearity of expectation holds for any random values, linked or not. T is the sum of
                the stage lengths, and each is geometric with its own chance. Independence is needed only for adding the variances.
              </>
            ),
            level: "Medium",
          },
          {
            q: "After t draws, how many different coupons have you seen on average?",
            a: (
              <>
                <strong>In short:</strong> n(1 − (1 − 1/n)^t). Coupon i is still missing with chance (1 − 1/n)^t. Add the chance of “seen” over all
                n coupons. This is about n(1 − e^(−t/n)). Setting it to n − 1/2 gives t ≈ n ln(2n), the same scale as n ln n.
              </>
            ),
            level: "Medium",
          },
          {
            q: "How many draws make you 99% sure that all n coupons have appeared?",
            a: (
              <>
                <strong>In short:</strong> about n ln(100n) draws are enough. By the union bound, the chance that something is missing after t
                draws is at most n e^(−t/n). Set this to 0.01. For a die, 6 ln 600 ≈ 38.4, so 39 rolls are enough. It is a bound; the exact answer
                for a die is 36.
              </>
            ),
            level: "Hard",
          },
          {
            q: "What changes if you need m copies of each coupon, or the coupons are not equally likely?",
            a: (
              <>
                <strong>In short:</strong> both make you wait longer. For m copies and large n, E[T] ≈ n ln n + (m − 1) n ln ln n + n(γ − ln (m −
                1)!). There is no neat exact form, so simulate to check. For unequal chances, inclusion–exclusion gives E[T] as the sum over
                non-empty groups S of (−1)^(|S|+1)/p(S). Equal chances are the fastest. A very rare coupon dominates, at about 1/p_min.
              </>
            ),
            level: "Hard",
          },
        ]}
      />
    </>
  );
}
