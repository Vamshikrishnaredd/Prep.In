import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ChunkingLab, FailureFigure, PipelineFigure, TopKFigure } from "./widgets/rag";

function RagPicture() {
  return (
    <svg viewBox="0 0 260 120" className="h-auto w-full max-w-sm" role="img" aria-label="A question goes to a search step, which pulls three page cards; the answer cites pages 1 and 2">
      <rect x="2" y="42" width="52" height="36" rx="6" fill="#e8f1fd" stroke="#257de0" />
      <text x="28" y="64" fontSize="10" textAnchor="middle" fill="#1f2937">Question</text>
      <path d="M56 60 L76 60" stroke="#6b7280" strokeWidth="2" />
      <path d="M72 55 L78 60 L72 65" fill="none" stroke="#6b7280" strokeWidth="2" />
      <circle cx="94" cy="60" r="11" fill="#fff" stroke="#f47230" strokeWidth="2" />
      <path d="M102 68 L110 76" stroke="#f47230" strokeWidth="3" />
      <text x="94" y="92" fontSize="9" textAnchor="middle" fill="#6b7280">search</text>
      <rect x="124" y="8" width="62" height="28" rx="4" fill="#fff" stroke="#9ca3af" />
      <text x="155" y="26" fontSize="9" textAnchor="middle" fill="#1f2937">page [1]</text>
      <rect x="124" y="46" width="62" height="28" rx="4" fill="#fff" stroke="#9ca3af" />
      <text x="155" y="64" fontSize="9" textAnchor="middle" fill="#1f2937">page [2]</text>
      <rect x="124" y="84" width="62" height="28" rx="4" fill="#fff" stroke="#9ca3af" />
      <text x="155" y="102" fontSize="9" textAnchor="middle" fill="#1f2937">page [3]</text>
      <path d="M188 60 L206 60" stroke="#6b7280" strokeWidth="2" />
      <path d="M202 55 L208 60 L202 65" fill="none" stroke="#6b7280" strokeWidth="2" />
      <rect x="210" y="42" width="48" height="36" rx="6" fill="#eefaf5" stroke="#00b894" />
      <text x="234" y="57" fontSize="9" textAnchor="middle" fill="#1f2937">Answer</text>
      <text x="234" y="70" fontSize="9" textAnchor="middle" fill="#1f2937">[1] [2]</text>
    </svg>
  );
}

const PYTHON_CODE = `import re
import numpy as np

# 1. INDEX (done once, offline): chunk the documents, embed every chunk.
chunks = [
    "Refund policy (2025). You can return most items within 14 days of delivery for a full refund.",
    "Refunds go back to your original payment method within 5 working days of us receiving the item.",
    "Standard delivery takes 3 to 5 working days. Express delivery takes 1 to 2 working days and costs 7 dollars.",
    "Forgot your password? Choose Sign in, then Forgot password, and enter your account email.",
]

CONCEPTS = [  # toy embedding: one dimension per concept, several words per dimension
    {"refund", "refunds", "return", "returned"},
    {"days", "day", "within", "working"},
    {"delivery", "shipping", "express", "standard"},
    {"cost", "costs", "free", "dollars"},
    {"password", "forgot", "reset", "account"},
]

def embed(text):  # stand-in for a call to a real embedding model
    words = re.findall(r"[a-z0-9]+", text.lower())
    v = np.array([sum(w in c for w in words) for c in CONCEPTS], dtype=float)
    n = np.linalg.norm(v)
    return v / n if n else v

index = np.stack([embed(c) for c in chunks])   # shape (4 chunks, 5 dims)

# 2. QUERY: embed the question, take the top-k chunks by cosine similarity.
def retrieve(question, k=2):
    scores = index @ embed(question)           # unit vectors, so dot product = cosine
    top = np.argsort(-scores)[:k]
    return [(int(i), float(scores[i])) for i in top]

# 3. AUGMENT: put the chunks into the prompt, numbered so the model can cite them.
def build_prompt(question, hits):
    sources = "\\n".join(f"[{n}] {chunks[i]}" for n, (i, _) in enumerate(hits, 1))
    return ("Answer only from the sources below and cite them like [1]. "
            "If they do not contain the answer, say you don't know.\\n\\n"
            f"SOURCES\\n{sources}\\n\\nQUESTION: {question}\\nANSWER:")

# 4. GENERATE: llm() is a PLACEHOLDER for a real model call (any provider).
def llm(prompt):
    return "(a real model would answer here)"

question = "How many days do I have to return an item?"
hits = retrieve(question, k=2)
print([(i, round(s, 3)) for i, s in hits])
prompt = build_prompt(question, hits)
print(prompt)
print(llm(prompt))`;

