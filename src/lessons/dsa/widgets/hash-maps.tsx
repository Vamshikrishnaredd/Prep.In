"use client";

import { useMemo, useState } from "react";
import { Dot, FnPath, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { mulberry32, newSeed, randInt } from "@/lib/rng";
import { ArrayStrip, CodeTrace, OpCounter, Presets, TextField, groupDigits, pow10 } from "./_shared-a";

// ------------------------------------------------------------------
// 1. Two-sum with a hash map.
// ------------------------------------------------------------------

const HS_NUMS = [11, 3, 8, 15, 6, 2, 9, 4];

type HStep = { i: number; kind: "miss" | "store" | "hit" | "none"; need: number; seen: [number, number][] };

function hashTwoSumTrace(nums: readonly number[], target: number): HStep[] {
  const out: HStep[] = [];
  const seen = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) {
      out.push({ i, kind: "hit", need, seen: [...seen.entries()] });
      return out;
    }
    out.push({ i, kind: "miss", need, seen: [...seen.entries()] });
    seen.set(nums[i], i);
    out.push({ i, kind: "store", need, seen: [...seen.entries()] });
  }
  out.push({ i: nums.length, kind: "none", need: NaN, seen: [...seen.entries()] });
  return out;
}

function bruteChecks(nums: readonly number[], target: number): number {
  let c = 0;
  for (let i = 0; i < nums.length; i++)
    for (let j = i + 1; j < nums.length; j++) {
      c++;
      if (nums[i] + nums[j] === target) return c;
    }
  return c;
}

const HS_CODE = `def two_sum(nums, target):
    seen = {}                     # value -> index
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:          # quick on average
            return seen[need], i
        seen[x] = i               # write AFTER asking
    return None`;

const HS_LINES: Record<HStep["kind"], number[]> = { miss: [3, 4, 5], hit: [4, 5, 6], store: [7], none: [8] };

