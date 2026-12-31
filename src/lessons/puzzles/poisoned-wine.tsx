import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { MakeYourGuess } from "./widgets/_shared-b";
import { BottleLab, DecodeChallenge, TastingPlanGame, TwoPoisons, TwoRoundsTernary } from "./widgets/poisoned-wine";

/** Bottles 0 to 7. A filled dot: that friend tastes the bottle. Column 5 is marked. */
function EightBottlesPicture() {
  const bottles = [0, 1, 2, 3, 4, 5, 6, 7];
  const friends = [4, 2, 1];
  return (
    <svg
      viewBox="0 0 260 134"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A table of eight bottles and three friends. Each bottle has a different pattern of dots. Bottle 5 is marked: friends 4 and 1 taste it."
    >
      <rect x={182} y={4} width={22} height={108} rx={8} fill="#e0e7ff" />
      <text x={6} y={20} fontSize={10} fill="#52525b">
        bottle
      </text>
      {bottles.map((b) => (
        <text key={b} x={58 + b * 27} y={20} fontSize={12} textAnchor="middle" fontWeight={700} fill="#18181b">
          {b}
        </text>
      ))}
      {friends.map((f, row) => (
        <g key={f}>
          <text x={6} y={46 + row * 28} fontSize={10} fill="#52525b">
            {`friend ${f}`}
          </text>
          {bottles.map((b) => (
            <circle key={b} cx={58 + b * 27} cy={42 + row * 28} r={7} fill={(b & f) !== 0 ? "#4f46e5" : "#ffffff"} stroke="#a1a1aa" />
          ))}
        </g>
      ))}
      <text x={193} y={126} fontSize={11} textAnchor="middle" fill="#3730a3">
        4 + 1 = 5
      </text>
    </svg>
  );
}