const PYTHON_OUTPUT = `[(0, 0.945), (1, 0.894)]
Answer only from the sources below and cite them like [1]. If they do not contain the answer, say you don't know.

SOURCES
[1] Refund policy (2025). You can return most items within 14 days of delivery for a full refund.
[2] Refunds go back to your original payment method within 5 working days of us receiving the item.

QUESTION: How many days do I have to return an item?
ANSWER:
(a real model would answer here)`;

export default function Lesson() {
  return (
    <>
      <Lead>
        A language model only knows what it saw in training. It has never read your company&apos;s help pages, and it cannot know what changed last week.
        Retrieval-augmented generation (RAG) fixes this by looking up the relevant text first, putting it in the prompt, and asking the model to answer from it.
        It is one of the most common ways to build a real LLM application, so it is asked about in almost every GenAI interview.
      </Lead>

      <BigIdea
        hook="RAG is an open-book exam: find the right pages first, then answer only from them, and show which page you used."
        because="The model's own memory is frozen and may be wrong or empty about your data. A search step hands it the facts at question time, so the model only has to read and explain, not remember."
        mnemonic="Retrieve, Augment, Generate: the name RAG is the pipeline, in order."
      >
        <RagPicture />
      </BigIdea>

      <Section id="why" title="Why RAG exists" eyebrow="Basics">
        <p>
          A large language model (LLM) learns from a huge pile of text up to a training cut-off date. After that, it learns nothing new. This causes three problems:
        </p>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li><strong>Old knowledge.</strong> It does not know your new refund policy, or anything that happened after its cut-off.</li>
          <li><strong>No private knowledge.</strong> Your internal wiki, contracts and tickets were never in its training data.</li>
          <li><strong>Made-up answers.</strong> When asked about things it does not know, a model may still write a fluent, confident, wrong answer. This is called hallucination.</li>
        </ul>
        <p>
          RAG solves this without retraining. At question time, the system <strong>retrieves</strong> the few passages most relevant to the question, <strong>augments</strong> the prompt by pasting them in, and the model <strong>generates</strong> an answer from them, citing which passage it used.
        </p>
        <Callout kind="definition" title="What you get from RAG">
          Fresh knowledge (update a document, not the model), private data (it stays in your store), citations (the user can check the source), and access control (only retrieve what this user may see). None of this needs training.
        </Callout>
        <p>
          In this lesson the knowledge base is the help pages of a made-up shop called Brightcart. No real model runs in the figures: the &ldquo;embedding&rdquo; is a small counting trick you can inspect, so every score you see is a real calculation, and the written answers are scripted from the retrieved text and labelled as illustrative.
        </p>
      </Section>

      <Section id="pipeline" title="The pipeline: index once, query many times" eyebrow="How it works">
        <p>RAG has two phases. Indexing happens ahead of time. Querying happens for every user question.</p>
        <StepsList
          items={[
            { title: "Chunk", body: "Cut each document into short passages (chunks), so each covers one idea." },
            { title: "Embed", body: "Turn each chunk into a vector, a list of numbers where similar meanings are close together. See the vector search lesson." },
            { title: "Index", body: "Store the vectors (and the text and metadata) in a vector index or database." },
            { title: "Retrieve", body: "Embed the question the same way and fetch the k chunks closest to it (top-k)." },
            { title: "Augment and generate", body: "Paste those chunks into a prompt with instructions, and let the model answer and cite." },
          ]}
        />
        <p>
          Step through it below with each of the four questions. Watch the same chunk vectors (built once in step 3) get reused for every question.
        </p>
        <PipelineFigure />
        <Callout kind="note" title="A real system differs in size, not shape">
          Real embeddings have hundreds or thousands of dimensions, not 12, and the search uses an approximate index (such as HNSW) instead of comparing with every chunk. The five steps are the same.
        </Callout>
      </Section>

      <Section id="chunking" title="Chunking: the cut decides what you can find" eyebrow="Design choice 1">
        <p>
          Retrieval only returns whole chunks, so how you cut the documents matters a lot.
        </p>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li><strong>Too small:</strong> a chunk may hold half a fact, or lose the context that gives it meaning (which product? which year?). You also store and search many more chunks.</li>
          <li><strong>Too large:</strong> a chunk mixes many topics, so its embedding is a blur and its score for any one question falls. It also wastes prompt tokens on text nobody needed.</li>
          <li><strong>Overlap:</strong> repeating the last few words of one chunk at the start of the next means a fact sitting on a boundary still appears whole in at least one chunk. Many teams start with chunks of a few hundred tokens and 10 to 20 percent overlap, then tune on their own questions. Cutting at natural boundaries (paragraphs, headings) usually beats cutting at a fixed word count.</li>
        </ul>
        <p>
          Below, one 310-word help page contains the sentence &ldquo;the battery warranty is 12 months only&rdquo;. It sits right across a boundary when the chunk size is 100 words.
        </p>
        <QuickCheck
          kind="predict"
          question="Chunk size 50 words with 40% overlap (20 words), versus chunk size 100 words with 20% overlap (also 20 words). In both, some chunk holds the whole fact. What happens to the score of the best chunk when the chunks double in size?"
          options={[
            "It goes up: bigger chunks give the model more context",
            "It goes down: the same fact is now mixed with more unrelated words",
            "It stays about the same",
          ]}
          answer={1}
          explanation="Down. The best chunk scores 0.980 at 50 words and 0.779 at 100 words, because the fact makes up a smaller share of the chunk, so the vector points less at battery and warranty. Set the sliders to see it below."
        />
        <ChunkingLab />
        <p>
          Try the presets in order. &ldquo;Fact split&rdquo; (100 words, no overlap) cuts the sentence in two, and the best-scoring chunk is one that does not even contain the battery fact. &ldquo;Add overlap&rdquo; rescues it. &ldquo;Huge&rdquo; keeps the fact but buries it.
        </p>
      </Section>

      <Section id="topk" title="Top-k and the prompt" eyebrow="Design choice 2">
        <p>
          After scoring, you keep the top <em>k</em> chunks. Too few and you miss part of the answer (low <strong>recall</strong>). Too many and you add noise and cost (low <strong>precision</strong>), and the model has more text to wade through.
        </p>
        <p>
          The prompt is the other half of the design. Put the chunks in clearly marked, numbered sources, tell the model to use only them, and tell it what to do when they are not enough. Move k and watch the prompt, the token estimate and the answer change.
        </p>
        <Trap
          title="More retrieved chunks always give better answers"
          wrong="Set k = 20 so nothing is missed. More context must mean a better answer."
          right="Set k just above the number of chunks a question usually needs (here 2 or 3). With k = 6, precision falls to about 0.33 for a 2-chunk question and the prompt is much longer."
          why="Extra chunks add noise, cost and latency, and models can overlook facts buried in a long context. Measure precision and recall on real questions, then choose k."
        />
        <TopKFigure />
      </Section>

      <Section id="failures" title="How RAG fails (and how to fix each)" eyebrow="Debugging">
        <p>
          A wrong answer from a RAG system has one of two root causes: retrieval fetched the wrong text, or generation misused the right text. Always <strong>check retrieval first</strong>: is the chunk with the answer in the top-k at all? Five common cases:
        </p>
        <QuickCheck
          kind="predict"
          question="A user asks about gift wrapping, but no document mentions it. The only gift-related page is about gift cards. What should a good RAG system do?"
          options={[
            "Answer using the gift card page, since it is the closest match",
            "Say it does not know, because the sources do not contain the answer",
            "Answer from the model's own memory about gift wrapping",
          ]}
          answer={1}
          explanation="A good system says it does not know (and may offer what it does have). The gift-card chunk scores 0.986, very high, so a high score does not mean the answer is there. Try the third case below."
        />
        <FailureFigure />
        <Trap
          title="RAG removes hallucinations"
          wrong="The answer comes from our documents, so it must be correct."
          right="Treat RAG as reducing hallucination, not removing it. Cite sources, tell the model to say 'I don't know', and test with questions that have no answer."
          why="The retriever can fetch the wrong or an outdated chunk, and the model can still ignore the sources, misread them, or mix in its own memory."
        />
      </Section>

      <Section id="compare" title="RAG vs fine-tuning vs long context" eyebrow="Choosing">
        <p>These three are often confused. They solve different problems and are often combined.</p>
        <CompareTable
          head={["", "RAG", "Fine-tuning", "Long context (paste everything)"]}
          rows={[
            ["Knowledge that changes", "Update the document and re-index; new answers at once", "Needs another training run; slow to refresh", "Swap the pasted text each request"],
            ["Citations and checking", "Natural: the chunks are known, so cite them", "Hard: knowledge is spread through the weights", "Possible, but the model must find the passage in a huge input"],
            ["Cost", "Index and search cost, plus a longer prompt", "Training cost up front; short prompts after", "Pays for every token on every request"],
            ["Latency", "Adds a search step before generation", "No extra step at answer time", "Slower with very long inputs"],
            ["Changing behaviour or style", "Weak: it adds facts, not habits", "Strong: tone, format, domain skills", "Weak: instructions only"],
            ["Private data and access control", "Filter by user at retrieval time", "Data is baked in; hard to hide from some users", "Only paste what the user may see"],
          ]}
          caption="Rule of thumb: RAG for what the model should know, fine-tuning for how it should behave, long context when the whole material is small enough to paste."
        />
        <p>
          See <Link className="underline" href="/gen-ai/fine-tuning-lora">fine-tuning and LoRA</Link> for the middle column.
        </p>
      </Section>

      <Section id="code" title="A minimal RAG in Python" eyebrow="Code">
        <p>
          The whole idea fits in about 30 lines. The embedding here is the same toy counting trick (a real system calls an embedding model), and <code>llm()</code> is a placeholder for any model call. The printed output below is from actually running this code.
        </p>
        <CodeBlock title="mini_rag.py" lang="python" code={PYTHON_CODE} output={PYTHON_OUTPUT} />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer out loud first, then check.</p>
        <RecallCards
          cards={[
            { front: "What do the letters in RAG stand for, in order?", back: "Retrieve (find chunks), Augment (put them in the prompt), Generate (the model answers from them and cites). The name is the pipeline." },
            { front: "Which RAG steps happen once offline, and which for every question?", back: "Offline: chunk, embed, index. Per question: embed the question, search top-k, build the prompt, generate." },
            { front: "How is a chunk scored against a question?", back: "Cosine similarity of their embeddings. For unit-length vectors it is just the dot product: near 1 = same direction, 0 = nothing in common." },
            { front: "Why do chunks overlap?", back: "A fact on a chunk boundary gets cut in half. Repeating the edge words (often 10 to 20 percent) keeps the fact whole in at least one chunk." },
            { front: "Why not paste every document into the prompt?", back: "Context is limited and billed per token, extra text adds noise, and models can overlook facts in the middle. Retrieval sends only the best few chunks." },
            { front: "Does RAG remove hallucinations?", back: "No, it reduces them. The retriever can fetch the wrong chunk and the model can ignore or misread the sources. Ask for citations and for 'I don't know'." },
            { front: "Do more retrieved chunks (bigger k) always give better answers?", back: "No. After the relevant chunks, more add noise, tokens and cost, and middle chunks may be overlooked. Tune k using precision and recall." },
            { front: "A question has 2 relevant chunks. You fetch k = 3 and 2 are relevant. Precision and recall?", back: "Precision = 2/3 ≈ 0.67 (2 of the 3 fetched are right). Recall = 2/2 = 1 (both relevant chunks were found)." },
          ]}
        />
        <Connections
          items={[
            { href: "/gen-ai/vector-search", title: "Vector search", why: "How embeddings and nearest-neighbour search find the chunks in step 'retrieve'." },
            { href: "/gen-ai/advanced-rag", title: "Advanced RAG", why: "Hybrid search, reranking and evaluation: the fixes for the failures above." },
            { href: "/gen-ai/prompting", title: "Prompting", why: "The 'augment' step is prompt design: sources, citations and refusal rules." },
            { href: "/gen-ai/fine-tuning-lora", title: "Fine-tuning and LoRA", why: "The alternative (or partner) when you need to change behaviour, not add facts." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Retrieve, Augment, Generate", body: "Look up relevant chunks, put them in the prompt, let the model answer from them and cite them. No retraining needed." },
            { title: "Index once, query often", body: "Offline: chunk, embed, store. Online: embed the question, top-k by cosine similarity, build the prompt, generate." },
            { title: "Chunking is a trade-off", body: "Small chunks lose context, large chunks dilute the score and waste tokens. Add overlap so boundary facts survive; tune on your own questions." },
            { title: "Prompt rules matter", body: "Number the sources, say 'answer only from these, cite them, say you don't know otherwise'. Show dates when sources can conflict." },
            { title: "Debug retrieval first", body: "Wrong answer? Check whether the right chunk is in the top-k before blaming the model. Track precision@k and recall@k." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Walk me through a RAG pipeline.",
            a: "Offline, I split documents into chunks, embed each chunk with an embedding model, and store the vectors with the text and metadata in a vector index. At query time I embed the question with the same model, fetch the top-k most similar chunks, build a prompt that contains those chunks as numbered sources plus instructions (answer only from the sources, cite them, say you don't know otherwise), and send it to the LLM. The answer can then point to [1], [2] so the user can verify it.",
          },
          {
            level: "Medium",
            q: "How do you choose chunk size and overlap?",
            a: "It is a trade-off, so I start from a sensible default (a few hundred tokens, 10 to 20 percent overlap, split on paragraphs or headings) and tune it on a set of real questions. Too small and chunks lose context or cut facts; too large and the embedding is diluted, the score for any one fact drops, and prompt tokens are wasted. I measure retrieval quality (is the right chunk in the top-k, recall@k) and answer quality for a few settings and pick the one that works. Document type matters: code, tables and legal text want different splitters.",
          },
          {
            level: "Medium",
            q: "RAG or fine-tuning?",
            a: "They solve different problems. RAG adds knowledge: it is the right tool when facts change, are private, or must be cited, because I just update the documents. Fine-tuning changes behaviour: style, format, a narrow skill, or consistent handling of a task. Fine-tuning is a poor way to teach many facts (hard to update, no citations, can still hallucinate). In practice I try prompting plus RAG first, and combine with fine-tuning if I also need a specific behaviour.",
          },
          {
            level: "Hard",
            q: "How do you handle documents that change or conflict?",
            a: "Keep metadata on every chunk (source, version, date, status) and filter or boost on it at retrieval, for example only the latest policy. When a page changes, re-embed and replace its chunks (use stable document IDs so old chunks are deleted, not left behind). Show dates in the prompt and instruct the model to prefer the newest source and to say when sources disagree. The root fix is data hygiene: one live version per policy. Similarity search knows nothing about time, so without this an old page can outrank the new one.",
          },
          {
            level: "Medium",
            q: "How do you stop the model answering beyond the sources?",
            a: "Several layers. The prompt says to answer only from the provided sources and to say it does not know otherwise, and requires citations. Retrieval can enforce a minimum similarity score, so weak matches produce 'no answer' instead of a guess. After generation, check that each claim is supported by a cited chunk (a faithfulness or groundedness check). Test with questions that have no answer in the corpus. None of this is perfect, which is why RAG reduces hallucination rather than removing it.",
          },
          {
            level: "Hard",
            q: "A RAG system gives wrong answers. How do you debug it?",
            a: "Split the problem in two. First retrieval: log the top-k for the failing question and check whether a chunk containing the answer is there. If not, the cause is chunking, the embedding model, missing keyword matching, filters, or the query wording; fix those (smaller or overlapping chunks, hybrid search, reranking, query rewriting). If the right chunk was retrieved, the problem is generation: look at the assembled prompt (is the chunk buried in the middle? is it contradicted by another chunk? is the instruction clear?) and fix the prompt, the order or the number of chunks. Then add the failing case to an evaluation set so it stays fixed.",
          },
        ]}
      />
    </>
  );
}
