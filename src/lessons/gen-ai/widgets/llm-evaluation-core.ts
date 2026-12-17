// Toy data and pure maths for the LLM-evaluation lesson. Nothing here comes from a real model run.

/** Unbiased pass@k: 1 - C(n-c, k) / C(n, k), computed as a product so large n never overflows. */
export function passAtK(n: number, c: number, k: number): number {
  if (n - c < k) return 1;
  let ratio = 1;
  for (let i = 0; i < k; i++) ratio *= (n - c - i) / (n - i);
  return 1 - ratio;
}

/** Naive plug-in estimate: treat c/n as the true per-sample success rate. */
export function naivePassAtK(n: number, c: number, k: number): number {
  return 1 - Math.pow(1 - c / n, k);
}

// ---------- LLM-as-judge (scripted verdicts) ----------
export type Side = "A" | "B";
export type JudgeItem = {
  id: number;
  q: string;
  truth: Side; // which answer a careful human preferred
  lenA: number; // words
  lenB: number;
  abVerdict: Side; // winner when A is shown first
  baVerdict: Side; // winner when B is shown first
};

export const JUDGE_ITEMS: JudgeItem[] = [
  { id: 1, q: "Explain a hash map", truth: "A", lenA: 40, lenB: 38, abVerdict: "A", baVerdict: "A" },
  { id: 2, q: "Summarise a refund policy", truth: "B", lenA: 35, lenB: 42, abVerdict: "A", baVerdict: "B" },
  { id: 3, q: "Fix an off-by-one bug", truth: "A", lenA: 50, lenB: 48, abVerdict: "A", baVerdict: "B" },
  { id: 4, q: "Translate a greeting", truth: "B", lenA: 30, lenB: 33, abVerdict: "B", baVerdict: "B" },
  { id: 5, q: "What is a prime number?", truth: "A", lenA: 25, lenB: 90, abVerdict: "B", baVerdict: "B" },
  { id: 6, q: "Tips for a job interview", truth: "B", lenA: 70, lenB: 30, abVerdict: "A", baVerdict: "B" },
  { id: 7, q: "Define overfitting", truth: "A", lenA: 45, lenB: 44, abVerdict: "A", baVerdict: "B" },
  { id: 8, q: "Convert Celsius to Kelvin", truth: "A", lenA: 55, lenB: 20, abVerdict: "A", baVerdict: "A" },
];

export type JudgeMode = "ab" | "ba" | "both";

/** Winner under a mode; null means "no consistent winner" (only in both-orders mode). */
export function judgeWinner(it: JudgeItem, mode: JudgeMode): Side | null {
  if (mode === "ab") return it.abVerdict;
  if (mode === "ba") return it.baVerdict;
  return it.abVerdict === it.baVerdict ? it.abVerdict : null;
}

export function judgeStats(items: JudgeItem[], mode: JudgeMode) {
  const decided = items.filter((it) => judgeWinner(it, mode) !== null);
  const correct = decided.filter((it) => judgeWinner(it, mode) === it.truth).length;
  const consistent = items.filter((it) => it.abVerdict === it.baVerdict).length;
  // How often the judge picked whichever answer was shown first (over both orders: 2 verdicts per item).
  const firstSlot =
    items.filter((it) => it.abVerdict === "A").length + items.filter((it) => it.baVerdict === "B").length;
  // Verdicts that chose the longer answer, over both orders.
  const longer = (it: JudgeItem): Side => (it.lenA >= it.lenB ? "A" : "B");
  let pickedLonger = 0;
  for (const it of items) {
    if (it.abVerdict === longer(it)) pickedLonger++;
    if (it.baVerdict === longer(it)) pickedLonger++;
  }
  // Items where the longer answer was NOT the better one and was at least 1.5x longer.
  const trap = items.filter((it) => Math.max(it.lenA, it.lenB) >= 1.5 * Math.min(it.lenA, it.lenB) && longer(it) !== it.truth);
  let trapPickedLonger = 0;
  for (const it of trap) {
    if (it.abVerdict === longer(it)) trapPickedLonger++;
    if (it.baVerdict === longer(it)) trapPickedLonger++;
  }
  return {
    decided: decided.length,
    correct,
    consistent,
    firstSlot,
    verdicts: items.length * 2,
    pickedLonger,
    trapItems: trap.length,
    trapPickedLonger,
    trapVerdicts: trap.length * 2,
  };
}

// ---------- Cohen's kappa ----------
export function kappaStats(a: boolean[], b: boolean[]) {
  const n = a.length;
  let both = 0;
  let neither = 0;
  let aOnly = 0;
  let bOnly = 0;
  for (let i = 0; i < n; i++) {
    if (a[i] && b[i]) both++;
    else if (!a[i] && !b[i]) neither++;
    else if (a[i]) aOnly++;
    else bOnly++;
  }
  const aGood = both + aOnly;
  const bGood = both + bOnly;
  const po = (both + neither) / n;
  const pe = (aGood * bGood + (n - aGood) * (n - bGood)) / (n * n);
  const kappa = pe === 1 ? 1 : (po - pe) / (1 - pe);
  return { n, both, neither, aOnly, bOnly, aGood, bGood, po, pe, kappa };
}

