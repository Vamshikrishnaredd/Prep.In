// The catalogue of tracks and topics shown on the site.
// A topic is live when its lesson is registered in src/lessons/<track>/index.ts.

export type Level = "Basics" | "Core" | "Advanced";

export type Topic = {
  slug: string;
  title: string;
  blurb: string;
  level: Level;
  /** For certification tracks: the official workbook chapter(s) the lesson covers, e.g. "8" or "1–2". */
  chapter?: string;
};

export type TrackGroup = "Coding" | "Math foundations" | "Machine learning" | "Systems" | "Interview edge" | "Aptitude for exams" | "Finance certifications" | "House & Vastu";

export type Track = {
  slug: string;
  title: string;
  /** Short name for tight spaces (nav, breadcrumbs). */
  short: string;
  blurb: string;
  /** Identity color for the track's icon. */
  color: string;
  group: TrackGroup;
  topics: Topic[];
  /** Slug of the topic that is a tool rather than a lesson; the track page gets a button for it. */
  tool?: { slug: string; label: string };
};

/** "Chapter 8", "Chapters 1–2"; short form "Ch 8". */
export function chapterLabel(chapter: string, short = false): string {
  if (short) return `Ch ${chapter}`;
  return `${chapter.includes("–") ? "Chapters" : "Chapter"} ${chapter}`;
}

export const LEVELS: Level[] = ["Basics", "Core", "Advanced"];

/** Slug of the lesson that holds a track's in-site workbook reader, for the tracks that have one. */
export const READER_SLUG = "workbook";

/** Address of the reader opened at a lesson's first workbook chapter, or null when the track has no reader. */
export function workbookHref(track: Track, topic: Topic): string | null {
  if (!topic.chapter || topic.slug === READER_SLUG || !track.topics.some((t) => t.slug === READER_SLUG)) return null;
  const first = parseInt(topic.chapter, 10);
  return Number.isFinite(first) ? `/${track.slug}/${READER_SLUG}#chapter-${first}` : null;
}

export const GROUPS: { name: TrackGroup; blurb: string }[] = [
  { name: "Coding", blurb: "The coding rounds: Python, data structures, algorithms and SQL." },
  { name: "Math foundations", blurb: "The math every model is built on, seen instead of memorized." },
  { name: "Machine learning", blurb: "Classic ML, deep learning and generative AI: from a single neuron to transformers, RAG and agents." },
  { name: "Systems", blurb: "How real systems scale, and how computers and networks work underneath." },
  { name: "Interview edge", blurb: "Brainteasers and estimation questions, solved visually." },
  {
    name: "Aptitude for exams",
    blurb: "Quantitative aptitude and reasoning for government exams (Group 1–4, SSC, banking, railways), with timed practice.",
  },
  {
    name: "Finance certifications",
    blurb: "Securities-market certification exams, taught with live calculators, charts and exam-style drills with negative marking.",
  },
  {
    name: "House & Vastu",
    blurb: "Vastu Shastra for building a house, from the old texts to a plan drawn for your own plot.",
  },
];

