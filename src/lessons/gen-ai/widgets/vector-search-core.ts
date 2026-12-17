// Pure toy data and algorithms for the vector-search lesson (no React, no hooks).
// Everything is deterministic: seeded random numbers only.

export type Pt = [number, number];

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r: () => number): number {
  const u = Math.max(r(), 1e-9);
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const dot2 = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
export const norm2 = (a: Pt) => Math.hypot(a[0], a[1]);
export function cos2(a: Pt, b: Pt): number {
  const n = norm2(a) * norm2(b);
  return n === 0 ? 0 : dot2(a, b) / n;
}
export function unit(a: Pt): Pt {
  const n = norm2(a);
  return n === 0 ? [0, 0] : [a[0] / n, a[1] / n];
}

/* ---------- Figure 1: the semantic map ---------- */

export type Topic = "refunds" | "shipping" | "passwords" | "weather";
export type Sentence = { text: string; topic: Topic; p: Pt };

// Hand-placed 2-D "embeddings" (a real model would output ~768 numbers per sentence).
export const SENTENCES: Sentence[] = [
  { text: "How do I get my money back?", topic: "refunds", p: [-3.6, 2.6] },
  { text: "Refund policy for returned items", topic: "refunds", p: [-2.6, 3.8] },
  { text: "Return an item for a refund", topic: "refunds", p: [-2.2, 2.9] },
  { text: "Money returned to my card", topic: "refunds", p: [-4.1, 2.0] },
  { text: "Where is my package?", topic: "shipping", p: [3.4, 3.6] },
  { text: "Delivery takes 3 to 5 days", topic: "shipping", p: [4.1, 2.4] },
  { text: "Track my order", topic: "shipping", p: [2.5, 2.8] },
  { text: "Free shipping on large orders", topic: "shipping", p: [2.0, 4.0] },
  { text: "Reset my password", topic: "passwords", p: [-3.4, -2.6] },
  { text: "I forgot my login details", topic: "passwords", p: [-2.4, -3.6] },
  { text: "Change my account password", topic: "passwords", p: [-3.7, -3.0] },
  { text: "Will it rain tomorrow?", topic: "weather", p: [3.5, -2.8] },
  { text: "Forecast: sunny and warm", topic: "weather", p: [4.2, -1.8] },
  { text: "Severe weather warning tonight", topic: "weather", p: [2.6, -3.6] },
];

export const TOPIC_COLORS: Record<Topic, string> = {
  refunds: "#2563eb",
  shipping: "#ea580c",
  passwords: "#7c3aed",
  weather: "#059669",
};

export type Preset = { id: string; label: string; text: string; p: Pt };
export const PRESETS: Preset[] = [
  { id: "parcel", label: "Where is my parcel?", text: "Where is my parcel?", p: [2.8, 3.6] },
  { id: "refund", label: "Get a refund", text: "Get a refund", p: [-3.3, 3.3] },
  { id: "signin", label: "I cannot sign in", text: "I cannot sign in", p: [-3.0, -3.6] },
  { id: "storm", label: "Track the storm", text: "Track the storm", p: [3.3, -2.9] },
];

const STOP = new Set(
  "a an the my is i do how to of for it in will be and on can where get was me back".split(" "),
);
export function keywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w));
}
export function sharedWords(a: string, b: string): string[] {
  const kb = new Set(keywords(b));
  return Array.from(new Set(keywords(a))).filter((w) => kb.has(w));
}

export type Hit = { index: number; sim: number; rank: number };
export function rankByCosine(q: Pt, k: number): Hit[] {
  return SENTENCES.map((s, index) => ({ index, sim: cos2(q, s.p) }))
    .sort((a, b) => b.sim - a.sim || a.index - b.index)
    .slice(0, k)
    .map((h, i) => ({ ...h, rank: i + 1 }));
}

/* ---------- Figure 2: cosine vs dot vs Euclidean ---------- */

export const MEASURE_DOCS: { name: string; p: Pt }[] = [
  { name: "A", p: [1.0, 0.6] },
  { name: "B", p: [4.5, 4.2] },
  { name: "C", p: [3.0, 0.4] },
  { name: "D", p: [-1.2, 2.0] },
  { name: "E", p: [0.6, -1.4] },
  { name: "F", p: [5.0, 2.0] },
];
export const MEASURE_QUERY: Pt = [2, 1];

export type Measured = {
  name: string;
  p: Pt;
  cos: number;
  dot: number;
  d: number;
  d2: number;
  twoMinus: number;
};
export function measureAll(q0: Pt, normalize: boolean): { rows: Measured[]; q: Pt } {
  const q = normalize ? unit(q0) : q0;
  const rows = MEASURE_DOCS.map((doc) => {
    const p = normalize ? unit(doc.p) : doc.p;
    const c = cos2(q, p);
    const d = dist(q, p);
    return { name: doc.name, p, cos: c, dot: dot2(q, p), d, d2: d * d, twoMinus: 2 - 2 * c };
  });
  return { rows, q };
}
export function orderBy(rows: Measured[], key: "cos" | "dot" | "d"): string[] {
  const sign = key === "d" ? 1 : -1;
  return [...rows].sort((a, b) => sign * (a[key] - b[key])).map((r) => r.name);
}

