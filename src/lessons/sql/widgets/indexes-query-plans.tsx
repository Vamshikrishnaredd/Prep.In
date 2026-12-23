"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";

const nf = (n: number) => Math.round(n).toLocaleString("en-US");
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/* ------------------------------------------------------------------ */
/* Figure 1: full scan vs B+tree lookup                                 */
/* ------------------------------------------------------------------ */

type TNode = { id: string; level: number; keys: number[]; kids: TNode[]; x: number; w: number; y: number };

const KEY_W = 28;
const LEAF_GAP = 10;

function buildTree(): { root: TNode; levels: number; width: number } {
  const keys: number[] = [];
  for (let k = 10; k <= 300; k += 10) keys.push(k);
  let uid = 0;
  const minKey = (n: TNode): number => (n.level === 0 ? n.keys[0] : minKey(n.kids[0]));
  let level: TNode[] = [];
  for (let i = 0; i < keys.length; i += 3) {
    const ks = keys.slice(i, i + 3);
    level.push({ id: `n${uid++}`, level: 0, keys: ks, kids: [], x: 0, w: ks.length * KEY_W + 10, y: 0 });
  }
  let lv = 0;
  while (level.length > 1) {
    lv++;
    const next: TNode[] = [];
    for (let i = 0; i < level.length; i += 4) {
      const kids = level.slice(i, i + 4);
      const ks = kids.slice(1).map(minKey);
      next.push({ id: `n${uid++}`, level: lv, keys: ks, kids, x: 0, w: Math.max(1, ks.length) * KEY_W + 10, y: 0 });
    }
    level = next;
  }
  const root = level[0];
  // layout: leaves left to right, parents centred over their children
  let cursor = 0;
  const place = (n: TNode) => {
    if (n.kids.length === 0) {
      n.x = cursor + n.w / 2;
      cursor += n.w + LEAF_GAP;
    } else {
      n.kids.forEach(place);
      n.x = (n.kids[0].x + n.kids[n.kids.length - 1].x) / 2;
    }
    n.y = 24 + (lv - n.level) * 78;
  };
  place(root);
  return { root, levels: lv + 1, width: cursor - LEAF_GAP };
}

const TREE = buildTree();
const TREE_W = TREE.width + 2;

function searchPath(key: number): { nodes: TNode[]; found: boolean } {
  const nodes: TNode[] = [];
  let n = TREE.root;
  for (;;) {
    nodes.push(n);
    if (n.kids.length === 0) break;
    const idx = n.keys.filter((k) => k <= key).length;
    n = n.kids[idx];
  }
  return { nodes, found: n.keys.includes(key) };
}

