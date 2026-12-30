import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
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
        <p>A cook who already knows how to cook joins your canteen. You do not teach cooking from zero. You show them how your canteen does things.</p>
        <p>A language model that has already read a huge amount of text is like that cook. <strong>Fine-tuning</strong> trains it a little more on your own examples. This lesson covers when that is worth doing, how to fit it on one graphics chip (GPU), and what can go wrong.</p>
      </Lead>

      <BigIdea
        hook="Don't reprint the whole table: keep the model's big tables of numbers as they are and learn a small add-on (and store numbers in less space)."
        because="The changes needed are usually simple, so two thin strips of numbers can hold them. And the model's numbers can be rounded to use less space without losing much."
        mnemonic="W stays, B·A is the patch. LoRA = Low-Rank Adaptation."
      >
        <PatchPicture />
      </BigIdea>

      <Section id="by-hand" title="Correct a table without reprinting it" eyebrow="Start here">
        <p>A shop has a big printed table of numbers on the wall, and some of them need correcting. Reprinting is costly, so you pin a small correction note next to it. Here is a 4 × 4 table, so 16 numbers.</p>
        <p>The note is a tall strip of 4 numbers (1, 2, 1, 3) and a flat strip of 4 numbers (1, −1, 2, 1). The correction for any cell is its row&rsquo;s number from the tall strip times its column&rsquo;s number from the flat strip. Row 2, column 3 gets 2 × 2 = 4.</p>
        <QuickCheck
          kind="predict"
          question="The note holds only 8 numbers. How many of the 16 cells in the table can it change?"
          options={["4 cells", "8 cells", "12 cells", "All 16 cells"]}
          answer={3}
          explanation="All 16. Every cell is one tall-strip number times one flat-strip number. None of our 8 numbers is zero, so every cell gets a correction."
        />
        <CompareTable
          head={["Tall ↓ flat →", "1", "−1", "2", "1"]}
          rows={[
            ["1", "10 → 11", "20 → 19", "30 → 32", "40 → 41"],
            ["2", "15 → 17", "25 → 23", "35 → 39", "45 → 47"],
            ["1", "50 → 51", "60 → 59", "70 → 72", "80 → 81"],
            ["3", "5 → 8", "15 → 12", "25 → 31", "35 → 38"],
          ]}
          caption="Each cell: printed number → printed number plus its correction. The printed table itself is never rewritten."
        />
        <p>The catch: the 16 corrections are not free choices. Every row of them is a multiple of 1, −1, 2, 1. For more freedom you add a second pair of strips. For a 1,000 × 1,000 table there are 1,000,000 numbers. With 8 pairs of strips you learn only 2 × 1,000 × 8 = 16,000.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The big printed table inside the model", "weights, in a matrix (a table of numbers)", "W"],
            ["Never rewriting it", "frozen", ""],
            ["Learning the correction from your examples", "fine-tuning", ""],
            ["The tall strip (or strips)", "first small matrix", "B"],
            ["The flat strip (or strips)", "second small matrix", "A"],
            ["How many pairs of strips", "low rank", "r"],
            ["The two strips, kept in a small file", "adapter", ""],
            ["This whole method", "LoRA (low-rank adaptation)", ""],
          ]}
        />
        <p>A language model holds many such matrices, far bigger than this one.</p>
      </Section>

      <Section id="when" title="First decide: do you need to fine-tune at all?" eyebrow="Basics">
        <p>There are three tools, and they fix different problems. <strong>Prompting</strong> changes the instructions you send. <strong>RAG</strong> (retrieval-augmented generation) looks up facts and pastes them into the prompt. <strong>Fine-tuning</strong> changes the model&apos;s weights.</p>
        <p>The key difference: fine-tuning changes <em>behaviour</em> reliably (format, tone, a narrow skill) but stores <em>facts</em> poorly. A fine-tuned model can still make up a detail. It cannot tell you where it learned something. When your documents change tomorrow, you would have to train again. For facts, looking them up (retrieval) is almost always the better tool.</p>
        <DecisionGuide />
        <CompareTable
          head={["", "Prompting", "RAG", "Fine-tuning"]}
          rows={[
            ["Best for", "Clear tasks, quick changes", "Private or fresh facts, citations", "Format, style, narrow skill, shorter prompts"],
            ["Setup cost", "None", "Searchable index and lookup steps", "Data, training, evaluation"],
            ["Updating", "Edit the prompt", "Update a document", "Retrain"],
            ["Risk", "Long prompts that break easily", "Looking up the wrong text", "Forgetting, overfitting, made-up facts"],
          ]}
        />
        <p>An index is a searchable store of your documents. Overfitting means memorising the training examples instead of learning the pattern.</p>
        <Trap
          title="fine-tuning is the best way to teach a model new facts"
          wrong="Train on 500 company FAQ answers so the model 'knows' the policy. Next month the policy changes and the model still says the old thing, sometimes with a confident invented detail."
          right="Put the policy documents in a retrieval index and answer from the retrieved text with a citation. Fine-tune only for the tone and answer format."
          why="Training nudges behaviour across many examples. It does not give the model a reliable, updatable fact store."
        />
      </Section>

      <Section id="full-cost" title="Why full fine-tuning is expensive" eyebrow="Core">
        <p>Full fine-tuning updates every weight. Each number in the model is called a <strong>parameter</strong>, and 7B means 7 billion of them. While training, the GPU must hold several numbers for every parameter, not only one.</p>
        <p>A common setup uses the Adam optimizer (the rule that decides each update). For each parameter it holds the weight itself and its gradient (the direction to nudge it), 2 bytes each. It also holds a more precise 4-byte master copy of the weight. And it holds two running averages of past gradients, called moments (4 + 4 bytes).</p>
        <p>That adds up to about 16 bytes per parameter. It does not yet count activations (middle results kept for working out the gradients). This is a rule of thumb; exact setups differ.</p>
        <Callout kind="note" title="Going deeper: mixed precision">Weights and gradients in 16-bit with a 32-bit master copy is called mixed precision.</Callout>
        <p>Just <em>running</em> the model needs only the 2-byte weights. Training needs roughly eight times that. Drag the slider and watch where the 80 GB line falls.</p>
        <QuickCheck
          kind="predict"
          question="A 7B-parameter model needs about 14 GB of weights in 16-bit. Roughly how much GPU memory does it take to fully fine-tune it with Adam, before activations?"
          options={["About 14 GB", "About 28 GB", "About 112 GB", "About 1,000 GB"]}
          answer={2}
          explanation="Training needs about 16 bytes per parameter: 7 billion × 16 = 112 GB. Gradients and the optimizer's saved numbers cost far more than the weights themselves. Try the 7B preset in the figure below."
        />
        <MemoryCalculator />
        <p>So one 80 GB GPU is not enough to fully fine-tune even a 7B model this way. You need tricks, such as splitting the optimizer&apos;s numbers across several GPUs. LoRA takes a different route: train far fewer numbers.</p>
      </Section>

      <Section id="lora" title="LoRA: train a thin patch" eyebrow="Core">
        <p>This is the correction note from the start, written properly. Take one weight matrix <Tex>{String.raw`W`}</Tex> with <Tex>{String.raw`d`}</Tex> rows and <Tex>{String.raw`k`}</Tex> columns. Full fine-tuning would learn a full-size change <Tex>{String.raw`\Delta W`}</Tex> (Δ means &ldquo;change&rdquo;) with <Tex>{String.raw`d \cdot k`}</Tex> numbers. LoRA freezes <Tex>{String.raw`W`}</Tex> and writes the change as two small matrices multiplied together.</p>
        <Formula
          tex={String.raw`y = Wx + \frac{\alpha}{r}\,B A x \qquad B \in \mathbb{R}^{d \times r},\; A \in \mathbb{R}^{r \times k},\; r \ll d`}
          label="LoRA forward pass"
          where={[
            [String.raw`x`, "the list of numbers going into this layer (one step of the model)"],
            [String.raw`y`, "the list of numbers coming out"],
            [String.raw`W`, "the frozen matrix from the original training"],
            [String.raw`d,\,k`, "rows and columns of W"],
            [String.raw`r`, "the rank: how many pairs of strips (often 4 to 64)"],
            [String.raw`\alpha`, "a number you choose; the patch is multiplied by α/r"],
            [String.raw`B`, "the tall trained matrix, d rows and r columns"],
            [String.raw`A`, "the flat trained matrix, r rows and k columns"],
            [String.raw`\mathbb{R}^{d \times r}`, "a table of ordinary numbers with d rows and r columns (∈ means “is one of these”)"],
            [String.raw`r \ll d`, "r is much smaller than d"],
          ]}
        >
          <strong>In words:</strong> run the frozen table, then add the patch. Use our strips with r = 1 and α = 1, so α/r = 1, and x = (1, 0, 0, 1).
          The printed table gives Wx = (50, 60, 130, 40). The flat strip gives Ax = 2. The tall strip times 2 is (2, 4, 2, 6). So y = (52, 64, 132,
          46).
        </Formula>
        <p>The trained count is <Tex>{String.raw`r(d+k)`}</Tex> instead of <Tex>{String.raw`d\cdot k`}</Tex>. Matrix <Tex>{String.raw`B`}</Tex> starts at all zeros, and <Tex>{String.raw`A`}</Tex> at small random numbers. So at step 0 the patch adds nothing, and the model equals the original (the base model). Try the sliders, then step through the toy forward pass (one input going through the layer).</p>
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
          <strong>r</strong> sets how much the patch can learn. A bigger r can learn a richer change but trains more numbers. <strong>α</strong> sets
          its volume: the patch is multiplied by α/r. A common habit is to pick α about equal to r or 2r and tune the learning rate (the step size of
          training). Both are settings to try out (hyperparameters), not magic numbers.
        </Callout>
      </Section>

      <Section id="low-rank" title="Why a low rank can be enough" eyebrow="Core">
        <p>Why would a thin patch work? Because the change a fine-tune needs is usually <em>simple</em>. It pushes the model in a few directions, not thousands. Such a change is close to <strong>low rank</strong>: a few strip pairs can rebuild it. (One tall strip times one flat strip is called an outer product.) A method called SVD (see <Link className="text-indigo-700 underline" href="/linear-algebra/svd">Singular value decomposition</Link>) finds the best such rebuild.</p>
        <p>Below, the needed change is two strong directions plus some random noise.</p>
        <LowRankDemo />
        <p>The error drops sharply once the rank reaches the number of strong directions, then barely improves. This is the bet LoRA makes. It does not always hold. A task that needs a large, complicated change may need a higher r, or full fine-tuning.</p>
      </Section>

      <Section id="quant" title="Quantization and QLoRA" eyebrow="Advanced">
        <p>Think of rounding every price on a bill to the nearest ₹10: the list gets shorter to write and a little less exact. <strong>Quantization</strong> does this to weights. It stores each one as a small whole number, plus one shared <em>scale</em>.</p>
        <p>In the simplest way (absmax scaling), the scale is the largest weight, ignoring its sign, divided by the largest whole number available. That is 127 for int8 (8-bit, 1 byte) and 7 for int4 (4-bit, half a byte). Each weight is divided by the scale, rounded and stored. When used, it is multiplied back. The rounding error is the price. In the table, fp16 and bf16 are the usual 2-byte decimal formats.</p>
        <CompareTable
          head={["Format", "Bytes per weight", "7B model weights"]}
          rows={[
            ["fp16 / bf16", "2", "14 GB"],
            ["int8", "1", "7 GB"],
            ["int4", "0.5", "3.5 GB"],
          ]}
          caption="Weights only. Scales, activations and the KV cache (saved work on earlier tokens, which are pieces of text) come on top."
        />
        <QuantizationDemo />
        <p>One unusually large weight (an outlier) stretches the scale, so all the others are rounded more roughly. That is why real methods give each small group of weights (often 32 to 128) its own scale.</p>
        <p><strong>QLoRA</strong> combines the two ideas. Keep the frozen base model in 4-bit. Train small LoRA adapters on top in higher precision. For each calculation the 4-bit weights are turned back into ordinary numbers (dequantized), and the training signal flows through them into the adapters. Memory drops to a fraction, so large models can be fine-tuned on a single GPU. Compare the QLoRA bar in Figure 2.</p>
        <Trap
          title="4-bit quantization keeps quality identical"
          wrong="The model is 4× smaller than fp16, so it must be 4× cheaper at the same quality, no testing needed."
          right="Quantization adds small rounding errors. Quality usually drops a little. How much depends on the method and the model. Measure it on your own task."
          why="Every weight is rounded to a grid. Most errors are harmless, but a few layers and outlier weights are sensitive."
        />
      </Section>

      <Section id="serving" title="Using the adapter, and what can go wrong" eyebrow="Advanced">
        <p>After training, you can <strong>merge</strong> the patch: <Tex>{String.raw`W' = W + \tfrac{\alpha}{r}BA`}</Tex> (W&prime; is the new table). It has the same shape as the original, so answering (inference) has no extra delay (latency). Or keep the adapters separate. Then one base model can serve many adapters, one per customer or task, swapped for each request.</p>
        <p>The risks are about the data and the behaviour you break while changing behaviour:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li><strong>Catastrophic forgetting.</strong> Training hard on a narrow task can erase general abilities, such as following other instructions.</li>
          <li><strong>Overfitting.</strong> A small dataset trained for many epochs (full passes over the data) gets memorised. The training loss (error on the training examples) falls, but real performance does not.</li>
          <li><strong>Bad data.</strong> A few hundred clean, consistent examples usually beat thousands of noisy ones. The model learns your mistakes too.</li>
        </ul>
        <p>Always evaluate before and after, on your target task <em>and</em> on a small set of general tasks. A rise on the first with a fall on the second is forgetting.</p>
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
            a: "In short: use RAG when the model lacks facts, and fine-tune when it lacks a habit. Ask what is missing. If the model lacks facts (private, fresh, or needing citations), use RAG: knowledge stays in an index you can update and cite. If it lacks a behaviour (an exact format, tone or narrow skill, or you need shorter prompts and lower latency), fine-tune. Try prompting first. The two combine: RAG for facts, a light fine-tune for style.",
          },
          {
            q: "How does LoRA work, and why does it save memory?",
            level: "Medium",
            a: "In short: you keep the big table and train only two thin ones, so there is far less to hold. Freeze the pretrained matrix W (d×k) and learn a change ΔW = B·A, with B (d×r), A (r×k) and r ≪ d. The forward pass is y = Wx + (α/r)BAx. Only r(d+k) numbers are trained, so gradients and Adam state exist only for those, instead of for every weight. For r = 8 on a 4096×4096 matrix that is about 0.39% of its parameters. B starts at zero so training starts from the base model, and after training BA can be merged into W with no extra latency.",
          },
          {
            q: "What do the rank r and α control?",
            level: "Medium",
            a: "In short: r sets how much the patch can learn, and α sets how strongly it is applied. r is the patch's capacity: more rank means a richer update and more trained parameters, with diminishing returns when the needed change is nearly low rank. α sets the scale of the update: it is multiplied by α/r, which acts like a learning-rate-style knob and keeps the update size comparable when you change r. Both are tuned; a common start is r between 8 and 64 and α near r or 2r.",
          },
          {
            q: "What is QLoRA?",
            level: "Medium",
            a: "In short: it is LoRA with the big frozen model squeezed into 4 bits. QLoRA fine-tunes with LoRA on top of a base model stored in 4-bit. The frozen base weights are dequantized on the fly for each matrix multiply, while the small adapters, their gradients and optimizer state stay in higher precision. The base costs about 0.5 byte per weight instead of 2, so large models fit on a single GPU. The cost is a small quality loss from quantization and slower steps from dequantizing.",
          },
          {
            q: "How much memory does it take to fully fine-tune a 7B model?",
            level: "Hard",
            a: "In short: about 112 GB, far more than running it. Rule of thumb with mixed-precision Adam: 2 B weights + 2 B gradients + 4 B fp32 master weights + 4 B + 4 B Adam moments = 16 bytes per parameter. 7×10⁹ × 16 B = 112 GB, before activations, which add more depending on batch size and sequence length. For comparison, inference in 16-bit needs about 14 GB. So it does not fit on one 80 GB GPU without sharding the optimizer state across GPUs, or without switching to LoRA or QLoRA.",
          },
          {
            q: "How would you detect catastrophic forgetting?",
            level: "Hard",
            a: "In short: test old skills and the new task, before and after. Build two evaluation sets before training: one for the target task and one of general abilities (instruction following, a few public benchmarks, safety prompts, your own regression prompts). Score the base model and the fine-tuned model on both. Target up with general down means forgetting. Mitigate by lowering the learning rate, using a smaller r or fewer epochs, mixing in some general data, or keeping the adapter separate so you can switch it off.",
          },
        ]}
      />
    </>
  );
}

function SubPoints() {
  return (
    <ul className="ml-5 list-disc space-y-1">
      <li>The patch is trained per matrix. Usually the ones in attention (where tokens look at each other) get one, and often the MLP (small feed-forward) layers too.</li>
      <li>One frozen base can serve many adapters: a small file per task or customer.</li>
      <li>Adapters are tiny to store and quick to swap, which makes experiments cheap.</li>
    </ul>
  );
}