/* ---------- Figure 4: IVF (inverted file) ---------- */

export const IVF_K = 6;
export const IVF_TOPK = 10;

export function makeIvfPoints(): Pt[] {
  const r = rng(2024);
  const centers: Pt[] = [
    [2.2, 2.4],
    [5.2, 1.8],
    [8.2, 3.0],
    [2.6, 7.2],
    [5.8, 6.2],
    [8.0, 8.2],
  ];
  const pts: Pt[] = [];
  for (let i = 0; i < 102; i++) {
    const c = centers[i % centers.length];
    const x = Math.min(9.8, Math.max(0.2, c[0] + 1.25 * gauss(r)));
    const y = Math.min(9.8, Math.max(0.2, c[1] + 1.25 * gauss(r)));
    pts.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
  }
  return pts;
}

export function kmeans(pts: Pt[], k: number, iters = 30): { centroids: Pt[]; assign: number[] } {
  // Farthest-first start (deterministic), then Lloyd's loop.
  const centroids: Pt[] = [pts[0]];
  while (centroids.length < k) {
    let best = 0;
    let bestD = -1;
    pts.forEach((p, i) => {
      const dmin = Math.min(...centroids.map((c) => dist(p, c)));
      if (dmin > bestD) {
        bestD = dmin;
        best = i;
      }
    });
    centroids.push(pts[best]);
  }
  let assign = pts.map(() => 0);
  for (let it = 0; it < iters; it++) {
    assign = pts.map((p) => {
      let b = 0;
      for (let c = 1; c < k; c++) if (dist(p, centroids[c]) < dist(p, centroids[b])) b = c;
      return b;
    });
    for (let c = 0; c < k; c++) {
      const mem = pts.filter((_, i) => assign[i] === c);
      if (mem.length) centroids[c] = [mem.reduce((s, p) => s + p[0], 0) / mem.length, mem.reduce((s, p) => s + p[1], 0) / mem.length];
    }
  }
  return { centroids, assign };
}

export type Ivf = { pts: Pt[]; centroids: Pt[]; assign: number[]; lists: number[][] };
export function buildIvf(): Ivf {
  const pts = makeIvfPoints();
  const { centroids, assign } = kmeans(pts, IVF_K);
  const lists: number[][] = centroids.map(() => []);
  assign.forEach((c, i) => lists[c].push(i));
  return { pts, centroids, assign, lists };
}

