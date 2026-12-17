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
        Image generators such as Stable Diffusion, DALL·E and Midjourney are mostly <strong>diffusion models</strong>. The
        trick is to turn a very hard job, drawing a whole picture, into a long chain of easy jobs: removing a little noise.
        This lesson builds it on a 2-D toy you can see, then scales the idea up: faster latent diffusion, steering with
        guidance, and CLIP, the model that links pictures to words.
      </Lead>

      <BigIdea
        hook="To generate, learn to clean: add noise until the picture is gone, then train a model to undo one small step of noise at a time."
        because="Going from nothing to a perfect picture in one jump is too hard. Going from a slightly noisy picture to a slightly less noisy one is an easy, well-defined job, and a long chain of easy jobs adds up to generation."
        mnemonic="Noise in is easy and free. Noise out is what we learn."
      >
        <DiffusionPicture />
      </BigIdea>

      <Section id="idea" title="Generating is hard. Denoising is easier." eyebrow="Basics">
        <p>
          Suppose you want a computer to draw new faces. Writing every pixel in one go is a huge, tangled problem. Now
          suppose someone hands you a face with a little fuzz on it and asks you to clean it up a bit. That is much easier,
          and you can learn it from examples because you can <em>make</em> the examples: take any real picture and add fuzz.
        </p>
        <p>Diffusion models use exactly that. They have two halves.</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Forward process (noising).</strong> Take a real data point and add a small amount of Gaussian noise
            (random bell-curve noise), again and again, for T steps (often T = 1,000). By the end nothing is left of the
            picture: it is pure random noise. This half has nothing to learn. It is a fixed recipe.
          </li>
          <li>
            <strong>Reverse process (denoising).</strong> Start from pure noise and remove a little noise at each step,
            T times. A neural network does the cleaning, and it is the only thing that is trained. Run this from fresh
            random noise and out comes a brand-new sample.
          </li>
        </ul>
        <p>
          To keep things visible we use a toy instead of images: the data is a cloud of 2-D points arranged as four small
          blobs on a ring. A &quot;sample&quot; is one point. Everything below is computed for real on that data.
        </p>
        <SubHeading>The forward process in one formula</SubHeading>
        <p>
          You do not have to add noise 500 times to get the 500th noisy version. Because Gaussian noise adds up neatly,
          there is a shortcut straight to step t:
        </p>
        <Formula
          tex={String.raw`x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon,\qquad \varepsilon\sim\mathcal N(0,I)`}
          where={[
            [String.raw`x_0`, "the clean data point"],
            [String.raw`\varepsilon`, "one draw of standard Gaussian noise"],
            [String.raw`\bar\alpha_t`, "a number that falls from 1 (step 0) toward 0 (step T), set by the schedule"],
          ]}
        >
          <p>
            The schedule here is linear: the per-step noise <Tex>{String.raw`\beta_t`}</Tex> grows from 0.0001 to 0.02 over
            T = 1,000 steps, and <Tex>{String.raw`\bar\alpha_t=\prod_{i\le t}(1-\beta_i)`}</Tex>. The two weights satisfy
            <Tex>{String.raw`(\sqrt{\bar\alpha_t})^2+(\sqrt{1-\bar\alpha_t})^2=1`}</Tex>, so the cloud never blows up: as
            the signal fades, noise takes its place.
          </p>
        </Formula>
        <ForwardFigure />
        <p>
          Drag t from 0 to 1,000. At first the four blobs just get fuzzy. Around t = 500 only{" "}
          <Tex>{String.raw`\sqrt{\bar\alpha_t}\approx 0.28`}</Tex> of the signal is left and the blobs have merged. At
          t = 1,000 the weight on the data is 0.006 and you have a round Gaussian cloud: the data is gone. Watch the spread
          readout settle at 1, the spread of pure noise.
        </p>
      </Section>

      <Section id="reverse" title="Reverse: start from noise, clean step by step" eyebrow="Core">
        <p>
          Now run the film backwards. We need a function that, given a noisy point and the step number, says how to make it
          a little cleaner. The network is trained to predict the <strong>noise ε</strong> that was mixed in. With a
          prediction of ε you can do two things: guess the clean point, and take a small step toward it.
        </p>
        <Formula
          tex={String.raw`\hat x_0=\frac{x_t-\sqrt{1-\bar\alpha_t}\,\varepsilon_\theta(x_t,t)}{\sqrt{\bar\alpha_t}},\qquad x_{s}=\sqrt{\bar\alpha_{s}}\,\hat x_0+\sqrt{1-\bar\alpha_{s}}\,\varepsilon_\theta(x_t,t)`}
          label="One deterministic (DDIM) reverse step from step t to an earlier step s"
        />
        <p>
          The first part undoes the forward formula to get a best guess of the clean data. The second part re-noises that
          guess, but to the smaller level of step s, reusing the predicted noise. Repeat until s = 0.
        </p>
        <Callout kind="note" title="A perfect denoiser, no network needed">
          For a mixture of Gaussians the best possible noise predictor has a closed form. At every noise level each blob is
          still a round Gaussian, only wider, so we can compute exactly which blob a noisy point most likely came from and
          point back toward it. The figures use this &quot;perfect denoiser&quot;. A trained network does not know the
          formula; it learns to approximate this same function from examples.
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
          explanation="The network only learns to take a small cleaning step. Generation is a loop of those steps. Faster samplers cut the number of steps (here 50, or even 5) but each jump is bigger and less accurate. Try 1, 3 and 5 steps in the figure below and see what happens."
        />
        <ReverseFigure />
        <p>
          Press Play with 20 or 50 steps and the cloud pours into the four blobs. Switch the toggle to see x̂₀, the
          denoiser&apos;s one-shot guess at each step: at the start it is a blurry average near the middle, and it sharpens
          as the noise drops. Now choose <strong>1</strong> step: you jump straight to that blurry average, and every point
          lands in the same spot between the blobs. That is why one big step fails and many small steps work. With 3 or 5
          steps you get something in between: some points reach a blob, and others are stuck in the gaps.
        </p>
        <Callout kind="tip" title="Stochastic or deterministic?">
          The original DDPM sampler adds a little fresh random noise at every reverse step, which gives different samples
          from the same start and usually needs about 1,000 steps. The DDIM update used here adds none: the same starting
          noise always gives the same sample, and 20 to 50 steps are often enough. Both use the same trained network.
        </Callout>
      </Section>

      <Section id="training" title="The training objective in one formula" eyebrow="Core">
        <p>Training is surprisingly simple. Repeat this loop:</p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>Pick a real data point <Tex>{String.raw`x_0`}</Tex>.</li>
          <li>Pick a random step t and a random noise draw ε.</li>
          <li>Build the noisy point <Tex>{String.raw`x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon`}</Tex>.</li>
          <li>Ask the network to guess ε from <Tex>{String.raw`x_t`}</Tex> and t, and compare with the true ε.</li>
        </ol>
        <Formula
          tex={String.raw`\mathcal L=\mathbb E_{x_0,\,t,\,\varepsilon}\,\big\|\,\varepsilon-\varepsilon_\theta(x_t,\,t)\,\big\|^2`}
          label="The loss: mean squared error on the noise"
        />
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
          A noisy point is &quot;clean point plus noise&quot;. If you know exactly how much noise is in there, you also
          know which way is back toward the data: subtract it. Predicting ε is a direction-finding job. It is also a
          well-posed regression with a known right answer for every training example, because we made the noise ourselves.
          That is why training is stable compared with some other generators.
        </p>
        <p>
          There is a precise link too. The best predictor of ε is{" "}
          <Tex>{String.raw`-\sqrt{1-\bar\alpha_t}\,\nabla_x\log p_t(x)`}</Tex>: a rescaled <strong>score</strong>, the
          direction in which the noisy-data density rises fastest. So a diffusion model is a learned arrow field that points
          toward more-likely data at every noise level, and sampling follows the arrows. In our toy that field is exactly
          what the figures draw.
        </p>
        <Trap
          title="A diffusion model stores its training images and copies them"
          wrong="It keeps a library of pictures and pastes or blends them when you ask for a new one."
          right="It stores weights that define a direction field toward data-like points. New noise gives new samples that follow the same field."
          why="Honest caveat: if one image appears many times in the training set, the network can memorise it and reproduce it almost exactly. Researchers have extracted near-copies of heavily duplicated images. De-duplicating data reduces this, but you cannot say 'never copies' without checking."
        />
      </Section>

      <Section id="guidance" title="Steering with classifier-free guidance" eyebrow="Advanced">
        <p>
          So far the model makes any sample from the data. Usually you want a <em>specific</em> one: &quot;a cat&quot;.
          Give each training example a label (a class or a text prompt) and feed it to the network as well. Then train with
          the label hidden at random, say 10% of the time. One network now learns two predictors: the{" "}
          <strong>conditional</strong> one <Tex>{String.raw`\varepsilon_c`}</Tex> (label given) and the{" "}
          <strong>unconditional</strong> one <Tex>{String.raw`\varepsilon_u`}</Tex> (label hidden).
        </p>
        <p>
          The difference <Tex>{String.raw`\varepsilon_c-\varepsilon_u`}</Tex> is exactly &quot;what the label adds&quot;.
          Classifier-free guidance starts from the unconditional prediction and moves along that difference by a factor w:
        </p>
        <Formula
          tex={String.raw`\hat\varepsilon=\varepsilon_u+w\,(\varepsilon_c-\varepsilon_u)`}
          label="Classifier-free guidance"
          where={[
            [String.raw`w=0`, "ignore the label (all classes)"],
            [String.raw`w=1`, "the plain conditional model"],
            [String.raw`w>1`, "exaggerate the label"],
          ]}
        />
        <p>
          In the toy, each blob is a class, so both predictors are known exactly. The figure below uses them with the same
          200 starting noises every time.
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
          explanation="A big w pushes hard away from the 'average of all classes' direction. The samples cluster more tightly, but they are driven past the real blob, so some look exaggerated or land off target. Try it below: drag w from 0 to 8."
        />
        <GuidanceFigure />
        <p>
          Pick a class and drag w. At <strong>w = 0</strong> the samples spread over all four blobs. At{" "}
          <strong>w = 1</strong> they fill the chosen blob like the real data. Past 1 the cloud gets tighter, which is
          the &quot;crisper image that follows the prompt&quot; you see in practice, but the readout shows the cost:
          diversity falls and the samples drift outward past the real blob. Text-to-image tools typically use a modest w
          (a single digit) for this reason.
        </p>
        <Trap
          title="A higher guidance scale is always better"
          wrong="Crank the scale to the maximum for the most prompt-faithful image."
          right="Pick a middle value. Moderate w sharpens and follows the prompt; very high w gives repetitive, oversaturated or distorted samples."
          why="Guidance trades diversity and realism for prompt match. The best w depends on the model and prompt, so teams tune it on a validation set."
        />
      </Section>

      <Section id="latent" title="Latent diffusion: diffuse a small picture" eyebrow="Advanced">
        <p>
          Running 50 denoising steps on a 512×512 image is expensive: the network must process 262,144 pixel positions each
          time. <strong>Latent diffusion</strong> (the method behind Stable Diffusion) avoids that in three parts.
        </p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>An <strong>autoencoder</strong> (trained first, separately) compresses an image to a small grid, the <em>latent</em>, and a decoder turns a latent back into pixels.</li>
          <li>The diffusion model is trained and run <em>on the latents</em>, not on pixels. Everything above still applies: add noise to latents, learn to predict it, denoise from random latents.</li>
          <li>At the end the decoder paints the final latent into a full-size image.</li>
        </ol>
        <LatentFigure />
        <p>
          For a 512×512×3 image with a factor-8 encoder and 4 channels, the latent is 64×64×4: 786,432 numbers become
          16,384, <strong>48× fewer</strong>. The network now handles 64× fewer spatial positions, and since attention cost
          grows with the square of the number of positions, the saving there is far larger still. The autoencoder keeps the
          details that matter perceptually, so quality barely suffers.
        </p>
        <SubHeading>How the text prompt gets in</SubHeading>
        <p>
          A separate text encoder turns the prompt into a sequence of vectors, one per token. Inside the denoiser, some layers
          use <strong>cross-attention</strong>: the queries come from the image latent and the keys and values come from the
          text vectors, so every image location can look up the words that matter for it. If cross-attention is new, start
          with <Link href="/deep-learning/attention-transformers" className="underline">attention in transformers</Link>.
          Guidance then comes free: run the denoiser once with the prompt and once with an empty prompt, and mix them with the
          formula above.
        </p>
      </Section>

      <Section id="multimodal" title="Multimodal: pictures and words in one space" eyebrow="Advanced">
        <p>
          A <strong>multimodal</strong> model handles more than one kind of data (text, images, audio). The key tool is
          <strong> CLIP</strong>: two encoders, one for images and one for text, trained so that a picture and its caption
          land close together in a shared embedding space, and mismatched ones land far apart. Embeddings are the same idea
          used in <Link href="/gen-ai/vector-search" className="underline">vector search</Link>.
        </p>
        <p>
          Training uses a batch of N image-caption pairs. Compare every image with every caption to get an N×N grid of
          similarities. The N matching pairs sit on the diagonal. The loss treats each row as a multiple-choice question,
          &quot;which of the N captions belongs to this image?&quot;, with the softmax of the row as the answer:
        </p>
        <Formula
          tex={String.raw`\mathcal L=-\frac{1}{N}\sum_{i=1}^{N}\log\frac{e^{\,s_{ii}/\tau}}{\sum_{j=1}^{N}e^{\,s_{ij}/\tau}}`}
          label="Contrastive loss (image-to-text half; CLIP adds the same over columns)"
          where={[
            [String.raw`s_{ij}`, "cosine similarity of image i and caption j"],
            [String.raw`\tau`, "temperature: small τ makes the softmax sharp"],
          ]}
        />
        <p>
          Every other caption in the batch acts as a negative example for free. In the figure, the embeddings start
          scrambled. Train and watch the diagonal rise while everything else falls.
        </p>
        <ClipFigure />
        <p>
          <strong>Zero-shot classification</strong> falls out for free. To classify an image without training a classifier,
          write each class as a caption (&quot;a photo of a dog&quot;, &quot;a photo of a cat&quot;), embed them, and pick
          the caption with the highest similarity to the image. Use the buttons above to classify each of the five images
          before and after training.
        </p>
        <QuickCheck
          question="A CLIP batch has N = 5 image-caption pairs. For one image, how many captions are wrong answers (negatives) in that batch?"
          options={["1", "4", "5", "25"]}
          answer={1}
          explanation="One caption matches; the other N − 1 = 4 are negatives. Larger batches give more negatives per step, which is one reason CLIP is trained with very large batches."
        />
        <SubHeading>Vision transformers in one paragraph</SubHeading>
        <p>
          Image encoders in CLIP-style models are often <strong>vision transformers</strong> (ViT). A transformer needs a
          sequence of tokens, so ViT cuts the image into square patches, flattens each patch to one vector, applies a
          linear layer, adds a position code, and runs the usual transformer on the sequence. A 224×224 image with 16×16
          patches gives (224 ÷ 16)² = 14² = 196 tokens, each starting as 16×16×3 = 768 numbers.
        </p>
        <PatchFigure />
        <Callout kind="intuition" title="One idea, many modalities">
          Smaller patches mean more tokens and finer detail, but attention cost grows with the square of the token count.
          That trade-off, detail against cost, is the same one latent diffusion makes when it shrinks the image first.
        </Callout>
        <SubHeading>Diffusion next to other generators</SubHeading>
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
            a: "The forward process gradually adds Gaussian noise to a data point over T steps until it is pure noise. It is a fixed recipe, and because Gaussians add up you can jump straight to any step t with x_t = √ᾱ_t·x₀ + √(1−ᾱ_t)·ε. The reverse process starts from noise and removes a little at each step using a trained network, so running it from fresh noise generates new data.",
          },
          {
            level: "Medium",
            q: "What does the network predict, and what is the training loss?",
            a: "In the common DDPM setup it predicts the noise ε that was added to a clean sample. Training picks a data point, a random step t and noise ε, builds x_t, and minimises the mean squared error ‖ε − ε_θ(x_t, t)‖². Predicting the noise is equivalent to predicting the clean sample or the score (the gradient of the log density) up to known scaling, and it works well in practice because the target is simple and well scaled at every t.",
          },
          {
            level: "Medium",
            q: "Why use latent diffusion instead of diffusing pixels?",
            a: "Cost. A pretrained autoencoder compresses the image (for example 512×512×3 to 64×64×4, 48× fewer numbers and 64× fewer positions), the diffusion model runs on the latent, and a decoder returns to pixels. Each of the many denoising steps becomes much cheaper in memory and compute, training is easier to scale, and perceptual quality is kept because the autoencoder drops detail the eye ignores. It also makes text conditioning with cross-attention affordable.",
          },
          {
            level: "Medium",
            q: "How does classifier-free guidance work, and what does the scale do?",
            a: "Train one model with the condition (class or prompt) randomly dropped, so it learns both a conditional and an unconditional noise prediction. At sampling time compute both and use ε̂ = ε_u + w(ε_c − ε_u). w = 1 is the plain conditional model; w > 1 pushes further in the direction the condition adds, which raises prompt fidelity and sharpness but lowers diversity and, if too large, causes oversaturated or distorted samples. The cost is two network evaluations per step.",
          },
          {
            level: "Medium",
            q: "How is CLIP trained, and how does it enable zero-shot classification?",
            a: "An image encoder and a text encoder are trained together on image-caption pairs. For a batch of N pairs, compute the N×N matrix of cosine similarities (scaled by a temperature) and apply a cross-entropy loss over each row and each column so the N true pairs on the diagonal score highest and the N²−N mismatched pairs score lower. For zero-shot classification, write each class as a text prompt like 'a photo of a {class}', embed them, and predict the class whose text embedding is most similar to the image embedding. No classifier is trained on those classes.",
          },
          {
            level: "Hard",
            q: "How do diffusion models compare with GANs and autoregressive image models?",
            a: "GANs generate in one forward pass, so sampling is fast, but adversarial training is unstable and can miss modes (mode collapse). Diffusion models train with a simple regression loss, cover the data distribution well and are easy to condition and guide, but sampling takes many network evaluations, so work focuses on fewer-step samplers and distillation. Autoregressive models predict image tokens one by one like a language model: they reuse LLM tooling and give exact likelihoods over tokens, but generation is sequential. In practice, many leading image systems have been diffusion-based, with autoregressive and hybrid approaches also in use.",
          },
        ]}
      />
    </>
  );
}
