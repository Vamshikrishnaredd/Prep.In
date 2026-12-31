import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DriftMonitor, LifecycleMap, OfflineOnline, TwoStageFunnel } from "./widgets/ml-system-design";

/** The five steps of the tea stall, drawn as a circle. */
function LoopPicture() {
  const boxes = [
    [88, 14, "1 write down"],
    [164, 74, "2 make a rule"],
    [148, 158, "3 test it"],
    [28, 158, "4 use it"],
    [8, 74, "5 watch"],
  ] as const;
  return (
    <svg
      viewBox="0 0 260 196"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five steps in a circle: write down, make a rule, test it, use it, watch, and then back to the start"
    >
      <path
        d="M174 34L200 68M192 66L200 68L201 60M212 106L200 152M197 144L200 152L206 146M144 172L118 172M125 167L118 172L125 177M58 154L48 108M45 116L48 108L54 113M58 70L84 36M76 39L84 36L84 44"
        fill="none"
        stroke="#a1a1aa"
        strokeWidth={2}
      />
      {boxes.map(([x, y, label]) => (
        <g key={label}>
          <rect x={x} y={y} width={86} height={28} rx={8} fill="#eef2ff" stroke="#4f46e5" strokeWidth={1.5} />
          <text x={x + 43} y={y + 18} fontSize={11} textAnchor="middle" fill="#312e81">
            {label}
          </text>
        </g>
      ))}
      <text x={130} y={104} fontSize={12} textAnchor="middle" fill="#3f3f46">
        round again
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A tea stall must decide each morning how much milk to buy. How many cups will it sell today? Too little milk loses sales. Too much milk goes
          bad.
        </p>
        <p>
          A computer can learn a guessing rule from past days. That is <strong>machine learning (ML)</strong>. The rule is one small part. This lesson
          shows the whole system around it.
        </p>
      </Lead>

      <BigIdea
        hook="An ML system is a circle: write down what happened, make a rule, test it, use it, watch it, and go round again."
        because="The world keeps changing. A rule made from old days slowly stops fitting new days."
      >
        <LoopPicture />
      </BigIdea>

      <Section id="by-hand" title="The tea stall, round the circle once" eyebrow="Start here">
        <p>The owner writes down cups sold on six days:</p>
        <CompareTable
          head={["Weather", "Day 1", "Day 2", "Day 3", "Average"]}
          rows={[
            ["Rainy", "78", "82", "80", "80"],
            ["Dry", "48", "52", "50", "50"],
          ]}
        />
        <p>
          The averages give a rule: <strong>rainy → 80, dry → 50</strong>. Test it on two unseen days. Compare with a lazy guess: always 65, the
          average of all six.
        </p>
        <CompareTable
          head={["New day", "Real cups", "Rule: off by", "65: off by"]}
          rows={[
            ["Rainy", "84", "4", "19"],
            ["Dry", "47", "3", "18"],
            ["Average", "", "3.5", "18.5"],
          ]}
        />
        <p>The rule helps. The owner sees the rain at opening time and uses it. A rule that needs tomorrow&apos;s news would be useless.</p>
        <QuickCheck
          kind="predict"
          question="The rule passed its test. Nobody touches it. Then a college opens next door. What happens to the guesses?"
          options={[
            "Nothing: the same rule gives the same quality",
            "They can get much worse, although the rule did not change",
            "They get better, because more customers means more data",
            "The rule stops running and shows an error",
          ]}
          answer={1}
          explanation="The rule still says 80 and 50, with no error message. But the world it learned from has changed."
        />
        <p>
          After the college opens, a rainy day sells 110 cups and a dry day sells 85. The misses are 30 and 35: <strong>32.5 on
          average</strong>. Only watching shows this. The fix: make the rule again from new days.
        </p>
        <p>This code repeats the sums. A <code>lambda</code> is a tiny function written in one line, and <code>abs</code> drops the minus sign.</p>
        <CodeBlock
          lang="python"
          title="tea.py"
          code={`rain_days = [78, 82, 80]
dry_days = [48, 52, 50]

rule = {"rain": sum(rain_days) / 3, "dry": sum(dry_days) / 3}
everyday = sum(rain_days + dry_days) / 6

def average_miss(guess, days):
    return sum(abs(guess(weather) - cups) for weather, cups in days) / len(days)

new_days = [("rain", 84), ("dry", 47)]
college_days = [("rain", 110), ("dry", 85)]

print(rule)
print(average_miss(lambda w: rule[w], new_days))
print(average_miss(lambda w: everyday, new_days))
print(average_miss(lambda w: rule[w], college_days))`}
          output={`{'rain': 80.0, 'dry': 50.0}
3.5
18.5
32.5`}
        />
        <p>
          <strong>In words:</strong> the rule is 80 and 50. On new days it misses by 3.5, and the lazy guess by 18.5. After the college, the rule
          misses by 32.5.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The six written days", "training data"],
            ["Rain or dry: what you know", "feature"],
            ["Cups sold: what you guess", "label, or target"],
            ["Rainy → 80, dry → 50", "model"],
            ["The two unseen days", "test set"],
            ["Always saying 65", "baseline"],
            ["Guessing at opening time", "serving"],
            ["The college changes things", "drift"],
            ["Checking the misses", "monitoring"],
            ["Making the rule again", "retraining"],
          ]}
        />
      </Section>

      <Section id="framework" title="A framework you can say out loud" eyebrow="Basics">
        <p>
          An interviewer gives a vague goal, such as “show better videos”. Walk round the circle out loud, in eight steps. Spend the first five
          minutes on the problem, not the model.
        </p>
        <StepsList
          items={[
            {
              title: "Business goal and metric",
              body: "Ask what decision the guess drives. Pick one main score (a metric), such as watch time or fraud money saved. Add guardrails: things that must not get worse, such as waiting time or complaints.",
            },
            {
              title: "Data and labels",
              body: "Ask where the records come from and how the right answer (the label) is defined. Ask how late it arrives, and how it is one-sided (biased).",
            },
            {
              title: "Features",
              body: "Facts about the user, the item and the moment (context). Say which must be fresh, and which you really have at guessing time.",
            },
            {
              title: "Model choice and baseline",
              body: "Start simple: show what is popular, or logistic regression (a weighted sum turned into a chance). Then perhaps GBDT (many small decision trees added up). Give a reason for anything bigger.",
            },
            {
              title: "Offline evaluation",
              body: "Test on saved data. Learn from older days and test on later days (a time-based split). Match the score to the goal. Also check groups of rows one by one (slices).",
            },
            {
              title: "Serving and latency",
              body: "Guess ahead in bulk (batch) or on the spot (real-time). Set the longest allowed wait (latency budget). Plan saved answers (caching) and a backup (fallback).",
            },
            {
              title: "Online evaluation",
              body: "Try it on live traffic: hidden first (shadow), then on a few users (canary), then a fair two-group comparison (A/B test).",
            },
            {
              title: "Monitoring and retraining",
              body: "Watch for drift, old data and late labels. Decide what makes you train again.",
            },
          ]}
        />
        <Callout kind="note" title="Going deeper: scores for a test on saved data">
          <p>
            <strong>AUC</strong>: the chance that a random “yes” row is ranked above a random “no” row. <strong>Precision at k</strong>: the share of
            the top k results that are good. <strong>NDCG</strong>: a ranking score that rewards good items more when they are near the top.
          </p>
        </Callout>
        <Callout kind="tip" title="Say how each part breaks">
          <p>
            <strong>Leakage</strong>: the model learns from facts it will not have at guessing time.{" "}
            <strong>Training/serving skew</strong>: a feature is computed one way in training and another way live. <strong>Stale features</strong>:
            old values are used. <strong>Feedback loop</strong>: the model learns mostly from what it chose to show.
          </p>
        </Callout>
        <p>
          The map below is for a news feed. Click each box, then switch between real-time and batch. “p99” is the time that 99 of 100 requests beat.
        </p>
        <LifecycleMap />
        <QuickCheck
          question="Offline you compute a feature with a SQL window over the last 7 days. Online, an engineer re-implements it in Java and uses the last 7 days ending at midnight. What is this?"
          options={["Concept drift", "Training/serving skew", "Label leakage", "Class imbalance"]}
          answer={1}
          explanation="The same feature has two definitions, so the model sees different values live than in training. The fix is one shared definition, often kept in a feature store (a service that keeps and serves features). Also log the features exactly as served."
        />
        <p><strong>Concept drift</strong>: the link between features and label changes. <strong>Class imbalance</strong>: one answer is very rare.</p>
      </Section>

      <Section id="funnel" title="Serving at scale: the recommender funnel" eyebrow="Core idea">
        <p>
          A <strong>recommender</strong> picks items for you. It cannot study ten million items per visit. So it narrows them in three stages, like a funnel.
        </p>
        <CompareTable
          head={["Stage", "What it does"]}
          rows={[
            [<strong key="c">Candidate generation</strong>, "A cheap, fast pick: millions down to a thousand or so."],
            [<strong key="r">Ranking</strong>, "A heavier model scores each of those."],
            [<strong key="rr">Re-ranking</strong>, "Mixes the final list (the slate): variety, newness, business rules."],
          ]}
        />
        <p>
          The share of good items that survive a stage is its <strong>recall</strong>. Below, raise K1 (the first pile) and change the ranker. Watch the
          time limit (SLA).
        </p>
        <TwoStageFunnel />
        <Callout kind="intuition" title="Where to spend the time">
          <p>
            A good item dropped by the first stage usually cannot come back. So the first stage is tuned for recall. The ranker is tuned for{" "}
            <strong>precision</strong> at the top: the best places should hold good items. The ranker runs its heavy work on all K1 candidates. So its
            time per item × K1 usually takes most of the wait.
          </p>
        </Callout>
        <p>
          The other big choice is when to score. A <strong>cold start</strong> is a new user with no
          history.
        </p>
        <CompareTable
          head={["", "Batch scoring", "Real-time scoring"]}
          rows={[
            ["Freshness", "As old as the last run", "Reacts to what you did now"],
            ["Cost", "Cheap, done in bulk", "Servers always on, plus an online feature store"],
            ["Wait", "Read from a table", "p99 limit across every hop"],
            ["Cold start", "New users have no score", "Use facts about the moment (context)"],
            ["Good for", "Email, nightly risk scores", "Feeds, ads, payment fraud"],
          ]}
        />
      </Section>

      <Section id="drift" title="Monitoring: catching drift early" eyebrow="Production">
        <p>A bank may hear of a fraud two months later. So you watch the inputs first.</p>
        <p>
          The idea: put a feature into groups (<strong>bins</strong>). Compare the share in each bin during training with the share now. One number for
          the difference is the <strong>Population Stability Index (PSI)</strong>. Zero means the shares match.
        </p>
        <Formula
          tex={String.raw`\mathrm{PSI}=\sum_{i=1}^{B}\left(a_i-e_i\right)\ln\frac{a_i}{e_i}`}
          label="Population Stability Index"
          where={[
            [String.raw`e_i`, "share of training data in bin i"],
            [String.raw`a_i`, "share of live data in bin i"],
            [String.raw`B`, "number of bins (often 10, each holding a tenth of the training data)"],
            [String.raw`\ln`, "the natural logarithm, a button on a calculator"],
            [String.raw`\sum`, "add up over all the bins"],
          ]}
        >
          <strong>In words:</strong> for each bin, take the change in share. Multiply it by the log of new share ÷ old share. Add the bins. Say half
          the training days were rainy, and now 70% are. Rainy bin: 0.2 × ln(1.4) = 0.067. Dry bin: −0.2 × ln(0.6) = 0.102. PSI = 0.17.
        </Formula>
        <p>Rule of thumb: under 0.1 stable, 0.1 to 0.25 watch, over 0.25 act. Try the sliders and buttons.</p>
        <DriftMonitor />
        <p>
          This code runs PSI on a small shift, then on the tea cups.{" "}
          <code>np.quantile</code> finds the cuts, <code>np.searchsorted</code> finds each bin, <code>np.bincount</code> counts, and <code>[1:-1]</code> drops the end cuts.
        </p>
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

