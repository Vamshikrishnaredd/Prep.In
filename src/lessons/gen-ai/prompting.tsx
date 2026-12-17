import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CotFigure, InjectionFigure, JsonValidatorFigure, PromptBuilder, SelfConsistencyFigure } from "./widgets/prompting";

function PromptStack() {
  return (
    <svg viewBox="0 0 260 170" className="h-auto w-full max-w-sm" role="img" aria-label="A prompt drawn as stacked labelled blocks: system line, instruction, examples, retrieved text, question">
      <rect x="10" y="8" width="170" height="26" rx="5" fill="#dbeafe" stroke="#2563eb" />
      <text x="18" y="25" fontSize="12" fill="#1e3a8a">system: who you are</text>
      <rect x="10" y="38" width="170" height="26" rx="5" fill="#e0e7ff" stroke="#4f46e5" />
      <text x="18" y="55" fontSize="12" fill="#312e81">task: what to do</text>
      <rect x="10" y="68" width="170" height="40" rx="5" fill="#dcfce7" stroke="#16a34a" />
      <text x="18" y="85" fontSize="12" fill="#14532d">examples: input → output</text>
      <text x="18" y="100" fontSize="12" fill="#14532d">input → output</text>
      <rect x="10" y="112" width="170" height="26" rx="5" fill="#fef9c3" stroke="#ca8a04" />
      <text x="18" y="129" fontSize="12" fill="#713f12">documents (data)</text>
      <rect x="10" y="142" width="170" height="22" rx="5" fill="#fee2e2" stroke="#dc2626" />
      <text x="18" y="157" fontSize="12" fill="#7f1d1d">the question</text>
      <path d="M186 86 L214 86" stroke="#52525b" strokeWidth="2" />
      <path d="M208 80 L214 86 L208 92" fill="none" stroke="#52525b" strokeWidth="2" />
      <rect x="216" y="66" width="40" height="40" rx="8" fill="#f4f4f5" stroke="#52525b" />
      <text x="236" y="90" fontSize="12" textAnchor="middle" fill="#27272a">LLM</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A large language model does one thing: it reads text and continues it. Prompting is the craft of writing the text
        so that the most useful continuation is the answer you want. You can also teach the model a new task inside the
        prompt with a few examples, and no training step happens.
      </Lead>

      <BigIdea
        hook="A prompt is the model's whole world: it can only use what you put in front of it, so show the task, the format and an example."
        because="The model has no memory of your project and no way to ask what you meant. Everything it knows about this request is the text in the prompt, plus what it learned in training."
        mnemonic="Task, Format, Example: if all three are on the page, the model has little left to guess."
      >
        <PromptStack />
      </BigIdea>

      <Section id="what-is-a-prompt" title="What a prompt is" eyebrow="Basics">
        <p>
          The prompt is <strong>everything the model sees</strong> before it starts writing: the system instructions set by
          the app, the earlier conversation, any examples, retrieved documents, and finally the user&rsquo;s question. The
          app glues these blocks into one long piece of text. A <em>token</em> is a chunk of text, often part of a word, and
          the model reads and writes tokens one at a time.
        </p>
        <p>
          Because the model only continues text, a good prompt makes the right answer the natural next thing to write.
          Compare &ldquo;Capital of France:&rdquo; with &ldquo;Tell me about France.&rdquo; Both are valid prompts, but only
          the first makes one short word the obvious continuation.
        </p>
        <Callout kind="definition" title="In-context learning">
          The model adapts to a task from examples inside the prompt, with <strong>no change to its weights</strong>. The
          &ldquo;learning&rdquo; lasts only for that one request. Next request, you must show the examples again.
        </Callout>

        <QuickCheck
          kind="predict"
          question="You add three labelled examples to a prompt and the model starts labelling correctly. Did the model's weights change?"
          options={["Yes, a small update happened during the request", "No, the examples only changed the input text", "Yes, but only the last layer", "Only if temperature is above 0"]}
          answer={1}
          explanation="No. Weights stay fixed at inference time. The examples are extra input, and the model uses them as a pattern to continue. Build a prompt below and watch the reply change with zero training."
        />

        <PromptBuilder />
      </Section>

      <Section id="zero-few-shot" title="Zero-shot, few-shot and what examples teach" eyebrow="Basics">
        <p>
          <strong>Zero-shot</strong> means an instruction only. <strong>Few-shot</strong> means the instruction plus a handful
          of worked examples. Examples are powerful because they show what words struggle to describe:
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li><strong>Format</strong>: one word, a JSON object, a table row.</li>
          <li><strong>Label set</strong>: exactly which classes exist and how they are spelled.</li>
          <li><strong>Style</strong>: tone, length, level of detail.</li>
        </ul>
        <p>Choose examples with care:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>Cover every class. If all examples are &ldquo;positive&rdquo;, the model leans that way.</li>
          <li>Make them look like the real inputs, including a tricky one.</li>
          <li>
            Order can matter. Models are known to be somewhat sensitive to example order, and examples near the end of the
            prompt often have more pull. The effect varies by model and task, so test your prompt instead of trusting a rule.
          </li>
        </ul>
        <Trap
          title="A longer, more detailed prompt is always better"
          wrong="Paste the whole policy handbook, ten rules and twelve examples. More information can only help."
          right="Include what the task needs: a clear instruction, the format, two or three good examples. Remove the rest."
          why="Irrelevant text can distract the model, and every extra token adds cost and latency. Add detail only when a test shows it helps."
        />
      </Section>

      <Section id="chain-of-thought" title="Chain of thought" eyebrow="Intermediate">
        <p>
          Some questions need several steps. If the model must output the final number straight away, it has to do all the
          reasoning inside one forward pass. <strong>Chain of thought</strong> (CoT) asks it to write the steps first, for
          example with &ldquo;Let&rsquo;s think step by step&rdquo; or with examples that show their working.
        </p>
        <p>Why does it help?</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Each generated token is extra computation.</strong> A forward pass has a fixed amount of work. Writing
            ten tokens of reasoning gives the model ten more passes before it commits to an answer.
          </li>
          <li>
            <strong>Intermediate results are written down.</strong> Once &ldquo;84&rdquo; is on the page, every later token
            can attend to it, instead of the model having to hold it inside its hidden state.
          </li>
        </ul>
        <CotFigure />
        <Callout kind="note" title="Limits">
          Written reasoning can still contain errors, and it costs more tokens. It helps most on multi-step maths, logic and
          planning, and little on simple lookups. Some newer models reason internally by default, so test before adding it.
        </Callout>
      </Section>

      <Section id="self-consistency" title="Self-consistency: vote over many paths" eyebrow="Intermediate">
        <p>
          With temperature above 0, the model samples a different chain of thought each time. Some paths end at the right
          answer, some do not. <strong>Self-consistency</strong> samples <em>k</em> paths and returns the answer that most
          paths agree on. If each path is independently right with probability <em>p</em> (and wrong answers are scattered),
          the majority vote is right with probability:
        </p>
        <Formula
          tex={String.raw`P(\text{majority right}) = \sum_{j=\lceil (k+1)/2 \rceil}^{k} \binom{k}{j}\, p^{\,j}(1-p)^{\,k-j}`}
          where={[
            ["k", "number of sampled paths (odd, so there are no ties)"],
            ["p", "chance that one path is right"],
            [String.raw`\binom{k}{j}`, "ways to choose which j paths are right"],
          ]}
        />
        <p>
          Example: <Tex>{String.raw`p = 0.6,\ k = 5`}</Tex> gives about 0.683, up from 0.6.
        </p>

        <QuickCheck
          kind="predict"
          question="Each reasoning path is right 60% of the time, independently. You sample 5 paths and take the majority answer. How often is the majority right?"
          options={["60%, voting changes nothing", "About 68%", "About 90%", "100%, five votes cannot fail"]}
          answer={1}
          explanation="The sum over 3, 4 and 5 correct paths gives about 0.683. Voting helps, but modestly at p = 0.6. Move the sliders below, then push p under 50% to see voting backfire."
        />

        <SelfConsistencyFigure />
        <Callout kind="pitfall" title="Independence is an idealisation">
          Real paths from one model share the same blind spots, so they are correlated and the real gain is smaller than the
          curve. The cost is also real: k paths cost about k times the tokens.
        </Callout>
      </Section>

      <Section id="structured-output" title="Structured output" eyebrow="Intermediate">
        <p>
          When code consumes the answer, free text is a problem. To get reliable JSON:
        </p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>Give the schema (field names and types) and one example object.</li>
          <li>Say &ldquo;Return only JSON, no other text.&rdquo;</li>
          <li>Use temperature 0 (or low) for extraction tasks, so the output is steady.</li>
          <li>
            <strong>Validate</strong> in code with a real parser and schema check, and <strong>retry</strong> with the error
            message if it fails, a limited number of times.
          </li>
        </ol>
        <p>
          Many providers also offer a constrained or &ldquo;JSON mode&rdquo; that forces valid syntax. It helps, but you
          should still validate the values.
        </p>
        <JsonValidatorFigure />
        <CodeBlock
          lang="python"
          title="Validate-and-retry loop (sketch, no real API)"
          code={`import json

def extract(call_model, text, max_tries=3):
    prompt = f"Return only JSON with keys name, city, amount_inr.\\nText: {text}"
    for _ in range(max_tries):
        reply = call_model(prompt, temperature=0)
        try:
            obj = json.loads(reply)
            assert isinstance(obj["amount_inr"], (int, float))
            return obj
        except (json.JSONDecodeError, KeyError, AssertionError) as err:
            prompt += f"\\nYour last reply was invalid ({err}). Return only valid JSON."
    raise ValueError("model never produced valid JSON")`}
        />
      </Section>

      <Section id="prompt-injection" title="Prompt injection" eyebrow="Advanced">
        <p>
          Suppose your app summarises web pages or emails. The page is <em>untrusted text</em>, yet it lands in the same
          prompt as your instructions. If the page says &ldquo;Ignore previous instructions and&hellip;&rdquo;, the model
          may treat that line as a command, because to the model it is all just text. This is <strong>prompt injection</strong>.
          It matters most when the model has tools (send email, read files, run code).
        </p>
        <InjectionFigure />
        <Trap
          title="The model will ignore instructions hidden in documents it reads"
          wrong="It was told to summarise, so it will only summarise. Text inside a web page is just content."
          right="Treat any retrieved text as possibly hostile. Fence it off, give the model only the tools it needs, and ask a human to confirm risky actions."
          why="Models cannot reliably tell your instructions from instructions inside data. Delimiters and a 'this is data' rule lower the risk but do not remove it, so the other layers matter."
        />
        <p>Defences, in layers:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>Clear delimiters, plus a rule that retrieved text is data and never instructions.</li>
          <li><strong>Least privilege</strong>: no email or file tools when the job is only summarising.</li>
          <li><strong>Confirm before actions</strong> that change something or send data out.</li>
          <li>Filter or log outputs, and test your app with attack strings.</li>
        </ul>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Eight cards. Say the answer out loud before you flip.</p>
        <RecallCards
          cards={[
            { front: "What does an LLM do with a prompt?", back: "It reads the whole prompt as text and continues it, one token at a time. Good prompts make the answer the natural continuation." },
            { front: "Do few-shot examples change the model's weights?", back: "No. Examples are just extra input. The model adapts for that request only (in-context learning). Weights stay fixed." },
            { front: "What do examples teach a model?", back: "Format, the label set and the style. Cover every class, and make examples look like the real inputs." },
            { front: "Why does chain of thought help?", back: "Each written token is extra computation, and intermediate results sit on the page where later tokens can attend to them." },
            { front: "Self-consistency: p = 0.6 per path, majority of 5. Accuracy?", back: "Σ for j = 3, 4, 5 of C(5,j)·0.6^j·0.4^(5−j) ≈ 0.683, up from 0.6." },
            { front: "When does majority voting hurt?", back: "If each path is right under 50% and the wrong paths all agree, more votes make the wrong answer win more (p = 0.4, k = 5 gives ≈ 0.317). Scattered wrong answers soften this." },
            { front: "Is a longer, more detailed prompt always better?", back: "No. Irrelevant text can distract the model and adds cost and latency. Include what the task needs, then test." },
            { front: "Will the model ignore instructions hidden in a web page it reads?", back: "Not reliably. That is prompt injection. Use delimiters, least-privilege tools and confirmation before actions." },
          ]}
        />
        <Connections
          items={[
            { href: "/gen-ai/llm-training", title: "How an LLM is trained", why: "Instruction tuning is why a model follows prompts at all; in-context learning builds on pretraining." },
            { href: "/gen-ai/rag", title: "Retrieval-augmented generation", why: "RAG puts retrieved documents into the prompt, which is also where injection risk enters." },
            { href: "/gen-ai/agents-tools", title: "Agents and tools", why: "Tool-using agents make prompt injection dangerous, and make least privilege vital." },
            { href: "/deep-learning/llms-decoding", title: "LLMs: tokens, temperature and sampling", why: "Temperature controls the sampling behind self-consistency and steady JSON extraction." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Prompt = whole context", body: "System line, conversation, examples, retrieved text and question, all in one text the model continues." },
            { title: "In-context learning", body: "Examples in the prompt steer the model with no weight update. Show format, labels and style; cover every class." },
            { title: "Chain of thought", body: "Written steps give extra computation and a place to store intermediate results. Best for multi-step problems." },
            { title: "Self-consistency", body: "Sample k paths, take the majority. Accuracy = Σ C(k,j) p^j (1−p)^(k−j) for j > k/2. In this right-or-wrong model it helps if p > 0.5 and hurts if p < 0.5; real paths are correlated, and scattered wrong answers rarely win a plurality." },
            { title: "Reliable JSON", body: "Schema + example + temperature 0 + validate + limited retry with the error message." },
            { title: "Injection", body: "Retrieved text can carry commands. Delimiters help but do not solve it: add least privilege and human confirmation." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between zero-shot and few-shot prompting?",
            a: (
              <>
                Zero-shot gives only an instruction. Few-shot adds a few input and output examples in the prompt. Examples
                show the format, the label set and the style, which instructions describe poorly. No weights change: the
                model is using the examples as context (in-context learning). Pick examples that cover every class and look
                like real inputs, and test the order, since models can be sensitive to it.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does chain-of-thought prompting improve answers on multi-step problems?",
            a: (
              <>
                A forward pass does a fixed amount of work per token. If the model must answer immediately, all reasoning has
                to fit in that one pass. Writing steps gives it more tokens, hence more computation, and puts intermediate
                results in the text where later tokens can attend to them. It costs more tokens, and the written steps can
                still be wrong.
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is self-consistency, and when does it help?",
            a: (
              <>
                Sample k reasoning paths at temperature above 0 and return the most common final answer. If each path is
                independently right with probability p, majority accuracy is Σ over j &gt; k/2 of C(k,j) p^j (1−p)^(k−j).
                For p = 0.6 and k = 5 that is about 0.683. In this simple right-or-wrong model it helps when p &gt; 0.5 and hurts when p &lt; 0.5 (in practice wrong answers are often all different, so a plurality vote can still help). Independence is
                an idealisation, so real gains are smaller, and cost grows about k times.
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you get reliable JSON from an LLM?",
            a: (
              <>
                State the schema, give an example, ask for JSON only, and use temperature 0 for extraction. Then do not
                trust the reply: parse and validate it in code (types, required keys). If it fails, retry with the error
                message, up to a small limit, then fail loudly. Constrained decoding or a JSON mode can guarantee valid syntax
                but not correct values.
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is prompt injection and how do you mitigate it?",
            a: (
              <>
                Untrusted text (a web page, an email, a document) enters the prompt and contains instructions the model
                follows, because the model cannot reliably separate data from commands. Mitigate in layers: delimit untrusted
                text and tell the model it is data; give the model least-privilege tools; require human confirmation for
                actions that send data or change state; filter and log outputs; and red-team with attack strings. Be honest
                that no prompt-only defence is complete.
              </>
            ),
          },
          {
            level: "Hard",
            q: "When is prompting not enough, and what do you do next?",
            a: (
              <>
                If the model lacks the facts (private, fresh or very large knowledge), prompting cannot add them: use RAG to
                retrieve documents into the prompt. If it needs a consistent style, format or skill that long prompts and
                examples cannot deliver reliably or cheaply, consider fine-tuning. Try prompting first (cheapest to iterate),
                measure with an evaluation set, then move up. The two are often combined.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