function TreeSvg({ lit, key0, showHeap }: { lit: number; key0: number; showHeap: boolean }) {
  const path = useMemo(() => searchPath(key0), [key0]);
  const litIds = new Set(path.nodes.slice(0, lit).map((n) => n.id));
  const edges: { a: TNode; b: TNode; on: boolean }[] = [];
  const walk = (n: TNode) => {
    n.kids.forEach((k) => {
      edges.push({ a: n, b: k, on: litIds.has(n.id) && litIds.has(k.id) });
      walk(k);
    });
  };
  walk(TREE.root);
  const leaves: TNode[] = [];
  const collect = (n: TNode) => (n.kids.length === 0 ? leaves.push(n) : n.kids.forEach(collect));
  collect(TREE.root);
  const all: TNode[] = [];
  const collectAll = (n: TNode) => {
    all.push(n);
    n.kids.forEach(collectAll);
  };
  collectAll(TREE.root);
  const H = 24 + (TREE.levels - 1) * 78 + 70;
  const leafNode = path.nodes[path.nodes.length - 1];
  const leafLit = litIds.has(leafNode.id);
  return (
    <div className="min-w-0 overflow-x-auto">
      <svg viewBox={`-1 0 ${TREE_W} ${H}`} className="w-full max-sm:min-w-[52rem]" role="img" aria-label="B+tree with 30 keys; the lookup path from root to leaf is highlighted">
        {edges.map((e, i) => (
          <line
            key={i}
            x1={r3(e.a.x)}
            y1={e.a.y + 30}
            x2={r3(e.b.x)}
            y2={e.b.y}
            stroke={e.on ? C.orange : C.grid}
            strokeWidth={e.on ? 3 : 1.5}
          />
        ))}
        {leaves.slice(0, -1).map((l, i) => (
          <line key={`ch${i}`} x1={r3(l.x + l.w / 2)} y1={l.y + 15} x2={r3(leaves[i + 1].x - leaves[i + 1].w / 2)} y2={l.y + 15} stroke={C.faint} strokeWidth={1.5} strokeDasharray="3 2" />
        ))}
        {all.map((n) => {
          const on = litIds.has(n.id);
          return (
            <g key={n.id}>
              <rect x={r3(n.x - n.w / 2)} y={n.y} width={n.w} height={30} rx={6} fill={on ? mix(C.orange, "#ffffff", 0.78) : "#ffffff"} stroke={on ? C.orange : C.faint} strokeWidth={on ? 2.5 : 1.2} />
              {n.keys.map((k, i) => {
                const hit = n.kids.length === 0 && on && k === key0;
                return (
                  <text key={i} x={r3(n.x - n.w / 2 + 5 + KEY_W * i + KEY_W / 2)} y={n.y + 20} textAnchor="middle" fontSize={13} fontWeight={hit ? 700 : 500} fill={hit ? C.green : C.text}>
                    {k}
                  </text>
                );
              })}
              {n.level === TREE.levels - 1 && <text x={r3(n.x + n.w / 2 + 6)} y={n.y + 20} fontSize={11} fill={C.muted}>root</text>}
            </g>
          );
        })}
        {showHeap && (
          <g>
            <line x1={r3(leafNode.x)} y1={leafNode.y + 30} x2={r3(leafNode.x)} y2={leafNode.y + 52} stroke={path.found && leafLit ? C.green : C.faint} strokeWidth={2} strokeDasharray="4 3" />
            <rect x={r3(leafNode.x - 46)} y={leafNode.y + 52} width={92} height={22} rx={5} fill={path.found && leafLit ? mix(C.green, "#ffffff", 0.78) : "#ffffff"} stroke={path.found && leafLit ? C.green : C.faint} />
            <text x={r3(leafNode.x)} y={leafNode.y + 67} textAnchor="middle" fontSize={11} fill={C.text}>{path.found ? "heap page" : "no such key"}</text>
          </g>
        )}
      </svg>
    </div>
  );
}

const FANOUT = 250;
const ROWS_PER_PAGE = 100;
const SCAN_SECONDS = 3;

