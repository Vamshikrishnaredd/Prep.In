// Shared toy data and maths for the RAG lesson. No real embedding model: a bag of concept words.

export type Dim = { id: string; label: string; words: string[] };

// Each dimension is a "concept"; several words map to the same dimension (a tiny synonym group).
export const DIMS: Dim[] = [
  { id: "refund", label: "refund", words: ["refund", "refunds", "refunded", "return", "returns", "returned", "reimburse", "reimbursed"] },
  { id: "days", label: "days", words: ["days", "day", "within", "window", "working"] },
  { id: "ship", label: "shipping", words: ["shipping", "ship", "ships", "delivery", "deliver", "delivered", "dispatch", "courier", "parcel", "express", "standard"] },
  { id: "warranty", label: "warranty", words: ["warranty", "guarantee", "defect", "defects", "defective", "faulty", "repair", "replace"] },
  { id: "battery", label: "battery", words: ["battery", "batteries"] },
  { id: "password", label: "password", words: ["password", "passwords", "login", "signin", "sign", "forgot", "reset", "account"] },
  { id: "hours", label: "hours", words: ["hours", "open", "opens", "close", "closes", "closed", "store", "stores"] },
  { id: "sunday", label: "sunday", words: ["sunday", "sundays", "holiday", "holidays"] },
  { id: "money", label: "money", words: ["free", "cost", "costs", "fee", "price", "dollars", "paid", "pay"] },
  { id: "time", label: "time", words: ["weeks", "months", "month", "year", "years", "minutes", "long", "length"] },
  { id: "gift", label: "gift card", words: ["gift", "card", "cards", "cash", "expire"] },
  { id: "mail", label: "email", words: ["email", "link", "spam"] },
];

// "Better embeddings" stand-in: the same idea, but the model knows more words for the warranty concept.
export const EXTRA_WORDS: Record<string, string[]> = {
  warranty: ["broke", "broken", "break", "fix", "covered", "gadget"],
};

export function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

function wordMap(better: boolean): Map<string, number> {
  const m = new Map<string, number>();
  DIMS.forEach((d, i) => {
    for (const w of d.words) m.set(w, i);
    if (better) for (const w of EXTRA_WORDS[d.id] ?? []) m.set(w, i);
  });
  return m;
}
const BASE_MAP = wordMap(false);
const BETTER_MAP = wordMap(true);

/** Which dimension (concept) a word belongs to, or undefined if the toy embedding does not know the word. */
export function dimOf(word: string, better = false): number | undefined {
  return (better ? BETTER_MAP : BASE_MAP).get(word.toLowerCase());
}

export function rawCounts(text: string, better = false): number[] {
  const m = better ? BETTER_MAP : BASE_MAP;
  const v = new Array<number>(DIMS.length).fill(0);
  for (const w of tokenize(text)) {
    const i = m.get(w);
    if (i !== undefined) v[i] += 1;
  }
  return v;
}

export function l2(v: number[]): number {
  return Math.sqrt(v.reduce((s, x) => s + x * x, 0));
}

/** Embedding = word counts per concept, scaled to length 1 (all-zero stays all-zero). */
export function embed(text: string, better = false): number[] {
  const v = rawCounts(text, better);
  const n = l2(v);
  return n === 0 ? v : v.map((x) => x / n);
}

export function cosine(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s; // both are already length 1 (or all zero)
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}
/** Rough rule of thumb: English text is about 1.3 tokens per word. An estimate, not a real tokenizer. */
export function tokenEstimate(text: string): number {
  return Math.round(wordCount(text) * 1.3);
}

// ---------- The tiny knowledge base (a fictional shop, "Brightcart") ----------

export type Chunk = { id: number; doc: string; year: number; text: string };

export const DOC_TITLES = [
  { doc: "Refund policy", year: 2025 },
  { doc: "Refund policy", year: 2023 },
  { doc: "Shipping", year: 2025 },
  { doc: "Warranty", year: 2025 },
  { doc: "Password reset", year: 2025 },
  { doc: "Store hours", year: 2025 },
  { doc: "Gift cards", year: 2025 },
];

