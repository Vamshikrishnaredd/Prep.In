import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CoverIt, GradCamByHand, SanityCheck, ThreeMaps } from "./widgets/saliency-gradcam";

/** A picture with one part covered, the score falling, and the heat map that results. */
function ThumbPicture() {
  return (
    <svg
      viewBox="0 0 260 120"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A face with one eye covered by a grey square, a score bar that has fallen, and a heat map that is bright where the eyes and mouth are"
    >
      <rect x={6} y={14} width={80} height={80} rx={6} fill="#18181b" />
      <circle cx={28} cy={40} r={7} fill="#fafafa" />
      <circle cx={64} cy={40} r={7} fill="#fafafa" />
      <path d="M 26 68 Q 46 82 66 68" fill="none" stroke="#fafafa" strokeWidth={5} strokeLinecap="round" />
      <rect x={52} y={28} width={24} height={24} fill="#71717a" stroke="#ea580c" strokeWidth={3} />
      <text x={46} y={112} fontSize={11} textAnchor="middle" fill="#71717a">
        cover a part
      </text>
      <rect x={110} y={20} width={16} height={70} fill="none" stroke="#a1a1aa" />
      <rect x={110} y={28} width={16} height={62} fill="#a5b4fc" />
      <rect x={134} y={20} width={16} height={70} fill="none" stroke="#a1a1aa" />
      <rect x={134} y={52} width={16} height={38} fill="#4f46e5" />
      <text x={130} y={112} fontSize={11} textAnchor="middle" fill="#71717a">
        score falls
      </text>
      <rect x={174} y={14} width={80} height={80} rx={6} fill="#27272a" />
      <circle cx={196} cy={40} r={11} fill="#f97316" />
      <circle cx={232} cy={40} r={11} fill="#f97316" />
      <path d="M 194 68 Q 214 82 234 68" fill="none" stroke="#fbbf24" strokeWidth={9} strokeLinecap="round" />
      <text x={214} y={112} fontSize={11} textAnchor="middle" fill="#71717a">
        heat map
      </text>
    </svg>
  );
}

