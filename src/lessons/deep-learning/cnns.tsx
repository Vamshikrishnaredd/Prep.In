import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ChannelsAndParams, ConvolutionLab, PoolingLab, ReceptiveFieldLab } from "./widgets/cnns";

/** The strip 0 0 0 9 9 9, the stencil [−1, 1] over the edge, and the five results. */
function StencilPicture() {
  const strip = [0, 0, 0, 9, 9, 9];
  const result = [0, 0, 9, 0, 0];
  return (
    <svg
      viewBox="0 0 240 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A strip of six pixels, dark then bright. A small two-number stencil sits on the edge. Below, five results: only the one at the edge is 9, the rest are 0"
    >
      <text x={30} y={12} fontSize={11} fill="#52525b">
        strip of a photo
      </text>
      {strip.map((v, i) => (
        <g key={i}>
          <rect x={30 + i * 30} y={18} width={30} height={30} fill={v ? "#fef3c7" : "#3f3f46"} stroke="#a1a1aa" />
          <text x={45 + i * 30} y={38} fontSize={13} textAnchor="middle" fill={v ? "#18181b" : "#ffffff"}>
            {v}
          </text>
        </g>
      ))}
      <rect x={90} y={15} width={60} height={36} fill="none" stroke="#ea580c" strokeWidth={3} />
      <text x={105} y={66} fontSize={12} textAnchor="middle" fill="#c2410c">
        −1
      </text>
      <text x={135} y={66} fontSize={12} textAnchor="middle" fill="#c2410c">
        +1
      </text>
      <line x1={120} y1={70} x2={120} y2={92} stroke="#ea580c" strokeWidth={2} />
      {result.map((v, i) => (
        <g key={i}>
          <rect x={45 + i * 30} y={94} width={30} height={30} fill={v ? "#fdba74" : "#f4f4f5"} stroke="#a1a1aa" />
          <text x={60 + i * 30} y={114} fontSize={13} textAnchor="middle" fill="#18181b">
            {v}
          </text>
        </g>
      ))}
      <text x={120} y={142} fontSize={11} textAnchor="middle" fill="#52525b">
        one number per stop: “the edge is here”
      </text>
    </svg>
  );
}

