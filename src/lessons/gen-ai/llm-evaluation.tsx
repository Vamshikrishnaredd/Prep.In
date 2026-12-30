import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { Connections, BigIdea, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ConsistencyFigure, GroundingFigure, JudgeFigure, KappaFigure, PassAtKFigure } from "./widgets/llm-evaluation";

function ScorecardPicture() {
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full max-w-sm" role="img" aria-label="A scorecard: a golden set of questions, a judge, and check marks and crosses">
      <rect x="10" y="10" width="110" height="130" rx="8" fill="#fff" stroke="#a1a1aa" />
      <text x="65" y="30" textAnchor="middle" fontSize="11" fontWeight="700" fill="#3f3f46">Golden set</text>
      <rect x="22" y="42" width="86" height="12" rx="3" fill="#e4e4e7" />
      <rect x="22" y="62" width="86" height="12" rx="3" fill="#e4e4e7" />
      <rect x="22" y="82" width="86" height="12" rx="3" fill="#e4e4e7" />
      <rect x="22" y="102" width="86" height="12" rx="3" fill="#e4e4e7" />
      <text x="65" y="130" textAnchor="middle" fontSize="9" fill="#71717a">your own requests</text>
      <circle cx="160" cy="75" r="22" fill="#eef2ff" stroke="#6366f1" strokeWidth="2" />
      <text x="160" y="72" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4338ca">Judge</text>
      <text x="160" y="85" textAnchor="middle" fontSize="8" fill="#4338ca">both orders</text>
      <path d="M120 75 H136" stroke="#71717a" strokeWidth="2" />
      <path d="M182 75 H200" stroke="#71717a" strokeWidth="2" />
      <path d="M210 38 l6 7 l12 -14" stroke="#0f766e" strokeWidth="3" fill="none" />
      <path d="M210 62 l6 7 l12 -14" stroke="#0f766e" strokeWidth="3" fill="none" />
      <path d="M210 90 l14 14 M224 90 l-14 14" stroke="#b91c1c" strokeWidth="3" fill="none" />
      <path d="M210 118 l6 7 l12 -14" stroke="#0f766e" strokeWidth="3" fill="none" />
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A chatbot tells a customer about your refund rule. It sounds sure of itself, but is it right? This lesson shows how to mark such answers,
          and how much you can trust the mark.
        </p>
      </Lead>

      <BigIdea
        hook="Test it the way it will be used: your own questions, marked the same way each time. Never trust one marker, one answer order or one public test."
        because="A language model can look brilliant on a public test and fail on your users' real requests. A good evaluation (a test of how well it does) is a small, honest copy of your real job. You check its scores against what people think."
        mnemonic="Golden set, fair judge, check marks."
      >
        <ScorecardPicture />
      </BigIdea>

      <Section id="by-hand" title="Marking by counting words" eyebrow="Start here">
        <p>You mark written answers against a model answer: “you can return it within 30 days” (7 words). Two students write:</p>
        <ul>
          <li>
            <strong>Asha</strong>: “we give your money back for 30 days” (8 words). This is right.
          </li>
          <li>
            <strong>Ravi</strong>: “you cannot return it within 30 days” (7 words). This is wrong.
          </li>
        </ul>
        <p>
          You count the shared words. Then you find two shares: shared ÷ words the student wrote, and shared ÷ words in the model answer. To get one
          mark, call these two a and b and work out 2 × a × b ÷ (a + b).
        </p>
        <QuickCheck
          kind="predict"
          question="Asha is right and Ravi is wrong. Who gets the higher mark from counting words?"
          options={["Asha, because the answer is right", "Ravi, although the answer is wrong", "They get about the same mark"]}
          answer={1}
          explanation="Ravi. Six of the 7 words match the model answer, even though “cannot” turns the meaning around. Asha shares only “30” and “days”."
        />
        <CompareTable
          head={["Student", "Shared", "Of theirs", "Of model", "Mark"]}
          rows={[
            ["Asha (right)", "2", "2/8 = 0.25", "2/7 = 0.29", "0.27"],
            ["Ravi (wrong)", "6", "6/7 = 0.86", "6/7 = 0.86", "0.86"],
          ]}
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The model answer", "reference answer"],
            ["A rule that turns an answer into a number", "metric"],
            ["Shared words ÷ words the student wrote", "precision"],
            ["Shared words ÷ words in the model answer", "recall"],
            ["The one mark made from both", "F1"],
            ["An AI that reads and marks the answers", "judge model"],
            ["A person’s mark for an answer", "human rating"],
          ]}
        />
      </Section>

      <Section id="why-hard" title="Why evaluating an LLM is hard" eyebrow="Basics">
        <p>
          An LLM (large language model) is the kind of model behind chatbots. A classifier (a model that picks one label, such as spam or not spam) has one right label. So its accuracy, the share it gets right, is easy to
          count. A chatbot gives a free-form answer, and many different answers can be right. &quot;Explain a hash map&quot; has thousands of good replies.
          You cannot compare the text letter by letter with one reference answer.
        </p>
        <StepsList
          items={[
            { title: "Open-ended outputs", body: "There is no single correct wording. You need a rubric (a written list of what a good answer must have), a test that runs, or a judge." },
            { title: "Models change", body: "The company that runs the model can update it, or you change the prompt (the instructions you send). A score from last month may not hold today, so keep your tests and re-run them." },
            { title: "Contamination", body: "Public test questions can leak into the huge text used for training. A model that has seen the answers scores high without being able to solve new problems. Contamination means the test was in the training data." },
            { title: "Metrics can lie", body: "Word-overlap scores such as BLEU and ROUGE work like your word count. They reward similar wording, not correct meaning." },
          ]}
        />
        <Trap
          title="A high benchmark score means it will work on my task"
          wrong="The model scores well on a famous exam-style test, so it will answer my customers' billing questions well."
          right="The benchmark measures other questions, maybe ones it saw in training. Test on a set built from your own billing questions."
          why="A benchmark (a public test that many models take) is only a stand-in. The closer the test is to your real use, the more the number means."
        />
      </Section>

      <Section id="benchmarks" title="Benchmarks and pass@k" eyebrow="Core">
        <p>
          Public benchmarks are useful for a first screen. Two common kinds:
        </p>
        <CompareTable
          head={["Kind", "How it is scored", "Watch out for"]}
          rows={[
            ["Multiple-choice knowledge and reasoning (MMLU-style)", "The model picks A, B, C or D. Score = fraction correct. Cheap and exact.", "Guessing gives 25%. Prompt format changes scores. Contamination."],
            ["Code generation (HumanEval-style)", "Run the generated code against unit tests (small programs that check the result). Pass or fail, no judge needed.", "Tests may be weak. Passing tests is not the same as good code."],
          ]}
        />
        <SubHeading>pass@k: did any of k tries work?</SubHeading>
        <p>
          For code, a user can often try again. So we ask: if the model gets k attempts at a task, how likely is at least one to pass the tests? To
          estimate it, ask the model n times (n samples, with n larger than k). Count the c that pass. Then use this formula. It is called unbiased
          because it is right on average.
        </p>
        <Formula
          tex={String.raw`\text{pass@}k = 1 - \frac{\binom{n-c}{k}}{\binom{n}{k}}`}
          where={[
            [String.raw`\text{pass@}k`, "the chance that at least one of k attempts passes"],
            [String.raw`\binom{n}{k}`, "the number of ways to pick k things out of n (read “n choose k”)"],
            ["n", "samples drawn for the task"],
            ["c", "how many of them pass the tests"],
            ["k", "attempts the user is allowed"],
          ]}
        >
          <Tex>{String.raw`\binom{n-c}{k} / \binom{n}{k}`}</Tex> is the chance that k samples picked at random from the n are all failures.
          <p>
            <strong>In words:</strong> one minus the chance that all k picks fail. With n = 10, c = 2 and k = 5, that is 1 − 56 ÷ 252 = 0.778.
          </p>
        </Formula>
        <p>
          A tempting shortcut is <Tex>{String.raw`1-(1-c/n)^k`}</Tex>, treating c/n as the true success rate. It is biased: with few samples it
          is too low. The calculator below shows both.
        </p>
        <QuickCheck
          kind="predict"
          question="You drew n = 10 samples for a task and 2 of them passed the tests. What is pass@5?"
          options={["20%", "About 67%", "About 78%", "100%"]}
          answer={2}
          explanation="pass@5 = 1 - C(8,5)/C(10,5) = 1 - 56/252, about 0.778. The naive formula gives 1 - 0.8^5, about 0.672, which is too low. Move the sliders below to see the gap."
        />
        <PassAtKFigure />
        <CodeBlock
          title="pass@k without overflow"
          lang="python"
          code={`import numpy as np

def pass_at_k(n, c, k):
    if n - c < k:          # fewer than k failures: any k samples include a pass
        return 1.0
    return 1.0 - np.prod(1.0 - k / np.arange(n - c + 1, n + 1))

print(round(pass_at_k(10, 2, 1), 3))
print(round(pass_at_k(10, 2, 5), 3))
print(round(pass_at_k(200, 20, 10), 3))
print(round(1 - (1 - 20/200)**10, 3))   # naive version`}
          output={`0.2
0.778
0.66
0.651`}
        />
        <Callout kind="note" title="Going deeper: very large n">
          For large n, the “n choose k” numbers become too big for the computer (overflow). So the code multiplies many small ratios instead.
        </Callout>
      </Section>

      <Section id="golden-set" title="Your task beats the leaderboard" eyebrow="Core">
        <p>
          The most useful evaluation is the one you build yourself: a <strong>golden set</strong>, a fixed collection of real requests where you
          know what a good result looks like. Build it like this:
        </p>
        <StepsList
          items={[
            { title: "Collect real requests", body: "Take real user questions, with names and private details removed. Do not use ones you invent. Include the hard, messy and unwelcome ones: typos, off-topic, attempts to break it." },
            { title: "Write the target", body: "A reference answer where one exists, or a rubric where it does not (\"mentions the 30-day window, does not promise a refund\")." },
            { title: "Slice by category", body: "A slice is one group of items. Tag each item (billing, how-to, safety, long inputs). An overall 90% can hide 50% on one slice that matters." },
            { title: "Freeze, version, re-run", body: "Keep the set fixed so scores can be compared. Re-run it when you change the model, the prompt or the document search. Add each new failure from real use to the set." },
            { title: "Keep it private", body: "Never publish it or put it in training data, or you recreate contamination yourself." },
          ]}
        />
        <Callout kind="tip" title="How big?">
          Start with 50 to 200 items. Even that catches many regressions (things that used to work and now fail). Grow it from real failures. With few
          items, a score difference of a few points may be only luck.
        </Callout>
      </Section>

      <Section id="llm-judge" title="LLM-as-judge" eyebrow="Advanced">
        <p>
          Reading thousands of answers by hand is slow. So we often ask a second LLM
          to grade: the <strong>judge</strong>. Two common set-ups:
          <em> absolute scoring</em> (&quot;rate this answer 1 to 5 using this rubric&quot;) and <em>pairwise comparison</em> (&quot;which of A or B is
          better?&quot;). Pairwise is usually steadier than a raw score, and a written rubric (what counts as correct, helpful, safe) makes both
          steadier.
        </p>
        <p>
          But a judge is a model, with its own habits. Three known biases:
        </p>
        <StepsList
          items={[
            { title: "Position bias", body: "The judge favours the answer shown first (or last). Swap the order: if the verdict flips, the judge was reacting to position." },
            { title: "Verbosity bias", body: "A longer answer looks more thorough, so it wins even when it is not better." },
            { title: "Self-preference", body: "A model tends to rate text written by itself, or by its own family, higher." },
          ]}
        />
        <Trap
          title="An LLM judge is a neutral referee"
          wrong="One judge, one prompt, one order: report its win rate as the truth."
          right="Judge both orders and count only consistent wins (or randomise the order). Control for length. Use a different, stronger model as judge. Check it against human labels."
          why="These biases are not random. They push every comparison the same way, so averaging does not remove them."
        />
        <p>
          Try the toy judge below. Its verdicts are written in advance, but the pattern is the real one. In the rows where swapping the order flips
          the verdict, the judge picked the first place both times.
        </p>
        <JudgeFigure />
        <Callout kind="note" title="Calibrate against humans">
          Before trusting a judge, have people label 50 to 100 items, then measure how often the judge agrees with them. If agreement is low, fix the rubric
          or the judge, not the model.
        </Callout>
      </Section>

      <Section id="human-eval" title="Human evaluation and agreement" eyebrow="Advanced">
        <p>
          Human ratings are the standard to compare with, but people disagree too. To see whether their labels can be trusted, have two people (raters)
          label the same items. Then measure how much they agree. The simple way is <em>observed agreement</em>: the share of items where they match. It looks fine, but it
          is misleading when one label is common.
        </p>
        <p>
          If almost every answer is good, two raters who label &quot;good&quot; at random will match often by luck. <strong>Cohen&apos;s kappa</strong>
          removes the part of agreement that chance alone would produce:
        </p>
        <Formula
          tex={String.raw`\kappa = \frac{p_o - p_e}{1 - p_e}`}
          where={[
            [String.raw`\kappa`, "kappa, a Greek letter: the agreement left after removing luck"],
            ["p_o", "observed agreement"],
            ["p_e", "agreement expected by chance, from each rater's own label rates"],
          ]}
        >
          κ = 1 is perfect agreement, κ = 0 is no better than chance, and κ below 0 is worse than chance.
          <p>
            <strong>In words:</strong> the agreement above luck, divided by the most there could be above luck. With 80% observed and 78% by chance:
            (0.80 − 0.78) ÷ (1 − 0.78) = 0.09.
          </p>
        </Formula>
        <QuickCheck
          kind="predict"
          question="Two raters agree on 80% of 20 items. Almost every answer is good: rater A says good 17 times, rater B 18 times. Is 80% agreement good evidence of reliable labels?"
          options={[
            "Yes, 80% is high",
            "No: chance alone would give about 78%, so kappa is near 0.1",
            "No: kappa would be exactly 0",
            "Cannot tell without a third rater",
          ]}
          answer={1}
          explanation="p_e = (17x18 + 3x2) / 400 = 0.78, so kappa = (0.80 - 0.78) / (1 - 0.78), about 0.09. The balanced preset in the figure below also has 80% agreement but kappa 0.6."
        />
        <KappaFigure />
        <Trap
          title="80% agreement means the raters agree well"
          wrong="Raw agreement of 80% is high, so the labels are reliable."
          right="Compare with chance agreement. When 17 of 20 are good, chance gives 78%, so 80% is nearly nothing (kappa about 0.09)."
          why="Raw agreement overstates reliability whenever one label dominates. Kappa corrects for it."
        />
      </Section>

      <Section id="hallucinations" title="Hallucinations" eyebrow="Advanced">
        <p>
          A <strong>hallucination</strong> is output that sounds fluent and confident but is not supported by facts or by the material given. Two
          useful types, and a third without a source:
        </p>
        <CompareTable
          head={["Type", "Meaning", "Example (source says: 16 GB of memory)"]}
          rows={[
            ["Intrinsic", "Contradicts the source it was given", "\"It has 32 GB of memory.\""],
            ["Extrinsic", "Adds claims that are not in the source (may or may not be true)", "\"It has a backlit keyboard.\""],
            ["Factual error", "Wrong about the world, with no source to check", "\"Sydney is the capital of Australia.\""],
          ]}
        />
        <p>
          Often the model first looks up documents and answers from them. This is RAG (retrieval-augmented generation). To measure hallucination then,
          split the answer into small claims and check each against the source. The
          <strong> groundedness</strong> score is supported claims divided by all claims. In practice an LLM judge does the checking, or an entailment model (one trained to
          tell whether a text supports a claim). Here the labels are written in advance so you can see the logic.
        </p>
        <GroundingFigure />
        <SubHeading>Ways to reduce hallucination</SubHeading>
        <StepsList
          items={[
            { title: "Ground with RAG and citations", body: "Retrieve the evidence, answer from it, and show which passage supports each claim, so wrong claims can be spotted. See RAG." },
            { title: "Allow \"I don't know\"", body: "Tell the model it may say it cannot find the answer. Models guess less when refusing is an accepted answer." },
            { title: "Lower the temperature for facts", body: "Temperature sets how random the word choice is. Less randomness means fewer wild guesses (it does not make a wrong belief right)." },
            { title: "Self-consistency checks", body: "Ask for several answers. If they disagree, the model is probably guessing, so say you do not know or check again. Agreement is a hint, not proof." },
            { title: "Verify with tools", body: "Use a calculator, a database or a search for facts and numbers, instead of the model's memory." },
          ]}
        />
        <p>Try self-consistency below. Notice the last row.</p>
        <ConsistencyFigure />
        <Callout kind="pitfall" title="Consistent is not the same as correct">
          A model can be consistently wrong, because the same false belief comes out every time. Self-consistency catches random guessing, not mistakes that repeat every time.
        </Callout>
      </Section>

      <Section id="online" title="Online evaluation" eyebrow="Advanced">
        <p>
          Offline tests (golden set, benchmarks) are fast and repeatable but only copy real use roughly. <strong>Online evaluation</strong> measures live
          behaviour once real users are involved.
        </p>
        <CompareTable
          head={["", "Offline", "Online"]}
          rows={[
            ["Data", "Fixed golden set", "Real, changing traffic"],
            ["Speed and cost", "Minutes, no user risk", "Days of traffic, real users exposed"],
            ["Good for", "Catching things that broke, before launch", "Seeing what users actually do and prefer"],
          ]}
        />
        <StepsList
          items={[
            { title: "A/B tests", body: "Send some users to the new version and the rest to the old one. Compare a metric, such as how many finish their task or come back. Decide how many users you need first. See A/B testing." },
            { title: "User feedback", body: "Thumbs up and down are cheap, but only a few people click, and they tend to be the very happy or very unhappy. Treat them as a biased sample, not as the truth." },
            { title: "Guardrail metrics", body: "Numbers that must not get worse: how often it refuses, latency (waiting time), cost per request, safety warnings. A new model that is smarter but twice as slow or expensive may still lose." },
          ]}
        />
        <p>
          The usual flow: benchmarks to shortlist, golden set to choose, online test to confirm. See{" "}
          <Link className="font-semibold text-indigo-600 underline" href="/statistics/ab-testing">A/B testing end to end</Link> for how to run the test properly.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Eight cards. Flip each one, and say the answer aloud before you look.</p>
        <RecallCards
          cards={[
            { front: "What is the unbiased pass@k estimator?", back: "pass@k = 1 − C(n−c, k) / C(n, k): draw n samples, c pass. It is the chance that k random samples are not all failures." },
            { front: "n = 10 samples, 2 pass. pass@5? And the naive estimate?", back: "1 − C(8,5)/C(10,5) = 1 − 56/252 ≈ 0.778. Naive 1 − 0.8⁵ ≈ 0.672 is too low." },
            { front: "Cohen's kappa formula?", back: "κ = (p_o − p_e) / (1 − p_e). p_o = observed agreement; p_e = agreement expected by chance from each rater's own label rates." },
            { front: "Raters agree 80%; A says good 17/20, B 18/20. Kappa?", back: "p_e = (17×18 + 3×2) / 400 = 0.78. κ = (0.80 − 0.78) / (1 − 0.78) ≈ 0.09. The 80% was mostly chance." },
            { front: "Why judge in both orders?", back: "LLM judges tend to favour a slot. If the verdict flips when you swap A and B, it was position, not quality. Count only consistent wins." },
            { front: "Why can't a public leaderboard choose your model?", back: "It tests other questions, and test items may have leaked into training data (contamination). Build a golden set from your own real requests." },
            { front: "A high benchmark score means it will work on my task. True?", back: "No. Different task, different data, possible contamination. The score is a proxy; test on your own golden set." },
            { front: "An LLM judge is a neutral referee. True?", back: "No. It has position, verbosity and self-preference bias. Swap orders, control length, use another model, and check against human labels." },
          ]}
        />
        <Connections
          items={[
            { href: "/gen-ai/rag", title: "Retrieval-augmented generation", why: "Grounding the answer in retrieved text is the main fix for hallucination, and groundedness is how you score it." },
            { href: "/gen-ai/advanced-rag", title: "Advanced RAG", why: "Evaluating retrieval and generation separately, with a golden set, is how you improve a RAG system." },
            { href: "/gen-ai/llm-training", title: "How LLMs are trained", why: "Training on web text is where benchmark contamination and confident wrong answers come from." },
            { href: "/gen-ai/prompting", title: "Prompting", why: "Judge prompts and rubrics are prompts; wording and order change the verdict." },
            { href: "/statistics/ab-testing", title: "A/B testing end to end", why: "Online evaluation of a model change is an A/B test, with the same sample-size and guardrail rules." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Review">
        <KeyIdeas
          items={[
            { title: "Test on your own task", body: "A golden set from real requests, with reference answers or rubrics, sliced by category, frozen and re-run on every change." },
            { title: "pass@k", body: "Run unit tests on n samples, c pass. pass@k = 1 − C(n−c,k)/C(n,k). The naive 1−(1−c/n)^k is biased low." },
            { title: "LLM judge", body: "Use a rubric, both orders, a different or stronger model, and calibrate on human labels. Watch for position, verbosity and self-preference bias." },
            { title: "Agreement", body: "Report Cohen's kappa, not raw agreement, because chance agreement can be high when one label dominates." },
            { title: "Hallucination", body: "Intrinsic contradicts the source, extrinsic adds to it. Measure groundedness = supported / total claims. Reduce with RAG and citations, \"I don't know\", self-consistency and tools." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How would you evaluate a customer-support chatbot before launch?",
            a: "In short: Test it on real questions from your own users, check the scores with people, then try it on a few live users. Build a golden set of real, anonymised requests with reference answers or rubrics, tagged by category (billing, how-to, safety, abuse). Score it with unit-style checks where possible (does it cite the right policy?), an LLM judge calibrated on human labels for the rest, and humans on a sample. Look at slices, not only the average, and include adversarial prompts. Add guardrail checks: refusal rate, latency, cost. Then do a small online test (shadow mode or A/B) before full rollout.",
          },
          {
            level: "Medium",
            q: "What is pass@k and why is the naive formula wrong?",
            a: "In short: It is the chance that at least one of k tries works, and the shortcut formula guesses too low. pass@k is the probability that at least one of k attempts passes the unit tests. With n samples and c passing, the unbiased estimator is 1 − C(n−c,k)/C(n,k). The naive 1−(1−c/n)^k plugs in c/n as if it were the true success rate; with few samples it is biased low (n = 10, c = 2, k = 5 gives 0.67 against the correct 0.78). Compute it as a product of ratios to avoid huge binomials.",
          },
          {
            level: "Medium",
            q: "What are the pitfalls of LLM-as-judge and how do you fix them?",
            a: "In short: An AI marker has habits that tilt its marks, so swap the order and compare it with people. Position bias (favours the first or last slot), verbosity bias (longer wins), and self-preference (rates its own family higher). Fixes: judge both orders and count only consistent wins or randomise the order; control or penalise length; use a different and usually stronger model; write a clear rubric; use pairwise comparison; and calibrate against human labels, reporting agreement as kappa.",
          },
          {
            level: "Easy",
            q: "What is benchmark contamination?",
            a: "In short: The model saw the exam while it was learning, so its score looks too good. This happens when test questions or answers appear in the training data. Scores then overstate real ability. Mitigations: private held-out sets, fresh questions written after the training cutoff, checking for overlap, and relying on your own golden set.",
          },
          {
            level: "Hard",
            q: "How do you measure hallucination in a RAG system?",
            a: "In short: Break the answer into small claims and check each one against the documents it was given. Split each answer into atomic claims and check each against the retrieved passages with an entailment model or an LLM judge, labelling supported, contradicted or not in source. Report groundedness (supported / total) and the rate of contradictions, which are the most serious. Separately check retrieval quality, because a missing passage causes wrong answers. Also use self-consistency (sample several answers, disagreement signals guessing) and human spot checks, and remember a consistently wrong model can pass consistency.",
          },
          {
            level: "Medium",
            q: "Offline versus online evaluation: when do you use each?",
            a: "In short: Test offline first to choose safely, then test online to confirm that real users are better off. Offline (benchmarks, golden set) is fast, cheap and repeatable, so use it to shortlist and catch regressions before users see anything. Online (A/B tests, user feedback, guardrail metrics) shows real behaviour and preference but costs time and exposes users. Thumbs up and down are a biased sample. Use offline to decide what to ship, and online to confirm it actually helps and did not hurt refusal rate, latency or cost.",
          },
        ]}
      />
    </>
  );
}