export function TwoSumHash() {
  const nums = HS_NUMS;
  const [target, setTarget] = useState(13);
  const steps = useMemo(() => hashTwoSumTrace(nums, target), [nums, target]);
  const bf = useMemo(() => bruteChecks(nums, target), [nums, target]);
  const st = useStepper(steps.length, { interval: 750 });
  const cur = steps[st.i];
  const lookups = steps.slice(0, st.i + 1).filter((x) => x.kind === "miss" || x.kind === "hit").length;
  const hitIdx = cur.kind === "hit" ? cur.seen.find(([k]) => k === cur.need)?.[1] : undefined;
  const x = nums[cur.i];

  const colors = nums.map((_, k) => {
    if (cur.kind === "hit" && (k === cur.i || k === hitIdx)) return C.green;
    if (k === cur.i && cur.kind !== "none") return C.blue;
    if (k < cur.i || (k === cur.i && cur.kind === "store")) return "#a1a1aa";
    return null;
  });

  const story =
    cur.kind === "miss"
      ? `x = ${x}. It needs ${target} − ${x} = ${cur.need}. Is ${cur.need} in the table? ${cur.seen.length ? "No" : "The table is empty, so no"}.`
      : cur.kind === "store"
        ? `Write down ${x} → box ${cur.i}, so later values can find it. The table now has ${cur.seen.length} entr${cur.seen.length === 1 ? "y" : "ies"}.`
        : cur.kind === "hit"
          ? `x = ${x} needs ${cur.need}, and ${cur.need} is in the table, from box ${hitIdx}! Answer (${hitIdx}, ${cur.i}) after ${lookups} lookups. Trying pairs one by one takes ${bf} sums.`
          : `Checked every value: no pair adds up to ${target}. That was ${nums.length} lookups. Trying pairs takes all ${(nums.length * (nums.length - 1)) / 2} sums.`;

  return (
    <Figure
      title="Two-sum in one pass with a hash map"
      caption={
        <>
          For each value x, ask the table: &quot;have I already seen target − x?&quot;. Each question costs O(1) on average, so one walk costs O(n).
          Try target 16: the 8 cannot pair with itself, because we ask <em>before</em> we write it down.
        </>
      }
      controls={
        <div className="space-y-4">
          <Slider
            label="Target"
            value={target}
            min={3}
            max={30}
            step={1}
            onChange={(v) => {
              setTarget(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <ArrayStrip values={nums} colors={colors} pointers={cur.kind === "none" ? [] : [{ i: cur.i, label: "i", color: C.blue }]} topLanes={1} />
      </div>
      <div className="mt-4 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
            <span>seen = {"{"} value → box {"}"}</span>
            {cur.kind !== "none" && cur.kind !== "store" && (
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono normal-case tracking-normal text-zinc-700">
                lookup {cur.need}
              </span>
            )}
          </div>
          <div className="flex min-h-[7.5rem] flex-wrap content-start gap-2 rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
            {cur.seen.length === 0 && <span className="text-sm text-zinc-400">(empty)</span>}
            {cur.seen.map(([k, v]) => {
              const hit = cur.kind === "hit" && k === cur.need;
              const fresh = cur.kind === "store" && v === cur.i;
              return (
                <span
                  key={k}
                  className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 font-mono text-[14px] font-semibold transition-colors duration-300 ${fresh ? "pi-pop" : ""}`}
                  style={{
                    borderColor: hit ? C.green : fresh ? C.blue : "#e4e4e7",
                    background: hit ? mix(C.green, "#ffffff", 0.8) : "#ffffff",
                  }}
                >
                  {k}
                  <span className="text-zinc-400">→</span>
                  <span className="text-zinc-500">{v}</span>
                </span>
              );
            })}
            {cur.kind === "miss" && (
              <span key={`ghost${cur.i}`} className="pi-pop inline-flex items-center gap-1 rounded-lg border-2 border-dashed border-rose-300 px-2.5 py-1 font-mono text-[14px] text-rose-600">
                {cur.need}? ✗
              </span>
            )}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <OpCounter label="Table lookups" value={lookups} color={C.blue} max={(nums.length * (nums.length - 1)) / 2} sub="one per value, at most n" />
            <OpCounter label="Pairs tried" value={bf} color={C.orange} max={(nums.length * (nums.length - 1)) / 2} sub="for the same answer" />
          </div>
        </div>
        <CodeTrace code={HS_CODE} active={HS_LINES[cur.kind]} size="xs" />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Group anagrams: words fly into buckets by key.
// ------------------------------------------------------------------

const WORDS = ["eat", "tea", "tan", "ate", "nat", "bat", "listen", "tab", "silent", "enlist"];

function sortedKey(w: string) {
  return w.split("").sort().join("");
}
function countKey(w: string) {
  const m = new Map<string, number>();
  for (const ch of w) m.set(ch, (m.get(ch) ?? 0) + 1);
  return [...m.entries()]
    .sort((p, q) => (p[0] < q[0] ? -1 : 1))
    .map(([ch, c]) => `${ch}${c}`)
    .join("");
}

const GROUP_COLORS = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green];

export function GroupAnagrams() {
  const [mode, setMode] = useState<"sorted" | "count">("sorted");
  const st = useStepper(WORDS.length + 1, { interval: 900 });
  const done = st.i; // number of words processed
  const keyOf = mode === "sorted" ? sortedKey : countKey;
  const allKeys: string[] = [];
  for (const w of WORDS) {
    const k = keyOf(w);
    if (!allKeys.includes(k)) allKeys.push(k);
  }
  const buckets = new Map<string, number[]>();
  for (let k = 0; k < done; k++) {
    const key = keyOf(WORDS[k]);
    buckets.set(key, [...(buckets.get(key) ?? []), k]);
  }
  const curWord = done > 0 ? WORDS[done - 1] : null;
  const curKey = curWord ? keyOf(curWord) : null;
  const colorOf = (key: string) => GROUP_COLORS[allKeys.indexOf(key) % GROUP_COLORS.length];
  const isNewBucket = curKey !== null && (buckets.get(curKey)?.length ?? 0) === 1;

  const story =
    done === 0
      ? `Anagrams use the same letters. So give each word a label that ignores order: ${mode === "sorted" ? "its letters sorted" : "its letter counts"}. Words with the same label go into the same group.`
      : done === WORDS.length && st.atEnd
        ? `All ${WORDS.length} words are in ${buckets.size} groups after one walk. With n words of k letters: O(n · k log k) with sorted labels, O(n · k) with counts.`
        : `"${curWord}" → key "${curKey}". ${isNewBucket ? "No group has that label yet, so a new list starts." : `That label exists, so "${curWord}" joins its anagrams.`}`;

  return (
    <Figure
      title="Group anagrams: one label, one group"
      caption="Each word gets a label, the key. A dict keeps one list per key. Switch the key type: the groups are the same, but counting letters needs no sorting of the word."
      controls={
        <div className="space-y-3">
          <Segmented
            size="sm"
            label="Key"
            value={mode}
            onChange={(v) => setMode(v)}
            options={[
              { value: "sorted", label: "''.join(sorted(word))" },
              { value: "count", label: "letter counts" },
            ]}
          />
          <StepControls stepper={st} label={`${done} of ${WORDS.length} words placed`} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {WORDS.map((w, k) => (
          <span
            key={w}
            className={`rounded-lg border-2 px-2.5 py-1 font-mono text-[13.5px] font-semibold transition-all duration-300 ${k < done ? "opacity-35" : ""}`}
            style={{
              borderColor: k === done - 1 ? colorOf(keyOf(w)) : "#e4e4e7",
              background: k === done - 1 ? mix(colorOf(keyOf(w)), "#ffffff", 0.82) : "#ffffff",
            }}
          >
            {w}
          </span>
        ))}
      </div>
      {curWord && curKey && (
        <div key={`${done}-${mode}`} className="pi-pop mt-3 flex flex-wrap items-center gap-2 font-mono text-[14px]">
          <span className="font-semibold text-zinc-900">&quot;{curWord}&quot;</span>
          <span className="text-zinc-400">→ {mode === "sorted" ? "sorted" : "count"} →</span>
          <span className="rounded-md px-2 py-0.5 font-semibold text-white" style={{ background: colorOf(curKey) }}>
            {curKey}
          </span>
        </div>
      )}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {[...buckets.entries()].map(([key, idxs]) => (
          <div
            key={key}
            className="pi-pop rounded-xl border-2 p-2.5 transition-colors duration-300"
            style={{ borderColor: key === curKey ? colorOf(key) : "#e4e4e7" }}
          >
            <div className="font-mono text-[12px] font-semibold" style={{ color: colorOf(key) }}>
              groups[&quot;{key}&quot;]
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {idxs.map((k) => (
                <span key={k} className="pi-pop rounded-md px-2 py-0.5 font-mono text-[13px] font-semibold text-white" style={{ background: colorOf(key) }}>
                  {WORDS[k]}
                </span>
              ))}
            </div>
          </div>
        ))}
        {buckets.size === 0 && <div className="rounded-xl border border-dashed border-zinc-300 p-4 text-center text-sm text-zinc-400 sm:col-span-2">groups = {"{}"}</div>}
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Valid anagram: counting with a dict.
// ------------------------------------------------------------------

function counts(s: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const ch of s.toLowerCase()) if (ch !== " ") m.set(ch, (m.get(ch) ?? 0) + 1);
  return m;
}

export function AnagramCounter() {
  const [a, setA] = useState("listen");
  const [b, setB] = useState("silent");
  const ca = counts(a);
  const cb = counts(b);
  const letters = [...new Set([...ca.keys(), ...cb.keys()])].sort();
  const maxC = Math.max(1, ...letters.map((ch) => Math.max(ca.get(ch) ?? 0, cb.get(ch) ?? 0)));
  const bad = letters.filter((ch) => (ca.get(ch) ?? 0) !== (cb.get(ch) ?? 0));
  const ok = bad.length === 0 && letters.length > 0;

  return (
    <Figure
      title="Counting with a dict: valid anagram"
      caption="Two words are anagrams when every letter has the same count in both. This figure ignores spaces and capital letters. Top bars count the first word, bottom bars the second. Red letters differ. Time O(n), space O(k) for k different characters."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <TextField label="First string" value={a} onChange={setA} maxLength={24} />
            <TextField label="Second string" value={b} onChange={setB} maxLength={24} />
          </ControlGrid>
          <Presets
            label="Try"
            items={["dormitory / dirty room", "anagram / nagaram", "rat / car", "aab / abb"]}
            onPick={(v) => {
              const [x, y] = v.split(" / ");
              setA(x);
              setB(y);
            }}
          />
        </div>
      }
    >
      <Narration>
        {letters.length === 0
          ? "Type two strings."
          : ok
            ? `Every count matches (${letters.length} different characters): anagrams. Without spaces and capitals, Counter(s) == Counter(t) is True.`
            : `Not anagrams: ${bad.map((ch) => `'${ch}' appears ${ca.get(ch) ?? 0}× vs ${cb.get(ch) ?? 0}×`).join(", ")}.`}
      </Narration>
      <div className="mt-4 overflow-x-auto">
        <div className="mx-auto flex min-w-max justify-center gap-1.5">
          {letters.map((ch) => {
            const x = ca.get(ch) ?? 0;
            const y = cb.get(ch) ?? 0;
            const mismatch = x !== y;
            return (
              <div key={ch} className="flex w-8 flex-col items-center">
                <div className="flex h-24 w-6 flex-col justify-end">
                  <div className="rounded-t-md transition-[height] duration-300" style={{ height: `${(x / maxC) * 100}%`, background: C.blue }} />
                </div>
                <div className="text-[10px] font-mono text-zinc-500">{x}</div>
                <div
                  className={`my-0.5 flex size-7 items-center justify-center rounded-md font-mono text-[14px] font-bold ${mismatch ? "bg-rose-100 text-rose-700 ring-1 ring-rose-300" : "bg-zinc-100 text-zinc-800"}`}
                >
                  {ch}
                </div>
                <div className="text-[10px] font-mono text-zinc-500">{y}</div>
                <div className="flex h-24 w-6 flex-col justify-start">
                  <div className="rounded-b-md transition-[height] duration-300" style={{ height: `${(y / maxC) * 100}%`, background: C.orange }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <Legend
        className="mt-3 justify-center"
        items={[
          { label: "count in first string", color: C.blue, shape: "box" },
          { label: "count in second string", color: C.orange, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Collisions: chaining, load factor, resizing, adversarial keys.
// ------------------------------------------------------------------

const MAX_KEYS = 30;
const INITIAL_KEYS = (() => {
  const rng = mulberry32(4);
  const out: number[] = [];
  while (out.length < 6) {
    const k = randInt(rng, 0, 100);
    if (!out.includes(k)) out.push(k);
  }
  return out;
})();

export function CollisionLab() {
  const [keys, setKeys] = useState<number[]>(INITIAL_KEYS);
  const [m, setM] = useState(8);
  const [autoResize, setAutoResize] = useState(true);
  const [look, setLook] = useState<number | null>(null);
  const [event, setEvent] = useState("Six keys, each in bucket k mod 8 (the remainder after dividing by 8). Click a key to look it up and count the comparisons.");

  const buckets: number[][] = Array.from({ length: m }, () => []);
  for (const k of keys) buckets[k % m].push(k);
  const alpha = keys.length / m;
  const longest = Math.max(0, ...buckets.map((b) => b.length));
  const avgHit = keys.length ? buckets.reduce((acc, b) => acc + (b.length * (b.length + 1)) / 2, 0) / keys.length : 0;
  const lookBucket = look === null ? -1 : look % m;
  const lookPos = look === null ? -1 : buckets[lookBucket].indexOf(look);
  const lookCost = look === null ? 0 : lookPos >= 0 ? lookPos + 1 : buckets[lookBucket].length;

  function insert(k: number, why: string) {
    if (keys.length >= MAX_KEYS || keys.includes(k)) return;
    const next = [...keys, k];
    setLook(null);
    if (autoResize && next.length / m > 0.75 && m < 32) {
      setM(m * 2);
      setKeys(next);
      setEvent(`${why} The load factor would pass 0.75, so the table doubled to ${m * 2} buckets. Every key moved to bucket k mod ${m * 2}. This O(n) move is rare, so its cost is shared over many adds.`);
    } else {
      setKeys(next);
      setEvent(`${why} h(${k}) = ${k} mod ${m} = ${k % m}, so it joins bucket ${k % m}. That list now has ${buckets[k % m].length + 1} key(s).`);
    }
  }

  function randomKey() {
    const rng = mulberry32(newSeed());
    for (let t = 0; t < 50; t++) {
      const k = randInt(rng, 0, 100);
      if (!keys.includes(k)) {
        insert(k, `Inserted ${k}.`);
        return;
      }
    }
  }

  function adversarial() {
    // If this key makes the table double, aim at the new table, so it still lands in bucket 0.
    const size = autoResize && (keys.length + 1) / m > 0.75 && m < 32 ? m * 2 : m;
    let j = 1;
    while (keys.includes(size * j)) j++;
    const k = size * j;
    insert(k, `Adversarial key ${k} (a multiple of ${size}).`);
  }

  function lookup(k: number) {
    setLook(k);
    const b = buckets[k % m];
    const pos = b.indexOf(k);
    setEvent(
      pos >= 0
        ? `get(${k}): go to bucket ${k % m}, then compare along its list until we find it: ${pos + 1} comparison${pos ? "s" : ""}.`
        : `get(${k}): bucket ${k % m} holds ${b.length} key${b.length === 1 ? "" : "s"}; all compared, not found: ${b.length} comparison${b.length === 1 ? "" : "s"}.`,
    );
  }

  return (
    <Figure
      title="Inside a hash table: collisions, fullness and resizing"
      caption={
        <>
          Keys with the same bucket number form a short list, a chain. α = n/m is the load factor: keys per bucket. If keys spread well and α stays
          small, a lookup is O(1) on average. <strong>Adversarial key</strong> adds a multiple of the bucket count. Switch resizing off and press it a few
          times: one chain keeps growing. If all keys sat there, a lookup would read them all: O(n).
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={randomKey} disabled={keys.length >= MAX_KEYS}>
              Insert random key
            </Button>
            <Button onClick={adversarial} disabled={keys.length >= MAX_KEYS}>
              Adversarial key
            </Button>
            <Button
              onClick={() => {
                const absent = Array.from({ length: 100 }, (_, k) => k).filter((k) => !keys.includes(k));
                const rng = mulberry32(newSeed());
                lookup(absent[randInt(rng, 0, absent.length)]);
              }}
            >
              Look up a missing key
            </Button>
            <div className="flex-1" />
            <Toggle label="Resize at α > 0.75" checked={autoResize} onChange={setAutoResize} />
            <Button
              variant="ghost"
              onClick={() => {
                setKeys(INITIAL_KEYS);
                setM(8);
                setLook(null);
                setEvent("Reset to six keys and 8 buckets.");
              }}
            >
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Keys n / buckets m" value={`${keys.length} / ${m}`} />
            <Readout label="Load factor α" value={fmt(alpha, 2)} color={alpha > 0.75 ? C.orange : C.green} />
            <Readout label="Longest chain" value={longest} color={longest > 4 ? C.red : undefined} />
            <Readout label="Comparisons per hit" value={fmt(avgHit, 2)} sub={`even spread ≈ 1 + α/2 = ${fmt(1 + alpha / 2, 2)}`} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {event}
        {look !== null && <span className="ml-1 font-semibold">Cost: {lookCost}.</span>}
      </Narration>
      <div className={`mt-4 grid gap-x-6 gap-y-1 ${m > 8 ? "md:grid-cols-2" : ""}`}>
        {buckets.map((b, h) => (
          <div key={`${m}-${h}`} className="flex min-h-8 items-center gap-2">
            <span
              className={`w-9 shrink-0 rounded-md py-0.5 text-center font-mono text-[11.5px] font-semibold ${h === lookBucket ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-500"}`}
            >
              [{h}]
            </span>
            <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-0.5">
              {b.length === 0 && <span className="text-[11px] text-zinc-300">empty</span>}
              {b.map((k, pos) => {
                const target = k === look;
                const passed = h === lookBucket && (lookPos < 0 || pos < lookPos);
                return (
                  <span key={k} className="flex items-center gap-1">
                    {pos > 0 && <span className="text-zinc-300">→</span>}
                    <button
                      type="button"
                      onClick={() => lookup(k)}
                      className="pi-pop rounded-md border-2 px-1.5 py-0.5 font-mono text-[12.5px] font-semibold transition-colors duration-300 hover:border-indigo-300"
                      style={{
                        borderColor: target ? C.green : passed ? C.yellow : b.length > 4 ? mix(C.red, "#ffffff", 0.4) : "#e4e4e7",
                        background: target ? mix(C.green, "#ffffff", 0.8) : passed ? mix(C.yellow, "#ffffff", 0.8) : "#ffffff",
                      }}
                    >
                      {k}
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "compared on the way", color: C.yellow, shape: "box" },
          { label: "found", color: C.green, shape: "box" },
          { label: "long chain (> 4)", color: mix(C.red, "#ffffff", 0.4), shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Sets for dedupe: step through, then scale up.
// ------------------------------------------------------------------

const STREAM = [3, 7, 3, 1, 9, 7, 7, 2, 9, 5, 1, 8];

type DedupStep = { k: number; dup: boolean; out: number[]; listCmp: number; setOps: number };

function dedupTrace(xs: readonly number[]): DedupStep[] {
  const out: number[] = [];
  const steps: DedupStep[] = [{ k: -1, dup: false, out: [], listCmp: 0, setOps: 0 }];
  let listCmp = 0;
  let setOps = 0;
  for (let k = 0; k < xs.length; k++) {
    const pos = out.indexOf(xs[k]);
    listCmp += pos >= 0 ? pos + 1 : out.length;
    setOps += 1;
    const dup = pos >= 0;
    if (!dup) out.push(xs[k]);
    steps.push({ k, dup, out: out.slice(), listCmp, setOps });
  }
  return steps;
}

const BIG_N = 3000;
const SAMPLE_EVERY = 25;

/** Cumulative comparisons for `x not in out_list` dedupe on a seeded random stream, sampled every 25 items. */
function bigDedupCurve(): [number, number][] {
  const rng = mulberry32(21);
  const xs = Array.from({ length: BIG_N }, () => randInt(rng, 0, 1500));
  const pos = new Map<number, number>();
  let outLen = 0;
  let cmp = 0;
  const curve: [number, number][] = [[0, 0]];
  for (let k = 0; k < BIG_N; k++) {
    const p = pos.get(xs[k]);
    if (p === undefined) {
      cmp += outLen;
      pos.set(xs[k], outLen);
      outLen++;
    } else cmp += p + 1;
    if ((k + 1) % SAMPLE_EVERY === 0) curve.push([k + 1, cmp]);
  }
  return curve;
}

export function DedupeRace() {
  const [view, setView] = useState<"step" | "scale">("step");
  const steps = useMemo(() => dedupTrace(STREAM), []);
  const st = useStepper(steps.length, { interval: 700 });
  const cur = steps[st.i];
  const curve = useMemo(() => bigDedupCurve(), []);
  const [nIdx, setNIdx] = useState(40);
  const [logY, setLogY] = useState(false);
  const [nAt, listAt] = curve[nIdx];
  const tY = (v: number) => (logY ? Math.log10(Math.max(1, v)) : v);
  const yTop = tY(curve[curve.length - 1][1]) * 1.05;

  const story =
    cur.k < 0
      ? "Keep the first copy of each value, in order. A set answers \"seen it?\" in O(1) on average. A list reads item by item."
      : cur.dup
        ? `${STREAM[cur.k]} is already in the set: drop it. (A list would have read ${cur.out.indexOf(STREAM[cur.k]) + 1} item${cur.out.indexOf(STREAM[cur.k]) ? "s" : ""} to find out.)`
        : `${STREAM[cur.k]} is new: add it to the set and the output. (A list would have read all ${cur.out.length - 1} kept values to be sure.)`;

  return (
    <Figure
      title="Sets remove repeats fast"
      caption="Step through the small row, then switch to Scale up. The list way reads its list for every item, so its work grows much faster than the row. The set way asks once per item."
      controls={
        <div className="space-y-3">
          <Segmented
            size="sm"
            value={view}
            onChange={setView}
            options={[
              { value: "step", label: "Step through" },
              { value: "scale", label: "Scale up" },
            ]}
          />
          {view === "step" ? (
            <StepControls stepper={st} />
          ) : (
            <div className="flex flex-wrap items-end gap-4">
              <div className="min-w-[14rem] flex-1">
                <Slider label="Number of items n" value={nIdx} min={1} max={curve.length - 1} step={1} onChange={setNIdx} format={() => groupDigits(nAt)} />
              </div>
              <Toggle label="Log scale (each step ×10)" checked={logY} onChange={setLogY} />
            </div>
          )}
        </div>
      }
    >
      {view === "step" ? (
        <>
          <Narration>{story}</Narration>
          <div className="mt-3">
            <ArrayStrip
              values={STREAM}
              colors={STREAM.map((_, k) => (k > cur.k ? null : k === cur.k ? (cur.dup ? C.red : C.green) : "#d4d4d8"))}
              dim={STREAM.map((_, k) => k < cur.k)}
              pointers={cur.k >= 0 ? [{ i: cur.k, label: "x", color: C.blue }] : []}
              topLanes={1}
            />
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem]">
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">seen (set) / output (list)</div>
              <div className="flex min-h-10 flex-wrap gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50/60 p-2.5">
                {cur.out.map((v) => (
                  <span key={v} className="pi-pop rounded-md border-2 border-emerald-300 bg-white px-2 py-0.5 font-mono text-[14px] font-semibold">
                    {v}
                  </span>
                ))}
              </div>
              <CodeTrace
                size="xs"
                code={`def dedupe(xs):
    seen, out = set(), []
    for x in xs:
        if x not in seen:     # quick on average
            seen.add(x)
            out.append(x)
    return out`}
                active={cur.k < 0 ? [2] : cur.dup ? [3, 4] : [4, 5, 6]}
              />
            </div>
            <div className="space-y-2">
              <OpCounter label="Set lookups" value={cur.setOps} color={C.blue} max={60} />
              <OpCounter label="List comparisons" value={cur.listCmp} color={C.orange} max={60} sub="if `seen` were a list" />
            </div>
          </div>
        </>
      ) : (
        <>
          <Narration>
            n = {groupDigits(nAt)}: the set does {groupDigits(nAt)} lookups; the list does {groupDigits(listAt)} comparisons, about{" "}
            {fmt(listAt / Math.max(1, nAt), 0)}× more work, and the gap keeps widening.
          </Narration>
          <div className="mt-3">
            <Plot
              x={[0, BIG_N]}
              y={[0, yTop]}
              height={300}
              xLabel="number of items n"
              yLabel={logY ? "operations (log scale)" : "operations"}
              yTicks={logY ? [0, 1, 2, 3, 4, 5, 6] : 5}
              formatY={(v) => (logY ? pow10(v) : v >= 1e6 ? `${fmt(v / 1e6, 1)}M` : v >= 1e3 ? `${fmt(v / 1e3, 0)}k` : String(v))}
              ariaLabel="Total work of the list way and the set way as the number of items grows"
            >
              {(s) => (
                <>
                  <Polyline s={s} points={curve.map(([x, y]) => [x, tY(y)] as [number, number])} color={C.orange} width={2.5} />
                  <FnPath s={s} f={(x) => tY(x)} from={1} color={C.blue} width={2.5} dash="7 4" />
                  <VLine s={s} x={nAt} color={C.muted} />
                  <Dot s={s} x={nAt} y={tY(listAt)} color={C.orange} />
                  <Dot s={s} x={nAt} y={tY(nAt)} color={C.blue} />
                </>
              )}
            </Plot>
            <Legend
              className="mt-2"
              items={[
                { label: "list: `if x not in out`", color: C.orange },
                { label: "set: `if x not in seen`", color: C.blue, dash: true },
              ]}
            />
          </div>
          <Readouts cols={3}>
            <Readout label="Set lookups" value={groupDigits(nAt)} color={C.blue} />
            <Readout label="List comparisons" value={groupDigits(listAt)} color={C.orange} />
            <Readout label="Ratio" value={`${fmt(listAt / Math.max(1, nAt), 0)}×`} />
          </Readouts>
        </>
      )}
    </Figure>
  );
}
