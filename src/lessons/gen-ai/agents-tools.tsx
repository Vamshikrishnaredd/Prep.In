import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { RecallCards } from "@/components/lesson/recall-cards";
import { AgentLoopFigure, GuardrailsFigure, MemoryFigure, TokenGrowthFigure, ToolCallBuilder } from "./widgets/agents-tools";

function LoopPicture() {
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full max-w-sm" role="img" aria-label="A loop: the model proposes a tool call, the app runs the tool, the result goes back to the model">
      <defs>
        <marker id="agl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#71717a" />
        </marker>
      </defs>
      <rect x="10" y="55" width="70" height="40" rx="8" fill="#257de022" stroke="#257de0" />
      <text x="45" y="79" textAnchor="middle" fontSize="12" fill="#18181b">LLM</text>
      <rect x="95" y="8" width="90" height="34" rx="8" fill="#f4723022" stroke="#f47230" />
      <text x="140" y="29" textAnchor="middle" fontSize="11" fill="#18181b">tool call (JSON)</text>
      <rect x="180" y="55" width="70" height="40" rx="8" fill="#00b89422" stroke="#00b894" />
      <text x="215" y="73" textAnchor="middle" fontSize="11" fill="#18181b">app runs</text>
      <text x="215" y="87" textAnchor="middle" fontSize="11" fill="#18181b">the tool</text>
      <rect x="95" y="108" width="90" height="34" rx="8" fill="#6a4ce222" stroke="#6a4ce2" />
      <text x="140" y="129" textAnchor="middle" fontSize="11" fill="#18181b">result (text)</text>
      <path d="M60 55 L100 36" stroke="#71717a" strokeWidth="2" fill="none" markerEnd="url(#agl-arrow)" />
      <path d="M185 30 L215 55" stroke="#71717a" strokeWidth="2" fill="none" markerEnd="url(#agl-arrow)" />
      <path d="M215 95 L185 120" stroke="#71717a" strokeWidth="2" fill="none" markerEnd="url(#agl-arrow)" />
      <path d="M95 125 L60 95" stroke="#71717a" strokeWidth="2" fill="none" markerEnd="url(#agl-arrow)" />
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A language model can only produce text. It cannot look up an order, run a calculation or send an email. <b>Tool use</b> fixes this with a simple trick: the model writes a request, your code carries it out, and the result is fed back in. Repeat that until the task is done, and you have an <b>agent</b>.
      </Lead>

      <BigIdea
        hook="An agent is an LLM in a loop: it proposes an action, your code does it, the result goes back in, and this repeats until the model answers."
        because="The model never leaves the text box. Every real effect (a database read, a refund, a web search) is performed by ordinary program code that you wrote and that you are responsible for."
        mnemonic="Model asks, app acts."
      >
        <LoopPicture />
      </BigIdea>

      <Section id="tool-use" title="From chatbot to agent" eyebrow="Basics">
        <p>
          A chatbot answers from what it learned in training. Ask it about order 1042 and it can only guess, because that order lives in your database. <b>Tool use</b> (also called <b>function calling</b>) gives the model a way out:
        </p>
        <StepsList
          items={[
            { title: "The app lists the tools", body: "Each tool has a name, a plain-language description and a JSON schema for its parameters. This list is sent with the conversation." },
            { title: "The model may reply with a tool call", body: 'Instead of text, it outputs a name and JSON arguments, for example {"name": "get_order", "arguments": {"order_id": 1042}}.' },
            { title: "The app runs the tool", body: "Your code checks the arguments, runs the real function and gets a return value. The model did none of this." },
            { title: "The result goes back as a new message", body: "The model reads it and either asks for another tool or writes the final answer." },
          ]}
        />
        <p>
          The loop in step 4 is what makes it an agent. Press Play below and watch who acts at each message. The task needs four tool calls, and each result is computed by a real function.
        </p>
        <QuickCheck
          kind="predict"
          question="An agent is given a database tool and decides to run a SQL query. Which part of the system actually executes the query?"
          options={["The language model, inside its network", "The application code that received the tool call", "The user's browser", "The model provider's servers, automatically"]}
          answer={1}
          explanation="The model only wrote text that says 'call run_sql with this query'. Your application read that text, ran the query with its own database credentials and sent the rows back. The figure below shows the split: green and orange messages come from the model, teal ones from the app."
        />
        <AgentLoopFigure />
        <Callout kind="note" title="What the figure is, and is not">
          The model&apos;s side of the conversation is a script written for teaching, so no real model ran. In a real system the model chooses each call itself. The tools, though, are real functions: change the order data and the results change.
        </Callout>
        <Trap
          title="The model executes the tools by itself"
          wrong="Reading a tool call as proof that the model ran the query or sent the refund."
          right="The model emitted a request: name plus JSON. Your code decided whether to run it, with which permissions, and what to return."
          why="This is why safety lives in your code: validation, permissions and approvals are all application logic."
        />
      </Section>

      <Section id="writing-calls" title="What a tool call really is" eyebrow="Basics">
        <p>
          The model is shown the schema and has to produce arguments that fit it. Models are good at this but not perfect, so the app must check every call before running it. Be the model below: type arguments and see what the app does.
        </p>
        <ToolCallBuilder />
        <p>
          A rejected call is not a crash. The error text is sent back as the tool result, and the model usually corrects itself on the next turn. Good tool descriptions matter, because the model chooses tools by reading them.
        </p>
      </Section>

      <Section id="react" title="Thinking before acting: ReAct" eyebrow="Pattern">
        <p>
          <b>ReAct</b> (reason + act) asks the model to alternate three things: a <b>Thought</b> (what do I need next?), an <b>Action</b> (a tool call) and an <b>Observation</b> (the tool result). Then it repeats. Here is the shape, written out for the refund task:
        </p>
        <CodeBlock
          lang="text"
          title="ReAct trace (illustrative, not from a real model)"
          code={`Thought: I need the delivery date of order 1042.
Action: get_order(order_id=1042)
Observation: delivered_on = 2026-03-02

Thought: Policy says 30 days. I need days since delivery.
Action: days_between(from=2026-03-02, to=2026-03-20)
Observation: days = 18

Thought: 30 - 18 = 12. I can answer now.
Answer: Eligible, 12 days left.`}
        />
        <p>
          Writing the thought down helps for the same reason chain-of-thought does (see <Link href="/gen-ai/prompting">prompting</Link>): the model&apos;s next token depends on all earlier tokens, so a written plan steers the next action and makes it easier to spot where a run went wrong. Many current systems use built-in tool calling with an optional reasoning step rather than this exact text format, but the idea is the same.
        </p>
      </Section>

      <Section id="cost" title="Why agents get slow and expensive" eyebrow="Cost">
        <p>
          A model has no memory between calls. To continue, you must send the <b>whole conversation again</b>: system prompt, question, every earlier tool call and every result. So step k pays for everything from steps 1 to k−1 again.
        </p>
        <QuickCheck
          kind="predict"
          question="The first model call sends 1,000 tokens. Every step then adds 500 tokens (the tool call plus its result), and the full conversation is re-sent each time. About how many input tokens do 10 calls use in total?"
          options={["10,000", "15,000", "32,500", "37,500"]}
          answer={2}
          explanation="Call k sends 1,000 + 500 × (k−1) tokens. Summing over k = 1 to 10 gives 10 × 1,000 + 500 × (0+1+…+9) = 10,000 + 22,500 = 32,500. That is more than three times the 10,000 you might expect. Try it in the figure below."
        />
        <TokenGrowthFigure />
        <p>
          The total grows with the <i>square</i> of the number of steps, so long runs get costly fast, and each call also takes longer because there is more to read. What helps:
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li><b>Cap the steps</b> so a stuck run cannot grow forever.</li>
          <li><b>Summarise or trim history</b>: replace old tool results with a short summary, or keep only the last few steps.</li>
          <li><b>Return small results</b>: a tool should send back the 3 fields needed, not a 5,000-token page.</li>
          <li><b>Cache the stable prefix</b>: many providers can reuse the processing of an unchanged start of the prompt (see <Link href="/gen-ai/llm-serving">LLM serving</Link>).</li>
        </ul>
      </Section>

      <Section id="guardrails" title="Guardrails: keeping an agent safe" eyebrow="Safety">
        <p>
          An agent with tools can change the world, and it reads text that anyone may have written (web pages, emails, documents). That creates real risks, so the app wraps the model in checks:
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li><b>Max steps</b> stops loops.</li>
          <li><b>Least privilege</b>: give the agent only the tools (and database permissions) the task needs.</li>
          <li><b>Argument validation</b>: check types and ranges, as the app did in Figure 4.</li>
          <li><b>Human confirmation</b> before side effects such as refunds, deletes or emails.</li>
          <li><b>Treat tool output as untrusted data.</b> <b>Prompt injection</b> is text inside a tool result (a web page, a document) that tries to give the model new orders.</li>
        </ul>
        <p>Switch the guards on one at a time and watch the scripted, flawed agent. Then turn on the paraphrased attack.</p>
        <GuardrailsFigure />
        <Trap
          title="One strong guard makes an agent safe"
          wrong="Adding a filter for the phrase 'ignore previous instructions' and calling the agent protected."
          right="Layer the guards. A reworded attack passes a keyword filter, but validation, least privilege and human approval still stop the refund."
          why="Guards reduce risk; nothing makes it zero. Assume the model can be fooled and limit what a fooled model can do."
        />
      </Section>

      <Section id="memory" title="Memory" eyebrow="Design">
        <p>
          <b>Short-term memory</b> is the context window: whatever is in the conversation right now. It is limited, and as Figure 2 showed, filling it costs money. <b>Long-term memory</b> lives outside the model. The agent saves a note (&ldquo;customer prefers Hindi&rdquo;) to a store, and later searches that store and puts the best matches back into the prompt. That is <Link href="/gen-ai/rag">RAG</Link> over the agent&apos;s own memories.
        </p>
        <MemoryFigure />
        <p>
          Retrieval here is a toy word match. Real systems use embeddings (see <Link href="/gen-ai/vector-search">vector search</Link>). Memory has its own risks: stale notes, wrong notes and private data stored longer than it should be.
        </p>
      </Section>

      <Section id="patterns" title="Workflow or agent? And other patterns" eyebrow="Architecture">
        <CompareTable
          head={["", "Fixed workflow / pipeline", "Autonomous agent"]}
          rows={[
            ["Who chooses the steps?", "You, in code", "The model, at run time"],
            ["Predictability", "High: same path each time", "Lower: paths vary"],
            ["Cost and latency", "Known in advance", "Varies; can grow fast"],
            ["Good for", "Tasks whose steps you can list", "Open-ended tasks with unknown steps"],
            ["Main risks", "Cannot handle surprises", "Loops, wrong tools, injection"],
          ]}
        />
        <p>
          <b>Use the simplest thing that works.</b> If the steps are always &ldquo;retrieve, then summarise, then format&rdquo;, write that as a pipeline of model calls. Reach for an agent only when the number or order of steps really cannot be known in advance.
        </p>
        <Trap
          title="An agent is always better than a fixed pipeline"
          wrong="Replacing a 3-step pipeline that works with an agent because agents sound more powerful."
          right="Keep the pipeline. An agent adds failure modes (loops, wrong tool choice), unpredictable cost and harder testing."
          why="Autonomy is a cost you pay only when the task needs it."
        />
        <SubHeading>Other patterns you will hear about</SubHeading>
        <ul className="list-disc space-y-1 pl-6">
          <li><b>Planner + executor</b>: one model call writes a plan, then separate calls carry out each step (and the plan can be revised).</li>
          <li><b>Multi-agent</b>: several specialised agents (for example researcher, coder, reviewer) pass work to each other. It adds coordination cost, so use it only if one agent clearly struggles.</li>
          <li><b>MCP (Model Context Protocol)</b> is one open standard for describing and connecting tools and data sources so that different AI apps can reuse the same tool servers.</li>
        </ul>
        <CodeBlock
          lang="python"
          title="A minimal agent loop (the model is a script here)"
          code={`import json

TOOLS = {
    "get_order": lambda order_id: {"order_id": order_id, "total_inr": 2499, "delivered_on": "2026-03-02"},
    # toy only: never eval untrusted input in real code
    "calculator": lambda expression: {"result": eval(expression, {"__builtins__": {}})},
}

# Stand-in for a real model: returns a scripted reply for each turn.
SCRIPT = [
    {"tool": "get_order", "args": {"order_id": 1042}},
    {"tool": "calculator", "args": {"expression": "30 - 18"}},
    {"text": "12 days are left."},
]

def call_model(messages, turn):
    return SCRIPT[turn]

def run_agent(question, max_steps=5):
    messages = [{"role": "user", "content": question}]
    for step in range(max_steps):
        reply = call_model(messages, step)
        if "text" in reply:                       # no tool call: done
            return reply["text"], step
        name, args = reply["tool"], reply["args"]
        if name not in TOOLS:                     # allowlist
            result = {"error": "unknown tool"}
        else:
            result = TOOLS[name](**args)          # the APP runs the tool
        print(f"step {step + 1}: {name}({json.dumps(args)}) -> {json.dumps(result)}")
        messages.append({"role": "tool", "content": result})
    return "stopped: step limit", max_steps

answer, steps = run_agent("Is order 1042 refundable?")
print(answer, "| model calls:", steps + 1)`}
          output={`step 1: get_order({"order_id": 1042}) -> {"order_id": 1042, "total_inr": 2499, "delivered_on": "2026-03-02"}
step 2: calculator({"expression": "30 - 18"}) -> {"result": 12}
12 days are left. | model calls: 3`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer aloud first, then check.</p>
        <RecallCards
          cards={[
            { front: "What is the agent loop?", back: "The model proposes a tool call, the app runs it, the result goes back as a message, repeat. It ends when the model answers in plain text." },
            { front: "Who actually executes a tool call?", back: "The application. The model only writes the tool name and JSON arguments. Your code validates and runs them." },
            { front: "Total input tokens over n steps (base b, s added per step)?", back: "n × b + s × n(n−1)/2. It grows roughly with n², because the whole conversation is re-sent every step." },
            { front: "b = 1,000, s = 500, n = 10: total input tokens?", back: "10 × 1,000 + 500 × (0+1+…+9) = 10,000 + 22,500 = 32,500 tokens, more than 3 × the 10,000 base alone." },
            { front: "Why does writing a Thought before an Action help (ReAct)?", back: "The next token depends on all earlier tokens, so a written plan steers the next action and makes failures easier to trace." },
            { front: "Does the model run tools by itself?", back: "No. It emits a request. Your code decides whether to run it and with what permissions, so safety is your job." },
            { front: "Is an agent always better than a fixed pipeline?", back: "No. A pipeline is more predictable, cheaper and easier to test. Use an agent only when the steps cannot be known in advance." },
            { front: "Which guards protect a tool-using agent?", back: "Max steps, least-privilege tools, argument validation, human approval for side effects, and tool output treated as untrusted. Layer them." },
          ]}
        />
        <Connections
          items={[
            { href: "/gen-ai/prompting", title: "Prompting", why: "ReAct and chain-of-thought are prompting patterns, and tool descriptions are prompts too." },
            { href: "/gen-ai/rag", title: "RAG", why: "Long-term agent memory is retrieval over saved notes, and search is often just another tool." },
            { href: "/gen-ai/llm-evaluation", title: "LLM evaluation", why: "Agents need task-success, step-count and trajectory checks, not only answer quality." },
            { href: "/gen-ai/llm-serving", title: "LLM serving", why: "Re-sent context makes agents costly; prompt caching and KV cache reuse help." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Agent = LLM in a loop", body: "Model writes a tool call, app runs it, result returns as a message, repeat until a plain-text answer." },
            { title: "Tools are described by schemas", body: "Name, description and JSON parameters. The app validates every call before running it." },
            { title: "Cost grows with n²", body: "Each step re-sends all history: total input ≈ n × base + per-step × n(n−1)/2. Cap steps, trim history, return small results." },
            { title: "Layer the guards", body: "Max steps, allowlist, validation, human approval for side effects, injection-aware handling. Risk goes down, never to zero." },
            { title: "Start simple", body: "A fixed workflow beats an agent when steps are known. Add autonomy, planners or multiple agents only when needed." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How does function calling work?",
            a: "The app sends the model a list of tools, each with a name, description and JSON parameter schema. Instead of text, the model can reply with a tool call: a name and JSON arguments. The application validates and runs the function, then sends the result back as a new message, and the model continues. The model never executes anything itself.",
          },
          {
            level: "Easy",
            q: "What is the ReAct pattern and why does it help?",
            a: "ReAct alternates Thought, Action (a tool call) and Observation (the result) until the model can answer. Writing the thought puts a plan into the context, so later tokens condition on it, which usually improves tool choice and makes the trace easier to debug. It is related to chain-of-thought prompting.",
          },
          {
            level: "Medium",
            q: "How do you stop an agent from looping forever?",
            a: "Set a hard maximum on steps (and on tokens, time or cost), detect repeated identical calls, return clear errors so the model can change approach, and fall back to a message or human handoff when the limit is hit. Cost grows roughly with the square of the steps, so a stuck loop is expensive as well as useless.",
          },
          {
            level: "Hard",
            q: "How would you secure an agent that has access to tools?",
            a: "Least privilege: only the tools and database permissions the task needs. Validate every argument against a schema and ranges. Require human confirmation before irreversible side effects. Treat tool output and retrieved text as untrusted data to defend against prompt injection (separate it from instructions, filter, and limit what a fooled model can do). Log every call. Layer these defences, since none is perfect.",
          },
          {
            level: "Medium",
            q: "When would you use a fixed workflow instead of an agent?",
            a: "When the steps are known in advance (for example retrieve, summarise, format). A workflow is more predictable, cheaper, faster and easier to test. Use an agent when the number or order of steps depends on what the tools return. Many production systems are mostly workflows with a small agentic step inside.",
          },
          {
            level: "Hard",
            q: "How do you evaluate an agent?",
            a: "Build a set of tasks with a checkable outcome and measure task success rate. Also track steps per task, tokens and cost, latency and error or retry rates. Check the trajectory too: did it call the right tools, avoid forbidden ones, and avoid redundant calls? Run each task several times, because runs vary, and review failures by hand. Test safety cases (injection, bad arguments) separately.",
          },
        ]}
      />
    </>
  );
}
