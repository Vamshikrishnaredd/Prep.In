import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { MakeYourGuess } from "./widgets/_shared-b";
import { BottleLab, DecodeChallenge, TastingPlanGame, TwoPoisons, TwoRoundsTernary } from "./widgets/poisoned-wine";

export default function PoisonedWine() {
  return (
    <>
      <Lead>
        <p>
          The poisoned-wine puzzle is the cleanest interview test of whether you can see information as bits. The number itself (10) matters less than the
          two arguments behind it: a <strong>construction</strong> (label the bottles in binary) and a <strong>lower bound</strong> (count the possible
          outcomes). Own both and you can handle every follow-up: more time, two poisoned bottles, testers who must survive, unreliable results.
        </p>
      </Lead>

      <Section id="the-puzzle" title="The puzzle" eyebrow="Basics">
        <p>
          A king has <strong>1000 bottles</strong> of wine for a feast tomorrow. Exactly one is poisoned. The poison kills anyone who drinks even a drop, but
          only after about <strong>24 hours</strong>, with no symptoms before that. The feast is in a little over 24 hours, so there is time for exactly one
          round of tasting. What is the smallest number of testers that guarantees you find the poisoned bottle?
        </p>
        <Callout kind="definition" title="Rules worth confirming out loud">
          <p>
            Exactly one bottle is poisoned. A sip is enough to die. A tester may sip from as many bottles as you like. All sips happen at once, and you only
            learn who died, not when or how much they drank.
          </p>
        </Callout>
        <MakeYourGuess
          question="How many testers does the king need to be certain which of the 1000 bottles is poisoned?"
          min={1}
          max={1000}
          initial={100}
          log
          answer={10}
          tolerance={0.001}
          typical={<>The most common first answers are 999 (one tester per bottle) and &quot;about 100&quot;.</>}
          reveal={
            <>
              <strong>10 testers.</strong> Each sips from about half the bottles at once, and the pattern of who dies spells the bottle&apos;s number in
              binary. And no plan can use 9: nine testers can only die in 2⁹ = 512 different patterns, fewer than 1000 bottles. The rest of the lesson builds
              both halves of that answer.
            </>
          }
        />
        <p>
          Shrink the problem until it&apos;s obvious. With <strong>2 bottles</strong>, one tester sips bottle B: dies means B, survives means A. With{" "}
          <strong>4 bottles</strong>, two testers suffice: one sips C and D, the other sips B and D. Each of the four death patterns (nobody, only the second,
          only the first, both) names a different bottle. Every new tester doubles the number of patterns. Try designing a plan yourself:
        </p>
        <TastingPlanGame />
      </Section>

      <Section id="binary" title="Binary labels: the 10-tester plan" eyebrow="Core">
        <p>
          The game reveals the trick: a tasting plan <em>is</em> a code. Each bottle&apos;s column (who sips it) is the set of testers who die if that bottle
          is poisoned, so every bottle needs a different column. The most natural way to give 1000 bottles different 10-bit columns is to number them{" "}
          <strong>0 to 999 in binary</strong>.
        </p>
        <Formula
          label="The plan and its decoder"
          tex={String.raw`\text{tester } t \text{ sips bottle } b \iff \text{bit } t \text{ of } b = 1, \qquad b^{\star} = \sum_{t=0}^{9} 2^{t}\,[\,T_t \text{ died}\,]`}
          where={[
            [String.raw`t = 0,\dots,9`, "tester index = bit position"],
            [String.raw`2^t`, "the weight of tester t"],
            [String.raw`[\,T_t \text{ died}\,]`, "1 if tester t died, 0 if alive"],
            [String.raw`b^{\star}`, "the poisoned bottle"],
          ]}
        >
          Since 2<sup>10</sup> = 1024 ≥ 1000, every label from 0 to 999 fits in 10 bits. The poisoned bottle kills exactly the testers at its 1-bits, so the
          dead testers literally write its label.
        </Formula>
        <BottleLab />
        <QuickCheck
          question="Bottle #37 is poisoned. Under the binary plan, which testers die?"
          options={["T5, T2 and T0", "T3 and T7 (the digits of 37)", "T1, T3 and T6", "Only T0, because 37 is odd"]}
          answer={0}
          explanation={
            <>
              37 = 32 + 4 + 1 = 100101₂, whose 1-bits are at positions 5, 2 and 0. Being odd only tells you T0 dies; the other bits decide the rest.
            </>
          }
        />
        <CodeBlock
          title="The plan in a few lines"
          code={`def tasting_plan(n_bottles):
    k = (n_bottles - 1).bit_length()        # ceil(log2 n) = 10 for 1000
    # tester t sips every bottle whose label has bit t set
    return [[b for b in range(n_bottles) if b >> t & 1] for t in range(k)]

def decode(dead):                           # dead = set of tester indices
    return sum(1 << t for t in dead)        # dead = 1, alive = 0

plan = tasting_plan(1000)
print(len(plan), [len(sips) for sips in plan])
print(decode({9, 5, 2}))`}
          highlightLines={[4, 7]}
          output={`10 [500, 500, 500, 496, 496, 488, 488, 488, 488, 488]
548`}
        />
        <p>
          Notice the tasting is balanced: every tester sips roughly half the bottles. That&apos;s no accident. A tester who sips half the bottles has a 50/50
          chance of dying, which is exactly when their result carries a full bit of information.
        </p>
        <DecodeChallenge />
      </Section>

      <Section id="lower-bound" title="Why 10 is the minimum" eyebrow="The math">
        <p>
          The construction shows 10 testers are <em>enough</em>. The interviewer will then ask why 9 aren&apos;t. The answer is a counting argument that
          works for every possible plan, however clever:
        </p>
        <StepsList
          items={[
            { title: "Each tester ends in one of 2 states", body: "Dead or alive. That's all the king observes." },
            { title: "k testers give at most 2ᵏ outcomes", body: "An outcome is the set of dead testers: there are 2ᵏ subsets." },
            {
              title: "A plan works only if different bottles give different outcomes",
              body: "If two bottles produced the same deaths you couldn't tell them apart. So you need at least as many outcomes as bottles (pigeonhole).",
            },
            { title: "So 2ᵏ ≥ 1000, i.e. k ≥ 10", body: "2⁹ = 512 < 1000 ≤ 1024 = 2¹⁰." },
          ]}
        />
        <Formula
          label="Minimum testers, one round"
          tex={String.raw`k_{\min} = \lceil \log_2 N \rceil, \qquad \lceil \log_2 1000 \rceil = \lceil 9.966 \rceil = 10`}
        />
        <Callout kind="intuition">
          <p>
            Each tester answers one yes/no question in parallel: &quot;is bit t of the poisoned bottle a 1?&quot;. Pinning down one of 1000 equally likely
            bottles takes <Tex>{String.raw`\log_2 1000 \approx 9.97`}</Tex> bits of information, and a dead-or-alive result can deliver at most one bit. Ten
            questions, ten bits.
          </p>
        </Callout>
        <QuickCheck
          question="With 10 testers and one round, what is the largest number of bottles you can handle?"
          options={["1000", "1023, since 'nobody dies' is wasted", "1024", "2048"]}
          answer={2}
          explanation={
            <>
              All 2¹⁰ = 1024 death patterns are usable, including &quot;nobody dies&quot;: that pattern names bottle #0, the one bottle nobody tastes. Silence is
              an outcome too.
            </>
          }
        />
        <SubHeading>Fewer testers means more funerals</SubHeading>
        <p>
          Ten testers is the minimum headcount, but the binary plan kills about five of them. If the king cares about deaths, he can trade headcount for
          lighter codes (labels with fewer 1s):
        </p>
        <CompareTable
          head={["Plan", "Testers", "Worst-case deaths", "Average deaths"]}
          rows={[
            ["One tester per bottle (bottle 999 untested)", "999", "1", "0.999"],
            ["Labels with at most two 1s", "45", "2", "1.95"],
            ["Binary labels 0–999", "10", "9 (e.g. #511 = 111111111₂)", "4.93"],
          ]}
          caption="With ≤ 2 deaths allowed you need 1 + k + C(k, 2) ≥ 1000 labels: k = 44 gives 991, k = 45 gives 1036."
        />
      </Section>

      <Section id="two-rounds" title="More time: two rounds and base 3" eyebrow="Advanced">
        <p>
          Suppose the feast is in 48 hours instead of 24. Now a tester has <strong>three</strong> distinguishable fates: dies on day 1, dies on day 2, or
          survives. Label the bottles in base 3: digit 2 means &quot;sip on day 1&quot;, digit 1 means &quot;sip on day 2 (if still alive)&quot;, digit 0
          means &quot;never sip&quot;. Testers who die on day 1 can&apos;t drink on day 2, but that costs nothing: their digit is already known to be 2.
        </p>
        <TwoRoundsTernary />
        <Formula
          label="Minimum testers with r rounds"
          tex={String.raw`(r+1)^k \ge N \;\Longrightarrow\; k_{\min} = \lceil \log_{r+1} N \rceil:\quad r=1 \to 10,\;\; r=2 \to 7,\;\; r=3 \to 5,\;\; r=9 \to 3`}
        >
          The counting argument is the same: with r rounds a tester&apos;s outcome is &quot;died after round j&quot; for j = 1…r, or &quot;survived&quot;, so
          r + 1 outcomes. For 1000 bottles: 3⁶ = 729 is too few and 3⁷ = 2187 is enough, so 7 testers.
        </Formula>
        <Callout kind="example" title="Variant: testers with a precise delay">
          <p>
            If the poison acts after <em>exactly</em> 24 hours and you can see the time of death to the minute, timing itself carries information. With 25
            hours available, a tester can sip a different batch every minute for an hour: the minute they die tells you which batch held the poison, and
            surviving means none did. That is 61 outcomes per tester, so 2 testers cover 61² = 3721 bottles. Real poisons aren&apos;t that punctual, which is
            why the classic version allows a single round.
          </p>
        </Callout>
      </Section>

      <Section id="two-poisons" title="Two poisoned bottles" eyebrow="Advanced">
        <p>
          The favorite follow-up: &quot;what if two bottles are poisoned?&quot;. The binary plan breaks immediately, because a tester dies if <em>either</em>{" "}
          bottle has a 1 in their bit. You observe the bitwise OR of two labels, and OR throws away information.
        </p>
        <TwoPoisons />
        <p>
          The counting argument still gives a floor. There are <Tex>{String.raw`\binom{1000}{2} = 499{,}500`}</Tex> possible pairs, so any plan needs{" "}
          <Tex>{String.raw`2^k \ge 499{,}500`}</Tex>, i.e. at least <strong>19 testers</strong>. Matching that bound is hard; here is a plan that provably works
          with 49:
        </p>
        <Callout kind="example" title="A 49-tester plan for two poisoned bottles">
          <p>
            Give every bottle a 7-letter word over the alphabet {"{0, …, 6}"} such that any two words agree in at most 3 positions. Evaluating a polynomial of
            degree ≤ 3 mod 7 at x = 0, …, 6 does it: there are 7⁴ = 2401 such polynomials, and two different ones agree at most 3 times. Hire one tester per
            (position, letter) pair: 7 × 7 = 49. A poisoned bottle kills all 7 of its testers. An innocent bottle shares at most 3 + 3 = 6 testers with the
            two poisoned ones, so at least one of its testers survives and clears it. Decode by keeping the bottles whose 7 testers all died: exactly the two
            poisoned ones remain.
          </p>
        </Callout>
        <p>
          This is <strong>non-adaptive group testing</strong>, the same mathematics behind pooled PCR testing, and the gap between the counting bound and the
          best constructions is still an active research topic. In an interview, the lower bound plus &quot;binary fails because OR isn&apos;t invertible&quot;
          plus a sketch of a working design is an excellent answer.
        </p>
      </Section>

      <Section id="under-pressure" title="Talking through it under pressure" eyebrow="In practice">
        <StepsList
          items={[
            { title: "Clarify the rules (30 seconds)", body: "Exactly one poisoned bottle? One round only? Can a tester sip many bottles? Each answer changes the solution." },
            { title: "Shrink the problem", body: "2 bottles need 1 tester, 4 bottles need 2. Say out loud that each tester seems to double the capacity." },
            { title: "State the plan in one sentence", body: "Number the bottles 0–999 in binary; tester t sips every bottle with a 1 in bit t." },
            { title: "Decode an example", body: "If T9, T5 and T2 die, the bottle is 512 + 32 + 4 = 548. A concrete example proves you can execute." },
            { title: "Prove optimality", body: "k testers produce only 2ᵏ outcomes, and 2⁹ = 512 < 1000. No plan with 9 testers can work." },
            { title: "Offer the variants before they ask", body: "Two rounds → base 3, 7 testers. Two poisons → OR breaks binary, need ≥ 19 testers." },
          ]}
        />
        <Callout kind="tip">
          <p>
            Use the word <strong>information</strong> early: &quot;1000 possibilities need about 10 bits, and each tester gives at most one bit&quot;. It tells
            the interviewer you know <em>why</em> the answer is 10, which is what they are really testing.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Construction", body: "Label bottles 0…N−1 in binary. Tester t sips bottles with bit t = 1. Dead = 1, alive = 0 spells the bottle." },
            { title: "Lower bound", body: "k testers → 2ᵏ outcomes. Need 2ᵏ ≥ N, so k = ⌈log₂ N⌉ = 10 for 1000 bottles." },
            { title: "Silence is an outcome", body: "Bottle #0 is never tasted. 10 testers handle up to 1024 bottles, not 1023." },
            { title: "More rounds", body: "r rounds → r + 1 outcomes per tester → k = ⌈log_{r+1} N⌉. Two rounds: base 3, 7 testers." },
            { title: "Two poisons", body: "You see OR of two labels: ambiguous. Need ≥ ⌈log₂ C(1000,2)⌉ = 19 testers; 49 provably suffice." },
            { title: "Deaths vs testers", body: "Fewer 1s per label = fewer deaths but more testers: ≤ 2 deaths needs 45 testers." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why can't 9 testers work, even with a cleverer scheme than binary?",
            a: (
              <p>
                Whatever the plan, the only thing you observe is which subset of testers died. Nine testers have 2⁹ = 512 possible subsets, but there are 1000
                bottles. By the pigeonhole principle at least two bottles produce the same set of deaths, so if one of those is poisoned you can&apos;t tell
                which. The argument doesn&apos;t depend on the plan, so it rules out every 9-tester scheme.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "With the binary plan, how many testers die on average, and in the worst case?",
            a: (
              <p>
                Deaths equal the number of 1s in the poisoned bottle&apos;s label. Averaged over labels 0–999 that is 4.93, close to half of 10. The worst
                case is 9, for bottles such as #511 = 111111111₂ (no label below 1000 has ten 1s, since the smallest, 1023, is too large). Bottle #0 kills
                nobody.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "The feast is in 48 hours instead of 24. How many testers now?",
            a: (
              <p>
                Seven. With two rounds each tester has three outcomes (dies day 1, dies day 2, survives), so k testers give 3ᵏ outcomes. 3⁶ = 729 &lt; 1000 ≤
                2187 = 3⁷. Write bottles in base 3: digit 2 → sip on day 1, digit 1 → sip on day 2 if alive, 0 → never. Generally r rounds need{" "}
                <Tex>{String.raw`\lceil \log_{r+1} N \rceil`}</Tex> testers.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "The king allows at most two testers to die. What is the minimum number of testers?",
            a: (
              <p>
                Each bottle&apos;s label must now have at most two 1s. With k testers there are <Tex>{String.raw`1 + k + \binom{k}{2}`}</Tex> such labels (none,
                one, or two testers). k = 44 gives 991 &lt; 1000 and k = 45 gives 1036, so 45 testers. With at most one death you need 999 testers: one per
                bottle, with one bottle left untested.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Two bottles are poisoned. Does binary still work? What is the minimum?",
            a: (
              <p>
                No. Tester t dies if either bottle has bit t set, so you observe the OR of the two labels, and many pairs share an OR (bottles 1 and 2 kill the
                same testers as 0 and 3, 1 and 3, or 2 and 3). The counting bound needs <Tex>{String.raw`2^k \ge \binom{1000}{2} = 499{,}500`}</Tex>, so at least
                19 testers. A working design: give each bottle a codeword from a Reed–Solomon-style code (degree-≤3 polynomials mod 7 evaluated at 7 points, any
                two agree in ≤ 3 places) and use one tester per (position, symbol): 49 testers, and any innocent bottle keeps at least one surviving tester.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "One tester's result might be wrong (they could survive the poison or die of something else). How many testers?",
            a: (
              <p>
                You need a code that corrects one flipped bit. Each bottle&apos;s codeword of length n must sit in its own &quot;ball&quot; of n + 1 outcomes
                (itself plus n single flips), so <Tex>{String.raw`1000\,(n+1) \le 2^n`}</Tex> (the Hamming bound). n = 13 fails (14,000 &gt; 8192) and n = 14
                works (15,000 ≤ 16,384). A shortened Hamming code achieves it: 10 data testers plus 4 parity testers, 14 in total.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Where does this idea show up outside puzzles?",
            a: (
              <p>
                Group testing: pooled PCR or blood screening. In Dorfman pooling you test pools of s samples and retest individuals only in positive pools; with
                prevalence p the expected tests per person are <Tex>{String.raw`1/s + 1 - (1-p)^s`}</Tex>. At p = 1% the best pool size is about 10–11, giving
                about 0.196 tests per person, a 5× saving. Non-adaptive designs like the binary plan are used when you can only run one batch. The same
                &quot;one bit per observation&quot; logic is why comparison sorting needs <Tex>{String.raw`\log_2 n!`}</Tex> comparisons.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
