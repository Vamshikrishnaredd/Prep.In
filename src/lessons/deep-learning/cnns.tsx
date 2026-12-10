import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ChannelsAndParams, ConvolutionLab, PoolingLab, ReceptiveFieldLab } from "./widgets/cnns";

export default function CNNs() {
  return (
    <>
      <Lead>
        <p>
          Convolutional networks are the default answer for images, and they generate a predictable set of interview questions: compute this output
          shape, count these parameters, explain why a convolution beats a dense layer, say what pooling does to gradients, and work out a receptive
          field. Every one of those is mechanical once you have watched a kernel slide over an image. So let&apos;s slide one.
        </p>
      </Lead>

      <Section id="convolution" title="Slide a small kernel over the image" eyebrow="Basics">
        <p>
          A dense layer on a 224×224 RGB image gives every neuron 150,528 weights, one per input value, and has to learn &quot;edge at the top left&quot;
          and &quot;edge at the bottom right&quot; as unrelated features. Images don&apos;t work like that. Two facts about them motivate the convolution:
        </p>
        <ul>
          <li>
            <strong>Locality.</strong> The pixels that matter for detecting an edge or a corner are close together. So each output looks only at a small
            k×k window (<em>local connectivity</em>).
          </li>
          <li>
            <strong>Translation.</strong> An edge detector useful in one place is useful everywhere. So the same small set of weights, the{" "}
            <em>kernel</em>, is reused at every position (<em>weight sharing</em>).
          </li>
        </ul>
        <Formula
          label="2D convolution as used in deep learning (cross-correlation)"
          tex={String.raw`Y[i,j] \;=\; b + \sum_{u=0}^{k-1}\sum_{v=0}^{k-1} X[\,i\cdot s + u,\; j\cdot s + v\,]\; K[u,v]`}
          where={[
            [String.raw`X`, "input (after zero padding)"],
            [String.raw`K`, "k×k kernel of learned weights"],
            [String.raw`s`, "stride: how far the window jumps"],
            [String.raw`b`, "bias, one per kernel"],
          ]}
        >
          In words: put the kernel on a window, multiply elementwise, add the nine products (plus a bias), write the number into the output, move
          the window by s, repeat. The grid of outputs is called a <strong>feature map</strong>: it is bright wherever the window looked like the
          kernel.
        </Formula>
        <ConvolutionLab />
        <Callout kind="note">
          <p>
            Mathematically this is <em>cross-correlation</em>: a true convolution flips the kernel first. Since the kernel is learned, the network
            would simply learn the flipped version, so every framework skips the flip and still calls it convolution.
          </p>
        </Callout>
        <QuickCheck
          question={
            <>
              The vertical-edge kernel [[1, 0, −1], [2, 0, −2], [1, 0, −1]] is applied to a patch where every pixel has brightness 0.7. What is the
              output?
            </>
          }
          options={["0.7", "0", "2.8", "It depends on the stride"]}
          answer={1}
          explanation={
            <>
              The output is 0.7 × (sum of the weights) = 0.7 × 0 = 0. Edge detectors have weights that sum to zero, so they ignore flat regions and fire
              only where brightness changes. A blur kernel&apos;s weights sum to 1, so it preserves flat regions instead.
            </>
          }
        />
      </Section>

      <Section id="output-size" title="Padding, stride and the output-size formula" eyebrow="Core">
        <p>
          A k×k window fits <Tex>n - k + 1</Tex> times across an n-pixel row, so every unpadded convolution shrinks the image and under-uses the border
          pixels. <strong>Padding</strong> adds p rings of zeros to fix that; <strong>stride</strong> s moves the window s pixels at a time to downsample
          on purpose. Together they give the formula every interviewer expects you to know cold:
        </p>
        <Formula
          label="Output size of a convolution or pooling layer"
          tex={String.raw`n_{\text{out}} = \left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1`}
          where={[
            [String.raw`n`, "input height (or width)"],
            [String.raw`p`, "padding on each side"],
            [String.raw`k`, "kernel size"],
            [String.raw`s`, "stride"],
          ]}
        >
          Read it as: the padded width n + 2p minus the kernel k is how far the window can travel; divide by the step size s to count the jumps; add 1
          for the starting position. The floor discards a final partial step, which is why some border pixels can be skipped entirely (move the
          sliders in the lab to stride 2 with no padding and look for the red outline).
        </Formula>
        <ul>
          <li>
            <strong>&quot;Valid&quot;</strong> padding means p = 0: the output shrinks by k − 1.
          </li>
          <li>
            <strong>&quot;Same&quot;</strong> padding keeps the size when s = 1: p = (k − 1)/2, so 1 for 3×3 and 2 for 5×5.
          </li>
          <li>
            <strong>Dilation</strong> d spreads the kernel taps d pixels apart, so its effective size is <Tex>k + (k-1)(d-1)</Tex>; replace k by that in
            the formula.
          </li>
        </ul>
        <Callout kind="example" title="Worked example: the ResNet stem">
          <p>
            A 224×224 image goes through a 7×7 conv with stride 2 and padding 3: ⌊(224 + 6 − 7)/2⌋ + 1 = ⌊111.5⌋ + 1 = 112. Then a 3×3 max pool with
            stride 2 and padding 1: ⌊(112 + 2 − 3)/2⌋ + 1 = 55 + 1 = 56. Two layers in, the spatial size is already a quarter in each direction.
          </p>
        </Callout>
        <QuickCheck
          question="A 32×32 input goes through a 5×5 convolution with stride 2 and padding 1. What is the output height?"
          options={["14", "15", "16", "13"]}
          answer={1}
          explanation={<>⌊(32 + 2·1 − 5)/2⌋ + 1 = ⌊29/2⌋ + 1 = 14 + 1 = 15. The floor drops the half step; forgetting the +1 gives the common wrong answer 14.</>}
        />
      </Section>

      <Section id="channels" title="Channels and filters" eyebrow="Core">
        <p>
          Real inputs have several channels (RGB has 3; a hidden layer might have 256). A filter therefore isn&apos;t a flat k×k square: it is a{" "}
          <Tex>{String.raw`k\times k\times C_{\text{in}}`}</Tex> block that looks at all input channels at once and sums everything into a{" "}
          <em>single</em> output channel. A layer has <Tex>{String.raw`C_{\text{out}}`}</Tex> such filters and stacks their maps into a{" "}
          <Tex>{String.raw`C_{\text{out}}`}</Tex>-channel output.
        </p>
        <Formula
          label="Multi-channel convolution"
          tex={String.raw`Y[o,i,j] = b_o + \sum_{c=1}^{C_{\text{in}}}\sum_{u,v} W[o,c,u,v]\;X[c,\; i s+u,\; j s+v], \qquad \#\text{params} = (k^2 C_{\text{in}} + 1)\,C_{\text{out}}`}
          where={[
            [String.raw`W`, "weight tensor of shape (C_out, C_in, k, k)"],
            [String.raw`o`, "output channel = which filter"],
            [String.raw`c`, "input channel, summed over"],
            [String.raw`b_o`, "one bias per filter"],
          ]}
        >
          A 3×3 conv from 64 to 128 channels has (9·64 + 1)·128 = 73,856 parameters, whether the image is 32×32 or 1024×1024.
        </Formula>
        <ChannelsAndParams />
        <p>
          Two variants come up constantly. A <strong>1×1 convolution</strong> looks at one pixel but all channels: it is a small dense layer applied at
          every position, used to shrink or expand the channel count cheaply (the &quot;bottleneck&quot; in ResNet and Inception). A{" "}
          <strong>depthwise separable</strong> convolution (MobileNet) splits a k×k conv into a per-channel k×k filter followed by a 1×1 mix, cutting
          the cost by a factor of <Tex>{String.raw`1/C_{\text{out}} + 1/k^2`}</Tex>: about 8–9× for 3×3 kernels.
        </p>
      </Section>

      <Section id="pooling" title="Pooling" eyebrow="Core">
        <p>
          Pooling downsamples each channel independently with a fixed rule and no parameters. <strong>Max pooling</strong> keeps the strongest
          activation in each window (&quot;was the feature present anywhere here?&quot;); <strong>average pooling</strong> keeps the mean. The usual 2×2
          window with stride 2 halves height and width, so it cuts activations (and the compute of every later layer) by 4×.
        </p>
        <PoolingLab />
        <p>
          Pooling also buys a small amount of robustness to shifts, but only a small amount: move the input one pixel and several outputs change. Many
          modern architectures replace intermediate pooling with stride-2 convolutions (the downsampling is then learned), and end with{" "}
          <strong>global average pooling</strong>: average each channel over the whole map, giving one number per channel regardless of the input
          size, instead of flattening into a huge dense layer.
        </p>
        <Callout kind="tip">
          <p>
            &quot;How does backprop go through max pooling?&quot; Answer: the forward pass records which input won each window (the argmax); the
            backward pass copies the upstream gradient to that position and sends zero to the others. Average pooling divides the gradient equally
            among the window.
          </p>
        </Callout>
      </Section>

      <Section id="receptive-field" title="Receptive fields: seeing more with depth" eyebrow="Advanced">
        <p>
          A neuron in layer 1 sees a 3×3 patch. A neuron in layer 2 sees 3×3 neurons of layer 1, each of which saw 3×3 pixels, so it sees 5×5 pixels.
          The region of the input that can influence a neuron is its <strong>receptive field</strong>. Deep layers need large fields to recognize whole
          objects, and stride is what makes them grow fast.
        </p>
        <Formula
          label="Receptive field recursion"
          tex={String.raw`r_l = r_{l-1} + (k_l - 1)\, d_l\, J_{l-1}, \qquad J_l = J_{l-1}\, s_l, \qquad r_0 = 1,\; J_0 = 1`}
          where={[
            [String.raw`r_l`, "receptive field of layer l, in input pixels"],
            [String.raw`J_{l-1}`, "jump: input pixels between neighboring units of layer l−1 (product of strides so far)"],
            [String.raw`k_l, d_l, s_l`, "kernel size, dilation and stride of layer l"],
          ]}
        >
          Each layer adds (k − 1) more units of the layer below, and each of those is J input pixels apart. After a stride-2 layer, every later 3×3
          conv adds 4 pixels instead of 2.
        </Formula>
        <ReceptiveFieldLab />
        <p>
          This is the argument VGG made popular. Two stacked 3×3 convs see 5×5 pixels, the same as one 5×5 conv, but cost{" "}
          <Tex>{String.raw`2\cdot 9C^2 = 18C^2`}</Tex> weights instead of <Tex>{String.raw`25C^2`}</Tex> and put an extra nonlinearity in between.
          Three 3×3 convs match a 7×7 with <Tex>{String.raw`27C^2`}</Tex> versus <Tex>{String.raw`49C^2`}</Tex>.
        </p>
        <Callout kind="pitfall">
          <p>
            The formula gives the <em>theoretical</em> field. The <em>effective</em> receptive field is smaller: pixels near the center influence the
            output through many more paths than pixels at the edge, so the influence falls off roughly like a Gaussian. A big theoretical field is
            necessary, not sufficient, for seeing global context.
          </p>
        </Callout>
      </Section>

      <Section id="in-practice" title="A CNN end to end" eyebrow="In practice">
        <p>
          The classic pattern: blocks of conv → batch norm → ReLU, downsampling every block or two while the channel count grows, then global pooling
          and a linear classifier. Spatial size shrinks, channels grow: early layers detect edges and colors, middle layers textures and parts, late
          layers whole objects.
        </p>
        <CodeBlock
          title="A small CIFAR-style CNN, with the tensor shape after each step"
          code={`import torch
from torch import nn

class SmallCNN(nn.Module):
    def __init__(self, n_classes=10):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(3, 32, kernel_size=3, padding=1),    # (B, 32, 32, 32)  "same" padding
            nn.BatchNorm2d(32), nn.ReLU(),
            nn.MaxPool2d(2),                                # (B, 32, 16, 16)
            nn.Conv2d(32, 64, kernel_size=3, padding=1),   # (B, 64, 16, 16)
            nn.BatchNorm2d(64), nn.ReLU(),
            nn.MaxPool2d(2),                                # (B, 64, 8, 8)
            nn.Conv2d(64, 128, kernel_size=3, padding=1),  # (B, 128, 8, 8)
            nn.BatchNorm2d(128), nn.ReLU(),
            nn.AdaptiveAvgPool2d(1),                        # (B, 128, 1, 1)  global average pool
        )
        self.head = nn.Linear(128, n_classes)

    def forward(self, x):                   # x: (B, 3, 32, 32), channels first
        x = self.features(x).flatten(1)     # (B, 128)
        return self.head(x)                 # (B, 10) logits

model = SmallCNN()
print(model.features[0].weight.shape)       # (C_out, C_in, k, k)
print(sum(p.numel() for p in model.parameters()))`}
          output={`torch.Size([32, 3, 3, 3])
94986`}
          highlightLines={[8, 16, 21]}
        />
        <CompareTable
          head={["Architecture", "Year", "Idea it introduced"]}
          rows={[
            ["LeNet-5", "1998", "Conv → pool → conv → pool → dense: the template, for digit recognition"],
            ["AlexNet", "2012", "Deep CNN on GPUs with ReLU, dropout and augmentation; won ImageNet by a wide margin"],
            ["VGG-16", "2014", "Only 3×3 convs, stacked deep: small kernels, big receptive fields"],
            ["ResNet", "2015", "Skip connections y = x + F(x) make 50–150+ layers trainable; 1×1 bottlenecks"],
            ["MobileNet", "2017", "Depthwise separable convs for phones: ~8–9× fewer multiply-adds"],
          ]}
        />
        <SubHeading>Equivariance versus invariance</SubHeading>
        <p>
          Convolution is translation <em>equivariant</em>: shift the input and the feature map shifts the same way. Classification needs{" "}
          <em>invariance</em>: the label shouldn&apos;t change. Pooling, strides and global average pooling turn the first into (approximately) the
          second. Strides also break exact equivariance through aliasing, which is why a one-pixel shift can flip a CNN&apos;s prediction.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Why convolution", body: "Local connectivity + weight sharing: far fewer parameters and translation equivariance built in." },
            { title: "Output size", body: "⌊(n + 2p − k)/s⌋ + 1. Same padding for odd k at stride 1: p = (k − 1)/2." },
            { title: "Parameters", body: "(k²·C_in + 1)·C_out, independent of image size. Weight shape (C_out, C_in, k, k)." },
            { title: "Pooling", body: "No parameters. Max routes the gradient to the argmax; average splits it evenly. GAP replaces flatten + big dense." },
            { title: "Receptive field", body: "r += (k − 1)·d·J, with J the product of earlier strides. Two 3×3 = one 5×5 receptive field with fewer weights." },
            { title: "1×1 and depthwise", body: "1×1 mixes channels per pixel; depthwise separable = per-channel k×k + 1×1, about k² times cheaper." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why use convolutional layers instead of fully connected layers for images?",
            a: (
              <p>
                Parameter efficiency and the right inductive bias. A conv layer connects each output only to a small local window (locality) and reuses
                the same kernel at every position (weight sharing), so its parameter count is (k²C_in + 1)C_out regardless of image size, versus billions
                for a dense layer on a 224×224 image. Weight sharing also builds in translation equivariance: a feature learned in one place is detected
                everywhere, which improves sample efficiency and generalization.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "A 32×32×3 image goes through Conv2d(3, 16, kernel_size=5) with no padding and stride 1. What is the output shape and how many parameters does the layer have?",
            a: (
              <p>
                Output: ⌊(32 − 5)/1⌋ + 1 = 28, so 28×28×16 (or (B, 16, 28, 28) in PyTorch). Parameters: each filter is 5×5×3 = 75 weights plus one bias,
                so (75 + 1)·16 = 1,216.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is a 1×1 convolution for?",
            a: (
              <p>
                It applies the same small dense layer (C_in → C_out) to every pixel&apos;s channel vector independently. It doesn&apos;t look at
                neighbors, but it mixes channels and changes their number cheaply. Uses: bottlenecks that shrink channels before an expensive 3×3 conv and
                expand them after (ResNet, Inception), the pointwise half of depthwise separable convs, adding nonlinearity without changing spatial
                size, and producing per-pixel class scores in segmentation heads.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does backpropagation work through a max pooling layer?",
            a: (
              <p>
                Max pooling has no parameters. In the forward pass it records which element of each window was the maximum. In the backward pass the
                upstream gradient for each output goes entirely to that argmax position and all other inputs in the window get zero gradient (the
                local derivative of max is 1 for the winner, 0 otherwise). With overlapping windows, gradients that land on the same input are summed.
                Average pooling instead distributes each gradient equally, g/k² to every input in the window.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Are CNNs translation invariant?",
            a: (
              <p>
                Convolutions are translation <em>equivariant</em> (shifting the input shifts the feature map), not invariant. Invariance comes
                approximately from pooling and global average pooling at the end. It is far from exact: strided convs and pooling subsample, so a
                one-pixel shift changes which positions get sampled (aliasing) and can change predictions; zero padding also lets the network infer
                absolute position near borders. Augmentation with random shifts and crops helps make the learned function more invariant.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Why stack two 3×3 convolutions instead of using one 5×5?",
            a: (
              <p>
                Same receptive field (5×5), fewer parameters and more nonlinearity. With C channels in and out, one 5×5 layer has 25C² weights; two 3×3
                layers have 2·9C² = 18C², a 28% saving, and a ReLU between them makes the composite function more expressive. Three 3×3 layers match a
                7×7 field with 27C² instead of 49C². This was the central design choice of VGG and is standard ever since.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Compute the receptive field of conv3(s=1) → conv3(s=2) → conv3(s=1) → conv3(s=2).",
            a: (
              <p>
                Use r ← r + (k − 1)·J, then J ← J·s. Start r = 1, J = 1. Layer 1: r = 1 + 2·1 = 3, J = 1. Layer 2: r = 3 + 2·1 = 5, J = 2. Layer 3: r = 5
                + 2·2 = 9, J = 2. Layer 4: r = 9 + 2·2 = 13, J = 4. So each final unit sees a 13×13 patch, and neighboring final units are 4 pixels
                apart.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How much compute does a depthwise separable convolution save?",
            a: (
              <p>
                A standard k×k conv costs H·W·k²·C_in·C_out multiply-adds. The separable version does a k×k depthwise conv per channel (H·W·k²·C_in) and
                then a 1×1 pointwise conv (H·W·C_in·C_out). The ratio is (k²C_in + C_inC_out)/(k²C_inC_out) = 1/C_out + 1/k². For k = 3 and C_out = 128
                that is about 0.119, roughly 8.4× cheaper, with a small accuracy cost: the reason MobileNet and EfficientNet use it.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
