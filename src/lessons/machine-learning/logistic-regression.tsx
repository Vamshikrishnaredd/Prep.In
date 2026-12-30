import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { LogRegTrainer, OddsExplorer, SigmoidLoss, WhyNotMSE } from "./widgets/logistic-regression";

/** The S-shaped curve for score = 2 × hours − 6, with four students on it. 1 hour = 32 px, 100% = 120 px. */
function SCurvePicture() {
  // [x, y, chance, hours]
  const pts = [
    [94, 126, "12%", "2 h"],
    [126, 80, "50%", "3 h"],
    [158, 34, "88%", "4 h"],
    [190, 22, "98%", "5 h"],
  ] as const;
  return (
    <svg
      viewBox="0 0 240 172"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="An S-shaped curve. The chance of passing is 12% at 2 hours, 50% at 3 hours, 88% at 4 hours and 98% at 5 hours, and never goes above 100%"
    >
      <line x1={30} y1={140} x2={228} y2={140} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={30} y1={140} x2={30} y2={12} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={30} y1={20} x2={228} y2={20} stroke="#a1a1aa" strokeWidth={1} strokeDasharray="4 4" />
      <line x1={30} y1={80} x2={228} y2={80} stroke="#a1a1aa" strokeWidth={1} strokeDasharray="4 4" />
      <path d="M30 140 C94 140 102 120 126 80 C150 40 158 20 222 20" fill="none" stroke="#4f46e5" strokeWidth={2.5} />
      {pts.map(([x, y, chance, hours]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={4} fill="#18181b" />
          <text x={x + 6} y={y + 12} fontSize={11} fill="#18181b">
            {chance}
          </text>
          <text x={x} y={153} fontSize={10} textAnchor="middle" fill="#52525b">
            {hours}
          </text>
        </g>
      ))}
      <text x={26} y={23} fontSize={9} textAnchor="end" fill="#52525b">
        100%
      </text>
      <text x={26} y={83} fontSize={9} textAnchor="end" fill="#52525b">
        50%
      </text>
      <text x={26} y={143} fontSize={9} textAnchor="end" fill="#52525b">
        0%
      </text>
      <text x={228} y={168} fontSize={10} textAnchor="end" fill="#52525b">
        hours studied →
      </text>
    </svg>
  );
}

