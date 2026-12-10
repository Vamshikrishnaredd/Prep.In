"use client";

import { Fragment, useId, useMemo, useState, type ReactNode } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useInterval, useStepper } from "@/components/viz/stepper";
import { DragPoint } from "@/components/viz/drag";
import { Plot } from "@/components/viz/plot";
import { C, seq, textOn } from "@/components/viz/colors";
import { mulberry32, newSeed, shuffle } from "@/lib/rng";
import { BALL_COLORS, BALL_NAMES, Ball, comb, factorial, fmtInt, gcd, perm, sub } from "./_shared-a";

// ------------------------------------------------------------------
// Enumeration helpers
// ------------------------------------------------------------------

/** All selections of k items from n (as index arrays), in lexicographic order. */
function enumerate(order: boolean, repl: boolean, n: number, k: number, cap = Infinity): number[][] {
  const out: number[][] = [];
  const cur: number[] = [];
  const rec = (start: number) => {
    if (out.length >= cap) return;
    if (cur.length === k) {
      out.push(cur.slice());
      return;
    }
    for (let i = order ? 0 : start; i < n; i++) {
      if (!repl && cur.includes(i)) continue;
      cur.push(i);
      rec(repl ? i : i + 1);
      cur.pop();
    }
  };
  rec(0);
  return out;
}

const names = (xs: readonly number[]) => xs.map((i) => BALL_NAMES[i]).join("");

// ------------------------------------------------------------------
// 1. Ordered arrangements collapse into sets (divide by k!).
// ------------------------------------------------------------------

type ArrCard = { key: string; seq: number[]; set: string; combo: number; rank: number; idx: number };

function buildCards(n: number, k: number): { cards: ArrCard[]; sets: number[][] } {
  const perms = enumerate(true, false, n, k);
  const sets = enumerate(false, false, n, k);
  const comboOf = new Map(sets.map((s, i) => [s.join(","), i] as const));
  const seen = new Map<string, number>();
  const cards = perms.map((p, idx) => {
    const set = p
      .slice()
      .sort((a, b) => a - b)
      .join(",");
    const rank = seen.get(set) ?? 0;
    seen.set(set, rank + 1);
    return { key: p.join(","), seq: p, set, combo: comboOf.get(set) ?? 0, rank, idx };
  });
  return { cards, sets };
}

const ROW_H = 34;
const EASE = "cubic-bezier(.2,.8,.2,1)";