export const tracks: Track[] = [
  {
    slug: "python",
    title: "Python for Data Science",
    short: "Python",
    blurb: "How Python really handles objects, functions and memory, plus NumPy and pandas the way interviewers test them.",
    color: "#257de0",
    group: "Coding",
    topics: [
      { slug: "names-and-objects", title: "Names, objects & mutability", blurb: "Why changing b also changed a, and when it doesn't.", level: "Basics" },
      { slug: "data-structures", title: "Lists, dicts & sets under the hood", blurb: "Dynamic arrays, hash tables and the Big-O of everyday operations.", level: "Basics" },
      { slug: "comprehensions-generators", title: "Comprehensions, iterators & generators", blurb: "What yield pauses, and why lazy pipelines save memory.", level: "Core" },
      { slug: "functions-closures-decorators", title: "Scope, closures & decorators", blurb: "LEGB lookup, functions that remember, and functions that wrap functions.", level: "Core" },
      { slug: "oop-dunder-methods", title: "Classes, dunder methods & dataclasses", blurb: "Attribute lookup, inheritance (MRO) and the magic methods behind operators.", level: "Core" },
      { slug: "numpy-broadcasting", title: "NumPy: vectorization & broadcasting", blurb: "Why loops are slow, how shapes stretch, and axis= without guessing.", level: "Core" },
      { slug: "pandas-groupby", title: "Pandas: indexing & split-apply-combine", blurb: "loc vs iloc, boolean masks and what groupby actually does.", level: "Core" },
      { slug: "pandas-merge-reshape", title: "Pandas: merge, pivot & melt", blurb: "Join types, many-to-many blowups, and long vs wide data.", level: "Advanced" },
      { slug: "python-gotchas", title: "Interview gotchas", blurb: "Mutable defaults, late-binding closures, shallow copies and is vs ==.", level: "Advanced" },
      { slug: "concurrency-gil", title: "Threads, processes & the GIL", blurb: "When threads help, when they don't, and what async really does.", level: "Advanced" },
    ],
  },
  {
    slug: "dsa",
    title: "Data Structures & Algorithms",
    short: "DSA",
    blurb: "Every core pattern animated step by step: pointers move, stacks grow, graphs light up.",
    color: "#ec4647",
    group: "Coding",
    topics: [
      { slug: "big-o", title: "Big-O by picture", blurb: "Growth curves you can feel: O(1) to O(2ⁿ) racing on the same input.", level: "Basics" },
      { slug: "arrays-two-pointers", title: "Arrays, strings & two pointers", blurb: "Pairs, palindromes and partitions with two indices walking the array.", level: "Basics" },
      { slug: "hash-maps", title: "Hash maps & sets", blurb: "Two-sum, counting and grouping: trading memory for speed.", level: "Basics" },
      { slug: "stacks-queues", title: "Stacks, queues & monotonic stacks", blurb: "Balanced brackets, next greater element and BFS queues.", level: "Core" },
      { slug: "linked-lists", title: "Linked lists", blurb: "Reversal, fast/slow pointers and cycle detection, pointer by pointer.", level: "Core" },
      { slug: "binary-search", title: "Binary search", blurb: "Halving the search space, boundary conditions, and searching on the answer.", level: "Core" },
      { slug: "sliding-window", title: "Sliding window", blurb: "Fixed and variable windows for subarray and substring problems.", level: "Core" },
      { slug: "sorting", title: "Sorting algorithms", blurb: "Bubble, insertion, merge, quick and heap sort, racing side by side.", level: "Core" },
      { slug: "trees-bst", title: "Trees, traversals & BSTs", blurb: "Pre/in/post-order and level order, and why BST search is O(log n).", level: "Core" },
      { slug: "heaps", title: "Heaps & priority queues", blurb: "Sift up, sift down, and top-k in O(n log k).", level: "Core" },
      { slug: "graphs-bfs-dfs", title: "Graphs: BFS, DFS & topological sort", blurb: "Watch the frontier expand and the call stack dive.", level: "Advanced" },
      { slug: "shortest-paths", title: "Shortest paths: Dijkstra", blurb: "Greedy relaxation with a priority queue, edge by edge.", level: "Advanced" },
      { slug: "recursion-backtracking", title: "Recursion & backtracking", blurb: "The call tree for subsets, permutations and N-queens.", level: "Advanced" },
      { slug: "dynamic-programming", title: "Dynamic programming", blurb: "From exponential recursion to a filled-in table: fib, knapsack, LCS.", level: "Advanced" },
    ],
  },
  {
    slug: "sql",
    title: "SQL for Analytics",
    short: "SQL",
    blurb: "See every clause transform the table: filters, joins, groups and windows, row by row.",
    color: "#008a17",
    group: "Coding",
    topics: [
      { slug: "query-execution-order", title: "How a query runs", blurb: "FROM before SELECT: the logical order behind every query.", level: "Basics" },
      { slug: "filtering-and-nulls", title: "WHERE, NULLs & three-valued logic", blurb: "Why NULL = NULL isn't true, and the NOT IN trap.", level: "Basics" },
      { slug: "joins", title: "JOINs, row by row", blurb: "Inner, left, right, full, cross and self joins, matched visually.", level: "Basics" },
      { slug: "group-by-having", title: "GROUP BY & HAVING", blurb: "Rows fold into groups; WHERE filters rows, HAVING filters groups.", level: "Core" },
      { slug: "subqueries-ctes", title: "Subqueries, CTEs & EXISTS", blurb: "Correlated subqueries, WITH clauses and recursive CTEs.", level: "Core" },
      { slug: "window-functions", title: "Window functions", blurb: "ROW_NUMBER, RANK, LAG and running totals with partitions and frames.", level: "Advanced" },
      { slug: "sql-interview-patterns", title: "Classic SQL interview patterns", blurb: "Top-N per group, retention, funnels, gaps & islands.", level: "Advanced" },
      { slug: "indexes-query-plans", title: "Indexes & query performance", blurb: "B-trees, scans vs seeks, and when an index won't help.", level: "Advanced" },
    ],
  },
  {
    slug: "linear-algebra",
    title: "Linear Algebra",
    short: "Linear algebra",
    blurb: "Vectors and matrices as geometry: drag them and watch space stretch, rotate and collapse.",
    color: "#6a4ce2",
    group: "Math foundations",
    topics: [
      { slug: "vectors-and-dot-product", title: "Vectors, dot product & similarity", blurb: "Length, angle, projection, norms and cosine similarity.", level: "Basics" },
      { slug: "matrices-as-transformations", title: "Matrices as transformations", blurb: "A matrix is where the basis vectors land. Watch the grid move.", level: "Basics" },
      { slug: "matrix-multiplication", title: "Matrix multiplication", blurb: "Row-times-column, composition, and why AB ≠ BA.", level: "Core" },
      { slug: "determinant-inverse-rank", title: "Determinant, inverse & rank", blurb: "Area scaling, undoing a transform, and collapsing dimensions.", level: "Core" },
      { slug: "eigenvalues-eigenvectors", title: "Eigenvalues & eigenvectors", blurb: "The directions a matrix only stretches.", level: "Core" },
      { slug: "projections-least-squares", title: "Projections & least squares", blurb: "Regression as dropping a perpendicular onto the column space.", level: "Advanced" },
      { slug: "svd", title: "Singular value decomposition", blurb: "Every matrix is rotate, stretch, rotate.", level: "Advanced" },
      { slug: "pca", title: "Principal component analysis", blurb: "Find the directions of maximum variance and compress the data.", level: "Advanced" },
    ],
  },
  {
    slug: "calculus",
    title: "Calculus & Optimization",
    short: "Calculus",
    blurb: "Slopes, areas and gradients you can drag, all the way to how models actually learn.",
    color: "#f47230",
    group: "Math foundations",
    topics: [
      { slug: "derivatives", title: "Limits & derivatives", blurb: "A secant line becomes a tangent: the derivative as instant slope.", level: "Basics" },
      { slug: "integrals", title: "Integrals & area", blurb: "Riemann sums converge to the area; the fundamental theorem.", level: "Basics" },
      { slug: "chain-rule", title: "The chain rule", blurb: "Rates multiply through a chain of functions: the root of backprop.", level: "Core" },
      { slug: "partial-derivatives-gradients", title: "Partial derivatives & gradients", blurb: "Contour maps, slopes along each axis, and the steepest direction.", level: "Core" },
      { slug: "gradient-descent", title: "Gradient descent", blurb: "Step downhill; too small crawls, too big explodes.", level: "Core" },
      { slug: "taylor-series", title: "Taylor series", blurb: "Polynomials that hug a function, term by term.", level: "Advanced" },
      { slug: "convexity-hessian", title: "Convexity, Hessians & saddle points", blurb: "Curvature decides whether a minimum is the minimum.", level: "Advanced" },
      { slug: "lagrange-multipliers", title: "Lagrange multipliers", blurb: "Optimizing on a constraint: where the contour kisses the curve.", level: "Advanced" },
    ],
  },
  {
    slug: "probability",
    title: "Probability",
    short: "Probability",
    blurb: "Simulate it, then prove it: counting, Bayes, distributions and the limit theorems.",
    color: "#00b894",
    group: "Math foundations",
    topics: [
      { slug: "counting", title: "Counting: permutations & combinations", blurb: "Ordered vs unordered, with and without replacement.", level: "Basics" },
      { slug: "conditional-probability", title: "Conditional probability & independence", blurb: "Shrinking the sample space, one condition at a time.", level: "Basics" },
      { slug: "random-variables", title: "Random variables, expectation & variance", blurb: "Balance points and spread, plus linearity of expectation.", level: "Basics" },
      { slug: "bayes-theorem", title: "Bayes' theorem", blurb: "Why a 99% accurate test can still be wrong most of the time.", level: "Core" },
      { slug: "discrete-distributions", title: "Discrete distributions", blurb: "Bernoulli, binomial, geometric and Poisson, and how they connect.", level: "Core" },
      { slug: "continuous-distributions", title: "Continuous distributions", blurb: "Uniform, normal, exponential and beta: density vs probability.", level: "Core" },
      { slug: "lln-clt", title: "Law of large numbers & the CLT", blurb: "Why averages settle down, and why they look normal.", level: "Core" },
      { slug: "covariance-correlation", title: "Covariance & correlation", blurb: "How two variables move together, and what correlation misses.", level: "Core" },
      { slug: "markov-chains", title: "Markov chains", blurb: "Memoryless state machines and their long-run behavior.", level: "Advanced" },
    ],
  },
  {
    slug: "statistics",
    title: "Statistics & Experimentation",
    short: "Statistics",
    blurb: "Sampling, testing and A/B experiments, simulated thousands of times so the ideas stick.",
    color: "#2370cd",
    group: "Math foundations",
    topics: [
      { slug: "descriptive-statistics", title: "Center, spread & shape", blurb: "Mean vs median, variance, skew, outliers and box plots.", level: "Basics" },
      { slug: "sampling-standard-error", title: "Sampling & standard error", blurb: "How much a statistic wobbles from sample to sample.", level: "Basics" },
      { slug: "confidence-intervals", title: "Confidence intervals", blurb: "What 95% really promises, shown with 100 repeated studies.", level: "Core" },
      { slug: "hypothesis-testing", title: "Hypothesis tests & p-values", blurb: "Null distributions, test statistics and what a p-value is not.", level: "Core" },
      { slug: "errors-and-power", title: "Type I/II errors & power", blurb: "Two overlapping worlds, alpha, beta and sample size.", level: "Core" },
      { slug: "choosing-a-test", title: "t-test, chi-square, ANOVA: which test?", blurb: "A decision map for the tests interviewers ask about.", level: "Core" },
      { slug: "causality-simpsons", title: "Correlation, causation & Simpson's paradox", blurb: "Confounders, reversed trends and why we randomize.", level: "Core" },
      { slug: "ab-testing", title: "A/B testing end to end", blurb: "Sample size, peeking, novelty effects and guardrail metrics.", level: "Advanced" },
      { slug: "maximum-likelihood", title: "Maximum likelihood estimation", blurb: "Slide the parameter until the data look most probable.", level: "Advanced" },
      { slug: "bootstrap", title: "The bootstrap", blurb: "Resample your sample to estimate uncertainty without formulas.", level: "Advanced" },
      { slug: "bayesian-inference", title: "Bayesian inference", blurb: "Prior times likelihood becomes posterior, updated coin by coin.", level: "Advanced" },
    ],
  },
  {
    slug: "machine-learning",
    title: "Machine Learning",
    short: "ML",
    blurb: "Watch models fit, overfit and generalize: decision boundaries, trees and clusters you can poke.",
    color: "#4f46e5",
    group: "Machine learning",
    topics: [
      { slug: "ml-foundations", title: "The ML workflow", blurb: "Supervised vs unsupervised, train/validation/test, and generalization.", level: "Basics" },
      { slug: "linear-regression", title: "Linear regression", blurb: "Least squares by dragging points, residuals and gradient descent.", level: "Basics" },
      { slug: "knn", title: "k-nearest neighbors", blurb: "Vote of the neighbors; how k reshapes the decision boundary.", level: "Basics" },
      { slug: "logistic-regression", title: "Logistic regression", blurb: "The sigmoid, log loss and a linear decision boundary.", level: "Core" },
      { slug: "bias-variance", title: "Bias–variance & overfitting", blurb: "Too simple, too wiggly, and the sweet spot between.", level: "Core" },
      { slug: "regularization", title: "Regularization: L1, L2 & elastic net", blurb: "Why the L1 diamond makes coefficients exactly zero.", level: "Core" },
      { slug: "cross-validation", title: "Cross-validation & data leakage", blurb: "k-fold rotation, and the ways test data sneaks into training.", level: "Core" },
      { slug: "classification-metrics", title: "Precision, recall, ROC & AUC", blurb: "Slide the threshold and watch every metric trade off.", level: "Core" },
      { slug: "feature-engineering", title: "Feature engineering & scaling", blurb: "Scaling, encoding, interactions and class imbalance.", level: "Core" },
      { slug: "naive-bayes", title: "Naive Bayes", blurb: "Spam filtering with word counts and one bold assumption.", level: "Core" },
      { slug: "decision-trees", title: "Decision trees", blurb: "Greedy splits, Gini vs entropy, and depth as a variance knob.", level: "Core" },
      { slug: "random-forests", title: "Bagging & random forests", blurb: "Many noisy trees vote into a stable model.", level: "Core" },
      { slug: "k-means", title: "k-means clustering", blurb: "Assign, move, repeat: Lloyd's algorithm and the elbow.", level: "Core" },
      { slug: "gradient-boosting", title: "Gradient boosting", blurb: "Each new tree fixes the residuals of the last.", level: "Advanced" },
      { slug: "svm", title: "Support vector machines & kernels", blurb: "Maximum margins, soft margins and the kernel trick.", level: "Advanced" },
      { slug: "clustering-beyond-kmeans", title: "Hierarchical clustering & DBSCAN", blurb: "Dendrograms and density-based clusters of any shape.", level: "Advanced" },
      { slug: "recommender-systems", title: "Recommender systems", blurb: "Collaborative filtering and matrix factorization.", level: "Advanced" },
    ],
  },
  {
    slug: "deep-learning",
    title: "Deep Learning",
    short: "Deep learning",
    blurb: "From one neuron to transformers: forward passes, backprop and attention, animated.",
    color: "#e24d8b",
    group: "Machine learning",
    topics: [
      { slug: "neuron-perceptron", title: "The neuron & perceptron", blurb: "Weights, bias and a line that learns to separate.", level: "Basics" },
      { slug: "activation-functions", title: "Activation functions", blurb: "Sigmoid, tanh, ReLU, GELU and why non-linearity matters.", level: "Basics" },
      { slug: "neural-networks", title: "Neural networks & the forward pass", blurb: "Layers bend space until the classes come apart.", level: "Core" },
      { slug: "loss-functions", title: "Loss functions & softmax", blurb: "MSE, cross-entropy and turning scores into probabilities.", level: "Core" },
      { slug: "backpropagation", title: "Backpropagation", blurb: "Gradients flow backward through the graph, node by node.", level: "Core" },
      { slug: "optimizers", title: "Optimizers: SGD, momentum & Adam", blurb: "Race optimizers on the same loss surface.", level: "Core" },
      { slug: "training-stability", title: "Initialization, vanishing gradients & batch norm", blurb: "Keeping signals alive through deep networks.", level: "Advanced" },
      { slug: "regularization-dl", title: "Dropout, early stopping & weight decay", blurb: "Fighting overfitting in big networks.", level: "Core" },
      { slug: "cnns", title: "Convolutional neural networks", blurb: "Slide a kernel, build feature maps, pool and stride.", level: "Core" },
      { slug: "rnns-lstms", title: "RNNs & LSTMs", blurb: "Memory through time, and gates that decide what to keep.", level: "Advanced" },
      { slug: "attention-by-hand", title: "Attention by hand", blurb: "Work one attention step with tiny numbers: match, softmax, blend.", level: "Core" },
      { slug: "attention-transformers", title: "Attention & transformers", blurb: "Queries, keys and values: every token looks at every other.", level: "Advanced" },
      { slug: "embeddings", title: "Embeddings & word2vec", blurb: "Meaning as geometry: king − man + woman ≈ queen.", level: "Advanced" },
      { slug: "llms-decoding", title: "LLMs: tokens, temperature & sampling", blurb: "Greedy, top-k, top-p and temperature, one token at a time.", level: "Advanced" },
      { slug: "transformer-end-to-end", title: "Inside an LLM, end to end", blurb: "Follow one prompt from tokens to the next word, block by block.", level: "Advanced" },
    ],
  },
  {
    slug: "gen-ai",
    title: "Generative AI & LLMs",
    short: "Gen AI",
    blurb: "Tokens, training, prompting, RAG, fine-tuning, agents and evaluation: how LLM apps really work.",
    color: "#7048e8",
    group: "Machine learning",
    topics: [
      { slug: "tokenization", title: "Tokenization & BPE", blurb: "Watch byte-pair encoding merge text into tokens.", level: "Basics" },
      { slug: "llm-training", title: "How an LLM is trained", blurb: "Pretraining, instruction tuning and learning from preferences.", level: "Basics" },
      { slug: "prompting", title: "Prompting & in-context learning", blurb: "Zero-shot, few-shot, chain of thought and structured output.", level: "Basics" },
      { slug: "vector-search", title: "Embeddings & vector search", blurb: "Cosine similarity, nearest neighbours and HNSW graphs.", level: "Core" },
      { slug: "rag", title: "Retrieval-augmented generation (RAG)", blurb: "Chunk, embed, retrieve, then answer with sources.", level: "Core" },
      { slug: "advanced-rag", title: "Better RAG: hybrid search, reranking & evals", blurb: "BM25 plus vectors, rerankers and measuring retrieval.", level: "Advanced" },
      { slug: "fine-tuning-lora", title: "Fine-tuning, LoRA & quantization", blurb: "When to fine-tune, low-rank updates and memory math.", level: "Core" },
      { slug: "agents-tools", title: "Agents & tool use", blurb: "The tool-calling loop, ReAct traces and guardrails.", level: "Core" },
      { slug: "llm-evaluation", title: "Evaluating LLMs & hallucinations", blurb: "Benchmarks, LLM-as-judge and catching made-up answers.", level: "Advanced" },
      { slug: "llm-serving", title: "Serving LLMs: KV cache, batching & cost", blurb: "Prefill vs decode, cache memory and tokens per second.", level: "Advanced" },
      { slug: "diffusion-models", title: "Diffusion models & multimodal AI", blurb: "Noise in, image out: denoising, guidance and CLIP.", level: "Advanced" },
    ],
  },
  {
    slug: "interpretability",
    title: "Model Interpretability",
    short: "Interpretability",
    blurb: "Open the black box: see why a model said yes or no, which inputs matter, and when an explanation fools you.",
    color: "#9c36b5",
    group: "Machine learning",
    topics: [
      { slug: "why-explain", title: "Why explain a model?", blurb: "The wolf that was really snow, and the kinds of answers to “why?”.", level: "Basics" },
      { slug: "readable-models", title: "Models you can read", blurb: "Points cards, weights, small trees and curves that explain themselves.", level: "Basics" },
      { slug: "feature-importance", title: "Feature importance", blurb: "Shuffle one column and see how much the model suffers.", level: "Core" },
      { slug: "pdp-ice-ale", title: "PDP, ICE & ALE plots", blurb: "How the answer moves when one input changes.", level: "Core" },
      { slug: "lime", title: "LIME: explain one decision", blurb: "Zoom in on one person and draw a simple model around them.", level: "Core" },
      { slug: "shapley-values", title: "Shapley values by hand", blurb: "Split a taxi fare fairly, then split a prediction the same way.", level: "Core" },
      { slug: "shap", title: "SHAP in practice", blurb: "Waterfalls, beeswarms and where the numbers come from.", level: "Core" },
      { slug: "counterfactuals", title: "Counterfactuals & anchors", blurb: "The smallest change that turns a no into a yes.", level: "Core" },
      { slug: "saliency-gradcam", title: "Explaining image models", blurb: "Occlusion, saliency maps, integrated gradients and Grad-CAM.", level: "Advanced" },
      { slug: "inside-llms", title: "Looking inside language models", blurb: "Attention maps, probes, the logit lens and sparse features.", level: "Advanced" },
      { slug: "explanation-traps", title: "When explanations mislead", blurb: "Twin inputs, lucky stories, and how to test an explanation.", level: "Advanced" },
    ],
  },
  {
    slug: "system-design",
    title: "System Design",
    short: "System design",
    blurb: "Load balancers, caches, queues and shards, then full designs: chat, news feed, video, rides and payments.",
    color: "#f2a600",
    group: "Systems",
    topics: [
      { slug: "scaling-basics", title: "Scaling 101", blurb: "Vertical vs horizontal scaling, latency vs throughput, and bottlenecks.", level: "Basics" },
      { slug: "capacity-estimation", title: "Back-of-the-envelope estimation", blurb: "QPS, storage and bandwidth from a few numbers.", level: "Basics" },
      { slug: "load-balancing", title: "Load balancing", blurb: "Round robin, least connections and health checks, live.", level: "Basics" },
      { slug: "api-design", title: "API design", blurb: "Requests, status codes, pages of results and safe retries.", level: "Basics" },
      { slug: "caching", title: "Caching", blurb: "Hit rates, LRU eviction, write strategies and cache stampedes.", level: "Core" },
      { slug: "choosing-a-database", title: "SQL or NoSQL: choosing a database", blurb: "One shop stored two ways, transactions, and which family fits.", level: "Core" },
      { slug: "replication-sharding", title: "Replication & sharding", blurb: "Leaders, followers, replication lag and partitioning data.", level: "Core" },
      { slug: "consistent-hashing", title: "Consistent hashing", blurb: "Add a server and move only a slice of the keys.", level: "Core" },
      { slug: "message-queues", title: "Message queues & pub/sub", blurb: "Decoupling, back-pressure and delivery guarantees.", level: "Core" },
      { slug: "rate-limiting", title: "Rate limiting", blurb: "Token bucket, leaky bucket and sliding windows.", level: "Core" },
      { slug: "login-security", title: "Login & security", blurb: "Passwords, sessions, tokens and the classic attacks, from the defender's side.", level: "Core" },
      { slug: "microservices", title: "One big app or microservices", blurb: "What a split wins, what it costs, and how to undo a half-done job.", level: "Core" },
      { slug: "reliability-monitoring", title: "Handling failures & monitoring", blurb: "Spare copies, careful retries, circuit breakers and error budgets.", level: "Core" },
      { slug: "cap-consistency", title: "CAP theorem & consistency", blurb: "Partitions force a choice; strong vs eventual consistency.", level: "Advanced" },
      { slug: "design-url-shortener", title: "Case study: URL shortener", blurb: "A full design walkthrough from requirements to scaling.", level: "Advanced" },
      { slug: "design-autocomplete", title: "Case study: search autocomplete", blurb: "Suggestions while you type, from a tree of letters to servers.", level: "Advanced" },
      { slug: "design-news-feed", title: "Case study: news feed", blurb: "Copy each post to every follower, or collect them when they look?", level: "Advanced" },
      { slug: "design-chat-app", title: "Case study: chat app", blurb: "Open lines, message order, ticks and phones that are offline.", level: "Advanced" },
      { slug: "design-video-streaming", title: "Case study: video streaming", blurb: "Cut, convert and send films so that the picture rarely stops.", level: "Advanced" },
      { slug: "design-ride-booking", title: "Case study: ride booking", blurb: "Find the nearest car, and never give one car to two riders.", level: "Advanced" },
      { slug: "design-payments", title: "Case study: payments", blurb: "Never charge twice, never lose a rupee.", level: "Advanced" },
      { slug: "ml-system-design", title: "ML system design", blurb: "Feature stores, training pipelines, serving, and monitoring drift.", level: "Advanced" },
    ],
  },
  {
    slug: "os-networking",
    title: "OS & Networking",
    short: "OS & networking",
    blurb: "Processes, memory, scheduling and packets on the wire, made visible.",
    color: "#0e7490",
    group: "Systems",
    topics: [
      { slug: "processes-threads", title: "Processes vs threads", blurb: "Address spaces, shared memory and context switches.", level: "Basics" },
      { slug: "cpu-scheduling", title: "CPU scheduling", blurb: "FCFS, SJF and round robin on a live Gantt chart.", level: "Core" },
      { slug: "virtual-memory", title: "Memory & virtual memory", blurb: "Pages, page tables, TLBs and page replacement.", level: "Core" },
      { slug: "concurrency-deadlocks", title: "Race conditions, locks & deadlocks", blurb: "Interleavings that break, mutexes, and the dining philosophers.", level: "Core" },
      { slug: "tcp-ip", title: "TCP/IP & the handshake", blurb: "Layers, the three-way handshake, and reliable delivery.", level: "Basics" },
      { slug: "http-https", title: "HTTP, HTTPS & TLS", blurb: "Requests, status codes, and how TLS keeps traffic private.", level: "Core" },
      { slug: "what-happens-url", title: "What happens when you type a URL", blurb: "DNS, TCP, TLS, HTTP and rendering, end to end.", level: "Core" },
    ],
  },
  {
    slug: "puzzles",
    title: "Puzzles & Brainteasers",
    short: "Puzzles",
    blurb: "Classic interview puzzles: guess first, then simulate thousands of runs to see the truth.",
    color: "#c96a00",
    group: "Interview edge",
    topics: [
      { slug: "fermi-estimation", title: "Fermi estimation", blurb: "How many piano tuners are in Chicago? A structure for any guess.", level: "Basics" },
      { slug: "monty-hall", title: "The Monty Hall problem", blurb: "Switch or stay? Play it, then run 10,000 games.", level: "Basics" },
      { slug: "birthday-paradox", title: "The birthday paradox", blurb: "Why 23 people are enough for a 50% match.", level: "Basics" },
      { slug: "coin-flip-sequences", title: "Waiting for HH vs HT", blurb: "Same probability per flip, different expected waits.", level: "Core" },
      { slug: "two-eggs", title: "Two eggs, 100 floors", blurb: "Minimize the worst case: why the answer is 14.", level: "Core" },
      { slug: "twenty-five-horses", title: "25 horses, 5 tracks", blurb: "Find the fastest three in seven races.", level: "Core" },
      { slug: "poisoned-wine", title: "Poisoned wine & binary encoding", blurb: "1000 bottles, 10 testers, one day.", level: "Core" },
      { slug: "airplane-seat", title: "The lost boarding pass", blurb: "Why the last passenger gets their seat exactly half the time.", level: "Advanced" },
      { slug: "broken-stick", title: "Breaking a stick into a triangle", blurb: "Geometric probability: the answer is 1/4.", level: "Advanced" },
      { slug: "gamblers-ruin", title: "Gambler's ruin & random walks", blurb: "Fair games, absorbing barriers and expected duration.", level: "Advanced" },
      { slug: "coupon-collector", title: "The coupon collector", blurb: "Why the last few cards take forever: n·Hₙ.", level: "Advanced" },
    ],
  },
  {
    slug: "quantitative-aptitude",
    title: "Quantitative Aptitude",
    short: "Quant",
    blurb: "Arithmetic for Group 1–4, SSC, banking and railway exams: see why each shortcut works, then drill it against the clock.",
    color: "#c2255c",
    group: "Aptitude for exams",
    topics: [
      { slug: "number-system", title: "Number system & divisibility", blurb: "Divisibility rules, remainders and the unit-digit cycles exams love.", level: "Basics" },
      { slug: "hcf-lcm", title: "HCF & LCM", blurb: "Bells that ring together, the largest tile, and Euclid's shortcut.", level: "Basics" },
      { slug: "simplification", title: "Simplification & fast calculation", blurb: "BODMAS, squares, fractions and approximation without a calculator.", level: "Basics" },
      { slug: "percentages", title: "Percentages", blurb: "Fraction equivalents, successive changes and the base trap.", level: "Basics" },
      { slug: "ratio-proportion", title: "Ratio, proportion & partnership", blurb: "Split amounts with blocks, mix ratios, share profits and solve ages.", level: "Basics" },
      { slug: "averages", title: "Averages", blurb: "The balance-point view: replacing, adding and removing members.", level: "Basics" },
      { slug: "profit-loss", title: "Profit, loss & discount", blurb: "Cost, marked and selling price, successive discounts and false weights.", level: "Core" },
      { slug: "interest", title: "Simple & compound interest", blurb: "Straight-line vs exponential growth, the CI–SI difference and doubling time.", level: "Core" },
      { slug: "time-work", title: "Time & work, pipes & cisterns", blurb: "The LCM-units method: who does how much per day, leaks included.", level: "Core" },
      { slug: "speed-distance", title: "Time, speed & distance", blurb: "Relative speed, average speed, trains, and boats in streams.", level: "Core" },
      { slug: "mixtures-alligation", title: "Mixtures & alligation", blurb: "The alligation cross, mean price and repeated replacement.", level: "Core" },
      { slug: "mensuration", title: "Mensuration: area & volume", blurb: "Areas, surfaces and volumes, and what happens when you scale them.", level: "Advanced" },
      { slug: "data-interpretation", title: "Data interpretation", blurb: "Tables, bars, lines and pies: read fast, estimate percentages, avoid traps.", level: "Advanced" },
      { slug: "mixed-practice", title: "Mixed practice: all topics", blurb: "Questions from all 13 lessons in one round, easy to hard, with a score for every topic.", level: "Advanced" },
    ],
  },
  {
    slug: "reasoning",
    title: "Reasoning & Mental Ability",
    short: "Reasoning",
    blurb: "Series, codes, directions, relations, arrangements, syllogisms and puzzles: build the diagram, then beat the timer.",
    color: "#5c940d",
    group: "Aptitude for exams",
    topics: [
      { slug: "number-letter-series", title: "Number & letter series", blurb: "Difference tables, alphabet positions and finding the hidden rule.", level: "Basics" },
      { slug: "analogies-classification", title: "Analogies & odd one out", blurb: "Spot the relationship, then find the pair or word that breaks it.", level: "Basics" },
      { slug: "coding-decoding", title: "Coding–decoding", blurb: "Letter shifts, reversals, number codes and word-to-word codes.", level: "Basics" },
      { slug: "direction-sense", title: "Direction sense", blurb: "Walk the path on a grid, turn left and right, measure the final distance.", level: "Basics" },
      { slug: "blood-relations", title: "Blood relations", blurb: "Build the family tree, decode symbol relations, never guess a gender.", level: "Basics" },
      { slug: "order-ranking", title: "Order & ranking", blurb: "Positions from both ends, total counts and swaps.", level: "Basics" },
      { slug: "seating-arrangement", title: "Seating arrangement", blurb: "Linear and circular rows: place people clue by clue.", level: "Core" },
      { slug: "syllogisms", title: "Syllogisms", blurb: "All, some, no: test conclusions with Venn diagrams, including 'possibility'.", level: "Core" },
      { slug: "venn-diagrams", title: "Venn diagrams & sets", blurb: "Count regions, inclusion–exclusion and picking the right diagram.", level: "Core" },
      { slug: "calendars", title: "Calendars", blurb: "Odd days: find the weekday of any date in your head.", level: "Core" },
      { slug: "clocks", title: "Clocks", blurb: "Angles between the hands, when they meet, and clocks that run fast.", level: "Core" },
      { slug: "logic-puzzles", title: "Logic puzzles: floors, boxes & schedules", blurb: "The elimination grid that cracks any multi-clue puzzle.", level: "Advanced" },
      { slug: "data-sufficiency", title: "Data sufficiency", blurb: "Is statement I enough? II? Both? Learn the five-option logic.", level: "Advanced" },
      { slug: "cubes-dice", title: "Cubes, dice & figure counting", blurb: "Painted cubes, opposite faces from nets, and counting triangles.", level: "Advanced" },
      { slug: "mixed-practice", title: "Mixed practice: all topics", blurb: "Questions from all 14 lessons in one round, easy to hard, with a score for every topic.", level: "Advanced" },
    ],
  },
  {
    slug: "nism-research-analyst",
    title: "NISM Research Analyst (Series XV)",
    short: "NISM RA",
    blurb: "The NISM-Series-XV syllabus made interactive: valuation, financial analysis, technical charts and SEBI rules, with negative-marking drills. Independent study notes, not affiliated with NISM or SEBI.",
    color: "#2f9e44",
    group: "Finance certifications",
    topics: [
      { slug: "ra-profession-markets", chapter: "1–2", title: "The research analyst & the securities market", blurb: "What an RA does, how markets are built, who takes part and how trades settle.", level: "Basics" },
      { slug: "equity-debt-terms", chapter: "3", title: "Equity, debt & commodity terms", blurb: "Market cap, EPS and book value; coupon, yield and the bond price–yield seesaw.", level: "Basics" },
      { slug: "research-approaches", chapter: "4", title: "Approaches to research", blurb: "Top-down vs bottom-up, fundamental vs technical, quant and behavioural investing.", level: "Basics" },
      { slug: "economic-analysis", chapter: "5", title: "Economic analysis", blurb: "GDP, inflation, rates, fiscal and monetary policy, and how they move stocks.", level: "Core" },
      { slug: "industry-analysis", chapter: "6", title: "Industry analysis", blurb: "Five forces, market sizing, life cycles, cyclicality and industry KPIs.", level: "Core" },
      { slug: "company-analysis", chapter: "7", title: "Company analysis: business & governance", blurb: "Business models, moats, SWOT, management quality, governance red flags and ESG.", level: "Core" },
      { slug: "financial-statements", chapter: "8", title: "Reading financial statements", blurb: "Balance sheet, P&L and cash flow: how the three statements fit together.", level: "Core" },
      { slug: "ratio-analysis", chapter: "8", title: "Ratios, DuPont & forecasting", blurb: "Profitability, leverage, liquidity and efficiency ratios; DuPont splits ROE.", level: "Core" },
      { slug: "corporate-actions", chapter: "9", title: "Corporate actions", blurb: "Dividends, rights, bonus, splits, buybacks and mergers: what happens to your shares.", level: "Core" },
      { slug: "dcf-valuation", chapter: "10", title: "Valuation: price, value & DCF", blurb: "Discount future cash flows, build WACC and see how terminal value dominates.", level: "Core" },
      { slug: "relative-valuation", chapter: "10", title: "Relative valuation: multiples & SOTP", blurb: "P/E, PEG, EV/EBITDA, P/B and sum-of-the-parts, with peer tables.", level: "Core" },
      { slug: "commodities-analysis", chapter: "11", title: "Fundamental analysis of commodities", blurb: "Supply–demand, the dollar index, inventories, weather and hedging.", level: "Core" },
      { slug: "risk-return", chapter: "12", title: "Risk & return", blurb: "CAGR, standard deviation, beta, CAPM, Sharpe and the biases that trip investors.", level: "Core" },
      { slug: "research-reports", chapter: "13", title: "Writing a good research report", blurb: "What a strong report contains, and a checklist to test one.", level: "Advanced" },
      { slug: "ra-regulations", chapter: "14", title: "SEBI rules for research analysts", blurb: "RA Regulations, conflicts and disclosures, code of conduct, GSM/ASM and the investor charter.", level: "Advanced" },
      { slug: "technical-charts", chapter: "15", title: "Technical analysis: charts, trends & patterns", blurb: "Candlesticks, Dow theory, support and resistance, trendlines and chart patterns.", level: "Advanced" },
      { slug: "technical-indicators", chapter: "15", title: "Technical indicators", blurb: "Moving averages, MACD, RSI, ADX, OBV and relative strength, computed live.", level: "Advanced" },
      { slug: "mock-exam", chapter: "1–15", title: "Full mock exam", blurb: "100 questions in 2 hours with negative marking, weighted like the syllabus, then a chapter-by-chapter report.", level: "Advanced" },
      { slug: "workbook", title: "Read the workbook", blurb: "Open your own copy of the NISM workbook on this site: jump to a chapter, search it, and carry on where you stopped.", level: "Advanced" },
    ],
  },
  {
    slug: "vastu",
    title: "Vastu for House Plans",
    short: "Vastu",
    blurb: "Vastu Shastra for building a house, taught from the old texts and present-day practice: plots, doors, rooms, stairs and floors. Then a plan maker draws a plan for your own plot and checks it against every rule.",
    color: "#a8551e",
    group: "House & Vastu",
    tool: { slug: "house-plan-maker", label: "Open the plan maker" },
    topics: [
      { slug: "directions-and-elements", title: "Directions, lords and the five elements", blurb: "The eight directions and the centre, who guards each one, and why the north-east stays light and the south-west heavy.", level: "Basics" },
      { slug: "vastu-purusha-mandala", title: "The Vastu Purusha Mandala", blurb: "The 81-square grid behind every rule: 45 deities, the open centre, and how it becomes nine zones.", level: "Basics" },
      { slug: "choosing-a-plot", title: "Choosing a plot", blurb: "Shape, slope, soil tests, roads on each side and the eight kinds of street focus.", level: "Basics" },
      { slug: "main-door-and-gate", title: "Main door and gate", blurb: "The 32 door positions and the exalted halves, and the one spot on each side where they agree.", level: "Basics" },
      { slug: "site-layout", title: "Placing the house on the plot", blurb: "Open space, compound wall, gates, parking and trees: light to the north-east, weight to the south-west.", level: "Core" },
      { slug: "water-and-drainage", title: "Water: borewell, sump, tanks and drains", blurb: "Where water goes below and above the ground, where the septic tank goes, and which way everything drains.", level: "Core" },
      { slug: "room-placement", title: "Rooms by zone", blurb: "Kitchen, pooja, bedrooms, toilets, dining and store: the best zone for each, and where the guides disagree.", level: "Core" },
      { slug: "staircases-and-floors", title: "Staircases and upper floors", blurb: "Stairs inside and outside, step counts, G+1 to G+3, duplex homes, balconies, terraces, stilt and basement.", level: "Core" },
      { slug: "interiors", title: "Inside each room", blurb: "Bed head direction, stove and sink, the pooja shelf, toilet seats, seating, wardrobes and lockers.", level: "Core" },
      { slug: "ayadi-calculation", title: "Ayadi: the sums for house size", blurb: "Aya, Vyaya, Yoni and the rest: test a length and breadth, in hastas or in gajas.", level: "Advanced" },
      { slug: "plans-by-facing", title: "Plans for north, east, south and west facing plots", blurb: "The same house on four plots: what moves, what stays, and why south and west need more care.", level: "Advanced" },
      { slug: "defects-and-remedies", title: "Defects and what can be done", blurb: "The common faults, the fixes that change the building, and an honest look at pyramids, mirrors and yantras.", level: "Advanced" },
      { slug: "construction-sequence", title: "From bhoomi puja to house-warming", blurb: "What is built first and last, where digging starts and where materials are stacked.", level: "Advanced" },
      { slug: "house-plan-maker", title: "House plan maker", blurb: "Enter your plot size and facing: get a drawn plan with rooms, doors, stairs, sump, septic tank and gate, checked against every rule. Choose a different home for each floor, or keep the car inside the ground floor.", level: "Advanced" },
    ],
  },
  {
    slug: "house-construction",
    title: "Building the House, Step by Step",
    short: "Building",
    blurb: "From the empty plot to the house-warming: every stage of building a house on a Vastu plan. What Vastu says, what the engineer's rule book says, and what you can check yourself.",
    color: "#475569",
    group: "House & Vastu",
    topics: [
      { slug: "build-overview", title: "The whole build at a glance", blurb: "Twelve stages from the plan to the house-warming: who does what, which drawing answers which question, and where the five Vastu rites fall.", level: "Basics" },
      { slug: "materials", title: "Cement, steel, sand, bricks and water", blurb: "How to choose, check and store what the house is made of, and what the old texts ask of timber.", level: "Basics" },
      { slug: "concrete-and-steel", title: "Concrete and steel", blurb: "Why concrete needs steel, and the rules for grade, water, cover, laps, curing and taking the supports away.", level: "Basics" },
      { slug: "marking-out", title: "Bhoomi puja and marking out", blurb: "The first rite and the first lines: marking the house square, in the right place and true to the directions.", level: "Core" },
      { slug: "water-and-boundary-first", title: "Water, site yard and compound wall", blurb: "What is set up before the house: borewell and sump, a dry store for cement, the compound wall and the gate.", level: "Core" },
      { slug: "foundation", title: "Digging and the foundation", blurb: "Pits, termite treatment, footings and filling back: how deep, in what order, and what to check before concrete covers the steel.", level: "Core" },
      { slug: "columns-and-plinth", title: "Columns, plinth beam and floor level", blurb: "Raising the first pillar: where columns may stand by Vastu, their steel, the plinth beam and the height of the floor.", level: "Core" },
      { slug: "slab-and-beams", title: "Beams and the roof slab", blurb: "The mould, the steel, the walk before the pour and the curing after it, with beams kept away from beds and the centre.", level: "Core" },
      { slug: "staircase-building", title: "Building the staircase", blurb: "Counting the steps, the clockwise turn, and how a flight is tied, cast and checked.", level: "Core" },
      { slug: "upper-floors-and-terrace", title: "Upper floors, terrace and water tank", blurb: "The same cycle one floor up, then the parapet, waterproofing with a fall, and the tank in the south-west.", level: "Core" },
      { slug: "walls-and-doors", title: "Walls, door frames and windows", blurb: "Brickwork that stays straight and dry, sills and lintels, and the rite and rules of the main door.", level: "Advanced" },
      { slug: "plumbing-and-drainage", title: "Plumbing and drainage", blurb: "Water in and water out: pipes, slopes, traps, tests, the septic tank and rainwater.", level: "Advanced" },
      { slug: "electrical-work", title: "Electrical work", blurb: "Conduits before concrete and plaster, circuits and breakers, earthing, and where the points go.", level: "Advanced" },
      { slug: "finishes", title: "Plaster, floors, woodwork and paint", blurb: "The order of the finishing trades, and the waits that cannot be skipped.", level: "Advanced" },
      { slug: "griha-pravesha", title: "Final checks and griha pravesha", blurb: "When a house is ready, by the old texts and by today's practice, and what the rite of entry contains.", level: "Advanced" },
    ],
  },
];

export function getTrack(slug: string): Track | undefined {
  return tracks.find((t) => t.slug === slug);
}

export function getTopic(track: string, topic: string): Topic | undefined {
  return getTrack(track)?.topics.find((t) => t.slug === topic);
}

/** Topics in learning order: all Basics, then Core, then Advanced (catalog order within a level). */
export function orderedTopics(track: Track): Topic[] {
  return LEVELS.flatMap((level) => track.topics.filter((t) => t.level === level));
}

export const totalTopics = tracks.reduce((n, t) => n + t.topics.length, 0);
