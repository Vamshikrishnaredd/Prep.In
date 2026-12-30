import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { Bm25Figure, HybridFigure, MetricsFigure, RerankFigure } from "./widgets/advanced-rag";

function FunnelPicture() {
  return (
    <svg viewBox="0 0 240 150" className="h-auto w-full max-w-sm" role="img" aria-label="A funnel narrowing from 1000 documents to 20 candidates to 3 passages">
      <polygon points="10,10 230,10 175,60 65,60" fill="#cfe3ff" stroke="#2563eb" strokeWidth="2" />
      <text x="120" y="38" textAnchor="middle" fontSize="13" fill="#1a1a1a">1000 passages</text>
      <polygon points="65,66 175,66 150,106 90,106" fill="#ffe2c2" stroke="#ea580c" strokeWidth="2" />
      <text x="120" y="91" textAnchor="middle" fontSize="13" fill="#1a1a1a">20 candidates</text>
      <polygon points="90,112 150,112 135,142 105,142" fill="#c9f0d4" stroke="#16a34a" strokeWidth="2" />
      <text x="120" y="132" textAnchor="middle" fontSize="12" fill="#1a1a1a">top 3</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You ask a help desk chatbot how to fix “error E42”. It looks through its notes before it answers, but it picks the wrong one. This lesson
          shows how to make that search better, and how to check that it really did get better.
        </p>
      </Lead>

      <BigIdea
        hook="Find wide, then sort carefully: two cheap searches (by words and by meaning) cast the net, a careful second reader picks the best, and you check each step on its own."
        because="Cheap methods can scan millions of passages (short pieces of text) but judge roughly. Careful methods judge well but are too slow to run on everything. Using one after the other gets both. Checking each step alone tells you which one to fix."
        mnemonic="Net, then sieve, then scale: cast the net, sieve the catch, weigh each step."
      >
        <FunnelPicture />
      </BigIdea>

      <Section id="by-hand" title="Two friends rank your notes" eyebrow="Start here">
        <p>You have four notes, A to D. Your question is: “My router shows error E42. How do I start it fresh?”</p>
        <ul>
          <li>
            <strong>The word friend</strong> looks for your exact words, such as E42. Best two: note A, then note B.
          </li>
          <li>
            <strong>The meaning friend</strong> looks for your idea, even in other words (“reset” for “start fresh”). Best two: note C, then note B.
          </li>
        </ul>
        <p>To join the two lists, give points for each place: 12 ÷ (place + 1). So 1st place gets 6 points and 2nd gets 4. Not listed gets 0.</p>
        <QuickCheck
          kind="predict"
          question="Note A is 1st for one friend and missing from the other list. Note B is 2nd for both. Which gets more points?"
          options={["A, because it has a 1st place", "B, because both friends picked it", "They get the same"]}
          answer={1}
          explanation="B. It gets 4 + 4 = 8 points. A gets 6 + 0 = 6. Two fairly good places beat one top place."
        />
        <CompareTable
          head={["Note", "Words", "Meaning", "Points"]}
          rows={[
            ["B", "2nd: 4", "2nd: 4", "8"],
            ["A", "1st: 6", "none: 0", "6"],
            ["C", "none: 0", "1st: 6", "6"],
            ["D", "none: 0", "none: 0", "0"],
          ]}
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The notes", "passages, or chunks"],
            ["A chatbot that looks up notes, then answers", "RAG (retrieval-augmented generation)"],
            ["The word friend", "keyword search; its usual scoring recipe is BM25"],
            ["The meaning friend", "dense search, also called vector search"],
            ["Using both friends", "hybrid search"],
            ["Joining lists by points for places", "reciprocal rank fusion (RRF), a kind of rank fusion"],
            ["A careful second reading of the short list", "reranker"],
          ]}
        />
        <p>
          A meaning search works by turning each text into a list of numbers that stands for its meaning. That list is an <b>embedding</b>, or vector.
          Texts with similar meaning get similar lists.
        </p>
      </Section>

      <Section id="why-basic-fails" title="Why basic RAG fails" eyebrow="The problem">
        <p>
          You already know the pipeline from <Link href="/gen-ai/rag">RAG</Link> and the vectors from <Link href="/gen-ai/vector-search">vector search</Link>: embed the
          question, find the nearest chunks, and paste them into the prompt (the text sent to the language model). Two kinds of questions break it.
        </p>
        <CompareTable
          head={["Question type", "Dense (embedding) search", "Keyword search (BM25)"]}
          rows={[
            [
              <span key="a">Exact term: <code>XR-200 reset</code>, <code>E-4021</code>, a person&apos;s name</span>,
              "Weak. A rare code carries little meaning, so XR-200 and XR-300 get similar numbers.",
              "Strong. It matches the exact string and rare words get a high weight.",
            ],
            [
              <span key="b">Paraphrase: <code>get my money back</code> when the document says &quot;refund&quot; or &quot;reimbursement&quot;</span>,
              "Strong. Different words with the same meaning end up near each other.",
              "Weak. No shared word means no score at all.",
            ],
          ]}
        />
        <p>
          So neither is enough alone. The fix is not to pick one but to run both and combine them. Every figure uses one small toy set of notes. It has 12
          support passages about a router and billing, and three test questions (queries). A person has marked which passages are useful for each.
        </p>
      </Section>

      <Section id="bm25" title="Keyword search with BM25" eyebrow="Basics">
        <p>
          BM25 is the classic word-matching scorer. It sits behind search tools such as Lucene, Elasticsearch and OpenSearch. For each word in your
          question, it asks three things about a passage:
        </p>
        <StepsList
          items={[
            { title: "How rare is the word?", body: "A word found in few passages (XR-200) is a strong clue. A word found everywhere (the) is almost useless. This rarity score is called IDF, inverse document frequency." },
            { title: "How often does it appear?", body: "More mentions help, but each one helps less than the one before. The tenth adds far less than the second. A setting called k1 controls how fast the gain levels off." },
            { title: "How long is the passage?", body: "A long passage mentions more words by chance, so its counts are scaled down. A setting called b (usually 0.75) sets how strongly." },
          ]}
        />
        <Formula
          tex={String.raw`\text{score}(q,d)=\sum_{t\in q}\text{IDF}(t)\cdot\frac{f(t,d)\,(k_1+1)}{f(t,d)+k_1\left(1-b+b\,\frac{|d|}{\text{avgdl}}\right)}`}
          label="BM25"
          where={[
            ["\\text{score}(q,d)", "how well passage d matches question q; higher is better"],
            ["t\\in q", "each word t in the question; Σ means add up over those words"],
            ["\\text{IDF}(t)", "the rarity score of word t (formula below)"],
            ["f(t,d)", "how many times word t appears in passage d"],
            ["|d|", "length of passage d in words; avgdl is the average length"],
            ["k_1", "how fast repeats stop helping (saturation), typically 1.2 to 2.0"],
            ["b", "how much long passages are marked down, from 0 (off) to 1 (full), typically 0.75"],
          ]}
        >
          <Tex>{String.raw`\text{IDF}(t)=\ln\!\left(1+\frac{N-n_t+0.5}{n_t+0.5}\right)`}</Tex>
          <span className="ml-2 text-sm">where ln is the natural logarithm, N is the number of passages and n_t how many contain t.</span>
          <p>
            <strong>In words:</strong> for each question word, multiply its rarity by a repeat-and-length score, then add them up. Say a word is in 1
            of our 12 passages. Its IDF is ln(1 + 11.5 ÷ 1.5) = 2.16. A word in all 12 gets only 0.04. In a passage of average length, one mention
            scores 2.16 × 1. Two mentions, with k1 = 1.2, score 2.16 × 1.375, not double.
          </p>
        </Formula>
        <Callout kind="note" title="Going deeper: IDF in other libraries">
          Libraries differ slightly in the exact IDF formula. The idea is the same: rarer words count for more.
        </Callout>
        <Bm25Figure />
        <Callout kind="note" title="What the figure shows">
          For &quot;XR-200 reset&quot; BM25 puts the right passage first because the exact code is rare. For &quot;get my money back&quot; it finds only the
          passage that happens to contain those words. It misses the refund policy and the reimbursement passage that a person would also want. We
          split text on spaces and punctuation, so &quot;refunds&quot; and &quot;refund&quot; count as different words. Real engines also cut words down to their
          root (stemming) and ignore very common words (stop-word lists).
        </Callout>
        <Callout kind="tip" title="Setting k1 and b">
          Defaults (k1 around 1.2, b = 0.75) work well almost everywhere. Set b near 0 if passage length carries no meaning, for example when all your
          chunks are cut to the same size.
        </Callout>
      </Section>

      <Section id="hybrid" title="Hybrid search and reciprocal rank fusion" eyebrow="Combine">
        <p>
          Run BM25 and the vector search side by side. Each gives its own ranked list. Now merge the two lists. You cannot just add the scores: they use
          different scales. A BM25 score can be 10 or more. A cosine score (how closely two vectors point the same way) is never above 1.{" "}
          <b>Reciprocal rank fusion (RRF)</b> avoids this problem. It ignores the scores and uses only the places, called ranks.
        </p>
        <Formula
          tex={String.raw`\text{RRF}(d)=\sum_{\text{lists } L}\frac{1}{k+\text{rank}_L(d)}`}
          label="Reciprocal rank fusion"
          where={[
            ["\\text{RRF}(d)", "the total points of passage d; higher is better"],
            ["\\sum_{\\text{lists } L}", "add up over every ranked list L"],
            ["\\text{rank}_L(d)", "position of d in list L (1 = top); a list that does not contain d adds nothing"],
            ["k", "a fixed number that softens the lead of 1st place, 60 by default"],
          ]}
        >
          <strong>In words:</strong> in each list, take 1 ÷ (k + place), then add. Your notes used k = 1, then multiplied by 12 to get whole points.
          Real systems use k = 60. Note B then gets 1/62 + 1/62 = 0.0323, and note A gets 1/61 = 0.0164. B still wins.
        </Formula>
        <p>
          A passage near the top of both lists collects points twice. One that is first in only one list collects once. Guess how strongly this
          favours agreement before you try it.
        </p>
        <QuickCheck
          kind="predict"
          question="With k = 60: document A is 1st in BM25 and 30th in the dense list. Document B is 2nd in both lists. Which one wins under RRF?"
          options={["A, because it has a 1st place", "B, because being near the top of both lists adds up", "They tie"]}
          answer={1}
          explanation="A scores 1/61 + 1/90 = 0.0275. B scores 1/62 + 1/62 = 0.0323. Agreement beats one win. The figure below lets you drag A's rank and find the exact tipping point."
        />
        <HybridFigure />
        <SubHeading>Weighted score fusion, the alternative</SubHeading>
        <p>
          You can also add the scores directly, for example 0.5 × BM25 + 0.5 × cosine. This lets you trust one search more. But the scores must first be
          put on the same scale. One way is to stretch each question’s scores to run from 0 to 1 (min-max scaling). One unusually large score can spoil
          that scale. RRF has only one setting, k, which is why it is the common first choice.
        </p>
        <CodeBlock
          lang="python"
          title="RRF in a few lines (the lists from the toy figure, query 'XR-200 reset')"
          code={`def rrf(rankings, k=60):
    scores = {}
    for ranking in rankings:
        for rank, doc in enumerate(ranking, start=1):
            scores[doc] = scores.get(doc, 0) + 1 / (k + rank)
    return sorted(scores.items(), key=lambda x: -x[1])

bm25_list  = ["d1", "d6", "d10", "d3"]
dense_list = ["d10", "d1", "d6", "d7", "d3"]
for doc, s in rrf([bm25_list, dense_list]):
    print(doc, round(s, 5))`}
          output={`d1 0.03252
d10 0.03227
d6 0.032
d3 0.03101
d7 0.01562`}
        />
        <p>
          Look at d1, the passage a person wants. It is 1st in BM25 and 2nd in the dense list. d10 is 1st in the dense list but only 3rd in BM25. Fusion
          puts d1 just above d10.
        </p>
      </Section>

      <Section id="rerank" title="Reranking: bi-encoders and cross-encoders" eyebrow="Precision">
        <p>
          Two kinds of model can score “how well does this passage answer this question”. An encoder here is a model that reads text and turns it into
          numbers.
        </p>
        <CompareTable
          head={["", "Bi-encoder (what vector search uses)", "Cross-encoder (a reranker)"]}
          rows={[
            ["How it reads", "Embeds the query and each passage separately, then compares the two vectors.", "Reads the query and the passage together in one pass, so every query word can look at every passage word."],
            ["Passage work", "Done once, ahead of time, and stored in the index (the searchable store).", "Cannot be done ahead: it depends on the query. Runs once per passage per query."],
            ["Speed", "Very fast: turn the query into a vector once, then find the closest stored vectors.", "Much slower: one model run for every candidate."],
            ["Accuracy", "Good, but one vector is a short summary that loses detail.", "Better, because it sees both texts at once."],
          ]}
        />
        <p>
          The cross-encoder is too slow for the whole collection but affordable for a shortlist. So live systems use <b>two stages</b>. First, fetch the
          top 20 to 100 with hybrid search. Then rerank those and keep the best 3 to 5 for the prompt. In the figure the reranker scores are made up by
          hand. The steps and the cost counting are real.
        </p>
        <RerankFigure />
        <Trap
          title="A cross-encoder is more accurate, so use it instead of the vector index"
          wrong="Run the cross-encoder on all 1,000,000 passages for every question. That is 1,000,000 model runs per query."
          right="Use the index to shortlist 20 candidates, then run the cross-encoder 20 times. The accurate model only sees what the cheap one kept."
          why="Cost grows with the number of passages scored. The first stage exists to make that number small."
        />
        <Callout kind="pitfall" title="Two limits of reranking">
          It cannot rescue a passage that stage 1 never returned (drag N down in the figure and watch). And it adds delay to every query, so keep the
          candidate count small, as long as the useful passages still get through.
        </Callout>
      </Section>

      <Section id="query-tricks" title="Query-side tricks" eyebrow="Improve the question">
        <p>Sometimes the problem is the question, not the index. Here are four small tricks, each with one example. An LLM (large language model) is the
          kind of model behind chatbots.</p>
        <CompareTable
          head={["Trick", "Idea", "Small example"]}
          rows={[
            [
              "Query rewriting",
              "Have an LLM turn a messy question, or one that depends on the chat so far, into a clear search query that makes sense alone.",
              <span key="r">Chat history: &quot;and the XR-300?&quot; becomes &quot;How do I factory reset the XR-300 router?&quot;</span>,
            ],
            [
              "Multi-query",
              "Ask the LLM to reword the question a few ways. Search with each, then merge the result lists (RRF works well here too).",
              <span key="m">&quot;get my money back&quot; also searched as &quot;refund policy&quot; and &quot;return for reimbursement&quot;.</span>,
            ],
            [
              "HyDE (hypothetical document embeddings)",
              "Ask the LLM to write a made-up answer. Turn that answer into a vector instead of the question. An answer looks more like a passage than a question does. It may contain errors, but it is only used to search.",
              <span key="h">Question &quot;why does it drop?&quot; becomes a made-up paragraph about interference and firmware, which is embedded and searched.</span>,
            ],
            [
              "Metadata filters",
              "Narrow the search using labels stored with each passage: product, date, language, who may see it.",
              <span key="f">Only search passages with <code>product = &quot;XR-200&quot;</code>, so XR-300 pages can never appear.</span>,
            ],
          ]}
        />
        <Callout kind="tip" title="Cost">
          Rewriting, multi-query and HyDE each add an LLM call before search, so they add delay and cost. Add them only if they help you find more of the useful passages
          on your own test questions.
        </Callout>
      </Section>

      <Section id="eval-retrieval" title="Evaluating retrieval" eyebrow="Measure">
        <p>
          To improve retrieval (the finding step) you must measure it. For that you need a labelled set: real questions, each with the passages a person
          judged useful (“relevant”). Here each gets a grade of 0, 1 or 2. Then come four standard numbers, all worked out over the top k results, the
          first k in the list.
        </p>
        <Formula tex={String.raw`\text{Recall@}k=\frac{\#\text{relevant in top }k}{\#\text{relevant in total}}\qquad \text{Precision@}k=\frac{\#\text{relevant in top }k}{k}`} label="Recall and precision"
          where={[
            [String.raw`k`, "how many results from the top you look at"],
            [String.raw`\#`, "“the number of”"],
            [String.raw`\text{Recall@}k`, "the share of all useful passages that you found"],
            [String.raw`\text{Precision@}k`, "the share of your results that are useful"],
          ]}
        >
          <strong>In words:</strong> say notes B and C are the useful ones, and your list is B, A, C. With k = 3 you found 2 of 2, so recall is 1. Two
          of your 3 results are useful, so precision is 2 ÷ 3 = 0.67.
        </Formula>
        <Formula
          tex={String.raw`\text{MRR}=\frac{1}{|Q|}\sum_{q\in Q}\frac{1}{\text{rank}_q}`}
          label="Mean reciprocal rank"
          where={[
            [String.raw`Q`, "the set of test questions"],
            [String.raw`|Q|`, "how many questions there are"],
            [String.raw`\sum_{q\in Q}`, "add up over every question q"],
            ["\\text{rank}_q", "position of the first relevant result for query q (its term is 0 if none is found)"],
          ]}
        >
          <strong>In words:</strong> for each question take 1 ÷ (place of the first useful result), then average. Three questions with places 1, 2 and
          none give (1 + 0.5 + 0) ÷ 3 = 0.5.
        </Formula>
        <Formula
          tex={String.raw`\text{DCG@}k=\sum_{i=1}^{k}\frac{\text{rel}_i}{\log_2(i+1)}\qquad \text{nDCG@}k=\frac{\text{DCG@}k}{\text{IDCG@}k}`}
          label="Normalised discounted cumulative gain"
          where={[
            [String.raw`i`, "the position in the list (1 = top)"],
            ["\\text{rel}_i", "grade (0 to 2) of the result at position i"],
            [String.raw`\log_2(i+1)`, "a number that grows slowly with position: 1 at rank 1, 2 at rank 3"],
            [String.raw`\text{DCG@}k`, "the grades added up, with lower places counting less"],
            ["\\text{IDCG@}k", "DCG of the best possible ordering of the judged passages"],
            [String.raw`\text{nDCG@}k`, "your DCG as a share of the best one; 1 is perfect"],
          ]}
        >
          <strong>In words:</strong> say B has grade 2, C grade 1 and A grade 0. Your order B, A, C gives 2 + 0 + 1 ÷ 2 = 2.5. The best order B, C, A
          gives 2 + 1 ÷ 1.585 + 0 = 2.63. So nDCG = 2.5 ÷ 2.63 = 0.95.
        </Formula>
        <p>
          Reading them: recall asks &quot;did we find it?&quot;, precision asks &quot;how much of what we returned is useful?&quot;, MRR asks &quot;how far down was the first good
          result?&quot;, and nDCG asks &quot;are the best results nearest the top?&quot; Because of the log, a good result at rank 1 counts fully. At rank 3 it counts
          half (1/log2(4)).
        </p>
        <QuickCheck
          kind="predict"
          question="For one query the only relevant result moves from rank 1 down to rank 3. What happens to its reciprocal rank (the MRR for that query)?"
          options={["1 to 1/2", "1 to 1/3", "1 to 0.9"]}
          answer={1}
          explanation="Reciprocal rank is 1/rank, so rank 3 gives 1/3 and the score drops by two thirds. Try it in the figure: reorder and watch MRR, then notice how nDCG at k = 3 reacts differently."
        />
        <MetricsFigure />
        <Callout kind="note" title="Which metric when?">
          Recall@k matters most for the retriever, because the generator can only use what it receives. nDCG and MRR matter for rankers and rerankers,
          where order counts.
        </Callout>
        <Callout kind="note" title="Going deeper: how grades are counted">
          We used the grade itself as the value of a result. Some libraries use 2^grade − 1 instead, which gives top grades more weight.
        </Callout>
      </Section>

      <Section id="eval-generation" title="Evaluating generation, and the debug order" eyebrow="End to end">
        <p>
          Finding the right passages does not guarantee a good answer. So teams also check the written answer (the generation step). They usually check
          ideas like these. Tools such as RAGAS package versions of them, and the exact scoring differs between tools.
        </p>
        <CompareTable
          head={["Idea", "Question it asks"]}
          rows={[
            ["Faithfulness (groundedness)", "Is every claim in the answer supported by the passages we gave the model (the context), or did it add facts of its own?"],
            ["Answer relevance", "Does the answer actually address the question that was asked?"],
            ["Context precision", "Of the chunks we retrieved, how many were useful (and were the useful ones ranked high)?"],
            ["Context recall", "Did the retrieved context contain everything needed for a complete answer?"],
          ]}
        />
        <p>
          Build a <b>golden set</b>: 50 to 200 real or realistic questions. Give each one the correct answer and the passage it comes from. Run the set
          again after every change, such as cutting chunks differently or adding a reranker. Then you see whether things got better or worse. Checking
          every answer by hand takes too long. So many teams use an <b>LLM as a judge</b> to score faithfulness and relevance. Treat that judge with care.
          Compare it with a person’s marks on a sample, because judges can favour longer answers and can be wrong. See <Link href="/gen-ai/llm-evaluation">LLM evaluation</Link>.
        </p>
        <Callout kind="intuition" title="Debug in this order">
          <b>1. Retrieval first.</b> For a failed question, is the right chunk in the top-k at all? If not, fix chunking, hybrid search, query rewriting or
          the embedding model. <b>2. Then the ranking.</b> Is it in the top-k but low? Add or tune a reranker. <b>3. Only then generation.</b> If the right
          chunk is in the prompt and the answer is still wrong, fix the prompt, the model, or the number of chunks. Changing the prompt when retrieval is
          the problem wastes days.
        </Callout>
        <Trap
          title="If the final answers look good, retrieval must be fine"
          wrong="Spot-check ten answers, they read well, so ship it. The model may be answering from its own memory or by luck, and you cannot tell which."
          right="Score retrieval alone on a labelled set (recall@k, nDCG), then score the answers for faithfulness. Two separate numbers show which step to fix."
          why="A fluent answer is not evidence that the retrieved context supported it."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip through the cards, say each answer aloud, then check.</p>
        <RecallCards
          cards={[
            { front: "RRF score of a document?", back: "Sum over the ranked lists of 1 / (k + rank). Default k = 60. It uses ranks only, never raw scores." },
            { front: "BM25 in one sentence?", back: "For each query word: IDF × a saturating term frequency, scaled down for long passages. k1 sets saturation, b (0.75) sets length penalty." },
            { front: "nDCG@k: what is the formula?", back: "DCG = sum over top k of grade / log2(i + 1). Divide by the DCG of the ideal order. 1 means a perfect order." },
            { front: "Why does dense search miss 'XR-200'?", back: "An embedding stores meaning, and a rare code has little. XR-200 and XR-300 look alike. BM25 matches the exact string." },
            { front: "Why rerank only the top 20, not everything?", back: "A cross-encoder runs once per passage per query. On millions of passages that is too slow, so cheap search shortlists first." },
            { front: "If the final answers look good, is retrieval fine?", back: "Not necessarily. The model may answer from memory. Measure retrieval alone: is the right chunk in the top-k?" },
            { front: "Can a cross-encoder replace the vector index?", back: "No. It cannot pre-compute passage work and is too slow at scale. Use it only on the shortlist." },
            { front: "k = 60. A is 1st and 30th, B is 2nd and 2nd. Who wins under RRF?", back: "B. A = 1/61 + 1/90 = 0.0275. B = 2/62 = 0.0323. Agreement beats one win." },
          ]}
        />
        <Connections
          items={[
            { href: "/gen-ai/rag", title: "Retrieval-augmented generation", why: "The basic pipeline (chunk, embed, retrieve, generate) that these upgrades improve." },
            { href: "/gen-ai/vector-search", title: "Vector search", why: "Embeddings, cosine similarity and ANN: the dense half of hybrid search and the bi-encoder in reranking." },
            { href: "/gen-ai/llm-evaluation", title: "LLM evaluation", why: "Golden sets and LLM-as-judge, used here for the generation side of RAG." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Recap">
        <KeyIdeas
          items={[
            { title: "Dense and keyword fail differently", body: "Dense misses exact codes and names; BM25 misses paraphrases. Run both (hybrid search)." },
            { title: "BM25 = IDF × saturating TF × length normalisation", body: "k1 about 1.2 to 2.0, b = 0.75 are sensible defaults." },
            { title: "RRF merges ranks, not scores", body: "Score = sum of 1/(k + rank), k = 60. No score normalisation needed." },
            { title: "Two-stage retrieval", body: "Cheap top-N (20 to 100), then a cross-encoder rerank, then keep 3 to 5. The reranker cannot recover what stage 1 missed." },
            { title: "Measure each step", body: "Retrieval: recall@k, precision@k, MRR, nDCG on a labelled set. Generation: faithfulness and answer relevance. Debug retrieval first." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "BM25 versus dense retrieval: how do they differ and when does each win?",
            a: "In short: BM25 matches the exact words, and dense search matches the meaning. BM25 scores exact word overlap, weighting rare words more (IDF), with diminishing returns for repeats and a length correction. It needs no training and wins on exact terms such as product codes, names, error codes and jargon. Dense retrieval compares embeddings, so it matches meaning across different wording (paraphrases, synonyms, other languages) but can blur near-identical identifiers like XR-200 and XR-300. In practice you combine them.",
          },
          {
            level: "Medium",
            q: "What is reciprocal rank fusion and why is it popular for hybrid search?",
            a: "In short: It joins ranked lists by giving points for each place, so the two searches’ scores never need to match. RRF merges ranked lists by giving each document the sum of 1/(k + rank) over the lists it appears in, with k usually 60. It uses only ranks, so you do not have to normalise BM25 scores and cosine scores onto a common scale, and it has one hyperparameter. Documents ranked reasonably well by several retrievers beat documents that one retriever loves. The alternative is weighted score fusion, which allows tuned weights but needs careful normalisation.",
          },
          {
            level: "Medium",
            q: "Bi-encoder versus cross-encoder: what is the difference and how are they used together?",
            a: "In short: One reads the question and passage apart and is fast; the other reads them together and is more accurate. A bi-encoder embeds query and passage separately, so passage vectors are pre-computed and indexed and search is a fast nearest-neighbour lookup. A cross-encoder reads the query and passage together, so it is more accurate but must run once per passage per query and cannot be pre-computed. Use the bi-encoder (plus BM25) to retrieve the top 20 to 100 candidates, then the cross-encoder to rerank them and keep the top 3 to 5. The cross-encoder never replaces the index because running it over millions of passages is far too slow.",
          },
          {
            level: "Hard",
            q: "How would you evaluate a RAG system end to end?",
            a: "In short: Test the finding step first, then the answer, on a fixed set of questions with known answers. Build a golden set of realistic questions with reference answers and the source passages. Evaluate retrieval alone first: recall@k (is the right chunk in the top-k?), plus nDCG or MRR for ordering. Then evaluate generation: faithfulness (are claims supported by the retrieved context?), answer relevance, and context precision and recall. Use LLM-as-judge for scale but calibrate it against human labels on a sample. Track latency and cost too. Re-run the set after every change, and when something fails, debug in order: retrieval, ranking, then generation.",
          },
          {
            level: "Medium",
            q: "MRR versus nDCG: when would you use each?",
            a: "In short: MRR cares about where the first good result is, and nDCG cares about the order of all of them. MRR looks only at the rank of the first relevant result (1/rank, averaged over queries), so it suits tasks where one good hit is enough, such as a single factual lookup. nDCG uses graded relevance and a log discount over the whole top k, so it suits cases where several results matter and some are better than others, like choosing several chunks for a prompt. nDCG is normalised by the ideal ordering, so 1.0 means a perfect ranking. MRR ignores everything after the first hit.",
          },
          {
            level: "Hard",
            q: "Retrieval recall is low. What would you try first?",
            a: "In short: Look at the failed questions to find out why each one failed, then fix the cheapest cause first. First diagnose with labelled failures: for each miss, was the right chunk absent from the index (a chunking or ingestion problem), indexed but ranked below the cut-off, or unreachable because of the wording? Then in rough order of cost: add BM25 and fuse with RRF if exact terms are failing; raise top-k and add a reranker if the chunk is found but ranked low; fix chunk size, overlap and metadata; add query rewriting or multi-query if questions are short or conversational; try a stronger or domain-tuned embedding model last, since it requires re-indexing. Measure recall@k after each change.",
          },
        ]}
      />
    </>
  );
}