export function ArrangementCollapse() {
  const [n, setN] = useState(5);
  const [k, setK] = useState(3);
  const [picked, setPicked] = useState<string | null>(null);
  const st = useStepper(3, { interval: 1800 });
  const { cards, sets } = useMemo(() => buildCards(n, k), [n, k]);
  const P = perm(n, k);
  const kf = factorial(k);
  const nC = comb(n, k);
  const stage = st.i;
  const cols = sets.length;
  const rows = stage === 2 ? 1 : kf;

  function choose(nextN: number, nextK: number) {
    setN(nextN);
    setK(Math.min(nextK, nextN));
    setPicked(null);
    st.reset();
  }

  const slots = Array.from({ length: k }, (_, i) => n - i);
  const story = [
    `Order matters. Fill ${k} slot${k > 1 ? "s" : ""} one at a time: ${slots.join(" × ")} = ${P} different arrangements. Click any card to follow one set of balls.`,
    `Group the cards by which balls they contain. Every set of ${k} balls shows up exactly ${k}! = ${kf} time${kf > 1 ? "s" : ""}, once per ordering, so the ${P} cards form ${nC} columns of ${kf}.`,
    `Now ignore order: each column collapses into one set. C(${n},${k}) = P(${n},${k}) / ${k}! = ${P} / ${kf} = ${nC}.`,
  ][stage];
  const pickedOrders = picked ? cards.filter((c) => c.set === picked).map((c) => names(c.seq)) : [];
  const pickedName = picked ? names(picked.split(",").map(Number)) : "";

  return (
    <Figure
      title="From arrangements to sets: divide by k!"
      caption={
        <>
          Step through the three stages. The cards never disappear until the last step: they just regroup. Each unordered set is hiding{" "}
          <strong>k!</strong> times inside the ordered list, which is exactly why <strong>C(n,k) = P(n,k) / k!</strong>.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Balls in the bag (n)"
              value={n}
              onChange={(v) => choose(v, k)}
              options={[3, 4, 5].map((v) => ({ value: v, label: String(v) }))}
            />
            <Segmented
              label="Balls drawn (k)"
              value={k}
              onChange={(v) => choose(n, v)}
              options={[1, 2, 3].map((v) => ({ value: v, label: String(v) }))}
            />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Ordered P(n,k)" value={P} color={C.blue} sub={`${slots.join("·")}`} />
            <Readout label="Orders per set" value={`${k}! = ${kf}`} />
            <Readout label="Unordered C(n,k)" value={nC} color={C.orange} sub={`${P} / ${kf}`} />
          </Readouts>
          <StepControls stepper={st} label={["1 · Ordered arrangements", "2 · Group by set", "3 · Ignore order"][stage]} />
        </div>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
        <span className="mr-1">Bag:</span>
        {Array.from({ length: n }, (_, i) => (
          <Ball key={i} i={i} size={20} />
        ))}
        <span className="ml-auto font-mono text-[13px] font-semibold text-zinc-800">{stage === 2 ? `${nC} sets` : `${P} arrangements`}</span>
      </div>
      <div className="mx-auto" style={{ maxWidth: Math.max(cols * 96, 220) }}>
        <div className="relative transition-[height] duration-700" style={{ height: rows * ROW_H }}>
          {cards.map((c) => {
            const col = stage === 0 ? c.idx % cols : c.combo;
            const row = stage === 0 ? Math.floor(c.idx / cols) : stage === 1 ? c.rank : 0;
            const hidden = stage === 2 && c.rank > 0;
            const isPicked = picked === c.set;
            const dim = picked !== null && !isPicked;
            const delay = c.combo * 28 + c.rank * 14;
            return (
              <button
                key={c.key}
                type="button"
                aria-label={`Arrangement ${names(c.seq)}`}
                title={names(c.seq)}
                onClick={() => setPicked(isPicked ? null : c.set)}
                className="absolute p-[3px]"
                style={{
                  left: `${(col / cols) * 100}%`,
                  width: `${100 / cols}%`,
                  top: row * ROW_H,
                  height: ROW_H,
                  opacity: hidden ? 0 : dim ? 0.32 : 1,
                  zIndex: hidden ? 0 : 1,
                  pointerEvents: hidden ? "none" : undefined,
                  transition: `left 750ms ${EASE} ${delay}ms, top 750ms ${EASE} ${delay}ms, opacity 400ms ease ${hidden ? delay + 300 : 0}ms`,
                }}
              >
                <span
                  className={`relative flex h-full items-center justify-center gap-[2px] rounded-md border bg-white px-[3px] transition-shadow ${
                    isPicked ? "border-indigo-500 ring-2 ring-indigo-300" : "border-zinc-200 hover:border-zinc-400"
                  }`}
                >
                  {c.seq.map((b, j) => (
                    <span key={j} className="aspect-square min-w-0 flex-1 rounded-full" style={{ background: BALL_COLORS[b], maxWidth: 18 }} />
                  ))}
                  {stage === 2 && c.rank === 0 && kf > 1 && (
                    <span className="pi-pop absolute -right-1 -top-1.5 rounded-full bg-zinc-900 px-1 text-[9px] font-bold leading-[14px] text-white">
                      ×{kf}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-4">
        <Narration>
          {story}
          {picked && (
            <>
              {" "}
              <strong>
                {"{"}
                {pickedName.split("").join(", ")}
                {"}"}
              </strong>{" "}
              appears as {pickedOrders.join(", ")}: {kf} ordered outcome{kf > 1 ? "s" : ""}, but only one set.
            </>
          )}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The 2×2 grid: does order matter? is repetition allowed?
// ------------------------------------------------------------------

type Cell = { order: boolean; repl: boolean; name: string; formula: string; example: string };

const CELLS: Cell[] = [
  { order: true, repl: false, name: "Permutations", formula: "n! / (n−k)!", example: "podium places, rankings" },
  { order: true, repl: true, name: "Sequences", formula: "nᵏ", example: "PIN codes, passwords" },
  { order: false, repl: false, name: "Combinations", formula: "C(n, k)", example: "committees, card hands" },
  { order: false, repl: true, name: "Multisets", formula: "C(n+k−1, k)", example: "donut boxes, dice totals" },
];

function countFor(order: boolean, repl: boolean, n: number, k: number): number {
  if (order && repl) return n ** k;
  if (order) return perm(n, k);
  if (!repl) return comb(n, k);
  return comb(n + k - 1, k);
}

function working(order: boolean, repl: boolean, n: number, k: number): string {
  if (order && repl) return `${Array.from({ length: k }, () => n).join(" × ")} = ${fmtInt(n ** k)}`;
  if (!repl && k > n) return "0: not enough distinct items";
  if (order) return `${Array.from({ length: k }, (_, i) => n - i).join(" × ")} = ${fmtInt(perm(n, k))}`;
  if (!repl) return `${fmtInt(perm(n, k))} / ${k}! = ${fmtInt(comb(n, k))}`;
  return `C(${n + k - 1}, ${k}) = ${fmtInt(comb(n + k - 1, k))}`;
}

const STORIES: { text: string; order: boolean; repl: boolean; n: number; k: number; why: string }[] = [
  { text: "A 4-digit PIN using the digits 0–9.", order: true, repl: true, n: 10, k: 4, why: "Each position is its own slot (order matters) and digits may repeat." },
  { text: "Gold, silver and bronze among 8 sprinters.", order: true, repl: false, n: 8, k: 3, why: "Gold vs silver matters, and nobody can win twice." },
  { text: "A 3-person committee from 10 colleagues.", order: false, repl: false, n: 10, k: 3, why: "A committee is a set: the same three people in any order is the same committee." },
  { text: "A box of 6 donuts chosen from 4 flavors.", order: false, repl: true, n: 4, k: 6, why: "Only how many of each flavor matters, and flavors repeat: stars and bars." },
  { text: "A 5-card poker hand from a 52-card deck.", order: false, repl: false, n: 52, k: 5, why: "A hand is a set of 5 distinct cards; the order you were dealt them is irrelevant." },
  {
    text: "Assign 5 different tasks to 3 workers (a worker may get several).",
    order: true,
    repl: true,
    n: 3,
    k: 5,
    why: "Each task is a labeled slot that picks a worker, and workers can be picked again: 3 choices, 5 times.",
  },
  { text: "Rank your top 3 out of 10 movies.", order: true, repl: false, n: 10, k: 3, why: "A ranking is ordered and a movie can't take two places." },
  {
    text: "Roll 3 identical dice. How many distinct outcomes, ignoring which die is which?",
    order: false,
    repl: true,
    n: 6,
    k: 3,
    why: "Faces repeat and the dice are indistinguishable, so outcomes are multisets of faces.",
  },
  { text: "Pick 2 different toppings from 8 for a pizza.", order: false, repl: false, n: 8, k: 2, why: "Unordered, and no double toppings." },
  { text: "A 3-letter code from A–Z, letters may repeat.", order: true, repl: true, n: 26, k: 3, why: "Ordered slots with repetition." },
];

export function CountingGrid() {
  const [mode, setMode] = useState<"explore" | "quiz">("explore");
  const [n, setN] = useState(4);
  const [k, setK] = useState(2);
  const [sel, setSel] = useState({ order: true, repl: false });
  const [q, setQ] = useState(0);
  const [answer, setAnswer] = useState<{ order: boolean; repl: boolean } | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });

  const story = STORIES[q % STORIES.length];
  const items = useMemo(() => enumerate(sel.order, sel.repl, n, k, 125), [sel, n, k]);
  const total = countFor(sel.order, sel.repl, n, k);
  const answeredRight = answer !== null && answer.order === story.order && answer.repl === story.repl;

  function clickCell(c: Cell) {
    if (mode === "explore") {
      setSel({ order: c.order, repl: c.repl });
      return;
    }
    if (answer) return;
    const right = c.order === story.order && c.repl === story.repl;
    setAnswer({ order: c.order, repl: c.repl });
    setScore({ right: score.right + (right ? 1 : 0), total: score.total + 1 });
  }

  function cellStyle(c: Cell): string {
    if (mode === "explore") {
      return c.order === sel.order && c.repl === sel.repl
        ? "border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-200"
        : "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/30";
    }
    if (!answer) return "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/30";
    if (c.order === story.order && c.repl === story.repl) return "border-emerald-400 bg-emerald-50 ring-2 ring-emerald-200";
    if (c.order === answer.order && c.repl === answer.repl) return "border-rose-300 bg-rose-50";
    return "border-zinc-200 bg-white opacity-60";
  }

  return (
    <Figure
      title="Two questions pick the formula"
      caption={
        <>
          Ask <strong>does order matter?</strong> and <strong>can items repeat?</strong> The answers pick one of four cells. In Explore mode, click a
          cell to list every outcome for small n and k. Then switch to Quiz and classify real interview stories.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Mode"
            value={mode}
            onChange={(v) => {
              setMode(v);
              setAnswer(null);
            }}
            options={[
              { value: "explore", label: "Explore" },
              { value: "quiz", label: "Quiz: which cell?" },
            ]}
          />
          {mode === "explore" && (
            <ControlGrid cols={2}>
              <Slider label="Items to choose from (n)" value={n} min={2} max={5} step={1} onChange={setN} />
              <Slider label="Picks (k)" value={k} min={1} max={4} step={1} onChange={setK} />
            </ControlGrid>
          )}
        </div>
      }
    >
      <div className="grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1fr)]">
        <div />
        <div className="text-center text-[11px] font-semibold uppercase tracking-wide text-zinc-500">No repetition</div>
        <div className="text-center text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Repetition allowed</div>
        {[true, false].map((order) => (
          <Fragment key={String(order)}>
            <div className="flex items-center justify-end text-right text-[11px] font-semibold uppercase leading-tight tracking-wide text-zinc-500">
              {order ? "Order matters" : "Order doesn't matter"}
            </div>
            {[false, true].map((repl) => {
              const c = CELLS.find((x) => x.order === order && x.repl === repl) as Cell;
              const showValue = mode === "explore" || (answer && c.order === story.order && c.repl === story.repl);
              const vn = mode === "explore" ? n : story.n;
              const vk = mode === "explore" ? k : story.k;
              return (
                <button
                  key={String(repl)}
                  type="button"
                  onClick={() => clickCell(c)}
                  className={`flex min-h-[7.5rem] flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-all sm:p-3 ${cellStyle(c)}`}
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{c.name}</span>
                  <span className="font-mono text-[15px] font-semibold text-zinc-900 sm:text-base">{c.formula}</span>
                  {showValue && <span className="font-mono text-[12.5px] font-medium text-indigo-700">{working(c.order, c.repl, vn, vk)}</span>}
                  <span className="mt-auto text-xs text-zinc-500">{c.example}</span>
                </button>
              );
            })}
          </Fragment>
        ))}
      </div>

      {mode === "explore" ? (
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-xs text-zinc-500">
            <span>
              Every outcome for n = {n} items ({names(Array.from({ length: n }, (_, i) => i)).split("").join(", ")}), k = {k} picks
              {total > items.length ? ` (first ${items.length} shown)` : ""}
            </span>
            <span className="font-mono text-sm font-semibold text-zinc-900">{fmtInt(total)} total</span>
          </div>
          {total === 0 ? (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
              Impossible: you can&apos;t pick {k} different items from only {n}. Allow repetition or lower k.
            </p>
          ) : (
            <div className="flex max-h-60 flex-wrap gap-1.5 overflow-y-auto rounded-xl bg-zinc-50 p-2 ring-1 ring-zinc-200">
              {items.map((it, i) => (
                <span key={`${sel.order}-${sel.repl}-${n}-${k}-${i}`} className="pi-pop inline-flex gap-0.5 rounded-md bg-white px-1 py-0.5 ring-1 ring-zinc-200">
                  {it.map((b, j) => (
                    <Ball key={j} i={b} size={15} />
                  ))}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 rounded-xl bg-zinc-50 p-4 ring-1 ring-zinc-200">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>
              Story {(q % STORIES.length) + 1} of {STORIES.length}
            </span>
            <span className="font-mono">
              Score {score.right} / {score.total}
            </span>
          </div>
          <p className="mt-1.5 text-[15.5px] font-medium text-zinc-900">{story.text}</p>
          {answer ? (
            <p key={q} className={`pi-pop mt-2 text-[14px] leading-relaxed ${answeredRight ? "text-emerald-800" : "text-amber-900"}`}>
              <strong>{answeredRight ? "Correct. " : "Not quite. "}</strong>
              {story.why} Count: {working(story.order, story.repl, story.n, story.k)}.
            </p>
          ) : (
            <p className="mt-2 text-sm text-zinc-500">Click the cell that counts this.</p>
          )}
          <div className="mt-3 flex justify-end">
            <Button
              variant="primary"
              disabled={!answer}
              onClick={() => {
                setQ(q + 1);
                setAnswer(null);
              }}
            >
              Next story →
            </Button>
          </div>
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Pascal's triangle: the rule, lattice paths, and parity.
// ------------------------------------------------------------------

/** The idx-th k-subset of {0..n-1} in lexicographic order. */
function unrankComb(n: number, k: number, idx: number): number[] {
  const out: number[] = [];
  let r = idx;
  let x = 0;
  for (let i = 0; i < k; i++) {
    for (;;) {
      const c = comb(n - x - 1, k - i - 1);
      if (r < c) break;
      r -= c;
      x++;
    }
    out.push(x);
    x++;
  }
  return out;
}

function pathCellsOf(n: number, rights: readonly number[]): [number, number][] {
  const out: [number, number][] = [[0, 0]];
  let c = 0;
  for (let s = 0; s < n; s++) {
    if (rights.includes(s)) c++;
    out.push([s + 1, c]);
  }
  return out;
}

const PDX = 36;
const PDY = 31;
const PR = 15.5;

type PascalMode = "rule" | "paths" | "parity";

export function PascalTriangle() {
  const [rows, setRows] = useState(11);
  const [mode, setMode] = useState<PascalMode>("rule");
  const [sel, setSel] = useState<[number, number]>([6, 2]);
  const [pathIdx, setPathIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const n = Math.min(sel[0], rows - 1);
  const k = Math.min(sel[1], n);
  const v = comb(n, k);
  const idx = pathIdx % v;
  const rights = useMemo(() => unrankComb(n, k, idx), [n, k, idx]);
  const path = pathCellsOf(n, rights);
  const onPath = new Set(path.map(([r, c]) => `${r},${c}`));
  useInterval(playing && mode === "paths", 650, () => setPathIdx((i) => i + 1));

  const W = rows * PDX + 16;
  const H = (rows - 1) * PDY + 2 * PR + 14;
  const cx = (r: number, c: number) => W / 2 + (c - r / 2) * PDX;
  const cy = (r: number) => PR + 7 + r * PDY;
  const maxV = comb(rows - 1, Math.floor((rows - 1) / 2));

  const cells: { r: number; c: number; val: number }[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c <= r; c++) cells.push({ r, c, val: comb(r, c) });

  function pick(r: number, c: number) {
    setSel([r, c]);
    setPathIdx(0);
  }

  const isParent = (r: number, c: number) => n > 0 && r === n - 1 && (c === k - 1 || c === k);

  function cellLook(r: number, c: number, val: number): { fill: string; ink: string; ring?: string } {
    if (mode === "parity") return val % 2 ? { fill: C.violet, ink: "#ffffff" } : { fill: "#f4f4f5", ink: C.faint };
    if (r === n && c === k) return { fill: C.orange, ink: "#ffffff" };
    if (mode === "rule" && isParent(r, c)) return { fill: C.blue, ink: "#ffffff" };
    if (mode === "paths" && onPath.has(`${r},${c}`)) return { fill: "#ffffff", ink: C.ink, ring: C.orange };
    const t = 0.04 + (0.34 * Math.log(val + 1)) / Math.log(maxV + 1);
    const bg = seq(t);
    return { fill: bg, ink: textOn(bg) };
  }

  const pa = n > 0 ? comb(n - 1, k - 1) : 0;
  const pb = n > 0 ? comb(n - 1, k) : 0;
  const narration =
    mode === "rule"
      ? n === 0 || k === 0 || k === n
        ? `C(${n},${k}) = 1: there is exactly one way to choose ${k === 0 ? "nothing" : "everything"}. The edges of the triangle are all 1s. Click an inner cell.`
        : `C(${n},${k}) = C(${n - 1},${k - 1}) + C(${n - 1},${k}) = ${pa} + ${pb} = ${v}. Fix one item: either it's in your group (choose the other ${k - 1} from ${n - 1}) or it isn't (choose all ${k} from the other ${n - 1}).`
      : mode === "paths"
        ? `Every route from the top to row ${n}, position ${k} takes ${n} steps, ${k} of them to the right. A route is just a choice of which ${k} of the ${n} steps go right, so there are C(${n},${k}) = ${fmtInt(v)} routes. That is why each cell holds the number of ways to reach it.`
        : `Odd entries in purple. Sierpinski's triangle appears: C(n,k) is odd exactly when every 1-bit of k is also a 1-bit of n (Lucas' theorem). Each row sums to 2ⁿ, the number of subsets of n items.`;

  return (
    <Figure
      title="Pascal's triangle, three ways"
      caption={
        <>
          Row n, position k holds C(n,k). <strong>Click any cell.</strong> In <em>Pascal&apos;s rule</em> its two parents light up; in{" "}
          <em>Paths</em> you can walk every route from the top to it; <em>Odd / even</em> reveals a fractal hiding in the numbers. Add rows with the
          slider.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="View"
              value={mode}
              onChange={(m) => {
                setMode(m);
                setPlaying(false);
              }}
              options={[
                { value: "rule", label: "Pascal's rule" },
                { value: "paths", label: "Paths" },
                { value: "parity", label: "Odd / even" },
              ]}
            />
            <Slider label="Rows" value={rows} min={6} max={16} step={1} onChange={setRows} format={(x) => `0 … ${x - 1}`} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label={`C(${n},${k})`} value={fmtInt(v)} color={C.orange} sub={`${n}! / (${k}!·${n - k}!)`} />
            <Readout label={`Row ${n} sum`} value={fmtInt(2 ** n)} sub={`= 2^${n} subsets`} />
            <Readout label={mode === "paths" ? "Route" : "Symmetry"} value={mode === "paths" ? `${idx + 1} / ${fmtInt(v)}` : `C(${n},${n - k}) = ${fmtInt(v)}`} />
          </Readouts>
          {mode === "paths" && (
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => setPathIdx(Math.max(0, idx - 1))} disabled={idx === 0}>
                ← Prev route
              </Button>
              <Button onClick={() => setPathIdx(idx + 1)}>Next route →</Button>
              <Button onClick={() => setPathIdx(Math.floor(Math.random() * v))} variant="ghost">
                Random
              </Button>
              <div className="flex-1" />
              <Button onClick={() => setPlaying(!playing)} variant="primary">
                {playing ? "Pause" : "Play all routes"}
              </Button>
            </div>
          )}
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full" style={{ maxWidth: Math.min(760, W * 1.15) }} role="img" aria-label="Pascal's triangle">
          {mode === "paths" &&
            path.slice(1).map(([r, c], i) => {
              const [r0, c0] = path[i];
              return <line key={`p${i}`} x1={cx(r0, c0)} y1={cy(r0)} x2={cx(r, c)} y2={cy(r)} stroke={C.orange} strokeWidth={5} strokeLinecap="round" />;
            })}
          {mode === "rule" && n > 0 && k > 0 && k < n && (
            <>
              <line x1={cx(n - 1, k - 1)} y1={cy(n - 1)} x2={cx(n, k)} y2={cy(n)} stroke={C.blue} strokeWidth={4} strokeLinecap="round" />
              <line x1={cx(n - 1, k)} y1={cy(n - 1)} x2={cx(n, k)} y2={cy(n)} stroke={C.blue} strokeWidth={4} strokeLinecap="round" />
            </>
          )}
          {cells.map(({ r, c, val }) => {
            const look = cellLook(r, c, val);
            const digits = String(val).length;
            const fs = digits <= 2 ? 12 : digits === 3 ? 10.5 : 8.6;
            return (
              <g
                key={`${r}-${c}`}
                role="button"
                tabIndex={0}
                aria-label={`C(${r},${c}) = ${val}`}
                onClick={() => pick(r, c)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    pick(r, c);
                  }
                }}
                style={{ cursor: "pointer", outline: "none" }}
              >
                <circle
                  cx={cx(r, c)}
                  cy={cy(r)}
                  r={PR}
                  fill={look.fill}
                  stroke={look.ring ?? "#ffffff"}
                  strokeWidth={look.ring ? 3.5 : 1.5}
                  style={{ transition: "fill 300ms, stroke 300ms" }}
                />
                <text x={cx(r, c)} y={cy(r) + fs * 0.36} textAnchor="middle" fontSize={fs} fontWeight={600} fill={look.ink} style={{ pointerEvents: "none" }}>
                  {val}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {mode === "paths" && n > 0 && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
          <span className="mr-1 text-xs text-zinc-500">Route:</span>
          {Array.from({ length: n }, (_, s) => {
            const right = rights.includes(s);
            return (
              <span
                key={`${idx}-${s}`}
                className={`pi-pop inline-flex size-6 items-center justify-center rounded-md font-mono text-xs font-bold ${right ? "text-white" : "bg-zinc-200 text-zinc-600"}`}
                style={right ? { background: C.orange } : undefined}
              >
                {right ? "R" : "L"}
              </span>
            );
          })}
          <span className="ml-1 text-xs text-zinc-500">
            ({k} R among {n} steps)
          </span>
        </div>
      )}
      <div className="mt-3">
        <Narration>{narration}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Stars and bars: drag the bars, watch the jars.
// ------------------------------------------------------------------

function countsToBars(counts: readonly number[]): number[] {
  const bars: number[] = [];
  let pos = 0;
  for (let j = 0; j < counts.length - 1; j++) {
    pos += counts[j];
    bars.push(pos);
    pos += 1;
  }
  return bars;
}

function barsToCounts(bars: readonly number[], slots: number): number[] {
  const edges = [-1, ...bars, slots];
  return edges.slice(1).map((e, j) => e - edges[j] - 1);
}

function freshBars(stars: number, k: number): number[] {
  const s = Math.max(0, stars);
  return countsToBars(Array.from({ length: k }, (_, j) => Math.floor(s / k) + (j < s % k ? 1 : 0)));
}

function nextComb(c: readonly number[], N: number): number[] | null {
  const a = c.slice();
  const m = a.length;
  let i = m - 1;
  while (i >= 0 && a[i] === N - m + i) i--;
  if (i < 0) return null;
  a[i]++;
  for (let j = i + 1; j < m; j++) a[j] = a[j - 1] + 1;
  return a;
}

function rankComb(c: readonly number[], N: number): number {
  let r = 0;
  let prev = -1;
  const m = c.length;
  for (let i = 0; i < m; i++) {
    for (let x = prev + 1; x < c[i]; x++) r += comb(N - x - 1, m - i - 1);
    prev = c[i];
  }
  return r;
}

function starD(R: number): string {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? R : R * 0.45;
    return `${(rr * Math.cos(a)).toFixed(2)},${(rr * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join("L")}Z`;
}
const STAR = starD(12);

type SB = { n: number; k: number; atLeastOne: boolean; bars: number[] };

export function StarsAndBars() {
  const [state, setState] = useState<SB>({ n: 7, k: 3, atLeastOne: false, bars: freshBars(7, 3) });
  const [playing, setPlaying] = useState(false);
  const { n, k, atLeastOne, bars } = state;
  const stars = atLeastOne ? n - k : n;
  const N = stars + k - 1;
  const counts = barsToCounts(bars, N);
  const shown = atLeastOne ? counts.map((c) => c + 1) : counts;
  const total = comb(N, k - 1);
  const rank = rankComb(bars, N);

  const barSet = new Set(bars);
  const starSlots = Array.from({ length: N }, (_, p) => p).filter((p) => !barSet.has(p));
  const binOf = starSlots.map((p) => bars.filter((b) => b < p).length);

  function reset(next: Partial<SB>) {
    const m = { ...state, ...next };
    if (m.atLeastOne && m.n < m.k) m.n = m.k;
    setState({ ...m, bars: freshBars(m.atLeastOne ? m.n - m.k : m.n, m.k) });
    setPlaying(false);
  }

  function move(i: number, x: number) {
    const nb = bars.slice();
    nb[i] = Math.round(x);
    setState({ ...state, bars: nb });
    setPlaying(false);
  }

  function step() {
    const nx = nextComb(bars, N);
    if (!nx) {
      setPlaying(false);
      return;
    }
    setState({ ...state, bars: nx });
  }
  useInterval(playing, 700, step);

  function randomize() {
    const rng = mulberry32(newSeed());
    const pos = shuffle(
      rng,
      Array.from({ length: N }, (_, p) => p),
    )
      .slice(0, k - 1)
      .sort((a, b) => a - b);
    setState({ ...state, bars: pos });
    setPlaying(false);
  }

  function enumerateAll() {
    if (playing) {
      setPlaying(false);
      return;
    }
    setState({ ...state, bars: Array.from({ length: k - 1 }, (_, i) => i) });
    setPlaying(true);
  }

  const eq = shown.map((c) => String(c)).join(" + ");
  const vars = shown.map((_, j) => `x${sub(j + 1)}`).join(" + ");

  return (
    <Figure
      title="Stars and bars"
      caption={
        <>
          <strong>Drag the black bars</strong> (or focus one and use the arrow keys). The {stars} stars and {k - 1} bars fill {N} slots, and every
          placement of the bars is exactly one way to fill the {k} jars. So counting distributions is just choosing which {k - 1} of the {N} slots hold
          bars.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Identical items (n)" value={n} min={atLeastOne ? k : 1} max={10} step={1} onChange={(v) => reset({ n: v })} />
            <Slider label="Bins (k)" value={k} min={2} max={5} step={1} onChange={(v) => reset({ k: v })} />
            <div className="flex items-end pb-1">
              <Toggle label="At least one per bin" checked={atLeastOne} onChange={(v) => reset({ atLeastOne: v })} />
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Slots" value={N} sub={atLeastOne ? "(n − k) + (k − 1)" : "n + k − 1"} />
            <Readout label="Bars" value={k - 1} sub="k − 1" />
            <Readout label="Distributions" value={fmtInt(total)} color={C.orange} sub={`C(${N}, ${k - 1})`} />
            <Readout label="This one" value={`#${rank + 1}`} sub="in lexicographic order" />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={randomize}>Random placement</Button>
            <div className="flex-1" />
            <Button onClick={enumerateAll} variant="primary">
              {playing ? "Pause" : `Enumerate all ${fmtInt(total)}`}
            </Button>
          </div>
        </div>
      }
    >
      <Plot x={[-0.7, Math.max(N, 1) - 0.3]} y={[0, 2.15]} height={150} axes="none" grid={false} ariaLabel="A row of stars and draggable bars">
        {(s) => (
          <>
            {Array.from({ length: N }, (_, p) => (
              <circle key={`slot${p}`} cx={s.x(p)} cy={s.y(0.1)} r={2.5} fill={C.faint} />
            ))}
            {starSlots.map((p, j) => (
              <g key={`s${j}`} style={{ transform: `translate(${s.x(p)}px, ${s.y(0.75)}px)`, transition: "transform 220ms ease" }}>
                <path d={STAR} fill={BALL_COLORS[binOf[j]]} stroke="#ffffff" strokeWidth={1.5} style={{ transition: "fill 220ms" }} />
              </g>
            ))}
            {bars.map((b, i) => (
              <line key={`b${i}`} x1={s.x(b)} x2={s.x(b)} y1={s.y(0.25)} y2={s.y(1.5)} stroke={C.ink} strokeWidth={4.5} strokeLinecap="round" />
            ))}
            {bars.map((b, i) => (
              <DragPoint
                key={`d${i}`}
                s={s}
                x={b}
                y={1.78}
                r={8}
                lock="y"
                snap={1}
                step={1}
                xRange={[i > 0 ? bars[i - 1] + 1 : 0, i < bars.length - 1 ? bars[i + 1] - 1 : N - 1]}
                label={`Bar ${i + 1}`}
                color={C.ink}
                onChange={(x) => move(i, x)}
              />
            ))}
          </>
        )}
      </Plot>
      <div className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${k}, minmax(0, 1fr))` }}>
        {shown.map((c, j) => (
          <div key={j} className="rounded-b-2xl border-[2.5px] border-t-0 bg-white px-1.5 pb-2 pt-1 text-center" style={{ borderColor: BALL_COLORS[j] }}>
            <div className="flex min-h-[3.4rem] flex-wrap content-end justify-center gap-x-0.5 text-[17px] leading-none">
              {atLeastOne && (
                <span title="pre-placed" style={{ color: BALL_COLORS[j], opacity: 0.35 }}>
                  ★
                </span>
              )}
              {Array.from({ length: counts[j] }, (_, m) => (
                <span key={m} className="pi-pop" style={{ color: BALL_COLORS[j] }}>
                  ★
                </span>
              ))}
            </div>
            <div className="mt-1 font-mono text-[13px] font-semibold text-zinc-900">
              x{sub(j + 1)} = {c}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <Narration>
          <span className="font-mono">
            {vars} = {n}
          </span>{" "}
          with <span className="font-mono">{eq}</span>.{" "}
          {atLeastOne
            ? `Each jar gets one star up front (faded), then the remaining ${n - k} are spread freely: C(${n - 1}, ${k - 1}) = ${fmtInt(total)} positive solutions.`
            : `${stars} stars and ${k - 1} bars in ${N} slots: pick the ${k - 1} bar slots and everything else is forced. C(${N}, ${k - 1}) = ${fmtInt(total)} non-negative solutions.`}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Inclusion–exclusion on a three-set Venn diagram.
// ------------------------------------------------------------------

const DIVS = { "235": [2, 3, 5], "237": [2, 3, 7], "4610": [4, 6, 10] } as const;
type DivKey = keyof typeof DIVS;

const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

const IE_STEPS: { sets: number[]; sign: 1 | -1 }[] = [
  { sets: [], sign: 1 },
  { sets: [0], sign: 1 },
  { sets: [1], sign: 1 },
  { sets: [2], sign: 1 },
  { sets: [0, 1], sign: -1 },
  { sets: [0, 2], sign: -1 },
  { sets: [1, 2], sign: -1 },
  { sets: [0, 1, 2], sign: 1 },
];
const SETN = ["A", "B", "C"];
const SET_COLORS = [C.blue, C.orange, C.aqua];
const contains = (mask: number, sets: readonly number[]) => sets.every((s) => mask & (1 << s));

const VC = [
  { x: 165, y: 126 },
  { x: 265, y: 126 },
  { x: 215, y: 212 },
];
const VR = 96;
const REGIONS: { mask: number; x: number; y: number }[] = [
  { mask: 1, x: 116, y: 106 },
  { mask: 2, x: 314, y: 106 },
  { mask: 4, x: 215, y: 262 },
  { mask: 3, x: 215, y: 76 },
  { mask: 5, x: 153, y: 190 },
  { mask: 6, x: 277, y: 190 },
  { mask: 7, x: 215, y: 150 },
];
const MULT_FILL = ["#f4f4f5", "#bbf7d0", "#fde68a", "#fecaca"];
const VW = 430;
const VH = 326;

function intersectAll(uid: string, sets: readonly number[], inner: ReactNode): ReactNode {
  return sets.reduceRight<ReactNode>((acc, s) => <g clipPath={`url(#${uid}c${s})`}>{acc}</g>, inner);
}

export function InclusionExclusion() {
  const uid = `ie${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [N, setN] = useState(100);
  const [dk, setDk] = useState<DivKey>("235");
  const st = useStepper(IE_STEPS.length, { interval: 1500 });
  const d = DIVS[dk];

  const regionCount = useMemo(() => {
    const out = Array<number>(8).fill(0);
    for (let i = 1; i <= N; i++) {
      const m = (i % d[0] === 0 ? 1 : 0) | (i % d[1] === 0 ? 2 : 0) | (i % d[2] === 0 ? 4 : 0);
      out[m]++;
    }
    return out;
  }, [N, d]);

  const termValue = (sets: readonly number[]) => Math.floor(N / sets.map((s) => d[s]).reduce(lcm, 1));
  const mult = (mask: number) => IE_STEPS.slice(1, st.i + 1).reduce((acc, stp) => acc + (contains(mask, stp.sets) ? stp.sign : 0), 0);
  const running = IE_STEPS.slice(1, st.i + 1).reduce((acc, stp) => acc + stp.sign * termValue(stp.sets), 0);
  const union = N - regionCount[0];
  const cur = IE_STEPS[st.i];
  const curName = cur.sets.map((s) => SETN[s]).join("∩");
  const curL = cur.sets.map((s) => d[s]).reduce(lcm, 1);

  const narration =
    st.i === 0
      ? `Count the numbers 1…${N} divisible by ${d[0]}, ${d[1]} or ${d[2]}. Each region shows how many numbers live there and how many times we've counted them so far. Goal: every region counted exactly once (green).`
      : cur.sets.length === 1
        ? `+|${curName}| = ⌊${N}/${curL}⌋ = ${termValue(cur.sets)}.${st.i === 3 ? " Now numbers in two sets are counted twice (amber) and those in all three, three times (red)." : ""}`
        : cur.sets.length === 2
          ? `−|${curName}|: divisible by ${d[cur.sets[0]]} and ${d[cur.sets[1]]} means divisible by lcm = ${curL}, so ⌊${N}/${curL}⌋ = ${termValue(cur.sets)}.${st.i === 6 ? " The center was added 3 times and subtracted 3 times: it's now counted zero times!" : ""}`
          : `+|A∩B∩C| = ⌊${N}/${curL}⌋ = ${termValue(cur.sets)} puts the center back. Every region now counts exactly once: |A∪B∪C| = ${running}, matching the brute-force count.`;

  return (
    <Figure
      title="Inclusion–exclusion, region by region"
      caption={
        <>
          Step through the formula. The colors track how many times each region has been counted: gray 0, <strong>green 1</strong>, amber 2, red 3. Adding
          the three sets overcounts the overlaps; subtracting the pairs overcorrects the center; adding the triple fixes it. Try 4, 6, 10, where
          overlaps need the <em>lcm</em>, not the product.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Numbers 1 … N" value={N} min={20} max={300} step={10} onChange={setN} />
            <Segmented
              label="Divisible by"
              value={dk}
              onChange={(v) => {
                setDk(v);
                st.reset();
              }}
              options={[
                { value: "235", label: "2, 3, 5" },
                { value: "237", label: "2, 3, 7" },
                { value: "4610", label: "4, 6, 10" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Running sum" value={running} color={st.i === IE_STEPS.length - 1 ? C.green : C.orange} />
            <Readout label="True |A∪B∪C|" value={union} sub="brute force" />
            <Readout label="Divisible by none" value={regionCount[0]} sub={`${N} − ${union}`} />
          </Readouts>
          <StepControls stepper={st} label={st.i === 0 ? "Start" : `Term ${st.i} of 7`} />
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_13rem]">
        <svg viewBox={`0 0 ${VW} ${VH}`} className="mx-auto block h-auto w-full max-w-[34rem]" role="img" aria-label="Three-set Venn diagram">
          <defs>
            {VC.map((c, i) => (
              <clipPath key={i} id={`${uid}c${i}`}>
                <circle cx={c.x} cy={c.y} r={VR} />
              </clipPath>
            ))}
            {REGIONS.map((reg) => {
              const inc = [0, 1, 2].filter((s) => reg.mask & (1 << s));
              const exc = [0, 1, 2].filter((s) => !(reg.mask & (1 << s)));
              return (
                <mask key={reg.mask} id={`${uid}m${reg.mask}`} maskUnits="userSpaceOnUse" x={0} y={0} width={VW} height={VH}>
                  <rect width={VW} height={VH} fill="black" />
                  {intersectAll(uid, inc, <rect width={VW} height={VH} fill="white" />)}
                  {exc.map((s) => (
                    <circle key={s} cx={VC[s].x} cy={VC[s].y} r={VR} fill="black" />
                  ))}
                </mask>
              );
            })}
          </defs>
          <rect x={4} y={4} width={VW - 8} height={VH - 8} rx={14} fill="#fafafa" stroke={C.grid} strokeWidth={1.5} />
          <text x={16} y={24} fontSize={11} fill={C.muted}>
            1 … {N}
          </text>
          {REGIONS.map((reg) => {
            const m = Math.max(0, Math.min(3, mult(reg.mask)));
            return (
              <rect
                key={reg.mask}
                width={VW}
                height={VH}
                mask={`url(#${uid}m${reg.mask})`}
                style={{ fill: MULT_FILL[m], transition: "fill 450ms ease" }}
              />
            );
          })}
          {st.i > 0 &&
            REGIONS.filter((reg) => contains(reg.mask, cur.sets)).map((reg) => (
              <rect
                key={`hl${st.i}-${reg.mask}`}
                className="pv-appear"
                width={VW}
                height={VH}
                mask={`url(#${uid}m${reg.mask})`}
                fill={cur.sign > 0 ? C.indigo : C.red}
                opacity={0.14}
              />
            ))}
          {VC.map((c, i) => (
            <circle
              key={i}
              cx={c.x}
              cy={c.y}
              r={VR}
              fill="none"
              stroke={SET_COLORS[i]}
              strokeWidth={cur.sets.includes(i) ? 4 : 2.25}
              style={{ transition: "stroke-width 300ms" }}
            />
          ))}
          <text x={52} y={52} fontSize={14} fontWeight={700} fill={C.blue}>
            A: ÷{d[0]}
          </text>
          <text x={VW - 52} y={52} fontSize={14} fontWeight={700} fill={C.orange} textAnchor="end">
            B: ÷{d[1]}
          </text>
          <text x={322} y={300} fontSize={14} fontWeight={700} fill={C.aqua}>
            C: ÷{d[2]}
          </text>
          {REGIONS.map((reg) => {
            const m = mult(reg.mask);
            return (
              <g key={`t${reg.mask}`}>
                <text x={reg.x} y={reg.y} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.ink}>
                  {regionCount[reg.mask]}
                </text>
                <text x={reg.x} y={reg.y + 15} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={m === 1 ? C.green : m === 0 ? C.muted : C.red}>
                  ×{m}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="space-y-1.5 self-center">
          {IE_STEPS.slice(1).map((stp, j) => {
            const i = j + 1;
            const nm = stp.sets.map((s) => SETN[s]).join("∩");
            const done = i <= st.i;
            return (
              <div
                key={i}
                className={`flex items-center justify-between rounded-lg px-3 py-1.5 font-mono text-[13px] transition-all ${
                  i === st.i ? "bg-indigo-600 text-white shadow-sm" : done ? "bg-zinc-100 text-zinc-800" : "text-zinc-300"
                }`}
              >
                <span>
                  {stp.sign > 0 ? "+" : "−"}|{nm}|
                </span>
                <span className="font-semibold">{done ? termValue(stp.sets) : "?"}</span>
              </div>
            );
          })}
          <div className="flex items-center justify-between border-t border-zinc-200 px-3 pt-2 font-mono text-[13px] font-semibold text-zinc-900">
            <span>= |A∪B∪C|</span>
            <span>{st.i === IE_STEPS.length - 1 ? running : "…"}</span>
          </div>
        </div>
      </div>
      <div className="mt-3">
        <Narration>{narration}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 6. Poker lab: deal hands, compare with exact counts.
// ------------------------------------------------------------------

const HANDS: { name: string; ways: number; how: string }[] = [
  { name: "Straight flush", ways: 40, how: "10 possible top cards (5 through ace) × 4 suits = 40, the 4 royal flushes included." },
  { name: "Four of a kind", ways: 624, how: "13 ranks for the four × 48 choices for the fifth card = 624." },
  { name: "Full house", ways: 3744, how: "13 ranks for the triple × C(4,3) = 4 suit choices × 12 ranks for the pair × C(4,2) = 6 = 3,744." },
  { name: "Flush", ways: 5108, how: "4 suits × C(13,5) = 1,287 rank sets gives 5,148 one-suit hands; remove the 40 straight flushes: 5,108." },
  { name: "Straight", ways: 10200, how: "10 rank runs × 4⁵ = 1,024 suit choices = 10,240; remove the 40 straight flushes: 10,200." },
  {
    name: "Three of a kind",
    ways: 54912,
    how: "13 ranks × C(4,3) = 4 for the triple, C(12,2) = 66 for the two other ranks (unordered), 4² suits for them = 54,912.",
  },
  {
    name: "Two pair",
    ways: 123552,
    how: "C(13,2) = 78 rank pairs (unordered, or you double count!) × C(4,2)² = 36 suit choices × 44 kickers = 123,552.",
  },
  { name: "One pair", ways: 1098240, how: "13 ranks × C(4,2) = 6 for the pair, C(12,3) = 220 other ranks, 4³ = 64 suit choices = 1,098,240." },
  {
    name: "High card",
    ways: 1302540,
    how: "C(13,5) − 10 = 1,277 rank sets that are not runs, × (4⁵ − 4) = 1,020 suit patterns that are not flushes = 1,302,540.",
  },
];
const ALL_HANDS = 2598960;
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const SUITS = ["♠", "♥", "♦", "♣"];

function classify(hand: readonly number[]): number {
  const ranks = hand.map((c) => c % 13);
  const suits = hand.map((c) => Math.floor(c / 13));
  const counts = Array<number>(13).fill(0);
  for (const r of ranks) counts[r]++;
  const groups = counts.filter((x) => x > 0).sort((a, b) => b - a);
  const flush = suits.every((s) => s === suits[0]);
  const sorted = ranks.slice().sort((a, b) => a - b);
  const straight = groups.length === 5 && (sorted[4] - sorted[0] === 4 || sorted.join(",") === "0,1,2,3,12");
  if (straight && flush) return 0;
  if (groups[0] === 4) return 1;
  if (groups[0] === 3 && groups[1] === 2) return 2;
  if (flush) return 3;
  if (straight) return 4;
  if (groups[0] === 3) return 5;
  if (groups[0] === 2 && groups[1] === 2) return 6;
  if (groups[0] === 2) return 7;
  return 8;
}

function PlayingCard({ c }: { c: number }) {
  const suit = Math.floor(c / 13);
  const red = suit === 1 || suit === 2;
  return (
    <span
      className={`pi-pop inline-flex h-16 w-11 flex-col items-center justify-center rounded-lg border border-zinc-300 bg-white font-semibold shadow-sm sm:h-[4.5rem] sm:w-12 ${
        red ? "text-rose-600" : "text-zinc-900"
      }`}
    >
      <span className="text-[17px] leading-none">{RANKS[c % 13]}</span>
      <span className="text-[19px] leading-none">{SUITS[suit]}</span>
    </span>
  );
}

const logPos = (p: number) => Math.max(0, Math.min(1, (Math.log10(Math.max(p, 1e-7)) + 6) / 6));

export function PokerLab() {
  const [counts, setCounts] = useState<number[]>(() => Array<number>(9).fill(0));
  const [last, setLast] = useState<number[] | null>(null);
  const [sel, setSel] = useState(2);
  const dealt = counts.reduce((a, b) => a + b, 0);

  function deal(m: number) {
    const rng = mulberry32(newSeed());
    const deck = Array.from({ length: 52 }, (_, i) => i);
    const next = counts.slice();
    let hand: number[] = [];
    for (let t = 0; t < m; t++) {
      for (let i = 0; i < 5; i++) {
        const j = i + Math.floor(rng() * (52 - i));
        const tmp = deck[i];
        deck[i] = deck[j];
        deck[j] = tmp;
      }
      hand = deck.slice(0, 5);
      next[classify(hand)]++;
    }
    setCounts(next);
    setLast(hand.slice().sort((a, b) => (a % 13) - (b % 13)));
    if (m === 1) setSel(classify(hand));
  }

  const lastCat = last ? classify(last) : -1;

  return (
    <Figure
      title="Poker lab: count it, then deal it"
      caption={
        <>
          Every probability here is <em>(ways to make the hand) / C(52,5)</em>. <strong>Click a row</strong> to see how its count is built, then deal
          100,000 hands and watch the simulated frequencies land on the exact values. Bars use a log scale so rare hands stay visible.
        </>
      }
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => deal(1)} variant="primary">
            Deal a hand
          </Button>
          <Button onClick={() => deal(1000)}>Deal 1,000</Button>
          <Button onClick={() => deal(100000)}>Deal 100,000</Button>
          <div className="flex-1" />
          <span className="font-mono text-[13px] text-zinc-600">{fmtInt(dealt)} hands dealt</span>
          <Button
            variant="ghost"
            onClick={() => {
              setCounts(Array<number>(9).fill(0));
              setLast(null);
            }}
          >
            Reset
          </Button>
        </div>
      }
    >
      <div className="flex min-h-[5rem] flex-wrap items-center justify-center gap-2">
        {last ? (
          <>
            {last.map((c) => (
              <PlayingCard key={`${dealt}-${c}`} c={c} />
            ))}
            <span key={`cat${dealt}`} className="pi-pop ml-2 rounded-full bg-indigo-600 px-3 py-1 text-[13px] font-semibold text-white">
              {HANDS[lastCat].name}
            </span>
          </>
        ) : (
          <span className="text-sm text-zinc-500">Deal a hand to start.</span>
        )}
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[34rem] border-collapse text-[13px]">
          <thead>
            <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              <th className="py-1.5 pr-2">Hand</th>
              <th className="py-1.5 pr-2 text-right">Ways</th>
              <th className="py-1.5 pr-2 text-right">Exact</th>
              <th className="py-1.5 pr-2 text-right">Dealt</th>
              <th className="w-[38%] py-1.5">1e−6 · · · 1e−3 · · · 1 (log)</th>
            </tr>
          </thead>
          <tbody>
            {HANDS.map((h, i) => {
              const p = h.ways / ALL_HANDS;
              const f = dealt ? counts[i] / dealt : 0;
              return (
                <tr
                  key={h.name}
                  onClick={() => setSel(i)}
                  className={`cursor-pointer border-t border-zinc-100 transition-colors ${sel === i ? "bg-indigo-50/70" : "hover:bg-zinc-50"} ${
                    lastCat === i ? "font-semibold" : ""
                  }`}
                >
                  <td className="py-1.5 pr-2 text-zinc-900">{h.name}</td>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-zinc-700">{fmtInt(h.ways)}</td>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-zinc-700">{p < 0.001 ? p.toExponential(2) : `${(p * 100).toFixed(2)}%`}</td>
                  <td className="py-1.5 pr-2 text-right font-mono tabular-nums text-zinc-900">
                    {dealt ? (f === 0 ? "0" : f < 0.001 ? f.toExponential(2) : `${(f * 100).toFixed(2)}%`) : "–"}
                  </td>
                  <td className="py-1.5">
                    <div className="relative h-3.5 rounded-full bg-zinc-100">
                      <div
                        className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-500"
                        style={{ width: `${f > 0 ? logPos(f) * 100 : 0}%`, background: C.blue, opacity: 0.75 }}
                      />
                      <div className="absolute -top-0.5 h-[18px] w-[3px] rounded-full" style={{ left: `calc(${logPos(p) * 100}% - 1.5px)`, background: C.orange }} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-5 rounded-full" style={{ background: C.blue, opacity: 0.75 }} /> simulated frequency
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-[3px] rounded-full" style={{ background: C.orange }} /> exact probability
        </span>
      </div>
      <div className="mt-3">
        <Narration>
          <strong>{HANDS[sel].name}:</strong> {HANDS[sel].how} Probability = {fmtInt(HANDS[sel].ways)} / {fmtInt(ALL_HANDS)} ≈{" "}
          {HANDS[sel].ways / ALL_HANDS < 0.001 ? (HANDS[sel].ways / ALL_HANDS).toExponential(3) : `${((HANDS[sel].ways / ALL_HANDS) * 100).toFixed(3)}%`}
          , about 1 in {fmtInt(ALL_HANDS / HANDS[sel].ways)}.
        </Narration>
      </div>
    </Figure>
  );
}