export default function PoisonedWine() {
  return (
    <>
      <Lead>
        <p>
          A king has 1000 bottles of wine, and exactly one is poisoned. One sip kills, but only after about 24 hours, with no sign before that. The feast
          is in a little over 24 hours, so there is time for one round of tasting. A tester may sip from many bottles, and all sips happen at once.
        </p>
        <p>What is the smallest number of testers that is sure to find the bad bottle? We start with a safe, small version: juice and three friends.</p>
      </Lead>

      <BigIdea
        hook="Give every bottle its own group of tasters. Then the group that reacts tells you the bottle."
        because="One tester gives one yes-or-no answer. Several answers side by side make a pattern, and each bottle can own one pattern."
        mnemonic="Friends 4, 2, 1: add up the friends who turn blue."
      >
        <EightBottlesPicture />
      </BigIdea>

      <Section id="by-hand" title="Eight bottles, three friends" eyebrow="Start here">
        <p>
          You have 8 bottles of juice. One has a harmless dye that turns the tongue blue the next morning. You have 3 friends and only this evening.
        </p>
        <QuickCheck
          kind="predict"
          question="With one evening of tasting, how many bottles can 3 friends tell apart for certain?"
          options={["3: one bottle per friend", "4: one extra bottle that nobody tastes", "6: two bottles per friend", "8"]}
          answer={3}
          explanation="All 8. A friend may taste several bottles, and friends may share a bottle. The table below shows the plan."
        />
        <p>
          Number the bottles 0 to 7. Name the friends <strong>4</strong>, <strong>2</strong> and <strong>1</strong>. Each bottle is tasted by the friends
          whose names add up to its number.
        </p>
        <CompareTable
          head={["Friend", "Tastes bottles"]}
          rows={[
            ["4", "4, 5, 6, 7"],
            ["2", "2, 3, 6, 7"],
            ["1", "1, 3, 5, 7"],
          ]}
        />
        <StepsList
          items={[
            { title: "Morning: look at the tongues", body: "Friends “4” and “1” are blue. Friend “2” is not." },
            { title: "Add the names of the blue friends", body: "4 + 1 = 5, so bottle 5 has the dye." },
            { title: "Check bottle 5", body: "Friends “4” and “1” tasted it. Friend “2” did not." },
            { title: "Nobody blue?", body: "Then it is bottle 0, the one that nobody tasted." },
          ]}
        />
        <p>
          Why does this work? Every bottle has a pattern of tasters of its own. Each friend ends up blue or not blue. That gives 2 × 2 × 2 = 8 patterns,
          exactly enough for 8 bottles. With 9 bottles, two would have to share a pattern.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The 4, 2, 1 columns", "binary numbers", "101 = 5"],
            ["Blue or not blue: 1 or 0", "one bit", "1 or 0"],
            ["2 × 2 × 2 patterns", "2 to the power 3", "2³"],
            ["Two bottles forced to share", "pigeonhole principle", "9 > 8"],
          ]}
        />
        <p>
          <strong>Binary</strong> is counting with only 0 and 1. The columns are worth 4, 2 and 1 instead of 100, 10 and 1. So 101 means one 4, no 2 and
          one 1. The <strong>pigeonhole principle</strong> says: 9 pigeons in 8 holes means that some hole holds two.
        </p>
      </Section>

      <Section id="the-puzzle" title="The big puzzle" eyebrow="Basics">
        <p>
          Now back to the king and the <strong>1000 bottles</strong>. The testers take the place of the friends. A tester who sips the poison dies, instead
          of turning blue.
        </p>
        <Callout kind="definition" title="Rules to check out loud">
          <p>
            Exactly one bottle is poisoned. A sip is enough to die. A tester may sip from as many bottles as you like. All sips happen at once. You learn
            only who died, not when or how much they drank.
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
          typical={<>Common first answers are 999 (one tester per bottle) and &quot;about 100&quot;.</>}
          reveal={
            <>
              <strong>10 testers.</strong> Each sips from about half the bottles. The pattern of who dies spells the bottle&apos;s number in binary. Nine
              testers can never be enough: they give only 2⁹ = 512 patterns, fewer than 1000 bottles.
            </>
          }
        />
        <p>
          It is the same trick as with the juice, only bigger. Start small again. With <strong>2 bottles</strong>, one tester sips bottle B. If the tester
          dies it is B, and if not it is A. With <strong>4 bottles</strong>, two testers are enough. One sips C and D, and the other sips B and D.
        </p>
        <p>
          Each new tester doubles the number of patterns. In the game below, click cells until every bottle has a different column. Then try 9 bottles with
          3 testers.
        </p>
        <TastingPlanGame />
      </Section>

      <Section id="binary" title="Binary numbers: the 10-tester plan" eyebrow="Core">
        <p>
          The game shows the trick. The column under a bottle lists who dies if that bottle is the bad one. So every bottle needs a different column. An
          easy way is to number the bottles <strong>0 to 999</strong> and write each number in binary.
        </p>
        <p>
          Ten binary columns are worth 512, 256, 128, 64, 32, 16, 8, 4, 2 and 1. Each tester owns one column. Call them T0 (worth 1) to T9 (worth 512). A
          tester sips every bottle that has a 1 in their column.
        </p>
        <Formula
          label="The plan, and how to read the result"
          tex={String.raw`\text{tester } t \text{ sips bottle } b \iff \text{bit } t \text{ of } b = 1, \qquad b^{\star} = \sum_{t=0}^{9} 2^{t}\,[\,T_t \text{ died}\,]`}
          where={[
            [String.raw`t = 0,\dots,9`, "the tester's number, also the column counted from the right"],
            [String.raw`\iff`, "“exactly when”"],
            [String.raw`2^t`, "what tester t's column is worth"],
            [String.raw`\textstyle\sum`, "add up over all ten testers"],
            [String.raw`[\,T_t \text{ died}\,]`, "1 if tester t died, 0 if not"],
            [String.raw`b^{\star}`, "the poisoned bottle"],
          ]}
        >
          <strong>In words:</strong> add up what the dead testers are worth. If T9, T5 and T2 die, the bottle is 512 + 32 + 4 = 548. Ten columns are
          enough, because 2<sup>10</sup> = 1024 is at least 1000.
        </Formula>
        <p>In the figure, poison a bottle, pour the sips and watch who dies. Start with 8 bottles, then try 1000.</p>
        <BottleLab />
        <QuickCheck
          question="Bottle #37 is poisoned. Under the binary plan, which testers die?"
          options={["T5, T2 and T0", "T3 and T7 (the digits of 37)", "T1, T3 and T6", "Only T0, because 37 is odd"]}
          answer={0}
          explanation={
            <>
              37 = 32 + 4 + 1, which is 100101 in binary. The 1s are in columns 5, 2 and 0, counting from 0 on the right. An odd number only tells you
              that T0 dies.
            </>
          }
        />
        <p>The code below builds the plan and reads a result, first for 8 bottles and then for 1000.</p>
        <CodeBlock
          title="The plan in a few lines"
          code={`def tasting_plan(n_bottles):
    k = (n_bottles - 1).bit_length()   # columns needed
    # one list per tester: the bottles with a 1 in column t
    return [[b for b in range(n_bottles) if b >> t & 1]
            for t in range(k)]

def decode(dead):                      # numbers of the dead testers
    return sum(1 << t for t in dead)   # add 1, 2, 4, 8, ...

print(tasting_plan(8))                 # the three friends
print(decode({2, 0}))                  # friends "4" and "1"

plan = tasting_plan(1000)
print(len(plan), [len(sips) for sips in plan])
print(decode({9, 5, 2}))`}
          highlightLines={[4, 8]}
          output={`[[1, 3, 5, 7], [2, 3, 6, 7], [4, 5, 6, 7]]
5
10 [500, 500, 500, 496, 496, 488, 488, 488, 488, 488]
548`}
        />
        <p>
          <strong>In words:</strong> for 8 bottles you get the three friends&apos; lists, and testers 2 and 0 give 5. For 1000 you get 10 testers, and T9,
          T5 and T2 give 548. Here <code>bit_length()</code> counts binary digits, and <code>b &gt;&gt; t &amp; 1</code> reads column t.{" "}
          <code>1 &lt;&lt; t</code> is 2 to the power t.
        </p>
        <p>
          Each tester sips about half the bottles. So each has about a 50/50 chance of dying, if every bottle is equally likely. A 50/50 answer is the
          most useful kind of yes-or-no answer: it gives one full bit.
        </p>
        <Trap
          title="“one tester can check only one bottle”"
          wrong="1000 bottles need 999 testers: one sip each, and the last bottle is found by leaving it out."
          right="A tester sips many bottles. 10 testers are enough, because each bottle gets its own group of tasters."
          why="A death does not have to point to one bottle by itself. The whole group of deaths does that."
        />
        <p>Now you play the reader of results. Name the bottle from the deaths, or mark the deaths for a bottle.</p>
        <DecodeChallenge />
      </Section>

      <Section id="lower-bound" title="Why 10 is the smallest number" eyebrow="The math">
        <p>
          The plan shows that 10 testers are <em>enough</em>. Could a cleverer plan use 9? No. You can prove it by counting what the king is able to see.
          This is called a <strong>lower bound</strong>: a reason why nobody can do better.
        </p>
        <StepsList
          items={[
            { title: "Each tester ends in one of 2 ways", body: "Dead or alive. That is all the king sees." },
            { title: "k testers give at most 2ᵏ patterns", body: "Here k is the number of testers, and a pattern is the list of who died." },
            {
              title: "Different bottles need different patterns",
              body: "Two bottles with the same deaths cannot be told apart. So you need at least as many patterns as bottles.",
            },
            { title: "So 2ᵏ must be at least 1000", body: "2⁹ = 512 is too few. 2¹⁰ = 1024 is enough." },
          ]}
        />
        <Formula
          label="Fewest testers, one round"
          tex={String.raw`k_{\min} = \lceil \log_2 N \rceil, \qquad \lceil \log_2 1000 \rceil = \lceil 9.966 \rceil = 10`}
          where={[
            [String.raw`N`, "the number of bottles"],
            [String.raw`\log_2 N`, "how many doublings, starting at 1, reach N"],
            [String.raw`\lceil\;\rceil`, "round up to a whole number"],
            [String.raw`k_{\min}`, "the fewest testers"],
          ]}
        >
          <strong>In words:</strong> for 1000 bottles you need a bit under 10 doublings. You cannot hire part of a tester, so round up to 10.
        </Formula>
        <Callout kind="intuition">
          <p>
            Each tester answers one yes-or-no question, all at the same time: “does the bad bottle have a 1 in my column?” Finding one of 1000 equally
            likely bottles takes about <Tex>{String.raw`\log_2 1000 \approx 9.97`}</Tex> bits. One dead-or-alive result gives at most one bit.
          </p>
        </Callout>
        <QuickCheck
          question="With 10 testers and one round, what is the largest number of bottles you can handle?"
          options={["1000", "1023, since 'nobody dies' is wasted", "1024", "2048"]}
          answer={2}
          explanation={
            <>
              All 2¹⁰ = 1024 patterns can be used. That includes “nobody dies”, which names bottle #0, the one that nobody tastes. No death is also an
              answer.
            </>
          }
        />
        <SubHeading>Fewer deaths need more testers</SubHeading>
        <p>
          The binary plan uses the fewest testers, but about five of them die on average. The king can save lives by hiring more. Give each bottle a number
          with fewer 1s, so fewer testers sip it. The averages below assume that every bottle is equally likely.
        </p>
        <CompareTable
          head={["Plan", "Testers", "Most deaths", "Average deaths"]}
          rows={[
            ["One tester per bottle (one bottle left untested)", "999", "1", "0.999"],
            ["At most two tasters per bottle", "45", "2", "1.95"],
            ["Binary numbers 0–999", "10", "9 (for #511)", "4.93"],
          ]}
          caption="For at most 2 deaths, count the groups of 0, 1 or 2 testers: 44 testers give 991 groups, 45 give 1036."
        />
      </Section>

      <Section id="two-rounds" title="More time: two rounds and base 3" eyebrow="Advanced">
        <p>
          Now the feast is in a little over 48 hours. You can taste, wait a day, then taste again. Each tester can now end in <strong>three</strong> ways:
          dies on day 1, dies on day 2, or lives.
        </p>
        <p>
          So write the bottle numbers in <strong>base 3</strong>: digits 0, 1 and 2, with columns worth 1, 3, 9 and so on. Digit 2 means “sip on day 1”.
          Digit 1 means “sip on day 2, if still alive”. Digit 0 means “never sip”. A tester who died on day 1 cannot sip again. That costs nothing, because
          you already know their digit is 2.
        </p>
        <p>In the figure, pick a bottle and step through both days.</p>
        <TwoRoundsTernary />
        <Formula
          label="Fewest testers with r rounds"
          tex={String.raw`(r+1)^k \ge N \;\Longrightarrow\; k_{\min} = \lceil \log_{r+1} N \rceil:\quad r=1 \to 10,\;\; r=2 \to 7,\;\; r=3 \to 5,\;\; r=9 \to 3`}
          phoneTex={String.raw`\begin{gathered}(r+1)^k \ge N\\ k_{\min} = \lceil \log_{r+1} N \rceil\\ r=1 \to 10,\;\; r=2 \to 7\\ r=3 \to 5,\;\; r=9 \to 3\end{gathered}`}
          where={[
            [String.raw`r`, "the number of tasting rounds"],
            [String.raw`r+1`, "the ways one tester can end: died after round 1 to r, or lived"],
            [String.raw`\log_{r+1} N`, "how many times you multiply by r + 1 to reach N"],
          ]}
        >
          <strong>In words:</strong> with 2 rounds each tester has 3 endings. 3⁶ = 729 is too few and 3⁷ = 2187 is enough, so hire 7 testers.
        </Formula>
        <Callout kind="note" title="Going deeper: a poison with an exact delay">
          <p>
            Suppose the poison kills after <em>exactly</em> 24 hours, you see the minute of death, and you have 25 hours. A tester can sip a new batch of
            bottles every minute for an hour. The minute of death names the batch, and living means none of them. That is 61 endings per tester, so 2
            testers cover 61² = 3721 bottles. Real poisons are not that exact, so the usual puzzle allows one round.
          </p>
        </Callout>
      </Section>

      <Section id="two-poisons" title="Two poisoned bottles" eyebrow="Advanced">
        <p>
          A favourite next question is: “what if two bottles are poisoned?” The binary plan now fails. A tester dies if <em>either</em> bottle has a 1 in
          their column. So you see the two numbers merged: a 1 wherever at least one of them has a 1. This merge is called <strong>OR</strong>, and you
          cannot undo it.
        </p>
        <p>In the figure, click two bottles and see how many other pairs give the same deaths.</p>
        <TwoPoisons />
        <Trap
          title="“the deaths still spell the bottle numbers”"
          wrong="Only T0 and T1 died, so bottle 3 is the bad one."
          right="With two bad bottles it could be 1 and 2, 0 and 3, 1 and 3, or 2 and 3."
          why="A dead tester does not say which of the two bottles killed them."
        />
        <p>
          Counting still gives a lower bound. There are <Tex>{String.raw`\binom{1000}{2} = 499{,}500`}</Tex> possible pairs, which means the ways to pick
          2 bottles out of 1000. Every pair needs its own pattern, so <Tex>{String.raw`2^k \ge 499{,}500`}</Tex>. That means at least{" "}
          <strong>19 testers</strong>. Reaching 19 is hard. A plan that surely works uses 49.
        </p>
        <Callout kind="note" title="Going deeper: a 49-tester plan for two poisoned bottles">
          <p>
            Give every bottle a code of 7 symbols, each from 0 to 6. Choose the codes so that any two match in at most 3 places. Hire one tester per
            (place, symbol) pair: 7 × 7 = 49. A tester sips every bottle that has their symbol in their place.
          </p>
          <p>
            A bad bottle kills all 7 of its testers. A good bottle shares at most 3 + 3 = 6 of its testers with the two bad ones. So at least one of its
            testers lives and clears it. Keep the bottles whose 7 testers all died: exactly the two bad ones remain.
          </p>
          <p>
            How to make the codes: take a formula a + bx + cx² + dx³ and put in x = 0 to 6. Keep each remainder after dividing by 7. There are 7⁴ = 2401
            such formulas, and two different ones agree at most 3 times.
          </p>
        </Callout>
        <p>
          This is called <strong>non-adaptive group testing</strong>: test groups, and fix all groups before any result comes back. Labs use the same idea
          when they mix many samples into one test. How close real plans can get to the lower bound is still being researched. In an interview, give the
          lower bound, say why OR breaks binary, and sketch a plan that works.
        </p>
      </Section>

      <Section id="under-pressure" title="Talking through it in an interview" eyebrow="In practice">
        <StepsList
          items={[
            { title: "Check the rules (30 seconds)", body: "Exactly one bad bottle? One round only? Can a tester sip many bottles? Each answer changes the plan." },
            { title: "Make it small", body: "2 bottles need 1 tester, 4 bottles need 2. Say that each tester seems to double the number of bottles." },
            { title: "Say the plan in one sentence", body: "Number the bottles 0–999 in binary; tester t sips every bottle with a 1 in column t." },
            { title: "Read one result", body: "If T9, T5 and T2 die, the bottle is 512 + 32 + 4 = 548. An example shows that the plan works." },
            { title: "Prove that fewer cannot work", body: "k testers give only 2ᵏ patterns, and 2⁹ = 512 is below 1000." },
            { title: "Offer the next questions", body: "Two rounds: base 3, 7 testers. Two bad bottles: binary fails, at least 19 testers." },
          ]}
        />
        <Callout kind="tip">
          <p>
            Use the word <strong>information</strong> early: “1000 cases need about 10 bits, and each tester gives at most one”. It shows that you know{" "}
            <em>why</em> the answer is 10.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Fewest testers for N bottles, one bad, one round?", back: "Round log₂ N up. In other words, the smallest k with 2ᵏ ≥ N. For 1000 bottles, k = 10." },
            { front: "The plan: who sips which bottle?", back: "Number the bottles from 0 and write them in binary. Tester t sips every bottle with a 1 in column t. Add up the dead testers." },
            { front: "With r tasting rounds, how many patterns do k testers give?", back: "(r + 1)ᵏ. For 1000 bottles and 2 rounds, 7 testers, because 3⁷ = 2187." },
            { front: "Why can't 9 testers handle 1000 bottles?", back: "They give only 2⁹ = 512 patterns of dead and alive. Two bottles would have to share a pattern." },
            { front: "Why does the binary plan fail with two bad bottles?", back: "You see only the OR of the two numbers. Many pairs give the same deaths." },
            { front: "Do 10 testers stop at 1023 bottles, as “nobody dies” is wasted?", back: "No, 1024. “Nobody dies” names bottle 0, which nobody tastes." },
            { front: "Does each bottle need its own tester?", back: "No. It needs its own group of testers. A tester may sip many bottles." },
            { front: "8 bottles, friends 4, 2 and 1. Friends 4 and 2 turn blue. Which bottle?", back: "4 + 2 = 6." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/binary-search", title: "Binary search", why: "Each yes-or-no answer can cut the choices in half." },
            { href: "/puzzles/two-eggs", title: "Two eggs", why: "Again, count what the tests can tell you before you pick a plan." },
            { href: "/puzzles/twenty-five-horses", title: "25 horses", why: "Another puzzle about the fewest tests that settle a question." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The plan", body: "Number the bottles 0 to N−1 in binary. Tester t sips bottles with a 1 in column t. Dead = 1, alive = 0 spells the bottle." },
            { title: "Lower bound", body: "k testers give 2ᵏ patterns. You need 2ᵏ ≥ N, so 10 testers for 1000 bottles." },
            { title: "No death is an answer", body: "Bottle #0 is never tasted. 10 testers handle up to 1024 bottles, not 1023." },
            { title: "More rounds", body: "r rounds give r + 1 endings per tester. Two rounds: base 3, 7 testers." },
            { title: "Two bad bottles", body: "You see the OR of two numbers. You need at least 19 testers, and 49 surely work." },
            { title: "Deaths or testers", body: "Fewer tasters per bottle means fewer deaths but more testers: at most 2 deaths needs 45 testers." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why can't 9 testers work, even with a cleverer plan than binary?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> nine testers cannot produce enough different results.
                </p>
                <p>
                  You see only which testers died. Nine testers have 2⁹ = 512 possible groups of dead, but there are 1000 bottles. So at least two bottles
                  give the same deaths (the pigeonhole principle). This holds for every plan.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "With the binary plan, how many testers die on average, and at most?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 5 on average, and 9 at most.
                </p>
                <p>
                  Deaths equal the number of 1s in the bad bottle&apos;s binary number. Over the numbers 0 to 999, all equally likely, the average is
                  4.93. The most is 9, for example #511 = 111111111 in binary. Ten 1s would mean 1023, which is above 999. Bottle #0 kills nobody.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "The feast is in 48 hours instead of 24. How many testers now?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> seven, if there is time for two full rounds.
                </p>
                <p>
                  Each tester has three endings: dies day 1, dies day 2, lives. So k testers give 3ᵏ patterns. 3⁶ = 729 is below 1000, and 3⁷ = 2187 is
                  enough. Write bottles in base 3: digit 2 means sip on day 1, digit 1 means sip on day 2 if alive, 0 means never. With r rounds you need{" "}
                  <Tex>{String.raw`\lceil \log_{r+1} N \rceil`}</Tex> testers.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "The king allows at most two testers to die. What is the minimum number of testers?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 45 testers.
                </p>
                <p>
                  Each bottle may now have at most two tasters. With k testers there are <Tex>{String.raw`1 + k + \binom{k}{2}`}</Tex> such groups: none,
                  one tester or two. k = 44 gives 991, which is too few, and k = 45 gives 1036. With at most one death you need 999 testers: one per
                  bottle, with one bottle left untested.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Two bottles are poisoned. Does binary still work? What is the minimum?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, and you need at least 19 testers.
                </p>
                <p>
                  Tester t dies if either bottle has a 1 in column t, so you see the OR of the two numbers. Bottles 1 and 2 kill the same testers as 0
                  and 3. Counting needs <Tex>{String.raw`2^k \ge \binom{1000}{2} = 499{,}500`}</Tex>, so at least 19. A working plan uses 49. Give each
                  bottle a 7-symbol code from a Reed–Solomon-style code (formulas of degree at most 3, mod 7). Any two codes match in at most 3 places.
                  Use one tester per (place, symbol). Every good bottle then keeps at least one living tester.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "One tester's result might be wrong (they could survive the poison or die of something else). How many testers?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 14, if at most one result is wrong.
                </p>
                <p>
                  Each bottle gets a row of n planned results. One wrong result can turn it into n other rows. So each bottle must own n + 1 rows that no
                  other bottle can produce: <Tex>{String.raw`1000\,(n+1) \le 2^n`}</Tex> (the Hamming bound). n = 13 fails, as 14,000 is above 8192. For
                  n = 14, 15,000 fits into 16,384. A shortened Hamming code, a known error-correcting code, reaches it: 10 testers as before plus 4 check
                  testers.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Where does this idea show up outside puzzles?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> in group testing, for example when labs mix blood or PCR samples.
                </p>
                <p>
                  In Dorfman pooling you test a mix of s samples, then retest one by one only if the mix is positive. Let p be the share of sick people,
                  each sick independently. The expected (average) number of tests per person is <Tex>{String.raw`1/s + 1 - (1-p)^s`}</Tex>. At p = 1% a
                  pool of 10 or 11 is best: about 0.196 tests per person, roughly 5 times cheaper.
                </p>
                <p>
                  A plan fixed in advance, like the binary plan, fits when you can run only one batch. The same counting explains why sorting by
                  comparing pairs needs at least <Tex>{String.raw`\log_2 n!`}</Tex> comparisons in the worst case. Here n! means n × (n − 1) × … × 1.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