export default function CNNs() {
  return (
    <>
      <Lead>
        <p>
          A photo of a dark wall against a bright sky is only a grid of numbers to a computer. How can it find where the wall ends? And how can it
          find the same edge when the camera moves a little?
        </p>
        <p>
          A <strong>convolutional neural network</strong> (CNN) slides a small stencil of numbers across the picture and notes what it finds at every
          stop. It learns the numbers in the stencil from examples.
        </p>
      </Lead>

      <BigIdea
        hook="Slide one small stencil over the whole picture. Where the picture matches the stencil, the output is large."
        because="The same few numbers are used at every stop. So there is little to learn, and a pattern found in one corner can be found in any other."
      >
        <StencilPicture />
      </BigIdea>

      <Section id="by-hand" title="One stencil, six pixels" eyebrow="Start here">
        <p>
          Here is a thin strip cut from a photo. Each small square is a number for brightness: 0 is dark and 9 is bright. The strip is{" "}
          <strong>0 0 0 9 9 9</strong>.
        </p>
        <p>
          The stencil holds two numbers, <strong>[−1, +1]</strong>. Lay it on two neighbouring squares. Multiply each square by the number above it
          and add. That means “right square minus left square”. Then move one square to the right and repeat.
        </p>
        <CompareTable
          head={["Stop", "Under it", "Sum", "Result"]}
          rows={[
            ["1", "0, 0", "0 − 0", "0"],
            ["2", "0, 0", "0 − 0", "0"],
            ["3", "0, 9", "9 − 0", "9"],
            ["4", "9, 9", "9 − 9", "0"],
            ["5", "9, 9", "9 − 9", "0"],
          ]}
        />
        <p>
          The results are <strong>0 0 9 0 0</strong>. The stencil stays quiet on flat parts. It shouts exactly where dark turns into bright.
        </p>
        <QuickCheck
          kind="predict"
          question="Flip the strip to 9 9 9 0 0 0 (bright, then dark). What comes out of the same stencil?"
          options={["0 0 9 0 0, as before", "0 0 −9 0 0", "9 9 0 0 0", "0 0 0 0 0"]}
          answer={1}
          explanation="At the edge it is now 0 − 9 = −9. Everywhere else the two squares are equal, so the result is 0. The sign tells you which way the brightness changes."
        />
        <QuickCheck
          kind="predict"
          question="Now move the edge one square to the right: 0 0 0 0 9 9. What happens to the results?"
          options={["Nothing changes", "The 9 moves one place to the right: 0 0 0 9 0", "The 9 gets smaller", "All five results change"]}
          answer={1}
          explanation="0 0 0 9 0. You did not change the stencil at all. The same two numbers found the edge in its new place, and the answer moved with it."
        />

        <SubHeading>The same thing in two directions</SubHeading>
        <p>
          A photo has rows and columns, so the stencil becomes a small square. Take a 3×3 stencil with the rows −1 0 +1 (three times). It means
          “right column minus left column”. Slide it over this 4×4 patch:
        </p>
        <CompareTable
          head={["", "Col 1", "Col 2", "Col 3", "Col 4"]}
          rows={[
            ["Row 1", "0", "0", "0", "0"],
            ["Row 2", "0", "0", "9", "9"],
            ["Row 3", "0", "0", "9", "9"],
            ["Row 4", "0", "0", "9", "9"],
          ]}
        />
        <p>
          <strong>First stop, top left</strong> (rows 1–3, columns 1–3). There are nine products. The middle column is multiplied by 0. The left column
          is all zeros. The right column gives (+1 × 0) + (+1 × 9) + (+1 × 9) = <strong>18</strong>.
        </p>
        <p>
          The stencil fits in 2 × 2 places, so the output is a 2×2 grid: <strong>18 18</strong> on top and <strong>27 27</strong> below. The lower
          stops see the edge in all three rows, so they shout louder.
        </p>
        <CodeBlock
          title="Both by-hand results in NumPy"
          code={`import numpy as np

strip = np.array([0, 0, 0, 9, 9, 9])
# np.correlate slides the filter without flipping it
print(np.correlate(strip, [-1, 1], "valid"))

patch = np.array([[0, 0, 0, 0],
                  [0, 0, 9, 9],
                  [0, 0, 9, 9],
                  [0, 0, 9, 9]])
filt = np.array([[-1, 0, 1]] * 3)        # right column minus left column

out = np.array([[(patch[i:i+3, j:j+3] * filt).sum() for j in range(2)]
                for i in range(2)])
print(out)`}
          output={`[0 0 9 0 0]
[[18 18]
 [27 27]]`}
        />

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["One small square holding a brightness", "pixel"],
            ["The stencil", "filter, also called kernel"],
            ["Sliding it, multiplying and adding at each stop", "convolution"],
            ["The grid of results", "feature map"],
            ["How far the stencil jumps between stops (1 above)", "stride"],
            ["The same numbers used at every stop", "weight sharing"],
            ["The edge moves, so the answer moves too", "translation equivariance"],
          ]}
        />
        <p>
          The numbers inside a filter are its <strong>weights</strong>. The network learns them in training. Usually one extra learned number, the{" "}
          <strong>bias</strong>, is added to every result. A 3×3 filter on a grey image therefore has 9 weights, or 10 numbers with the bias.
        </p>
      </Section>

      <Section id="convolution" title="Slide a small kernel over the image" eyebrow="Basics">
        <p>
          Why not connect every pixel to every output? A layer built that way is a <strong>fully connected</strong> (or <strong>dense</strong>) layer.
          A <em>layer</em> is one step of the network, and each unit in it is a <em>neuron</em>. A colour photo of 224×224 pixels has 224 × 224 × 3 =
          150,528 input numbers, one for each of red, green and blue at each pixel.
        </p>
        <p>
          So <em>one</em> dense neuron needs 150,528 weights, and 1,000 neurons need about 150 million. Also, it has to learn “edge at the top left” and
          “edge at the bottom right” as two unrelated things. Two facts about pictures save us:
        </p>
        <ul>
          <li>
            <strong>Nearby pixels matter.</strong> An edge or a corner is small. So each output looks only at a small k×k window (
            <em>local connectivity</em>; k is the width of the filter).
          </li>
          <li>
            <strong>A pattern can appear anywhere.</strong> An edge finder that helps in one corner helps everywhere. So one filter is reused at every
            position (<em>weight sharing</em>).
          </li>
        </ul>
        <Formula
          label="2D convolution as used in deep learning (cross-correlation)"
          tex={String.raw`Y[i,j] \;=\; b + \sum_{u=0}^{k-1}\sum_{v=0}^{k-1} X[\,i\cdot s + u,\; j\cdot s + v\,]\; K[u,v]`}
          where={[
            [String.raw`Y[i,j]`, "the output in row i, column j (counting from 0)"],
            [String.raw`X`, "the input picture (with any zero border added)"],
            [String.raw`K`, "the k×k filter of learned weights"],
            [String.raw`u,\ v`, "row and column inside the filter"],
            [String.raw`\textstyle\sum`, "add up over all of them"],
            [String.raw`s`, "stride: how far the window jumps"],
            [String.raw`b`, "bias, one per filter"],
          ]}
        >
          <strong>In words:</strong> put the filter on a window, multiply each pixel by the weight on top of it, add the products and the bias, and
          write the result down. Then move s pixels and repeat. For the top-left stop of the patch (bias 0): 9 + 9 = 18. A large result means the
          window looks like the filter.
        </Formula>
        <p>
          In the figure below, 1 is black ink and 0 is white paper. Its first filter is “left minus right”. Press <strong>Play</strong> and watch the
          orange window. Then switch filters and compare the feature maps. The ReLU switch turns negative outputs into 0.
        </p>
        <ConvolutionLab />
        <QuickCheck
          question={
            <>
              The vertical-edge filter [[1, 0, −1], [2, 0, −2], [1, 0, −1]] is applied to a window where every pixel is 0.7. What is the output (bias
              0)?
            </>
          }
          options={["0.7", "0", "2.8", "It depends on the stride"]}
          answer={1}
          explanation={
            <>
              The output is 0.7 × (sum of the weights) = 0.7 × 0 = 0. An edge filter’s weights add to zero, so it ignores flat areas and responds only
              where the values change. A blur filter’s weights add to 1, so it keeps a flat area as it is. Choose “Vertical edge” above and look at any
              flat part.
            </>
          }
        />
        <Callout kind="note" title="Going deeper: it is really cross-correlation">
          <p>
            In mathematics, a true convolution flips the filter before sliding it. Without the flip it is called <em>cross-correlation</em>. The
            network learns the weights, so it could learn the flipped version just as well. Deep learning libraries usually skip the flip and still say
            “convolution”.
          </p>
        </Callout>
      </Section>

      <Section id="output-size" title="Padding, stride and the output-size formula" eyebrow="Core">
        <p>
          The strip had 6 pixels, but only 5 results came out. A k-wide filter fits n − k + 1 times in a row of n pixels. So each layer shrinks the
          picture, and the border pixels are used less than the middle ones.
        </p>
        <p>
          <strong>Padding</strong> adds p rings of zeros around the picture to fix that. <strong>Stride</strong> s makes the filter jump s pixels, to
          shrink the picture on purpose.
        </p>
        <Formula
          label="Output size of a convolution or pooling layer"
          tex={String.raw`n_{\text{out}} = \left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1`}
          where={[
            [String.raw`n`, "input height (or width)"],
            [String.raw`p`, "padding on each side"],
            [String.raw`k`, "filter size"],
            [String.raw`s`, "stride"],
            [String.raw`\lfloor\ \rfloor`, "round down to a whole number"],
          ]}
        >
          <strong>In words:</strong> padded width minus filter width is how far the filter can travel. Divide by the step to count the jumps, and add 1
          for the first stop. For the strip: (6 + 0 − 2) ÷ 1 + 1 = 5.
        </Formula>
        <CompareTable
          head={["On the strip", "Output size", "Results"]}
          rows={[
            ["p 0, stride 1", "5", "0 0 9 0 0"],
            ["p 1, stride 1", "7", "0 0 0 9 0 0 −9"],
            ["p 0, stride 2", "3", "0 9 0"],
            ["p 0, stride 3", "2", "0 0"],
          ]}
          caption="A large stride can jump over the edge. Zero padding adds a dark square at each end, so a new −9 “edge” appears at the right."
        />
        <ul>
          <li>
            <strong>“Valid”</strong> padding means p = 0. The output shrinks by k − 1 (at stride 1).
          </li>
          <li>
            <strong>“Same”</strong> padding keeps the size when s = 1 and k is odd: p = (k − 1)/2, so 1 for 3×3 and 2 for 5×5.
          </li>
        </ul>
        <Callout kind="example" title="Worked example: the first two layers of ResNet (a well-known network)">
          <p>
            A 224×224 image goes through a 7×7 convolution with stride 2 and padding 3: ⌊(224 + 6 − 7)/2⌋ + 1 = ⌊111.5⌋ + 1 = 112.
          </p>
          <p>
            Then a 3×3 max pool (keep the largest of each window, explained below) with stride 2 and padding 1: ⌊(112 + 2 − 3)/2⌋ + 1 = 55 + 1 = 56.
            After two layers, each side is already a quarter as long.
          </p>
        </Callout>
        <p>Move the padding and stride sliders in the figure above to check the formula. A red outline marks pixels the filter never reaches.</p>
        <QuickCheck
          question="A 32×32 input goes through a 5×5 convolution with stride 2 and padding 1. What is the output height?"
          options={["14", "15", "16", "13"]}
          answer={1}
          explanation={<>⌊(32 + 2·1 − 5)/2⌋ + 1 = ⌊29/2⌋ + 1 = 14 + 1 = 15. Rounding down drops the half step. Forgetting the +1 gives the common wrong answer 14.</>}
        />
        <Callout kind="note" title="Going deeper: dilation">
          <p>
            <strong>Dilation</strong> d places the filter’s weights d pixels apart, leaving gaps. The filter then covers{" "}
            <Tex>k + (k-1)(d-1)</Tex> pixels. Put that number in place of k in the formula.
          </p>
        </Callout>
      </Section>

      <Section id="channels" title="Channels and filters" eyebrow="Core">
        <p>
          A colour photo is three grids stacked on each other: red, green and blue. Each grid is a <strong>channel</strong>. A filter covers all of
          them at once, so on a colour photo a “3×3” filter is really 3×3×3: 27 weights plus 1 bias. It adds everything into <em>one</em> number per
          stop.
        </p>
        <p>
          One filter gives one feature map. A layer has many filters (one for edges, one for spots, and so on). With <Tex>{String.raw`C_{\text{out}}`}</Tex>{" "}
          filters you get <Tex>{String.raw`C_{\text{out}}`}</Tex> maps, which are the channels of the next layer.
        </p>
        <Formula
          label="Multi-channel convolution"
          tex={String.raw`Y[o,i,j] = b_o + \sum_{c=1}^{C_{\text{in}}}\sum_{u,v} W[o,c,u,v]\;X[c,\; i s+u,\; j s+v], \qquad \#\text{params} = (k^2 C_{\text{in}} + 1)\,C_{\text{out}}`}
          where={[
            [String.raw`C_{\text{in}},\ C_{\text{out}}`, "number of input and output channels"],
            [String.raw`W`, "all the weights, shaped (C_out, C_in, k, k)"],
            [String.raw`o`, "output channel = which filter"],
            [String.raw`c`, "input channel, summed over"],
            [String.raw`b_o`, "one bias per filter"],
            [String.raw`\#\text{params}`, "parameters: how many numbers are learned"],
          ]}
        >
          <strong>In words:</strong> each filter has k × k weights for every input channel, plus one bias. Multiply by the number of filters. A 3×3
          layer from 64 to 128 channels has (9 · 64 + 1) · 128 = 73,856 parameters, whether the image is 32×32 or 1024×1024.
        </Formula>
        <p>
          Move the sliders below and watch the two parameter counts. Only the dense one changes with the image size. “Multiply-adds” counts the
          arithmetic: one multiplication plus one addition each.
        </p>
        <ChannelsAndParams />
        <Trap
          title="“a 3×3 filter has 9 weights”"
          wrong="On a colour photo, 64 filters of size 3×3 have 64 × 9 = 576 weights."
          right="Each filter covers all 3 channels: 3 × 3 × 3 = 27 weights and 1 bias. So 64 × 28 = 1,792 parameters."
          why="The filter is flat in height and width, but it always goes through the full depth of its input."
        />
        <p>
          A <strong>1×1 convolution</strong> looks at one pixel but all its channels. It mixes them into new channels, so it can cheaply shrink or
          grow the channel count.
        </p>
        <Callout kind="note" title="Going deeper: depthwise separable convolution">
          <p>
            MobileNet, a network built for phones, splits one layer into two. First, one k×k filter per channel (<em>depthwise</em>). Then a 1×1
            convolution that mixes the channels. The cost becomes <Tex>{String.raw`1/C_{\text{out}} + 1/k^2`}</Tex> of the normal cost: about 8–9×
            cheaper for 3×3 filters with many channels. ResNet and Inception use 1×1 layers in a related way, as a narrow “bottleneck” before the
            costly 3×3.
          </p>
        </Callout>
      </Section>

      <Section id="pooling" title="Pooling" eyebrow="Core">
        <p>
          Think of summing up a class by its top mark, not every mark. <strong>Pooling</strong> cuts a feature map into small windows and keeps one
          number from each. It has nothing to learn, and it treats each channel separately.
        </p>
        <ul>
          <li>
            <strong>Max pooling</strong> keeps the largest value: “was the pattern anywhere in here?”
          </li>
          <li>
            <strong>Average pooling</strong> keeps the mean.
          </li>
        </ul>
        <p>
          Take our results 0 0 9 0 0 and windows of 2 with stride 2. The windows are (0, 0) and (9, 0), and the last number is left over. Max pooling
          gives <strong>0 9</strong>. If the edge moves one place right (0 0 0 9 0), you still get 0 9. If it moves one place left (0 9 0 0 0), you get
          9 0.
        </p>
        <p>
          So pooling hides <em>some</em> small shifts, not all. On a picture, the usual 2×2 window with stride 2 halves height and width. That leaves a
          quarter of the numbers, so later convolution layers do about 4× less work.
        </p>
        <p>Step through the windows below. Then shift the input by one pixel and count the outputs that stay the same.</p>
        <PoolingLab />
        <p>
          Many newer networks use stride-2 convolutions in the middle instead, so the shrinking is learned. Many also end with{" "}
          <strong>global average pooling</strong>: average each whole channel into one number. It works for any input size and avoids a huge dense
          layer.
        </p>
        <Callout kind="note" title="Going deeper: training through a pooling layer">
          <p>
            A network learns by sending the <em>gradient</em> (how much the error changes when a value changes) back through every layer. This is{" "}
            <em>backpropagation</em>. Max pooling remembers which input won each window. It passes the gradient to that winner and sends zero to the
            others. Average pooling splits it equally. Turn on “Show backward pass” above to see it.
          </p>
        </Callout>
      </Section>

      <Section id="receptive-field" title="Receptive fields: seeing more with depth" eyebrow="Advanced">
        <p>
          One 3×3 filter sees only 3×3 pixels. How can a network ever see a whole face? By stacking layers. A unit in layer 2 looks at 3×3 results of
          layer 1. Each of those looked at 3×3 pixels, shifted by one. Together that covers 5×5 pixels.
        </p>
        <p>
          The patch of the input that can affect a unit is its <strong>receptive field</strong>. It grows with every layer, and much faster after a
          stride.
        </p>
        <Formula
          label="Receptive field recursion"
          tex={String.raw`r_l = r_{l-1} + (k_l - 1)\, d_l\, J_{l-1}, \qquad J_l = J_{l-1}\, s_l, \qquad r_0 = 1,\; J_0 = 1`}
          where={[
            [String.raw`r_l`, "receptive field of layer l, in input pixels"],
            [String.raw`J_{l-1}`, "jump: input pixels between neighbouring units one layer down (all earlier strides multiplied)"],
            [String.raw`k_l, d_l, s_l`, "filter size, dilation (1 if none) and stride of layer l"],
          ]}
        >
          <strong>In words:</strong> each layer adds (k − 1) more units of the layer below, and those sit J pixels apart. Two 3×3 layers: 1 + 2 = 3,
          then 3 + 2 = 5. After a stride-2 layer, each later 3×3 layer adds 4 pixels instead of 2.
        </Formula>
        <p>Click a dot in the top row below, then add layers. Watch how wide the orange cone gets at the bottom.</p>
        <ReceptiveFieldLab />
        <p>
          This is why VGG, a well-known network, stacks small filters. Two 3×3 layers see as far as one 5×5 layer. With C channels in and out they use{" "}
          <Tex>{String.raw`18C^2`}</Tex> weights instead of <Tex>{String.raw`25C^2`}</Tex>. They also get an extra <em>nonlinearity</em> (a bend such
          as ReLU, which turns negatives into 0) between them. Three 3×3 layers match one 7×7: <Tex>{String.raw`27C^2`}</Tex> against{" "}
          <Tex>{String.raw`49C^2`}</Tex>.
        </p>
        <Callout kind="note" title="Going deeper: the effective receptive field">
          <p>
            The formula gives the <em>theoretical</em> field. In practice the middle pixels matter much more, because they reach the output along many
            more paths. The influence fades towards the edges, roughly like a bell curve. So a large theoretical field does not guarantee that the
            network uses the whole area.
          </p>
        </Callout>
      </Section>

      <Section id="in-practice" title="A CNN end to end" eyebrow="In practice">
        <p>
          A typical CNN repeats a block: convolution, then <em>batch norm</em> (rescales the values so training is steadier), then <em>ReLU</em>. Every
          block or two, the maps get smaller and the channels grow. At the end, global pooling feeds one dense layer that scores each class.
        </p>
        <p>
          Early layers tend to find edges and colours, middle layers textures and parts, and late layers whole objects. In the code, <code>B</code> is
          the number of images handled together, and the comments show the shape after each step.
        </p>
        <CodeBlock
          title="A small CIFAR-style CNN (for 32×32 colour images), with the shape after each step"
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
        return self.head(x)                 # (B, 10) logits: one raw score per class