export const ALL_CHUNKS: Chunk[] = [
  { id: 1, doc: "Refund policy", year: 2025, text: "Refund policy (2025). You can return most items within 14 days of delivery for a full refund." },
  { id: 2, doc: "Refund policy", year: 2025, text: "Refunds go back to your original payment method within 5 working days of us receiving the item. Sale items can only be returned for store credit." },
  { id: 3, doc: "Refund policy", year: 2023, text: "Refund policy (2023). You can return any item within 30 days for a full refund." },
  { id: 4, doc: "Refund policy", year: 2023, text: "Refunds go back to the original payment method within 10 working days. Sale items cannot be returned." },
  { id: 5, doc: "Shipping", year: 2025, text: "Standard delivery takes 3 to 5 working days. Express delivery takes 1 to 2 working days and costs 7 dollars." },
  { id: 6, doc: "Shipping", year: 2025, text: "Orders over 50 dollars ship free. We dispatch orders from our warehouse every weekday before 4 pm." },
  { id: 7, doc: "Warranty", year: 2025, text: "Every electronic product has a 2 year warranty against defects. If an item is faulty, we repair or replace it for free." },
  { id: 8, doc: "Warranty", year: 2025, text: "The warranty does not cover damage from drops or water. Keep your receipt as proof of purchase." },
  { id: 9, doc: "Password reset", year: 2025, text: "Forgot your password? Choose Sign in, then Forgot password, and enter your account email." },
  { id: 10, doc: "Password reset", year: 2025, text: "We send a reset link that works for 30 minutes. If no email arrives, check your spam folder." },
  { id: 11, doc: "Store hours", year: 2025, text: "Our stores open at 9 am and close at 8 pm Monday to Saturday." },
  { id: 12, doc: "Store hours", year: 2025, text: "On Sunday stores open at 11 am and close at 5 pm. On public holidays stores are closed." },
  { id: 13, doc: "Gift cards", year: 2025, text: "Gift cards never expire and can be used online or in any store. A gift card cannot be exchanged for cash." },
];

/** The index used in Figures 1 and 3: only current (2025) pages. */
export const CURRENT_CHUNKS: Chunk[] = ALL_CHUNKS.filter((c) => c.year === 2025);

export type Question = { id: string; text: string; relevant: number[]; note: string };

export const QUESTIONS: Question[] = [
  { id: "return", text: "How many days do I have to return an item, and when is the refund paid?", relevant: [1, 2], note: "needs 2 chunks" },
  { id: "delivery", text: "What does express delivery cost, and when is shipping free?", relevant: [5, 6], note: "needs 2 chunks" },
  { id: "password", text: "I forgot my password, how do I reset it?", relevant: [9, 10], note: "needs 2 chunks" },
  { id: "sunday", text: "When do stores open on Sunday?", relevant: [12], note: "needs 1 chunk" },
];

export type Hit = { chunk: Chunk; score: number };

export function rank(question: string, chunks: Chunk[], better = false): Hit[] {
  const q = embed(question, better);
  return chunks
    .map((chunk) => ({ chunk, score: cosine(q, embed(chunk.text, better)) }))
    .sort((a, b) => b.score - a.score || a.chunk.id - b.chunk.id);
}

export const RULE =
  "Answer only from the sources below. Cite them like [1]. If the sources do not contain the answer, say you don't know.";

export function buildPrompt(question: string, hits: Hit[]): string {
  const src = hits.map((h, i) => `[${i + 1}] (${h.chunk.doc}, ${h.chunk.year}) ${h.chunk.text}`).join("\n");
  return `SYSTEM: ${RULE}\n\n--- SOURCES ---\n${src || "(none)"}\n--- END SOURCES ---\n\nQUESTION: ${question}\nANSWER:`;
}

// ---------- Figure 2: one longer document for the chunking lab ----------

