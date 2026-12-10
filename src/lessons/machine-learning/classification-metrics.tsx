import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AucPairs, CurvesLab, ImbalanceLab, ThresholdLab } from "./widgets/classification-metrics";

export default function Lesson() {
  return (
    <>
      <Lead>
        A classifier does not output a decision; it outputs a score, and you pick the threshold. Every metric in this lesson is just a different summary of the same four counts (TP, FP, FN, TN) at a chosen threshold, or of how those counts move as the threshold sweeps.
        Interviewers love this topic because the right metric depends on the cost of each mistake and on how rare the positive class is.
      </Lead>

      <Section id="confusion" title="The confusion matrix and its metrics" eyebrow="Basics">
        <p>
          Predicting positive when the score is at least the threshold splits the data into four buckets. Drag the threshold and watch the counts, and every ratio built from them, shift. Moving it right buys precision and specificity at the cost of recall; moving it left does the opposite.
          The green dashed line marks the threshold that minimises total cost for the two cost sliders.
        </p>
        <ThresholdLab />
        <Formula
          tex={String.raw`\text{Precision}=\frac{TP}{TP+FP},\quad \text{Recall}=\text{TPR}=\frac{TP}{TP+FN},\quad \text{FPR}=\frac{FP}{FP+TN}`}
          label="Core ratios"
          where={[
            ["TP, FP", "true and false positives"],
            ["FN, TN", "false and true negatives"],
            [String.raw`\text{Specificity}`, "1 - FPR, the recall of the negative class"],
          ]}
        />
        <Formula tex={String.raw`F_1=\frac{2PR}{P+R}=\frac{2TP}{2TP+FP+FN}`} label="F1 score" where={[["P, R", "precision and recall; F1 is their harmonic mean, so it punishes a lopsided pair"]]}>
          <p>
            The more general <Tex>{String.raw`F_\beta`}</Tex> weights recall <Tex>{String.raw`\beta`}</Tex> times as much as precision. F1 ignores TN entirely.
          </p>
        </Formula>
        <QuickCheck
          question="A cancer screen must miss as few sick patients as possible, and follow-up tests are cheap. Which way do you move the threshold?"
          options={["Raise it, to boost precision", "Lower it, to boost recall", "Leave it; accuracy decides", "Raise it, to boost specificity"]}
          answer={1}
          explanation="Missed cases (FN) are the expensive error, so you accept more false alarms to catch more positives: lower the threshold and push recall up. Try making FN cost 20x in the lab above and see the cost-optimal line move left."
        />
      </Section>

      <Section id="curves" title="ROC and precision-recall curves" eyebrow="Threshold-free view">
        <p>
          Picking one threshold hides how the model behaves at the others. Sweep the threshold from high to low and plot the result: the ROC curve plots TPR against FPR, the precision-recall (PR) curve plots precision against recall. They are two views of one set of operating points, so one slider drives both dots.
          A random scorer lies on the ROC diagonal; on the PR plot it sits at a flat line equal to the positive rate.
        </p>
        <CurvesLab />
        <Callout kind="tip" title="How to read them">
          Top-left is good on ROC (high TPR, low FPR); top-right is good on PR (high precision at high recall). The ROC dot slides along the curve when you move the threshold, but the curve itself is fixed by the model, not by the threshold.
        </Callout>
      </Section>

      <Section id="imbalance" title="Class imbalance and the accuracy trap" eyebrow="Intermediate">
        <p>
          At 1% positives, a model that always predicts &quot;negative&quot; scores 99% accuracy and finds nothing. Shrink the prevalence below and compare. The model, its two score distributions and its ROC curve stay exactly the same, yet precision collapses, because even a small FPR applied to a huge negative class produces more false alarms than hits.
        </p>
        <ImbalanceLab />
        <Formula
          tex={String.raw`\text{Precision}=\frac{\pi\,\text{TPR}}{\pi\,\text{TPR}+(1-\pi)\,\text{FPR}}`}
          label="Precision depends on prevalence"
          where={[
            [String.raw`\pi`, "fraction of examples that are positive"],
            [String.raw`\text{TPR},\ \text{FPR}`, "properties of the model and threshold, independent of prevalence"],
          ]}
        />
        <CompareTable
          head={["", "ROC / AUC", "PR / average precision"]}
          rows={[
            ["Depends on prevalence?", "No (TPR and FPR are conditional on the true class)", "Yes (precision mixes both classes)"],
            ["Random baseline", "Diagonal, AUC 0.5 always", "Flat line at prevalence"],
            ["Best when", "Classes are balanced, or you care about ranking in general", "Positives are rare and you care about the positive class"],
            ["Weakness", "Can look excellent when FPR is tiny but negatives are huge", "Not comparable across datasets with different prevalence"],
          ]}
        />
        <QuickCheck
          question="Prevalence drops from 10% to 0.1% with the same model and threshold. What happens to recall and precision?"
          options={["Both drop", "Recall unchanged, precision drops sharply", "Precision unchanged, recall drops", "Both unchanged"]}
          answer={1}
          explanation="Recall is TP/(TP+FN), computed within the positive class only, so prevalence cannot change it. Precision uses FP from the (now enormous) negative class, so it falls."
        />
      </Section>

      <Section id="auc" title="What AUC actually means" eyebrow="Advanced">
        <p>
          The area under the ROC curve has a clean probabilistic meaning: it is the probability that a randomly chosen positive gets a higher score than a randomly chosen negative, counting ties as one half. It measures ranking quality only; it says nothing about which threshold to use or whether the scores are calibrated.
        </p>
        <AucPairs />
        <Formula
          tex={String.raw`\text{AUC}=P\!\left(s^{+}>s^{-}\right)+\tfrac12 P\!\left(s^{+}=s^{-}\right)=\frac{1}{n_+n_-}\sum_{i\in +}\sum_{j\in -}\mathbf 1[s_i>s_j]`}
          label="AUC as a Mann-Whitney statistic"
          where={[
            [String.raw`n_+,\ n_-`, "number of positives and negatives"],
            [String.raw`s_i`, "model score for example i"],
          ]}
        />
        <Callout kind="pitfall" title="Calibration is a separate question">
          AUC is unchanged by any strictly increasing transform of the scores, so a model can have AUC 0.95 and still say &quot;90%&quot; when the true rate is 40%. If you will use the probabilities directly (pricing, expected cost, thresholds from business costs), check a reliability diagram or the Brier score, and recalibrate with Platt scaling or isotonic regression.
        </Callout>
      </Section>

      <Section id="code" title="In scikit-learn, and multi-class averaging" eyebrow="Practice">
        <CodeBlock
          lang="python"
          title="Metrics for a binary classifier"
          code={`from sklearn.metrics import (confusion_matrix, precision_score, recall_score,
                             f1_score, roc_auc_score, average_precision_score,
                             precision_recall_curve, classification_report)

proba = model.predict_proba(X_test)[:, 1]      # scores, not hard labels
pred = (proba >= 0.30).astype(int)              # you choose the threshold

tn, fp, fn, tp = confusion_matrix(y_test, pred).ravel()
print(precision_score(y_test, pred), recall_score(y_test, pred), f1_score(y_test, pred))

print(roc_auc_score(y_test, proba))             # pass scores, not labels
print(average_precision_score(y_test, proba))   # summarises the PR curve

prec, rec, thr = precision_recall_curve(y_test, proba)
print(classification_report(y_test, pred))      # per-class P/R/F1 plus macro and micro averages`}
        />
        <p>
          With more than two classes you compute the metric per class and then average. <strong>Macro</strong> averaging takes the unweighted mean of per-class scores, so every class counts equally and rare classes matter. <strong>Micro</strong> averaging pools all TP, FP and FN first, then computes one score; for single-label problems micro precision, recall and F1 all equal accuracy, and big classes dominate.
          <strong> Weighted</strong> averaging weights per-class scores by support.
        </p>
        <Formula tex={String.raw`\text{Macro-}F_1=\frac1K\sum_{k=1}^{K}F_{1,k},\qquad \text{Micro-}P=\frac{\sum_k TP_k}{\sum_k (TP_k+FP_k)}`} label="Averaging over K classes" />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Threshold is a choice", body: "Scores come first; precision, recall, F1 and accuracy all change as you slide the cutoff. Pick it from costs, not from 0.5 by default." },
            { title: "Recall vs precision", body: "Lower threshold: more recall, less precision. Use F-beta or explicit FN/FP costs to decide the balance." },
            { title: "Accuracy lies when rare", body: "With 1% positives, predicting all negative gets 99%. Use precision, recall, PR-AUC or cost." },
            { title: "ROC vs PR", body: "ROC is prevalence-invariant but can look rosy for rare positives; PR exposes false-alarm load. Report PR for imbalanced problems." },
            { title: "AUC = ranking probability", body: "P(positive outscores negative). It ignores calibration and the threshold; check calibration separately." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "Define precision and recall and say when each matters more.", a: "Precision = TP/(TP+FP): of what you flagged, how much was right. Recall = TP/(TP+FN): of the real positives, how many you found. Precision matters when false alarms are costly (spam filter blocking real mail); recall when misses are costly (disease screening, fraud)." },
          { level: "Easy", q: "Why is accuracy misleading on imbalanced data?", a: "A constant majority-class predictor already scores 1 minus the prevalence, e.g. 99% at 1% positives, while finding zero positives. Use recall, precision, PR-AUC, or a cost-based metric." },
          { level: "Medium", q: "What does AUC mean, and what is a random classifier's AUC?", a: "AUC is the probability that a random positive is scored above a random negative (ties count half). A random scorer gets 0.5; a perfect one 1.0; below 0.5 means the ranking is inverted." },
          { level: "Medium", q: "When would you prefer PR-AUC over ROC-AUC?", a: "When positives are rare and you care about them. ROC uses FPR, which divides by the huge negative count and stays small even with many false positives; precision exposes them directly. Note PR baselines equal the prevalence, so compare only on the same dataset." },
          { level: "Medium", q: "Macro vs micro averaging for multi-class F1?", a: "Macro averages per-class F1 equally, so rare classes weigh as much as common ones. Micro pools all counts, which for single-label tasks equals accuracy and is dominated by large classes. Choose macro if minority classes matter." },
          { level: "Hard", q: "A model has AUC 0.95. Does that mean its probabilities are trustworthy?", a: "No. AUC depends only on ranking and is invariant to monotone transforms of the scores, so predicted probabilities can be badly miscalibrated. Check a reliability curve and Brier score, and recalibrate (Platt or isotonic) before using the numbers for decisions. Separately, to pick a threshold, minimise expected cost: predict positive when p exceeds C_FP/(C_FP+C_FN) for calibrated p." },
        ]}
      />
    </>
  );
}
