import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BaseRateQuiz, NaturalFrequencyGrid, SequentialUpdate, SpamOdds } from "./widgets/bayes-theorem";

export default function BayesTheorem() {
  return (
    <>
      <Lead>
        <p>
          You usually know how likely the evidence is if a hypothesis is true (a test&apos;s accuracy, how often spam says &quot;FREE&quot;). What you
          want is the reverse: how likely the hypothesis is <em>given</em> the evidence. Bayes&apos; theorem converts one into the other, and the
          intuitive guess is often wildly off. You&apos;ll learn two ways to get it right fast: count people (natural frequencies) and multiply odds
          (likelihood ratios).
        </p>
      </Lead>

      <Section id="flip" title="Flip the conditional" eyebrow="Basics">
        <p>
          Write the probability of &quot;H and E&quot; both ways with the multiplication rule:{" "}
          <Tex>{String.raw`P(H \cap E) = P(H \mid E)\,P(E) = P(E \mid H)\,P(H)`}</Tex>. Divide by P(E):
        </p>
        <Formula
          label="Bayes' theorem"
          tex={String.raw`P(H \mid E) = \frac{P(E \mid H)\,P(H)}{P(E)} = \frac{P(E \mid H)\,P(H)}{P(E \mid H)\,P(H) + P(E \mid H^c)\,P(H^c)}`}
          where={[
            [String.raw`P(H)`, "prior: belief in H before the evidence (base rate)"],
            [String.raw`P(E \mid H)`, "likelihood: how expected the evidence is if H is true"],
            [String.raw`P(E)`, "evidence: total probability of E, over both H and not-H"],
            [String.raw`P(H \mid E)`, "posterior: belief in H after seeing E"],
          ]}
        >
          The denominator is the law of total probability: all the ways to see E, through H or not. The posterior is just the share of those ways
          that went through H.
        </Formula>
        <p>
          For a medical test, sensitivity is <Tex>{String.raw`P(+ \mid \text{sick})`}</Tex> and specificity is{" "}
          <Tex>{String.raw`P(- \mid \text{healthy})`}</Tex>. Neither is the number a patient cares about,{" "}
          <Tex>{String.raw`P(\text{sick} \mid +)`}</Tex>. Count it:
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
              For a rare disease the positives are dominated by false positives from the huge healthy group, so the false-positive rate is what
              matters. Specificity 99.9% gives 0.00099 / (0.00099 + 0.000999) ≈ 50%; perfect sensitivity only moves it from 1.9% to 2.0%. Re-running
              the same sample repeats the same error (not independent evidence), and testing more people doesn&apos;t change any rate.
            </>
          }
        />
      </Section>

      <Section id="base-rates" title="The base-rate fallacy" eyebrow="Core">
        <p>
          Ignoring the prior is the most common probability mistake in the wild, including among doctors, jurors and data scientists. The fix is
          mechanical: translate every percentage into counts out of a big round number, follow both branches, and take the ratio at the end.
        </p>
        <BaseRateQuiz />
        <Callout kind="tip" title="Say it in counts">
          <p>
            &quot;Out of 10,000 women, 100 have cancer and 80 of them test positive. Of the 9,900 without it, about 950 test positive. So of roughly
            1,030 positives, 80 are real: under 8%.&quot; Interviewers love this answer because it is checkable at a glance and shows you know where
            the denominator comes from.
          </p>
        </Callout>
      </Section>

      <Section id="odds" title="Odds form and repeated evidence" eyebrow="Core">
        <p>
          Dividing Bayes&apos; theorem for H by the same formula for not-H cancels the awkward denominator. What&apos;s left is the cleanest version
          to use in your head:
        </p>
        <Formula
          label="Bayes in odds form"
          tex={String.raw`\underbrace{\frac{P(H \mid E)}{P(H^c \mid E)}}_{\text{posterior odds}} = \underbrace{\frac{P(H)}{P(H^c)}}_{\text{prior odds}} \times \underbrace{\frac{P(E \mid H)}{P(E \mid H^c)}}_{\text{likelihood ratio}}`}
        >
          A positive test has likelihood ratio <Tex>{String.raw`\text{LR}_+ = \text{sens}/(1-\text{spec})`}</Tex>; a negative has{" "}
          <Tex>{String.raw`\text{LR}_- = (1-\text{sens})/\text{spec}`}</Tex>. Take logs and each piece of evidence <em>adds</em> a fixed amount to the
          log-odds. Convert back with <Tex>{String.raw`p = \text{odds}/(1 + \text{odds})`}</Tex>.
        </Formula>
        <p>
          Because the posterior after one test is the prior for the next, independent results can be applied in any order, one multiplication at a
          time:
        </p>
        <SequentialUpdate />
        <Callout kind="pitfall" title="Repeated evidence must be conditionally independent">
          <p>
            Multiplying likelihood ratios assumes each result is independent <em>given</em> the true state. Re-running the same assay on the same
            sample, or asking two witnesses who talked to each other, does not double the evidence. A confirmatory test should use a different
            mechanism.
          </p>
        </Callout>
      </Section>

      <Section id="spam" title="Bayes at scale: the naive Bayes spam filter" eyebrow="In practice">
        <p>
          A spam filter computes P(spam | words). Estimating P(words | spam) for every possible combination of words is hopeless, so naive Bayes
          assumes words are independent given the class. Then the likelihood factorizes and, in log-odds, every word contributes its own additive
          score:
        </p>
        <Formula
          label="Naive Bayes in log-odds"
          tex={String.raw`\log\frac{P(\text{spam}\mid w_1,\dots,w_n)}{P(\text{ham}\mid w_1,\dots,w_n)} = \log\frac{P(\text{spam})}{P(\text{ham})} + \sum_{i=1}^{n}\log\frac{P(w_i\mid\text{spam})}{P(w_i\mid\text{ham})}`}
        />
        <SpamOdds />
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
        <Callout kind="note" title="Two details that come up in interviews">
          <p>
            Work in log space: multiplying hundreds of small probabilities underflows to 0. And smooth the counts (Laplace / add-one): a word never
            seen in ham would otherwise get <Tex>{String.raw`P(w \mid \text{ham}) = 0`}</Tex>, an infinite likelihood ratio that overrides every
            other word.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The theorem", body: "P(H | E) = P(E | H)·P(H) / P(E). Prior × likelihood, renormalized." },
            { title: "The denominator", body: "P(E) = P(E | H)P(H) + P(E | Hᶜ)P(Hᶜ): every route to the evidence, by total probability." },
            { title: "Natural frequencies", body: "Turn rates into counts out of 10,000, follow both branches, take the ratio. Hard to get wrong." },
            { title: "Base rates rule rare events", body: "When H is rare, false positives from the big not-H group dominate; specificity matters more than sensitivity." },
            { title: "Odds form", body: "Posterior odds = prior odds × likelihood ratio. In log-odds, independent evidence adds." },
            { title: "Updating", body: "Today's posterior is tomorrow's prior, valid when the pieces of evidence are conditionally independent." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "A disease has 1% prevalence. A test has 90% sensitivity and 90% specificity. You test positive. What's the probability you have the disease?",
            a: (
              <p>
                Out of 1,000 people: 10 sick, 9 test positive; 990 healthy, 99 test positive. So 9 / (9 + 99) = 1/12 ≈ 8.3%. Formally,{" "}
                <Tex>{String.raw`\frac{0.9 \cdot 0.01}{0.9\cdot 0.01 + 0.1 \cdot 0.99} = \frac{0.009}{0.108}`}</Tex>. The low prior beats the decent
                test.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Explain prior, likelihood, evidence and posterior in one sentence each.",
            a: (
              <p>
                Prior P(H): what you believed before the data. Likelihood P(E | H): how well H predicts the data you saw (a function of H, not a
                probability distribution over H). Evidence P(E): the total probability of the data across all hypotheses, a normalizing constant.
                Posterior P(H | E): updated belief, proportional to prior × likelihood.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Machine A makes 60% of a factory's parts with a 1% defect rate; machine B makes 40% with a 3% defect rate. A part is defective. Which machine probably made it?",
            a: (
              <p>
                <Tex>{String.raw`P(D) = 0.6 \cdot 0.01 + 0.4\cdot 0.03 = 0.018`}</Tex>, so{" "}
                <Tex>{String.raw`P(B \mid D) = 0.012 / 0.018 = 2/3`}</Tex>. B makes fewer parts but its 3× defect rate wins. In odds: prior 0.4:0.6,
                likelihood ratio 3, posterior 1.2:0.6 = 2:1.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "One of three coins is two-headed; the others are fair. You pick a coin at random and flip it three times: three heads. What's the probability it's the two-headed coin?",
            a: (
              <p>
                Prior odds 1:2. Likelihood ratio <Tex>{String.raw`1 / (1/2)^3 = 8`}</Tex>. Posterior odds 8:2 = 4:1, so 4/5. Each additional head
                doubles the odds again.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "With 1% prevalence and a 90%/90% test, a patient tests positive twice on independent tests. What's the probability they're sick now?",
            a: (
              <p>
                <Tex>{String.raw`\text{LR}_+ = 0.9/0.1 = 9`}</Tex>. Prior odds 1:99; after two positives, 81:99, so P = 81/180 = 45%. Still a coin flip,
                which is why confirmatory tests are designed to have far higher specificity rather than being repeats.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A screening program for a rare condition produces mostly false positives. What would you change?",
            a: (
              <p>
                Raise the prior or the specificity. Screen a higher-risk population (raises P(H)); add a second-stage test with a different mechanism
                and high specificity before acting; tune the decision threshold for a lower false-positive rate; and report positive predictive value
                (P(sick | +)) alongside sensitivity and specificity, since PPV is what depends on prevalence.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Derive the naive Bayes classifier. Why is it 'naive', and why does it often classify well anyway?",
            a: (
              <p>
                <Tex>{String.raw`P(c \mid x_1..x_n) \propto P(c)\prod_i P(x_i \mid c)`}</Tex> assuming features are conditionally independent given the class;
                predict the class with the largest log score <Tex>{String.raw`\log P(c) + \sum_i \log P(x_i\mid c)`}</Tex>. It&apos;s naive because
                correlated features (&quot;click&quot; and &quot;here&quot;) are double-counted, so its probabilities are badly calibrated (too close to 0
                or 1). Classification only needs the right <em>ranking</em> of classes, which survives that distortion surprisingly often. Use log space
                and Laplace smoothing in practice.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A coin has an unknown bias p, with a uniform prior on [0, 1]. You flip it 3 times and get 3 heads. What's the probability the next flip is heads?",
            a: (
              <p>
                The posterior density is proportional to prior × likelihood = <Tex>{String.raw`1 \cdot p^3`}</Tex>, i.e. a Beta(4, 1) distribution. The
                predictive probability of heads is the posterior mean, <Tex>{String.raw`4/(4+1) = 4/5`}</Tex>: Laplace&apos;s rule of succession,{" "}
                <Tex>{String.raw`(h+1)/(n+2)`}</Tex>. The maximum-likelihood estimate would say 1, which is overconfident after only 3 flips.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
