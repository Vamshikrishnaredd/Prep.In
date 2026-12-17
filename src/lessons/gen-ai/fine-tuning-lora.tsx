import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DecisionGuide, LoraShapes, LowRankDemo, MemoryCalculator, QuantizationDemo } from "./widgets/fine-tuning-lora";

function PatchPicture() {
  return (
    <svg viewBox="0 0 260 130" className="h-auto w-full max-w-sm" role="img" aria-label="A big grey matrix W plus a tall thin matrix B times a short wide matrix A">
      <rect x="10" y="20" width="90" height="90" fill="#d4d4d8" stroke="#71717a" />
      <text x="55" y="70" textAnchor="middle" fontSize="12" fill="#3f3f46">W frozen</text>
      <text x="118" y="70" textAnchor="middle" fontSize="16" fill="#52525b">+</text>
      <rect x="132" y="20" width="10" height="90" fill="#f59e0b" />
      <text x="137" y="124" textAnchor="middle" fontSize="11" fill="#52525b">B</text>
      <text x="158" y="70" textAnchor="middle" fontSize="16" fill="#52525b">×</text>
      <rect x="172" y="60" width="80" height="10" fill="#3b82f6" />
      <text x="212" y="88" textAnchor="middle" fontSize="11" fill="#52525b">A</text>
      <text x="130" y="12" textAnchor="middle" fontSize="11" fill="#52525b">train only the thin patch</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A pretrained language model already knows how to write. Fine-tuning trains it a little more on your own examples so it behaves the way you want. This lesson answers three questions: when is that worth doing, how can it fit on one GPU (LoRA and quantization), and what can go wrong.
      </Lead>

      <BigIdea
        hook="Don't repaint the whole wall: freeze the big matrix and learn a thin low-rank patch on top (and store numbers with fewer bits)."
        because="Useful changes to a model's weights are usually simple, so a tiny pair of matrices can capture them. And weights survive being rounded to fewer bits, so the frozen base can be stored small."
        mnemonic="W stays, B·A is the patch. LoRA = Low-Rank Adaptation."
      >
        <PatchPicture />
      </BigIdea>

      <Section id="when" title="First decide: do you need to fine-tune at all?" eyebrow="Basics">
        <p>
          There are three tools, and they fix different problems. <strong>Prompting</strong> changes the instructions you send. <strong>RAG</strong> (retrieval-augmented generation) looks facts up and pastes them into the prompt. <strong>Fine-tuning</strong> changes the model&apos;s weights.
        </p>
        <p>
          The key difference: fine-tuning changes <em>behaviour</em> reliably (format, tone, a narrow skill) but stores <em>facts</em> poorly. A fine-tuned model can still make up a detail, and it cannot cite where it learned something. When your documents change tomorrow, you would have to train again. For facts, retrieval is almost always the better tool.
        </p>
        <DecisionGuide />
        <CompareTable
          head={["", "Prompting", "RAG", "Fine-tuning"]}
          rows={[
            ["Best for", "Clear tasks, quick changes", "Private or fresh facts, citations", "Format, style, narrow skill, shorter prompts"],
            ["Setup cost", "None", "Index and retrieval pipeline", "Data, training, evaluation"],
            ["Updating", "Edit the prompt", "Update a document", "Retrain"],
            ["Risk", "Long, brittle prompts", "Bad retrieval", "Forgetting, overfitting, made-up facts"],
          ]}
        />
        <Trap
          title="fine-tuning is the best way to teach a model new facts"
          wrong="Train on 500 company FAQ answers so the model 'knows' the policy. Next month the policy changes and the model still says the old thing, sometimes with a confident invented detail."
          right="Put the policy documents in a retrieval index and answer from the retrieved text with a citation. Fine-tune only for the tone and answer format."
          why="Training nudges behaviour across many examples. It does not give the model a reliable, updatable fact store."
        />
      </Section>

      <Section id="full-cost" title="Why full fine-tuning is expensive" eyebrow="Core">
        <p>
          Full fine-tuning updates every weight. To do that with the Adam optimizer, the GPU must hold more than the weights. A common setup is mixed precision: the weights and gradients in 16-bit (2 bytes each), plus a 32-bit master copy of the weights (4 bytes) and Adam&apos;s two running averages, called moments (4 + 4 bytes). That adds up to about 16 bytes per parameter, before counting activations (the intermediate results kept for the backward pass). This is a rule of thumb; exact setups differ.
        </p>
        <p>
          Just <em>running</em> the model needs only the 2-byte weights. Training needs roughly eight times that. Drag the slider and watch where the 80 GB line falls.
        </p>
        <QuickCheck
          kind="predict"
          question="A 7B-parameter model needs about 14 GB of weights in 16-bit. Roughly how much GPU memory does it take to fully fine-tune it with Adam, before activations?"
          options={["About 14 GB", "About 28 GB", "About 112 GB", "About 1,000 GB"]}
          answer={2}
          explanation="Training needs about 16 bytes per parameter: 7 billion × 16 = 112 GB. Gradients and optimizer state cost far more than the weights themselves. Try the 7B preset in the figure below."
        />
        <MemoryCalculator />
        <p>This is why a single 80 GB GPU cannot fully fine-tune even a 7B model without tricks such as sharding the optimizer state across several GPUs. LoRA attacks the problem from a different angle: train far fewer numbers.</p>
      </Section>

      <Section id="lora" title="LoRA: train a thin patch" eyebrow="Core">
        <p>
          Take one weight matrix <Tex>{String.raw`W`}</Tex> of size <Tex>{String.raw`d \times k`}</Tex> inside the model. Full fine-tuning would learn a full-size change <Tex>{String.raw`\Delta W`}</Tex> with <Tex>{String.raw`d \cdot k`}</Tex> numbers. LoRA says: freeze <Tex>{String.raw`W`}</Tex>, and write the change as a product of two small matrices.
        </p>
        <Formula
          tex={String.raw`y = Wx + \frac{\alpha}{r}\,B A x \qquad B \in \mathbb{R}^{d \times r},\; A \in \mathbb{R}^{r \times k},\; r \ll d`}
          label="LoRA forward pass"
          where={[
            [String.raw`W`, "the frozen pretrained matrix"],
            [String.raw`r`, "the rank: how thin the patch is (often 4 to 64)"],
            [String.raw`\alpha`, "a scaling constant; the patch is multiplied by α/r"],
            [String.raw`B,\,A`, "the only trained matrices"],
          ]}
        />
        <p>
          The trained count is <Tex>{String.raw`r(d+k)`}</Tex> instead of <Tex>{String.raw`d\cdot k`}</Tex>. Matrix <Tex>{String.raw`B`}</Tex> starts at all zeros (and <Tex>{String.raw`A`}</Tex> at small random numbers), so at step 0 the patch adds nothing and the model equals the base model. Try the sliders, then step through the toy forward pass.
        </p>
        <QuickCheck
          kind="predict"
          question="LoRA with r = 8 on one 4096 × 4096 matrix: what share of that matrix's parameters is trained?"
          options={["About 40%", "About 4%", "About 0.4%", "About 0.04%"]}
          answer={2}
          explanation="8 × (4096 + 4096) = 65,536 trained numbers, against 4096² = 16,777,216. That is 0.39%. Slide r and d in the figure below to see how the share moves."
        />
        <LoraShapes />
        <SubPoints />
        <Callout kind="tip" title="What r and α do">
          <strong>r</strong> sets the patch&apos;s capacity: a bigger r can learn a richer change but trains more parameters. <strong>α</strong> sets its volume: the patch is multiplied by α/r. A common habit is to pick α about equal to r or 2r and tune the learning rate. Both are hyperparameters to try, not magic numbers.
        </Callout>
      </Section>

      <Section id="low-rank" title="Why a low rank can be enough" eyebrow="Core">
        <p>
          Why would a thin patch work? Because the change a fine-tune needs is usually <em>simple</em>: it pushes the model along a few directions, not thousands. Matrices like that are close to <strong>low rank</strong>, meaning they can be rebuilt from a few outer products. The SVD (see <Link className="text-indigo-700 underline" href="/linear-algebra/svd">Singular value decomposition</Link>) finds the best such rebuild. Below, the needed update is two strong directions plus noise.
        </p>
        <LowRankDemo />
        <p>
          The error collapses once the rank reaches the number of strong directions, then barely improves. This is the bet LoRA makes. It does not always hold: a task that needs a large, complicated change may need a higher r, or full fine-tuning.
        </p>
      </Section>

      <Section id="quant" title="Quantization and QLoRA" eyebrow="Advanced">
        <p>
          <strong>Quantization</strong> stores each weight as a small integer plus a shared <em>scale</em>. With absmax scaling, the scale is the largest absolute weight divided by the largest integer (127 for int8, 7 for int4). Every weight is divided by the scale, rounded, and stored; at use time you multiply back. The rounding error is the price.
        </p>
        <CompareTable
          head={["Format", "Bytes per weight", "7B model weights"]}
          rows={[
            ["fp16 / bf16", "2", "14 GB"],
            ["int8", "1", "7 GB"],
            ["int4", "0.5", "3.5 GB"],
          ]}
          caption="Weights only. Scales, the KV cache and activations come on top."
        />
        <QuantizationDemo />
        <p>
          A single outlier stretches the scale and coarsens the grid for everyone else, which is why real methods give each small group of weights (often 32 to 128) its own scale.
        </p>
        <p>
          <strong>QLoRA</strong> combines the two ideas: keep the frozen base model in 4-bit, and train small LoRA adapters in higher precision on top. The gradients flow through the dequantized base weights into the adapters. Memory drops to a fraction, so large models can be fine-tuned on a single GPU. Compare the QLoRA bar in Figure 2.
        </p>
        <Trap
          title="4-bit quantization keeps quality identical"
          wrong="The model is 4× smaller than fp16, so it must be 4× cheaper at the same quality, no testing needed."
          right="Quantization adds small rounding errors. Quality usually drops a little, by an amount that depends on the method and the model. Measure it on your own task."
          why="Every weight is rounded to a grid. Most errors are harmless, but a few layers and outlier weights are sensitive."
        />
      </Section>

      <Section id="serving" title="Using the adapter, and what can go wrong" eyebrow="Advanced">
        <p>
          After training, you can <strong>merge</strong> the patch: <Tex>{String.raw`W' = W + \tfrac{\alpha}{r}BA`}</Tex>. The result has the same shape as the original, so inference has no extra latency. Or keep adapters separate: one base model can serve many adapters, one per customer or task, swapped per request.
        </p>
        <p>The risks are about the data and the behaviour you break while changing behaviour:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li><strong>Catastrophic forgetting.</strong> Training hard on a narrow task can erase general abilities, such as following other instructions.</li>
          <li><strong>Overfitting.</strong> A small dataset trained for many epochs gets memorised; training loss falls while real performance does not.</li>
          <li><strong>Bad data.</strong> A few hundred clean, consistent examples usually beat thousands of noisy ones. The model learns your mistakes too.</li>
        </ul>
        <p>
          Always evaluate before and after, on your target task <em>and</em> on a small set of general tasks. A rise on the first with a fall on the second is forgetting.
        </p>
        <QuickCheck
          question="After merging B·A into W, how does inference speed compare with the base model?"
          options={["Slower, because of the extra matrices", "The same, because the merged W has the original shape", "Faster, because the model is smaller", "It depends on r"]}
          answer={1}
          explanation="Merging adds the patch into W once. The merged model has exactly the same size and shape, so the cost per token is unchanged."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip through the cards, then check the links to lessons where the same idea returns.</p>
        <RecallCards
          cards={[
            { front: "LoRA forward pass?", back: "y = Wx + (α/r)·B·A·x. W frozen; B (d×r) and A (r×k) trained; r ≪ d." },
            { front: "LoRA trained parameters vs full layer?", back: "r(d + k) instead of d·k. Example: r = 8, 4096×4096 → 65,536 of 16,777,216 ≈ 0.39%." },
            { front: "Bytes per weight: fp16, int8, int4?", back: "2, 1 and 0.5 bytes. A 7B model's weights: 14 GB, 7 GB and 3.5 GB." },
            { front: "Why does full fine-tuning need so much memory?", back: "Adam training holds weights, gradients, an fp32 master copy and two moments: about 16 bytes per parameter. 7B ≈ 112 GB, before activations." },
            { front: "Why can a rank-8 patch work at all?", back: "Fine-tuning updates are usually close to low rank: a few directions carry most of the change, so a thin B·A captures it." },
            { front: "Is fine-tuning the best way to teach new facts?", back: "No. It changes behaviour more reliably than it stores facts, and facts can be forgotten or invented. Use RAG for facts and citations." },
            { front: "Does 4-bit quantization keep quality identical?", back: "No. Small quality loss that depends on the method and model. Always evaluate on your own task." },
            { front: "How do you spot catastrophic forgetting?", back: "Test before and after on the target task AND a general task set. Target up, general down = forgetting." },
          ]}
        />
        <Connections
          items={[
            { href: "/gen-ai/rag", title: "RAG", why: "The tool you should reach for when the need is facts, not behaviour." },
            { href: "/gen-ai/llm-training", title: "How LLMs are trained", why: "Fine-tuning continues the same training loop on a smaller, targeted dataset." },
            { href: "/gen-ai/llm-serving", title: "Serving LLMs", why: "Quantization and merged adapters decide how much memory and latency you pay in production." },
            { href: "/linear-algebra/svd", title: "Singular value decomposition", why: "The math behind 'low rank': the best thin rebuild of a matrix." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Review">
        <KeyIdeas
          items={[
            { title: "Pick the tool by the problem", body: "Facts and citations: RAG. Clear instructions work: prompting. Stable format, style or skill, or shorter prompts: fine-tuning." },
            { title: "Full fine-tuning is memory-heavy", body: "About 16 bytes per parameter with Adam in mixed precision, before activations: 7B ≈ 112 GB, against 14 GB just to run it." },
            { title: "LoRA freezes W and trains B·A", body: "y = Wx + (α/r)BAx, with r(d+k) trained numbers. B starts at zero, so training begins at the base model. Merge for zero extra latency." },
            { title: "Quantization trades bits for memory", body: "fp16 2 B, int8 1 B, int4 0.5 B per weight. Absmax scale, per-group scales for outliers. QLoRA = 4-bit base + higher-precision adapters." },
            { title: "Guard the quality", body: "Clean data beats big data. Evaluate before and after on the target and on general tasks to catch forgetting and overfitting." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            q: "RAG or fine-tuning: how do you choose?",
            level: "Easy",
            a: "Ask what is missing. If the model lacks facts (private, fresh, or needing citations), use RAG: knowledge stays in an index you can update and cite. If it lacks a behaviour (an exact format, tone or narrow skill, or you need shorter prompts and lower latency), fine-tune. Try prompting first. The two combine: RAG for facts, a light fine-tune for style.",
          },
          {
            q: "How does LoRA work, and why does it save memory?",
            level: "Medium",
            a: "Freeze the pretrained matrix W (d×k) and learn a change ΔW = B·A, with B (d×r), A (r×k) and r ≪ d. The forward pass is y = Wx + (α/r)BAx. Only r(d+k) numbers are trained, so gradients and Adam state exist only for those, instead of for every weight. For r = 8 on a 4096×4096 matrix that is about 0.39% of its parameters. B starts at zero so training starts from the base model, and after training BA can be merged into W with no extra latency.",
          },
          {
            q: "What do the rank r and α control?",
            level: "Medium",
            a: "r is the patch's capacity: more rank means a richer update and more trained parameters, with diminishing returns when the needed change is nearly low rank. α sets the scale of the update: it is multiplied by α/r, which acts like a learning-rate-style knob and keeps the update size comparable when you change r. Both are tuned; a common start is r between 8 and 64 and α near r or 2r.",
          },
          {
            q: "What is QLoRA?",
            level: "Medium",
            a: "QLoRA fine-tunes with LoRA on top of a base model stored in 4-bit. The frozen base weights are dequantized on the fly for each matrix multiply, while the small adapters, their gradients and optimizer state stay in higher precision. The base costs about 0.5 byte per weight instead of 2, so large models fit on a single GPU. The cost is a small quality loss from quantization and slower steps from dequantizing.",
          },
          {
            q: "How much memory does it take to fully fine-tune a 7B model?",
            level: "Hard",
            a: "Rule of thumb with mixed-precision Adam: 2 B weights + 2 B gradients + 4 B fp32 master weights + 4 B + 4 B Adam moments = 16 bytes per parameter. 7×10⁹ × 16 B = 112 GB, before activations, which add more depending on batch size and sequence length. For comparison, inference in 16-bit needs about 14 GB. So it does not fit on one 80 GB GPU without sharding the optimizer state across GPUs, or without switching to LoRA or QLoRA.",
          },
          {
            q: "How would you detect catastrophic forgetting?",
            level: "Hard",
            a: "Build two evaluation sets before training: one for the target task and one of general abilities (instruction following, a few public benchmarks, safety prompts, your own regression prompts). Score the base model and the fine-tuned model on both. Target up with general down means forgetting. Mitigate by lowering the learning rate, using a smaller r or fewer epochs, mixing in some general data, or keeping the adapter separate so you can switch it off.",
          },
        ]}
      />
    </>
  );
}

function SubPoints() {
  return (
    <ul className="ml-5 list-disc space-y-1">
      <li>The patch is trained per matrix, usually on the attention projections and often the MLP layers too.</li>
      <li>One frozen base can serve many adapters: a small file per task or customer.</li>
      <li>Adapters are tiny to store and quick to swap, which makes experiments cheap.</li>
    </ul>
  );
}