export const LONG_DOC =
  "Laptop care guide. This guide explains how to look after your new laptop and what to do if something goes wrong. Charge the laptop fully before first use, and use the charger from the box. Keep the vents clear and never use the laptop on a soft bed or sofa, because it blocks the air flow. Clean the screen with a soft dry cloth and do not spray liquid on the keyboard. Carry the laptop in a padded bag and never leave it in a hot car. The laptop itself comes with a 3 year warranty against defects, and the battery warranty is 12 months only, because batteries wear out with use. Both warranties start on the day your order is delivered. If the laptop is faulty during the warranty, we repair or replace it for free. Damage from drops or water is not covered, so please use a case. To start a repair, sign in to your account and choose the item from your orders. Print the prepaid label, pack the laptop in its original box and hand it to our courier. We aim to send it back within 10 working days. Our stores can also clean the fans and refresh the thermal paste for a small fee once a year. Accessories such as mice and bags have their own shorter warranty of 6 months. Gift cards cannot be used to pay for repairs. Shipping to our repair centre is free, but a return shipping label must be printed from your account. Delivery of the repaired laptop is usually by standard delivery. If you are unhappy with a repair, contact our support team and we will look at it again. Software updates fix bugs and keep your files safe, so install them when asked. Back up your files every week to an external drive. Thank you for choosing Brightcart.";

export const LONG_QUESTION = "How long is the battery warranty?";
export const FACT_TEXT = "the battery warranty is 12 months only";

export const LONG_WORDS: string[] = LONG_DOC.split(/\s+/).filter(Boolean);

/** Word range [start, end) of the key fact inside LONG_WORDS. */
export function factRange(): [number, number] {
  const fw = FACT_TEXT.split(" ");
  for (let i = 0; i + fw.length <= LONG_WORDS.length; i++) {
    const ok = fw.every((w, j) => LONG_WORDS[i + j].toLowerCase().replace(/[^a-z0-9]/g, "") === w);
    if (ok) return [i, i + fw.length];
  }
  return [0, 0];
}

export type WChunk = { index: number; start: number; end: number; text: string; score: number; fact: "whole" | "part" | "none" };

export function chunkWords(size: number, overlap: number): WChunk[] {
  const [f0, f1] = factRange();
  const step = Math.max(1, size - overlap);
  const q = embed(LONG_QUESTION);
  const out: WChunk[] = [];
  for (let s = 0, i = 0; s < LONG_WORDS.length; s += step, i++) {
    const e = Math.min(LONG_WORDS.length, s + size);
    const text = LONG_WORDS.slice(s, e).join(" ");
    const whole = s <= f0 && e >= f1;
    const part = !whole && s < f1 && e > f0;
    out.push({ index: i, start: s, end: e, text, score: cosine(q, embed(text)), fact: whole ? "whole" : part ? "part" : "none" });
    if (e >= LONG_WORDS.length) break;
  }
  return out;
}

// ---------- Scripted (illustrative) answers: no model runs; text is written from the chunks ----------

export const ANSWER_PARTS: Record<string, { chunk: number; text: string }[]> = {
  return: [
    { chunk: 1, text: "You can return most items within 14 days of delivery for a full refund" },
    { chunk: 2, text: "Refunds go back to your original payment method within 5 working days of us receiving the item" },
  ],
  delivery: [
    { chunk: 5, text: "Express delivery costs 7 dollars" },
    { chunk: 6, text: "Orders over 50 dollars ship free" },
  ],
  password: [
    { chunk: 9, text: "Choose Sign in, then Forgot password, and enter your account email" },
    { chunk: 10, text: "We then send a reset link that works for 30 minutes" },
  ],
  sunday: [{ chunk: 12, text: "On Sunday, stores open at 11 am and close at 5 pm" }],
};

export const NO_ANSWER = "I don't know. The sources I was given do not answer this question.";

/** Builds the scripted answer from whichever needed chunks are actually in the prompt. */
export function scriptedAnswer(qid: string, hits: Hit[]): { text: string; missing: number } {
  const parts = ANSWER_PARTS[qid] ?? [];
  const used: string[] = [];
  for (const p of parts) {
    const n = hits.findIndex((h) => h.chunk.id === p.chunk);
    if (n >= 0) used.push(`${p.text} [${n + 1}].`);
  }
  return { text: used.length ? used.join(" ") : NO_ANSWER, missing: parts.length - used.length };
}
