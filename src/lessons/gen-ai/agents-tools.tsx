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
        You ask a chat assistant where your order is. The program behind it, a language model, can only write text. It cannot open your shop&apos;s records, work a calculator or send an email. This lesson shows how your own code does those jobs for it, safely and at a sensible cost.
      </Lead>

      <BigIdea
        hook="An agent is an LLM (large language model, a program that writes text) in a loop. It asks for an action, your code does it, and the result goes back in. This repeats until the model answers."
        because="The model only ever writes text. Its requests are small JSON notes (JSON is a plain format of names and values). Your own code does every real action, such as a refund or a web search, so you are responsible for it."
        mnemonic="Model asks, app acts."
      >
        <LoopPicture />
      </BigIdea>

      <Section id="by-hand" title="A clever friend with no phone" eyebrow="Start here">
        <p>
          Your friend is clever but has no phone, calculator or calendar. You will lend a hand, one request at a time. You ask: “A taxi costs ₹18 per km plus ₹50. We are going 12 km. Is it cheaper than ₹300 of bus tickets?”
        </p>
        <p>Your friend writes what they need on a slip of paper. You work it out, hand back the result, and they carry on.</p>
        <CompareTable
          head={["Turn", "Friend writes", "You hand back"]}
          rows={[
            ["1", "Calculator: 12 × 18 + 50", "266"],
            ["2", "Calculator: 300 − 266", "34"],
            ["3", "“Yes. The taxi is ₹266, so ₹34 cheaper.”", "Nothing: done"],
          ]}
          caption="Count the slips: 2 requests for help, and 3 turns from your friend."
        />
        <QuickCheck
          kind="predict"
          question="A longer job takes 5 steps. Your friend gets each step right 9 times out of 10. One wrong step spoils the answer. How often is the final answer right?"
          options={["About 9 times in 10", "About 8 times in 10", "About 6 times in 10", "About 1 time in 10"]}
          answer={2}
          explanation="About 6 in 10. All five steps must be right, so multiply: 0.9 × 0.9 × 0.9 × 0.9 × 0.9 = 0.59. This assumes one mistake does not depend on another, and that nobody catches it."
        />
        <CompareTable
          head={["Steps", "1", "2", "3", "4", "5"]}
          rows={[["All right", "0.90", "0.81", "0.73", "0.66", "0.59"]]}
          caption="Chance that every step is right. Longer jobs fail more often."
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just saw", "Its name"]}
          rows={[
            ["Your clever friend", "the language model (LLM)"],
            ["The calculator you work for them", "a tool"],
            ["A slip saying what they need", "a tool call"],
            ["The result you hand back", "an observation (tool result)"],
            ["Slip, result, next slip, again", "the loop"],
            ["A friend working this way until done", "an agent"],
            ["A rule such as “at most 5 slips”", "a step limit"],
          ]}
        />
      </Section>

      <Section id="tool-use" title="From chatbot to agent" eyebrow="Basics">
        <p>
          A chatbot answers from what it learned in training (from the text it studied beforehand). Ask it about order 1042 and it can only guess. That order lives in your database. <b>Tool use</b> (also called <b>function calling</b>) gives the model a way out:
        </p>
        <StepsList
          items={[
            { title: "The app lists the tools", body: "Each tool has a name and a plain-language description. It also has a JSON schema: a list of the inputs it takes and their types. This list is sent with the conversation." },
            { title: "The model may reply with a tool call", body: 'Instead of an answer, it writes a tool name and its arguments (the input values), for example {"name": "get_order", "arguments": {"order_id": 1042}}.' },
            { title: "The app runs the tool", body: "Your code checks the arguments, runs the real function and gets its answer back. The model did none of this." },
            { title: "The result goes back as a new message", body: "The model reads it and either asks for another tool or writes the final answer." },
          ]}
        />
        <p>
          The loop in step 4 is what makes it an agent. Press Play below and watch who acts at each message. The task needs four tool calls, and each result is computed by a real function.
        </p>
        <QuickCheck
          kind="predict"
          question="An agent has a database tool. It decides to run a SQL query (a question written in the database’s language). Which part of the system actually runs it?"
          options={["The language model, inside its network", "The application code that received the tool call", "The user's browser", "The model provider's servers, automatically"]}
          answer={1}
          explanation="The model only wrote text that says 'call run_sql with this query'. Your application read that text and ran the query with its own database password. Then it sent the rows back. The figure below shows the split: green and orange messages come from the model, teal ones from the app."
        />
        <AgentLoopFigure />
        <Callout kind="note" title="What the figure is, and is not">
          The model&apos;s side of the conversation is a script written for teaching. No real model ran. In a real system the model chooses each call itself. The tools are real functions, though: change the order data and the results change.
        </Callout>
        <Trap
          title="The model executes the tools by itself"
          wrong="Reading a tool call as proof that the model ran the query or sent the refund."
          right="The model emitted a request: name plus JSON. Your code decided whether to run it, with which permissions, and what to return."
          why="This is why safety lives in your code. Your code checks the inputs, decides what is allowed and asks a person to approve."
        />
      </Section>

      <Section id="writing-calls" title="What a tool call really is" eyebrow="Basics">
        <p>
          The model is shown the schema and must write arguments that fit it. Models are good at this but not perfect. So the app must check every call before running it. Be the model below: type arguments and see what the app does.
        </p>
        <ToolCallBuilder />
        <p>
          A rejected call is not a crash. The error message is sent back as the tool result, and the model usually corrects itself on the next turn. Good tool descriptions matter, because the model chooses tools by reading them.
        </p>
      </Section>

      <Section id="react" title="Thinking before acting: ReAct" eyebrow="Pattern">
        <p>
          <b>ReAct</b> (reason + act) asks the model to take turns with three things. First a <b>Thought</b> (what do I need next?), then an <b>Action</b> (a tool call), then an <b>Observation</b> (the tool result). Then it repeats. Here is the shape for the refund task, as a trace (the written record of a run):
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
          Why write the thought down? The model writes one token (a small piece of text, about part of a word) at a time. Each new token depends on everything already written. So a written plan steers the next action, and it helps you spot where a run went wrong. <Link href="/gen-ai/prompting">Chain-of-thought</Link> (asking the model to write its reasoning first) works for the same reason.
        </p>
        <Callout kind="note" title="Going deeper: built-in tool calling">
          Many current systems use built-in tool calling, with an optional reasoning step, rather than this exact text format. The idea is the same.
        </Callout>
      </Section>

      <Section id="cost" title="Why agents get slow and expensive" eyebrow="Cost">
        <p>
          A model has no memory between calls. To continue, you must send the <b>whole conversation again</b>. That means the system prompt (your standing instructions), the question, and every earlier tool call and result. So each new step pays for all the earlier steps again.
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
          The total grows roughly with the <i>square</i> of the number of steps: twice the steps can cost far more than twice as much. So long runs get costly fast. Each call also takes longer, because there is more to read. What helps:
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li><b>Cap the steps</b> so a stuck run cannot grow forever.</li>
          <li><b>Summarise or trim history</b>: replace old tool results with a short summary, or keep only the last few steps.</li>
          <li><b>Return small results</b>: a tool should send back the 3 fields needed, not a 5,000-token page.</li>
          <li><b>Cache the stable prefix</b>: the prefix is the unchanged start of the prompt. Many providers can reuse the work already done on it (see <Link href="/gen-ai/llm-serving">LLM serving</Link>).</li>
        </ul>
      </Section>

      <Section id="guardrails" title="Guardrails: keeping an agent safe" eyebrow="Safety">
        <p>
          An agent with tools can change real things. It also reads text that anyone may have written, such as web pages and emails. That creates real risks, so the app wraps the model in checks:
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li><b>Max steps</b> stops loops.</li>
          <li><b>Least privilege</b>: give the agent only the tools (and database permissions) the task needs.</li>
          <li><b>Argument validation</b> (checking the inputs): check types and ranges, as the app did in Figure 4.</li>
          <li><b>Human confirmation</b> before side effects (actions that change something), such as refunds, deletes or emails.</li>
          <li><b>Treat tool output as untrusted data.</b> <b>Prompt injection</b> is text inside a tool result (a web page, a document) that tries to give the model new orders.</li>
        </ul>
        <p>Switch the guards on one at a time and watch the scripted, flawed agent. Then turn on the paraphrased attack.</p>
        <GuardrailsFigure />
        <Trap
          title="One strong guard makes an agent safe"
          wrong="Adding a filter for the phrase 'ignore previous instructions' and calling the agent protected."
          right="Stack several guards. A reworded attack slips past a word filter. Argument checks, least privilege and human approval can still stop the refund."
          why="Guards reduce risk; nothing makes it zero. Assume the model can be fooled and limit what a fooled model can do."
        />
      </Section>

      <Section id="memory" title="Memory" eyebrow="Design">
        <p>
          <b>Short-term memory</b> is the context window: the text the model can see right now. It is limited, and as Figure 2 showed, filling it costs money. <b>Long-term memory</b> lives outside the model. The agent saves a note (&ldquo;customer prefers Hindi&rdquo;) to a store, and later searches that store. The best matches go back into the prompt. This is <Link href="/gen-ai/rag">RAG</Link> (retrieval-augmented generation: search first, then answer) over the agent&apos;s own notes.
        </p>
        <MemoryFigure />
        <p>
          Retrieval (finding the saved notes) here is a toy word match. Real systems use embeddings: lists of numbers that capture meaning (see <Link href="/gen-ai/vector-search">vector search</Link>). Memory has its own risks: stale notes, wrong notes and private data stored longer than it should be.
        </p>
      </Section>

      <Section id="patterns" title="Workflow or agent? And other patterns" eyebrow="Architecture">
        <CompareTable
          head={["", "Fixed workflow / pipeline", "Autonomous agent"]}
          rows={[
            ["Who chooses the steps?", "You, in code", "The model, at run time"],
            ["Predictability", "High: same path each time", "Lower: paths vary"],
            ["Cost and waiting time", "Known in advance", "Varies; can grow fast"],
            ["Good for", "Tasks whose steps you can list", "Open-ended tasks with unknown steps"],
            ["Main risks", "Cannot handle surprises", "Loops, wrong tools, prompt injection"],
          ]}
        />
        <p>
          <b>Use the simplest thing that works.</b> If the steps are always &ldquo;retrieve, then summarise, then format&rdquo;, write that as a pipeline (a fixed chain) of model calls. Reach for an agent only when the number or order of steps really cannot be known in advance.
        </p>
        <Trap
          title="An agent is always better than a fixed pipeline"
          wrong="Replacing a 3-step pipeline that works with an agent because agents sound more powerful."
          right="Keep the pipeline. An agent adds failure modes (loops, wrong tool choice), unpredictable cost and harder testing."
          why="Letting the model choose the steps has a price. Pay it only when the task needs it."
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
            a: "In short: the model asks for a function by name, and your code runs it. The app sends the model a list of tools, each with a name, description and JSON parameter schema. Instead of text, the model can reply with a tool call: a name and JSON arguments. The application validates and runs the function, then sends the result back as a new message, and the model continues. The model never executes anything itself.",
          },
          {
            level: "Easy",
            q: "What is the ReAct pattern and why does it help?",
            a: "In short: the model writes down what it needs before each action. ReAct alternates Thought, Action (a tool call) and Observation (the result) until the model can answer. Writing the thought puts a plan into the context, so later tokens condition on it, which usually improves tool choice and makes the trace easier to debug. It is related to chain-of-thought prompting.",
          },
          {
            level: "Medium",
            q: "How do you stop an agent from looping forever?",
            a: "In short: put a firm limit on the number of steps. Set a hard maximum on steps (and on tokens, time or cost), detect repeated identical calls, return clear errors so the model can change approach, and fall back to a message or human handoff when the limit is hit. Cost grows roughly with the square of the steps, so a stuck loop is expensive as well as useless.",
          },
          {
            level: "Hard",
            q: "How would you secure an agent that has access to tools?",
            a: "In short: give the agent as little power as the job needs, and check what it asks for. Least privilege: only the tools and database permissions the task needs. Validate every argument against a schema and ranges. Require human confirmation before irreversible side effects. Treat tool output and retrieved text as untrusted data to defend against prompt injection (separate it from instructions, filter, and limit what a fooled model can do). Log every call. Layer these defences, since none is perfect.",
          },
          {
            level: "Medium",
            q: "When would you use a fixed workflow instead of an agent?",
            a: "In short: use a fixed workflow when you can list the steps yourself. That means the steps are known in advance (for example retrieve, summarise, format). A workflow is more predictable, cheaper, faster and easier to test. Use an agent when the number or order of steps depends on what the tools return. Many production systems are mostly workflows with a small agentic step inside.",
          },
          {
            level: "Hard",
            q: "How do you evaluate an agent?",
            a: "In short: give it tasks with a known right result, and count how often it gets there. Build a set of tasks with a checkable outcome and measure task success rate. Also track steps per task, tokens and cost, latency and error or retry rates. Check the trajectory too: did it call the right tools, avoid forbidden ones, and avoid redundant calls? Run each task several times, because runs vary, and review failures by hand. Test safety cases (injection, bad arguments) separately.",
          },
        ]}
      />
    </>
  );
}