export function ScanVsTree() {
  const [key, setKey] = useState(120);
  const [exp, setExp] = useState(6);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);

  const rows = Math.pow(10, exp);
  const pages = Math.ceil(rows / ROWS_PER_PAGE);
  const height = Math.max(2, Math.ceil(Math.log(rows) / Math.log(FANOUT)));
  const path = useMemo(() => searchPath(key), [key]);
  const present = path.found;
  const scanTarget = present ? Math.max(1, Math.ceil((key / 300) * pages)) : pages;
  const scanEnd = (scanTarget / pages) * SCAN_SECONDS;
  const scanRead = Math.min(scanTarget, Math.floor((t / SCAN_SECONDS) * pages));
  const idxPages = height + (present ? 1 : 0);
  const treeLit = Math.min(TREE.levels, Math.floor(t / 0.2));
  const heapShown = t >= 0.2 * (TREE.levels + 1) && present;
  const idxRead = Math.min(idxPages, treeLit + (heapShown ? 1 : 0));
  const idxDone = t >= 0.2 * (TREE.levels + 1);
  const scanDone = t >= scanEnd && t > 0;

  useAnimationFrame(running, (_dt, elapsed) => {
    const end = Math.max(scanEnd, 1) + 0.3;
    if (elapsed >= end) {
      setT(end);
      setRunning(false);
    } else setT(elapsed);
  });

  const reset = () => {
    setT(0);
    setRunning(false);
  };
  const cells = 100;
  const filled = Math.ceil((scanRead / pages) * cells);
  const targetCell = Math.min(cells - 1, Math.floor((scanTarget / pages) * cells));

  return (
    <Figure
      title="Full table scan vs B+tree lookup"
      tag="simulated"
      caption="Pages are counted, not timed: the table holds 100 rows per page and the index has a fanout of about 250 keys per node. The drawn tree is a 30-key miniature of the same idea."
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider label="Key to look up (WHERE id = ?)" value={key} onChange={(v) => { setKey(v); reset(); }} min={1} max={320} step={1} hint="Multiples of 10 exist in the index; anything else is a miss." />
            <Slider label="Table size" value={exp} onChange={(v) => { setExp(v); reset(); }} min={3} max={9} step={1} format={(v) => `${nf(Math.pow(10, v))} rows`} />
          </ControlGrid>
          <div className="flex gap-2">
            <Button
              onClick={() => {
                setT(0);
                setRunning(true);
              }}
              disabled={running}
            >
              Run lookup
            </Button>
            <Button variant="ghost" onClick={reset}>Reset</Button>
          </div>
        </>
      }
    >
      <Readouts cols={4}>
        <Readout label="Seq scan, pages read" value={nf(scanRead)} sub={`of ${nf(pages)}`} color={C.red} />
        <Readout label="Index lookup, pages read" value={nf(idxRead)} sub={`≈ height ${height}${present ? " + 1 heap" : ""}`} color={C.green} />
        <Readout label="Index height at this size" value={String(height)} sub={`ceil(log${FANOUT}(${nf(rows)}))`} />
        <Readout label="Final ratio" value={scanDone && idxDone ? `${nf(scanTarget / idxPages)}×` : "…"} sub="scan pages ÷ index pages" />
      </Readouts>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="rounded-lg border p-3" style={{ borderColor: C.grid }}>
          <div className="mb-2 text-sm font-semibold" style={{ color: C.text }}>Sequential scan of the heap</div>
          <div className="grid gap-[2px]" style={{ gridTemplateColumns: "repeat(20, minmax(0, 1fr))" }}>
            {Array.from({ length: cells }, (_, i) => {
              const on = i < filled;
              const hit = scanDone && present && i === targetCell;
              return <div key={i} className="aspect-square rounded-[2px]" style={{ backgroundColor: hit ? C.green : on ? C.red : C.grid }} />;
            })}
          </div>
          <div className="mt-2 text-xs" style={{ color: C.muted }}>
            Each square is {nf(pages / cells)} pages. {present ? `The row is about ${Math.round((key / 300) * 100)}% of the way through the heap, so the scan stops there.` : "The key does not exist, so the scan has to read every page to be sure."}
          </div>
        </div>
        <div className="rounded-lg border p-3" style={{ borderColor: C.grid }}>
          <div className="mb-1 text-sm font-semibold" style={{ color: C.text }}>
            B+tree descent: root → internal → leaf{present ? " → heap" : ""}
          </div>
          <TreeSvg lit={treeLit} key0={key} showHeap={heapShown || (treeLit >= TREE.levels && present)} />
          <div className="text-xs" style={{ color: C.muted }}>
            {path.found ? `Key ${key} found in the leaf.` : `Key ${key} is not in the leaf the search lands on, so the lookup ends there: a miss costs only ${height} pages.`} Dashed links join the leaves, which is what makes range scans cheap.
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: composite index and the leftmost-prefix rule              */
/* ------------------------------------------------------------------ */

type Entry = { l: string; f: string };
const ENTRIES: Entry[] = [
  ["Adams", "Ann"], ["Adams", "Zoe"], ["Brown", "Bob"], ["Brown", "Cara"], ["Brown", "Dan"], ["Clark", "Eve"],
  ["Davis", "Bob"], ["Evans", "Fay"], ["Lee", "Bob"], ["Nguyen", "Amy"], ["Smith", "Ann"], ["Smith", "Bob"],
  ["Smith", "Cal"], ["Smith", "Dee"], ["Smith", "Eli"], ["Smith", "Zed"], ["Young", "Bob"],
].map(([l, f]) => ({ l, f }));

