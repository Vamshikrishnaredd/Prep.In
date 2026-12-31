import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BaseRateQuiz, NaturalFrequencyGrid, SequentialUpdate, SpamOdds } from "./widgets/bayes-theorem";

/** 20 spam and 80 normal emails as dots. Dark dots say FREE: 10 spam and 4 normal. */
function FreeEmailsPicture() {
  const spam = Array.from({ length: 20 }, (_, i) => i);
  const normal = Array.from({ length: 80 }, (_, i) => i);
  return (
    <svg
      viewBox="0 0 260 140"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="20 spam emails and 80 normal emails as dots. 10 spam dots and 4 normal dots are dark because they say FREE. So 10 of the 14 dark dots are spam"
    >
      <text x={6} y={16} fontSize={10} fill="#b91c1c">
        20 spam
      </text>
      <text x={78} y={16} fontSize={10} fill="#1d4ed8">
        80 normal
      </text>
      {spam.map((i) => (
        <circle key={i} cx={10 + (i % 5) * 11} cy={28 + Math.floor(i / 5) * 11} r={4} fill={i < 10 ? "#dc2626" : "#fecaca"} />
      ))}
      {normal.map((i) => (
        <circle key={i} cx={82 + (i % 10) * 11} cy={28 + Math.floor(i / 10) * 11} r={4} fill={i < 4 ? "#1d4ed8" : "#dbeafe"} />
      ))}
      <text x={196} y={40} fontSize={10} fill="#52525b">
        14 say FREE
      </text>
      <text x={196} y={63} fontSize={15} fontWeight={700} fill="#b91c1c">
        10 of 14
      </text>
      <text x={196} y={80} fontSize={10} fill="#b91c1c">
        are spam
      </text>
      <text x={6} y={133} fontSize={10} fill="#52525b">
        dark dot = the email says FREE
      </text>
    </svg>
  );
}

