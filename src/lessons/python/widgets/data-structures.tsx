"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Bars, Dot, HLine, Label, Legend, Plot, Polyline, VLine, type BarDatum } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { mulberry32 } from "@/lib/rng";
import { fmt } from "@/lib/format";

// ------------------------------------------------------------------
// 1. A dynamic array growing: append until full, reallocate, copy.
// ------------------------------------------------------------------

type Policy = "cpython" | "double" | "plus4";
const MAX_N = 64;

function nextCap(policy: Policy, cap: number, newSize: number): number {
  // CPython 3.9+ list_resize: newsize + newsize/8 + 6, rounded down to a multiple of 4.
  if (policy === "cpython") return (newSize + (newSize >> 3) + 6) & ~3;
  if (policy === "double") return Math.max(1, cap * 2);
  return cap + 4;
}

/** caps[n] = allocated slots after n appends to an empty list. */
function capTrace(policy: Policy, n: number): number[] {
  const caps = [0];
  let cap = 0;
  for (let size = 1; size <= n; size++) {
    if (size > cap) cap = nextCap(policy, cap, size);
    caps.push(cap);
  }
  return caps;
}

/** Average cost per append (1 write + pointers copied on resize) after n appends. */
function avgCostAt(policy: Policy, n: number): number {
  let cap = 0;
  let total = 0;
  for (let size = 1; size <= n; size++) {
    if (size > cap) {
      total += size - 1;
      cap = nextCap(policy, cap, size);
    }
    total += 1;
  }
  return total / n;
}

const appendCost = (caps: readonly number[], i: number) => 1 + (caps[i - 1] < i ? i - 1 : 0);

type Sim = { n: number; copyK: number | null; pending: number; wait: number };
const SIM0: Sim = { n: 0, copyK: null, pending: 0, wait: 0 };

const POLICY_TEXT: Record<Policy, string> = {
  cpython: "CPython: new capacity = n + n/8 + 6, rounded down to a multiple of 4 → 4, 8, 16, 24, 32, 40, 52, 64, 76 …",
  double: "Textbook doubling: 1, 2, 4, 8, 16, 32, 64 … Total copies stay below 2n, so the average cost stays below 3.",
  plus4: "Grow by a fixed +4: a copy every 4 appends, and each copy is bigger than the last. Average cost grows with n: O(n²) total.",
};

function Slot({ kind, label }: { kind: "empty" | "full" | "new" | "copied" | "src"; label?: string }) {
  const cls =
    kind === "empty"
      ? "border-dashed border-zinc-300 bg-white text-transparent"
      : kind === "new"
        ? "pi-pop border-indigo-500 bg-indigo-600 text-white"
        : kind === "copied"
          ? "pi-pop border-orange-400 bg-orange-100 text-orange-900"
          : kind === "src"
            ? "border-zinc-200 bg-zinc-100 text-zinc-400"
            : "border-sky-300 bg-sky-50 text-sky-900";
  return (
    <span className={`flex size-7 items-center justify-center rounded-md border font-mono text-[10.5px] font-semibold transition-colors duration-200 ${cls}`}>
      {label ?? ""}
    </span>
  );
}

function Block({ title, cap, children }: { title: string; cap: number; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        {title}
        <span className="font-mono normal-case tracking-normal text-zinc-400">{cap} slots × 8 bytes</span>
      </div>
      <div className="flex max-w-[36rem] flex-wrap gap-1">{children}</div>
    </div>
  );
}

