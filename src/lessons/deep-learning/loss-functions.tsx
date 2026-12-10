import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { RegressionLosses, SigmoidLosses, SoftmaxCE, StableSoftmax } from "./widgets/loss-functions";

export default function Lesson() {
  return (
    <>
      <Lead>
        A loss function turns &quot;how wrong is the network?&quot; into one number that gradient descent can shrink. For regression you compare numbers
        (MSE, MAE, Huber); for classification you compare probability distributions (cross-entropy). Softmax is the bridge that turns raw scores into probabilities.
      </Lead>

      <Section id="softmax-ce" title="Softmax and cross-entropy" eyebrow="Basics">
        <p>
          A classifier outputs one raw score (logit) per class. Softmax exponentiates and normalizes them into a distribution. Cross-entropy then penalizes the
          probability assigned to the true class: confident and right costs almost nothing, confident and wrong costs a lot.
        </p>
        <Formula
          tex={String.raw`p_k=\frac{e^{z_k/T}}{\sum_j e^{z_j/T}},\qquad L=-\log p_{y}=-\sum_k y_k\log p_k`}
          where={[
            ["z_k", "logit for class k"],
            ["T", "temperature (1 in training)"],
            ["y_k", "one-hot target"],
          ]}
        />
        <SoftmaxCE />
        <Callout kind="intuition" title="The gradient is the error">
          With <Tex>{String.raw`p=\mathrm{softmax}(z)`}</Tex>, the gradient of cross-entropy with respect to the logits is simply <Tex>{String.raw`p-y`}</Tex>:
          the predicted probability minus the target. The true class gets pushed up by <Tex>{String.raw`1-p_y`}</Tex>, every other class is pushed down by its own probability, and the
          components sum to zero. No vanishing, no saturation.
        </Callout>
        <QuickCheck
          question="The true class has p = 0.25 under a 4-class softmax at T = 1. What is the gradient of the loss with respect to the true class's logit?"
          options={["+0.25", "-0.75", "-0.25", "-log(0.25)"]}
          answer={1}
          explanation="The gradient is p - y = 0.25 - 1 = -0.75. The negative sign means gradient descent increases that logit."
        />
      </Section>

      <Section id="likelihood" title="Why cross-entropy: likelihood and KL" eyebrow="Core">
        <p>
          Minimizing cross-entropy is maximum likelihood. For one example the model assigns likelihood <Tex>{String.raw`p_y`}</Tex> to the observed label; the negative log of that,
          averaged over the data, is the loss. Equivalently, cross-entropy against a one-hot target equals the KL divergence from the target to the model, because the
          target&apos;s own entropy is zero:
        </p>
        <Formula tex={String.raw`H(y,p)=H(y)+D_{\mathrm{KL}}(y\,\|\,p)=0+D_{\mathrm{KL}}(y\,\|\,p)=-\log p_y`} />
        <p>
          <strong>Label smoothing</strong> replaces the one-hot target with <Tex>{String.raw`(1-\varepsilon)\,y+\varepsilon/K`}</Tex>, so the model is never rewarded for pushing logits to
          infinity. <strong>Focal loss</strong> multiplies each example by <Tex>{String.raw`(1-p_y)^{\gamma}`}</Tex>, down-weighting easy examples so rare, hard ones dominate (useful in heavy class imbalance).
        </p>
        <Callout kind="pitfall" title="Logits in, not probabilities">
          PyTorch&apos;s <code>nn.CrossEntropyLoss</code> expects raw logits and integer class indices; it applies log-softmax internally. Feeding it softmax outputs applies softmax twice, which
          squashes gradients and trains badly. The same goes for <code>BCEWithLogitsLoss</code> versus <code>BCELoss</code>.
        </Callout>
        <CodeBlock
          lang="python"
          title="Right and wrong in PyTorch"
          code={`import torch, torch.nn as nn

logits = model(x)                 # shape (batch, classes), raw scores
loss_fn = nn.CrossEntropyLoss(label_smoothing=0.1)
loss = loss_fn(logits, y)         # y: LongTensor of class indices

# WRONG: double softmax
# loss = loss_fn(logits.softmax(dim=1), y)

# Binary: use the fused, stable version
bce = nn.BCEWithLogitsLoss()(logits_1d, y_float)`}
        />
      </Section>

      <Section id="regression" title="MSE, MAE and Huber" eyebrow="Core">
        <p>
          For regression the choice is about what you want to be robust to. MSE assumes Gaussian noise and its fit is the conditional mean; one wild point can drag it far. MAE assumes Laplace noise, fits the
          conditional median, and ignores outlier magnitude, but its gradient has constant size and a kink at zero. Huber is quadratic for small errors and linear beyond <Tex>{String.raw`\delta`}</Tex>, giving smooth gradients near the optimum and robustness far from it.
        </p>
        <Formula
          tex={String.raw`L_{\delta}(r)=\begin{cases}\tfrac12 r^2 & |r|\le\delta\\ \delta\,(|r|-\tfrac12\delta) & |r|>\delta\end{cases}`}
        />
        <RegressionLosses />
        <QuickCheck
          question="Your target has occasional huge measurement errors that should not dominate training. Which loss is the best default?"
          options={["MSE", "Huber (or MAE)", "Cross-entropy", "MSE with a larger learning rate"]}
          answer={1}
          explanation="Huber and MAE grow only linearly in the residual, so a few extreme points cannot dominate the gradient the way squared error lets them."
        />
      </Section>

      <Section id="vanishing" title="Why not MSE for classification?" eyebrow="Advanced">
        <p>
          Put MSE on a sigmoid output and the chain rule gives <Tex>{String.raw`(p-y)\,p(1-p)`}</Tex>. When the model is confidently wrong, <Tex>{String.raw`p(1-p)\approx 0`}</Tex>, so the gradient vanishes and
          learning stalls exactly when it is most needed. Cross-entropy&apos;s log cancels the sigmoid&apos;s derivative and leaves <Tex>{String.raw`p-y`}</Tex>. It is also the likelihood of a Bernoulli (or categorical) model, which is the right noise model for labels.
        </p>
        <SigmoidLosses />
      </Section>

      <Section id="stability" title="Numerical stability" eyebrow="Advanced">
        <p>
          Softmax is shift-invariant, so frameworks subtract the max logit first. For the loss they never form <Tex>{String.raw`p`}</Tex> at all: they compute <Tex>{String.raw`\log\sum_j e^{z_j}-z_y`}</Tex> with the
          log-sum-exp trick, which stays finite even when <Tex>{String.raw`p_y`}</Tex> would underflow to zero.
        </p>
        <StableSoftmax />
      </Section>

      <Section id="choose" title="Choosing a loss" eyebrow="Reference">
        <CompareTable
          head={["Task", "Output layer", "Loss", "Notes"]}
          rows={[
            ["Regression", "Linear", "MSE", "Conditional mean; sensitive to outliers"],
            ["Robust regression", "Linear", "MAE / Huber", "Median-like; Huber smooth at 0"],
            ["Binary classification", "1 logit", "BCEWithLogits", "Sigmoid fused inside the loss"],
            ["Multi-class (one label)", "K logits", "CrossEntropyLoss", "Softmax fused; targets are indices"],
            ["Multi-label", "K logits", "BCEWithLogits per class", "Independent sigmoids, not softmax"],
            ["Imbalanced classes", "Logits", "Weighted CE / focal", "Down-weight easy examples"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Softmax + CE gradient", body: "dL/dz = p - y. Simple, never saturates when wrong." },
            { title: "CE is likelihood", body: "-log p_true; equals KL(one-hot || p). Minimizing it is maximum likelihood." },
            { title: "Pass logits", body: "CrossEntropyLoss and BCEWithLogitsLoss include the softmax/sigmoid; do not apply it twice." },
            { title: "Robust regression", body: "MSE fits the mean, MAE the median, Huber blends them with delta." },
            { title: "Stability", body: "Subtract the max / use log-sum-exp so exp never overflows or underflows." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "What is the gradient of softmax cross-entropy with respect to the logits?", a: "p - y: predicted probabilities minus the one-hot target. It sums to zero across classes." },
          { level: "Easy", q: "Why does PyTorch's CrossEntropyLoss want logits?", a: "It applies log-softmax internally using the log-sum-exp trick for stability. Passing probabilities applies softmax twice and weakens gradients." },
          { level: "Medium", q: "Why is MSE a poor loss for classification with a sigmoid output?", a: "The gradient picks up a factor p(1-p), which vanishes when the model is confidently wrong, so it learns slowly. Cross-entropy cancels that factor and also matches the Bernoulli likelihood." },
          { level: "Medium", q: "When would you choose Huber over MSE?", a: "When targets contain outliers or heavy-tailed noise. Huber is quadratic near zero (smooth, efficient) and linear beyond delta, so large residuals cannot dominate the gradient." },
          { level: "Medium", q: "What does temperature do to softmax?", a: "Dividing logits by T: T > 1 flattens the distribution (higher entropy), T < 1 sharpens it, and T -> 0 approaches argmax. It does not change the ranking." },
          { level: "Hard", q: "Explain label smoothing and why it helps.", a: "Targets become (1-eps) on the true class and eps/K spread over all classes. The optimum logit gap becomes finite, which curbs overconfidence, improves calibration and acts as a regularizer." },
        ]}
      />
    </>
  );
}