model = SmallCNN()
print(model.features[0].weight.shape)       # (C_out, C_in, k, k)
print(sum(p.numel() for p in model.parameters()))`}
          output={`torch.Size([32, 3, 3, 3])
94986`}
          highlightLines={[8, 16, 21]}
        />
        <CompareTable
          head={["Architecture", "Year", "Idea it is known for"]}
          rows={[
            ["LeNet-5", "1998", "Conv → pool → conv → pool → dense: the template, for reading digits"],
            ["AlexNet", "2012", "Deep CNN on GPUs with ReLU, dropout (switch off random units) and augmentation (altered copies of images); won the ImageNet contest by a wide margin"],
            ["VGG-16", "2014", "Only 3×3 convolutions, stacked deep: small filters, big receptive fields"],
            ["ResNet", "2015", "Skip connections y = x + F(x) (add the input back to the layers’ output) make 50–150+ layers trainable; 1×1 bottlenecks"],
            ["MobileNet", "2017", "Depthwise separable convolutions for phones: ~8–9× less arithmetic"],
          ]}
        />
        <SubHeading>Equivariance versus invariance</SubHeading>
        <p>
          You saw that moving the edge moved the 9. That is translation <strong>equivariance</strong>: shift the input, and the feature map shifts the
          same way. A label such as “cat” should not move at all. That is <strong>invariance</strong>: shift the input, and the answer stays.
        </p>
        <Trap
          title="“a CNN gives the same answer wherever the object is”"
          wrong="Convolution makes the network translation invariant, so a one-pixel shift cannot change the label."
          right="Convolution is equivariant. Pooling, strides and global average pooling make the network only roughly invariant, and a one-pixel shift can flip a prediction."
          why="With stride 2, a shift changes which positions get looked at. On the strip with stride 3, the edge was missed completely."
        />
        <Callout kind="note" title="Going deeper: aliasing">
          <p>
            Skipping positions can turn fine detail into a different-looking pattern, called <em>aliasing</em>. It is why strides break exact
            equivariance. Exact equivariance also fails near the picture’s border.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Output size of a convolution layer?", back: "⌊(n + 2p − k) ÷ s⌋ + 1\nn = input size, p = padding, k = filter size, s = stride." },
            { front: "Parameters in a convolution layer?", back: "(k × k × C_in + 1) × C_out\nImage height and width do not appear." },
            { front: "How does the receptive field grow, layer by layer?", back: "r = r + (k − 1) × d × J, then J = J × s\nStart with r = 1, J = 1." },
            { front: "Why does a convolution need so few weights?", back: "Each output looks only at a small window, and one filter is reused at every position (weight sharing)." },
            { front: "Why use two 3×3 layers instead of one 5×5?", back: "Same 5×5 receptive field, fewer weights (18C² against 25C²), and one more nonlinearity between them." },
            { front: "Is a CNN translation invariant?", back: "Not exactly. Convolution is equivariant: the map shifts with the input. Pooling and strides give only rough invariance." },
            { front: "A 3×3 filter on an RGB input has 9 weights?", back: "No. It covers all 3 channels: 27 weights plus 1 bias." },
            { front: "Filter [−1, +1] on 0 0 0 9 9 9?", back: "0 0 9 0 0\nIt responds only where the value changes." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/neuron-perceptron", title: "The neuron", why: "Each stop of a filter is a neuron: a weighted sum plus a bias." },
            { href: "/deep-learning/backpropagation", title: "Backpropagation", why: "How the filter weights are learned, and why max pooling passes the gradient to the winner." },
            { href: "/deep-learning/attention-transformers", title: "Attention and transformers", why: "Instead of a small window, each position can look at all the others." },
            { href: "/interpretability/saliency-gradcam", title: "Saliency and Grad-CAM", why: "Shows which pixels a CNN used for its answer." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Why convolution", body: "Small windows + shared weights: far fewer parameters, and a pattern is found wherever it is." },
            { title: "Output size", body: "⌊(n + 2p − k)/s⌋ + 1. Same padding for odd k at stride 1: p = (k − 1)/2." },
            { title: "Parameters", body: "(k²·C_in + 1)·C_out, whatever the image size. Weight shape (C_out, C_in, k, k)." },
            { title: "Pooling", body: "Nothing to learn. Max sends the gradient to the winner; average splits it. Global average pooling replaces flatten + big dense." },
            { title: "Receptive field", body: "r += (k − 1)·d·J, with J the product of earlier strides. Two 3×3 see as far as one 5×5, with fewer weights." },
            { title: "1×1 and depthwise", body: "1×1 mixes channels at each pixel. Depthwise separable = one k×k per channel + 1×1, up to about k² times cheaper." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why use convolutional layers instead of fully connected layers for images?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> far fewer weights, and the design matches how pictures work.
                </p>
                <p>
                  A convolution connects each output only to a small window (locality) and reuses the same filter at every position (weight sharing).
                  So it has (k²C_in + 1)C_out parameters for any image size. A dense layer on a 224×224×3 image needs about 150 million weights for only
                  1,000 neurons, and hundreds of billions if its output is as large as a 64-channel feature map. Weight sharing also gives translation
                  equivariance: a pattern learned in one place is detected everywhere. That built-in assumption (an <em>inductive bias</em>) means the
                  network needs fewer examples to learn.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "A 32×32×3 image goes through Conv2d(3, 16, kernel_size=5) with no padding and stride 1. What is the output shape and how many parameters does the layer have?",
            a: (
              <p>
                Output: ⌊(32 − 5)/1⌋ + 1 = 28, so 28×28×16 (or (B, 16, 28, 28) in PyTorch). Parameters: each filter has 5 × 5 × 3 = 75 weights plus one
                bias, so (75 + 1) · 16 = 1,216.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is a 1×1 convolution for?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it mixes channels at each pixel and changes how many there are, cheaply.
                </p>
                <p>
                  It applies the same small dense layer (C_in → C_out) to every pixel’s list of channel values. It does not look at neighbours. Uses:
                  bottlenecks that shrink channels before a costly 3×3 and expand them after (ResNet, Inception), the second (pointwise) half of a
                  depthwise separable convolution, adding a nonlinearity without changing height or width, and giving a class score to every pixel when
                  labelling each pixel of a picture (segmentation).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does backpropagation work through a max pooling layer?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> only the winner of each window gets the gradient.
                </p>
                <p>
                  Max pooling has no parameters. The forward pass records which element of each window was largest (the argmax). The backward pass sends
                  the whole incoming gradient to that position, and zero to the others, because the derivative of max is 1 for the winner and 0
                  otherwise. With overlapping windows, gradients that land on the same input are added. Average pooling instead gives each of the k×k
                  inputs g/k².
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Are CNNs translation invariant?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, only roughly.
                </p>
                <p>
                  Convolutions are translation <em>equivariant</em> (shifting the input shifts the feature map), not invariant. Rough invariance comes
                  from pooling and global average pooling. It is far from exact: strided convolutions and pooling keep only some positions, so a
                  one-pixel shift changes which ones are sampled (aliasing) and can change the prediction. Zero padding also lets the network work out
                  where it is near the borders. Training on randomly shifted and cropped images makes the network more invariant.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why stack two 3×3 convolutions instead of using one 5×5?",
            a: (
              <p>
                Same receptive field (5×5), fewer parameters and more nonlinearity. With C channels in and out, one 5×5 layer has 25C² weights. Two
                3×3 layers have 2 · 9C² = 18C², a 28% saving, and the ReLU between them lets the pair express more complex patterns. Three 3×3 layers
                match a 7×7 field with 27C² instead of 49C². This was the central design choice of VGG and is now common.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Compute the receptive field of conv3(s=1) → conv3(s=2) → conv3(s=1) → conv3(s=2).",
            a: (
              <p>
                Use r ← r + (k − 1)·J, then J ← J·s. Start r = 1, J = 1. Layer 1: r = 1 + 2·1 = 3, J = 1. Layer 2: r = 3 + 2·1 = 5, J = 2. Layer 3: r = 5
                + 2·2 = 9, J = 2. Layer 4: r = 9 + 2·2 = 13, J = 4. So each final unit sees a 13×13 patch, and neighbouring final units are 4 pixels
                apart.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How much compute does a depthwise separable convolution save?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 8 to 9 times for 3×3 filters with many channels.
                </p>
                <p>
                  A standard k×k convolution costs H·W·k²·C_in·C_out multiply-adds (one multiplication and one addition each), where H×W is the output
                  size. The separable version does a k×k filter per channel (H·W·k²·C_in) and then a 1×1 convolution (H·W·C_in·C_out). The ratio is
                  (k²C_in + C_in·C_out)/(k²·C_in·C_out) = 1/C_out + 1/k². For k = 3 and C_out = 128 that is about 0.119, roughly 8.4× cheaper, with a
                  small accuracy cost. MobileNet and EfficientNet use it.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