export function DynamicArrayGrowth() {
  const [policy, setPolicy] = useState<Policy>("cpython");
  const [sim, setSim] = useState<Sim>(SIM0);
  const [auto, setAuto] = useState(false);
  const [animate, setAnimate] = useState(true);
  const caps = useMemo(() => capTrace(policy, MAX_N + 1), [policy]);
  const bigAvg = useMemo(() => avgCostAt(policy, 1_000_000), [policy]);
  const maxCost = useMemo(() => Math.max(...Array.from({ length: MAX_N }, (_, i) => appendCost(caps, i + 1))), [caps]);

  const { n, copyK } = sim;
  const full = n >= MAX_N;
  const running = !full && (auto || sim.pending > 0 || copyK !== null || sim.wait > 0);

  useAnimationFrame(running, (dt) => {
    const s = sim;
    if (s.copyK !== null) {
      const k = s.copyK + dt * Math.max(14, s.n / 0.9);
      if (k >= s.n) setSim({ n: s.n + 1, copyK: null, pending: Math.max(0, s.pending - 1), wait: 0.45 });
      else setSim({ ...s, copyK: k });
      return;
    }
    if (s.wait > 0) {
      setSim({ ...s, wait: Math.max(0, s.wait - dt) });
      return;
    }
    if (s.n >= MAX_N || (s.pending <= 0 && !auto)) return;
    const needsResize = s.n + 1 > caps[s.n];
    if (needsResize && animate && s.n > 0) setSim({ ...s, copyK: 0 });
    else setSim({ n: s.n + 1, copyK: null, pending: Math.max(0, s.pending - 1), wait: auto ? 0.14 : 0.1 });
  });

  function choosePolicy(p: Policy) {
    setPolicy(p);
    setSim(SIM0);
    setAuto(false);
  }

  const cap = caps[n];
  const lastCost = n > 0 ? appendCost(caps, n) : 0;
  const lastResized = n > 0 && caps[n - 1] < n;
  let total = 0;
  for (let i = 1; i <= n; i++) total += appendCost(caps, i);
  const avg = n > 0 ? total / n : 0;

  const bars: BarDatum[] = Array.from({ length: n }, (_, j) => {
    const i = j + 1;
    const resize = caps[i - 1] < i;
    return { x0: i - 0.5, x1: i + 0.5, y: appendCost(caps, i), color: resize ? C.orange : C.blue, title: `append #${i}: cost ${appendCost(caps, i)}` };
  });
  const avgLine: [number, number][] = [];
  let run = 0;
  for (let i = 1; i <= n; i++) {
    run += appendCost(caps, i);
    avgLine.push([i, run / i]);
  }

  const narration =
    copyK !== null
      ? `Full! All ${caps[n]} slots are used. Python asks for a new block of ${caps[n + 1]} slots and copies the ${n} existing pointers across (${Math.min(n, Math.floor(copyK))}/${n} copied) before writing the new one.`
      : n === 0
        ? "An empty list has no storage yet. Press append and watch the spare slots: most appends are a single write, a few are expensive copies."
        : lastResized
          ? `Append #${n} hit a full block: ${n - 1} pointers copied + 1 write = ${lastCost} units. That buys ${cap - n} free appends before the next copy.`
          : `Append #${n} found a spare slot: 1 write. ${cap - n} spare slot${cap - n === 1 ? "" : "s"} left before the next resize.`;

  const yTop = maxCost + 3;

  return (
    <Figure
      title="Watch a list grow"
      caption={
        <>
          Each <code>append</code> writes one pointer if a spare slot exists. When the block is full, Python allocates a bigger one and copies every
          pointer (orange bars). Because capacity grows by a <strong>factor</strong>, copies get rarer as they get bigger, and the average (black line)
          stays flat: amortized O(1). Switch to <em>+4</em> to see what happens without geometric growth. (We count the worst case; <code>realloc</code>{" "}
          can sometimes extend a block in place.)
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Growth policy"
              value={policy}
              onChange={choosePolicy}
              options={[
                { value: "cpython", label: "CPython" },
                { value: "double", label: "×2" },
                { value: "plus4", label: "+4 (bad)" },
              ]}
            />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={() => setSim({ ...sim, pending: sim.pending + 1 })} disabled={full} variant="primary">
                lst.append(x)
              </Button>
              <Button onClick={() => setSim({ ...sim, pending: sim.pending + 10 })} disabled={full}>
                × 10
              </Button>
              <Button onClick={() => setAuto(!auto)} disabled={full}>
                {auto && !full ? "Pause" : "Auto"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setSim(SIM0);
                  setAuto(false);
                }}
              >
                Reset
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={5}>
            <Readout label="len(lst)" value={n} />
            <Readout label="capacity" value={cap} />
            <Readout label="last append" value={n ? `${lastCost} unit${lastCost === 1 ? "" : "s"}` : "—"} color={lastResized ? C.orange : C.blue} />
            <Readout label="average so far" value={n ? fmt(avg, 2) : "—"} />
            <Readout label="avg at n = 10⁶" value={fmt(bigAvg, policy === "plus4" ? 0 : 2)} sub={policy === "plus4" ? "grows with n" : "stays constant"} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500">
            <Toggle label="Animate the copy" checked={animate} onChange={setAnimate} />
            <span>{POLICY_TEXT[policy]}</span>
          </div>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-h-[9rem] space-y-4">
          {copyK !== null ? (
            <>
              <Block title="old block" cap={caps[n]}>
                {Array.from({ length: caps[n] }, (_, i) => (
                  <Slot key={i} kind={i < copyK ? "src" : "full"} label={String(i)} />
                ))}
              </Block>
              <Block title="new block" cap={caps[n + 1]}>
                {Array.from({ length: caps[n + 1] }, (_, i) => (
                  <Slot key={i} kind={i < Math.floor(copyK) ? "copied" : "empty"} label={i < Math.floor(copyK) ? String(i) : undefined} />
                ))}
              </Block>
            </>
          ) : (
            <Block title="list storage" cap={cap}>
              {Array.from({ length: Math.max(cap, 1) }, (_, i) =>
                cap === 0 ? (
                  <span key={i} className="text-xs text-zinc-400">
                    (no block allocated yet)
                  </span>
                ) : (
                  <Slot key={`${policy}-${i}-${i < n}`} kind={i >= n ? "empty" : i === n - 1 ? "new" : "full"} label={i < n ? String(i) : undefined} />
                ),
              )}
            </Block>
          )}
          <div className="flex flex-wrap gap-3 text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-sm border border-sky-300 bg-sky-50" /> pointer to an element
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-sm border border-dashed border-zinc-300" /> spare (allocated, unused)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-sm border border-orange-400 bg-orange-100" /> copied on resize
            </span>
          </div>
        </div>
        <div>
          <Plot x={[0, MAX_N + 1]} y={[0, yTop]} height={260} xLabel="append number" yLabel="cost (writes + copies)" ariaLabel="Cost of each append with the running average">
            {(s) => (
              <>
                <Bars s={s} data={bars} gap={1} />
                {policy === "double" && <HLine s={s} y={3} color={C.muted} />}
                {avgLine.length > 1 && <Polyline s={s} points={avgLine} color={C.ink} width={2.25} />}
                {n > 0 && <Dot s={s} x={n} y={avg} r={4} color={C.ink} />}
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "cheap append (1 write)", color: C.blue, shape: "box" },
              { label: "resize: copy everything", color: C.orange, shape: "box" },
              { label: "running average", color: C.ink },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Which elements move? list operations and their hidden shifting.
// ------------------------------------------------------------------

type Item = { id: number; label: string };
const LETTERS = "abcdefghijklmnopqrstuvwxyz";
const INIT_ITEMS: Item[] = Array.from({ length: 8 }, (_, i) => ({ id: i, label: LETTERS[i] }));
const CELL = 46;
const MAX_LEN = 11;

type OpKey = "append" | "pop" | "insert0" | "pop0" | "insertMid" | "delMid" | "index" | "contains";

const OPS: { key: OpKey; code: (n: number) => string; big: string }[] = [
  { key: "append", code: () => "lst.append(x)", big: "O(1) amortized" },
  { key: "pop", code: () => "lst.pop()", big: "O(1)" },
  { key: "index", code: (n) => `lst[${Math.min(5, n - 1)}]`, big: "O(1)" },
  { key: "insert0", code: () => "lst.insert(0, x)", big: "O(n)" },
  { key: "pop0", code: () => "lst.pop(0)", big: "O(n)" },
  { key: "insertMid", code: (n) => `lst.insert(${Math.floor(n / 2)}, x)`, big: "O(n − i)" },
  { key: "delMid", code: (n) => `del lst[${Math.floor(n / 2)}]`, big: "O(n − i)" },
  { key: "contains", code: () => "x in lst", big: "O(n)" },
];

type LastOp = { key: OpKey; moved: number[]; touched: number; text: string };

export function ListOperations() {
  const [items, setItems] = useState<Item[]>(INIT_ITEMS);
  const [nextId, setNextId] = useState(8);
  const [last, setLast] = useState<LastOp | null>(null);
  const [scan, setScan] = useState<{ target: string; k: number; at: number; done: boolean } | null>(null);
  const [peek, setPeek] = useState<number | null>(null);

  useInterval(scan !== null && !scan.done, 260, () => {
    if (!scan) return;
    const hit = scan.at >= 0 && scan.k === scan.at;
    const end = scan.k >= items.length - 1;
    if (hit || end) {
      const comps = scan.k + 1;
      setScan({ ...scan, done: true });
      setLast({
        key: "contains",
        moved: [],
        touched: comps,
        text: hit
          ? `Found '${scan.target}' after ${comps} comparison${comps === 1 ? "" : "s"}. A list has no index on values, so membership is a left-to-right scan.`
          : `'${scan.target}' is not there: all ${comps} elements compared. A miss always costs n comparisons.`,
      });
    } else setScan({ ...scan, k: scan.k + 1 });
  });

  function apply(key: OpKey, r1 = 0, r2 = 0) {
    const n = items.length;
    setScan(null);
    setPeek(null);
    const fresh: Item = { id: nextId, label: LETTERS[nextId % 26].toUpperCase() };
    let next = items;
    let text = "";
    if (key === "append") {
      next = [...items, fresh];
      text = "Written into the spare slot at the end. Nothing else moves.";
    } else if (key === "pop") {
      next = items.slice(0, -1);
      text = "The last slot is simply forgotten. Nothing else moves.";
    } else if (key === "insert0") {
      next = [fresh, ...items];
      text = `Every one of the ${n} existing pointers shifts one slot right to open slot 0.`;
    } else if (key === "pop0") {
      next = items.slice(1);
      text = `Removing slot 0 leaves a hole, so the other ${n - 1} pointers all shift left. Use collections.deque for queues.`;
    } else if (key === "insertMid") {
      const i = Math.floor(n / 2);
      next = [...items.slice(0, i), fresh, ...items.slice(i)];
      text = `Only the ${n - i} pointers after position ${i} shift right. Cost depends on how far from the end you insert.`;
    } else if (key === "delMid") {
      const i = Math.floor(n / 2);
      next = [...items.slice(0, i), ...items.slice(i + 1)];
      text = `The ${n - i - 1} pointers after position ${i} close the gap.`;
    } else if (key === "index") {
      const i = Math.min(5, n - 1);
      setPeek(items[i].id);
      setLast({ key, moved: [], touched: 1, text: `Address = start + ${i} × 8 bytes. One multiplication, one read: O(1) no matter how long the list is.` });
      return;
    } else {
      const present = r1 < 0.6;
      const at = present ? Math.floor(r2 * n) : -1;
      setScan({ target: present ? items[at].label : "zz", k: 0, at, done: false });
      setLast(null);
      return;
    }
    const oldIdx = new Map(items.map((it, i) => [it.id, i]));
    const moved = next.filter((it, i) => oldIdx.has(it.id) && oldIdx.get(it.id) !== i).map((it) => it.id);
    setItems(next);
    if (next.length > n) setNextId(nextId + 1);
    setLast({ key, moved, touched: moved.length + (next.length > n ? 1 : 0), text });
  }

  const n = items.length;
  const movedSet = new Set(last?.moved ?? []);
  const op = last ? OPS.find((o) => o.key === last.key) : undefined;
  const scanning = scan !== null;

  return (
    <Figure
      title="Which elements have to move?"
      caption={
        <>
          A list is one contiguous block of pointers. Anything that changes the <em>front</em> or <em>middle</em> forces every later pointer to shift,
          which is where O(n) hides. Try <code>insert(0, x)</code> then <code>append(x)</code> and compare the orange counts.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {OPS.map((o) => {
              const grows = o.key === "append" || o.key === "insert0" || o.key === "insertMid";
              const shrinks = o.key === "pop" || o.key === "pop0" || o.key === "delMid";
              return (
                <Button key={o.key} size="sm" onClick={() => apply(o.key, Math.random(), Math.random())} disabled={(grows && n >= MAX_LEN) || (shrinks && n <= 2) || (scanning && !scan?.done)}>
                  <span className="font-mono">{o.code(n)}</span>
                </Button>
              );
            })}
            <div className="flex-1" />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setItems(INIT_ITEMS);
                setNextId(8);
                setLast(null);
                setScan(null);
                setPeek(null);
              }}
            >
              Reset
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="pointers shifted" value={last ? last.moved.length : "—"} color={C.orange} />
            <Readout label="slots touched" value={scanning && !scan?.done ? scan.k + 1 : last ? last.touched : "—"} />
            <Readout label="complexity" value={op ? op.big : scanning ? "O(n)" : "—"} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {scanning && !scan?.done
          ? `Scanning for '${scan.target}': comparing slot ${scan.k} (${items[scan.k]?.label}) …`
          : (last?.text ?? "Pick an operation. Elements that change position slide and turn orange.")}
      </Narration>
      <div className="mt-5 overflow-x-auto pb-2">
        <div className="relative" style={{ width: MAX_LEN * CELL + 4, height: 78 }}>
          {Array.from({ length: MAX_LEN }, (_, i) => (
            <div key={i} className="absolute top-0" style={{ left: i * CELL }}>
              <div className={`size-10 rounded-lg border ${i < n ? "border-zinc-200 bg-zinc-50" : "border-dashed border-zinc-200"}`} />
              <div className="mt-1 text-center font-mono text-[10px] text-zinc-400">{i}</div>
            </div>
          ))}
          {items.map((it, i) => {
            const isMoved = movedSet.has(it.id);
            const isScan = scanning && scan.k === i;
            const isHit = scanning && scan.done && scan.at === i;
            const isPeek = peek === it.id;
            const isNew = last && !isMoved && (last.key === "append" || last.key === "insert0" || last.key === "insertMid") && it.id === nextId - 1;
            const cls = isHit || isPeek
              ? "border-emerald-500 bg-emerald-500 text-white"
              : isScan
                ? "border-indigo-500 bg-indigo-100 text-indigo-900 ring-2 ring-indigo-300"
                : isMoved
                  ? "border-orange-400 bg-orange-100 text-orange-900"
                  : isNew
                    ? "pi-pop border-indigo-500 bg-indigo-600 text-white"
                    : "border-sky-300 bg-white text-sky-900";
            return (
              <div
                key={it.id}
                className={`absolute left-0 top-0 flex size-10 items-center justify-center rounded-lg border-2 font-mono text-sm font-bold shadow-xs transition-[transform,background-color,border-color] duration-500 ${cls}`}
                style={{ transform: `translateX(${i * CELL}px)` }}
              >
                {it.label}
              </div>
            );
          })}
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. A dict as a hash table: hash -> slot, collisions, probing, resize.
// ------------------------------------------------------------------

type Mode = "cpython" | "linear";
const usable = (size: number) => Math.floor((size * 2) / 3);
function nextSize(used: number): number {
  let s = 8;
  while (s < used * 3) s *= 2;
  return s;
}

type Probe = { slot: number; perturb: number };

function probeSeq(idx: readonly number[], keys: readonly number[], key: number, mode: Mode): Probe[] {
  const mask = idx.length - 1;
  let i = key & mask;
  let perturb = key;
  const seq: Probe[] = [{ slot: i, perturb }];
  while (idx[i] !== -1 && keys[idx[i]] !== key && seq.length < 200) {
    if (mode === "linear") i = (i + 1) & mask;
    else {
      perturb = perturb >>> 5;
      i = (i * 5 + perturb + 1) & mask;
    }
    seq.push({ slot: i, perturb });
  }
  return seq;
}

type Table = { size: number; idx: number[]; probes: number[] };

function placeAll(keys: readonly number[], size: number, mode: Mode): Table {
  const idx = new Array<number>(size).fill(-1);
  const probes: number[] = [];
  for (let e = 0; e < keys.length; e++) {
    const seq = probeSeq(idx, keys, keys[e], mode);
    idx[seq[seq.length - 1].slot] = e;
    probes.push(seq.length - 1);
  }
  return { size, idx, probes };
}

/** Replays the inserts in order, resizing exactly when CPython's dict would. */
function buildTable(keys: readonly number[], mode: Mode): Table {
  let size = 8;
  for (let e = 0; e < keys.length; e++) if (e >= usable(size)) size = nextSize(e);
  return placeAll(keys, size, mode);
}

type Anim = { key: number; kind: "insert" | "lookup"; seq: Probe[]; k: number; hold: boolean; resizedFrom: number | null };

const START_KEYS = [12, 7];
const MAX_KEYS = 21;

export function HashTableLab() {
  const [keys, setKeys] = useState<number[]>(START_KEYS);
  const [mode, setMode] = useState<Mode>("cpython");
  const [draft, setDraft] = useState("3");
  const [anim, setAnim] = useState<Anim | null>(null);
  const [msg, setMsg] = useState<string>("Insert 3, then 11, then 19. In an 8-slot table they all want slot 3 (n & 7). Watch where they end up.");

  const base = useMemo(() => buildTable(keys, mode), [keys, mode]);
  // While an insert animates, show the table it probes (already resized if this insert triggers a resize).
  const shown: Table = anim?.resizedFrom ? placeAll(keys, nextSize(keys.length), mode) : base;
  const mask = shown.size - 1;

  useInterval(anim !== null, 520, () => {
    if (!anim) return;
    if (anim.k < anim.seq.length - 1) {
      setAnim({ ...anim, k: anim.k + 1 });
      return;
    }
    if (!anim.hold) {
      setAnim({ ...anim, hold: true });
      return;
    }
    const total = anim.seq.length - 1;
    const end = anim.seq[anim.seq.length - 1].slot;
    if (anim.kind === "insert") {
      setKeys([...keys, anim.key]);
      setMsg(
        `${anim.key} stored in slot ${end} after ${total} collision${total === 1 ? "" : "s"}. Its entry goes to the end of the entries array, which is why dicts remember insertion order.`,
      );
    } else {
      const found = shown.idx[end] !== -1;
      setMsg(
        found
          ? `Found ${anim.key} in slot ${end} with ${total + 1} probe${total ? "s" : ""}. Average lookups touch 1–2 slots no matter how big the dict is.`
          : `Hit an empty slot after ${total + 1} probe${total ? "s" : ""}, so ${anim.key} is not in the dict. An empty slot ends the search.`,
      );
    }
    setAnim(null);
  });

  function start(kind: "insert" | "lookup", key: number) {
    if (anim || !Number.isInteger(key) || key < 0 || key > 999) {
      if (!anim) setMsg("Use a whole number between 0 and 999 (for ints, hash(n) == n).");
      return;
    }
    const exists = keys.includes(key);
    if (kind === "insert" && exists) {
      const slot = base.idx.indexOf(keys.indexOf(key));
      setMsg(`${key} is already a key (slot ${slot}). Assigning d[${key}] again just replaces the value: no new entry, order unchanged.`);
      return;
    }
    if (kind === "insert" && keys.length >= MAX_KEYS) {
      setMsg("That's enough keys for this picture. Reset to start again.");
      return;
    }
    const resize = kind === "insert" && keys.length >= usable(base.size);
    const table = resize ? placeAll(keys, nextSize(keys.length), mode) : base;
    setAnim({ key, kind, seq: probeSeq(table.idx, keys, key, mode), k: 0, hold: false, resizedFrom: resize ? base.size : null });
    setMsg("");
  }

  function collidingKey(): number {
    if (!keys.length) return 3;
    const target = keys[keys.length - 1];
    const size = keys.length >= usable(base.size) ? nextSize(keys.length) : base.size;
    for (let j = 1; j < 60; j++) {
      const k = (target & (size - 1)) + size * j;
      if (k <= 999 && !keys.includes(k)) return k;
    }
    return 999;
  }

  const cur = anim ? anim.seq[anim.k] : null;
  const visited = new Set(anim ? anim.seq.slice(0, anim.k).map((p) => p.slot) : []);
  const avgProbes = keys.length ? base.probes.reduce((a, b) => a + b, 0) / keys.length : 0;

  let narration = msg;
  if (anim && cur) {
    const occ = shown.idx[cur.slot];
    const occKey = occ === -1 ? null : keys[occ];
    const prev = anim.k > 0 ? anim.seq[anim.k - 1].slot : null;
    const head =
      anim.k === 0
        ? `${anim.resizedFrom ? `Table was ${usable(anim.resizedFrom)}/${anim.resizedFrom} full, so it was rebuilt with ${shown.size} slots and every key re-inserted. ` : ""}hash(${anim.key}) = ${anim.key}, and ${anim.key} & ${mask} = slot ${cur.slot}.`
        : mode === "linear"
          ? `Probe ${anim.k}: try the next slot, ${prev} + 1 = ${cur.slot}.`
          : `Probe ${anim.k}: perturb >>= 5 gives ${cur.perturb}; next slot = (5·${prev} + ${cur.perturb} + 1) & ${mask} = ${cur.slot}.`;
    const tail =
      occKey === null
        ? anim.kind === "insert"
          ? " Empty: store it here."
          : " Empty: the key isn't in the dict."
        : occKey === anim.key
          ? " Same key: found it."
          : ` Taken by ${occKey}: collision, keep probing.`;
    narration = head + tail;
  }

  const n = keys.length;
  const draftNum = Number(draft);

  return (
    <Figure
      title="Inside a dict: hash, probe, resize"
      caption={
        <>
          For an int, <code>hash(n) == n</code>, and the slot is <code>hash &amp; (size − 1)</code>. Colliding keys follow a probe sequence to the next
          free slot. When the table is 2/3 full, CPython builds a bigger one and re-inserts everything. Real dicts are <em>compact</em>: the slots only
          hold small indices into a dense entries array kept in insertion order.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-[13px] font-medium text-zinc-700">
              key
              <input
                type="number"
                min={0}
                max={999}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") start("insert", draftNum);
                }}
                className="ml-2 w-20 rounded-lg border border-zinc-300 bg-white px-2 py-1 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </label>
            <Button variant="primary" onClick={() => start("insert", draftNum)} disabled={anim !== null}>
              d[key] = …
            </Button>
            <Button onClick={() => start("lookup", draftNum)} disabled={anim !== null}>
              key in d
            </Button>
            <Button
              onClick={() => {
                const k = collidingKey();
                setDraft(String(k));
                start("insert", k);
              }}
              disabled={anim !== null || n >= MAX_KEYS}
            >
              Insert a colliding key
            </Button>
            <Button
              onClick={() => {
                let k = Math.floor(Math.random() * 200);
                while (keys.includes(k)) k = Math.floor(Math.random() * 200);
                setDraft(String(k));
                start("insert", k);
              }}
              disabled={anim !== null || n >= MAX_KEYS}
            >
              Random key
            </Button>
            <div className="flex-1" />
            <Button
              variant="ghost"
              onClick={() => {
                setKeys(START_KEYS);
                setAnim(null);
                setMsg("Reset. Try inserting 3, 11 and 19.");
              }}
            >
              Reset
            </Button>
          </div>
          <ControlGrid cols={2}>
            <Segmented
              label="Collision strategy"
              value={mode}
              onChange={(m) => {
                if (!anim) setMode(m);
              }}
              options={[
                { value: "cpython", label: "CPython perturbation" },
                { value: "linear", label: "Linear probing" },
              ]}
            />
            <Readouts cols={4}>
              <Readout label="len(d)" value={n} />
              <Readout label="slots" value={shown.size} sub={`resize at ${usable(shown.size) + 1}`} />
              <Readout label="load" value={fmt(n / shown.size, 2)} />
              <Readout label="avg extra probes" value={fmt(avgProbes, 2)} />
            </Readouts>
          </ControlGrid>
        </div>
      }
    >
      <Narration>{narration || "…"}</Narration>
      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">index table ({shown.size} slots)</div>
          <div key={shown.size} className="pi-pop grid grid-cols-8 gap-1.5">
            {shown.idx.map((e, slot) => {
              const k = e === -1 ? null : keys[e];
              const isCur = cur?.slot === slot;
              const wasVisited = visited.has(slot);
              const final = anim?.hold && isCur;
              const cls = final
                ? anim?.kind === "insert" || k === anim?.key
                  ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-300"
                  : "border-rose-400 bg-rose-50 ring-2 ring-rose-200"
                : isCur
                  ? "border-orange-500 bg-orange-50 ring-2 ring-orange-300"
                  : wasVisited
                    ? "border-orange-300 bg-orange-50/60"
                    : k !== null
                      ? "border-sky-300 bg-sky-50"
                      : "border-dashed border-zinc-300 bg-white";
              const extra = e === -1 ? 0 : (base.probes[e] ?? 0);
              return (
                <div key={slot} className={`relative flex h-12 flex-col items-center justify-center rounded-lg border transition-colors duration-200 ${cls}`}>
                  <span className="absolute left-1 top-0.5 font-mono text-[9px] text-zinc-400">{slot}</span>
                  {k !== null && <span className="font-mono text-[13px] font-bold text-zinc-900">{k}</span>}
                  {k !== null && <span className="font-mono text-[9px] text-zinc-400">→ #{e}</span>}
                  {k !== null && extra > 0 && !anim?.resizedFrom && (
                    <span className="absolute right-1 top-0.5 font-mono text-[9px] font-semibold text-orange-600">+{extra}</span>
                  )}
                  {isCur && anim && k === null && <span className="pi-pop font-mono text-[12px] font-bold text-orange-700">{anim.key}?</span>}
                </div>
              );
            })}
          </div>
        </div>
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">entries array (insertion order)</div>
          <div className="space-y-1">
            {keys.length === 0 && <div className="text-xs text-zinc-400">empty</div>}
            {keys.map((k, e) => (
              <div key={k} className="pi-pop flex items-center gap-3 rounded-md bg-zinc-50 px-2.5 py-1 font-mono text-[12px] ring-1 ring-zinc-200">
                <span className="w-6 text-zinc-400">#{e}</span>
                <span className="text-zinc-500">hash {k}</span>
                <span className="font-semibold text-zinc-900">key {k}</span>
                <span className="text-zinc-400">value …</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Membership race: x in list vs x in set.
// ------------------------------------------------------------------

const RACE_N = 24;
const SET_SLOTS = 32;
const RACE_VALUES: number[] = (() => {
  const rng = mulberry32(17);
  const out: number[] = [];
  while (out.length < RACE_N) {
    const v = Math.floor(rng() * 100);
    if (!out.includes(v)) out.push(v);
  }
  return out;
})();
const RACE_SET: (number | null)[] = (() => {
  const t: (number | null)[] = new Array(SET_SLOTS).fill(null);
  for (const v of RACE_VALUES) {
    let i = v & (SET_SLOTS - 1);
    while (t[i] !== null) i = (i + 1) & (SET_SLOTS - 1);
    t[i] = v;
  }
  return t;
})();

function setProbes(x: number): number[] {
  let i = x & (SET_SLOTS - 1);
  const seq = [i];
  while (RACE_SET[i] !== null && RACE_SET[i] !== x) {
    i = (i + 1) & (SET_SLOTS - 1);
    seq.push(i);
  }
  return seq;
}

type Race = { target: number; tick: number };

const sup = (e: number) => `10${"⁰¹²³⁴⁵⁶⁷⁸⁹"[e] ?? ""}`;

export function MembershipRace() {
  const [race, setRace] = useState<Race | null>(null);
  const [logN, setLogN] = useState(4);

  const listAt = race ? RACE_VALUES.indexOf(race.target) : -1;
  const listSteps = race ? (listAt >= 0 ? listAt + 1 : RACE_N) : 0;
  const sProbes = race ? setProbes(race.target) : [];
  const setSteps = sProbes.length + 1; // hash, then compare in each probed slot
  const done = race !== null && race.tick >= Math.max(listSteps, setSteps) + 1;

  useInterval(race !== null && !done, 150, () => {
    if (race) setRace({ ...race, tick: race.tick + 1 });
  });

  const t = race?.tick ?? 0;
  const listCursor = race ? Math.min(t, listSteps) - 1 : -1;
  const listDone = race !== null && t >= listSteps;
  const sPhase = race ? Math.min(t, setSteps) : 0; // 1 = hashed, 2.. = probing
  const setDone = race !== null && t >= setSteps;
  const setCursor = sPhase >= 2 ? sProbes[sPhase - 2] : -1;

  const n = 10 ** logN;
  const listHit = n / 2;

  function go(present: boolean) {
    const target = present ? RACE_VALUES[Math.floor(Math.random() * RACE_N)] : (() => {
      let v = 100 + Math.floor(Math.random() * 50);
      while (RACE_VALUES.includes(v)) v++;
      return v;
    })();
    setRace({ target, tick: 0 });
  }

  return (
    <Figure
      title="Race: x in list vs x in set"
      caption={
        <>
          The list has to compare <code>x</code> against elements one by one. The set computes <code>hash(x)</code>, jumps straight to one slot and
          compares there. Then drag n: the list&apos;s cost grows in a straight line on this log-log chart; the set&apos;s stays flat.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => go(true)}>
              Race: x is present
            </Button>
            <Button onClick={() => go(false)}>Race: x is missing</Button>
          </div>
          <ControlGrid cols={2}>
            <Slider label="n (container size)" value={logN} min={1} max={7} step={1} onChange={setLogN} format={(v) => `${(10 ** v).toLocaleString("en-US")}`} />
            <Readouts cols={3}>
              <Readout label="list: avg hit" value={`${listHit.toLocaleString("en-US")}`} sub="comparisons" color={C.orange} />
              <Readout label="list: miss" value={n.toLocaleString("en-US")} sub="comparisons" color={C.orange} />
              <Readout label="set" value="≈ 1" sub="hash + compare" color={C.blue} />
            </Readouts>
          </ControlGrid>
        </div>
      }
    >
      <Narration>
        {!race
          ? "Start a race. Both containers hold the same 24 numbers."
          : done
            ? listAt >= 0
              ? `Set: ${setSteps} steps (hash, then ${sProbes.length} slot check${sProbes.length > 1 ? "s" : ""}). List: ${listSteps} comparisons, because ${race.target} sits at index ${listAt}.`
              : `${race.target} is missing. The set knows after ${setSteps} steps (it reached an empty slot); the list had to check all ${RACE_N} elements.`
            : `Looking for ${race.target} …`}
      </Narration>
      <div className="mt-4 space-y-5">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-[12px] font-semibold text-zinc-700">
            <span className="font-mono">x in lst</span>
            <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[11px] text-orange-700 ring-1 ring-orange-200">
              {race ? `${Math.max(0, Math.min(t, listSteps))} comparisons` : "O(n)"}
            </span>
            {listDone && <span className="pi-pop text-[11px] font-semibold text-zinc-500">{listAt >= 0 ? "found ✓" : "not found ✗"}</span>}
          </div>
          <div className="flex flex-wrap gap-1">
            {RACE_VALUES.map((v, i) => {
              const cls =
                listDone && i === listAt
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : i === listCursor && !listDone
                    ? "border-orange-500 bg-orange-100 text-orange-900 ring-2 ring-orange-300"
                    : i < listCursor || (listDone && i < listSteps)
                      ? "border-orange-200 bg-orange-50 text-orange-800"
                      : "border-zinc-200 bg-white text-zinc-700";
              return (
                <span key={i} className={`flex h-8 w-9 items-center justify-center rounded-md border font-mono text-[12px] font-semibold transition-colors duration-150 ${cls}`}>
                  {v}
                </span>
              );
            })}
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[12px] font-semibold text-zinc-700">
            <span className="font-mono">x in s</span>
            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] text-sky-700 ring-1 ring-sky-200">{race ? `${sPhase} steps` : "O(1) average"}</span>
            {race && sPhase >= 1 && (
              <span className="pi-pop font-mono text-[11px] font-normal text-zinc-500">
                hash({race.target}) & 31 = {race.target & 31}
              </span>
            )}
            {setDone && <span className="pi-pop text-[11px] font-semibold text-zinc-500">{RACE_SET[sProbes[sProbes.length - 1]] === race?.target ? "found ✓" : "empty slot → not found ✗"}</span>}
          </div>
          <div className="grid grid-cols-8 gap-1 sm:grid-cols-16">
            {RACE_SET.map((v, i) => {
              const hitSlot = setDone && i === sProbes[sProbes.length - 1];
              const cls =
                hitSlot && v === race?.target
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : hitSlot
                    ? "border-rose-400 bg-rose-50 text-rose-700"
                    : i === setCursor
                      ? "border-sky-500 bg-sky-100 ring-2 ring-sky-300"
                      : v === null
                        ? "border-dashed border-zinc-200 bg-white text-zinc-300"
                        : "border-zinc-200 bg-white text-zinc-700";
              return (
                <span key={i} className={`flex h-8 items-center justify-center rounded-md border font-mono text-[11px] font-semibold transition-colors duration-150 ${cls}`}>
                  {v ?? "·"}
                </span>
              );
            })}
          </div>
        </div>
        <div className="mx-auto max-w-xl">
          <Plot
            x={[1, 7]}
            y={[0, 7.4]}
            height={250}
            xTicks={[1, 2, 3, 4, 5, 6, 7]}
            yTicks={[0, 1, 2, 3, 4, 5, 6, 7]}
            formatX={(v) => sup(v)}
            formatY={(v) => sup(v)}
            xLabel="n (log scale)"
            yLabel="comparisons (log)"
            ariaLabel="Operations for list versus set membership as n grows, log-log"
          >
            {(s) => (
              <>
                <Polyline s={s} points={[[1, 1], [7, 7]]} color={C.orange} width={2.5} />
                <Polyline s={s} points={[[1, 1 - Math.log10(2)], [7, 7 - Math.log10(2)]]} color={C.orange} width={2} dash="5 4" />
                <Polyline s={s} points={[[1, 0.03], [7, 0.03]]} color={C.blue} width={2.5} />
                <VLine s={s} x={logN} color={C.faint} />
                <Dot s={s} x={logN} y={logN} color={C.orange} />
                <Dot s={s} x={logN} y={logN - Math.log10(2)} color={C.orange} />
                <Dot s={s} x={logN} y={0.03} color={C.blue} />
                <Label s={s} x={logN} y={logN} dx={-8} dy={-8} anchor="end" color={C.orange}>
                  {`${n.toLocaleString("en-US")} vs 1`}
                </Label>
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "list, x missing (n)", color: C.orange },
              { label: "list, x present (n/2 on average)", color: C.orange, dash: true },
              { label: "set / dict (≈ 1)", color: C.blue },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}
