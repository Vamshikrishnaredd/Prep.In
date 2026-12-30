import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { RegressionLosses, SigmoidLosses, SoftmaxCE, StableSoftmax } from "./widgets/loss-functions";

/** The three possible answers of the photo app: share given to each, and the surprise if it is the right one. */
function SurprisePicture() {
  // [name, bar height (share), share, surprise]
  const bars = [
    ["cat", 80, "66.5%", "0.41"],
    ["dog", 29, "24.5%", "1.41"],
    ["rabbit", 11, "9.0%", "2.41"],
  ] as const;
  return (
    <svg
      viewBox="0 0 240 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three bars for cat, dog and rabbit: the smaller the share given to an answer, the bigger the surprise if that answer is right"
    >
      {bars.map(([name, h, share, surprise], i) => (
        <g key={name}>
          <rect x={20 + i * 76} y={104 - h} width={48} height={h} rx={3} fill="#4f46e5" />
          <text x={44 + i * 76} y={98 - h} fontSize={11} textAnchor="middle" fill="#3f3f46">
            {share}
          </text>
          <text x={44 + i * 76} y={118} fontSize={11} textAnchor="middle" fill="#18181b">
            {name}
          </text>
          <text x={44 + i * 76} y={136} fontSize={12} textAnchor="middle" fill="#c2410c">
            {surprise}
          </text>
        </g>
      ))}
      <text x={120} y={148} fontSize={9} textAnchor="middle" fill="#52525b">
        surprise if this is the right answer
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A photo app must say cat, dog or rabbit. It leans towards cat, but not fully. Then you learn that the photo shows a rabbit. How wrong was the
          app?
        </p>
        <p>
          A <strong>loss function</strong> answers that with one number: small for a good answer, large for a bad one. A model (here, a neural network)
          learns by changing its settings until that number gets small.
        </p>
      </Lead>

      <BigIdea
        hook="A loss is a “how wrong” number. Being sure and right costs little. Being sure and wrong costs a lot."
        because="The app is scored by the share it gave to the right answer. The smaller that share, the bigger the surprise."
      >
        <SurprisePicture />
      </BigIdea>

      <Section id="by-hand" title="One photo, three scores" eyebrow="Start here">
        <p>For one photo the app gives a raw score to each animal: cat 2, dog 1, rabbit 0. A higher score means “more likely”.</p>
        <p>
          We want shares that add up to 100%. Raise the number e (about 2.718) to the power of each score, so that every value is positive. Then divide
          each value by the total, 11.11.
        </p>
        <p>
          Now the photo is revealed. The app’s <strong>surprise</strong> is minus the natural log of the share it gave to the right answer. The natural
          log (ln) asks: “e to what power gives this number?” A share of 100% means surprise 0. A share near 0% means a huge surprise.
        </p>
        <QuickCheck
          kind="predict"
          question="Cat got a 66.5% share and rabbit got 9.0%. If the photo is a rabbit, how much more surprise is that than if it is a cat?"
          options={["About the same", "About 2 times", "About 6 times", "About 20 times"]}
          answer={2}
          explanation="About 6 times: 2.41 against 0.41. The table below shows all three answers."
        />
        <CompareTable
          head={["Animal", "Score", "e^score", "Share", "Surprise"]}
          rows={[
            ["cat", "2", "7.39", "66.5%", "0.41"],
            ["dog", "1", "2.72", "24.5%", "1.41"],
            ["rabbit", "0", "1.00", "9.0%", "2.41"],
          ]}
          caption="Surprise is what the app pays if that animal is the right answer."
        />
        <p>Numbers need a different score. Three bus arrival guesses miss by 1, 1 and 10 minutes. Here are three ways to average those misses:</p>
        <CompareTable
          head={["Cost of miss", "1", "1", "10", "Average"]}
          rows={[
            ["miss²", "1", "1", "100", "34"],
            ["size of miss", "1", "1", "10", "4"],
            ["mixed", "0.5", "0.5", "18", "6.33"],
          ]}
          caption="Mixed: half of miss² up to 2 minutes. Beyond that, 2 × (size of miss − 1)."
        />
        <p>With squares, the one big miss is 100 of the total 102, so it rules the score. With sizes it is 10 of 12. The mixed way sits between: 18 of 19.</p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The “how wrong” number", "loss", "L"],
            ["Raw scores 2, 1, 0", "logits", "z"],
            ["Turning scores into shares", "softmax", "p"],
            ["Surprise at the right answer", "cross-entropy", "−ln p"],
            ["Average of miss²: 34", "mean squared error", "MSE"],
            ["Average size of miss: 4", "mean absolute error", "MAE"],
            ["The mixed way: 6.33", "Huber loss (δ = 2)", "Lδ"],
          ]}
        />
      </Section>

      <Section id="softmax-ce" title="Softmax and cross-entropy" eyebrow="Basics">
        <p>
          Picking one name from a list is called <strong>classification</strong>. Each name is a <strong>class</strong>. <strong>Softmax</strong> turns
          one logit per class into shares (probabilities). <strong>Cross-entropy</strong> then looks only at the share of the true class.
        </p>
        <Formula
          label="Softmax and cross-entropy"
          tex={String.raw`p_k=\frac{e^{z_k/T}}{\sum_j e^{z_j/T}},\qquad L=-\log p_{y}=-\sum_k y_k\log p_k`}
          where={[
            ["z_k", "the logit (raw score) of class k"],
            ["p_k", "the share given to class k"],
            [String.raw`\sum`, "add up over all classes"],
            ["y", "in pᵧ: the true class"],
            ["y_k", "1 for the true class, 0 for the others (called a one-hot target)"],
            ["T", "temperature: leave it at 1 in training"],
          ]}
        >
          <strong>In words:</strong> e to each score, divided by the total, gives the shares. The loss is minus the log of the true share. For a cat
          photo: 7.39 ÷ 11.11 = 0.665, and −ln 0.665 = 0.41. Here “log” means the natural log.
        </Formula>
        <p>
          <strong>Temperature</strong> divides every score first. With our scores, T = 0.5 gives shares of 86.7%, 11.7% and 1.6%. T = 2 gives 50.6%,
          30.7% and 18.6%. Low T is bolder, high T is flatter.
        </p>
        <p>
          Which way should each score move? The <strong>gradient</strong> says how fast the loss rises when you nudge a score up. Training steps the
          opposite way. Here it is very neat:
        </p>
        <Formula label="Gradient for the logits (T = 1)" tex={String.raw`\frac{\partial L}{\partial z_k}=p_k-y_k`}>
          <strong>In words:</strong> share given minus share wanted. (∂ means “change in one thing when you nudge another”.) For a cat photo: 0.665 − 1 =
          −0.335 for cat, then 0.245 for dog and 0.090 for rabbit. They add to 0. Training raises cat and lowers the other two.
        </Formula>
        <p>Move the sliders below. Raise the true class’s score and watch the loss fall. Then change T.</p>
        <SoftmaxCE />
        <QuickCheck
          question="There are 4 classes. The true class has a share of 0.25 (T = 1). What is the gradient for the true class’s logit?"
          options={["+0.25", "−0.75", "−0.25", "−ln(0.25)"]}
          answer={1}
          explanation="Share given minus share wanted: 0.25 − 1 = −0.75. Training steps against the gradient, so this logit goes up."
        />
      </Section>

      <Section id="likelihood" title="Why cross-entropy: likelihood and KL" eyebrow="Core">
        <p>
          Think of a good forecaster. They gave a high chance to what really happened. The <strong>likelihood</strong> is the chance the model gave to
          the true answers. Making it as large as possible is called <strong>maximum likelihood</strong>. Making the average of −log pᵧ small does
          exactly that.
        </p>
        <p>
          <strong>Label smoothing</strong> asks for a little less than 100% on the true class. With ε (a small number) = 0.1 and K = 3 classes, the
          wanted shares for a cat photo are 93.3%, 3.3% and 3.3%. So the model gains nothing by pushing scores towards infinity.
        </p>
        <Formula label="Smoothed target" tex={String.raw`y_k^{\text{smooth}}=(1-\varepsilon)\,y_k+\frac{\varepsilon}{K}`}>
          <strong>In words:</strong> keep 1 − ε on the true class, then share ε equally among all K classes, the true one too.
        </Formula>
        <p>
          Sometimes one class is rare, such as fraud among payments. This is <strong>class imbalance</strong>. <strong>Class weights</strong> make each
          mistake on the rare class cost more. <strong>Focal loss</strong> instead shrinks the loss of easy examples, so hard ones matter more.
        </p>
        <Formula label="Focal loss" tex={String.raw`L=-(1-p_y)^{\gamma}\,\log p_y`}>
          <strong>In words:</strong> cross-entropy times (1 − true share) raised to γ (a setting you choose). With γ = 2, a cat photo keeps 0.11 of its
          loss. A rabbit photo keeps 0.83.
        </Formula>
        <Callout kind="note" title="Going deeper: the KL view">
          <p>
            <strong>Entropy</strong> H measures how unsure a set of shares is. The <strong>KL divergence</strong> measures how far the model’s shares p
            are from the target y. Cross-entropy is their sum. A one-hot target has no doubt, so its entropy is 0:
          </p>
          <Formula tex={String.raw`H(y,p)=H(y)+D_{\mathrm{KL}}(y\,\|\,p)=0+D_{\mathrm{KL}}(y\,\|\,p)=-\log p_y`} />
        </Callout>
        <Trap
          title="“turn the scores into shares, then give them to the loss”"
          wrong="loss_fn(logits.softmax(dim=1), y): softmax runs twice. For a cat photo the loss is about 0.80."
          right="loss_fn(logits, y): the loss takes raw scores. For a cat photo the loss is 0.41."
          why="PyTorch’s nn.CrossEntropyLoss applies softmax and log itself. A second softmax squashes the gradients. BCEWithLogitsLoss (raw score) and BCELoss (share) differ in the same way."
        />
        <p>
          The same photo in PyTorch. For a yes/no question there is one logit, and the loss is called <strong>binary cross-entropy</strong> (BCE).
        </p>
        <CodeBlock
          lang="python"
          title="Right and wrong in PyTorch"
          code={`import torch, torch.nn as nn

logits = torch.tensor([[2.0, 1.0, 0.0]])   # shape (batch, classes), raw scores
y = torch.tensor([0])                      # class number: 0 = cat
loss_fn = nn.CrossEntropyLoss()

print(round(loss_fn(logits, y).item(), 4))                 # right
print(round(loss_fn(logits.softmax(dim=1), y).item(), 4))  # WRONG: double softmax
smooth = nn.CrossEntropyLoss(label_smoothing=0.1)
print(round(smooth(logits, y).item(), 4))

# yes/no question: one logit, true answer 1 (yes)
bce = nn.BCEWithLogitsLoss()(torch.tensor([-5.0]), torch.tensor([1.0]))
print(round(bce.item(), 4))`}
          output={`0.4076
0.7972
0.5076
5.0067`}
        />
      </Section>

      <Section id="regression" title="MSE, MAE and Huber" eyebrow="Core">
        <p>
          Guessing a number, such as a price or a time, is called <strong>regression</strong>. A miss is r = real value − prediction. It is also called
          the <strong>residual</strong>. A wild point far from the rest is an <strong>outlier</strong>.
        </p>
        <p>
          MSE’s best single guess is the average (<strong>mean</strong>), so an outlier drags it far. MAE’s is the middle value (
          <strong>median</strong>), which barely moves.
        </p>
        <p>
          MAE’s gradient has the same size for a tiny miss and a huge one, and it has a sharp corner at zero. Huber is curved like a square near zero and
          straight like MAE beyond a chosen limit δ (“delta”).
        </p>
        <Formula
          label="Huber loss"
          tex={String.raw`L_{\delta}(r)=\begin{cases}\tfrac12 r^2 & |r|\le\delta\\ \delta\,(|r|-\tfrac12\delta) & |r|>\delta\end{cases}`}
          where={[
            ["r", "the miss"],
            ["|r|", "the size of the miss, ignoring its sign"],
            [String.raw`\delta`, "where the curve turns into a straight line"],
          ]}
        >
          <strong>In words:</strong> small miss: half its square. Big miss: a straight-line price. With δ = 2, a miss of 10 costs 2 × (10 − 1) = 18.
        </Formula>
        <p>Drag the red point far up or down. Watch which line follows it.</p>
        <RegressionLosses />
        <QuickCheck
          question="Your numbers now and then contain huge measurement errors. These should not rule the training. Which loss is a good default?"
          options={["MSE", "Huber (or MAE)", "Cross-entropy", "MSE with a larger learning rate"]}
          answer={1}
          explanation="Huber and MAE grow only in a straight line for big misses. A few wild points cannot take over the gradient as they can with squares."
        />
        <Callout kind="note" title="Going deeper: the noise behind each loss">
          <p>
            MSE is the maximum likelihood choice if the random noise in the data is Gaussian (a bell curve). Its ideal prediction is the conditional mean:
            the average y for that input. MAE matches Laplace noise (sharper peak, heavier tails) and predicts the conditional median.
          </p>
        </Callout>
      </Section>

      <Section id="vanishing" title="Why not MSE for classification?" eyebrow="Advanced">
        <p>
          Take a yes/no question. The <strong>sigmoid</strong> function squeezes one logit z into a share p between 0 and 1. Suppose the true answer is
          yes (y = 1), but z = −5. Then p = 0.0067: sure and wrong.
        </p>
        <CompareTable
          head={["Loss", "Gradient for z", "At z = −5"]}
          rows={[
            ["Cross-entropy", "p − y", "−0.993"],
            ["½ (p − y)²", "(p − y) p(1 − p)", "−0.0066"],
          ]}
        />
        <p>
          With squared error the gradient is about 150 times weaker. Learning almost stops just when the model is most wrong. This is a{" "}
          <strong>vanishing gradient</strong>. Slide z below and compare.
        </p>
        <SigmoidLosses />
        <Callout kind="note" title="Going deeper: why the factor cancels">
          <p>
            The chain rule multiplies the slopes of each step. The sigmoid’s slope is <Tex>{String.raw`p(1-p)`}</Tex>. The log in cross-entropy gives a
            slope with <Tex>{String.raw`p(1-p)`}</Tex> underneath, so the two cancel and <Tex>{String.raw`p-y`}</Tex> is left. Cross-entropy is also the
            likelihood of a Bernoulli model (one yes/no draw), or categorical for many classes. That is the right noise model for labels.
          </p>
        </Callout>
      </Section>

      <Section id="stability" title="Numerical stability" eyebrow="Advanced">
        <p>
          Computers hold only so large a number. e to the power 1000 becomes “infinity” (<strong>overflow</strong>). A very tiny share rounds to 0 (
          <strong>underflow</strong>), and log 0 is infinite.
        </p>
        <p>
          Adding the same number to every score leaves the shares unchanged. So libraries subtract the largest score first. For the loss they never
          build the share at all. They use the <strong>log-sum-exp</strong> form:
        </p>
        <Formula label="Stable cross-entropy" tex={String.raw`L=\log\sum_j e^{z_j}-z_y,\qquad \log\sum_j e^{z_j}=m+\log\sum_j e^{z_j-m}`}>
          <strong>In words:</strong> take out the largest score m before using e, then add it back. For scores 2, 1, 0 and a cat photo: ln 11.11 − 2 =
          0.41.
        </Formula>
        <p>Push the two sliders to the right and watch the plain formula break.</p>
        <StableSoftmax />
      </Section>

      <Section id="choose" title="Choosing a loss" eyebrow="Reference">
        <p>
          The “output layer” is the last step of the network. “Linear” means it gives a plain number. <strong>Multi-label</strong> means several answers
          can be true at once (a photo with a cat and a dog).
        </p>
        <CompareTable
          head={["Task", "Output layer", "Loss", "Notes"]}
          rows={[
            ["Regression", "Linear", "MSE", "Predicts the mean; sensitive to outliers"],
            ["Robust regression", "Linear", "MAE / Huber", "Resists outliers; Huber is smooth at 0"],
            ["Binary (yes/no)", "1 logit", "BCEWithLogits", "Sigmoid built into the loss"],
            ["Multi-class (one label)", "K logits", "CrossEntropyLoss", "Softmax built in; targets are class numbers"],
            ["Multi-label", "K logits", "BCEWithLogits per class", "A separate sigmoid each, not softmax"],
            ["Imbalanced classes", "Logits", "Weighted CE / focal", "Raise rare classes, or lower easy examples"],
          ]}
          caption="CE = cross-entropy. K = number of classes."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Softmax formula?", back: "Share of class k = e^(score k) ÷ sum of e^(score) over all classes. The shares add to 1." },
            { front: "Cross-entropy for one example?", back: "L = −ln(share given to the true class). Share 1 costs 0; a share near 0 costs a lot." },
            { front: "Gradient of softmax cross-entropy for the logits?", back: "p − y: share given minus share wanted. It adds to 0 over the classes." },
            { front: "Why not MSE on a sigmoid output?", back: "Its gradient carries p(1 − p), which is near 0 when the model is sure and wrong. Cross-entropy cancels that factor." },
            { front: "Why compute the loss with log-sum-exp?", back: "e to a big score overflows, and a tiny share underflows to 0. Working with logs from the raw scores avoids both." },
            { front: "Should you apply softmax before nn.CrossEntropyLoss?", back: "No. It applies softmax itself. Give it raw logits, or softmax runs twice." },
            { front: "Does MAE fit the average, like MSE?", back: "No. MSE’s best single guess is the mean. MAE’s is the median." },
            { front: "Scores 2, 1, 0 and the true class has score 0. Loss?", back: "Share = 1 ÷ 11.11 = 0.09. Loss = −ln 0.09 = 2.41." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/backpropagation", title: "Backpropagation", why: "The gradient p − y is where the backward pass starts." },
            { href: "/deep-learning/activation-functions", title: "Activation functions", why: "Sigmoid and softmax, and why flat regions weaken gradients." },
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "The same sigmoid with binary cross-entropy." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Softmax + CE gradient", body: "dL/dz = p − y. It stays large when the model is sure and wrong." },
            { title: "CE is likelihood", body: "−log p_true, which equals KL(one-hot || p). Making it small is maximum likelihood." },
            { title: "Pass logits", body: "CrossEntropyLoss and BCEWithLogitsLoss include softmax or sigmoid. Do not apply it twice." },
            { title: "Regression", body: "MSE fits the mean, MAE the median. Huber blends them at δ." },
            { title: "Stability", body: "Subtract the largest score and use log-sum-exp, so e^z does not overflow." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the gradient of softmax cross-entropy with respect to the logits?",
            a: "In short: share given minus share wanted. It is p − y, the predicted probabilities minus the one-hot target, and it sums to zero across classes.",
          },
          {
            level: "Easy",
            q: "Why does PyTorch's CrossEntropyLoss want logits?",
            a: "In short: it does the softmax itself, in a safe way. It applies log-softmax internally with the log-sum-exp trick. Passing probabilities applies softmax twice and weakens gradients.",
          },
          {
            level: "Medium",
            q: "Why is MSE a poor loss for classification with a sigmoid output?",
            a: "In short: it learns slowly when it is badly wrong. The gradient picks up a factor p(1 − p), which vanishes there. Cross-entropy cancels that factor and also matches the Bernoulli likelihood.",
          },
          {
            level: "Medium",
            q: "When would you choose Huber over MSE?",
            a: "In short: when the targets contain outliers or heavy-tailed noise. Huber is quadratic near zero (smooth) and linear beyond delta, so large residuals cannot dominate the gradient.",
          },
          {
            level: "Medium",
            q: "What does temperature do to softmax?",
            a: "In short: it makes the shares bolder or flatter. Logits are divided by T. T > 1 flattens (higher entropy), T < 1 sharpens, and as T approaches 0 it approaches argmax (all on the top score). The ranking does not change.",
          },
          {
            level: "Hard",
            q: "Explain label smoothing and why it helps.",
            a: "In short: it stops the model from chasing 100% certainty. The true class's target becomes 1 − ε + ε/K and every other class gets ε/K. The best gap between logits is then finite (about 3.33 for ε = 0.1, K = 3). This curbs overconfidence, often improves calibration (stated chances match reality) and acts as a regularizer (a brake on memorizing).",
          },
        ]}
      />
    </>
  );
}
