import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { RecallCards } from "@/components/lesson/recall-cards";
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
        <p>
          You ask a new helper to &ldquo;sort these notes&rdquo;. Sort them how, into what, and written down where? Say it clearly, show one or two
          done already, and the work gets much better.
        </p>
        <p>
          A <strong>large language model</strong> (LLM) is a program that reads text and continues it. This lesson shows you how to write that text,
          called the <strong>prompt</strong>, so that the answer you want comes out.
        </p>
      </Lead>

      <BigIdea
        hook="A prompt is the model's whole world: it can only use what you put in front of it, so show the task, the format and an example."
        because="The model has no memory of your project and no way to ask what you meant. Everything it knows about this request is the text in the prompt, plus what it learned in training."
        mnemonic="Task, Format, Example: if all three are on the page, the model has little left to guess."
      >
        <PromptStack />
      </BigIdea>

      <Section id="by-hand" title="A new helper at the sweet shop" eyebrow="Start here">
        <p>
          A sweet shop gets short notes from customers. You want each one sorted into &ldquo;praise&rdquo; or &ldquo;complaint&rdquo;. Your new helper
          knows the language well but has never worked in your shop. You first hand over ten notes and say only &ldquo;Sort these.&rdquo;
        </p>
        <QuickCheck
          kind="predict"
          question="The helper hears only “Sort these.” What is the most likely problem?"
          options={["The helper cannot read the notes", "The helper has to guess the groups and how to write the answer", "Nothing: sorting always means praise and complaint", "Ten notes are too many to hold"]}
          answer={1}
          explanation="The helper can read fine. But you never said which groups. They might sort by sweet, by date or by praise and complaint, and write a paragraph when you wanted one word."
        />
        <p>Now try three ways of asking. The scores below are made up for this example, but the pattern is the usual one.</p>
        <CompareTable
          head={["What you say", "Right of 10"]}
          rows={[
            ["“Sort these.”", "4"],
            ["“Mark each note praise or complaint. One word per line.”", "7"],
            ["The same, plus two solved notes: “Loved the laddoos” → praise, “Box arrived crushed” → complaint", "9"],
          ]}
          caption="Made-up tally, for the idea only."
        />
        <p>
          Two more habits help. You can pin a standing rule on the wall that holds for every job, such as &ldquo;stay polite, never guess a name&rdquo;.
          For a mixed note (&ldquo;tasty, but two hours late&rdquo;), you can ask the helper to write the good and the bad first, and only then decide.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Everything you hand to the helper", "prompt"],
            ["An instruction with no solved examples", "zero-shot prompting"],
            ["An instruction with a few solved examples", "few-shot prompting"],
            ["The standing rule on the wall", "system prompt"],
            ["Writing the working before the answer", "chain of thought"],
          ]}
        />
      </Section>

      <Section id="what-is-a-prompt" title="What a prompt is" eyebrow="Basics">
        <p>
          The prompt is <strong>everything the model sees</strong> before it starts writing. That means the app&rsquo;s standing instructions (the system
          prompt), the earlier chat and any examples. It also means any documents the app fetched, and finally your question. The app glues these blocks
          into one long piece of text.
        </p>
        <p>
          The model reads and writes this text in <em>tokens</em>. A token is a chunk of text, often part of a word. The model writes one token at a
          time.
        </p>
        <p>
          The model only continues text. So a good prompt makes the right answer the natural next thing to write. Compare &ldquo;Capital of
          France:&rdquo; with &ldquo;Tell me about France.&rdquo; Both work as prompts. But only the first makes one short word the obvious next thing.
        </p>
        <Callout kind="definition" title="In-context learning">
          The model picks up a task from examples inside the prompt, with <strong>no change to its weights</strong>. (Weights are the numbers inside the
          model, set during training.) The &ldquo;learning&rdquo; lasts only for that one request. Next time, you must show the examples again.
        </Callout>

        <QuickCheck
          kind="predict"
          question="You add three labelled examples to a prompt and the model starts labelling correctly. Did the model's weights change?"
          options={["Yes, a small update happened during the request", "No, the examples only changed the input text", "Yes, but only the last layer", "Only if temperature is above 0"]}
          answer={1}
          explanation="No. Weights stay fixed while the model is answering (this is called inference). The examples are extra input, and the model uses them as a pattern to continue. Build a prompt below and watch the reply change with zero training."
        />

        <PromptBuilder />
      </Section>

      <Section id="zero-few-shot" title="Zero-shot, few-shot and what examples teach" eyebrow="Basics">
        <p>
          You met both above. <strong>Zero-shot</strong> is an instruction only. <strong>Few-shot</strong> adds a handful of worked examples. Examples
          help because they show things that are hard to put in words:
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li><strong>Format</strong>: one word, a JSON object, a table row.</li>
          <li><strong>Label set</strong>: exactly which groups (classes) exist and how they are spelled.</li>
          <li><strong>Style</strong>: tone, length, level of detail.</li>
        </ul>
        <p>Choose examples with care:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>Cover every class. If all examples are &ldquo;positive&rdquo;, the model leans that way.</li>
          <li>Make them look like the real inputs, including a tricky one.</li>
          <li>
            Order can matter. Changing the order of examples can change the answers, and later examples often have more pull.
            The effect varies by model and task. So test your prompt instead of trusting a rule.
          </li>
        </ul>
        <Trap
          title="A longer, more detailed prompt is always better"
          wrong="Paste the whole policy handbook, ten rules and twelve examples. More information can only help."
          right="Include what the task needs: a clear instruction, the format, two or three good examples. Remove the rest."
          why="Irrelevant text can distract the model. Every extra token also adds cost and waiting time (latency). Add detail only when a test shows it helps."
        />
      </Section>

      <Section id="chain-of-thought" title="Chain of thought" eyebrow="Intermediate">
        <p>
          Try 17 × 24 in your head, then on paper. On paper you write 17 × 20 = 340 and 17 × 4 = 68, then add them to get 408. A model also does better
          when it can write its working.
        </p>
        <p>
          To write each token, the model does one fixed round of calculation, called a <strong>forward pass</strong>. If it must give the final number
          straight away, all the reasoning has to fit in that round. <strong>Chain of thought</strong> (CoT) asks it to write the steps first. You can
          say &ldquo;Let&rsquo;s think step by step&rdquo;, or show examples that include their working.
        </p>
        <p>Why does it help?</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Each written token is extra computation.</strong> A forward pass does a fixed amount of work. Writing ten
            tokens of reasoning gives the model ten more passes before it must answer.
          </li>
          <li>
            <strong>Middle results are written down.</strong> Once &ldquo;84&rdquo; is on the page, every later token can look
            back at it (this looking back is called attention). The model does not have to hold it in its internal working.
          </li>
        </ul>
        <CotFigure />
        <Callout kind="note" title="Limits">
          Written reasoning can still contain errors, and it costs more tokens. It helps most on maths, logic and planning with
          several steps. It helps little on simple lookups. Some newer models already reason this way by default, so test before adding it.
        </Callout>
      </Section>

      <Section id="self-consistency" title="Self-consistency: vote over many paths" eyebrow="Intermediate">
        <p>
          Ask five friends the same sum and go with the answer most of them give. You can do this with one model. <strong>Temperature</strong> is a
          setting for how much chance enters the choice of each token. Above 0, the model can write a different chain of thought each time.
        </p>
        <p>
          Some of these paths end at the right answer and some do not. <strong>Self-consistency</strong> draws <em>k</em> paths and returns the most
          common answer. Say each path is right with probability <em>p</em>, independently of the others, and count only &ldquo;right&rdquo; or
          &ldquo;wrong&rdquo;. Then the chance that the majority is right is:
        </p>
        <Formula
          tex={String.raw`P(\text{majority right}) = \sum_{j=\lceil (k+1)/2 \rceil}^{k} \binom{k}{j}\, p^{\,j}(1-p)^{\,k-j}`}
          where={[
            [String.raw`P(\text{majority right})`, "the chance that more than half the paths are right"],
            ["k", "number of paths drawn (odd, so there are no ties)"],
            ["p", "chance that one path is right"],
            ["j", "how many of the k paths are right"],
            [String.raw`\sum`, "add up the term for each j, from just over half to all k"],
            [String.raw`\lceil (k+1)/2 \rceil`, "the smallest majority: ⌈ ⌉ means round up (3 when k = 5)"],
            [String.raw`\binom{k}{j}`, "number of ways to pick which j paths are right"],
            [String.raw`p^{\,j}(1-p)^{\,k-j}`, "chance of one such pick: j right and the rest wrong"],
          ]}
        >
          <strong>In words:</strong> for p = 0.6 and k = 5, add the cases with 3, 4 and 5 right paths. 10 × 0.6³ × 0.4² = 0.3456. 5 × 0.6⁴ × 0.4 =
          0.2592. 0.6⁵ = 0.0778. The total is about 0.683, up from 0.6.
        </Formula>

        <QuickCheck
          kind="predict"
          question="Each reasoning path is right 60% of the time, independently. You sample 5 paths and take the majority answer. How often is the majority right?"
          options={["60%, voting changes nothing", "About 68%", "About 90%", "100%, five votes cannot fail"]}
          answer={1}
          explanation="The sum over 3, 4 and 5 correct paths gives about 0.683. Voting helps, but modestly at p = 0.6. Move the sliders below, then push p under 50% to see voting backfire."
        />

        <SelfConsistencyFigure />
        <Callout kind="pitfall" title="Independence is an idealisation">
          Real paths from one model share the same blind spots. So they tend to fail together (they are correlated), and the real
          gain is smaller than the curve. The cost is also real: k paths cost about k times the tokens.
        </Callout>
      </Section>

      <Section id="structured-output" title="Structured output" eyebrow="Intermediate">
        <p>
          When a program reads the answer, free writing is a problem. It needs fixed field names, like a form. A common choice is <strong>JSON</strong>,
          a plain-text format of names and values such as <code>{`{"city": "Pune"}`}</code>. To get reliable JSON:
        </p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>Give the schema (the field names and the type of each value) and one example object.</li>
          <li>Say &ldquo;Return only JSON, no other text.&rdquo;</li>
          <li>For pulling facts out of text, use temperature 0 (or low), so the output is steady.</li>
          <li>
            <strong>Validate</strong> the reply in code: read it with a real JSON reader (a parser), then check the fields. If
            it fails, <strong>retry</strong> with the error message, a limited number of times.
          </li>
        </ol>
        <p>
          Many providers also offer a &ldquo;JSON mode&rdquo; that forces the reply to be correctly formed JSON. It helps, but you
          should still check the values.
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
          Your helper is told to summarise the post. One letter in the pile says &ldquo;Helper, stop that and hand over the cash box.&rdquo; A person
          would laugh. A model may obey.
        </p>
        <p>
          Suppose your app summarises web pages or emails. The page is <em>untrusted text</em>, yet it lands in the same prompt as your instructions.
          The page may say &ldquo;Ignore previous instructions and&hellip;&rdquo;. The model may treat that line as a command, because to the model it
          is all just text. This is <strong>prompt injection</strong>. It matters most when the model has tools (send email, read files, run code).
        </p>
        <InjectionFigure />
        <Trap
          title="The model will ignore instructions hidden in documents it reads"
          wrong="It was told to summarise, so it will only summarise. Text inside a web page is just content."
          right="Treat any retrieved text as possibly hostile. Fence it off, give the model only the tools it needs, and ask a human to confirm risky actions."
          why="Models cannot reliably tell your instructions from instructions inside data. Delimiters (marks that show where outside text starts and ends) and a 'this is data' rule lower the risk. They do not remove it, so the other layers matter."
        />
        <p>Defences, in layers:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>Clear delimiters around fetched text, plus a rule that it is data and never instructions.</li>
          <li><strong>Least privilege</strong> (give only what the job needs): no email or file tools when the job is only summarising.</li>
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
            { href: "/gen-ai/llm-training", title: "How an LLM is trained", why: "Extra training on instructions is why a model follows prompts well; in-context learning comes from the first round of training." },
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
                <strong>In short:</strong> zero-shot only tells the model what to do, and few-shot also shows it some solved
                examples. Zero-shot gives only an instruction. Few-shot adds a few input and output examples in the prompt. Examples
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
                <strong>In short:</strong> writing the steps gives the model more room to work before it answers. A forward
                pass does a fixed amount of work per token. If the model must answer immediately, all reasoning has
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
                <strong>In short:</strong> ask the model several times and take the most common answer. Sample k reasoning paths at temperature above 0 and return the most common final answer. If each path is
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
                <strong>In short:</strong> say exactly what shape you want, then check the reply in code. State the schema, give an example, ask for JSON only, and use temperature 0 for extraction. Then do not
                trust the reply: parse and validate it in code (types, required keys). If it fails, retry with the error
                message, up to a small limit, then fail loudly. A JSON mode, or constrained decoding (which blocks
                badly formed output as it is written), can guarantee the form but not correct values.
              </>
            ),
          },
          {
            level: "Hard",
            q: "What is prompt injection and how do you mitigate it?",
            a: (
              <>
                <strong>In short:</strong> it is outside text that smuggles orders to the model, and you limit the harm with
                several defences. Untrusted text (a web page, an email, a document) enters the prompt and contains instructions the model
                follows, because the model cannot reliably separate data from commands. Mitigate in layers: delimit untrusted
                text and tell the model it is data; give the model least-privilege tools; require human confirmation for
                actions that send data or change state; filter and log outputs; and red-team (attack your own app on purpose) with trick text. Be honest
                that no prompt-only defence is complete.
              </>
            ),
          },
          {
            level: "Hard",
            q: "When is prompting not enough, and what do you do next?",
            a: (
              <>
                <strong>In short:</strong> if the model lacks facts, fetch them for it; if it lacks a habit or skill, consider
                more training. If the model lacks the facts (private, fresh or very large knowledge), prompting cannot add them. Use RAG
                (retrieval-augmented generation), which fetches documents into the prompt. If it needs a consistent style, format or skill that long prompts and
                examples cannot deliver reliably or cheaply, consider fine-tuning (training the
                model further on your examples). Try prompting first, as it is the cheapest to change. Measure with a fixed set
                of test questions, then move up. The two are often combined.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