export default function BayesTheorem() {
  return (
    <>
      <Lead>
        <p>
          A new email says FREE. You know that spam often says FREE. But is <em>this</em> email spam? A medical test comes back positive. Is the person
          really ill?
        </p>
        <p>
          In both cases you know how often a clue shows up in each group. You want the reverse: which group did this clue come from? Bayes&apos; theorem
          turns one into the other. Gut feeling often gets it badly wrong, but counting gets it right.
        </p>
      </Lead>

      <BigIdea
        hook="Among all the cases that show the clue, what share are the thing you are asking about?"
        because="The clue can come from either group. A big group with a rare clue can still send you many cases."
      >
        <FreeEmailsPicture />
      </BigIdea>

      <Section id="by-hand" title="100 emails and one word" eyebrow="Start here">
        <p>100 emails arrive. 20 are spam (junk) and 80 are normal.</p>
        <ul>
          <li>
            The word FREE is in 10 of the 20 spam emails. That is 50%.
          </li>
          <li>
            It is in 4 of the 80 normal emails. That is 5%.
          </li>
        </ul>
        <QuickCheck
          kind="predict"
          question="A new email says FREE. How likely is it to be spam?"
          options={["50%", "About 71%", "20%", "95%"]}
          answer={1}
          explanation="About 71%. Look only at the emails that say FREE. There are 14 of them, and 10 are spam."
        />
        <StepsList
          items={[
            { title: "Count the spam emails that say FREE", body: "Half of 20 is 10." },
            { title: "Count the normal emails that say FREE", body: "5% of 80 is 4." },
            { title: "Keep only the emails that say FREE", body: "10 + 4 = 14 emails." },
            { title: "Take the spam share of those", body: "10 ÷ 14 = 0.71, about 71%." },
          ]}
        />
        <p>Before you read the word, the chance of spam was 20 out of 100. One word moved it from 20% to 71%.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <p>
          The thing you are asking about is the <strong>hypothesis</strong>, H (“this email is spam”). The clue you saw is the <strong>evidence</strong>,
          E (“it says FREE”). P(…) means “the chance of”. The bar | means “given”: look only at the cases where the thing after the bar happened. Hᶜ
          means “not H” (normal mail).
        </p>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["20% spam, before reading the word", "prior", "P(H)"],
            ["50% of spam says FREE", "likelihood", "P(E | H)"],
            ["5% of normal mail says FREE", "likelihood if not spam", "P(E | Hᶜ)"],
            ["14% of all mail says FREE", "evidence (its total chance)", "P(E)"],
            ["71% of FREE mail is spam", "posterior", "P(H | E)"],
          ]}
        />
      </Section>

      <Section id="flip" title="Flip the question around" eyebrow="Basics">
        <p>
          10 emails out of 100 are spam <em>and</em> say FREE. You can reach that 10% in two ways. Take 20% spam, then 50% of those. Or take 14% with
          FREE, then 71% of those. In symbols, ∩ means “both happen”:
        </p>
        <Formula tex={String.raw`P(H \cap E) = P(H \mid E)\,P(E) = P(E \mid H)\,P(H)`}>
          <strong>In words:</strong> 71% of 14% equals 50% of 20%. Both are 10%. (71% is rounded from 10 ÷ 14.)
        </Formula>
        <p>
          Divide both sides by P(E) and you get <strong>Bayes&apos; theorem</strong>:
        </p>
        <Formula
          label="Bayes' theorem"
          tex={String.raw`P(H \mid E) = \frac{P(E \mid H)\,P(H)}{P(E)} = \frac{P(E \mid H)\,P(H)}{P(E \mid H)\,P(H) + P(E \mid H^c)\,P(H^c)}`}
          where={[
            [String.raw`P(H)`, "prior: the chance of H before the clue (also called the base rate)"],
            [String.raw`P(E \mid H)`, "likelihood: how often the clue shows up when H is true"],
            [String.raw`P(E \mid H^c)`, "how often the clue shows up when H is false"],
            [String.raw`P(H^c)`, "the chance of “not H”, which is 1 − P(H)"],
            [String.raw`P(E)`, "evidence: the chance of the clue in total"],
            [String.raw`P(H \mid E)`, "posterior: the chance of H after you see the clue"],
          ]}
        >
          <strong>In words:</strong> (0.5 × 0.2) ÷ (0.5 × 0.2 + 0.05 × 0.8) = 0.10 ÷ 0.14 = 71%. The bottom line adds up all the ways to see the clue.
          The answer is the share of those ways that go through H. Adding the ways like this is called the <strong>law of total probability</strong>.
        </Formula>
        <Trap
          title="“50% of spam says FREE, so a FREE email is 50% spam”"
          wrong="P(FREE | spam) is 50%, so P(spam | FREE) is 50% too."
          right="10 spam and 4 normal emails say FREE. So P(spam | FREE) = 10 ÷ 14 = 71%."
          why="The two questions look at different groups: all spam (20 emails), or all mail that says FREE (14 emails)."
        />

        <SubHeading>The same idea for a medical test</SubHeading>
        <p>A test has two quality scores:</p>
        <ul>
          <li>
            <strong>Sensitivity</strong>, <Tex>{String.raw`P(+ \mid \text{sick})`}</Tex>: the share of sick people the test catches. The + means a
            positive result.
          </li>
          <li>
            <strong>Specificity</strong>, <Tex>{String.raw`P(- \mid \text{healthy})`}</Tex>: the share of healthy people the test clears. The − means a
            negative result.
          </li>
        </ul>
        <p>
          Neither is what a patient wants to know. The patient asks: I tested positive, so am I sick? That is{" "}
          <Tex>{String.raw`P(\text{sick} \mid +)`}</Tex>. To find it, count people.
        </p>
        <p>
          In the figure, drag <strong>prevalence</strong> (the share of people who are sick) down. Watch the false alarms outnumber the true ones. Then
          press <em>Show only positive tests</em>.
        </p>
        <NaturalFrequencyGrid />
        <QuickCheck
          question="A disease affects 0.1% of people. The test has 99% sensitivity and 95% specificity, so P(sick | +) is only about 2%. Which single change raises P(sick | +) the most?"
          options={[
            "Raise sensitivity to 100%",
            "Raise specificity to 99.9%",
            "Run the same test twice on the same blood sample",
            "Test 10 times as many people",
          ]}
          answer={1}
          explanation={
            <>
              When a disease is rare, almost all positives are false alarms from the huge healthy group. Specificity 99.9% cuts those alarms:
              0.00099 / (0.00099 + 0.000999) ≈ 50%. Perfect sensitivity only moves the answer from 1.9% to 2.0%. The same sample tends to repeat the
              same mistake, so it adds little new evidence.
            </>
          }
        />
      </Section>

      <Section id="base-rates" title="Don't forget how rare it was" eyebrow="Core">
        <p>
          The chance before any clue is the <strong>base rate</strong> (the prior). Forgetting it is called the <strong>base-rate fallacy</strong>. It is
          one of the most common probability mistakes. Doctors, jurors and data scientists make it too.
        </p>
        <p>The fix is to count:</p>
        <ul>
          <li>Pick a big round number of cases.</li>
          <li>Split it into the two groups.</li>
          <li>In each group, count who shows the clue.</li>
          <li>Divide your group by the total who show it.</li>
        </ul>
        <p>This is called using <strong>natural frequencies</strong>. Guess first in each quiz, then lock it in.</p>
        <BaseRateQuiz />
        <Callout kind="tip" title="Say it in counts">
          <p>
            “Out of 10,000 women, 100 have cancer and 80 of them test positive. Of the 9,900 without it, about 950 test positive. So of roughly 1,030
            positives, 80 are real: under 8%.” This makes a strong interview answer. It is easy to check.
          </p>
        </Callout>
      </Section>

      <Section id="odds" title="The shortcut: odds" eyebrow="Core">
        <p>
          <strong>Odds</strong> compare one side with the other: 20 spam to 80 normal. That is 1 to 4, or 0.25. A chance compares one side with
          everyone: 20 out of 100.
        </p>
        <p>
          FREE shows up in 50% of spam and 5% of normal mail. So it is 10 times as common in spam: 50% ÷ 5% = 10. This number is the{" "}
          <strong>likelihood ratio</strong> (LR). Multiply the old odds by it:
        </p>
        <StepsList
          items={[
            { title: "Odds before the word", body: "20 to 80 = 0.25." },
            { title: "Multiply by the likelihood ratio", body: "0.25 × 10 = 2.5, which means 2.5 spam for every 1 normal." },
            { title: "Turn odds back into a chance", body: "2.5 ÷ (2.5 + 1) = 2.5 ÷ 3.5 = 71%." },
          ]}
        />
        <p>Same answer, with no need to work out P(E). It cancels when you divide the formula for H by the formula for not-H.</p>
        <Formula
          label="Bayes in odds form"
          tex={String.raw`\underbrace{\frac{P(H \mid E)}{P(H^c \mid E)}}_{\text{posterior odds}} = \underbrace{\frac{P(H)}{P(H^c)}}_{\text{prior odds}} \times \underbrace{\frac{P(E \mid H)}{P(E \mid H^c)}}_{\text{likelihood ratio}}`}
          where={[
            [String.raw`H,\ H^c`, "your hypothesis, and not H"],
            [String.raw`E`, "the clue"],
          ]}
        >
          <strong>In words:</strong> new odds = old odds × likelihood ratio. Here 0.25 × 10 = 2.5.
        </Formula>
        <p>
          For a test, a positive result has <Tex>{String.raw`\text{LR}_+ = \text{sens}/(1-\text{spec})`}</Tex>. A negative result has{" "}
          <Tex>{String.raw`\text{LR}_- = (1-\text{sens})/\text{spec}`}</Tex>. Here “sens” is sensitivity and “spec” is specificity. With 90% for both,{" "}
          LR₊ is 0.9 ÷ 0.1 = 9 and LR₋ is 0.1 ÷ 0.9, about 0.11. To get a chance back, use <Tex>{String.raw`p = \text{odds}/(1 + \text{odds})`}</Tex>.
        </p>

        <SubHeading>More than one clue</SubHeading>
        <p>
          After one clue you have new odds. Use them as the old odds for the next clue. Today&apos;s posterior is tomorrow&apos;s prior. You can take the
          clues in any order, if they do not copy each other inside each group.
        </p>
        <p>In the figure, add positive and negative results one at a time. Watch how far each one moves the dot.</p>
        <SequentialUpdate />
        <Trap
          title="“two positive results always count as two clues”"
          wrong="Run the same test again on the same sample, get a positive again, and multiply by 9 again."
          right="The same sample tends to repeat the same mistake. Confirm with a test that works in a different way."
          why="Multiplying assumes that, among sick people (and among healthy people), one result tells you nothing about the other. This is conditional independence."
        />
        <Callout kind="note" title="Going deeper: adding instead of multiplying">
          <p>
            A <strong>logarithm</strong> (log) turns multiplying into adding. So in <strong>log-odds</strong> (the log of the odds), each independent
            clue adds a fixed amount. The line at the bottom of the figure shows this.
          </p>
        </Callout>
      </Section>

      <Section id="spam" title="A spam filter: many words at once" eyebrow="In practice">
        <p>
          A real email has many words, so a filter needs P(spam | all the words). Counting every possible mix of words is hopeless. So the filter makes a
          bold guess: inside spam, one word tells you nothing about another. It guesses the same inside normal mail. A filter built this way is called{" "}
          <strong>naive Bayes</strong>.
        </p>
        <p>
          On our 100 emails, the word “meeting” is in 1 of 20 spam emails (5%) and 20 of 80 normal ones (25%). Its likelihood ratio is 5% ÷ 25% =
          0.2. An email with both words gets:
        </p>
        <CompareTable
          head={["Step", "Odds of spam"]}
          rows={[
            ["Start", "0.25"],
            ["After FREE", "× 10 = 2.5"],
            ["After meeting", "× 0.2 = 0.5"],
          ]}
          caption="Odds 0.5 mean a chance of 0.5 ÷ 1.5 = 33%. This holds if the two words are independent inside spam and inside normal mail."
        />
        <Formula
          label="Naive Bayes in log-odds"
          tex={String.raw`\log\frac{P(\text{spam}\mid w_1,\dots,w_n)}{P(\text{ham}\mid w_1,\dots,w_n)} = \log\frac{P(\text{spam})}{P(\text{ham})} + \sum_{i=1}^{n}\log\frac{P(w_i\mid\text{spam})}{P(w_i\mid\text{ham})}`}
          where={[
            [String.raw`\text{ham}`, "normal mail (the opposite of spam)"],
            [String.raw`w_1,\dots,w_n`, "the words in the email, n of them"],
            [String.raw`\log`, "logarithm: it turns multiplying into adding"],
            [String.raw`\textstyle\sum`, "“sigma”: add one term for each word"],
          ]}
        >
          <strong>In words:</strong> start with the log of the old odds, then add one score per word. With log base 10: −0.60 (start) + 1.00 (FREE) −
          0.70 (meeting) = −0.30, which is odds of 0.5.
        </Formula>
        <p>
          In the figure, click words to put them in an email. Red bars push towards spam and blue bars towards normal mail. The figure uses its own made-up
          rates.
        </p>
        <SpamOdds />
        <p>In code, with its own numbers:</p>
        <CodeBlock
          title="Naive Bayes scoring from scratch"
          code={`import math

prior_spam = 0.4
likelihood = {            # word: (P(word | spam), P(word | ham))
    "free":    (0.30, 0.03),
    "winner":  (0.12, 0.004),
    "meeting": (0.02, 0.15),
}

def p_spam(words):
    log_odds = math.log(prior_spam / (1 - prior_spam))
    for w in words:
        p_s, p_h = likelihood[w]
        log_odds += math.log(p_s / p_h)   # each word adds its log likelihood ratio
    return 1 / (1 + math.exp(-log_odds))

print(f"{p_spam(['free', 'winner']):.4f}")
print(f"{p_spam(['meeting']):.4f}")
print(f"{p_spam(['free', 'meeting']):.4f}")`}
          output={`0.9950
0.0816
0.4706`}
        />
        <Callout kind="note" title="Going deeper: two details that come up in interviews">
          <p>
            <strong>Add logs, do not multiply.</strong> Multiply hundreds of small chances and the computer rounds the result to 0 (this is called
            underflow).
          </p>
          <p>
            <strong>Never let a count be zero.</strong> Say a word was never seen in normal mail. Then{" "}
            <Tex>{String.raw`P(w \mid \text{ham}) = 0`}</Tex>, so its likelihood ratio is infinite and beats every other word. The fix is to add 1 to
            each count. This is called <strong>Laplace (add-one) smoothing</strong>.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Bayes' theorem?", back: "P(H | E) = P(E | H) × P(H) ÷ P(E).\nP(E) counts the clue both ways: with H and without H." },
            { front: "The odds shortcut?", back: "New odds = old odds × likelihood ratio.\nRatio = P(clue | H) ÷ P(clue | not H)." },
            { front: "How do you turn odds back into a chance?", back: "Chance = odds ÷ (1 + odds).\nOdds 2.5 give 2.5 ÷ 3.5 = 71%." },
            {
              front: "Why can a very accurate test give mostly false alarms?",
              back: "When the illness is rare, the healthy group is huge. A small share of it can outnumber all the true positives.",
            },
            {
              front: "Why does naive Bayes call itself naive?",
              back: "It assumes the words are independent inside spam and inside normal mail. Real words often come together.",
            },
            { front: "50% of spam says FREE. So a FREE email is 50% spam?", back: "No. That flips the question. You also need the share of spam and how often normal mail says FREE." },
            {
              front: "The same test on the same sample is positive twice. Double evidence?",
              back: "No. The two results can share one mistake. Multiply twice only if they are independent among the sick and among the healthy.",
            },
            { front: "20 of 100 emails are spam. FREE: 10 spam, 4 normal. P(spam | FREE)?", back: "10 ÷ (10 + 4) = 10 ÷ 14, about 71%." },
          ]}
        />
        <Connections
          items={[
            { href: "/probability/conditional-probability", title: "Conditional probability", why: "The meaning of the bar | that Bayes' theorem flips." },
            { href: "/machine-learning/naive-bayes", title: "Naive Bayes", why: "The spam filter from this page as a full model." },
            { href: "/statistics/bayesian-inference", title: "Bayesian inference", why: "Prior and posterior for unknown numbers, such as a coin's bias." },
            { href: "/puzzles/monty-hall", title: "Monty Hall", why: "A famous puzzle where a clue changes the chances." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The theorem", body: "P(H | E) = P(E | H)·P(H) / P(E). Prior × likelihood, then divide so the chances add to 1." },
            { title: "The bottom number", body: "P(E) = P(E | H)P(H) + P(E | Hᶜ)P(Hᶜ): every way to see the clue." },
            { title: "Natural frequencies", body: "Turn rates into counts, such as out of 10,000. Follow both groups and take the share." },
            { title: "Rare things", body: "When H is rare, false alarms from the big not-H group take over. Then specificity usually matters more than sensitivity." },
            { title: "Odds form", body: "New odds = old odds × likelihood ratio. In log-odds, independent clues add." },
            { title: "Updating", body: "Today's posterior is tomorrow's prior, if the clues are independent inside H and inside not-H." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "A disease has 1% prevalence. A test has 90% sensitivity and 90% specificity. You test positive. What's the probability you have the disease?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> only about 8%, because the disease is rare.
                </p>
                <p>
                  Out of 1,000 people, 10 are sick and 9 of them test positive. 990 are healthy and 99 of them test positive. So 9 / (9 + 99) = 1/12 ≈
                  8.3%. As a formula: <Tex>{String.raw`\frac{0.9 \cdot 0.01}{0.9\cdot 0.01 + 0.1 \cdot 0.99} = \frac{0.009}{0.108}`}</Tex>. The low
                  prior beats the decent test.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Explain prior, likelihood, evidence and posterior in one sentence each.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> what you believed, how well H explains the clue, how common the clue is, and what you believe now.
                </p>
                <ul>
                  <li>
                    <strong>Prior</strong> P(H): what you believed before the data.
                  </li>
                  <li>
                    <strong>Likelihood</strong> P(E | H): how well H predicts the data you saw. As H changes, these numbers need not add to 1.
                  </li>
                  <li>
                    <strong>Evidence</strong> P(E): the total chance of the data across all hypotheses. It rescales the answers to add to 1.
                  </li>
                  <li>
                    <strong>Posterior</strong> P(H | E): your updated belief, in proportion to prior × likelihood.
                  </li>
                </ul>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Machine A makes 60% of a factory's parts with a 1% defect rate; machine B makes 40% with a 3% defect rate. A part is defective. Which machine probably made it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> machine B, with a chance of 2/3.
                </p>
                <p>
                  Call D “the part is defective”. <Tex>{String.raw`P(D) = 0.6 \cdot 0.01 + 0.4\cdot 0.03 = 0.018`}</Tex>, so{" "}
                  <Tex>{String.raw`P(B \mid D) = 0.012 / 0.018 = 2/3`}</Tex>. B makes fewer parts, but its defect rate is 3 times higher. In odds: B to
                  A starts at 0.4 : 0.6, the likelihood ratio is 3, and the result is 1.2 : 0.6 = 2 : 1.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "One of three coins is two-headed; the others are fair. You pick a coin at random and flip it three times: three heads. What's the probability it's the two-headed coin?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 4/5.
                </p>
                <p>
                  Prior odds are 1 : 2. The likelihood ratio is <Tex>{String.raw`1 / (1/2)^3 = 8`}</Tex>. So the new odds are 8 : 2 = 4 : 1, which is
                  4/5. Each extra head doubles the odds again.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "With 1% prevalence and a 90%/90% test, a patient tests positive twice on independent tests. What's the probability they're sick now?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 45%, still close to a coin flip.
                </p>
                <p>
                  <Tex>{String.raw`\text{LR}_+ = 0.9/0.1 = 9`}</Tex>. Prior odds are 1 : 99. After two positives they are 81 : 99, so P = 81/180 = 45%.
                  This assumes the two tests are independent among the sick and among the healthy.
                  So a confirming test needs far higher specificity, not a repeat.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A screening program for a rare condition produces mostly false positives. What would you change?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> test people who are more at risk, or cut the false alarms.
                </p>
                <ul>
                  <li>Screen a higher-risk group. This raises the prior P(H).</li>
                  <li>Before acting, add a second test that works differently and has high specificity.</li>
                  <li>Move the cut-off for calling a result positive, so there are fewer false alarms. You may then miss more real cases.</li>
                  <li>
                    Report the <strong>positive predictive value</strong> (PPV), P(sick | +), next to sensitivity and specificity. PPV is the one that
                    depends on how common the illness is.
                  </li>
                </ul>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Derive the naive Bayes classifier. Why is it 'naive', and why does it often classify well anyway?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it multiplies the prior by one chance per clue, and picking the winner survives its rough numbers.
                </p>
                <p>
                  Write c for a class (spam or ham) and x<sub>i</sub> for clue number i. Bayes gives{" "}
                  <Tex>{String.raw`P(c \mid x_1..x_n) \propto P(c)\,P(x_1..x_n \mid c)`}</Tex>, where ∝ means “in proportion to”. Now assume the clues
                  are independent within a class: <Tex>{String.raw`P(c \mid x_1..x_n) \propto P(c)\prod_i P(x_i \mid c)`}</Tex>, where ∏ means
                  “multiply them all”. Predict the class with the largest score{" "}
                  <Tex>{String.raw`\log P(c) + \sum_i \log P(x_i\mid c)`}</Tex>.
                </p>
                <p>
                  It is naive because clues that go together (“click” and “here”) are counted twice. So its chances are often too close to 0 or 1
                  (badly <strong>calibrated</strong>). But to classify you only need the right class to come <em>first</em>, and that often survives. In
                  practice, add logs and use Laplace smoothing.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A coin has an unknown bias p, with a uniform prior on [0, 1]. You flip it 3 times and get 3 heads. What's the probability the next flip is heads?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 4/5, not 1.
                </p>
                <p>
                  Here p is the coin&apos;s chance of heads. A uniform prior means every value from 0 to 1 is equally believable at the start. The new
                  belief curve (the posterior density) is in proportion to prior × likelihood ={" "}
                  <Tex>{String.raw`1 \cdot p^3`}</Tex>. That curve is called a Beta(4, 1) distribution. The chance of heads next is its average value,{" "}
                  <Tex>{String.raw`4/(4+1) = 4/5`}</Tex>.
                </p>
                <p>
                  In general, with h heads in n flips it is <Tex>{String.raw`(h+1)/(n+2)`}</Tex>: Laplace&apos;s rule of succession. Taking only the
                  value of p that best fits the data (maximum likelihood) would say 1. That is too sure after only 3 flips.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
