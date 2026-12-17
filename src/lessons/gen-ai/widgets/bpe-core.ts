// Pure toy byte-pair-encoding helpers shared by the tokenization lesson and its figures (no hooks, no "use client").

export const END = "</w>";
export const CORPUS: { word: string; count: number }[] = [
  { word: "low", count: 5 },
  { word: "lower", count: 2 },
  { word: "newest", count: 6 },
  { word: "widest", count: 3 },
];

export type Word = { symbols: string[]; count: number };
export type PairRow = { a: string; b: string; n: number };

export function initialWords(): Word[] {
  return CORPUS.map((c) => ({ symbols: [...c.word.split(""), END], count: c.count }));
}

/** Pair counts, sorted by count (high first); ties by first symbol, then second symbol (alphabetical). */
export function pairCounts(words: Word[]): PairRow[] {
  const m = new Map<string, PairRow>();
  for (const w of words) {
    for (let i = 0; i + 1 < w.symbols.length; i++) {
      const a = w.symbols[i];
      const b = w.symbols[i + 1];
      const key = a + "\u0001" + b;
      const row = m.get(key);
      if (row) row.n += w.count;
      else m.set(key, { a, b, n: w.count });
    }
  }
  return [...m.values()].sort((p, q) => q.n - p.n || (p.a < q.a ? -1 : p.a > q.a ? 1 : p.b < q.b ? -1 : p.b > q.b ? 1 : 0));
}

export function mergeSymbols(symbols: string[], a: string, b: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < symbols.length) {
    if (i + 1 < symbols.length && symbols[i] === a && symbols[i + 1] === b) {
      out.push(a + b);
      i += 2;
    } else {
      out.push(symbols[i]);
      i += 1;
    }
  }
  return out;
}

export type Frame = { words: Word[]; pairs: PairRow[]; merges: PairRow[] };

/** frames[k] = state after k merges; pairs = counts on that state; merges = the k merges so far. */
export function train(): Frame[] {
  let words = initialWords();
  const merges: PairRow[] = [];
  const frames: Frame[] = [];
  for (;;) {
    const pairs = pairCounts(words);
    frames.push({ words, pairs, merges: [...merges] });
    if (pairs.length === 0) break;
    const best = pairs[0];
    merges.push(best);
    words = words.map((w) => ({ symbols: mergeSymbols(w.symbols, best.a, best.b), count: w.count }));
  }
  return frames;
}

export const FRAMES: Frame[] = train();
export const MERGES: PairRow[] = FRAMES[FRAMES.length - 1].merges;

// Vocabulary used for encoding new text: specials, then alphabet, then the learned merges.
export const SPECIALS = ["<pad>", "<unk>", "<bos>", "<eos>"];
export const ALPHABET = [END, ..."abcdefghijklmnopqrstuvwxyz0123456789.,?!'".split("")];
export const VOCAB: string[] = [...SPECIALS, ...ALPHABET, ...MERGES.map((m) => m.a + m.b)];
export const ID: Record<string, number> = Object.fromEntries(VOCAB.map((t, i) => [t, i]));
const ALPHA_SET = new Set(ALPHABET);

export function encodeWord(piece: string): string[] {
  let symbols = [...piece].map((ch) => (ALPHA_SET.has(ch) ? ch : "<unk>"));
  symbols.push(END);
  for (const m of MERGES) symbols = mergeSymbols(symbols, m.a, m.b);
  return symbols;
}

export function pieces(text: string): string[] {
  return text.toLowerCase().match(/[a-z]+|[0-9]+|[^\sa-z0-9]/g) ?? [];
}

export function encodeText(text: string): string[] {
  return pieces(text).flatMap(encodeWord);
}

export function wordCount(text: string): number {
  return text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
}

/** Average tokens per corpus word if only the first k merges were learned (end marker counts as a token). */
export function avgTokensAt(k: number): number {
  const f = FRAMES[Math.min(k, FRAMES.length - 1)];
  const total = f.words.reduce((s, w) => s + w.symbols.length * w.count, 0);
  const n = f.words.reduce((s, w) => s + w.count, 0);
  return total / n;
}

/** Stable colour index for a token string. */
export function colorIndex(tok: string): number {
  let h = 0;
  for (let i = 0; i < tok.length; i++) h = (h * 31 + tok.charCodeAt(i)) >>> 0;
  return h % 8;
}