export function exactTop(pts: Pt[], q: Pt, k: number): number[] {
  return pts
    .map((p, i) => ({ i, d: dist(p, q) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .slice(0, k)
    .map((o) => o.i);
}

export type IvfResult = {
  order: number[]; // centroids, nearest first
  probed: number[];
  examined: number[]; // point indices compared with the query
  found: number[]; // approximate top-k
  exact: number[];
  recall: number;
};
export function ivfSearch(ivf: Ivf, q: Pt, nprobe: number): IvfResult {
  const order = ivf.centroids
    .map((c, i) => ({ i, d: dist(c, q) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map((o) => o.i);
  const probed = order.slice(0, nprobe);
  const examined = probed.flatMap((c) => ivf.lists[c]);
  const found = examined
    .map((i) => ({ i, d: dist(ivf.pts[i], q) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .slice(0, IVF_TOPK)
    .map((o) => o.i);
  const exact = exactTop(ivf.pts, q, IVF_TOPK);
  const hit = found.filter((i) => exact.includes(i)).length;
  return { order, probed, examined, found, exact, recall: hit / IVF_TOPK };
}

export function ivfCurve(ivf: Ivf, nQueries = 80): { nprobe: number; recall: number; work: number }[] {
  const r = rng(77);
  const qs: Pt[] = Array.from({ length: nQueries }, () => [0.4 + 9.2 * r(), 0.4 + 9.2 * r()] as Pt);
  const out = [];
  for (let n = 1; n <= IVF_K; n++) {
    let rec = 0;
    let work = 0;
    for (const q of qs) {
      const res = ivfSearch(ivf, q, n);
      rec += res.recall;
      work += res.examined.length / ivf.pts.length;
    }
    out.push({ nprobe: n, recall: rec / nQueries, work: work / nQueries });
  }
  return out;
}

/* ---------- Figure 5: HNSW (simplified) ---------- */

export const HN = 60;
export const HM = 4; // links per node per layer in this simplified build

export type Hnsw = {
  pts: Pt[];
  level: number[]; // top layer of each node
  top: number; // highest layer index
  adj: Map<number, Set<number>>[]; // adj[layer]
  entry: number;
};

export function buildHnsw(): Hnsw {
  const r = rng(555);
  const pts: Pt[] = Array.from({ length: HN }, () => [0.4 + 9.2 * r(), 0.4 + 9.2 * r()] as Pt);
  const level = pts.map(() => {
    const u = r();
    return u < 1 / 16 ? 2 : u < 1 / 4 ? 1 : 0;
  });
  if (!level.includes(2)) level[level.indexOf(1)] = 2;
  const top = 2;
  const adj: Map<number, Set<number>>[] = [];
  for (let l = 0; l <= top; l++) {
    const nodes = pts.map((_, i) => i).filter((i) => level[i] >= l);
    const m = new Map<number, Set<number>>();
    nodes.forEach((i) => m.set(i, new Set()));
    for (const i of nodes) {
      const near = nodes
        .filter((j) => j !== i)
        .sort((a, b) => dist(pts[i], pts[a]) - dist(pts[i], pts[b]) || a - b)
        .slice(0, HM);
      for (const j of near) {
        m.get(i)!.add(j);
        m.get(j)!.add(i);
      }
    }
    adj.push(m);
  }
  const entry = level.findIndex((v) => v === top);
  return { pts, level, top, adj, entry };
}

export type HStep = {
  kind: "start" | "expand" | "descend" | "done";
  layer: number;
  cur: number;
  newly: number[];
  count: number;
  seen: number[]; // every point whose distance has been computed so far
  path: { layer: number; node: number }[];
  best: number;
  note: string;
};

export type HResult = { steps: HStep[]; answer: number; exact: number; count: number; hit: boolean };

export function hnswSearch(h: Hnsw, q: Pt, ef: number): HResult {
  const dcache = new Map<number, number>();
  const d = (n: number) => {
    let v = dcache.get(n);
    if (v === undefined) {
      v = dist(h.pts[n], q);
      dcache.set(n, v);
    }
    return v;
  };
  const steps: HStep[] = [];
  const path: { layer: number; node: number }[] = [];
  const snap = (kind: HStep["kind"], layer: number, cur: number, newly: number[], best: number, note: string) =>
    steps.push({ kind, layer, cur, newly, count: dcache.size, seen: Array.from(dcache.keys()), path: path.map((p) => ({ ...p })), best, note });

  let eps = [h.entry];
  d(h.entry);
  snap("start", h.top, h.entry, [h.entry], h.entry, `Start at the entry point on layer ${h.top}. One distance computed.`);
  for (let layer = h.top; layer >= 0; layer--) {
    const width = layer === 0 ? ef : 1;
    const visited = new Set(eps);
    const cands = [...eps];
    let results = [...eps].sort((a, b) => d(a) - d(b));
    while (cands.length) {
      cands.sort((a, b) => d(a) - d(b));
      const c = cands.shift()!;
      if (results.length >= width && d(c) > d(results[results.length - 1])) break;
      const newly: number[] = [];
      for (const e of Array.from(h.adj[layer].get(c) ?? [])) {
        if (visited.has(e)) continue;
        visited.add(e);
        const before = dcache.size;
        const de = d(e);
        if (dcache.size > before) newly.push(e);
        if (results.length < width || de < d(results[results.length - 1])) {
          cands.push(e);
          results.push(e);
          results.sort((a, b) => d(a) - d(b));
          if (results.length > width) results = results.slice(0, width);
        }
      }
      path.push({ layer, node: c });
      snap(
        "expand",
        layer,
        c,
        newly,
        results[0],
        newly.length
          ? `Layer ${layer}: look at the neighbours of the current point (${newly.length} new distance${newly.length > 1 ? "s" : ""}). Best so far is the closest one seen.`
          : `Layer ${layer}: all neighbours were already checked.`,
      );
    }
    eps = results.slice(0, layer === 0 ? 1 : 1);
    if (layer > 0) {
      snap("descend", layer - 1, eps[0], [], eps[0], `No neighbour on layer ${layer} is closer. Drop down to layer ${layer - 1}, starting from this point.`);
    }
  }
  const exact = h.pts
    .map((p, i) => ({ i, dd: dist(p, q) }))
    .sort((a, b) => a.dd - b.dd || a.i - b.i)[0].i;
  const answer = eps[0];
  const hit = answer === exact;
  snap(
    "done",
    0,
    answer,
    [],
    answer,
    hit
      ? "Done: the search stopped at the true nearest point."
      : "Done: the search stopped at a local best. A closer point exists, but no path from here reached it.",
  );
  return { steps, answer, exact, count: dcache.size, hit };
}

export function hnswStats(h: Hnsw, ef: number, nQueries = 150): { recall: number; avgCount: number } {
  const r = rng(909);
  let hits = 0;
  let cnt = 0;
  for (let i = 0; i < nQueries; i++) {
    const q: Pt = [0.4 + 9.2 * r(), 0.4 + 9.2 * r()];
    const res = hnswSearch(h, q, ef);
    if (res.hit) hits++;
    cnt += res.count;
  }
  return { recall: hits / nQueries, avgCount: cnt / nQueries };
}

// A query where greedy search (ef = 1) gets stuck but a wider beam (ef = 8) succeeds.
export function findStuckQuery(h: Hnsw): Pt {
  const r = rng(31337);
  for (let i = 0; i < 2000; i++) {
    const q: Pt = [Math.round((0.4 + 9.2 * r()) * 10) / 10, Math.round((0.4 + 9.2 * r()) * 10) / 10];
    if (!hnswSearch(h, q, 1).hit && hnswSearch(h, q, 8).hit) return q;
  }
  return [5, 5];
}
