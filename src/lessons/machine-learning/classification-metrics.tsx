import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AucPairs, CurvesLab, ImbalanceLab, ThresholdLab } from "./widgets/classification-metrics";

/** 2 missed spam, 8 caught spam, 4 good emails flagged by mistake. The other 86 good emails are not drawn. */
function FlaggedPicture() {
  const boxes = Array.from({ length: 14 }, (_, i) => ({ x: 4 + i * 18, spam: i < 10 }));
  return (
    <svg
      viewBox="0 0 260 112"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Fourteen emails in a row. A bracket above marks the 10 spam emails. A bracket below marks the 12 flagged emails. 8 emails are inside both."
    >
      <text x={92} y={14} fontSize={11} textAnchor="middle" fill="#c2410c">
        really spam: 10
      </text>
      <path d="M4 30 L4 22 L181 22 L181 30" fill="none" stroke="#ea580c" strokeWidth={2} />
      {boxes.map((b) => (
        <rect key={b.x} x={b.x} y={38} width={15} height={24} rx={3} fill={b.spam ? "#ea580c" : "#2563eb"} />
      ))}
      <path d="M40 70 L40 78 L253 78 L253 70" fill="none" stroke="#71717a" strokeWidth={2} />
      <text x={147} y={92} fontSize={11} textAnchor="middle" fill="#52525b">
        flagged by the filter: 12
      </text>
      <text x={20} y={108} fontSize={10} textAnchor="middle" fill="#c2410c">
        2 missed
      </text>
      <text x={110} y={108} fontSize={10} textAnchor="middle" fill="#52525b">
        8 in both
      </text>
      <text x={218} y={108} fontSize={10} textAnchor="middle" fill="#1d4ed8">
        4 good
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Your email has a spam filter. Out of 100 emails, 10 are spam. Someone tells you, “my filter is right 90% of the time.” Is that a good
          filter?
        </p>
        <p>
          You cannot tell yet. A filter can make two different mistakes: it can let spam in, or it can hide a good email. This lesson counts the two
          mistakes separately and turns the counts into a few honest numbers.
        </p>
      </Lead>

      <BigIdea
        hook="Ask two questions. Of what you flagged, how much was right? Of what was really there, how much did you catch?"
        because="The two questions look at the two different mistakes. A single “percent right” can hide either one, especially when spam is rare."
      >
        <FlaggedPicture />
      </BigIdea>

      <Section id="by-hand" title="100 emails, counted by hand" eyebrow="Start here">
        <p>
          You have 100 emails: <strong>10 spam</strong> and <strong>90 good</strong>. “Flagging” an email means the filter calls it spam. First, meet
          a lazy filter. It never flags anything.
        </p>
        <QuickCheck
          kind="predict"
          question="The lazy filter never flags any email. How often is it right?"
          options={["0% of the time: it does nothing", "10% of the time", "50% of the time", "90% of the time"]}
          answer={3}
          explanation="90%. It is right about all 90 good emails and wrong about all 10 spam. It scores high and catches no spam at all. So “percent right” is not enough. The count below shows what to ask instead."
        />
        <p>
          Now a real filter. It flags <strong>12 emails</strong>. Of those, 8 are spam and 4 are good. It misses 2 spam emails. That leaves 86 good
          emails that it correctly leaves alone.
        </p>
        <CompareTable
          head={["", "Flagged", "Not flagged"]}
          rows={[
            ["Really spam", "8", "2"],
            ["Really good", "4", "86"],
          ]}
          caption="The four boxes add up to 100 emails."
        />
        <p>Now ask your questions:</p>
        <ul>
          <li>
            <strong>Of the 12 flagged, how many were really spam?</strong> 8 of 12 = 67%.
          </li>
          <li>
            <strong>Of the 10 real spam, how many did it catch?</strong> 8 of 10 = 80%.
          </li>
          <li>
            <strong>Of all 100 emails, how many did it get right?</strong> (8 + 86) of 100 = 94%.
          </li>
          <li>
            <strong>Of the 90 good emails, how many did it flag by mistake?</strong> 4 of 90 = 4.4%.
          </li>
        </ul>
        <p>
          You may want one number that covers the first two questions. Count the 8 catches twice and divide by everything flagged plus all real spam:
          (2 × 8) ÷ (12 + 10) = 16 ÷ 22 = <strong>0.727</strong>.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <p>
          The thing you are hunting for is called the <strong>positive</strong> class. Here positive means spam, not “good news”. Good email is the{" "}
          <strong>negative</strong> class. “True” means the filter was right, and “false” means it was wrong.
        </p>
        <CompareTable
          head={["What you just used", "Its name", "Short"]}
          rows={[
            ["8 spam, flagged", "true positive", "TP"],
            ["4 good, flagged (false alarms)", "false positive", "FP"],
            ["2 spam, not flagged (misses)", "false negative", "FN"],
            ["86 good, not flagged", "true negative", "TN"],
            ["The table of these four counts", "confusion matrix", "-"],
            ["8 of 12 flagged were spam", "precision", "P"],
            ["8 of 10 spam were caught", "recall, or true positive rate", "R, TPR"],
            ["94 of 100 were right", "accuracy", "-"],
            ["0.727, one number for P and R", "F1 score", "F1"],
            ["4 of 90 good emails were flagged", "false positive rate", "FPR"],
          ]}
        />

        <SubHeading>One more count: does spam score higher?</SubHeading>
        <p>
          A real filter does not say “spam” straight away. First it gives each email a <strong>score</strong>: higher means more spam-like. Then it
          flags every email whose score reaches a chosen line, called the <strong>threshold</strong>.
        </p>
        <p>
          To judge the scores without choosing a line, take one spam email and one good email. Did the spam get the higher score? Take 2 spam emails
          (scores 0.9 and 0.6) and 3 good ones (0.7, 0.3, 0.2). That makes 2 × 3 = 6 pairs:
        </p>
        <CompareTable
          head={["", "Good 0.7", "Good 0.3", "Good 0.2"]}
          rows={[
            ["Spam 0.9", "✓", "✓", "✓"],
            ["Spam 0.6", "✗", "✓", "✓"],
          ]}
          caption="✓ means the spam email got the higher score."
        />
        <p>
          The spam wins 5 of the 6 pairs: 5 ÷ 6 = <strong>0.833</strong>. This number is called the <strong>AUC</strong>. Why it has that name comes
          in the last figures.
        </p>
      </Section>

      <Section id="confusion" title="Move the line, and every number moves" eyebrow="Basics">
        <p>
          Think of a strict guard at a gate and a relaxed one. A strict filter (high threshold) flags only the very spam-like emails. You get few
          false alarms, but more spam slips in. A relaxed filter (low threshold) catches more spam, but also hides more good email.
        </p>
        <p>In plain words: the model gives scores, and <strong>you</strong> choose where to cut.</p>
        <Formula
          label="The core ratios"
          tex={String.raw`\text{Precision}=\frac{TP}{TP+FP},\quad \text{Recall}=\text{TPR}=\frac{TP}{TP+FN},\quad \text{FPR}=\frac{FP}{FP+TN}`}
          where={[
            ["TP, FP", "true positives (spam caught) and false positives (good email flagged)"],
            ["FN, TN", "false negatives (spam missed) and true negatives (good email left alone)"],
            [String.raw`\text{TPR},\ \text{FPR}`, "true positive rate and false positive rate"],
          ]}
        >
          <strong>In words:</strong> precision = 8 ÷ (8 + 4) = 67%. Recall = 8 ÷ (8 + 2) = 80%. FPR = 4 ÷ (4 + 86) = 4.4%. You may also meet{" "}
          <strong>specificity</strong> = 1 − FPR, the share of good emails left alone: 86 ÷ 90 = 95.6%.
        </Formula>
        <p>
          <strong>F1</strong> joins precision and recall into one number. It is their <strong>harmonic mean</strong>, a kind of average that stays
          close to the smaller value. With precision 100% and recall 1%, the ordinary average is about 50%, but F1 is only about 0.02.
        </p>
        <Formula
          label="F1 score"
          tex={String.raw`F_1=\frac{2PR}{P+R}=\frac{2TP}{2TP+FP+FN}`}
          where={[["P, R", "precision and recall"]]}
        >
          <strong>In words:</strong> twice the catches ÷ (twice the catches + both kinds of mistake). For our filter: 16 ÷ (16 + 4 + 2) = 0.727. F1
          never looks at the TN count.
        </Formula>
        <p>
          In the figure below, orange hills are spam and blue hills are good email. Drag the threshold line and watch the four counts. Then make a
          missed spam cost more, and see where the green “cheapest” line goes.
        </p>
        <ThresholdLab />
        <Callout kind="note" title="Going deeper: what moves which way, and F-beta">
          <p>
            Raising the threshold can only lower recall and FPR (or leave them as they are). Precision usually rises, but not always. The{" "}
            <Tex>{String.raw`F_\beta`}</Tex> score, <Tex>{String.raw`(1+\beta^2)PR/(\beta^2 P+R)`}</Tex>, lets you say that recall matters{" "}
            <Tex>{String.raw`\beta`}</Tex> (“beta”) times as much as precision. For our filter F2 = 0.769, a bit closer to the recall.
          </p>
        </Callout>
        <QuickCheck
          question="A cancer test must miss as few sick patients as possible, and a follow-up test is cheap. Here “positive” means sick. Which way do you move the threshold?"
          options={["Raise it, to boost precision", "Lower it, to boost recall", "Leave it; accuracy decides", "Raise it, to boost specificity"]}
          answer={1}
          explanation="Lower it. A missed patient (FN) is the expensive mistake. So you accept more false alarms in order to catch more sick patients. In the figure above, set the cost of a miss to 20x and see the cheapest line move left."
        />
      </Section>

      <Section id="curves" title="Try every threshold: the ROC and PR curves" eyebrow="All thresholds at once">
        <p>
          One threshold shows only one side of a filter. So try them all, from very strict to very relaxed. Each threshold gives a point. Join the
          points and you get a curve.
        </p>
        <p>
          The <strong>ROC curve</strong> puts recall (TPR) against the false positive rate. ROC is an old radar term, “receiver operating
          characteristic”. The <strong>PR curve</strong> puts precision against recall. In the figure, <strong>AUC</strong> is one number for the ROC
          curve and <strong>AP</strong> (average precision) is one number for the PR curve. For both, higher is better.
        </p>
        <p>
          Move the slider below. One threshold moves both dots. The dashed lines show a filter that guesses at random: the diagonal on the ROC plot,
          and a flat line at the share of spam on the PR plot.
        </p>
        <CurvesLab />
        <Callout kind="tip" title="How to read them">
          <p>
            On the ROC plot, top-left is good: much spam caught, few good emails flagged. On the PR plot, top-right is good: high precision and high
            recall together. The threshold only moves the dot along the curve. The curve itself comes from the model&apos;s scores.
          </p>
        </Callout>
      </Section>

      <Section id="imbalance" title="Rare spam: the accuracy trap" eyebrow="Intermediate">
        <p>
          Keep the same filter. It catches 80% of spam and flags 4 of every 90 good emails. But now your inbox has 1,000 emails and only 10 are spam.
          When one class is much rarer than the other, this is called <strong>class imbalance</strong>. The share of positives is the{" "}
          <strong>prevalence</strong>: here 1%.
        </p>
        <QuickCheck
          kind="predict"
          question="In this new inbox, out of the emails the filter flags, about how many are really spam?"
          options={["About 67%, as before", "About 80%", "About 15%", "About 99%"]}
          answer={2}
          explanation="About 15%. It still catches 8 of the 10 spam. But 4 of every 90 of the 990 good emails is 44 false alarms. So precision is 8 ÷ (8 + 44) = 15%. The figure below shows this as you make spam rarer."
        />
        <p>
          Accuracy in this inbox is (8 + 946) ÷ 1,000 = 95.4%. The lazy filter that flags nothing scores 990 ÷ 1,000 = <strong>99%</strong>. It wins
          on accuracy and is useless.
        </p>
        <p>
          Below, drag the share of spam down to 0.1%. Watch precision fall while recall and the ROC curve stay still.
        </p>
        <ImbalanceLab />
        <Formula
          label="Precision depends on prevalence"
          tex={String.raw`\text{Precision}=\frac{\pi\,\text{TPR}}{\pi\,\text{TPR}+(1-\pi)\,\text{FPR}}`}
          where={[
            [String.raw`\pi`, "“pi”: the prevalence, the share of emails that are spam (not 3.14)"],
            [String.raw`\text{TPR},\ \text{FPR}`, "catch rate and false alarm rate of this model at this threshold"],
          ]}
        >
          <strong>In words:</strong> share of emails that are caught spam ÷ share of emails that are flagged. With π = 0.01: 0.008 ÷ (0.008 + 0.044) =
          15%. TPR and FPR are each measured inside one class, so they do not change when only the mix changes.
        </Formula>
        <CompareTable
          head={["", "ROC / AUC", "PR / average precision"]}
          rows={[
            ["Changes with prevalence?", "No: each rate is measured inside one class", "Yes: precision mixes both classes"],
            ["Random guessing gives", "The diagonal, AUC 0.5", "A flat line at the prevalence"],
            ["Best when", "Classes are balanced, or you care about ordering in general", "Positives are rare and you care about them"],
            ["Weak point", "Can look excellent while false alarms swamp the hits", "Cannot be compared across data with different prevalence"],
          ]}
          caption="Average precision (AP) is one number that sums up the PR curve."
        />
        <Trap
          title="“99% accuracy means a great model”"
          wrong="Only 10 of 1,000 emails are spam. A filter scores 99% accuracy, so ship it."
          right="Flagging nothing also scores 99% and catches 0 of 10. Report recall, precision, PR-AUC (area under the PR curve) or the total cost."
          why="Accuracy is mostly decided by the big class."
        />
        <QuickCheck
          question="Prevalence drops from 10% to 0.1%. The model and threshold stay the same. What happens to recall and precision?"
          options={["Both drop", "Recall unchanged, precision drops sharply", "Precision unchanged, recall drops", "Both unchanged"]}
          answer={1}
          explanation="Recall is TP ÷ (TP + FN). It looks only at spam, so the share of spam cannot change it. Precision also counts false alarms, which now come from a huge pile of good email, so it falls."
        />
      </Section>

      <Section id="auc" title="What AUC means" eyebrow="Advanced">
        <p>
          Pick one spam email and one good email at random. <strong>AUC</strong> is the chance that the spam has the higher score. A tie counts as
          half. You found 5 ÷ 6 = 0.833 by hand.
        </p>
        <p>
          The letters mean <strong>area under the curve</strong>, the ROC curve. Draw it for those five emails. Start at the bottom-left and lower the
          threshold one email at a time. A spam email moves you up by ½. A good email moves you right by ⅓. The area under these steps is ⅓ × ½ + ⅔ × 1 = 5/6. It is the
          same number.
        </p>
        <p>Below, draw random pairs and watch your share of wins settle near the exact area.</p>
        <AucPairs />
        <Formula
          label="AUC by counting pairs (the Mann-Whitney statistic)"
          tex={String.raw`\text{AUC}=\frac{1}{n_+n_-}\sum_{i\in +}\sum_{j\in -}\Big(\mathbf 1[s_i>s_j]+\tfrac12\,\mathbf 1[s_i=s_j]\Big)`}
          where={[
            [String.raw`n_+,\ n_-`, "number of positives (spam) and negatives (good)"],
            [String.raw`s_i,\ s_j`, "the model's score for email i or j"],
            [String.raw`\mathbf 1[\ldots]`, "1 if the statement is true, 0 if not"],
            [String.raw`\textstyle\sum\sum`, "add up over every spam and good pair"],
          ]}
        >
          <strong>In words:</strong> 1 for every pair the spam wins, ½ for a tie, then divide by the number of pairs. By hand: 5 ÷ (2 × 3) = 0.833.
        </Formula>
        <p>
          AUC judges only the <strong>order</strong> of the scores. A random order gives 0.5, a perfect order gives 1. It does not choose a threshold.
          It also does not say whether a score of 0.9 really means a 90% chance. That second property is called <strong>calibration</strong>.
        </p>
        <Trap
          title="“AUC is 0.95, so when it says 90% you can trust the 90%”"
          wrong="AUC 0.95. The model says 90% spam, so 90 of 100 such emails are spam."
          right="Maybe only 40 are. Check how often the event really happens at each predicted value."
          why="Squaring all scores between 0 and 1 changes every value but keeps the order, so AUC stays exactly the same."
        />
        <Callout kind="note" title="Going deeper: checking and fixing calibration">
          <p>
            A <strong>reliability diagram</strong> groups similar predictions and plots how often each group really was positive. The{" "}
            <strong>Brier score</strong> is the average of (predicted chance − what happened)², where “happened” is 1 or 0; lower is better. To
            recalibrate, fit a small correction on separate data: <strong>Platt scaling</strong> (an S-shaped curve) or{" "}
            <strong>isotonic regression</strong> (a rising staircase).
          </p>
        </Callout>
      </Section>

      <Section id="code" title="In scikit-learn, and with many classes" eyebrow="Practice">
        <p>Here are the same 100 emails in Python. The scores are made up so that the counts match.</p>
        <CodeBlock
          lang="python"
          title="The 100 emails in scikit-learn"
          code={`import numpy as np
from sklearn.metrics import (confusion_matrix, precision_score, recall_score,
    f1_score, roc_auc_score, average_precision_score,
    precision_recall_curve, classification_report)

y = np.array([1] * 10 + [0] * 90)                  # 1 = spam
# 8 spam score 0.9, 2 spam 0.3, 4 good 0.7, 86 good 0.1
score = np.array([0.9] * 8 + [0.3] * 2 + [0.7] * 4 + [0.1] * 86)
pred = (score >= 0.5).astype(int)                  # you choose the threshold

tn, fp, fn, tp = confusion_matrix(y, pred).ravel() # 86, 4, 2, 8
print(precision_score(y, pred))                    # 0.667
print(recall_score(y, pred))                       # 0.8
print(f1_score(y, pred))                           # 0.727

print(roc_auc_score(y, score))                     # 0.991 (pass scores, not labels)
print(average_precision_score(y, score))           # 0.943

prec, rec, thr = precision_recall_curve(y, score)  # points of the PR curve
print(classification_report(y, pred))              # P, R, F1 per class + averages

print(roc_auc_score([1, 1, 0, 0, 0], [0.9, 0.6, 0.7, 0.3, 0.2]))  # 0.833`}
        />
        <p>
          With three or more classes, you score each class in turn: that class is “positive” and all others are “negative”. Then you combine the
          scores. You can try it with our two classes: F1 is 0.727 for spam and 0.966 for good email.
        </p>
        <CompareTable
          head={["Average", "How", "Here"]}
          rows={[
            ["Macro", "Plain average of class scores, so a rare class counts fully", "0.847"],
            ["Micro", "Add up TP, FP and FN over all classes first, then score once", "0.940"],
            ["Weighted", "Average weighted by how many rows each class has (its “support”)", "0.942"],
          ]}
        />
        <Formula
          label="Averaging over K classes"
          tex={String.raw`\text{Macro-}F_1=\frac1K\sum_{k=1}^{K}F_{1,k},\qquad \text{Micro-}P=\frac{\sum_k TP_k}{\sum_k (TP_k+FP_k)}`}
          where={[
            [String.raw`K`, "the number of classes"],
            [String.raw`F_{1,k},\ TP_k,\ FP_k`, "the F1 and the counts for class number k"],
          ]}
        >
          <strong>In words:</strong> macro = (0.727 + 0.966) ÷ 2 = 0.847. Micro precision = (8 + 86) ÷ (12 + 88) = 0.94. When every row has exactly
          one label and all classes are included, micro precision, recall and F1 all equal accuracy.
        </Formula>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What question does precision answer? Formula?", back: "Of what you flagged, how much was right?\nTP ÷ (TP + FP)" },
            { front: "What question does recall answer? Formula?", back: "Of the real positives, how many did you catch?\nTP ÷ (TP + FN)" },
            { front: "F1 and false positive rate?", back: "F1 = 2TP ÷ (2TP + FP + FN)\nFPR = FP ÷ (FP + TN)" },
            {
              front: "Why does precision fall when positives get rarer?",
              back: "Same false alarm rate, but many more negatives, so more false alarms. There are also fewer real positives to catch.",
            },
            { front: "Why is AUC called a ranking measure?", back: "It is the chance that a random positive scores above a random negative (ties count half). Only the order of the scores matters." },
            { front: "99% accuracy. Is the model good?", back: "Not proven. With 1% positives, predicting “negative” every time also gets 99% and finds nothing." },
            { front: "High AUC. Are the predicted probabilities right?", back: "Not necessarily. AUC ignores calibration. Check a reliability diagram or the Brier score." },
            { front: "TP = 8, FP = 4, FN = 2. Precision, recall, F1?", back: "Precision = 8 ÷ 12 = 67%\nRecall = 8 ÷ 10 = 80%\nF1 = 16 ÷ 22 = 0.727" },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "A model that produces the scores you put a threshold on." },
            { href: "/machine-learning/cross-validation", title: "Cross-validation", why: "Measure these numbers on data the model has not seen." },
            { href: "/machine-learning/naive-bayes", title: "Naive Bayes", why: "A classic spam filter, and the same effect of a rare class." },
            { href: "/gen-ai/llm-evaluation", title: "Evaluating LLMs", why: "Judging answers also needs the right measure for the job." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "You choose the threshold", body: "Precision, recall, F1 and accuracy all depend on it. Pick it from the cost of each mistake, not 0.5 by habit." },
            { title: "Recall vs precision", body: "Lower threshold: recall never falls, precision usually does. Use F-beta or the costs of FN and FP to balance them." },
            { title: "Accuracy lies when rare", body: "With 1% positives, “always negative” gets 99%. Use precision, recall, PR-AUC or cost." },
            { title: "ROC vs PR", body: "ROC does not change with prevalence, so it can look rosy for rare positives. PR shows the false alarms. Report PR for rare classes." },
            { title: "AUC", body: "The chance a positive outscores a negative. It says nothing about calibration or which threshold to use." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Define precision and recall and say when each matters more.",
            a: "Precision = TP/(TP+FP): of what you flagged, how much was right. Recall = TP/(TP+FN): of the real positives, how many you found. Precision matters more when false alarms are costly (a spam filter hiding real mail). Recall matters more when misses are costly (disease screening, fraud).",
          },
          {
            level: "Easy",
            q: "Why is accuracy misleading on imbalanced data?",
            a: "A model that always predicts the big class is already right for every row of that class. With 1% positives it scores 99% and finds no positives. Use recall, precision, PR-AUC (area under the precision-recall curve) or a cost-based measure.",
          },
          {
            level: "Medium",
            q: "What does AUC mean, and what is a random classifier's AUC?",
            a: "AUC is the chance that a random positive gets a higher score than a random negative (ties count half). Random scores give 0.5 on average and a perfect order gives 1.0. Below 0.5 means the order is mostly backwards.",
          },
          {
            level: "Medium",
            q: "When would you prefer PR-AUC over ROC-AUC?",
            a: "When positives are rare and you care about them. ROC uses the false positive rate, which divides by the huge number of negatives, so it stays small even with many false alarms. Precision shows them directly. A random model's precision equals the prevalence, so compare PR-AUC only on the same data.",
          },
          {
            level: "Medium",
            q: "Macro vs micro averaging for multi-class F1?",
            a: "Macro averages the per-class F1 scores equally, so a rare class weighs as much as a common one. Micro adds up all the counts first; with one label per row it equals accuracy and is ruled by the large classes. Choose macro if the small classes matter.",
          },
          {
            level: "Hard",
            q: "A model has AUC 0.95. Does that mean its probabilities are trustworthy?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no. AUC only checks that the order is good.
                </p>
                <p>
                  Any strictly increasing change of the scores (one that keeps their order) leaves AUC the same, so the probabilities can be badly
                  calibrated. Check a reliability curve and the Brier score, and recalibrate (Platt or isotonic) before you use the numbers. Then pick a
                  threshold by cost: with calibrated probability p, and no cost for correct answers, predict positive when p exceeds C_FP/(C_FP+C_FN),
                  where C_FP is the cost of a false alarm and C_FN the cost of a miss. If hiding a good email costs 9 and missing spam costs 1, flag
                  only when p is above 0.9.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
