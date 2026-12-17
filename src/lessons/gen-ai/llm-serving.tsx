import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BatchingSim, CostLab, KvCalculator, RequestTimeline, SpeculativeLab } from "./widgets/llm-serving";

function GpuPicture() {
  return (
    <svg viewBox="0 0 260 162" className="h-auto w-full max-w-sm" role="img" aria-label="A GPU memory box holding model weights and a KV cache bar that grows with each generated token; one arrow per token reads all of it">
      <rect x="10" y="10" width="170" height="130" rx="8" fill="none" stroke="#64748b" strokeWidth="2" />
      <text x="20" y="28" fontSize="11" fill="#64748b">GPU memory</text>
      <rect x="22" y="40" width="146" height="30" rx="4" fill="#8b5cf6" />
      <text x="30" y="60" fontSize="12" fill="#ffffff">weights (fixed)</text>
      <rect x="22" y="84" width="60" height="30" rx="4" fill="#06b6d4" />
      <rect x="82" y="84" width="40" height="30" rx="4" fill="#06b6d4" fillOpacity="0.35" strokeDasharray="4 3" stroke="#06b6d4" />
      <text x="28" y="104" fontSize="12" fill="#ffffff">KV cache</text>
      <text x="126" y="104" fontSize="11" fill="#64748b">grows</text>
      <path d="M180 55 L228 55 L228 100 L180 100" fill="none" stroke="#f97316" strokeWidth="2" />
      <path d="M180 100 L188 95 M180 100 L188 105" stroke="#f97316" strokeWidth="2" />
      <rect x="208" y="70" width="46" height="28" rx="4" fill="#f97316" />
      <text x="214" y="88" fontSize="11" fill="#ffffff">1 token</text>
      <text x="10" y="156" fontSize="10" fill="#64748b">every new token rereads everything in the box</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Training a model is a one-time cost. <em>Serving</em> it is the bill you pay on every request, forever. This lesson explains what
        a GPU actually does while a chatbot answers you, why that work is limited by memory rather than by arithmetic, and the tricks (KV
        cache, batching, speculative decoding, quantization) that decide how many users one GPU can serve.
      </Lead>

      <BigIdea
        hook="Generating text is a memory-reading race: every new token rereads the whole model and its KV cache, so serve many requests at once and keep the cache small."
        because="At small batch the GPU can do the arithmetic for one token far faster than it can fetch the weights from memory. The fetch is the bottleneck, so extra requests that share the same fetch are nearly free."
        mnemonic="Prefill is a sprint (parallel, compute). Decode is a walk with a heavy backpack (one token, reread everything)."
      >
        <GpuPicture />
      </BigIdea>

      <Section id="two-phases" title="Two phases: prefill and decode" eyebrow="Basics">
        <p>
          This lesson builds on <Link href="/deep-learning/transformer-end-to-end">Inside an LLM, end to end</Link>, where you saw one forward pass
          and the KV cache. Here we go from one forward pass to a production service. Every request has two phases.
        </p>
        <SubHeading>Prefill: read the prompt</SubHeading>
        <p>
          The model processes all prompt tokens <em>at once</em>, in parallel. There is a lot of arithmetic and the GPU is busy, so prefill
          is <strong>compute-bound</strong>. It ends when the first output token is ready. That wait is the{" "}
          <strong>time to first token (TTFT)</strong>, the delay you feel before the answer starts.
        </p>
        <SubHeading>Decode: write the answer</SubHeading>
        <p>
          Now the model produces one token per step, and each token needs the one before it, so the steps cannot run in parallel. Each step
          must read <em>all the weights</em> and <em>the whole KV cache</em> from memory to produce a single token. The GPU spends most of
          its time waiting for memory, so decode is <strong>memory-bandwidth-bound</strong>. The average gap between tokens is the{" "}
          <strong>time per output token (TPOT)</strong>.
        </p>
        <Formula
          tex={String.raw`t_{\text{prefill}} \approx \frac{2\,P\,n}{\text{FLOP/s}} \qquad t_{\text{decode step}} \approx \frac{\text{weight bytes} + \text{KV bytes}}{\text{memory bandwidth}}`}
          where={[
            ["P", "number of parameters"],
            ["n", "prompt tokens"],
          ]}
        >
          Both are <strong>first-order estimates</strong>: they ignore overheads, attention arithmetic and kernel inefficiency. They are good
          enough to show where the time goes.
        </Formula>
        <p>
          Play with Figure 1. The hardware numbers are <em>assumptions</em>, not the spec of any product. Notice how a longer prompt raises
          TTFT, a longer answer raises decode time, and the red arithmetic bar stays tiny next to the memory bar.
        </p>
        <RequestTimeline />
        <Callout kind="intuition" title="Why does the prompt not need a step per token?">
          During prefill we already know every prompt token, so the model can process them side by side. During decode the next token does
          not exist until the current step finishes. That is why a 2,000-token prompt can be read in a fraction of a second, but a
          300-token answer takes seconds.
        </Callout>
      </Section>

      <Section id="memory-bound" title="Why decode is memory-bound" eyebrow="The key idea">
        <p>
          Count the work for one token at batch size 1. Each parameter is used in one multiply and one add, so about{" "}
          <strong>2 FLOPs per parameter</strong>. But in fp16 each parameter is 2 bytes, so the GPU must <strong>read 2 bytes per
          parameter</strong> from memory. That is about <strong>1 FLOP per byte</strong>. A modern GPU can do on the order of a hundred
          FLOPs in the time it takes to fetch one byte, so almost all of the arithmetic units sit idle waiting for data. The ratio of FLOPs
          to bytes is called <strong>arithmetic intensity</strong>.
        </p>
        <p>
          Now serve <Tex>B</Tex> requests together. The weights are read once and used for all <Tex>B</Tex> tokens, so the work doubles when
          the batch doubles, but the weight traffic does not. Intensity rises to about <Tex>B</Tex> FLOPs per byte. As long as the step is
          still memory-bound, a bigger batch costs almost nothing extra per request.
        </p>
        <QuickCheck
          kind="predict"
          question="One GPU decodes a 7B model for a single request. You now add a second request to the same batch. About how much slower does each request's decode step get?"
          options={[
            "About 2× slower, since there is twice as much work",
            "Barely slower (under 10%)",
            "Faster, because the GPU is warmed up",
            "Exactly the same, to the microsecond",
          ]}
          answer={1}
          explanation={
            <>
              Barely slower. The step is dominated by reading 14 GB of weights, and both requests share that read. Only the second request&apos;s
              KV cache is extra traffic. Under our assumed hardware the step goes from 7.52 ms to 8.05 ms with multi-head attention, about
              1.07×, while throughput nearly doubles. Figure 5 below lets you see this yourself.
            </>
          }
        />
        <Trap
          title="Decode speed is limited by the GPU's FLOPs"
          wrong="A GPU with 2× the FLOP/s will generate tokens about 2× faster."
          right="At small batch, decode speed follows memory bandwidth. Doubling FLOP/s changes almost nothing; doubling bandwidth nearly doubles tokens per second."
          why="In Figure 1, the arithmetic for one decode step takes about 0.09 ms, but reading the weights takes 7 ms. Prefill, in contrast, really is limited by FLOPs."
        />
      </Section>

      <Section id="kv-cache" title="KV cache memory" eyebrow="Core">
        <p>
          The KV cache stores the <em>key</em> and <em>value</em> vectors of every earlier token, in every layer, so that attention does not
          have to recompute them. Its size is:
        </p>
        <Formula
          tex={String.raw`\text{KV bytes} = 2 \times L \times n_{kv} \times d_{head} \times \text{context} \times \text{batch} \times \text{bytes}`}
          where={[
            ["2", "keys and values"],
            ["L", "layers"],
            ["n_{kv}", "number of KV heads"],
            ["d_{head}", "head dimension"],
          ]}
        />
        <p>
          For a 7B-class model with 32 layers, 32 heads and head dimension 128 in fp16: 2 × 32 × 32 × 128 × 2 = 524,288 bytes, about half a
          megabyte <em>per token</em>. A 4,096-token sequence therefore holds about 2.1 GB of cache. The cache grows with every generated
          token and with every extra user.
        </p>
        <SubHeading>Grouped-query attention shrinks the cache</SubHeading>
        <p>
          In ordinary multi-head attention each of the 32 query heads has its own key and value head. In{" "}
          <strong>grouped-query attention (GQA)</strong> several query heads share one KV head: with 8 KV heads the cache is 4× smaller. In{" "}
          <strong>multi-query attention (MQA)</strong> all heads share a single KV head: 32× smaller. Quality drops little, which is why many
          recent open models use GQA.
        </p>
        <Trap
          title="The KV cache is small compared with the weights"
          wrong="A 7B model is 14 GB, and a conversation's cache is a few megabytes, so the cache is a rounding error."
          right="At 32,768 tokens and batch 8, a multi-head 7B-class model needs 2 × 32 × 32 × 128 × 2 bytes × 32,768 × 8 ≈ 137 GB of cache, about ten times the weights. With GQA (8 KV heads) it is still about 34 GB."
          why="Weights are a fixed cost. The cache scales with context × batch, so at long context it can dominate memory and limit how many users fit. Try the 'Long context, batch 8' preset below."
        />
        <KvCalculator />
        <Callout kind="tip" title="Cache is why long prompts cost real money">
          Every concurrent user holds cache memory for as long as their conversation is active. That memory, not compute, is often what
          limits a GPU to a handful of long conversations.
        </Callout>
      </Section>

      <Section id="batching" title="Batching: static, continuous and PagedAttention" eyebrow="Core">
        <p>
          Batching is the main lever because decode is memory-bound. The question is <em>how</em> to form the batch when requests have very
          different output lengths.
        </p>
        <p>
          <strong>Static batching</strong> collects a fixed group, runs them together and returns only when the longest request finishes.
          Short requests finish early and their slots sit idle. <strong>Continuous (in-flight) batching</strong> works one token step at a
          time: the moment a sequence finishes, its slot is given to a waiting request, so slots stay full and short requests return early.
        </p>
        <p>
          Step through Figure 3. With the &quot;Mixed&quot; workload both modes produce the same 40 tokens, but continuous batching finishes
          sooner, uses slots better and lowers the average wait. Then try &quot;All equal&quot;: the advantage disappears, because nobody waits for a
          straggler.
        </p>
        <BatchingSim />
        <Callout kind="note" title="PagedAttention in one paragraph">
          A request&apos;s KV cache grows by one token at a time, and we do not know its final length. Reserving a maximum-length block per
          request wastes memory through fragmentation. PagedAttention (used in vLLM) splits the cache into small fixed-size blocks, like
          pages in an operating system, and keeps a table that maps a sequence&apos;s tokens to blocks anywhere in memory. Memory waste is
          small, so more sequences fit in the same GPU. It also lets requests share blocks, for example a common system prompt. For the OS idea
          behind it, see <Link href="/os-networking/virtual-memory">Memory &amp; virtual memory</Link>.
        </Callout>
      </Section>

      <Section id="speculative" title="Speculative decoding" eyebrow="Advanced">
        <p>
          Decode is slow because the big model produces one token per memory sweep. But checking tokens is cheaper than inventing them:
          a big-model pass over <Tex>k</Tex> proposed tokens costs about the same as one decode step, since the weight read dominates.
        </p>
        <StepsIdea />
        <Formula
          tex={String.raw`\mathbb{E}[\text{tokens per big pass}] = \frac{1-\alpha^{k+1}}{1-\alpha}`}
          where={[
            [String.raw`\alpha`, "chance the big model accepts one draft token (assumed independent)"],
            ["k", "number of draft tokens proposed"],
          ]}
        >
          Each round keeps the accepted prefix plus one token from the big model itself, so you always get at least 1 token per pass.
        </Formula>
        <Callout kind="definition" title="The output does not change">
          With the standard accept/reject rule (accept a draft token with probability min(1, p_big / p_draft), otherwise resample from the
          corrected distribution), the tokens come out with exactly the big model&apos;s distribution. Speculative decoding is a pure speed-up,
          not an approximation.
        </Callout>
        <QuickCheck
          kind="predict"
          question="The draft model is accepted with probability α = 0.8 per token and proposes k = 4 tokens. About how many tokens does one big-model pass produce on average?"
          options={["0.8", "About 3.4", "4", "5"]}
          answer={1}
          explanation={
            <>
              (1 − 0.8⁵) ÷ (1 − 0.8) = (1 − 0.32768) ÷ 0.2 ≈ 3.36. It is not 5, because a rejection stops the run early. Drag α and k in the
              figure below to see how fast the gain saturates.
            </>
          }
        />
        <SpeculativeLab />
        <p>
          The simple speed-up model: one round costs <Tex>{String.raw`1 + kc`}</Tex> big-model steps, where <Tex>c</Tex> is the draft cost as
          a fraction of a big step, so speedup = tokens per pass ÷ (1 + k·c). With α = 0.8, k = 4 and c = 0.05 that is 3.36 ÷ 1.2 ≈ 2.8×. If
          α is low, a longer draft wastes work and the curve falls.
        </p>
      </Section>

      <Section id="cost" title="Cost: from tokens per second to dollars" eyebrow="Advanced">
        <p>
          A GPU rents by the hour, so the cost of a token is simply the hourly price divided by how many tokens the GPU makes in that hour.
        </p>
        <Formula
          tex={String.raw`\text{cost per 1M tokens} = \frac{\$\text{ per hour}}{\text{tokens per hour}} \times 10^{6}`}
        >
          Tokens per hour = tokens per second × 3,600, and tokens per second grows with batch size until memory or compute is full.
        </Formula>
        <p>
          Figure 5 turns the whole lesson into one number. With the assumed hardware, GQA and a $2 per hour GPU, batch 1 gives about $3.96
          per million output tokens and batch 64 about $0.13: the same GPU, thirty times cheaper per token, just by sharing the weight read.
          The curve ends where the KV cache fills the GPU.
        </p>
        <CostLab />
        <SubHeading>Why input tokens are cheaper than output tokens</SubHeading>
        <p>
          Input tokens go through prefill: parallel, compute-bound, and the GPU is used efficiently. Output tokens go through decode:
          sequential and memory-bound, so each one occupies the GPU for a whole weight sweep. That is why providers usually price input
          tokens lower than output tokens.
        </p>
        <SubHeading>Levers that cut cost</SubHeading>
        <CompareTable
          head={["Lever", "What it does", "Effect"]}
          rows={[
            [
              <strong key="q">Quantization</strong>,
              <>int8/int4 weights shrink memory traffic (see <Link href="/gen-ai/fine-tuning-lora">Fine-tuning, LoRA &amp; quantization</Link>)</>,
              "Faster decode, more room for cache",
            ],
            [<strong key="b">Bigger batches</strong>, "Share each weight read between more requests", "More tokens per second until memory fills"],
            [<strong key="p">Prefix / prompt caching</strong>, "Reuse the KV cache of a repeated prompt start", "Skips prefill for shared text"],
            [<strong key="m">Mixture of experts</strong>, "Only some parameters are active per token", "Less compute per token; all weights still stored"],
            [<strong key="d">Distillation</strong>, "Train a smaller model to imitate a bigger one", "Cheaper to serve at similar quality"],
          ]}
        />
        <p className="mt-3">
          Prefix caching is the same idea as a normal <Link href="/system-design/caching">cache</Link>: pay once, reuse many times. For agents that
          call the model in a loop, <Link href="/gen-ai/agents-tools">Agents &amp; tool use</Link> shows why long repeated prompts make it matter.
        </p>
        <Trap
          title="Quantization only saves disk space"
          wrong="int4 weights make the file smaller, and that is all."
          right="At small batch, decode time is mostly the weight read, so int4 weights (a quarter of fp16) make decode up to about 3.8× faster in our model: 7.13 ms down to 1.88 ms per step."
          why="Smaller weights mean fewer bytes to fetch each step. The KV cache stays the same unless you quantize it too."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer from memory, flip the card, then rate yourself honestly.</p>
        <RecallCards
          cards={[
            { front: "Which phase sets TTFT, and is it compute- or memory-bound?", back: "Prefill. It reads the whole prompt in parallel, so it is compute-bound. TTFT = time until the first output token." },
            { front: "Why is decode memory-bound at batch size 1?", back: "Each token needs ~2 FLOPs per parameter but must read ~2 bytes per parameter. About 1 FLOP per byte is far too low to keep the GPU busy." },
            { front: "KV cache bytes formula?", back: "2 × layers × KV heads × head dim × context × batch × bytes per number. The 2 is keys plus values." },
            { front: "7B-class model (32 layers, 32 KV heads, head dim 128, fp16): KV per token?", back: "2 × 32 × 32 × 128 × 2 = 524,288 bytes, about 0.5 MB. With 8 KV heads (GQA) it is 131,072 bytes, 4× smaller." },
            { front: "Does the KV cache stay small next to the weights?", back: "No. At 32,768 tokens and batch 8, a multi-head 7B-class cache is about 137 GB versus 14 GB of fp16 weights." },
            { front: "Why does continuous batching beat static batching?", back: "A finished sequence's slot is refilled at once, so no slot waits for the longest request. Toy run: 83% slot use vs 63%." },
            { front: "α = 0.8, k = 4: expected tokens per big-model pass?", back: "(1 − 0.8⁵) ÷ (1 − 0.8) ≈ 3.36. Always at least 1, and the output distribution is unchanged." },
            { front: "Why are output tokens priced higher than input tokens?", back: "Input goes through parallel prefill. Output goes through sequential, memory-bound decode, one token per weight sweep." },
          ]}
        />
        <Connections
          items={[
            { href: "/deep-learning/transformer-end-to-end", title: "Inside an LLM, end to end", why: "The forward pass and KV cache that this lesson scales up." },
            { href: "/gen-ai/fine-tuning-lora", title: "Fine-tuning, LoRA & quantization", why: "Quantization shrinks the weights, so each decode step reads fewer bytes." },
            { href: "/gen-ai/agents-tools", title: "Agents & tool use", why: "Loops of model calls multiply serving cost; prefix caching helps." },
            { href: "/system-design/caching", title: "Caching", why: "Prefix caching and KV cache reuse follow the same hit-rate logic." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Two phases", body: "Prefill is parallel and compute-bound (sets TTFT). Decode is one token at a time and memory-bound (sets TPOT)." },
            { title: "Memory beats FLOPs", body: "Decode time ≈ (weight bytes + KV bytes) ÷ memory bandwidth. Batching shares the weight read across requests." },
            { title: "KV cache", body: "2 × L × n_kv × d_head × context × batch × bytes. GQA/MQA cut n_kv; long context × big batch can exceed the weights." },
            { title: "Batching", body: "Continuous batching refills finished slots at once. PagedAttention stores the cache in fixed blocks to cut fragmentation." },
            { title: "Speculative decoding", body: "A draft model proposes k tokens, the big model checks them in one pass. Tokens per pass = (1 − α^(k+1)) ÷ (1 − α); output unchanged." },
            { title: "Cost", body: "$ per hour ÷ tokens per hour. Levers: quantization, batching, prefix caching, mixture of experts, distillation, shorter prompts." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What are prefill and decode, and how do they differ?",
            a: (
              <>
                Prefill processes the whole prompt in parallel and fills the KV cache. It is compute-bound and ends with the first output token.
                Decode generates one token per step, each step reading all weights and the KV cache. It is memory-bandwidth-bound because it does
                about 1 FLOP per byte read at batch 1. Prefill gets high GPU utilisation; decode needs batching to use the GPU well.
              </>
            ),
          },
          {
            level: "Easy",
            q: "What are TTFT and TPOT? What affects each?",
            a: (
              <>
                TTFT (time to first token) is the delay before the first output token: queueing plus prefill, so it grows with prompt length and
                compute. TPOT (time per output token) is the average gap between later tokens: set by weight and KV-cache reads per step, so it
                depends on memory bandwidth, model size, precision, context length and batch size. Chat feels fast when both are low.
              </>
            ),
          },
          {
            level: "Medium",
            q: "How large is the KV cache, and how does GQA help?",
            a: (
              <>
                KV bytes = 2 × layers × KV heads × head dim × context × batch × bytes per number. For a 7B-class model (32 layers, 32 KV heads,
                head dim 128, fp16) that is 524,288 bytes per token, about 2.1 GB for a 4,096-token sequence. Grouped-query attention shares each
                KV head among several query heads: going from 32 to 8 KV heads makes the cache 4× smaller, so more sequences fit and each decode
                step reads less memory, with little loss in quality.
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is continuous batching and why does it raise throughput?",
            a: (
              <>
                Batches are formed per decode step. When a sequence finishes, its slot is immediately given to a waiting request instead of staying
                idle until the whole batch ends, as in static batching. Slots stay busy, short requests are not held hostage by long ones, and
                average latency falls. In our toy run of 6 requests with 3 slots, utilisation rose from 63% to 83% and average latency fell from 15
                to 9.3 steps. PagedAttention complements it by storing the cache in fixed-size blocks to avoid fragmentation.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Explain speculative decoding. When does it help and does it change the output?",
            a: (
              <>
                A small draft model proposes k tokens cheaply. The big model scores all of them in one forward pass, accepts the longest prefix
                that passes the accept/reject test, and adds one token of its own. With acceptance probability α per token (independent), the
                expected tokens per big pass is (1 − α^(k+1)) ÷ (1 − α); for α = 0.8 and k = 4 it is about 3.36. It helps when decode is
                memory-bound and the draft is cheap and agrees often with the big model; if α is low or the draft is slow, it can be slower. The
                standard rejection-sampling rule keeps the big model&apos;s exact output distribution.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your LLM service costs too much. How would you cut cost by 2×?",
            a: (
              <>
                Find the bottleneck first. Likely wins: (1) raise batch size with continuous batching and a paged cache, because decode is
                memory-bound and each weight read is shared; (2) quantize weights to int8 or int4 for less traffic per step and more room for
                cache; (3) use GQA or quantize the KV cache to fit more concurrent sequences; (4) cache repeated prompt prefixes so prefill is
                skipped; (5) route easy requests to a smaller or distilled model; (6) shorten prompts and cap output lengths; (7) speculative
                decoding for latency-sensitive traffic. Measure quality after each change, since some of these are not free.
              </>
            ),
          },
        ]}
      />
    </>
  );
}

function StepsIdea() {
  return (
    <ol className="my-3 list-decimal space-y-1 pl-6">
      <li>The small draft model quickly guesses the next <em>k</em> tokens.</li>
      <li>The big model checks all <em>k</em> guesses in a single pass, in parallel (like prefill).</li>
      <li>Keep the guesses up to the first wrong one, then add the big model&apos;s own token at that position. If all <em>k</em> were right, add one bonus token.</li>
      <li>Every round yields between 1 and <em>k</em> + 1 tokens for about the price of one big-model step.</li>
    </ol>
  );
}
