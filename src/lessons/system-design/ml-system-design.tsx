import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { DriftMonitor, LifecycleMap, OfflineOnline, TwoStageFunnel } from "./widgets/ml-system-design";

export default function Lesson() {
  return (
    <>
      <Lead>
        An ML system design interview is not a modelling quiz. It asks whether you can turn a vague business goal into a loop that collects data, trains, serves, measures and improves a model
        safely. This lesson gives you a framework to walk through out loud, and lets you poke at each part of the machine.
      </Lead>

      <Section id="framework" title="A framework you can say out loud" eyebrow="Basics">
        <p>Spend the first five minutes on the problem, not the model. A reliable order:</p>
        <ol className="my-3 list-decimal space-y-1 pl-6">
          <li><strong>Business goal and metric.</strong> What decision does the prediction drive? Pick one primary metric (for example, watch time or fraud losses prevented) and guardrails (latency, complaints).</li>
          <li><strong>Data and labels.</strong> Where do events come from, how is the label defined, how long does it take to arrive, and how is it biased?</li>
          <li><strong>Features.</strong> User, item and context features; what is fresh versus slow; what must be available at prediction time.</li>
          <li><strong>Model choice and baseline.</strong> Start simple (popularity, logistic regression, GBDT) and justify any added complexity.</li>
          <li><strong>Offline evaluation.</strong> Time-based split, metrics matched to the goal (AUC, precision at k, NDCG), and slices.</li>
          <li><strong>Serving and latency.</strong> Batch or real-time, the latency budget, caching, fallbacks.</li>
          <li><strong>Online evaluation.</strong> Shadow, canary, A/B test with guardrails.</li>
          <li><strong>Monitoring and retraining.</strong> Drift, freshness, delayed labels, retrain triggers.</li>
        </ol>
        <Callout kind="tip" title="Name the failure modes">
          Interviewers remember candidates who say not only what a component is but how it fails: leakage, training/serving skew, stale features, feedback loops. The map below lists one for every box.
        </Callout>
        <LifecycleMap />
        <QuickCheck
          question="Offline you compute a feature with a SQL window over the last 7 days. Online, an engineer re-implements it in Java and uses the last 7 days ending at midnight. What is this?"
          options={["Concept drift", "Training/serving skew", "Label leakage", "Class imbalance"]}
          answer={1}
          explanation="The same feature has two definitions, so the model sees a different distribution in production than in training. The fix is a single shared feature definition (a feature store) and logging the features as served."
        />
      </Section>

      <Section id="funnel" title="Serving at scale: the recommender funnel" eyebrow="Core idea">
        <p>
          You cannot run a heavy model on ten million items per request. Large recommenders use a funnel: a cheap <strong>candidate generation</strong> stage narrows millions to a thousand or so, a
          heavier <strong>ranking</strong> model scores those, and a <strong>re-ranking</strong> pass applies diversity, freshness and business rules to the final slate. Each stage trades recall for cost.
        </p>
        <TwoStageFunnel />
        <Callout kind="intuition" title="Where to spend the budget">
          Recall lost in stage one can never be recovered later, so generators are tuned for recall. Ranking is tuned for precision at the top. Only the ranker touches every candidate, so its per-item cost
          multiplied by K1 usually dominates the latency.
        </Callout>
        <CompareTable
          head={["", "Batch scoring", "Real-time scoring"]}
          rows={[
            ["Freshness", "Up to one cadence old", "Reacts to the current session"],
            ["Cost", "Cheap, bulk compute", "Always-on serving, online feature store"],
            ["Latency", "Table lookup", "p99 budget across every hop"],
            ["Cold start", "New users have no score", "Handled with context features"],
            ["Good for", "Email, nightly risk scores", "Feeds, ads, payments fraud"],
          ]}
        />
      </Section>

      <Section id="drift" title="Monitoring: catching drift early" eyebrow="Production">
        <p>
          Labels often arrive late, so you watch the inputs first. The Population Stability Index compares the live distribution of a feature with its training distribution over fixed bins:
        </p>
        <Formula
          tex={String.raw`\mathrm{PSI}=\sum_{i=1}^{B}\left(a_i-e_i\right)\ln\frac{a_i}{e_i}`}
          label="Population Stability Index"
          where={[
            [String.raw`e_i`, "share of training data in bin i"],
            [String.raw`a_i`, "share of live data in bin i"],
            [String.raw`B`, "number of bins (often 10, cut at training deciles)"],
          ]}
        />
        <DriftMonitor />
        <CodeBlock
          lang="python"
          title="psi.py"
          code={`import numpy as np

def psi(train, live, bins=10, eps=1e-4):
    # Cut points come from the TRAINING data so each bin holds ~10% of it.
    cuts = np.quantile(train, np.linspace(0, 1, bins + 1)[1:-1])
    e = np.bincount(np.searchsorted(cuts, train), minlength=bins) / len(train)
    a = np.bincount(np.searchsorted(cuts, live), minlength=bins) / len(live)
    e, a = np.clip(e, eps, None), np.clip(a, eps, None)  # avoid log(0)
    return float(np.sum((a - e) * np.log(a / e)))

# psi < 0.1 stable, 0.1-0.25 watch, > 0.25 act`}
        />
        <Callout kind="pitfall" title="PSI is a smoke alarm">
          Thresholds of 0.1 and 0.25 are conventions. PSI depends on binning, ignores feature importance, and says nothing about the label relationship (concept drift). Pair it with prediction drift and the
          true metric once labels mature.
        </Callout>
        <QuickCheck
          question="A feature has PSI = 0.31 but the model's AUC is unchanged. What is the most sensible reading?"
          options={[
            "The PSI calculation must be wrong",
            "The feature moved but may not matter much to the model, so investigate and keep watching",
            "Retrain immediately, always",
            "Ignore PSI from now on",
          ]}
          answer={1}
          explanation="PSI measures input shift, not damage. Check the feature's importance and the delayed true metric before acting; also check for an upstream bug."
        />
      </Section>

      <Section id="evaluation" title="Offline vs online evaluation" eyebrow="Advanced">
        <p>
          Offline metrics are cheap and fast, so use them to reject bad ideas. They cannot see latency, user behaviour change or feedback effects, so use an online experiment to accept good ones. Roll
          out in stages so a mistake costs little.
        </p>
        <OfflineOnline />
        <Callout kind="note" title="Details that interviewers probe">
          Randomise by user, not request. Fix the sample size and duration before the test. Check for sample-ratio mismatch. Watch guardrails as well as the primary metric. Keep a long-term holdout for effects
          that take weeks to appear.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Goal before model", body: "Start with the decision, one primary metric and guardrails, then data, labels and a baseline." },
            { title: "Skew and leakage are the classic bugs", body: "One feature definition for both paths, point-in-time joins, time-based splits." },
            { title: "Funnel the compute", body: "Cheap high-recall candidates, then a precise ranker, then re-ranking; budget latency per stage at p99." },
            { title: "Offline screens, online decides", body: "Shadow, canary, then a pre-sized A/B test with guardrails and rollback." },
            { title: "Monitor inputs, outputs and outcomes", body: "PSI under 0.1 stable, 0.1 to 0.25 watch, over 0.25 act; confirm with the delayed true metric." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "What is training/serving skew and how do you prevent it?", a: "The model sees features computed differently in production than in training. Prevent it with a single shared feature definition (a feature store or shared library), logging served features, and comparing them to offline values." },
          { level: "Easy", q: "Why use a time-based split instead of a random one?", a: "Random splits on time-ordered data let information from the future leak into training, so offline metrics are optimistic. Training on the past and validating on the next period mimics deployment." },
          { level: "Medium", q: "Batch or real-time serving for a feed ranker? For a nightly churn score?", a: "Feed ranking needs session context and freshness, so real-time with an online feature path and a p99 budget. Churn scores change slowly and are consumed in bulk, so nightly batch is cheaper and simpler." },
          { level: "Medium", q: "Why a two-stage recommender?", a: "Scoring millions of items with an expensive model per request is impossible. A cheap candidate generator keeps recall high, then a heavier ranker scores a few hundred or thousand items, then re-ranking adds diversity and rules." },
          { level: "Hard", q: "The offline AUC improved by 0.02 but the A/B test shows no lift. Why?", a: "Possible causes: leakage inflating offline AUC, offline and online distributions differing, added latency, a metric that does not match the business goal, an underpowered test, or a position or feedback bias in the logged data. Audit features first, then check power and guardrails." },
          { level: "Hard", q: "How would you detect and respond to drift when labels arrive 60 days late?", a: "Monitor input drift (PSI or KS per feature), prediction distribution and data quality as early signals, with proxy metrics. Compute the true metric as labels mature, and keep a retrain trigger and a rollback path. Investigate upstream changes before retraining on bad data." },
        ]}
      />
    </>
  );
}
