import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AugmentationLab, DropoutNetwork, OverfitLab, WeightDecayLab } from "./widgets/regularization-dl";

/** Training error keeps falling; validation error falls, then rises. The lowest point is the copy to keep. */
function TwoCurvesPicture() {
  return (
    <svg
      viewBox="0 0 260 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Two curves over training time. Training error keeps falling. Validation error falls, then rises. Its lowest point is marked: keep this copy."
    >
      <line x1={20} y1={146} x2={248} y2={146} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={20} y1={146} x2={20} y2={12} stroke="#a1a1aa" strokeWidth={1.5} />
      <path d="M28,24 C60,90 110,122 240,134" fill="none" stroke="#4f46e5" strokeWidth={2.5} />
      <path d="M28,18 C60,82 96,98 130,98 C170,98 205,76 240,50" fill="none" stroke="#ea580c" strokeWidth={2.5} />
      <line x1={130} y1={98} x2={130} y2={146} stroke="#71717a" strokeWidth={1} strokeDasharray="3 3" />
      <circle cx={130} cy={98} r={5} fill="#18181b" />
      <text x={130} y={86} fontSize={11} textAnchor="middle" fill="#18181b">
        keep this copy
      </text>
      <text x={244} y={42} fontSize={10} textAnchor="end" fill="#c2410c">
        validation error
      </text>
      <text x={244} y={125} fontSize={10} textAnchor="end" fill="#4338ca">
        training error
      </text>
      <text x={248} y={162} fontSize={10} textAnchor="end" fill="#52525b">
        training time →
      </text>
    </svg>
  );
}