type Kind = "seek" | "range" | "scan" | "no" | "skip";
const KIND: Record<Kind, { label: string; color: string }> = {
  seek: { label: "Index seek", color: C.green },
  range: { label: "Range seek, then filter", color: C.yellow },
  scan: { label: "Index scan (no seek)", color: C.orange },
  no: { label: "Can't use the index", color: C.red },
  skip: { label: "Seek possible, planner declines", color: C.violet },
};

type Q = { id: string; sql: string; kind: Kind; why: string; match: (e: Entry) => boolean; touched: (e: Entry) => boolean };
const all = () => true;
const QUERIES: Q[] = [
  { id: "q1", sql: "last_name = 'Brown' AND first_name = 'Bob'", kind: "seek", why: "Equality on both columns in index order: the descent lands on exactly one entry.", match: (e) => e.l === "Brown" && e.f === "Bob", touched: (e) => e.l === "Brown" && e.f === "Bob" },
  { id: "q2", sql: "last_name = 'Brown'", kind: "seek", why: "A leftmost prefix. All Browns sit next to each other, so it seeks to the first and reads until the name changes.", match: (e) => e.l === "Brown", touched: (e) => e.l === "Brown" },
  { id: "q3", sql: "last_name LIKE 'Br%'", kind: "seek", why: "A trailing wildcard is a range ('Br' to 'Bs'), so it is still a seek. (In PostgreSQL this needs C collation or a text_pattern_ops index.)", match: (e) => e.l.startsWith("Br"), touched: (e) => e.l.startsWith("Br") },
  { id: "q4", sql: "last_name > 'B' AND first_name = 'Bob'", kind: "range", why: "Once the first column is a range, the second is no longer sorted within it. The seek covers the range, and first_name is checked entry by entry.", match: (e) => e.l > "B" && e.f === "Bob", touched: (e) => e.l > "B" },
  { id: "q5", sql: "first_name = 'Bob'", kind: "scan", why: "Skips the leftmost column. Bobs are scattered through the index, so there is nothing to seek to. At best the whole index is scanned (worth it only if it covers the query). Some engines have skip scan, which helps only when the first column has few distinct values.", match: (e) => e.f === "Bob", touched: all },
  { id: "q6", sql: "last_name LIKE '%own'", kind: "no", why: "A leading wildcard destroys the sort order: matches could be anywhere. Use trigram or full-text indexes for this.", match: (e) => e.l.endsWith("own"), touched: all },
  { id: "q7", sql: "LOWER(last_name) = 'brown'", kind: "no", why: "The index stores last_name, not LOWER(last_name). A function on the column hides it from the planner. Fix: an expression index on LOWER(last_name), or store a normalised column.", match: (e) => e.l.toLowerCase() === "brown", touched: all },
  { id: "q8", sql: "last_name = 'Brown' OR first_name = 'Bob'", kind: "no", why: "One B-tree can't serve two independent conditions. Alternatives: a second index on first_name so the planner can OR bitmaps together, or rewrite as UNION.", match: (e) => e.l === "Brown" || e.f === "Bob", touched: all },
  { id: "q9", sql: "last_name = 'Smith'", kind: "skip", why: "Perfectly seekable, but Smith is about a third of the rows. Bouncing from index to heap for that many rows costs more than one sequential pass, so the planner picks a Seq Scan. Low selectivity beats a good index.", match: (e) => e.l === "Smith", touched: (e) => e.l === "Smith" },
];