# psi < 0.1 stable, 0.1-0.25 watch, > 0.25 act
numbers = np.arange(1, 101)                 # 1, 2, ..., 100
print(round(psi(numbers, numbers + 5), 3))

before = [78, 82, 80, 48, 52, 50]
college = [110, 85, 110, 85]
print(round(psi(before, college, bins=2), 1))`}
          output={`0.055
4.6`}
        />
        <p>
          <strong>In words:</strong> adding 5 to the numbers 1 to 100 gives 0.055, which is stable. The tea cut is at 65. Before, half the days were
          above it. After the college, all are: PSI 4.6, far over 0.25.
        </p>
        <Trap
          title="“a high PSI proves the model is broken”"
          wrong="PSI is 0.31, so retrain at once."
          right="Check how much the model uses this feature. Check for a broken data pipe. Then check the real score when labels arrive."
          why="PSI is a smoke alarm. The limits 0.1 and 0.25 are habits, not laws. It depends on the bins and ignores how important the feature is. It says nothing about concept drift. Watch the model's guesses too."
        />
        <QuickCheck
          question="A feature has PSI = 0.31 but the model's AUC is unchanged. What is the most sensible reading?"
          options={[
            "The PSI calculation must be wrong",
            "The feature moved but may not matter much to the model, so investigate and keep watching",
            "Retrain immediately, always",
            "Ignore PSI from now on",
          ]}
          answer={1}
          explanation="PSI measures how much an input moved, not the damage. Check how important the feature is and the true score when it arrives."
        />
      </Section>

      <Section id="evaluation" title="Offline vs online evaluation" eyebrow="Advanced">
        <p>
          A test on saved data (<strong>offline</strong>) is cheap
          and fast, so use it to reject bad ideas. It cannot see slow answers, changed user behaviour or feedback loops. Use a live test (<strong>online</strong>) to
          accept good ones.
        </p>
        <p>
          Below, make the model slower or add leakage. Then step through the rollout stages. “CTR” is the share of views that get a click. A <strong>p-value</strong> under 0.05 means luck alone would rarely give a gap this big.
        </p>
        <OfflineOnline />
        <Callout kind="note" title="Going deeper: details interviewers probe">
          <ul>
            <li>Split users into groups by user, not by request.</li>
            <li>Fix the number of users and the length before the test starts.</li>
            <li>Check for sample-ratio mismatch: the group sizes differ from the plan by more than luck explains.</li>
            <li>Watch the guardrails as well as the main score.</li>
            <li>Keep a small group on the old model for a long time (a holdout), to catch effects that take weeks.</li>
          </ul>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer before you flip.</p>
        <RecallCards
          cards={[
            { front: "What are the five steps of the circle?", back: "Write down what happened, make a rule, test it on unseen days, use it, watch it. Then make the rule again." },
            { front: "Tea rule 80 rainy, 50 dry. After the college: real 110 and 85. Average miss?", back: "Misses are 30 and 35, so 32.5 cups. In testing it was 3.5." },
            { front: "What is training/serving skew?", back: "One feature computed differently in training and live. Fix: one shared definition, and log the features as served." },
            { front: "The PSI formula and its usual limits?", back: "Add over bins: (live share − training share) × ln(live ÷ training).\nUnder 0.1 stable, 0.1 to 0.25 watch, over 0.25 act." },
            { front: "Why compare a model with a baseline?", back: "A miss of 3.5 cups means little alone. Always guessing 65 misses by 18.5, so the rule really helps." },
            { front: "Why does a recommender use a funnel?", back: "A heavy model cannot score millions of items per request. A cheap stage picks candidates, a ranker scores them, re-ranking mixes the list." },
            { front: "Offline score went up. Is the new model better for users?", back: "Not proven. Leakage, slowness or a wrong metric can hide the truth. Run a live A/B test." },
            { front: "PSI is high. Must you retrain at once?", back: "No. It says an input moved, not that harm was done. Check the feature, the data pipe and the true score." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/caching", title: "Caching", why: "Batch scores are saved answers, read back fast." },
            { href: "/system-design/capacity-estimation", title: "Capacity estimation", why: "The same kind of sum as time per item × number of items." },
            { href: "/system-design/message-queues", title: "Message queues", why: "Click and view records often travel through a queue to the feature pipeline." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Goal before model", body: "Decision, main score, guardrails, data, baseline." },
            { title: "Classic bugs", body: "Skew and leakage. One feature definition, facts known at that time, split by time." },
            { title: "Funnel the work", body: "Candidates, ranker, re-ranking, each with a p99 limit." },
            { title: "Offline screens, online decides", body: "Shadow, canary, A/B test, and a way back (rollback)." },
            { title: "Watch", body: "Inputs, guesses, true score. PSI: 0.1 watch, 0.25 act." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is training/serving skew and how do you prevent it?",
            a: (
              <>
                <p><strong>In short:</strong> the live model gets features made differently from the ones it learned from.</p>
                <p>Use one shared definition (a feature store or shared code). Log the features as served, and compare them with the offline values.</p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why use a time-based split instead of a random one?",
            a: (
              <>
                <p><strong>In short:</strong> a random split lets the model peek at the future.</p>
                <p>On data ordered in time, later information leaks into training, so offline scores look too good. Train on the past and test on the next period.</p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Batch or real-time serving for a feed ranker? For a nightly churn score?",
            a: (
              <>
                <p><strong>In short:</strong> real-time for the feed, a nightly batch for churn (who may leave).</p>
                <p>A feed needs what you did a moment ago, so it needs live features and a p99 time limit. Churn scores change slowly and are used in bulk, so batch is cheaper and simpler.</p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why a two-stage recommender?",
            a: (
              <>
                <p><strong>In short:</strong> you cannot run a costly model on millions of items for every request.</p>
                <p>A cheap candidate generator keeps recall high. A heavier ranker scores a few hundred or thousand items. Re-ranking adds variety and rules.</p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "The offline AUC improved by 0.02 but the A/B test shows no lift. Why?",
            a: (
              <>
                <p><strong>In short:</strong> the offline test and real life measure different things.</p>
                <p>
                  Possible causes: leakage, live data unlike the saved data, extra waiting time, a score that does not match the business goal, or a test with too few users. The logged data may also be biased by screen position or by what the old model showed. Check the features first, then the test size and guardrails.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How would you detect and respond to drift when labels arrive 60 days late?",
            a: (
              <>
                <p><strong>In short:</strong> watch the inputs and the guesses now, and check the truth later.</p>
                <p>
                  Early signs: PSI or KS (the largest gap between two running-share curves) per feature, the spread of the model&apos;s guesses, data quality, and quick stand-in measures (proxies). Compute the true score as labels arrive. Keep a rule for retraining and a way back to the old model. Look for changes in the data source before training on bad data.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