export default function RegularizationDL() {
  return (
    <>
      <Lead>
        <p>
          A football team has one star who does everything. The others mostly watch. One day the star is ill, and the team loses. A good coach makes a
          random part of the team sit out in every practice, so that everybody learns to help. Can we do the same to a neural network?
        </p>
        <p>
          Yes. A network can lean on a few of its parts, or learn its examples by heart, mistakes included. Then it does badly on new data.{" "}
          <strong>Regularization</strong> means any change to training that fights this. You will meet four: dropout, early stopping, weight decay and
          data augmentation.
        </p>
      </Lead>

      <BigIdea
        hook="Do not let the network get too comfortable: hide parts of it, stop it in time, keep its numbers small and vary its examples."
        because="A network is judged on data it has never seen. Memorizing the training examples does not help there."
      >
        <TwoCurvesPicture />
      </BigIdea>

      <Section id="by-hand" title="Four players, then seven rounds of practice" eyebrow="Start here">
        <p>
          A network is built in <strong>layers</strong> of small parts. Each part, called a <strong>unit</strong>, sends a number to the next layer.
          Here one layer of four units sends <strong>4, 2, 6, 8</strong>. The next layer adds them up and gets 20.
        </p>
        <p>
          Now the coach steps in. For each unit we flip a coin: keep it or drop it (send 0). Today the flips are keep, drop, keep, drop. Then we{" "}
          <strong>double</strong> every number that we kept.
        </p>
        <CompareTable
          head={["Unit", "1", "2", "3", "4", "Total"]}
          rows={[
            ["Sends", "4", "2", "6", "8", "20"],
            ["Coin", "keep", "drop", "keep", "drop", ""],
            ["In practice", "8", "0", "12", "0", "20"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Why do we double the kept numbers?"
          options={[
            "So that the kept units learn twice as fast",
            "So that the total is the usual size, on average",
            "So that the total is exactly 20 on every flip",
            "To make up for the two units that are lost forever",
          ]}
          answer={1}
          explanation="There are 16 possible results for four coins. With doubling, the totals run from 0 to 40, and their average is 20: the total without dropout. Without doubling the average would be 10. Today's total is exactly 20 by luck: only 2 of the 16 results give 20."
        />
        <p>
          So the next layer sees numbers of the usual size, both in practice and on match day. On match day everyone plays: 4, 2, 6, 8, and nothing is
          doubled.
        </p>

        <SubHeading>Second case: when should practice stop?</SubHeading>
        <p>
          We split our examples into two piles. The network learns from the first pile. The second pile, the check pile, is only for checking it along the way. One pass
          through the first pile is called an <strong>epoch</strong>. After each epoch we measure the error (how wrong it is) on both piles.
        </p>
        <CompareTable
          head={["Epoch", "Train error", "Check error", "Waiting count"]}
          rows={[
            ["1", "60", "65 (best)", "0"],
            ["2", "45", "50 (best)", "0"],
            ["3", "34", "41 (best)", "0"],
            ["4", "26", "43", "1"],
            ["5", "20", "38 (best)", "0"],
            ["6", "15", "42", "1"],
            ["7", "11", "45", "2: stop"],
          ]}
          caption="Waiting count = epochs since the last best."
        />
        <p>
          Training error keeps falling. The check-pile error falls, then rises. Our rule: save a copy at every new best, and stop after{" "}
          <strong>2</strong> epochs in a row without one. So we stop after epoch 7 and go back to the copy from <strong>epoch 5</strong>. Had we
          stopped at the first rise (epoch 4), we would have missed it.
        </p>

        <SubHeading>Three smaller tricks</SubHeading>
        <ul>
          <li>
            The numbers inside a network that training adjusts are called <strong>weights</strong>. Before an update, multiply each by 0.95: a weight
            of 2 becomes 1.9.
          </li>
          <li>Show the network a mirrored or slightly shifted copy of a cat photo. It is still a cat.</li>
          <li>With 4 classes, ask for 0.925 on the right one and 0.025 on each other one, instead of 1 and 0.</li>
        </ul>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Learning the training examples by heart, so that new data goes badly", "overfitting", ""],
            ["Dropping units at random during training", "dropout", ""],
            ["The chance of dropping a unit (here 0.5)", "drop probability", "p"],
            ["The chance of keeping a unit (here 0.5)", "keep probability", "1 − p"],
            ["Doubling the kept numbers (dividing by 0.5)", "inverted dropout", "1/(1 − p)"],
            ["Practice, with coin flips", "train mode", ""],
            ["Match day, everyone plays", "eval (evaluation) mode", ""],
            ["The check pile used during training", "validation set", ""],
            ["How many epochs we wait (here 2)", "patience", ""],
            ["Shrinking every weight a little at each update", "weight decay", "λ sets its strength"],
            ["Changed copies of training examples", "data augmentation", ""],
            ["Softer targets such as 0.925 instead of 1", "label smoothing", "ε = 0.1"],
          ]}
        />
      </Section>

      <Section id="overfitting" title="Watch a network memorize noise" eyebrow="Basics">
        <p>
          Imagine a student who learns last year&apos;s answer sheet by heart, typing mistakes and all. A network can do that too. Real data contains{" "}
          <strong>noise</strong>: random errors that will not repeat next time.
        </p>
        <p>
          The network&apos;s score on the data it learns from is the <strong>training loss</strong>. Loss is another word for error: lower is better.
          Its score on the validation set is the <strong>validation loss</strong>, and it tells you about new data. The difference between the two is the{" "}
          <strong>generalization gap</strong>.
        </p>
        <p>
          The network below has 121 adjustable numbers (<strong>parameters</strong>) and only 14 noisy points. That is enough freedom to bend through
          them. Press <strong>Train</strong> and watch the two loss curves.
        </p>
        <OverfitLab />
        <p>
          At first both curves fall: the network finds the broad wave shape. The validation loss is lowest around epoch 250. After that, the training
          loss still falls because the curve bends toward single noisy points. That makes it <em>worse</em> on new data.
        </p>
        <Callout kind="intuition">
          <p>
            Networks usually learn the broad shape first and the small wiggles later. So there is a window where the real pattern is learned and the
            noise is not yet. Stopping early aims for that window.
          </p>
        </Callout>
        <QuickCheck
          question="Training loss is 0.01 and still falling. Validation loss was lowest at epoch 230 and has risen ever since. Which response is NOT sensible?"
          options={[
            "Train for more epochs until the model fully settles",
            "Go back to the saved copy with the lowest validation loss",
            "Add weight decay or dropout and train again",
            "Collect more data or add data augmentation",
          ]}
          answer={0}
          explanation="More epochs only push the model further into the noise. The other three either go back to the best point, or make memorizing harder."
        />
      </Section>

      <Section id="early-stopping" title="Early stopping: quit while you're ahead" eyebrow="Core">
        <p>
          Take a cake out of the oven when it is ready, not when the timer is longest. <strong>Early stopping</strong> does this for training. The
          number of epochs is a setting that you choose yourself (a <strong>hyperparameter</strong>), and the validation set chooses it for you while
          you train.
        </p>
        <p>
          Validation loss jumps up and down by chance, so we do not stop at the first rise. We wait for <strong>patience</strong> epochs, as in the
          table above.
        </p>
        <StepsList
          items={[
            { title: "After every epoch, measure the validation loss", body: "Use eval mode, so dropout is off." },
            {
              title: "New best? Save a copy and reset the count to 0",
              body: "The saved copy is called a checkpoint. Often a gain must be bigger than a tiny amount (min_delta) to count.",
            },
            { title: "No new best? Add 1 to the count", body: "When the count reaches the patience, stop." },
            { title: "Load the best checkpoint", body: "You keep the weights from the best epoch, not from the last one." },
          ]}
        />
        <p>
          In the figure above, train for a while and then move the patience slider. The red line shows where training would stop. With patience 10 it
          stops at epoch 20, fooled by an early bump. A very large patience wastes time, but you still keep the best copy.
        </p>
        <p>
          Stopping early also keeps the weights small. They start near 0 and have had less time to grow. That is close to what a penalty on large
          weights does (called <strong>L2</strong>, see weight decay below).
        </p>
        <Formula
          label="Early stopping behaves like L2 regularization"
          tex={String.raw`\lambda \;\approx\; \frac{1}{\eta\,\tau}`}
          where={[
            [String.raw`\eta`, "“eta”, the learning rate: how big each training step is"],
            [String.raw`\tau`, "“tau”, the number of training steps"],
            [String.raw`\lambda`, "“lambda”, the strength of an L2 penalty with about the same effect"],
          ]}
        >
          <strong>In words:</strong> training longer is like a weaker penalty. With η = 0.1 and τ = 100 steps, λ is about 1 ÷ (0.1 × 100) = 0.1.
        </Formula>
        <Callout kind="note" title="Going deeper: when this holds">
          <p>
            It is an approximation for a bowl-shaped (quadratic) loss, plain gradient descent started near zero, small ηa and small a/λ, where a is how
            steep the bowl is in a direction (Goodfellow et al., <em>Deep Learning</em>, §7.8). For a real deep network it is a helpful picture, not an
            exact law.
          </p>
        </Callout>
        <Trap
          title="“I can pick the stopping epoch with the test set”"
          wrong="Stop at the epoch with the lowest test loss, then report that test loss."
          right="Stop using a validation set (or a part cut from the training data). Use the test set once, at the very end."
          why="You chose the epoch because it looked good on those rows, so their score is now too hopeful."
        />
      </Section>

      <Section id="dropout" title="Dropout: a different smaller team every step" eyebrow="Core">
        <p>
          This is the coach&apos;s rule. During training, <strong>dropout</strong> sets each unit&apos;s output to 0 with probability p. The coins are
          flipped again for every example and every step.
        </p>
        <p>
          So no unit can count on a particular partner being there. Each has to be useful on its own. The proper words are less{" "}
          <em>co-adaptation</em> (units depending on each other).
        </p>
        <p>
          Each set of flips gives a smaller network, and all of them share the same weights. With n units that can be dropped, there are 2ⁿ of them:
          our 4 units give 16. Using the whole network at the end is roughly like averaging all of them. A group of models that vote together is called
          an <strong>ensemble</strong>.
        </p>
        <Formula
          label="Inverted dropout (what PyTorch and TensorFlow do)"
          tex={String.raw`\tilde h_j = \frac{m_j\, h_j}{1-p},\quad m_j \sim \text{Bernoulli}(1-p) \qquad\Rightarrow\qquad \mathbb E[\tilde h_j] = h_j`}
          where={[
            [String.raw`h_j`, "the number unit j sends (its activation)"],
            [String.raw`m_j`, "the coin: 1 = keep, 0 = drop"],
            [String.raw`\text{Bernoulli}(1-p)`, "a coin that shows 1 with probability 1 − p"],
            [String.raw`p`, "drop probability"],
            [String.raw`\tilde h_j`, "what the next layer receives in training"],
            [String.raw`\mathbb E[\cdot]`, "the average over all coin results"],
          ]}
        >
          <strong>In words:</strong> flip a coin, then divide the kept number by the keep probability. With p = 0.5, the unit that sends 6 passes on 12
          or 0, which averages 6. In eval mode nothing is dropped and nothing is scaled: the layer passes numbers through unchanged.
        </Formula>
        <p>
          Below, press <strong>Training step</strong> a few times, then <strong>Run 1000 steps</strong>. Watch whether the average of one unit&apos;s
          input matches the value in eval mode. Then switch off the rescaling.
        </p>
        <DropoutNetwork />
        <QuickCheck
          question="A model was trained with nn.Dropout(p=0.2) in PyTorch. What must you do to its weights before using it?"
          options={["Multiply them by 0.8", "Divide them by 0.8", "Nothing: call model.eval()", "Keep dropout on and average 5 runs"]}
          answer={2}
          explanation={
            <>
              PyTorch uses inverted dropout. The kept numbers were already divided by 0.8 during training. <code>model.eval()</code> switches dropout
              off. (Averaging several runs with dropout left on is a real method, Monte Carlo dropout. It estimates how unsure the model is, and is not
              required.)
            </>
          }
        />
        <CodeBlock
          title="Inverted dropout from scratch, on our four numbers"
          code={`import numpy as np

def dropout(h, p, training, rng=np.random.default_rng(0)):
    if not training or p == 0:
        return h                                    # identity at inference
    mask = rng.random(h.shape) >= p                 # keep with probability 1 - p
    return h * mask / (1 - p)                       # rescale survivors

h = np.array([4.0, 2.0, 6.0, 8.0])
mask = np.array([1, 0, 1, 0])                       # keep, drop, keep, drop
print(h * mask / 0.5, (h * mask / 0.5).sum())       # today's flips
print(dropout(h, 0.5, training=False).sum())        # eval mode
many = [dropout(h, 0.5, training=True).sum() for _ in range(100_000)]
print(round(float(np.mean(many)), 1))               # average over many steps`}
          output={"[ 8.  0. 12.  0.] 20.0\n20.0\n20.0"}
        />
        <Trap
          title="“the model is trained, so dropout takes care of itself”"
          wrong="Run predictions right after training, still in train mode: the same input gives a different answer each time."
          right="Call model.eval() before validating or predicting, and model.train() before training again."
          why="In train mode dropout keeps flipping coins, and batch norm (a layer that rescales using averages) uses the averages of the current batch (the examples in one step)."
        />
        <Callout kind="note" title="Going deeper: the original version and typical rates">
          <p>
            The original paper did not scale during training. It multiplied the weights by the keep probability 1 − p at test time instead. Both give
            the same average. Every major framework uses the inverted form, because prediction code then needs no change.
          </p>
          <p>
            Typical p: 0.5 on large fully connected layers (as in AlexNet), about 0.1 in transformers (the networks behind chatbots), and rarely any in
            convolution layers (the image layers), where batch norm and augmentation do most of this work.
          </p>
        </Callout>
      </Section>

      <Section id="weight-decay" title="Weight decay: a constant pull toward zero" eyebrow="Core">
        <p>
          Think of a small rent that every weight has to pay. A weight that helps a lot can afford it. A weight that helps little fades away. Large
          weights let a curve swing sharply, so keeping them small keeps the curve calm.
        </p>
        <p>
          One way is to add the squared size of the weights to the loss. This is <strong>L2 regularization</strong>. In plain gradient descent (training by small
          steps downhill on the loss) it has
          the same effect as shrinking every weight a little at each step, so it is also called <strong>weight decay</strong>.
        </p>
        <Formula
          label="L2 penalty and the resulting update"
          tex={String.raw`\tilde L(w) = L(w) + \frac{\lambda}{2}\lVert w\rVert^2 \qquad\Rightarrow\qquad w \leftarrow (1-\eta\lambda)\,w \;-\; \eta\,\nabla L(w)`}
          where={[
            [String.raw`w`, "the weights"],
            [String.raw`L(w)`, "the loss on the data"],
            [String.raw`\lVert w\rVert^2`, "add up the squares of all weights"],
            [String.raw`\lambda`, "strength of the penalty"],
            [String.raw`\eta`, "learning rate"],
            [String.raw`\nabla L`, "the gradient: which way the loss rises fastest"],
          ]}
        >
          <strong>In words:</strong> first shrink, then take the usual step downhill. With η = 0.1 and λ = 0.5, the shrink factor is 1 − 0.05 = 0.95,
          so a weight of 2 becomes 1.9 before the data has its say.
        </Formula>
        <p>
          Not every weight shrinks equally. In the figure, blue weights matter a lot to the loss and orange ones hardly matter. Press{" "}
          <strong>Apply decay</strong> and see which group collapses. Then switch to L1, a penalty on the plain sizes, without squaring.
        </p>
        <WeightDecayLab />
        <p>
          The data holds on to a weight strongly when moving it raises the loss steeply. That steepness is called <strong>curvature</strong>, written a.
        </p>
        <Formula
          label="How much each direction is shrunk"
          tex={String.raw`\tilde w_i = \frac{a_i}{a_i+\lambda}\,w_i^{*}\quad(\text{L2}),\qquad \tilde w_i = \operatorname{sign}(w_i^{*})\,\max\!\Big(|w_i^{*}| - \frac{\lambda}{a_i},\,0\Big)\quad(\text{L1})`}
          where={[
            [String.raw`w_i^{*}`, "the best weight with no penalty"],
            [String.raw`\tilde w_i`, "the best weight with the penalty"],
            [String.raw`a_i`, "curvature of the loss in direction i"],
            [String.raw`\operatorname{sign}`, "+1 or −1: the sign of the number"],
          ]}
        >
          <strong>In words:</strong> take w* = 2 and λ = 1. A steep direction (a = 4) keeps 4 ÷ 5 of it: 1.6. A flat one (a = 0.1) keeps only 0.1 ÷
          1.1 of it: about 0.18. L1 instead subtracts λ ÷ a: 1.75 in the steep direction, and exactly 0 in the flat one.
        </Formula>
        <p>
          So L2 shrinks by a share and, in this model, does not reach exact zero. L1 subtracts a fixed amount and snaps small weights to exactly zero.
          That is why L1 gives <strong>sparse</strong> models (many zeros).
        </p>
        <CompareTable
          head={["", "L2 / weight decay", "L1"]}
          rows={[
            ["Penalty", "λ/2 · Σ w² (Σ = add up)", "λ · Σ |w|"],
            ["Effect per step", "Multiply w by (1 − ηλ)", "Move w toward 0 by ηλ, stopping at 0 (soft-threshold)"],
            ["Result", "Many small weights, none exactly zero", "Sparse: many exact zeros"],
            ["Bayesian view (a prior = a belief about weights before data)", "Gaussian (bell-shaped) prior", "Laplace (sharp-peaked) prior"],
            ["Deep learning use", "Default (AdamW, SGD weight_decay)", "Rare; pruning and sparsity research"],
          ]}
        />
        <Callout kind="note" title="Going deeper: in Adam, L2 is not the same as weight decay">
          <p>
            For plain gradient descent (SGD) the two are identical. <strong>Adam</strong> is an optimizer that divides each weight&apos;s step by{" "}
            <Tex>{String.raw`\sqrt{\hat v}`}</Tex>, the typical recent size of its gradient. An L2 term <Tex>{String.raw`\lambda w`}</Tex> added to the
            gradient gets divided too, so weights with large gradients are hardly decayed.
          </p>
          <p>
            <strong>AdamW</strong> (Loshchilov &amp; Hutter) keeps the decay apart:{" "}
            <Tex>{String.raw`w \leftarrow w - \eta\big(\hat m/(\sqrt{\hat v}+\epsilon) + \lambda w\big)`}</Tex>, where{" "}
            <Tex>{String.raw`\hat m`}</Tex> is a running average of the gradient and <Tex>{String.raw`\epsilon`}</Tex> is a tiny number that avoids
            dividing by 0. It decays all weights evenly and is the usual choice for transformers. Leave biases (the added constants) and normalization
            settings out of the decay.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: what the shrink formula assumes">
          <p>
            It treats the loss near its lowest point as a smooth bowl. The L2 line holds along the bowl&apos;s own axes (the eigenvectors of its
            Hessian, the table of curvatures). The L1 line needs more: each weight must be its own axis (a diagonal Hessian).
          </p>
        </Callout>
      </Section>

      <Section id="augmentation" title="Data augmentation: more data for free" eyebrow="In practice">
        <p>
          More data is usually the most reliable cure for overfitting. <strong>Data augmentation</strong> makes more by changing training examples in
          ways that should keep the answer the same. A cat moved three pixels is still a cat.
        </p>
        <p>
          This teaches the network something <em>you</em> know: which changes do not matter. The catch is the word “should”. Below, turn on flips for the
          digit 7 and for the arrow.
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
          Change only the training data. Validation and test inputs stay as they are. The one deliberate exception is test-time augmentation: average
          the predictions for a few changed copies.
        </p>
        <Callout kind="note" title="Going deeper: mixing, softening, text and sound">
          <p>
            <strong>Mixup</strong> blends two images and their labels. <strong>CutMix</strong> pastes a patch of one image into another and mixes the
            labels by area. <strong>Label smoothing</strong> softens the targets, as in 0.925 and 0.025 above. For text there are back-translation
            (translate away and back) and hiding some words; for sound there is SpecAugment (hide bands of the sound&apos;s frequency picture).
          </p>
        </Callout>
      </Section>

      <Section id="recipe" title="A practical recipe" eyebrow="In practice">
        <StepsList
          items={[
            {
              title: "First make it overfit",
              body: "On a small part of the data, the training loss should get near zero. If it cannot, suspect a bug or a model that is too small.",
            },
            { title: "Add augmentation and weight decay", body: "Cheap and usually helpful. AdamW with weight_decay 0.01 to 0.1 is a common start." },
            { title: "Add dropout where the parameters are", body: "Large fully connected layers, and attention blocks in transformers. Choose p with the validation loss." },
            { title: "Stop early and keep checkpoints", body: "Check every epoch, keep the best weights, use patience to sit out chance bumps." },
            { title: "Read the curves", body: "The table below tells you what to do next." },
          ]}
        />
        <SubHeading>Reading learning curves</SubHeading>
        <p>Underfitting means the model has not even learned the training data well.</p>
        <CompareTable
          head={["What you see", "Likely cause", "What to do"]}
          rows={[
            ["Train high, val high, close together", "Underfitting", "Bigger model, train longer, less regularization, better inputs"],
            ["Train low, val much higher and rising", "Overfitting", "Augment, weight decay, dropout, early stopping, more data"],
            [
              "Val loss below train loss",
              "Dropout and augmentation make training harder; train loss is averaged over an epoch while the model improves",
              "Usually fine; compare both in eval mode to be sure",
            ],
            ["Val loss jumps around", "Small validation set or high learning rate", "Larger val set, more patience, lower learning rate"],
          ]}
        />
        <p>
          Here are dropout, AdamW weight decay and early stopping together. The data is made up and hard to generalize from, so the model soon
          overfits. Look for the save, the count and the reload.
        </p>
        <CodeBlock
          title="Dropout, weight decay and early stopping in PyTorch"
          code={`import copy, torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

torch.manual_seed(0)
x = torch.randn(1000, 784)                         # made-up data: 1,000 rows, 784 numbers each
y = (x @ torch.randn(784, 10)).argmax(1)           # 10 classes, from a hidden rule
train_loader = DataLoader(TensorDataset(x[:800], y[:800]), batch_size=64, shuffle=True)
val_loader = DataLoader(TensorDataset(x[800:], y[800:]), batch_size=200)
loss_fn = nn.CrossEntropyLoss()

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
for epoch in range(1, 201):
    model.train()                                  # dropout ON
    for xb, yb in train_loader:
        opt.zero_grad()
        loss_fn(model(xb), yb).backward()
        opt.step()

    model.eval()                                   # dropout OFF
    with torch.no_grad():
        val = sum(loss_fn(model(xb), yb).item() for xb, yb in val_loader) / len(val_loader)

    if val < best - 1e-4:                          # improved by more than min_delta
        best, best_epoch, bad = val, epoch, 0
        best_state = copy.deepcopy(model.state_dict())
    else:
        bad += 1
        if bad >= patience:
            break

model.load_state_dict(best_state)                  # restore the best checkpoint
print("stopped after epoch", epoch, "| best epoch", best_epoch, "| val loss", round(best, 3))`}
          output="stopped after epoch 18 | best epoch 8 | val loss 2.122"
          highlightLines={[20, 25, 31, 43]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What does inverted dropout do in training?", back: "Each unit is set to 0 with probability p. Kept numbers are divided by 1 − p. In eval mode nothing is dropped or scaled." },
            { front: "The weight decay update in plain SGD?", back: "w ← (1 − ηλ) × w − η × gradient. First shrink, then step downhill." },
            { front: "How does early stopping with patience work?", back: "Save a copy at each new best validation loss. Stop after “patience” epochs without one. Load the best copy." },
            { front: "Why scale the kept numbers in dropout?", back: "So the next layer gets the same size of input on average in training as in eval mode, when everyone is on." },
            { front: "Why can L1 give exact zeros but L2 usually not?", back: "L1 pulls with a fixed amount, so small weights reach 0. L2 pulls in proportion to the weight, so the pull fades as it gets small." },
            { front: "Are horizontal flips always a safe augmentation?", back: "No. A mirrored 7 is not a digit, and a right arrow becomes a left arrow. A change must keep the label true." },
            { front: "Is L2 regularization the same as weight decay in Adam?", back: "No. Adam rescales the L2 term along with the gradient. AdamW applies the decay separately." },
            { front: "A layer sends 4, 2, 6, 8. p = 0.5, flips: keep, drop, keep, drop. Output?", back: "8, 0, 12, 0 in training (total 20). In eval mode: 4, 2, 6, 8." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/regularization", title: "Regularization", why: "L1 and L2 penalties on a simpler model, where you can see each weight." },
            { href: "/machine-learning/bias-variance", title: "Bias and variance", why: "The general story behind underfitting and overfitting." },
            { href: "/deep-learning/optimizers", title: "Optimizers", why: "Where Adam and AdamW come from." },
            { href: "/deep-learning/training-stability", title: "Training stability", why: "Batch norm, which also behaves differently in eval mode." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Diagnose with two curves", body: "Training loss shows fit, validation loss shows how new data will go. A widening gap is overfitting." },
            { title: "Early stopping", body: "Check every epoch, save the best, stop after “patience” epochs without a new best, load the best weights. Roughly L2 with λ ≈ 1/(ητ)." },
            { title: "Dropout", body: "In training, zero each unit with probability p and divide the rest by 1 − p. Off in eval mode. Roughly an ensemble of 2ⁿ smaller networks." },
            { title: "Weight decay", body: "w ← (1−ηλ)w − η∇L. Shrinks most where the data cares least: w̃ = a/(a+λ) × w*. With Adam, use AdamW." },
            { title: "Augmentation", body: "Random changes that keep the label true. Very powerful when valid; flips break digits, text and left/right labels." },
            { title: "model.train() / model.eval()", body: "Switches dropout and batch norm behaviour. Forgetting eval() gives noisy, usually worse predictions." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is dropout and why does it reduce overfitting?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> during training we switch off random units, so no unit can lean on particular others.
                </p>
                <p>
                  Each unit is zeroed with probability p, per example and step, and the others are scaled by 1/(1−p). This reduces co-adaptation. Every
                  step trains a different smaller network with shared weights, and the full network at test time roughly averages that very large
                  ensemble. The random noise also acts like a penalty on the weights that depends on the data.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What exactly changes when you call model.eval() in PyTorch?",
            a: (
              <p>
                <strong>In short:</strong> dropout switches off and batch norm uses its stored averages. Layers check <code>self.training</code>. Batch norm
                normalizes with its running mean and variance instead of the current batch&apos;s, and stops updating them. It does <em>not</em> turn off
                gradient tracking: for that, wrap prediction in <code>torch.no_grad()</code> or <code>torch.inference_mode()</code>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Explain inverted dropout. Why scale during training rather than at test time?",
            a: (
              <p>
                <strong>In short:</strong> so that prediction code has nothing extra to do. A unit kept with probability 1−p has average output (1−p)h.
                Dividing the kept ones by 1−p in training brings the average back to h, so at test time the layer does nothing. The classic way leaves
                training unscaled and multiplies the weights by 1−p at test time. Both agree on average. Inverted dropout lets you change p between runs
                without touching the prediction code.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is weight decay the same as L2 regularization? Why does AdamW exist?",
            a: (
              <p>
                <strong>In short:</strong> the same for plain SGD, not for Adam. The gradient of (λ/2)‖w‖² is λw, so SGD gives w ← (1−ηλ)w − η∇L. In
                Adam, an L2 term added to the gradient is divided by √v̂, so weights with large past gradients get little decay. AdamW applies the decay
                directly: w ← w − η(m̂/(√v̂+ε) + λw). It often generalizes better and makes λ and the learning rate easier to tune separately.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you set up early stopping, and what does patience trade off?",
            a: (
              <p>
                <strong>In short:</strong> watch the validation score each epoch, keep the best copy, stop when it stops improving. Measure in eval mode.
                On an improvement larger than min_delta, save a checkpoint and reset a counter; otherwise add 1; stop when the counter reaches the
                patience; load the best checkpoint. Small patience saves time but can stop on a chance bump before the real lowest point. Large patience
                is safer but costs more time. Since you load the best weights, overshooting costs only time.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Your validation loss is lower than your training loss. Is something wrong?",
            a: (
              <p>
                <strong>In short:</strong> not necessarily. Harmless reasons: dropout and augmentation are on when training loss is measured but not for
                validation; training loss is an average over an epoch while the model was still improving; the validation set may be easier. Worrying
                reasons: leakage between the splits (copies, or the same user or patient in both), or a validation set from a different kind of data. To
                separate them, measure training loss again in eval mode at the end of the epoch.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Show why L2 regularization shrinks some directions much more than others.",
            a: (
              <p>
                <strong>In short:</strong> where the data holds a weight firmly, the penalty barely moves it. Near the best weights w*, L(w) ≈ L(w*) +
                ½(w−w*)ᵀH(w−w*), where H is the Hessian (the table of curvatures) and ᵀ turns a column into a row. Add (λ/2)‖w‖², set the gradient to
                zero, and get w̃ = (H+λI)⁻¹Hw*, where I is the identity matrix. Along each eigenvector of H (an axis of the bowl), with curvature aᵢ, the
                component becomes aᵢ/(aᵢ+λ)·wᵢ*. Steep directions are almost untouched; flat ones shrink to near zero. That is the blue and orange split
                in the weight decay figure.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why is dropout used less in modern CNNs, and what plays its role instead?",
            a: (
              <p>
                <strong>In short:</strong> in image layers, neighbours carry the same information, so dropping single values removes little. A CNN
                (convolutional network) has strongly related neighbouring values. SpatialDropout and DropBlock drop whole channels or regions instead.
                Batch norm adds its own noise and can clash with dropout, because the spread it sees in training and testing differs. So augmentation,
                weight decay, batch norm, label smoothing and stochastic depth (randomly skipping whole blocks) do most of the work. Dropout stays
                mainly before the last layer, and in transformers.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