const fromCounts = (n: number, both: number, aOnly: number, bOnly: number) => {
  const a: boolean[] = [];
  const b: boolean[] = [];
  for (let i = 0; i < n; i++) {
    if (i < both) { a.push(true); b.push(true); }
    else if (i < both + aOnly) { a.push(true); b.push(false); }
    else if (i < both + aOnly + bOnly) { a.push(false); b.push(true); }
    else { a.push(false); b.push(false); }
  }
  return { a, b };
};

// Skewed: 15 both good, 1 both bad, A-only good 2, B-only good 3 -> 80% agreement.
export const KAPPA_PRESETS = {
  skewed: fromCounts(20, 15, 2, 3),
  // Balanced: 8 both good, 8 both bad, 2 + 2 disagreements -> 80% agreement.
  balanced: (() => {
    const a: boolean[] = [];
    const b: boolean[] = [];
    const add = (x: boolean, y: boolean, times: number) => { for (let i = 0; i < times; i++) { a.push(x); b.push(y); } };
    add(true, true, 4); add(true, false, 2); add(false, true, 2); add(true, true, 4); add(false, false, 8);
    return { a, b };
  })(),
  perfect: (() => fromCounts(20, 12, 0, 0))(),
};

// ---------- Grounding checker (scripted labels) ----------
export type ClaimLabel = "supported" | "contradicted" | "missing";
export const SOURCE_SENTENCES = [
  "The Aurora-7 laptop was released in March 2023.",
  "It has a 14-inch display and 16 GB of memory.",
  "Battery life is rated at 10 hours.",
  "It ships with a one-year warranty.",
];
export type Claim = { text: string; label: ClaimLabel; evidence: number | null };
export const ANSWERS: { id: string; name: string; claims: Claim[] }[] = [
  {
    id: "faithful",
    name: "Answer 1",
    claims: [
      { text: "The Aurora-7 came out in March 2023.", label: "supported", evidence: 0 },
      { text: "It has a 14-inch screen.", label: "supported", evidence: 1 },
      { text: "Its battery is rated at 10 hours.", label: "supported", evidence: 2 },
    ],
  },
  {
    id: "messy",
    name: "Answer 2",
    claims: [
      { text: "The Aurora-7 came out in March 2023.", label: "supported", evidence: 0 },
      { text: "It has 32 GB of memory.", label: "contradicted", evidence: 1 },
      { text: "Its battery is rated at 10 hours.", label: "supported", evidence: 2 },
      { text: "It comes with a two-year warranty.", label: "contradicted", evidence: 3 },
      { text: "It has a backlit keyboard.", label: "missing", evidence: null },
      { text: "Students love it.", label: "missing", evidence: null },
    ],
  },
  {
    id: "padded",
    name: "Answer 3",
    claims: [
      { text: "It has a 14-inch screen.", label: "supported", evidence: 1 },
      { text: "It has 16 GB of memory.", label: "supported", evidence: 1 },
      { text: "It was a bestseller in 2023.", label: "missing", evidence: null },
      { text: "It weighs 1.2 kg.", label: "missing", evidence: null },
    ],
  },
];
export const NEXT_LABEL: Record<ClaimLabel, ClaimLabel> = { supported: "contradicted", contradicted: "missing", missing: "supported" };

export function groundedness(labels: ClaimLabel[]) {
  const total = labels.length;
  const supported = labels.filter((l) => l === "supported").length;
  const contradicted = labels.filter((l) => l === "contradicted").length;
  const missing = labels.filter((l) => l === "missing").length;
  return { total, supported, contradicted, missing, score: total === 0 ? 0 : supported / total };
}

// ---------- Self-consistency (scripted samples) ----------
export type SCItem = { q: string; samples: string[]; truth: string };
export const SC_ITEMS: SCItem[] = [
  { q: "Capital of Australia?", samples: ["Canberra", "Canberra", "Canberra", "Canberra", "Canberra"], truth: "Canberra" },
  { q: "Boiling point of water at sea level (C)?", samples: ["100", "100", "100", "100", "100"], truth: "100" },
  { q: "Year the Aurora-7 launched?", samples: ["2023", "2023", "2023", "2022", "2023"], truth: "2023" },
  { q: "Who founded Acme Corp?", samples: ["Rao", "Mehta", "Rao", "Iyer", "Khan"], truth: "Rao" },
  { q: "Battery life of the Aurora-7 (h)?", samples: ["10", "12", "8", "15", "10"], truth: "9" },
  { q: "Population of Zorbia (millions)?", samples: ["4", "6", "4", "9", "7"], truth: "5" },
  { q: "Largest planet in the Solar System?", samples: ["Saturn", "Saturn", "Saturn", "Jupiter", "Saturn"], truth: "Jupiter" },
];
export function scSummary(it: SCItem) {
  const counts = new Map<string, number>();
  for (const s of it.samples) counts.set(s, (counts.get(s) ?? 0) + 1);
  let best = it.samples[0];
  let bestN = 0;
  for (const [k, v] of counts) {
    if (v > bestN) { best = k; bestN = v; }
  }
  return { modal: best, agreement: bestN / it.samples.length, correct: best === it.truth };
}
