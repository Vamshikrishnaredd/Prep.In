import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ClipFigure, ForwardFigure, GuidanceFigure, LatentFigure, PatchFigure, ReverseFigure } from "./widgets/diffusion-models";

function noiseDots(count: number, x0: number, seed: number) {
  const out: { x: number; y: number }[] = [];
  let s = seed;
  for (let i = 0; i < count; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const x = x0 + 2 + ((s >>> 8) % 50);
    s = (s * 1664525 + 1013904223) >>> 0;
    const y = 26 + 2 + ((s >>> 8) % 50);
    out.push({ x, y });
  }
  return out;
}

function DiffusionPicture() {
  const xs = [4, 70, 136, 202];
  const fade = [1, 0.7, 0.35, 0];
  const counts = [0, 12, 34, 80];
  return (
    <svg viewBox="0 0 260 120" className="h-auto w-full max-w-sm" role="img" aria-label="Four squares from a clear circle to pure noise, with an arrow to add noise going right and an arrow to remove noise going left">
      <text x="130" y="9" textAnchor="middle" fontSize="9" fill="currentColor">add noise (fixed recipe)</text>
      <line x1="30" y1="15" x2="228" y2="15" stroke="currentColor" strokeWidth="1.5" />
      <polygon points="232,15 224,11 224,19" fill="currentColor" />
      {xs.map((x, i) => (
        <g key={x}>
          <rect x={x} y={26} width={54} height={54} rx={3} fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx={x + 27} cy={53} r={16} fill="#3b82f6" opacity={fade[i]} />
          {noiseDots(counts[i], x, 7 + i * 31).map((d, k) => (
            <circle key={k} cx={d.x} cy={d.y} r={1.5} fill="currentColor" opacity={0.55} />
          ))}
        </g>
      ))}
      <line x1="232" y1="92" x2="34" y2="92" stroke="#e8793a" strokeWidth="1.5" />
      <polygon points="30,92 38,88 38,96" fill="#e8793a" />
      <text x="130" y="111" textAnchor="middle" fontSize="9" fill="#e8793a">remove noise (what the model learns)</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Think of an old photo covered in dust specks. If you know where the specks are, you can take them off again. Tools such as Stable Diffusion use
          this idea to draw a new picture from a sentence. This lesson shows how: start from nothing but specks, and clean them away a little at a time.
        </p>
      </Lead>

      <BigIdea
        hook="To generate, learn to clean: add noise (random specks) until the picture is gone, then train a model to undo one small step of noise at a time."
        because="Going from nothing to a perfect picture in one jump is too hard. Going from a slightly noisy picture to a slightly less noisy one is an easy, well-defined job, and a long chain of easy jobs adds up to generation."
        mnemonic="Noise in is easy and free. Noise out is what we learn."
      >
        <DiffusionPicture />
      </BigIdea>

      <Section id="by-hand" title="Four grey squares and some specks" eyebrow="Start here">
        <p>
          A tiny picture has four grey squares. Their brightness is 8, 8, 2, 2: two light, then two dark. Now add a random “speck” to each square: +1,
          −1, +2, −2. We mix like this: keep 0.8 of the picture and add 0.6 of the speck.
        </p>
        <QuickCheck
          kind="predict"
          question="We want a program that learns to clean such pictures. What do we usually ask it to guess?"
          options={["The clean picture: 8, 8, 2, 2", "The specks that were added", "An even more speckled picture"]}
          answer={1}
          explanation="Usually the specks. Once you have them, simple arithmetic gives back the picture. The table shows the mixing and the undoing."
        />
        <CompareTable
          head={["Square", "1", "2", "3", "4"]}
          rows={[
            ["Picture", "8", "8", "2", "2"],
            ["Speck", "+1", "−1", "+2", "−2"],
            ["0.8 × picture", "6.4", "6.4", "1.6", "1.6"],
            ["0.6 × speck", "+0.6", "−0.6", "+1.2", "−1.2"],
            ["Mixed (sum)", "7.0", "5.8", "2.8", "0.4"],
            ["Undone", "8", "8", "2", "2"],
          ]}
          caption="Undone = (mixed − 0.6 × speck) ÷ 0.8. For square 1: (7.0 − 0.6) ÷ 0.8 = 8."
        />
        <p>
          A wrong guess gives a wrong picture. Guess “no speck” for square 1 and you get 7.0 ÷ 0.8 = 8.75, not 8. After one mix you can still see the
          pattern. Mix again and again, with new specks each time. The picture’s share becomes 0.8 × 0.8 × …, which is only about 0.01 after 20 steps.
          By then you see only specks.
        </p>
        <p>Two more things come later: asking for a certain kind of picture, and shrinking a picture before working on it.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The clean picture, 8, 8, 2, 2", "clean data", "x₀"],
            ["The random specks", "noise", "ε (“epsilon”)"],
            ["The mixed picture", "noisy data at step t", "x_t"],
            ["Adding specks step by step", "forward process", ""],
            ["Taking specks away step by step", "reverse process, or denoising", ""],
            ["The shares 0.8 and 0.6 for every step", "noise schedule", "√ᾱ_t, √(1−ᾱ_t)"],
            ["Making a new picture from only specks", "sampling", ""],
            ["Asking for a certain kind of picture", "guidance", "w"],
            ["The shrunken picture", "latent", ""],
          ]}
        />
      </Section>

      <Section id="idea" title="Generating is hard. Denoising is easier." eyebrow="Basics">
        <p>
          Drawing every pixel (dot) of a new face in one go is very hard. Cleaning a slightly fuzzy face a bit is much easier. You can also <em>make</em>{" "}
          the training examples yourself: take any real picture and add fuzz.
        </p>
        <p>Models that work this way are called diffusion models. They have two halves.</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Forward process (noising).</strong> Take a real data point and add a little <em>Gaussian noise</em>: random numbers from the bell
            curve, mostly near 0. Do this for T steps (T is the number of steps, often 1,000). By the end the picture is gone and only noise is left.
            Nothing is learned here. It is a fixed recipe.
          </li>
          <li>
            <strong>Reverse process (denoising).</strong> Start from pure noise and remove a little at each step, T times. A <em>neural network</em> does
            the cleaning. That is a program with many adjustable numbers, learned from examples. It is the only trained part here. Start it from fresh
            noise and a brand-new sample comes out.
          </li>
        </ul>
        <p>
          To keep things visible we use a toy instead of images. The data is a cloud of points on a flat chart (2-D), in four small blobs on a ring. A
          “sample” is one point. Everything below is really computed on that data.
        </p>
        <SubHeading>The forward process in one formula</SubHeading>
        <p>
          You do not have to add noise 500 times to get the 500th noisy version. Gaussian noise adds up neatly, so there is a shortcut straight to any
          step t:
        </p>
        <Formula
          tex={String.raw`x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon,\qquad \varepsilon\sim\mathcal N(0,I)`}
          where={[
            [String.raw`x_0`, "the clean data point"],
            [String.raw`x_t`, "the noisy point after t steps"],
            [String.raw`\varepsilon`, "one draw of standard Gaussian noise"],
            [String.raw`\sim\mathcal N(0,I)`, "drawn from the bell curve with mean 0 and spread 1, separately for each number (I means “no links between them”)"],
            [String.raw`\bar\alpha_t`, "say “alpha-bar”: a number that falls from 1 (step 0) toward 0 (step T), set by the schedule"],
            [String.raw`\sqrt{\ }`, "square root; these two roots are the share of picture kept and the share of noise added"],
          ]}
        >
          <p>
            <strong>In words:</strong> shrink the picture and add some noise. With <Tex>{String.raw`\bar\alpha_t=0.64`}</Tex> the shares are √0.64 =
            0.8 and √0.36 = 0.6. Square 1 becomes 0.8 × 8 + 0.6 × 1 = 7.0.
          </p>
          <p>
            The two shares always satisfy share² + share² = 1 (here 0.64 + 0.36). So the cloud never blows up: as the picture fades, noise takes its
            place.
          </p>
        </Formula>
        <Callout kind="note" title="Going deeper: the schedule used here">
          <p>
            Each step adds a small amount of noise, <Tex>{String.raw`\beta_t`}</Tex> (“beta”). It grows in a straight line from 0.0001 to 0.02 over T =
            1,000 steps. Then <Tex>{String.raw`\bar\alpha_t=\prod_{i\le t}(1-\beta_i)`}</Tex>, where <Tex>{String.raw`\prod`}</Tex> means “multiply
            all of these together”. Real steps are far smaller than the 0.8 and 0.6 in our hand example.
          </p>
        </Callout>
        <p>
          Below, drag t from 0 to 1,000 and watch the blobs. At first they only get fuzzy. Around t = 500 only{" "}
          <Tex>{String.raw`\sqrt{\bar\alpha_t}\approx 0.28`}</Tex> of the picture (the “signal”) is left, and the blobs have merged. At t = 1,000 the
          share is 0.006. You see a round cloud of noise. The spread readout settles at 1, the spread of pure noise.
        </p>
        <ForwardFigure />
      </Section>

      <Section id="reverse" title="Reverse: start from noise, clean step by step" eyebrow="Core">
        <p>
          Now run the film backwards. We need a program that looks at a noisy point and the step number, and says how to clean it a little. The network
          is trained to guess the <strong>noise ε</strong> that was mixed in. With that guess you can do two things: estimate the clean point, then
          take a small step toward it.
        </p>
        <Formula
          tex={String.raw`\hat x_0=\frac{x_t-\sqrt{1-\bar\alpha_t}\,\varepsilon_\theta(x_t,t)}{\sqrt{\bar\alpha_t}},\qquad x_{s}=\sqrt{\bar\alpha_{s}}\,\hat x_0+\sqrt{1-\bar\alpha_{s}}\,\varepsilon_\theta(x_t,t)`}
          label="One reverse step from step t to an earlier step s (the DDIM method, with no new randomness)"
          where={[
            [String.raw`\varepsilon_\theta(x_t,t)`, "the network’s guess of the noise, given the noisy point and the step; θ (“theta”) stands for its adjustable numbers"],
            [String.raw`\hat x_0`, "the estimate of the clean point (a hat means “guess”)"],
            [String.raw`x_t`, "the noisy point now, at step t"],
            [String.raw`s`, "an earlier, less noisy step"],
            [String.raw`x_s`, "the slightly cleaner point at step s"],
            [String.raw`\bar\alpha_t,\ \bar\alpha_s`, "the schedule number at step t and at step s"],
          ]}
        >
          <strong>In words:</strong> remove the guessed noise, then put back a smaller amount. For square 1, with a perfect guess of 1: (7.0 − 0.6 × 1)
          ÷ 0.8 = 8. Say step s keeps 0.96 and adds 0.28. Then x_s = 0.96 × 8 + 0.28 × 1 = 7.96.
        </Formula>
        <p>
          The first part undoes the forward formula. The second part adds the same guessed noise back, but less of it. Repeat until s = 0.
        </p>
        <Callout kind="note" title="Going deeper: a perfect denoiser, no network needed">
          Our data is a <em>mixture of Gaussians</em>: a few bell-shaped blobs. For that, the best possible noise guess has an exact formula (a “closed
          form”). At every noise level each blob is still a round Gaussian, only wider. So we can work out which blob a noisy point most likely came
          from, and point back toward it. The figures use this “perfect denoiser”. A trained network does not know the formula. It learns to copy the
          same behaviour from examples.
        </Callout>
        <QuickCheck
          kind="predict"
          question="Does a diffusion model turn pure noise into a finished sample in a single step?"
          options={[
            "Yes, one pass through the network, like a normal image classifier",
            "No: it removes noise gradually over many steps, and using fewer steps lowers quality",
            "No: it needs exactly 1,000 steps, no more and no fewer",
          ]}
          answer={1}
          explanation="The network only learns to take a small cleaning step. Making a sample is a loop of those steps. Faster samplers (the loop that does the cleaning) use fewer steps, such as 50 or even 5. Each jump is then bigger and less accurate. Try 1, 3 and 5 steps in the figure below."
        />
        <ReverseFigure />
        <p>
          Press Play with 20 or 50 steps and the cloud pours into the four blobs. Switch the toggle to see x̂₀, the denoiser&apos;s (the cleaning network&apos;s) one-shot guess at
          each step. At the start it is a blurry average near the middle. It sharpens as the noise drops.
        </p>
        <p>
          Now choose <strong>1</strong> step. You jump straight to that blurry average, and every point lands in the same spot between the blobs. That is
          why one big step fails and many small steps work. With 3 or 5 steps you get something in between: some points reach a blob, others are stuck in
          the gaps.
        </p>
        <Callout kind="tip" title="Stochastic or deterministic?">
          <em>Stochastic</em> means it uses fresh randomness. <em>Deterministic</em> means the same input always gives the same output. The first
          sampler, called DDPM, adds a little fresh noise at every reverse step. So the same start can give different samples, and it usually uses about
          1,000 steps. The DDIM step used here adds none. The same starting noise always gives the same sample, and 20 to 50 steps are often enough. Both
          use the same trained network.
        </Callout>
      </Section>

      <Section id="training" title="The training objective in one formula" eyebrow="Core">
        <p>
          Training means adjusting the network’s numbers until its guesses are good. The score of how bad a guess is, is called the <strong>loss</strong>.
          Repeat this loop:
        </p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>Pick a real data point <Tex>{String.raw`x_0`}</Tex>.</li>
          <li>Pick a random step t and a random noise draw ε.</li>
          <li>Build the noisy point <Tex>{String.raw`x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon`}</Tex>.</li>
          <li>Ask the network to guess ε from <Tex>{String.raw`x_t`}</Tex> and t, and compare with the true ε.</li>
        </ol>
        <Formula
          tex={String.raw`\mathcal L=\mathbb E_{x_0,\,t,\,\varepsilon}\,\big\|\,\varepsilon-\varepsilon_\theta(x_t,\,t)\,\big\|^2`}
          label="The loss: squared error on the noise"
          where={[
            [String.raw`\mathcal L`, "the loss: smaller is better"],
            [String.raw`\mathbb E_{x_0,t,\varepsilon}`, "the average over many pictures, steps and noise draws"],
            [String.raw`\varepsilon`, "the true noise we added"],
            [String.raw`\varepsilon_\theta(x_t,t)`, "the network’s guess of it"],
            [String.raw`\|\cdot\|^2`, "square each miss and add the squares up"],
          ]}
        >
          <strong>In words:</strong> how far is the guessed noise from the real noise? True specks are 1, −1, 2, −2. Say the guess is 1, −1, 1, −2. The
          squared misses are 0, 0, 1, 0, which add to 1. (The code below takes the average instead: 0.25.)
        </Formula>
        <p>
          In the code, a <em>batch</em> is a group of B examples trained together. The last line works out which way to change the network’s numbers,
          then changes them.
        </p>
        <CodeBlock
          lang="python"
          title="One training step (PyTorch style)"
          code={`x0 = batch                                   # real data, shape (B, ...)
t = torch.randint(1, T + 1, (B,))             # a random noise level per example
eps = torch.randn_like(x0)                    # the noise we will mix in
a = alpha_bar[t].view(B, 1, 1, 1)             # cumulative signal weight at step t
xt = a.sqrt() * x0 + (1 - a).sqrt() * eps     # forward process, one jump
loss = ((eps - model(xt, t)) ** 2).mean()     # can the model find the noise?
loss.backward(); optimizer.step()`}
        />
        <SubHeading>Why predicting noise works</SubHeading>
        <p>
          A noisy point is “clean point plus noise”. If you know the noise in it, you also know which way leads back to the data: take the noise away. So
          guessing ε is finding a direction. It is also an ordinary number-guessing task (a <em>regression</em>) where we know every right answer,
          because we made the noise ourselves. That is one reason training is stable compared with some other generators.
        </p>
        <Callout kind="note" title="Going deeper: the score">
          <p>
            The best possible guess of ε equals <Tex>{String.raw`-\sqrt{1-\bar\alpha_t}\,\nabla_x\log p_t(x)`}</Tex>. Here{" "}
            <Tex>{String.raw`p_t(x)`}</Tex> is how common a noisy point x is at step t (its <em>density</em>). The symbol{" "}
            <Tex>{String.raw`\nabla_x\log`}</Tex> means “the direction in which the logarithm of that rises fastest”. It is called the <strong>score</strong>.
          </p>
          <p>
            So a diffusion model is a learned field of arrows. At every noise level they point toward more likely data, and sampling follows them. In our
            toy, that field is what the figures draw.
          </p>
        </Callout>
        <Trap
          title="A diffusion model stores its training images and copies them"
          wrong="It keeps a library of pictures and pastes or blends them when you ask for a new one."
          right="It stores weights (the network’s learned numbers). They tell any noisy point which way to move to look more like real data. New noise gives new samples."
          why="But be careful: if one image appears many times in the training set, the network can memorise it and remake it almost exactly. Researchers have pulled near-copies of heavily repeated images out of models. Removing repeats lowers this risk, but you cannot say 'never copies' without checking."
        />
      </Section>

      <Section id="guidance" title="Steering with classifier-free guidance" eyebrow="Advanced">
        <p>
          So far the model makes any sample from the data. Usually you want a <em>specific</em> one, such as “a cat”. So give each training example a
          label (a class name or a text <em>prompt</em>, the words you type) and feed it to the network too. Hide the label at random some of the time,
          say 10%.
        </p>
        <p>
          One network now makes two kinds of noise guess. The <strong>conditional</strong> one <Tex>{String.raw`\varepsilon_c`}</Tex> sees the label.
          The <strong>unconditional</strong> one <Tex>{String.raw`\varepsilon_u`}</Tex> does not. The difference{" "}
          <Tex>{String.raw`\varepsilon_c-\varepsilon_u`}</Tex> is “what the label adds”. <em>Classifier-free guidance</em> starts from the guess without
          the label and moves along that difference, w times as far:
        </p>
        <Formula
          tex={String.raw`\hat\varepsilon=\varepsilon_u+w\,(\varepsilon_c-\varepsilon_u)`}
          label="Classifier-free guidance"
          where={[
            [String.raw`\hat\varepsilon`, "the final noise guess used for the reverse step"],
            [String.raw`\varepsilon_u`, "guess without the label"],
            [String.raw`\varepsilon_c`, "guess with the label"],
            [String.raw`w`, "the guidance scale: how hard to follow the label"],
            [String.raw`w=0`, "ignore the label (all classes)"],
            [String.raw`w=1`, "the plain conditional model"],
            [String.raw`w>1`, "exaggerate the label"],
          ]}
        >
          <strong>In words:</strong> start without the label, then add w times what the label changes. Example numbers for one square: without 0.5,
          with 1.0, w = 3. Then 0.5 + 3 × (1.0 − 0.5) = 2.0.
        </Formula>
        <p>
          In the toy, each blob is a class, so both guesses are known exactly. The figure below uses them with the same 200 starting noises every time.
        </p>
        <QuickCheck
          kind="predict"
          question="Take the guidance scale w far above 1, say 6. What do the samples look like compared with w = 1?"
          options={[
            "More varied, because a stronger push explores more",
            "Tighter and pushed beyond the class: less diversity, and some overshoot",
            "Identical to w = 1; the scale only matters for text models",
          ]}
          answer={1}
          explanation="A big w pushes hard away from the 'average of all classes' direction. The samples bunch more tightly, but they are pushed past the real blob. Some then look exaggerated or land off target. Try it below: drag w from 0 to 8."
        />
        <GuidanceFigure />
        <p>
          Pick a class and drag w. At <strong>w = 0</strong> the samples spread over all four blobs. At <strong>w = 1</strong> they fill the chosen blob
          like the real data. Past 1 the cloud gets tighter. In image tools that looks like a crisper picture that follows the prompt. The readout shows
          the cost: variety (diversity) falls and samples drift outward past the real blob. That is why text-to-image tools usually use a modest w (a
          single digit).
        </p>
        <Trap
          title="A higher guidance scale is always better"
          wrong="Crank the scale to the maximum for the most prompt-faithful image."
          right="Pick a middle value. A moderate w sharpens and follows the prompt. A very high w gives repetitive samples, too-strong colours or distorted shapes."
          why="Guidance gives up variety and realism to match the prompt better. The best w depends on the model and prompt, so teams try values on test examples they held back."
        />
      </Section>

      <Section id="latent" title="Latent diffusion: diffuse a small picture" eyebrow="Advanced">
        <p>
          Running 50 denoising steps on a 512×512 image is expensive: the network must process 262,144 pixel positions each time.{" "}
          <strong>Latent diffusion</strong> (the method behind Stable Diffusion) avoids that in three parts.
        </p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>An <strong>autoencoder</strong> is trained first. Its <em>encoder</em> shrinks an image to a small grid of numbers, the <em>latent</em>. Its <em>decoder</em> turns a latent back into pixels.</li>
          <li>The diffusion model is trained and run <em>on the latents</em>, not on pixels. Everything above still applies: add noise to latents, learn to predict it, denoise from random latents.</li>
          <li>At the end the decoder paints the final latent into a full-size image.</li>
        </ol>
        <LatentFigure />
        <p>
          A 512×512 colour image has 3 numbers per pixel (red, green, blue). Shrink each side 8 times and keep 4 numbers per spot (4 “channels”). The
          latent is then 64×64×4. So 786,432 numbers become 16,384, <strong>48× fewer</strong>, and there are 64× fewer spatial positions.
        </p>
        <p>
          Some layers compare every position with every other one (<em>attention</em>). Their cost grows with the square of the number of positions, so
          the saving there is far larger still. The autoencoder keeps the details your eye notices, so quality barely suffers.
        </p>
        <SubHeading>How the text prompt gets in</SubHeading>
        <p>
          A separate text encoder turns the prompt into a list of vectors (lists of numbers), one per <em>token</em> (a word or piece of a word). Inside
          the denoiser, some layers use <strong>cross-attention</strong>. Each spot in the latent sends out a question (the <em>query</em>). Each word
          offers a label (the <em>key</em>) and some content (the <em>value</em>). So every spot can look up the words that matter for it. If this is new,
          start with <Link href="/deep-learning/attention-transformers" className="underline">attention in transformers</Link>.
        </p>
        <p>
          Guidance then needs no extra model. Run the denoiser once with the prompt and once with an empty prompt, and mix the two with the formula
          above.
        </p>
      </Section>

      <Section id="multimodal" title="Multimodal: pictures and words in one space" eyebrow="Advanced">
        <p>
          A <strong>multimodal</strong> model handles more than one kind of data (text, images, audio). The key tool here is <strong>CLIP</strong>. It
          has two encoders, one for images and one for text. Each turns its input into a list of numbers that stands for the meaning (an{" "}
          <em>embedding</em>). Training makes a picture and its caption land close together, and wrong pairs land far apart. The same embeddings idea is
          used in <Link href="/gen-ai/vector-search" className="underline">vector search</Link>.
        </p>
        <p>
          Training uses a batch of N image-caption pairs. Compare every image with every caption to get an N×N grid of similarity scores. The N matching
          pairs sit on the diagonal. The loss treats each row as a multiple-choice question: “which of the N captions belongs to this image?” A{" "}
          <em>softmax</em> turns the row’s scores into chances that add to 1.
        </p>
        <Formula
          tex={String.raw`\mathcal L=-\frac{1}{N}\sum_{i=1}^{N}\log\frac{e^{\,s_{ii}/\tau}}{\sum_{j=1}^{N}e^{\,s_{ij}/\tau}}`}
          label="Contrastive loss (image-to-text half; CLIP adds the same over columns)"
          where={[
            [String.raw`\mathcal L`, "the loss: smaller is better"],
            [String.raw`N`, "the number of pairs in the batch"],
            [String.raw`i,\ j`, "the number of the image and of the caption"],
            [String.raw`s_{ij}`, "cosine similarity of image i and caption j: from −1 to 1, how closely their two vectors point the same way"],
            [String.raw`s_{ii}`, "the score of the correct pair"],
            [String.raw`\tau`, "“tau”, the temperature: a small τ makes the softmax sharp"],
            [String.raw`e,\ \log`, "e is about 2.718; log is the natural logarithm, which undoes powers of e"],
            [String.raw`\textstyle\sum`, "add up"],
          ]}
        >
          <strong>In words:</strong> find the chance given to the right caption, take minus its log, and average over the images. Take N = 2 and τ = 0.2.
          Image 1 scores 0.8 (right) and 0.2: the chance is e⁴ ÷ (e⁴ + e¹) ≈ 0.95, loss ≈ 0.05. Image 2 scores 0.6 (right) and 0.4: chance ≈ 0.73,
          loss ≈ 0.31. The average is about 0.18.
        </Formula>
        <p>
          Every other caption in the batch is a wrong answer (a “negative”) at no extra cost. In the figure, the embeddings start scrambled. Press
          train and watch the diagonal rise while everything else falls.
        </p>
        <ClipFigure />
        <p>
          <strong>Zero-shot classification</strong> comes free: sorting images into classes without training a sorter for them. Write each class as a
          caption (“a photo of a dog”, “a photo of a cat”) and embed them. Pick the caption most similar to the image. Use the buttons above to classify
          each of the five images before and after training.
        </p>
        <QuickCheck
          question="A CLIP batch has N = 5 image-caption pairs. For one image, how many captions are wrong answers (negatives) in that batch?"
          options={["1", "4", "5", "25"]}
          answer={1}
          explanation="One caption matches; the other N − 1 = 4 are negatives. Larger batches give more negatives per step, which is one reason CLIP is trained with very large batches."
        />
        <SubHeading>Vision transformers in one paragraph</SubHeading>
        <p>
          Image encoders in CLIP-style models are often <strong>vision transformers</strong> (ViT). A <em>transformer</em> is a network that reads a list
          of tokens and lets them look at each other. So ViT cuts the image into square patches and flattens each one into a list of numbers. A{" "}
          <em>linear layer</em> (multiply by a learned table of numbers) reshapes it. A position code says where the patch was. Then the usual transformer
          runs. A 224×224 image with 16×16 patches gives (224 ÷ 16)² = 14² = 196 tokens, each starting as 16×16×3 = 768 numbers.
        </p>
        <PatchFigure />
        <Callout kind="intuition" title="One idea, many modalities">
          Smaller patches mean more tokens and finer detail, but attention cost grows with the square of the token count.
          That trade-off, detail against cost, is the same one latent diffusion makes when it shrinks the image first.
        </Callout>
        <SubHeading>Diffusion next to other generators</SubHeading>
        <p>
          A <em>GAN</em> trains a maker against a judge (the <em>discriminator</em>) that tries to spot fakes. <em>Autoregressive</em> models make one
          piece at a time, each based on the pieces before. <em>Mode collapse</em> means the maker keeps producing only a few kinds of output.
        </p>
        <CompareTable
          head={["Family", "How it generates", "Main trade-off"]}
          rows={[
            ["Diffusion", "Many small denoising steps from noise", "Stable training and diverse samples; slower sampling (many steps)"],
            ["GAN", "One pass from noise; a generator is trained against a discriminator", "Very fast sampling; training can be unstable, and diversity can suffer (mode collapse)"],
            ["Autoregressive", "Predict the next token (image tokens or patches) one at a time", "Reuses LLM machinery and scales well; sequential, so slow for long outputs"],
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, answer in your head first, then check.</p>
        <RecallCards
          cards={[
            { front: "Write the forward-noising formula that jumps straight to step t.", back: "x_t = √ᾱ_t · x₀ + √(1−ᾱ_t) · ε, with ε ~ N(0, I). The data weight shrinks and the noise weight grows." },
            { front: "What does the network predict, and what is the loss?", back: "The noise ε that was added. Loss = mean of ‖ε − ε_θ(x_t, t)‖², a mean squared error on the noise." },
            { front: "Classifier-free guidance formula, and what w = 0, 1, > 1 mean?", back: "ε̂ = ε_uncond + w · (ε_cond − ε_uncond). w = 0 ignores the label, w = 1 is plain conditional, w > 1 exaggerates it." },
            { front: "Why does predicting the noise let us generate?", back: "Knowing the noise tells you which direction leads back toward the data. Remove a bit of it, repeat, and noise turns into a sample." },
            { front: "Why run diffusion in a latent space?", back: "512×512×3 = 786,432 numbers, but a 64×64×4 latent is 16,384: 48× fewer. Every denoising step gets much cheaper." },
            { front: "Does a diffusion model store and copy its training images?", back: "Not by design: it learns a denoising direction field. But images repeated many times in training can be memorised, so dedupe the data." },
            { front: "Is a higher guidance scale always better?", back: "No. Higher w gives tighter, more on-prompt samples but less diversity. Very high w overshoots into exaggerated, distorted results." },
            { front: "How many tokens does a ViT make from a 224×224 image with 16×16 patches?", back: "(224 ÷ 16)² = 14² = 196 tokens. Each starts as 16×16×3 = 768 numbers before the linear layer." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/attention-transformers", title: "Attention & transformers", why: "Cross-attention injects the text prompt into the denoiser, and ViT feeds patches to the same transformer." },
            { href: "/gen-ai/vector-search", title: "Embeddings & vector search", why: "CLIP embeddings let you search images with text using the same nearest-neighbour idea." },
            { href: "/probability/continuous-distributions", title: "Continuous distributions", why: "The forward process is built from Gaussian noise, so the normal distribution is the whole foundation." },
            { href: "/gen-ai/llm-training", title: "How LLMs are trained", why: "Another way to generate: predict the next token. Compare it with denoising step by step." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Review">
        <KeyIdeas
          items={[
            { title: "Two processes", body: "Forward adds Gaussian noise over T steps (fixed, no learning). Reverse removes it step by step with a trained network." },
            { title: "The objective", body: "Predict the added noise: minimise ‖ε − ε_θ(x_t, t)‖². It is equivalent to learning the score, the direction toward likelier data." },
            { title: "Sampling", body: "Start from N(0, I) and loop the denoiser. More steps = better but slower. DDIM-style samplers use ~20–50 steps." },
            { title: "Guidance", body: "ε̂ = ε_u + w(ε_c − ε_u). Trades diversity for prompt fidelity; very high w overshoots." },
            { title: "Latent diffusion + CLIP", body: "Diffuse in an autoencoder's latent space for a big saving; text enters by cross-attention. CLIP aligns images and text with a contrastive loss, giving zero-shot classification." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain the forward and reverse processes in a diffusion model.",
            a: "In short: add noise until the picture is gone, then learn to take it away step by step. The forward process gradually adds Gaussian noise to a data point over T steps until it is pure noise. It is a fixed recipe, and because Gaussians add up you can jump straight to any step t with x_t = √ᾱ_t·x₀ + √(1−ᾱ_t)·ε. The reverse process starts from noise and removes a little at each step using a trained network, so running it from fresh noise generates new data.",
          },
          {
            level: "Medium",
            q: "What does the network predict, and what is the training loss?",
            a: "In short: it guesses the noise, and the loss is how far that guess is from the real noise. In the common DDPM setup it predicts the noise ε that was added to a clean sample. Training picks a data point, a random step t and noise ε, builds x_t, and minimises the mean squared error ‖ε − ε_θ(x_t, t)‖². Predicting the noise is equivalent to predicting the clean sample or the score (the gradient of the log density) up to known scaling, and it works well in practice because the target is simple and well scaled at every t.",
          },
          {
            level: "Medium",
            q: "Why use latent diffusion instead of diffusing pixels?",
            a: "In short: working on a small compressed picture is much cheaper. Cost. A pretrained autoencoder compresses the image (for example 512×512×3 to 64×64×4, 48× fewer numbers and 64× fewer positions), the diffusion model runs on the latent, and a decoder returns to pixels. Each of the many denoising steps becomes much cheaper in memory and compute, training is easier to scale, and perceptual quality is kept because the autoencoder drops detail the eye ignores. It also makes text conditioning with cross-attention affordable.",
          },
          {
            level: "Medium",
            q: "How does classifier-free guidance work, and what does the scale do?",
            a: "In short: compare the guess with and without the prompt, then push further toward the prompt. Train one model with the condition (class or prompt) randomly dropped, so it learns both a conditional and an unconditional noise prediction. At sampling time compute both and use ε̂ = ε_u + w(ε_c − ε_u). w = 1 is the plain conditional model; w > 1 pushes further in the direction the condition adds, which raises prompt fidelity and sharpness but lowers diversity and, if too large, causes oversaturated or distorted samples. The cost is two network evaluations per step.",
          },
          {
            level: "Medium",
            q: "How is CLIP trained, and how does it enable zero-shot classification?",
            a: "In short: CLIP learns to give a picture and its caption similar lists of numbers. An image encoder and a text encoder are trained together on image-caption pairs. For a batch of N pairs, compute the N×N matrix of cosine similarities (scaled by a temperature) and apply a cross-entropy loss over each row and each column so the N true pairs on the diagonal score highest and the N²−N mismatched pairs score lower. For zero-shot classification, write each class as a text prompt like 'a photo of a {class}', embed them, and predict the class whose text embedding is most similar to the image embedding. No classifier is trained on those classes.",
          },
          {
            level: "Hard",
            q: "How do diffusion models compare with GANs and autoregressive image models?",
            a: "In short: GANs are fast but hard to train, diffusion is stable but slow, and autoregressive models build the image piece by piece. GANs generate in one forward pass, so sampling is fast, but adversarial training is unstable and can miss modes (mode collapse). Diffusion models train with a simple regression loss, cover the data distribution well and are easy to condition and guide, but sampling takes many network evaluations, so work focuses on fewer-step samplers and distillation. Autoregressive models predict image tokens one by one like a language model: they reuse LLM tooling and give exact likelihoods over tokens, but generation is sequential. In practice, many leading image systems have been diffusion-based, with autoregressive and hybrid approaches also in use.",
          },
        ]}
      />
    </>
  );
}