export default function SaliencyGradcam() {
  return (
    <>
      <Lead>
        <p>
          Your friend looks at a photo and says, “That is Ravi.” Which part of the photo told them? You can find out. Cover the hair with your thumb
          and ask again. Then cover the eyes. When your friend stops being sure, your thumb is on something important.
        </p>
        <p>
          A network that reads pictures can be questioned in the same way. This lesson starts with the thumb. Then it shows three faster or sharper
          tricks, and a test that tells you when a pretty answer is fake.
        </p>
      </Lead>

      <BigIdea
        hook="To explain a picture model, change the picture a little and watch the score. What moves the score is what the model is using."
        because="A network is a long calculation from pixel values to a score. A pixel matters to that calculation only if changing it changes the result."
      >
        <ThumbPicture />
      </BigIdea>

      <Section id="by-hand" title="A network with nine pixels" eyebrow="Start here">
        <p>
          A grey picture is a grid of numbers. Each small square is a <strong>pixel</strong>, and its number says how bright it is. Here 0 is black
          and 5 is the brightest. Our picture has 3 × 3 pixels.
        </p>
        <p>
          Our tiny “network” has one <strong>weight</strong> for each pixel. A weight says how much that pixel counts. The score is each pixel times
          its weight, all added up.
        </p>
        <CompareTable head={["The picture", "", ""]} rows={[["5", "3", "0"], ["0", "2", "0"], ["2", "1", "0"]]} />
        <CompareTable head={["The weights", "", ""]} rows={[["0", "1", "0"], ["0", "3", "0"], ["−1", "1", "0"]]} />
        <p>
          Score = 3×1 + 2×3 + 2×(−1) + 1×1 = <strong>8</strong>. All other pixels are multiplied by 0 or are 0 themselves.
        </p>
        <QuickCheck
          kind="predict"
          question="You will cover one pixel (make it 0). Covering which pixel makes the score fall the most?"
          options={["The brightest one, the 5 in the top left corner", "The 2 in the very centre", "The 3 at the top middle", "The 2 in the bottom left corner"]}
          answer={1}
          explanation="The centre. Without it the score is 2, a fall of 6. The bright 5 has weight 0, so covering it changes nothing. Bright is not the same as important."
        />
        <p>Now cover each pixel in turn, one at a time, and write down how far the score falls.</p>
        <CompareTable
          head={["Covered pixel", "New score", "Fall"]}
          rows={[
            ["top middle", "5", "3"],
            ["centre", "2", "6"],
            ["bottom left", "10", "−2"],
            ["bottom middle", "7", "1"],
            ["any other", "8", "0"],
          ]}
        />
        <p>Put each fall back where its pixel was. You get a picture of what matters:</p>
        <CompareTable head={["The falls", "", ""]} rows={[["0", "3", "0"], ["0", "6", "0"], ["−2", "1", "0"]]} caption="A negative fall means the score went up when the pixel was covered." />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The number the network gives", "score (for a class, before it becomes a chance: the logit)"],
            ["Hiding part of the picture", "occlusion"],
            ["The picture of the falls", "occlusion map, a kind of heat map"],
            ["The share of the score given to each pixel", "attribution"],
          ]}
        />
      </Section>

      <Section id="occlusion" title="Occlusion: the thumb test on a bigger picture" eyebrow="Method 1">
        <p>
          Real pictures have thousands of pixels, and one missing pixel hardly matters. So we cover a whole square <strong>patch</strong> with grey. We
          slide it across the picture and record the fall each time. Zeiler and Fergus used this test to study image networks.
        </p>
        <p>
          The network below has a <strong>convolution layer</strong>. That means a small 3 × 3 window of weights, called a <strong>filter</strong>, is
          slid over the whole picture. One filter here reacts to bright square blobs (eyes). The other reacts to flat bright lines (a mouth). Drag the
          patch, or press <strong>Sweep</strong>. Watch when the score falls.
        </p>
        <CoverIt />
        <p>
          Notice two things. A 2 × 2 patch on one eye lowers the score from 98.2% to 88.1%. A 4 × 4 patch over the mouth lowers it to 50.0%. So the
          patch size changes the map: a small patch gives finer detail but smaller falls.
        </p>
        <Callout kind="note" title="Going deeper: the price of occlusion">
          <p>
            Every patch position needs one full run of the network (a <strong>forward pass</strong>). A 224 × 224 photo with a patch moved 8 pixels at
            a time needs several hundred runs. The grey colour is a choice too. A grey square may itself look like something to the network.
          </p>
        </Callout>
      </Section>

      <Section id="saliency" title="Saliency: ask for the slope instead" eyebrow="Method 2">
        <p>
          Covering is slow. Here is a faster question. “If this pixel got a tiny bit brighter, how much would the score move?” The answer is a{" "}
          <strong>slope</strong>: change in score ÷ change in pixel. The slope of the score with respect to one pixel is called the{" "}
          <strong>gradient</strong> for that pixel.
        </p>
        <p>
          In our nine-pixel network, the slope of each pixel is its weight. Training a network uses <strong>backpropagation</strong>: one sweep from
          the output back to the start that finds many slopes together. The same sweep, continued down to the pixels, gives every pixel its slope in
          one <strong>backward pass</strong>.
        </p>
        <p>
          A picture of all these slopes is a <strong>saliency map</strong> (salient means “stands out”). Simonyan and colleagues proposed it for image
          networks in 2013.
        </p>
        <Formula
          label="Gradient saliency and gradient × input"
          tex={String.raw`S_i = \left|\frac{\partial F(x)}{\partial x_i}\right|, \qquad A_i = x_i \cdot \frac{\partial F(x)}{\partial x_i}`}
          where={[
            [String.raw`F(x)`, "the score the network gives to picture x"],
            [String.raw`x_i`, "the value of pixel i"],
            [String.raw`\partial F / \partial x_i`, "the slope: how fast the score moves when pixel i moves"],
            [String.raw`S_i`, "saliency: the size of the slope, ignoring its sign"],
            [String.raw`A_i`, "gradient × input: the slope times the pixel value"],
          ]}
        >
          <strong>In words:</strong> saliency is how steep the score is at each pixel. Gradient × input multiplies that by how much pixel there is. For
          the centre pixel: slope 3, value 2, so 3 × 2 = 6. That equals the occlusion fall, because this score is a plain weighted sum.
        </Formula>
        <p>Real networks are not plain sums, and then the slope can mislead in two ways.</p>
        <SubHeading>Problem 1: noise</SubHeading>
        <p>
          A network&apos;s score can have many tiny wiggles. Take one input x and the score x + 0.1 × sin(20x). At x = 1.00 the slope is{" "}
          <strong>1.82</strong>. At x = 1.05 it is <strong>−0.10</strong>. The score itself barely moved, from 1.09 to 1.13. In a picture, this makes
          saliency maps look like salt and pepper.
        </p>
        <SubHeading>Problem 2: saturation</SubHeading>
        <p>
          A score often stops growing once the network is sure. Take the score min(1, x): it rises with x until 1, then stays flat. At x = 3 the slope
          is <strong>0</strong>. Yet x is the whole reason the score is 1. This flat stretch is called <strong>saturation</strong>. A{" "}
          <strong>sigmoid</strong> (the S-shaped curve that turns a score into a chance between 0 and 1) does the same: at input 8 its slope is only
          0.0003.
        </p>
        <Trap
          title="“a slope of zero means the pixel does not matter”"
          wrong="The score is min(1, x) and x = 3. The slope is 0, so x gets no credit."
          right="Remove x (set it to 0) and the score drops from 1 to 0. x gets all the credit."
          why="A slope only describes a tiny step from where you are. It says nothing about the long way from an empty input to this one."
        />
      </Section>

      <Section id="integrated-gradients" title="Integrated gradients: add up the slopes on the way" eyebrow="Method 3">
        <p>
          Think of filling a glass until it overflows. At the end, one more drop changes nothing. But the drops you poured earlier did fill the glass.
          So look at the whole pour, not only the last drop.
        </p>
        <p>
          The method: start from an empty (black) picture. Move to the real picture in small steps. Read the slope at each step and average the slopes.
          Multiply by how much the input changed. This is <strong>integrated gradients</strong> (Sundararajan, Taly and Yan, 2017). The starting
          picture is called the <strong>baseline</strong>.
        </p>
        <QuickCheck
          kind="predict"
          question="The score is min(1, x) and the real input is x = 2. The slope there is 0. You walk from x = 0 to x = 2 and average the slopes. What credit does x get?"
          options={["0, because the slope at x = 2 is 0", "1, the whole score", "2, the value of x", "0.5"]}
          answer={1}
          explanation="1. Half of the walk is on the rising part (slope 1) and half is flat (slope 0). The average is 0.5, and 0.5 × 2 = 1. The table below shows the four steps."
        />
        <CompareTable
          head={["Step", "x", "Slope"]}
          rows={[
            ["1", "0.25", "1"],
            ["2", "0.75", "1"],
            ["3", "1.25", "0"],
            ["4", "1.75", "0"],
            ["Average", "", "0.5"],
          ]}
          caption="The middle of each of four equal steps from 0 to 2."
        />
        <p>
          Credit = average slope × change in x = 0.5 × 2 = <strong>1</strong>. The score at x = 2 is 1 and at x = 0 it is 0. The credit matches the
          rise exactly.
        </p>
        <Formula
          label="Integrated gradients"
          tex={String.raw`\text{IG}_i = (x_i - x'_i)\int_0^1 \frac{\partial F\big(x' + \alpha (x - x')\big)}{\partial x_i}\,d\alpha`}
          where={[
            [String.raw`x`, "the real picture"],
            [String.raw`x'`, "the baseline, here the black picture"],
            [String.raw`\alpha`, "how far along the walk: 0 is the baseline, 1 is the real picture"],
            [String.raw`\int_0^1 \dots d\alpha`, "the average of the slope over the whole walk"],
          ]}
        >
          <strong>In words:</strong> (pixel − baseline pixel) × average slope along the straight walk. In the example: (2 − 0) × 0.5 = 1. A computer
          takes the average over, say, 50 to 300 steps.
        </Formula>
        <p>
          The parts always add up to score(picture) − score(baseline). This promise is called <strong>completeness</strong>, and it is a free check on
          your code. If the two numbers differ, use more steps.
        </p>
        <p>
          The baseline matters. With a black baseline, a black pixel has x − x′ = 0, so it always gets no credit, even if its darkness is the clue.
          Another baseline (white, blurred, or an average of several) can give a different map. Say which one you used.
        </p>
        <p>
          <strong>SmoothGrad</strong> (Smilkov and colleagues, 2017) attacks the noise instead. Make several copies of the picture with a little random
          noise, take the gradient map of each, and average them. In our wiggly example, the average slope between 0.85 and 1.15 is about 1.04, the
          real trend.
        </p>
        <p>
          Now compare the maps on the face. This network ends in a sigmoid and is very sure (98.2%), so it is saturated. Choose each method and watch
          the line “Sum of all parts”. Then choose <strong>Integrated</strong> and move the steps slider.
        </p>
        <ThreeMaps />
        <p>
          Gradient × input hands out only 31.8 points. The score actually rose by 96.4 points from the black picture. Integrated gradients with 50
          steps hands out 96.4. With 2 steps it hands out far too much, because two readings are a poor average.
        </p>
      </Section>

      <Section id="grad-cam" title="Grad-CAM: where did it look for this class?" eyebrow="Method 4">
        <p>
          Picture a team of spotters. One marks every eye it sees, another marks every mouth. Then a judge decides how much each spotter&apos;s marks
          count for the question asked.
        </p>
        <p>
          In a <strong>CNN</strong> (convolutional neural network) the spotters are filters. Each filter produces its own grid showing where it fired.
          That grid is a <strong>feature map</strong>. A <strong>class</strong> is one of the answers the network can give, such as “cat” or “smile”.
          <strong> Grad-CAM</strong> (Selvaraju and colleagues, 2017) combines the feature maps of the <em>last</em> convolution layer.
        </p>
        <p>Here are two feature maps, 3 × 3 each, for the question “is this a smile?”.</p>
        <CompareTable head={["Eye map", "", ""]} rows={[["3", "0", "3"], ["0", "0", "0"], ["0", "0", "0"]]} />
        <CompareTable head={["Mouth map", "", ""]} rows={[["0", "0", "0"], ["1", "0", "1"], ["0", "2", "0"]]} />
        <StepsList
          items={[
            {
              title: "Ask how much each map counts",
              body: "Take the slope of the smile score for every cell of a map, and average them. Here every mouth cell has slope 2 and every eye cell has slope −1. So the weights are mouth 2, eyes −1.",
            },
            { title: "Add the maps with those weights", body: "2 × mouth map − 1 × eye map. The top corners become −3, the rest is 2 × the mouth map." },
            { title: "Set the negatives to 0", body: "The −3 cells disappear. This step is called ReLU. We keep only what speaks for the class." },
            { title: "Stretch to the picture size", body: "Enlarge the small grid smoothly and lay it over the photo as coloured light." },
          ]}
        />
        <CompareTable head={["Light for smile", "", ""]} rows={[["0", "0", "0"], ["2", "0", "2"], ["0", "4", "0"]]} caption="The light has the shape of a smile." />
        <p>
          Now ask “is this a pair of glasses?” with weights eyes 2, mouth −1. The result is 6 in the two top corners and 0 elsewhere. Same maps,
          different weights, and the light moves. We say Grad-CAM is <strong>class-specific</strong>.
        </p>
        <Formula
          label="Grad-CAM"
          tex={String.raw`\alpha_k^c = \frac{1}{Z}\sum_{u,v}\frac{\partial y^c}{\partial A^k_{uv}}, \qquad L^c = \text{ReLU}\Big(\sum_k \alpha_k^c A^k\Big)`}
          where={[
            [String.raw`y^c`, "the score of class c, before softmax turns scores into chances"],
            [String.raw`A^k`, "feature map number k"],
            [String.raw`A^k_{uv}`, "its cell in row u, column v"],
            [String.raw`Z`, "the number of cells in one map"],
            [String.raw`\alpha_k^c`, "the weight of map k for class c"],
            [String.raw`L^c`, "the coarse light for class c"],
          ]}
        >
          <strong>In words:</strong> weight of a map = average slope of the class score over its cells. Add the weighted maps, then drop the negatives.
          In a deep network the slopes differ from cell to cell, which is why we average them.
        </Formula>
        <p>
          Below, the same face goes through the two filters. Their maps are shrunk to 8 × 8. Switch the class and watch the weights and the light.
        </p>
        <GradCamByHand />
        <p>
          The light is soft and blocky. That is the price. Deep layers have small grids, often 7 × 7 or 14 × 14, for a whole photo. So Grad-CAM tells
          you the region, not the exact pixels.
        </p>
      </Section>

      <Section id="which-one" title="Which one should you use?" eyebrow="Compare">
        <CompareTable
          head={["Method", "What you need", "How sharp", "How fast", "Watch out for"]}
          rows={[
            ["Occlusion", "Only inputs and scores", "Patch sized", "Slow: a run per spot", "Patch size and colour"],
            ["Gradient", "The network's slopes", "Per pixel", "One backward pass", "Noise, saturation"],
            ["Integrated gradients", "Slopes and a baseline", "Per pixel", "One pass per step", "The baseline choice"],
            ["Grad-CAM", "A convolution layer", "Coarse region", "One backward pass", "Misses fine detail"],
          ]}
        />
        <p>
          Occlusion treats the model as a <strong>black box</strong>: it only needs inputs and scores. The other three look inside. A common habit is to
          start with Grad-CAM for “where”, then check the claim with occlusion.
        </p>
        <SubHeading>The same ideas in PyTorch</SubHeading>
        <p>
          This reuses the nine-pixel picture. One change: the score may not go above 6, so this network saturates. Its saliency is all zeros.
          Integrated gradients still shares out the 6. In real projects the library <code>captum</code> offers these methods ready made.
        </p>
        <CodeBlock
          title="Saliency and integrated gradients"
          code={`import torch

# the 3 x 3 picture and the weights from the by-hand example
x = torch.tensor([[5., 3, 0], [0, 2, 0], [2, 1, 0]])
W = torch.tensor([[0., 1, 0], [0, 3, 0], [-1, 1, 0]])

def net(pic):                      # weighted sum, but never above 6
    s = (W * pic).sum()
    return 6 - torch.relu(6 - s)

def slopes(pic):                   # one backward pass: all 9 slopes
    pic = pic.clone().requires_grad_(True)
    net(pic).backward()
    return pic.grad

saliency = slopes(x).abs()
print("score:", net(x).item())
print("largest saliency:", saliency.max().item())

base = torch.zeros_like(x)         # the empty (black) picture
steps = 100
total = torch.zeros_like(x)
for k in range(steps):             # walk from empty to real
    a = (k + 0.5) / steps
    total += slopes(base + a * (x - base))
ig = (x - base) * total / steps

print("integrated gradients:")
print(ig)
print("sum of parts:", round(ig.sum().item(), 4))
print("score difference:", (net(x) - net(base)).item())`}
          output={`score: 6.0
largest saliency: 0.0
integrated gradients:
tensor([[ 0.0000,  2.2500,  0.0000],
        [ 0.0000,  4.5000,  0.0000],
        [-1.5000,  0.7500,  0.0000]])
sum of parts: 6.0
score difference: 6.0`}
        />
      </Section>

      <Section id="sanity" title="A beautiful map can be wrong" eyebrow="The warning">
        <p>
          Imagine a weather forecast that reads the same whatever the sky does. It may sound sensible, but it tells you nothing. A map that looks the
          same whatever the network learned is just as empty.
        </p>
        <p>
          Adebayo and colleagues proposed a <strong>sanity check</strong> in 2018. Replace the trained weights with random ones and draw the map again.
          An honest method must change a lot. If the map hardly changes, it is mostly drawing the edges of the picture. In their tests some popular
          methods, such as Guided Backpropagation, barely changed. Plain gradients and Grad-CAM did change.
        </p>
        <QuickCheck
          kind="predict"
          question="A method draws a crisp outline of the face on the trained network. You randomise every weight and the outline stays. What have you learned?"
          options={["The network is very robust", "The method is mostly showing the picture, not the model", "The network truly relies on the outline", "Nothing, random networks cannot be explained"]}
          answer={1}
          explanation="The model was destroyed and the explanation did not notice. So the explanation does not depend on the model much. Try it below."
        />
        <p>
          Press <strong>Randomise the weights</strong> a few times. Watch which map changes. The “edge drawer” is a fake method: it only marks where
          the brightness changes.
        </p>
        <SanityCheck />
        <p>
          Run a second test on any map. Hide the brightest region and run the network again. If the score barely falls, the map pointed at the wrong
          place. And remember: a map says <strong>where</strong>, not <strong>why</strong>. A light on a dog&apos;s head does not say whether the
          network used the ear shape, the fur colour or the collar. It explains the model, not the world.
        </p>
        <Trap
          title="“the map outlines the cat, so the model recognises cats properly”"
          wrong="The heat map follows the cat's outline and looks convincing. Ship the model."
          right="Run the random-weights check. Then hide the lit region and see whether the score falls. Also inspect wrong answers and odd photos."
          why="Our eyes like sharp outlines. A method can produce them from the photo alone."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is an occlusion map?", back: "Cover one part at a time, record how far the score falls, and place each fall where the cover was. It only needs inputs and scores." },
            { front: "The formula for integrated gradients, in words?", back: "(input − baseline) × the average slope of the score along the straight walk from the baseline to the input." },
            { front: "How is Grad-CAM computed?", back: "Weight each last-layer feature map by the average gradient of the class score over it, add the maps, apply ReLU, stretch to the image size." },
            { front: "Why can a plain gradient give an important pixel zero credit?", back: "Saturation: the score is already flat there, so a tiny change does nothing, even though the pixel caused the high score." },
            { front: "Why is Grad-CAM coarse?", back: "It works on the feature maps of the last convolution layer, which are small grids (often 7×7), then stretches them to the photo." },
            { front: "The saliency map looks just like the object. Is it trustworthy?", back: "Not proven. Randomise the weights: if the map barely changes, it is showing image edges, not what the model learned." },
            { front: "Do integrated gradients need no choices from you?", back: "Wrong. You choose the baseline and the number of steps. A black baseline gives black pixels no credit." },
            { front: "Score min(1, x), baseline 0, x = 2. Gradient and IG?", back: "Gradient at x = 2: 0. Integrated gradients: average slope 0.5 × change 2 = 1." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/cnns", title: "Convolutional networks", why: "Where filters and feature maps, the raw material of Grad-CAM, come from." },
            { href: "/deep-learning/backpropagation", title: "Backpropagation", why: "The same backward pass gives the slopes of pixels instead of weights." },
            { href: "/interpretability/lime", title: "LIME", why: "Also switches parts of an image off and watches the score, treating the model as a black box." },
            { href: "/interpretability/shapley-values", title: "Shapley values", why: "The same completeness promise: the parts add up to the change in the prediction." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Occlusion", body: "Cover a patch, measure the fall, repeat. Works on any model. Slow, and depends on patch size and fill." },
            { title: "Gradient saliency", body: "Size of ∂score/∂pixel. One backward pass. Noisy, and near zero where the score is saturated." },
            { title: "Integrated gradients", body: "(x − baseline) × average gradient on the path. Completeness: parts add up to F(x) − F(baseline)." },
            { title: "SmoothGrad", body: "Average the gradient maps of several noisy copies to calm the speckle." },
            { title: "Grad-CAM", body: "ReLU of the feature maps weighted by average gradients. Class-specific and coarse." },
            { title: "Trust, but test", body: "Randomise the weights; hide the bright region. A map says where the model looked, not why." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a saliency map and how do you compute it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a picture showing how sensitive the score is to each pixel.
                </p>
                <p>
                  Run the image forward, then backpropagate the class score (usually the logit) to the input. Take the absolute value of the gradient,
                  and for colour images the maximum over the three colour channels. It costs one forward and one backward pass. It describes local
                  sensitivity, not how much each pixel contributed.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How would you explain an image model that you can only call through an API?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> with occlusion, or LIME: change the input and watch the output.
                </p>
                <p>
                  Gradient methods need access to the network. Occlusion only needs scores. Slide a patch over the image, record the fall in the class
                  score, and try more than one patch size and fill colour. Mind the number of calls.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What problem do integrated gradients solve, and what is the completeness property?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they give credit even where the final slope is flat, and the credits add up to the change in score.
                </p>
                <p>
                  Saturated units make the gradient at the input close to zero. Integrated gradients averages gradients along a straight path from a
                  baseline to the input and multiplies by (x − x′). Completeness: Σ IGᵢ = F(x) − F(x′). The paper also states sensitivity (a feature
                  that changes the output gets credit) and implementation invariance (two networks computing the same function get the same
                  attributions). Weaknesses: the baseline and step count are your choices.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Walk me through Grad-CAM. Why the ReLU, and why the last convolution layer?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> weight the last feature maps by how much the class score depends on them, and keep the positive part.
                </p>
                <p>
                  Compute the gradient of the class score (before softmax) with respect to each map, average it over the cells to get one weight, take
                  the weighted sum, apply ReLU and upsample. ReLU keeps only evidence for the class; negative cells usually belong to other classes.
                  The last convolution layer has the most meaningful features while still keeping positions. Fully connected layers have lost the
                  layout. The cost is low resolution. Guided Grad-CAM adds sharpness, but its sharp part can fail sanity checks.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Your Grad-CAM for 'wolf' lights up the snow. What do you conclude and do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the model may be using the background as a shortcut. Test that before you believe it.
                </p>
                <p>
                  Occlude or replace the snow and see whether the wolf score falls. Check wolves without snow and dogs on snow. If confirmed, the
                  training data has a spurious correlation: collect counterexamples, augment or crop backgrounds, and re-evaluate by group. The map
                  alone is a hint, not proof.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How do you check that an attribution method is telling you something about the model?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> break the model and expect the map to break; remove what the map marks and expect the score to fall.
                </p>
                <p>
                  Model randomisation test (Adebayo et al., 2018): randomise weights, all at once or layer by layer from the top, and compare maps with
                  a similarity measure. Data randomisation test: retrain on shuffled labels. Deletion test: remove pixels in order of attribution and
                  watch the score, compared with removing random pixels. Note that deleted pixels create unusual images, which can itself move the
                  score.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "For a model with a saturating output, compare gradient × input with integrated gradients.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> gradient × input reads the slope at one point, so saturation shrinks it. Integrated gradients reads the
                  whole path.
                </p>
                <p>
                  For a linear model with a zero baseline the two are identical: <Tex>{String.raw`w_i x_i`}</Tex>. With F(x) = min(1, x) at x = 2,
                  gradient × input gives 0 and integrated gradients gives 1. The path costs one gradient per step, so 50 to 300 times more. Check
                  convergence with the completeness gap. The straight path can pass through images the network never saw.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
