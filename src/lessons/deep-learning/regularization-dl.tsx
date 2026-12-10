import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AugmentationLab, DropoutNetwork, OverfitLab, WeightDecayLab } from "./widgets/regularization-dl";

export default function RegularizationDL() {
  return (
    <>
      <Lead>
        <p>
          Modern networks have far more parameters than training examples, so they can memorize the training set outright, noise included. Interviewers
          probe whether you can <em>see</em> that happening in learning curves and whether you know the standard fixes precisely: what dropout does at
          training versus inference time, why weight decay is not quite the same as L2 in Adam, how early stopping decides when to quit, and which data
          augmentations are safe. You&apos;ll watch a network overfit live and then stop it four different ways.
        </p>
      </Lead>

      <Section id="overfitting" title="Watch a network memorize noise" eyebrow="Basics">
        <p>
          A one-hidden-layer network with 40 tanh units has 121 parameters. Give it 14 noisy points and it has enough freedom to pass through every one
          of them. <strong>Training loss</strong> measures how well it fits the points it sees; <strong>validation loss</strong> on held-out data
          measures what we actually care about. The difference between them is the <strong>generalization gap</strong>.
        </p>
        <OverfitLab />
        <p>
          The run follows a pattern you will see in almost every real training job. Early on, both curves fall: the network picks up the broad sine
          shape. Around epoch 200 the validation curve bottoms out near the noise floor. After that, every further drop in training loss comes from
          bending the curve toward individual noisy points, which makes it <em>worse</em> on new data.
        </p>
        <Callout kind="intuition">
          <p>
            Networks trained by gradient descent tend to fit smooth, large-scale structure first and fine, high-frequency wiggles later. That ordering is
            what makes early stopping work: there is a window where the signal has been learned but the noise hasn&apos;t yet.
          </p>
        </Callout>
        <QuickCheck
          question="Training loss is 0.01 and still falling; validation loss bottomed at epoch 230 and has risen ever since. Which of these is NOT a sensible response?"
          options={[
            "Train for more epochs so the model fully converges",
            "Restore the checkpoint with the lowest validation loss",
            "Add weight decay or dropout and retrain",
            "Collect more data or add data augmentation",
          ]}
          answer={0}
          explanation={
            <>
              More epochs only push the model further into memorizing noise: training loss can go to zero while validation loss keeps climbing. The
              other three either roll back to the best point on the curve or reduce the model&apos;s effective capacity relative to the data.
            </>
          }
        />
      </Section>

      <Section id="early-stopping" title="Early stopping: quit while you're ahead" eyebrow="Core">
        <p>
          Early stopping treats the number of training epochs as a hyperparameter and tunes it on the validation set while training runs. Because
          validation loss is noisy, we don&apos;t stop at the first uptick; we wait a fixed number of epochs called the <strong>patience</strong>.
        </p>
        <StepsList
          items={[
            { title: "Evaluate on validation data after every epoch", body: "With the model in eval mode, so dropout is off." },
            { title: "If the loss improved (by more than a small min_delta)", body: "Save a checkpoint of the weights and reset the counter to 0." },
            { title: "Otherwise increment the counter", body: "If it reaches the patience, stop training." },
            { title: "Restore the best checkpoint", body: "The final weights are the ones from the best epoch, not the last one." },
          ]}
        />
        <p>
          Go back to the lab and drag the patience slider after a run. The red line is where training would have stopped and the shaded region is the
          compute you would have saved. Too little patience risks stopping on a random blip (try it with dropout on, where the curve is noisier); too
          much just wastes epochs, since you restore the best checkpoint anyway.
        </p>
        <Formula
          label="Early stopping behaves like L2 regularization"
          tex={String.raw`\lambda \;\approx\; \frac{1}{\eta\,\tau}`}
          where={[
            [String.raw`\eta`, "learning rate"],
            [String.raw`\tau`, "number of training steps"],
            [String.raw`\lambda`, "an equivalent L2 penalty strength"],
          ]}
        >
          For a quadratic loss and gradient descent started near zero, stopping after τ steps lands close to the solution with an L2 penalty λ ≈ 1/(ητ)
          (Goodfellow et al., Deep Learning §7.8). Training longer is like weakening the penalty: early stopping limits how far the weights can travel
          from their small initial values.
        </Formula>
        <Callout kind="pitfall">
          <p>
            Never early-stop on the test set. The stopping epoch is a hyperparameter chosen by looking at the data you stop on, so that data no longer
            gives an unbiased estimate. Use a separate validation split (or a fold of the training data) and touch the test set once at the end.
          </p>
        </Callout>
      </Section>

      <Section id="dropout" title="Dropout: train an ensemble of thinned networks" eyebrow="Core">
        <p>
          During training, dropout sets each unit&apos;s output to zero with probability <Tex>p</Tex>, independently for every example and every step.
          No unit can rely on any particular partner being present, so features have to be useful on their own (less <em>co-adaptation</em>). Each step
          trains a different random sub-network, and all of them share the same weights: with <Tex>n</Tex> droppable units there are{" "}
          <Tex>{String.raw`2^n`}</Tex> of them. Using the full network at test time approximately averages this huge ensemble.
        </p>
        <Formula
          label="Inverted dropout (what PyTorch and TensorFlow do)"
          tex={String.raw`\tilde h_j = \frac{m_j\, h_j}{1-p},\quad m_j \sim \text{Bernoulli}(1-p) \qquad\Rightarrow\qquad \mathbb E[\tilde h_j] = \frac{(1-p)\,h_j}{1-p} = h_j`}
          where={[
            [String.raw`h_j`, "the unit's activation"],
            [String.raw`m_j`, "1 = keep (prob. 1 − p), 0 = drop"],
            [String.raw`p`, "drop probability"],
            [String.raw`\tilde h_j`, "what the next layer receives in training"],
          ]}
        >
          In words: survivors are scaled up by 1/(1−p) so the <em>expected</em> input to the next layer is unchanged. At inference nothing is dropped
          and nothing is scaled; the layer is simply the identity.
        </Formula>
        <DropoutNetwork />
        <p>
          The original paper used &quot;classic&quot; dropout instead: no scaling during training, then multiply the weights by <Tex>1-p</Tex> at test time.
          Both match expectations; the inverted form keeps inference code untouched, which is why every framework uses it.
        </p>
        <QuickCheck
          question="A model was trained with nn.Dropout(p=0.2) in PyTorch. What do you need to do to its weights before serving it?"
          options={["Multiply them by 0.8", "Divide them by 0.8", "Nothing: just call model.eval()", "Keep dropout on and average 5 forward passes"]}
          answer={2}
          explanation={
            <>
              PyTorch uses inverted dropout: survivors were already scaled by 1/0.8 during training, so the expected activations at train and test time
              match. <code>model.eval()</code> turns dropout into the identity. (Averaging several passes with dropout left on is a real technique, Monte
              Carlo dropout, but for uncertainty estimates, not something required.)
            </>
          }
        />
        <Callout kind="tip">
          <p>
            Typical rates: 0.5 on large fully connected layers (the original AlexNet setting), 0.1 for attention and residual dropout in transformers,
            rarely any in convolutional layers, where batch norm and augmentation do most of the regularizing. Forgetting <code>model.eval()</code> is
            the classic bug: predictions become random and slightly worse, and batch norm keeps using batch statistics.
          </p>
        </Callout>
      </Section>

      <Section id="weight-decay" title="Weight decay: a constant pull toward zero" eyebrow="Core">
        <p>
          L2 regularization adds the squared size of the weights to the loss. Its gradient is just <Tex>\lambda w</Tex>, so every update shrinks each
          weight by a constant factor before applying the data gradient. That multiplicative shrink is why it&apos;s called <strong>weight decay</strong>.
        </p>
        <Formula
          label="L2 penalty and the resulting update"
          tex={String.raw`\tilde L(w) = L(w) + \frac{\lambda}{2}\lVert w\rVert^2 \qquad\Rightarrow\qquad w \leftarrow (1-\eta\lambda)\,w \;-\; \eta\,\nabla L(w)`}
          where={[
            [String.raw`\lambda`, "regularization strength"],
            [String.raw`\eta`, "learning rate"],
            [String.raw`1-\eta\lambda`, "shrink factor applied every step"],
          ]}
        />
        <WeightDecayLab />
        <p>
          The lab shows the precise effect. Near the optimum the loss is approximately quadratic, and along a direction with curvature <Tex>a</Tex> the
          penalized optimum is a shrunken copy of the unpenalized one:
        </p>
        <Formula
          label="How much each direction is shrunk"
          tex={String.raw`\tilde w_i = \frac{a_i}{a_i+\lambda}\,w_i^{*}\quad(\text{L2}),\qquad \tilde w_i = \operatorname{sign}(w_i^{*})\,\max\!\Big(|w_i^{*}| - \frac{\lambda}{a_i},\,0\Big)\quad(\text{L1})`}
          where={[
            [String.raw`a_i`, "curvature of the loss along direction i (Hessian eigenvalue)"],
            [String.raw`w_i^{*}`, "unregularized optimum"],
          ]}
        >
          If the data cares about a direction (<Tex>{String.raw`a_i \gg \lambda`}</Tex>) the weight barely moves. If it doesn&apos;t (
          <Tex>{String.raw`a_i \ll \lambda`}</Tex>) the weight is squashed toward zero. L2 shrinks proportionally and never reaches exactly zero; L1
          subtracts a constant and snaps small weights to exactly zero, which is why lasso produces sparse models.
        </Formula>
        <CompareTable
          head={["", "L2 / weight decay", "L1"]}
          rows={[
            ["Penalty", "λ/2 · Σ w²", "λ · Σ |w|"],
            ["Effect per step", "Multiply w by (1 − ηλ)", "Move w toward 0 by ηλ (soft-threshold)"],
            ["Result", "Many small weights, none exactly zero", "Sparse: many exact zeros"],
            ["Bayesian view", "Gaussian prior on weights", "Laplace prior on weights"],
            ["Deep learning use", "Default (AdamW, SGD weight_decay)", "Rare; pruning and sparsity research"],
          ]}
        />
        <Callout kind="tip" title="L2 regularization ≠ weight decay in Adam">
          <p>
            For plain SGD the two are identical. In Adam, a <Tex>\lambda w</Tex> term added to the gradient gets divided by{" "}
            <Tex>{String.raw`\sqrt{\hat v}`}</Tex> like everything else, so weights with large gradient history are barely decayed. AdamW (Loshchilov &amp;
            Hutter) <em>decouples</em> the decay: <Tex>{String.raw`w \leftarrow w - \eta\big(\hat m/(\sqrt{\hat v}+\epsilon) + \lambda w\big)`}</Tex>. It
            regularizes more uniformly and is the default for transformers. Exclude biases and normalization parameters from decay.
          </p>
        </Callout>
      </Section>

      <Section id="augmentation" title="Data augmentation: more data for free" eyebrow="In practice">
        <p>
          The most reliable cure for overfitting is more data. Augmentation manufactures it by applying random transformations that should not change
          the label, so the network learns the invariances you already know: a cat shifted three pixels is still a cat. Unlike the other techniques it
          injects <em>knowledge</em>, not just a preference for simplicity. The catch is the word &quot;should&quot;.
        </p>
        <AugmentationLab />
        <CodeBlock
          title="Typical image augmentation pipeline (torchvision)"
          code={`from torchvision import transforms as T

train_tf = T.Compose([
    T.RandomResizedCrop(224, scale=(0.6, 1.0)),  # random crop + rescale
    T.RandomHorizontalFlip(p=0.5),               # fine for photos, wrong for digits/text
    T.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),
    T.ToTensor(),
    T.RandomErasing(p=0.25),                     # cutout-style occlusion
])
val_tf = T.Compose([T.Resize(256), T.CenterCrop(224), T.ToTensor()])  # no randomness at eval`}
          highlightLines={[5]}
        />
        <p>
          Beyond geometric and color transforms: <strong>Mixup</strong> trains on convex blends of two images and their labels, <strong>CutMix</strong>{" "}
          pastes a patch of one image into another and mixes labels by area, <strong>label smoothing</strong> softens one-hot targets, and for text and
          audio there are back-translation, token masking and SpecAugment. Augment only the training data; validation and test inputs stay untouched
          (except for deliberate test-time augmentation, where you average predictions over a few transformed copies).
        </p>
      </Section>

      <Section id="recipe" title="A practical recipe" eyebrow="In practice">
        <StepsList
          items={[
            { title: "First make it overfit", body: "Check the model can drive training loss near zero on a small subset. If it can't, you have a bug or too little capacity, not an overfitting problem." },
            { title: "Add augmentation and weight decay", body: "Cheap, almost always helpful. AdamW with weight_decay around 0.01–0.1 is a common starting point." },
            { title: "Add dropout where the parameters are", body: "Large dense layers, attention and residual paths. Tune p on validation loss." },
            { title: "Early-stop with checkpointing", body: "Monitor validation loss every epoch, keep the best weights, use patience to ride out noise." },
            { title: "Read the curves", body: "Both losses high: underfitting, reduce regularization or grow the model. Big gap: overfitting, regularize or get data." },
          ]}
        />
        <CodeBlock
          title="Dropout, decoupled weight decay and early stopping in PyTorch"
          code={`import copy, torch
from torch import nn

model = nn.Sequential(
    nn.Linear(784, 512), nn.ReLU(), nn.Dropout(p=0.3),
    nn.Linear(512, 512), nn.ReLU(), nn.Dropout(p=0.3),
    nn.Linear(512, 10),
)
# Decay weight matrices only; biases (and norm params) get no decay.
decay    = [p for p in model.parameters() if p.ndim > 1]
no_decay = [p for p in model.parameters() if p.ndim <= 1]
opt = torch.optim.AdamW([{"params": decay, "weight_decay": 0.05},
                         {"params": no_decay, "weight_decay": 0.0}], lr=3e-4)

best, best_state, bad, patience = float("inf"), None, 0, 10
for epoch in range(200):
    model.train()                                  # dropout ON
    for x, y in train_loader:
        opt.zero_grad()
        loss_fn(model(x), y).backward()
        opt.step()

    model.eval()                                   # dropout OFF
    with torch.no_grad():
        val = sum(loss_fn(model(x), y).item() for x, y in val_loader) / len(val_loader)

    if val < best - 1e-4:                          # improved by more than min_delta
        best, bad = val, 0
        best_state = copy.deepcopy(model.state_dict())
    else:
        bad += 1
        if bad >= patience:
            break

model.load_state_dict(best_state)                  # restore the best checkpoint`}
          highlightLines={[12, 17, 23, 35]}
        />
        <CodeBlock
          title="Inverted dropout from scratch"
          code={`import numpy as np

def dropout(h, p, training, rng=np.random.default_rng()):
    if not training or p == 0:
        return h                                    # identity at inference
    mask = rng.random(h.shape) >= p                 # keep with probability 1 - p
    return h * mask / (1 - p)                       # rescale survivors`}
        />
        <SubHeading>Reading learning curves</SubHeading>
        <CompareTable
          head={["What you see", "Likely cause", "What to do"]}
          rows={[
            ["Train high, val high, close together", "Underfitting", "Bigger model, train longer, less regularization, better features"],
            ["Train low, val much higher and rising", "Overfitting", "Augment, weight decay, dropout, early stopping, more data"],
            ["Val loss below train loss", "Dropout/augmentation make training harder; train loss is averaged over an epoch while the model improves", "Usually fine; compare both in eval mode to be sure"],
            ["Val loss jumps around", "Small validation set or high learning rate", "Larger val set, more patience, lower LR"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Diagnose with two curves", body: "Training loss measures fit, validation loss measures generalization. A widening gap is overfitting." },
            { title: "Early stopping", body: "Evaluate every epoch, checkpoint the best, stop after a patience of N epochs without improvement, restore the best weights. ≈ L2 with λ ≈ 1/(ητ)." },
            { title: "Dropout", body: "Zero each unit with prob. p in training and scale survivors by 1/(1−p). Identity at inference. Approximates an ensemble of 2ⁿ thinned nets." },
            { title: "Weight decay", body: "w ← (1−ηλ)w − η∇L. Shrinks directions the data doesn't constrain: w̃ = a/(a+λ)·w*. Use AdamW, not L2-in-Adam." },
            { title: "Augmentation", body: "Random label-preserving transforms. The most powerful regularizer when it's valid; flips break digits, text and direction labels." },
            { title: "model.train() / model.eval()", body: "Toggles dropout and batch-norm behavior. Forgetting eval() gives noisy, worse predictions." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is dropout and why does it reduce overfitting?",
            a: (
              <p>
                During training each unit is zeroed with probability p, independently per example and step, and survivors are scaled by 1/(1−p). Units
                can&apos;t rely on specific partners, so they learn features that are useful on their own (less co-adaptation). Every step trains a
                different thinned sub-network with shared weights, and the full network at test time approximates averaging that exponentially large
                ensemble. It also injects noise, which acts like a data-dependent penalty on weights.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What exactly changes when you call model.eval() in PyTorch?",
            a: (
              <p>
                Layers check <code>self.training</code>: dropout becomes the identity, and batch norm normalizes with its running mean and variance instead
                of the current batch&apos;s statistics (and stops updating them). It does <em>not</em> disable gradient tracking; wrap inference in{" "}
                <code>torch.no_grad()</code> or <code>torch.inference_mode()</code> for that.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Explain inverted dropout. Why scale during training rather than at test time?",
            a: (
              <p>
                A unit kept with probability 1−p has expected output (1−p)h. Scaling survivors by 1/(1−p) during training restores the expectation to h,
                so at inference the layer can be a no-op. The classic alternative leaves training unscaled and multiplies weights by (1−p) at test
                time. They are equivalent in expectation, but inverted dropout keeps the serving path free of dropout-specific code and lets you change p
                between runs without touching inference.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is weight decay the same as L2 regularization? Why does AdamW exist?",
            a: (
              <p>
                For vanilla SGD, yes: the gradient of (λ/2)‖w‖² is λw, so the update is w ← (1−ηλ)w − η∇L. In Adam, an L2 term added to the gradient is
                divided by √v̂, so parameters with large historical gradients get almost no decay and the regularization becomes uneven. AdamW applies
                the decay directly to the weights, outside the adaptive scaling: w ← w − η(m̂/(√v̂+ε) + λw). This generalizes better and makes λ and the
                learning rate easier to tune independently.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you set up early stopping, and what does patience trade off?",
            a: (
              <p>
                Evaluate validation loss (or the target metric) each epoch in eval mode; whenever it improves by more than min_delta, save a checkpoint
                and reset a counter; otherwise increment it; stop when the counter hits the patience; finally restore the best checkpoint. Small
                patience saves compute but can stop on a noisy blip before the real minimum; large patience is safer but wastes epochs. Because you
                restore the best weights, overshooting costs only time.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Your validation loss is lower than your training loss. Is something wrong?",
            a: (
              <p>
                Not necessarily. Common benign reasons: dropout and augmentation are active when training loss is computed but not for validation; the
                training loss is an average over the epoch while the model was still improving, whereas validation is measured at the end; and the
                validation set may simply be easier. Suspicious reasons: leakage between splits (duplicates, the same user or patient in both), or a
                validation set that isn&apos;t from the same distribution. Recompute training loss in eval mode at the end of the epoch to separate them.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Show why L2 regularization shrinks some directions much more than others.",
            a: (
              <p>
                Expand the loss around its optimum w*: L(w) ≈ L(w*) + ½(w−w*)ᵀH(w−w*). Adding (λ/2)‖w‖² and setting the gradient to zero gives
                w̃ = (H+λI)⁻¹Hw*. In the eigenbasis of H with eigenvalues aᵢ, each component becomes aᵢ/(aᵢ+λ)·wᵢ*. Directions of high curvature (the
                data strongly determines them) are almost untouched; flat directions, where the data is indifferent, are shrunk to near zero. That&apos;s
                exactly the orange-versus-blue split in the weight decay lab.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why is dropout used less in modern CNNs, and what plays its role instead?",
            a: (
              <p>
                Convolutional feature maps are spatially correlated, so dropping single activations removes little information (neighbors carry it);
                variants like SpatialDropout or DropBlock drop whole channels or regions instead. Batch norm adds its own noise and interacts badly with
                dropout (the variance seen at train and test time differs). In practice heavy data augmentation, weight decay, batch norm, label
                smoothing and stochastic depth (randomly skipping residual blocks) do the regularizing, with dropout kept mainly before the final
                classifier and in transformers.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