export default function LogisticRegression() {
  return (
    <>
      <Lead>
        <p>
          A student studied for 4 hours. Will this student pass? Nobody can know for sure. A useful answer is a chance, such as “88% likely to pass”.
        </p>
        <p>
          Logistic regression gives that kind of answer. It adds up a score from what you know, then turns the score into a chance between 0% and
          100%. It works for any yes-or-no question: spam or not, loan repaid or not.
        </p>
      </Lead>

      <BigIdea
        hook="Make a score, squeeze it with an S-shaped curve into a chance, and charge a heavy price for being sure and wrong."
        because="A plain score can be any number, but a chance must stay between 0% and 100%. The S-shaped curve can get very close to both ends and never crosses them."
      >
        <SCurvePicture />
      </BigIdea>

      <Section id="by-hand" title="Will this student pass?" eyebrow="Start here">
        <p>
          A friend suggests a straight line for the chance of passing: start at −30% and add 30% for every hour studied. So 2 hours gives 30%, 3
          hours gives 60% and 4 hours gives 90%.
        </p>
        <QuickCheck
          kind="predict"
          question="What does the friend's straight line say for a student who studied 5 hours?"
          options={["A 100% chance, because a line stops there", "A 120% chance", "A 95% chance", "It cannot give any number"]}
          answer={1}
          explanation="It says 120%, because −30 + 30 × 5 = 120. No chance can be 120%. At 0 hours it says −30%, which is nonsense too. A straight line never stops climbing, so we need something that bends."
        />
        <p>We do it in two steps.</p>
        <StepsList
          items={[
            { title: "Make a score", body: "score = 2 × hours − 6. The score can be negative, zero or positive. A higher score is better news." },
            { title: "Squeeze the score into 0% to 100%", body: "Use an S-shaped curve. A score of 0 becomes 50%. Big scores get near 100%. Very negative scores get near 0%." },
          ]}
        />
        <p>Here are the two lines of thought side by side:</p>
        <CompareTable
          head={["Hours", "Straight line", "Score", "S-curve"]}
          rows={[
            ["2", "30%", "−2", "12%"],
            ["3", "60%", "0", "50%"],
            ["4", "90%", "2", "88%"],
            ["5", "120%", "4", "98%"],
          ]}
        />
        <p>
          Now we need to judge the answers. The model said <strong>88%</strong> for the 4-hour student. Then the result comes out. We charge a
          penalty: take the chance the model gave to what really happened, and compute −ln of it. (ln is the “natural log” button on a calculator.
          For now, know this: −ln of 1 is 0, and it grows as the number gets close to 0.)
        </p>
        <CompareTable
          head={["The student", "Model gave it", "Penalty"]}
          rows={[
            ["Passes", "88%", "0.13"],
            ["Fails", "12%", "2.12"],
          ]}
          caption="−ln(0.88) = 0.13 and −ln(0.12) = 2.12."
        />
        <p>
          Being sure and wrong costs about <strong>16 times</strong> as much as being sure and right. That is the whole method: make a score, squeeze
          it, and pick the score rule with the smallest penalties.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Hours: the thing you know", "feature, or input", "x"],
            ["Pass (1) or fail (0): what really happens", "label", "y"],
            ["2 × hours − 6", "score, or logit", "z"],
            ["The 2 in front of hours", "weight", "w"],
            ["The −6", "intercept, or bias", "b"],
            ["The S-shaped curve", "sigmoid, or logistic function", "σ (sigma)"],
            ["88%", "probability of passing", "p"],
            ["The cut-off for saying “pass”, such as 50%", "threshold", "t"],
            ["3 hours, where the answer flips at 50%", "decision boundary", ""],
            ["The −ln penalty, averaged over students", "log loss", "L"],
          ]}
        />
        <Callout kind="note">
          <p>
            We chose the 2 and the −6 by hand. Training means letting the computer choose them. The two answers, pass and fail, are called{" "}
            <strong>classes</strong>, and “pass” (y = 1) is the <strong>positive class</strong>. Sorting things into classes is called{" "}
            <strong>classification</strong>.
          </p>
        </Callout>
      </Section>

      <Section id="sigmoid" title="From a score to a probability" eyebrow="Basics">
        <p>
          Picture a volume knob that turns the score into a chance. It moves fast in the middle and hardly moves near the two ends. With many inputs,
          the score is a <strong>weighted sum</strong>: multiply each input by its weight, add them all, then add the intercept. In short,{" "}
          <Tex>{String.raw`z = \mathbf w^\top \mathbf x + b`}</Tex>, where <Tex>{String.raw`\mathbf w^\top \mathbf x`}</Tex> means w₁x₁ + w₂x₂ + …
        </p>
        <p>
          This is the same sum that linear regression makes. The new part is the <strong>sigmoid</strong>, which bends that sum into a value between
          0 and 1. We read it as the probability of the positive class.
        </p>
        <Formula
          label="The sigmoid (logistic) function"
          tex={String.raw`p = P(y = 1 \mid \mathbf x) = \sigma(z) = \frac{1}{1 + e^{-z}}, \qquad \sigma(0) = \tfrac12,\quad \sigma(-z) = 1 - \sigma(z),\quad \sigma'(z) = \sigma(z)\big(1 - \sigma(z)\big)`}
          where={[
            [String.raw`P(y = 1 \mid \mathbf x)`, "the chance that y is 1, given the inputs x"],
            [String.raw`e`, "a fixed number, about 2.718"],
            [String.raw`z`, "the score"],
            [String.raw`\sigma'(z)`, "the slope of the curve: how fast p changes when z changes"],
          ]}
        >
          <strong>In words:</strong> p is 1 divided by (1 + e to the power of minus the score). For 4 hours the score is 2, so p = 1 ÷ (1 + 0.135) =
          0.88. A score of 0 gives one half. The scores +2 and −2 give 88% and 12%, which add to 100%. The slope is steepest at z = 0, where it is
          0.25.
        </Formula>
        <Callout kind="tip" title="The divide-by-4 rule">
          <p>
            The slope is never more than a quarter. So adding 1 to an input moves p by at most its weight ÷ 4 (ignore the minus sign). Our weight is
            2, so one more hour adds at most 0.50. From 3 hours to 4 hours it adds 0.38.
          </p>
        </Callout>
        <SubHeading>The penalty: log loss</SubHeading>
        <p>
          One penalty number judges one student. To judge the whole model, take the average penalty. That average is the{" "}
          <strong>log loss</strong>, also called <strong>binary cross-entropy</strong>. “Loss” means the same as penalty. Lower is better.
        </p>
        <Formula
          label="Log loss"
          tex={String.raw`\mathcal L(\mathbf w, b) = -\frac{1}{n}\sum_{i=1}^{n}\Big[y_i \log p_i + (1 - y_i)\log(1 - p_i)\Big]`}
          where={[
            [String.raw`n`, "the number of examples (students)"],
            [String.raw`\textstyle\sum`, "add this up over all of them"],
            [String.raw`y_i \in \{0,1\}`, "true label of example i: 1 or 0"],
            [String.raw`p_i = \sigma(\mathbf w^\top\mathbf x_i + b)`, "predicted P(y = 1) for example i"],
            [String.raw`\log`, "the natural log, the same as ln"],
          ]}
        >
          <strong>In words:</strong> a student who passed costs −ln p. A student who failed costs −ln(1 − p). Only one part is used each time. Take
          students at 2, 3, 4 and 5 hours who fail, fail, pass, pass. Their penalties are 0.13, 0.69, 0.13 and 0.02, so the log loss is 0.24. A sure
          and right answer costs almost 0. A sure and wrong answer can cost any amount, with no upper limit.
        </Formula>
        <p>
          In the figure, move the two sliders and watch the penalty bars. Try to make the average small. Then tick the box for the odd student and
          see one bar shoot up.
        </p>
        <SigmoidLoss />
        <QuickCheck
          question="Two students passed. The model had given one a 1% chance and the other a 40% chance. Roughly how do their penalties compare?"
          options={["0.99 vs 0.6: about 1.7 times apart", "4.6 vs 0.92: about 5 times apart", "Both about 1, since both are wrong", "Infinite vs 0.92"]}
          answer={1}
          explanation={
            <>
              −ln 0.01 ≈ 4.61 and −ln 0.4 ≈ 0.92. With a cut-off of 50%, both students are called wrong. But the confident mistake costs five times
              more. So log loss rewards honest chances. A model whose chances match how often things happen is called <strong>calibrated</strong>: of
              all the cases it marks 70%, about 70% happen.
            </>
          }
        />
      </Section>

      <Section id="training" title="How the computer picks the weights" eyebrow="Core">
        <p>
          Which weights would make the results that really happened look most likely? Treat each student as a weighted coin that lands “pass” with
          chance <Tex>{String.raw`p_i`}</Tex>. Multiply together the chances the model gave to what really happened. That product is the{" "}
          <strong>likelihood</strong>.
        </p>
        <p>
          Picking the weights with the largest likelihood is <strong>maximum likelihood estimation</strong> (MLE). In symbols the product is{" "}
          <Tex>{String.raw`\prod_i p_i^{y_i}(1-p_i)^{1-y_i}`}</Tex>, where <Tex>{String.raw`\prod`}</Tex> means “multiply all of these”. Take minus
          the log of it and divide by n, and you get the log loss. So making log loss small <em>is</em> maximum likelihood.
        </p>
        <p>
          To lower the loss we use the <strong>gradient</strong>: for each weight, how fast the loss rises when that weight goes up. Then we move
          each weight a small step the other way, again and again. This is <strong>gradient descent</strong>. The step size is the{" "}
          <strong>learning rate</strong>.
        </p>
        <Formula
          label="Gradient of the log loss"
          tex={String.raw`\frac{\partial \mathcal L}{\partial z_i} = \frac{1}{n}(p_i - y_i) \quad\Longrightarrow\quad \nabla_{\mathbf w}\mathcal L = \frac{1}{n}\sum_{i}(p_i - y_i)\,\mathbf x_i, \qquad \frac{\partial \mathcal L}{\partial b} = \frac{1}{n}\sum_i (p_i - y_i)`}
          where={[
            [String.raw`\partial \mathcal L / \partial z_i`, "how fast the loss changes when score i changes"],
            [String.raw`\nabla_{\mathbf w}\mathcal L`, "the gradient: one such rate for each weight"],
            [String.raw`p_i - y_i`, "the error: predicted chance minus what happened"],
          ]}
        >
          <strong>In words:</strong> error times input, averaged. Take the 4-hour student who failed. The error is 0.88 − 0 = 0.88, and times 4 hours
          that is 3.52. The number is positive, so the step goes down: the weight gets smaller. It is the same shape as in linear regression, with
          the error measured as a chance.
        </Formula>
        <p>
          There is no formula that gives the best weights in one go (no <strong>closed-form solution</strong>). But the loss is{" "}
          <strong>convex</strong>: shaped like one bowl, with no false bottoms. So a method that keeps walking downhill cannot get trapped. Gradient
          descent works. So do two faster methods you may hear named: Newton&apos;s method (also called IRLS) and L-BFGS.
        </p>
        <p>
          Press <strong>Play</strong> and watch the dividing line settle between the two colours. Then switch to the “Separable” data and watch the
          size of the weights.
        </p>
        <LogRegTrainer />
        <Trap
          title="“if the data splits perfectly, training will find the best weights”"
          wrong="Students at 2 and 3 hours failed, and at 4 and 5 hours passed. Train long enough and the weights will settle."
          right="They never settle. Bigger weights make the curve steeper and the loss smaller, without end. Add a penalty on large weights."
          why="With weights 2 (and score 2h − 7) the loss is small, with 20 (20h − 70) it is far smaller, with 200 smaller still. So no best weights exist."
        />
        <p>
          Data that one straight line can split without any mistake is called <strong>separable</strong>. A penalty on large weights is called{" "}
          <strong>regularization</strong>. The usual one is <strong>L2</strong>: it charges for the square of each weight. scikit-learn uses it by
          default, with <code>C=1.0</code>. The strength is 1/C, so a small C means strong regularization.
        </p>

        <SubHeading>The boundary and the threshold</SubHeading>
        <p>
          A chance is not yet a yes or no. You choose a cut-off t, the <strong>threshold</strong>, and say yes when p ≥ t. The sigmoid only goes up,
          so “p ≥ t” is the same as “score ≥ some number”.
        </p>
        <Formula
          label="The threshold, seen as a score"
          tex={String.raw`p \ge t \quad\Longleftrightarrow\quad \mathbf w^\top \mathbf x + b \ge \log\frac{t}{1-t}`}
          where={[[String.raw`\Longleftrightarrow`, "both sides say the same thing"]]}
        >
          <strong>In words:</strong> with t = 50%, the score must reach 0, which is 3 hours. With t = 80%, it must reach log 4 = 1.39, which is about
          3.7 hours.
        </Formula>
        <p>
          The points where the score equals that number form a straight line when there are two inputs. With more inputs it is a flat sheet, called a{" "}
          <strong>hyperplane</strong>. That is why logistic regression is called a <strong>linear classifier</strong>. Changing t slides the line
          sideways without turning it.
        </p>
        <p>
          You choose t after training, from what each kind of mistake costs you (see{" "}
          <Link href="/machine-learning/classification-metrics">classification metrics</Link>). For a curved boundary, add new inputs such as x² or
          x₁ × x₂, or use a different model.
        </p>
        <CodeBlock
          title="The students in Python"
          code={`import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

hours = np.array([2, 3, 4, 5])
passed = np.array([0, 0, 1, 1])

# our hand-made model: score = 2 * hours - 6
p = 1 / (1 + np.exp(-(2 * hours - 6)))
print(p.round(2))                                  # [0.12 0.5  0.88 0.98]
loss = -np.log(np.where(passed == 1, p, 1 - p))
print(loss.mean().round(2))                        # 0.24

# let scikit-learn choose the weights (StandardScaler puts inputs on one scale)
X = hours.reshape(-1, 1)
clf = make_pipeline(StandardScaler(), LogisticRegression(C=1.0))  # L2, lbfgs
clf.fit(X, passed)

proba = clf.predict_proba(X)[:, 1]                 # P(pass | hours)
print(proba.round(2))                              # [0.22 0.4  0.6  0.78]
print((proba >= 0.3).astype(int))                  # [0 1 1 1]  threshold 0.3
print(clf[-1].coef_[0].round(2))                   # [0.94] log-odds per 1 SD`}
          highlightLines={[17, 22]}
        />
        <p>
          The fitted chances are milder than ours. That is the L2 penalty holding the weight back, which matters a lot with only four rows. The last
          line is per 1 SD (standard deviation, the typical spread of the input), not per hour.
        </p>
      </Section>

      <Section id="odds" title="Reading the weights: odds and log-odds" eyebrow="Core">
        <p>
          People also say chances as <strong>odds</strong>: the chance of yes divided by the chance of no. A 75% chance is odds of 3 to 1. At 3 hours
          our student has 50% against 50%, so odds of 1. At 4 hours it is 88% against 12%, so odds of about 7.4.
        </p>
        <p>
          The log of the odds is called the <strong>log-odds</strong>, and it is exactly the score. So the model is a straight line in the log-odds,
          not in p.
        </p>
        <Formula
          label="The logit link"
          tex={String.raw`\log\frac{p}{1-p} = b + w_1 x_1 + \dots + w_d x_d \qquad\Longrightarrow\qquad \frac{\text{odds}(x_j + 1)}{\text{odds}(x_j)} = e^{w_j}`}
          where={[
            [String.raw`p/(1-p)`, "odds: 0.75 probability = 3 : 1 odds"],
            [String.raw`d`, "the number of inputs"],
            [String.raw`w_j`, "the weight of input number j"],
            [String.raw`e^{w_j}`, "odds ratio: what the odds are multiplied by for +1 in input j, others held fixed"],
          ]}
        >
          <strong>In words:</strong> adding 1 to an input adds its weight to the score and multiplies the odds by e to the power of that weight. Our
          weight is 2, so each extra hour multiplies the odds by e² = 7.4. The change in the chance itself is not fixed. It depends on where you
          start: 3 to 4 hours adds 38 points, 4 to 5 hours adds only 10.
        </Formula>
        <p>Drag the black dot on the right-hand curve. Watch which of the three numbers stays the same and which one changes.</p>
        <OddsExplorer />
        <QuickCheck
          question="A model predicts whether a customer will leave. The yes/no input “filed a complaint” has weight 0.7. What does that mean?"
          options={[
            "Complaining raises the chance of leaving by 0.7",
            "Complaining raises the chance of leaving by 70%",
            "Complaining multiplies the odds of leaving by about 2, other inputs fixed",
            "Customers who complain leave 0.7 times as often",
          ]}
          answer={2}
          explanation={
            <>
              Weights live on the log-odds scale. e<sup>0.7</sup> ≈ 2.01, so the odds of leaving roughly double, with the other inputs held fixed.
              How much the chance moves depends on where it started: from 10% to about 18%, or from 50% to about 67%.
            </>
          }
        />
        <Callout kind="tip">
          <p>
            Compare the sizes of weights only after standardizing the inputs (putting them on one scale). Otherwise the sizes reflect units, not
            importance. When two inputs move together, as in linear regression, single weights can be unstable even while predictions stay good.
          </p>
        </Callout>
      </Section>

      <Section id="why-not-mse" title="Why log loss and not squared error?" eyebrow="Advanced">
        <p>
          Linear regression charges the squared miss. Why not do that here, with <Tex>{String.raw`(y - \sigma(z))^2`}</Tex>? Picture a student who
          passed. The score was very negative, so the model was sure of a fail.
        </p>
        <QuickCheck
          kind="predict"
          question="The model is very sure and completely wrong. With squared error, how hard is it pushed to change its score?"
          options={["Very hard, because it is very wrong", "Hardly at all", "The same as with log loss", "In the wrong direction"]}
          answer={1}
          explanation="Hardly at all. The squared-error push is multiplied by the slope of the S-curve, and that slope is almost zero at the far ends. The figure below shows the push shrinking."
        />
        <p>Slide the score far to the left and compare the two pushes. “Push” means the size of the gradient.</p>
        <WhyNotMSE />
        <ul>
          <li>
            <strong>Learning stalls</strong> (vanishing gradients): the squared-error gradient carries a factor{" "}
            <Tex>{String.raw`\sigma(z)(1-\sigma(z))`}</Tex>, which is nearly 0 exactly when the model is confidently wrong. Log loss cancels it,
            leaving <Tex>{String.raw`p - y`}</Tex>.
          </li>
          <li>
            <strong>The bowl is lost</strong> (convexity): log loss is convex in (w, b). Squared error on top of a sigmoid is not, so training can
            stall on flat stretches.
          </li>
          <li>
            <strong>Statistics</strong>: log loss is minus the log of the likelihood for yes/no outcomes (a Bernoulli model). It is also a{" "}
            <strong>strictly proper scoring rule</strong>: your expected penalty is smallest when you report the true chance. That helps logistic
            regression to be well calibrated.
          </li>
        </ul>
        <Callout kind="note" title="Going deeper: squared error is a fair score too">
          <p>
            The average squared error on chances is called the Brier score. It is also strictly proper, and it is fine for judging a finished model.
            The trouble described here is with using it to train a sigmoid model.
          </p>
        </Callout>
      </Section>

      <Section id="multiclass" title="More than two classes: softmax" eyebrow="Advanced">
        <p>
          Now the question is “which fruit is this: apple, banana or mango?”. Give every class its own score. Say the scores are 2, 1 and 0. Raise e
          to each score (7.39, 2.72 and 1), then divide each by their total, 11.11. The chances are 67%, 24% and 9%, and they add to 100%.
        </p>
        <p>
          That recipe is the <strong>softmax</strong>. With K classes, the model learns one set of weights per class.
        </p>
        <Formula
          label="Multinomial logistic regression"
          tex={String.raw`P(y = k \mid \mathbf x) = \frac{e^{\mathbf w_k^\top \mathbf x + b_k}}{\sum_{j=1}^{K} e^{\mathbf w_j^\top \mathbf x + b_j}}, \qquad \mathcal L = -\frac1n\sum_i \log P(y = y_i \mid \mathbf x_i)`}
          where={[
            [String.raw`K`, "the number of classes"],
            [String.raw`k`, "the class you are asking about"],
            [String.raw`\mathbf w_k,\ b_k`, "the weights and intercept of class k"],
          ]}
        >
          <strong>In words:</strong> e to the score of this class, divided by the sum of the same thing over all classes. The loss is the average of
          −log of the chance given to the right class. With K = 2 this becomes the sigmoid of the difference between the two scores. Adding the same
          number to every score changes nothing, so one class&apos;s weights can be fixed at zero.
        </Formula>
        <p>
          Another way is <strong>one-vs-rest</strong> (OvR): train one yes/no model per class, such as “apple or not”.
        </p>
        <CompareTable
          head={["", "Multinomial (softmax)", "One-vs-rest (OvR)"]}
          rows={[
            ["Models fitted", "One joint model, K sets of weights", "K separate yes/no models"],
            ["Chances", "Add to 1 by construction", "Must be rescaled to add to 1; can be poorly calibrated"],
            ["scikit-learn", "Default for the lbfgs solver", "OneVsRestClassifier(LogisticRegression())"],
            ["Use when", "Each example has exactly one class", "An example can have several labels, or there are very many classes"],
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Sigmoid formula? What is its value at a score of 0?", back: "σ(z) = 1 ÷ (1 + e^(−z)). At z = 0 it is 0.5." },
            { front: "Log loss for one example?", back: "−ln of the chance given to what really happened: −ln p if y = 1, −ln(1 − p) if y = 0." },
            { front: "What does a weight w do to the odds?", back: "+1 in that input (others fixed) adds w to the log-odds and multiplies the odds by e^w." },
            { front: "Why not train it with squared error?", back: "When the model is sure and wrong, the gradient almost vanishes, and the loss is no longer convex. Log loss keeps the gradient p − y." },
            { front: "Why add a penalty on large weights when classes are separable?", back: "Without it, bigger weights always lower the loss, so they grow without end and chances become 0 or 1." },
            { front: "Is logistic regression's output a yes or no?", back: "No. It is a chance. You get yes or no only after choosing a threshold, and 0.5 is only one choice." },
            { front: "A weight of 0.7: does the chance go up by 70%?", back: "No. The odds are multiplied by e^0.7 ≈ 2. From 10% the chance goes to about 18%; from 50% to about 67%." },
            { front: "score = 2 × hours − 6. Chance at 4 hours? Where is 50%?", back: "Score 2, so the chance is about 88%. It is 50% where the score is 0: at 3 hours." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "The same weighted sum, used to predict a number instead of a chance." },
            { href: "/machine-learning/classification-metrics", title: "Classification metrics", why: "How to choose the threshold and judge the yes/no answers." },
            { href: "/deep-learning/neuron-perceptron", title: "The neuron", why: "A neuron with a sigmoid computes exactly this model." },
            { href: "/interpretability/readable-models", title: "Readable models", why: "Weights you can read directly, as odds ratios." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Model", body: "Score = wᵀx + b, chance p = σ(score). The score is the log-odds; the decision boundary is a straight line or hyperplane." },
            { title: "Loss", body: "Log loss = minus the log-likelihood of yes/no outcomes. Convex; confident mistakes cost without limit." },
            { title: "Gradient", body: "∇ = (1/n) Σ (pᵢ − yᵢ) xᵢ. No closed form; gradient descent, Newton/IRLS or L-BFGS find the best weights." },
            { title: "Weights", body: "+1 in xⱼ adds wⱼ to the log-odds and multiplies the odds by e^wⱼ. The chance moves by at most |wⱼ|/4." },
            { title: "Threshold", body: "0.5 is a default, not a law. Moving t slides the boundary without turning it; pick t from the costs of mistakes." },
            { title: "Regularize", body: "Separable data sends the weights to infinity. In scikit-learn, C is the inverse of the L2 strength (default 1.0)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why is it called logistic 'regression' if it's used for classification?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it predicts a number, the chance of “yes”. Sorting into classes comes afterwards.
                </p>
                <p>
                  It is a regression model for the probability (more precisely the log-odds) of the positive class: a generalized linear model with a
                  Bernoulli outcome and a logit link. It becomes a classifier only when you apply a threshold to that probability.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How do you interpret a coefficient of −0.4 on 'account age in years'?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> each extra year makes a “yes” less likely; the odds drop by about a third.
                </p>
                <p>
                  Holding other features fixed, a year lowers the log-odds by 0.4, which multiplies the odds by e<sup>−0.4</sup> ≈ 0.67 (a 33% drop
                  in odds). The change in probability depends on the starting probability. It is at most about 0.4/4 = 0.1 per year, reached near p =
                  0.5.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Derive the gradient of the log loss for one example.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> everything cancels to “predicted chance minus the truth, times the input”.
                </p>
                <p>
                  With <Tex>{String.raw`\ell = -[y\log p + (1-y)\log(1-p)]`}</Tex> and <Tex>{String.raw`p = \sigma(z)`}</Tex>,{" "}
                  <Tex>{String.raw`\partial \ell/\partial p = -y/p + (1-y)/(1-p)`}</Tex> and <Tex>{String.raw`\partial p/\partial z = p(1-p)`}</Tex>.
                  The product simplifies to <Tex>{String.raw`-y(1-p) + (1-y)p = p - y`}</Tex>. Since <Tex>{String.raw`z = \mathbf w^\top\mathbf x + b`}</Tex>,{" "}
                  <Tex>{String.raw`\nabla_{\mathbf w}\ell = (p - y)\mathbf x`}</Tex> and <Tex>{String.raw`\partial\ell/\partial b = p - y`}</Tex>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is logistic regression's decision boundary linear? How would you model a curved boundary?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> yes, it is straight. To bend it, give the model bent inputs.
                </p>
                <p>
                  p ≥ t is equivalent to <Tex>{String.raw`\mathbf w^\top\mathbf x + b \ge \log(t/(1-t))`}</Tex>, a hyperplane in feature space. For
                  curved boundaries, make the features non-linear (polynomials, interactions, splines, binned or log-transformed features), use a
                  kernel method, or switch to trees or neural networks. With engineered features the boundary is linear in the new feature space but
                  curved in the original one.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What happens when the classes are perfectly separable?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the weights want to grow forever.
                </p>
                <p>
                  The likelihood keeps increasing as ‖w‖ (the overall size of the weights) grows along the separating direction, so the maximum
                  likelihood estimate doesn&apos;t exist: coefficients diverge, standard errors (the uncertainty of each weight) explode, and
                  probabilities collapse to 0/1. Fixes: L2 or L1 regularization (L2 is the default in scikit-learn; L1 charges for the absolute size
                  of each weight), Firth&apos;s penalized likelihood in statistics, or early stopping.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why not train logistic regression with mean squared error?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it learns very slowly from its worst mistakes, and the loss is no longer one clean bowl.
                </p>
                <p>
                  The squared-error gradient with respect to z is <Tex>{String.raw`-2(y-p)\,p(1-p)`}</Tex>, which vanishes when the model is
                  confidently wrong (p ≈ 0 for a positive); the log-loss gradient is p − y. Squared error on a sigmoid is non-convex in w, so there
                  can be plateaus and poor stationary points (flat spots that are not the best), while log loss is convex. And log loss is the
                  Bernoulli negative log-likelihood, so you get maximum likelihood estimates and the standard errors that go with them.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your positive class is 2% of the data. How do you train and use logistic regression?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> keep the model, but change the threshold and how you measure success. Saying “no” to everyone would score
                  98% accuracy and be useless.
                </p>
                <p>
                  Use <code>class_weight=&quot;balanced&quot;</code> (or resample inside cross-validation folds) if the rare positives need more
                  weight, but this inflates predicted probabilities, so recalibrate if you need true probabilities. Choose the threshold from costs or
                  a target recall (the share of positives you catch), not 0.5. Evaluate with PR-AUC (area under the precision–recall curve),
                  precision and recall at the chosen threshold, and calibration plots instead of accuracy, using stratified splits (each split keeps
                  the 2%).
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