export function CompositeIndex() {
  const [qi, setQi] = useState(1);
  const q = QUERIES[qi];
  const kind = KIND[q.kind];
  const touched = ENTRIES.filter(q.touched).length;
  const matched = ENTRIES.filter(q.match).length;
  return (
    <Figure
      title="One composite index: which WHERE clauses can use it?"
      tag="interactive"
      caption="The index is CREATE INDEX ON people (last_name, first_name). Entries are stored sorted by last_name, then first_name, like a phone book."
      controls={
        <div className="grid gap-1.5 sm:grid-cols-2">
          {QUERIES.map((x, i) => {
            const on = i === qi;
            return (
              <button
                key={x.id}
                type="button"
                onClick={() => setQi(i)}
                className="rounded-md border px-2.5 py-1.5 text-left font-mono text-xs transition-colors"
                style={{ borderColor: on ? KIND[x.kind].color : C.grid, backgroundColor: on ? mix(KIND[x.kind].color, "#ffffff", 0.85) : "#ffffff", color: C.text }}
              >
                WHERE {x.sql}
              </button>
            );
          })}
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="rounded-lg border p-2 text-sm" style={{ borderColor: C.grid }}>
          <div className="grid grid-cols-[1fr_1fr_auto] gap-x-3 px-2 pb-1 text-xs font-semibold" style={{ color: C.muted }}>
            <span>last_name</span><span>first_name</span><span>row</span>
          </div>
          {ENTRIES.map((e, i) => {
            const isMatch = q.match(e);
            const isTouched = q.touched(e);
            const bg = isMatch ? mix(kind.color, "#ffffff", 0.7) : isTouched ? mix(C.yellow, "#ffffff", 0.82) : "transparent";
            return (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-x-3 rounded px-2 py-[3px] font-mono text-xs" style={{ backgroundColor: bg, color: isTouched ? C.text : C.faint, fontWeight: isMatch ? 700 : 400 }}>
                <span>{e.l}</span><span>{e.f}</span><span>#{i + 1}</span>
              </div>
            );
          })}
          <div className="mt-2 flex flex-wrap gap-3 px-2 text-xs" style={{ color: C.muted }}>
            <span><span className="inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ backgroundColor: mix(kind.color, "#ffffff", 0.7) }} /> returned</span>
            <span><span className="inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ backgroundColor: mix(C.yellow, "#ffffff", 0.82) }} /> read then discarded</span>
            <span>grey: never touched</span>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <div className="rounded-lg border p-3" style={{ borderColor: kind.color, backgroundColor: mix(kind.color, "#ffffff", 0.9) }}>
            <div className="text-sm font-bold" style={{ color: C.text }}>{kind.label}</div>
            <div className="mt-1 text-sm leading-relaxed" style={{ color: C.text }}>{q.why}</div>
          </div>
          <Readouts cols={3}>
            <Readout label="Entries read" value={`${touched} / ${ENTRIES.length}`} color={kind.color} />
            <Readout label="Rows returned" value={String(matched)} />
            <Readout label="Wasted reads" value={String(touched - matched)} sub="read, then thrown away" />
          </Readouts>
          <div className="text-xs leading-relaxed" style={{ color: C.muted }}>
            Rule of thumb: equality columns first, then at most one range column. A column after a range column can only filter, never navigate.
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: EXPLAIN plan for a join + filter                           */
/* ------------------------------------------------------------------ */

type Plan = { op: string; detail: string; cond?: string; rows: number; startup: number; total: number; loops?: number; kids: Plan[] };

const SEQ_PAGE = 1;
const RAND_PAGE = 4;
const CPU_TUPLE = 0.01;
const CPU_OP = 0.0025;
const CUST_ROWS = 50_000;
const CUST_PAGES = 500;
const ORD_ROWS = 1_000_000;
const ORD_PAGES = 10_000;
const NZ = 50;
const NZ_ORDERS = 1000;

function makePlan(idxJoin: boolean, idxFilter: boolean): Plan {
  const cust: Plan = idxFilter
    ? { op: "Index Scan", detail: "using customers_country_idx on customers c", cond: "Index Cond: (country = 'NZ')", rows: NZ, startup: 0.43, total: 3 * RAND_PAGE + NZ * RAND_PAGE + NZ * CPU_TUPLE, kids: [] }
    : { op: "Seq Scan", detail: "on customers c", cond: "Filter: (country = 'NZ')", rows: NZ, startup: 0, total: CUST_PAGES * SEQ_PAGE + CUST_ROWS * CPU_TUPLE + CUST_ROWS * CPU_OP, kids: [] };
  if (idxJoin) {
    const perLoop = RAND_PAGE + 20 * RAND_PAGE + 20 * CPU_TUPLE;
    const inner: Plan = { op: "Index Scan", detail: "using orders_customer_id_idx on orders o", cond: "Index Cond: (customer_id = c.id)", rows: 20, startup: 0.43, total: perLoop, loops: NZ, kids: [] };
    return { op: "Nested Loop", detail: "", rows: NZ_ORDERS, startup: cust.startup + inner.startup, total: cust.total + NZ * perLoop + NZ_ORDERS * CPU_TUPLE, kids: [cust, inner] };
  }
  const ord: Plan = { op: "Seq Scan", detail: "on orders o", rows: ORD_ROWS, startup: 0, total: ORD_PAGES * SEQ_PAGE + ORD_ROWS * CPU_TUPLE, kids: [] };
  const hash: Plan = { op: "Hash", detail: "", rows: NZ, startup: cust.total + NZ * CPU_TUPLE, total: cust.total + NZ * CPU_TUPLE, kids: [cust] };
  return { op: "Hash Join", detail: "", cond: "Hash Cond: (o.customer_id = c.id)", rows: NZ_ORDERS, startup: hash.total, total: hash.total + ord.total + ORD_ROWS * CPU_OP + NZ_ORDERS * CPU_TUPLE, kids: [ord, hash] };
}

function planText(p: Plan, depth = 0): string[] {
  const pad = depth === 0 ? "" : `${"      ".repeat(depth - 1)}  ->  `;
  const head = `${pad}${p.op}${p.detail ? ` ${p.detail}` : ""}  (cost=${p.startup.toFixed(2)}..${p.total.toFixed(2)} rows=${p.rows}${p.loops ? ` loops=${p.loops}` : ""})`;
  const indent = " ".repeat(depth === 0 ? 2 : depth * 6 + 4);
  const out = [head];
  if (p.cond) out.push(`${indent}${p.cond}`);
  p.kids.forEach((k) => out.push(...planText(k, depth + 1)));
  return out;
}

const OP_COLOR: Record<string, string> = {
  "Seq Scan": C.red,
  "Index Scan": C.green,
  "Hash Join": C.blue,
  "Nested Loop": C.violet,
  Hash: C.aqua,
};

function PlanNode({ p, base, max }: { p: Plan; base: Plan | undefined; max: number }) {
  const color = OP_COLOR[p.op] ?? C.muted;
  const changed = !base || base.op !== p.op;
  return (
    <div>
      <div className="rounded-lg border p-2.5" style={{ borderColor: changed ? color : C.grid, backgroundColor: changed ? mix(color, "#ffffff", 0.9) : "#ffffff" }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-sm font-bold" style={{ color }}>
            {p.op} <span className="font-normal" style={{ color: C.text }}>{p.detail}</span>
          </div>
          <div className="font-mono text-xs" style={{ color: C.muted }}>
            rows={nf(p.rows)}{p.loops ? ` × ${p.loops} loops` : ""} · cost {p.startup.toFixed(1)}..{nf(p.total)}
          </div>
        </div>
        {p.cond && <div className="mt-0.5 font-mono text-xs" style={{ color: C.muted }}>{p.cond}</div>}
        <div className="mt-1.5 h-1.5 rounded-full" style={{ backgroundColor: C.grid }}>
          <div className="h-1.5 rounded-full" style={{ width: `${Math.max(0.5, (Math.min(p.total * (p.loops ?? 1), max) / max) * 100).toFixed(2)}%`, backgroundColor: color }} />
        </div>
      </div>
      {p.kids.length > 0 && (
        <div className="ml-4 mt-2 flex flex-col gap-2 border-l-2 pl-3" style={{ borderColor: C.grid }}>
          {p.kids.map((k, i) => (
            <PlanNode key={i} p={k} base={base?.kids[i]} max={max} />
          ))}
        </div>
      )}
    </div>
  );
}

type PlanChoice = "none" | "join" | "filter" | "both";
const PLAN_NOTE: Record<PlanChoice, string> = {
  none: "Nothing to seek with. The planner hashes the 50 NZ customers, then streams all 1,000,000 orders past the hash table. The orders Seq Scan is almost the whole bill.",
  join: "An index on the join key flips the plan. For each of the 50 NZ customers the planner does one index probe into orders, so it touches about 1,000 rows instead of 1,000,000.",
  filter: "The filter index makes the small customers side cheaper, but customers was never the expensive part. The cost is still dominated by scanning orders: optimise the node that dominates the plan.",
  both: "Cheapest plan: find the 50 NZ customers by index, then probe orders by customer_id for each. Join-key indexes on the big table pay off only when the other side is small after filtering.",
};

export function ExplainPlan() {
  const [choice, setChoice] = useState<PlanChoice>("none");
  const baseline = useMemo(() => makePlan(false, false), []);
  const plan = useMemo(() => makePlan(choice === "join" || choice === "both", choice === "filter" || choice === "both"), [choice]);
  const text = useMemo(() => planText(plan).join("\n"), [plan]);
  return (
    <Figure
      title="Reading an EXPLAIN plan: the same query, different indexes"
      tag="illustrative, PostgreSQL-style"
      caption="Costs come from a simplified PostgreSQL-style model (seq page 1.0, random page 4.0, cpu tuple 0.01) applied to made-up table statistics. Real plans differ, so always run EXPLAIN on your own data."
      controls={
        <Segmented<PlanChoice>
          label="Indexes available"
          value={choice}
          onChange={setChoice}
          options={[
            { value: "none", label: "None (just the PKs)" },
            { value: "join", label: "orders(customer_id)" },
            { value: "filter", label: "customers(country)" },
            { value: "both", label: "Both" },
          ]}
        />
      }
    >
      <pre className="mb-3 overflow-x-auto rounded-lg border p-2.5 font-mono text-xs leading-relaxed" style={{ borderColor: C.grid, color: C.text }}>
{`SELECT c.name, o.total
FROM customers c JOIN orders o ON o.customer_id = c.id
WHERE c.country = 'NZ';   -- customers: 50,000 rows, orders: 1,000,000 rows`}
      </pre>
      <Readouts cols={4}>
        <Readout label="Estimated total cost" value={nf(plan.total)} sub="arbitrary cost units" color={C.blue} />
        <Readout label="vs. no index" value={plan.total >= baseline.total * 0.999 ? "1×" : `${(baseline.total / plan.total).toFixed(1)}× cheaper`} color={plan.total < baseline.total * 0.5 ? C.green : C.muted} />
        <Readout label="Join strategy" value={plan.op} />
        <Readout label="Estimated rows out" value={nf(plan.rows)} />
      </Readouts>
      <div className="mt-3">
        <PlanNode p={plan} base={choice === "none" ? undefined : baseline} max={baseline.total} />
      </div>
      <div className="mt-3 rounded-lg border p-3 text-sm leading-relaxed" style={{ borderColor: C.grid, color: C.text }}>
        {PLAN_NOTE[choice]}
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs" style={{ color: C.muted }}>Show as EXPLAIN text</summary>
        <pre className="mt-1 overflow-x-auto rounded-lg border p-2.5 font-mono text-xs leading-relaxed" style={{ borderColor: C.grid, color: C.text }}>{text}</pre>
      </details>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: write cost of indexes                                      */
/* ------------------------------------------------------------------ */

type Op = "insert" | "update-hot" | "update-idx" | "delete";
const OPS: Record<Op, { label: string; heap: number; perIndex: number; deferred: number; note: string }> = {
  insert: { label: "INSERT", heap: 1, perIndex: 1, deferred: 0, note: "A new heap tuple, plus a new entry in every index. Each entry may split a leaf page." },
  "update-hot": { label: "UPDATE (no indexed column changed)", heap: 1, perIndex: 0, deferred: 0, note: "PostgreSQL can do a heap-only (HOT) update when the new row version fits on the same page: no index is touched." },
  "update-idx": { label: "UPDATE (an indexed column changed)", heap: 1, perIndex: 1, deferred: 0, note: "The new row version needs a new entry in every index, since the physical location changed. This is why wide index sets slow down updates." },
  delete: { label: "DELETE", heap: 1, perIndex: 0, deferred: 1, note: "The heap tuple is only marked dead now. Every index still holds a dead entry until VACUUM cleans it up later, so the cost is deferred, not avoided." },
};

export function WriteCost() {
  const [k, setK] = useState(3);
  const [op, setOp] = useState<Op>("insert");
  const o = OPS[op];
  const now = o.heap + o.perIndex * k;
  const later = o.deferred * k;
  const maxBars = 1 + 8;
  return (
    <Figure
      title="The price of every index: write amplification"
      tag="simulated"
      caption="Counts of page modifications per single-row operation (WAL and buffer details ignored). Reads get faster with indexes; writes only get slower."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Number of indexes on the table" value={k} onChange={setK} min={0} max={8} step={1} />
          <Segmented<Op>
            label="Operation"
            value={op}
            onChange={setOp}
            options={[
              { value: "insert", label: "INSERT" },
              { value: "update-hot", label: "UPDATE (HOT)" },
              { value: "update-idx", label: "UPDATE (indexed col)" },
              { value: "delete", label: "DELETE" },
            ]}
          />
        </ControlGrid>
      }
    >
      <div className="mb-3 text-sm" style={{ color: C.text }}>{o.label}: {o.note}</div>
      <div className="flex flex-col gap-1.5">
        {Array.from({ length: 9 }, (_, n) => {
          const heap = o.heap;
          const idx = o.perIndex * n;
          const def = o.deferred * n;
          const sel = n === k;
          const w = (v: number) => `${((v / maxBars) * 100).toFixed(2)}%`;
          return (
            <div key={n} className="flex items-center gap-2 text-xs" style={{ color: sel ? C.text : C.muted, fontWeight: sel ? 700 : 400 }}>
              <div className="w-20 shrink-0 text-right">{n} {n === 1 ? "index" : "indexes"}</div>
              <div className="flex h-5 flex-1 items-center rounded" style={{ backgroundColor: sel ? mix(C.blue, "#ffffff", 0.9) : "transparent" }}>
                <div className="h-4" style={{ width: w(heap), backgroundColor: C.blue, opacity: sel ? 1 : 0.55 }} title="heap page" />
                <div className="h-4" style={{ width: w(idx), backgroundColor: C.orange, opacity: sel ? 1 : 0.55 }} title="index pages" />
                <div className="h-4" style={{ width: w(def), backgroundColor: C.faint, opacity: sel ? 1 : 0.55 }} title="deferred to VACUUM" />
              </div>
              <div className="w-10 shrink-0">{heap + idx + def}</div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs" style={{ color: C.muted }}>
        <span><span className="inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ backgroundColor: C.blue }} /> heap</span>
        <span><span className="inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ backgroundColor: C.orange }} /> index pages now</span>
        <span><span className="inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ backgroundColor: C.faint }} /> index cleanup deferred to VACUUM</span>
      </div>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Pages touched now" value={String(now)} sub={o.perIndex > 0 ? `${now}× the no-index cost of 1` : "indexes add nothing right now"} color={C.orange} />
          <Readout label="Deferred cleanup" value={String(later)} sub="index entries for VACUUM" />
          <Readout label="Bulk load of 1M rows" value={`${nf(1_000_000 * (o.heap + o.perIndex * k + o.deferred * k))} pages`} sub="touched in total (this op repeated)" />
        </Readouts>
      </div>
    </Figure>
  );
}
