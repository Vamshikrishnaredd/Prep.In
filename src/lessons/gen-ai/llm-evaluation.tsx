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
        Training a language model is only half the job. The other half is knowing whether it is any good for your task, and
        whether you can trust what it says. This lesson covers how to measure an LLM (benchmarks, judges, humans, live
        traffic) and how to catch hallucinations, which are confident statements that are not supported by facts.
      </Lead>

      <BigIdea
        hook="Test it the way it will be used: your own questions, judged consistently, with numbers you trust (and never trust one judge, one order or one benchmark)."
        because="An LLM can look brilliant on a public test and fail on your users' real requests. A good evaluation is a small, honest copy of your real job, scored in a way that you have checked against people."
        mnemonic="Golden set, fair judge, check marks."
      >
        <ScorecardPicture />
      </BigIdea>

      <Section id="why-hard" title="Why evaluating an LLM is hard" eyebrow="Basics">
        <p>
          A classifier has one right label, so accuracy is easy. A chatbot gives an open-ended answer, and many different answers can be
          right. &quot;Explain a hash map&quot; has thousands of good replies, so you cannot just compare strings with a reference.
        </p>
        <StepsList
          items={[
            { title: "Open-ended outputs", body: "There is no single correct string. You need a rubric, a test that runs, or a judge." },
            { title: "Models change", body: "A provider can update a hosted model, or you change a prompt. A score from last month may not hold today, so keep your tests and re-run them." },
            { title: "Contamination", body: "Public test questions can leak into the huge text used for training. A model that has seen the answers scores high without being able to solve new problems. Contamination means the test was in the training data." },
            { title: "Metrics can lie", body: "Word-overlap scores (BLEU, ROUGE) reward similar wording, not correct meaning. A true answer in different words scores low." },
          ]}
        />
        <Trap
          title="A high benchmark score means it will work on my task"
          wrong="The model scores well on a famous exam-style test, so it will answer my customers' billing questions well."
          right="The benchmark measures other questions, maybe ones it saw in training. Test on a set built from your own billing questions."
          why="A benchmark is a proxy. The closer the test is to your real use, the more the number means."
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
            ["Code generation (HumanEval-style)", "Run the generated code against unit tests. Pass or fail, no judge needed.", "Tests may be weak. Passing tests is not the same as good code."],
          ]}
        />
        <SubHeading>pass@k: did any of k tries work?</SubHeading>
        <p>
          For code, a user can often try again. So we ask: if the model gets k attempts at a task, how likely is at least one to pass
          the tests? To estimate it, draw n samples (n larger than k), count the c that pass, and use the unbiased estimator:
        </p>
        <Formula
          tex={String.raw`\text{pass@}k = 1 - \frac{\binom{n-c}{k}}{\binom{n}{k}}`}
          where={[
            ["n", "samples drawn for the task"],
            ["c", "how many of them pass the tests"],
            ["k", "attempts the user is allowed"],
          ]}
        >
          <Tex>{String.raw`\binom{n-c}{k} / \binom{n}{k}`}</Tex> is the chance that k samples picked at random from the n are all failures.
        </Formula>
        <p>
          A tempting shortcut is <Tex>{String.raw`1-(1-c/n)^k`}</Tex>, treating c/n as the true success rate. It is biased: with few samples it
          is too low. The calculator below shows both. For large n, the binomials overflow, so code multiplies a product of small ratios instead.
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
      </Section>

      <Section id="golden-set" title="Your task beats the leaderboard" eyebrow="Core">
        <p>
          The most useful evaluation is the one you build yourself: a <strong>golden set</strong>, a fixed collection of real inputs with a
          known good outcome. Build it like this:
        </p>
        <StepsList
          items={[
            { title: "Collect real requests", body: "Take real user questions (anonymised), not ones you invent. Include the hard, messy and unwelcome ones: typos, off-topic, attempts to break it." },
            { title: "Write the target", body: "A reference answer where one exists, or a rubric where it does not (\"mentions the 30-day window, does not promise a refund\")." },
            { title: "Slice by category", body: "Tag each item (billing, how-to, safety, long inputs). An overall 90% can hide 50% on one slice that matters." },
            { title: "Freeze, version, re-run", body: "Keep the set fixed so scores are comparable. Re-run on every model, prompt or retrieval change, and track the trend. Add each new production failure to the set." },
            { title: "Keep it private", body: "Never publish it or put it in training data, or you recreate contamination yourself." },
          ]}
        />
        <Callout kind="tip" title="How big?">
          Start with 50 to 200 items. Even that catches most regressions; grow it from real failures. With few items, a score difference of a few points is
          noise.
        </Callout>
      </Section>

      <Section id="llm-judge" title="LLM-as-judge" eyebrow="Advanced">
        <p>
          Reading thousands of answers by hand is slow. So we often ask a second LLM to grade: the <strong>judge</strong>. Two common set-ups:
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
          why="Biases are systematic, not random: they push every comparison the same way, so averaging does not remove them."
        />
        <p>
          Try the toy judge below. Its verdicts are scripted, but the pattern is the real one: in the order-flip rows, the judge just picked the
          first slot.
        </p>
        <JudgeFigure />
        <Callout kind="note" title="Calibrate against humans">
          Before trusting a judge, have people label 50 to 100 items, then measure how often the judge agrees with them. If agreement is low, fix the rubric
          or the judge, not the model.
        </Callout>
      </Section>

      <Section id="human-eval" title="Human evaluation and agreement" eyebrow="Advanced">
        <p>
          Humans are the reference, but they disagree too. To see whether human labels are reliable, have two people label the same items and
          measure how much they agree. The simple way is <em>observed agreement</em>: the share of items where they match. It looks fine, but it
          is misleading when one label is common.
        </p>
        <p>
          If almost every answer is good, two raters who label &quot;good&quot; at random will match often by luck. <strong>Cohen&apos;s kappa</strong>
          removes the part of agreement that chance alone would produce:
        </p>
        <Formula
          tex={String.raw`\kappa = \frac{p_o - p_e}{1 - p_e}`}
          where={[
            ["p_o", "observed agreement"],
            ["p_e", "agreement expected by chance, from each rater's own label rates"],
          ]}
        >
          κ = 1 is perfect agreement, κ = 0 is no better than chance, and κ below 0 is worse than chance.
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
          To measure it when you have a source (a RAG answer), split the answer into small claims and check each against the source. The
          <strong> groundedness</strong> score is supported claims divided by all claims. In practice the checking is done by a trained entailment
          model or an LLM judge; here the labels are scripted so you can see the logic.
        </p>
        <GroundingFigure />
        <SubHeading>Ways to reduce hallucination</SubHeading>
        <StepsList
          items={[
            { title: "Ground with RAG and citations", body: "Retrieve the evidence, answer from it, and show which passage supports each claim, so wrong claims can be spotted. See RAG." },
            { title: "Allow \"I don't know\"", body: "Tell the model it may say it cannot find the answer. Models guess less when refusing is an accepted answer." },
            { title: "Lower the temperature for facts", body: "Less sampling randomness means fewer wild guesses (it does not make a wrong belief right)." },
            { title: "Self-consistency checks", body: "Sample several answers. If they disagree, the model is probably guessing: abstain or check again. Agreement is a signal, not proof." },
            { title: "Verify with tools", body: "Use a calculator, a database or a search for facts and numbers, instead of the model's memory." },
          ]}
        />
        <p>Try self-consistency below. Notice the last row.</p>
        <ConsistencyFigure />
        <Callout kind="pitfall" title="Consistent is not the same as correct">
          A model can be consistently wrong, because the same false belief comes out every time. Self-consistency catches random guessing, not
          systematic mistakes.
        </Callout>
      </Section>

      <Section id="online" title="Online evaluation" eyebrow="Advanced">
        <p>
          Offline tests (golden set, benchmarks) are fast and repeatable but only approximate real use. <strong>Online evaluation</strong> measures live
          behaviour once real users are involved.
        </p>
        <CompareTable
          head={["", "Offline", "Online"]}
          rows={[
            ["Data", "Fixed golden set", "Real, changing traffic"],
            ["Speed and cost", "Minutes, no user risk", "Days of traffic, real users exposed"],
            ["Good for", "Catching regressions before launch", "Seeing what users actually do and prefer"],
          ]}
        />
        <StepsList
          items={[
            { title: "A/B tests", body: "Send some users to the new version and the rest to the old one, then compare a metric such as task success or retention. Size the test first. See A/B testing." },
            { title: "User feedback", body: "Thumbs up and down are cheap, but only a few people click, and they are the very happy or very unhappy. Treat them as a biased sample, not as the truth." },
            { title: "Guardrail metrics", body: "Numbers that must not get worse: refusal rate, latency, cost per request, safety flags. A new model that is smarter but twice as slow or expensive may still lose." },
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
            a: "Build a golden set of real, anonymised requests with reference answers or rubrics, tagged by category (billing, how-to, safety, abuse). Score it with unit-style checks where possible (does it cite the right policy?), an LLM judge calibrated on human labels for the rest, and humans on a sample. Look at slices, not only the average, and include adversarial prompts. Add guardrail checks: refusal rate, latency, cost. Then do a small online test (shadow mode or A/B) before full rollout.",
          },
          {
            level: "Medium",
            q: "What is pass@k and why is the naive formula wrong?",
            a: "pass@k is the probability that at least one of k attempts passes the unit tests. With n samples and c passing, the unbiased estimator is 1 − C(n−c,k)/C(n,k). The naive 1−(1−c/n)^k plugs in c/n as if it were the true success rate; with few samples it is biased low (n = 10, c = 2, k = 5 gives 0.67 against the correct 0.78). Compute it as a product of ratios to avoid huge binomials.",
          },
          {
            level: "Medium",
            q: "What are the pitfalls of LLM-as-judge and how do you fix them?",
            a: "Position bias (favours the first or last slot), verbosity bias (longer wins), and self-preference (rates its own family higher). Fixes: judge both orders and count only consistent wins or randomise the order; control or penalise length; use a different and usually stronger model; write a clear rubric; use pairwise comparison; and calibrate against human labels, reporting agreement as kappa.",
          },
          {
            level: "Easy",
            q: "What is benchmark contamination?",
            a: "When test questions or answers appear in the training data, so the model has effectively seen the exam. Scores then overstate real ability. Mitigations: private held-out sets, fresh questions written after the training cutoff, checking for overlap, and relying on your own golden set.",
          },
          {
            level: "Hard",
            q: "How do you measure hallucination in a RAG system?",
            a: "Split each answer into atomic claims and check each against the retrieved passages with an entailment model or an LLM judge, labelling supported, contradicted or not in source. Report groundedness (supported / total) and the rate of contradictions, which are the most serious. Separately check retrieval quality, because a missing passage causes wrong answers. Also use self-consistency (sample several answers, disagreement signals guessing) and human spot checks, and remember a consistently wrong model can pass consistency.",
          },
          {
            level: "Medium",
            q: "Offline versus online evaluation: when do you use each?",
            a: "Offline (benchmarks, golden set) is fast, cheap and repeatable, so use it to shortlist and catch regressions before users see anything. Online (A/B tests, user feedback, guardrail metrics) shows real behaviour and preference but costs time and exposes users. Thumbs up and down are a biased sample. Use offline to decide what to ship, and online to confirm it actually helps and did not hurt refusal rate, latency or cost.",
          },
        ]}
      />
    </>
  );
}
