"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { useAnimationFrame } from "@/components/viz/stepper";
import { usePhone } from "@/components/viz/use-phone";
import { C } from "@/components/viz/colors";
import { ArchCanvas, type ArchEdge, type ArchNode, type Packet, type Tone } from "./_shared-b";

// ------------------------------------------------------------------
// Figure 1: walk the letter tree
// ------------------------------------------------------------------

type Word = { w: string; n: number };

const START_WORDS: Word[] = [
  { w: "tea", n: 50 },
  { w: "toy", n: 40 },
  { w: "ten", n: 30 },
  { w: "team", n: 20 },
  { w: "top", n: 10 },
];
const KEYS = ["t", "e", "a", "o", "y", "n", "m", "p"];

const TREE: { p: string; x: number; y: number; from?: string }[] = [
  { p: "", x: 160, y: 20 },
  { p: "t", x: 160, y: 68, from: "" },
  { p: "te", x: 90, y: 116, from: "t" },
  { p: "to", x: 232, y: 116, from: "t" },
  { p: "tea", x: 48, y: 168, from: "te" },
  { p: "ten", x: 126, y: 168, from: "te" },
  { p: "toy", x: 196, y: 168, from: "to" },
  { p: "top", x: 268, y: 168, from: "to" },
  { p: "team", x: 48, y: 218, from: "tea" },
];

/** The best k words that begin with `prefix`: biggest count first, equal counts a to z. */
function cardFor(prefix: string, words: readonly Word[], k: number): Word[] {
  return words
    .filter((x) => x.w.startsWith(prefix))
    .sort((a, b) => b.n - a.n || a.w.localeCompare(b.w))
    .slice(0, k);
}

/** Is there a word that begins with `next`? */
function leadsSomewhere(next: string, words: readonly Word[]): boolean {
  return words.some((x) => x.w.startsWith(next));
}

/** Work to type `typed` letter by letter. Example: "te" with 5 words -> 10 words read, or 2 cards. */
function readsFor(typed: string, wordCount: number) {
  return { slow: typed.length * wordCount, fast: typed.length };
}

export function LetterTree() {
  // Example: typed "te", k = 2, start counts -> tea 50, ten 30; slow way 10 words, card way 2 cards.
  const [typed, setTyped] = useState("");
  const [words, setWords] = useState<Word[]>(START_WORDS);
  const [pick, setPick] = useState("ten");
  const [k, setK] = useState<2 | 3>(2);

  const card = typed ? cardFor(typed, words, k) : [];
  const reads = readsFor(typed, words.length);
  const picked = words.find((x) => x.w === pick) ?? words[0];
  const setCount = (n: number) => setWords((ws) => ws.map((x) => (x.w === pick ? { ...x, n } : x)));
  const changed = words.some((x, i) => x.n !== START_WORDS[i].n);

  return (
    <Figure
      title="Walk the letter tree"
      caption="Press letters and watch the path light up. Then change one count and see the cards reorder. A double ring marks a whole word; the number is its count."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {KEYS.map((key) => (
              <Button key={key} onClick={() => setTyped((t) => (leadsSomewhere(t + key, words) ? t + key : t))} disabled={!leadsSomewhere(typed + key, words)}>
                {key}
              </Button>
            ))}
            <Button variant="ghost" onClick={() => setTyped((t) => t.slice(0, -1))} disabled={!typed}>
              ⌫ back
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setTyped("");
                setWords(START_WORDS);
                setPick("ten");
                setK(2);
              }}
              disabled={!typed && !changed && pick === "ten" && k === 2}
            >
              Reset
            </Button>
          </div>
          <ControlGrid cols={2}>
            <Segmented label="Change the count of" size="sm" value={pick} onChange={setPick} options={words.map((x) => ({ value: x.w, label: x.w }))} />
            <Slider label={`Searches for “${pick}”`} value={picked.n} onChange={setCount} min={5} max={100} step={5} />
          </ControlGrid>
          <Segmented
            label="Words on each card"
            value={k}
            onChange={setK}
            options={[
              { value: 2, label: "best 2" },
              { value: 3, label: "best 3" },
            ]}
          />
        </div>
      }
    >
      <svg viewBox="0 0 320 240" className="mx-auto block h-auto w-full max-w-md" role="img" aria-label={`Letter tree of tea, toy, ten, team and top. Typed: ${typed || "nothing"}.`}>
        {TREE.map((node) => {
          const parent = TREE.find((q) => q.p === node.from);
          if (!parent) return null;
          const lit = typed.startsWith(node.p);
          return <line key={`l-${node.p}`} x1={parent.x} y1={parent.y} x2={node.x} y2={node.y} stroke={lit ? C.blue : "#d4d4d8"} strokeWidth={lit ? 3 : 1.5} />;
        })}
        {TREE.map((node) => {
          const lit = typed.startsWith(node.p);
          const here = typed === node.p;
          const word = words.find((x) => x.w === node.p);
          return (
            <g key={`n-${node.p}`}>
              <circle cx={node.x} cy={node.y} r={15} fill={here ? C.blue : lit ? "#dbeafe" : "#fff"} stroke={lit ? C.blue : "#a1a1aa"} strokeWidth={1.5} />
              {word && <circle cx={node.x} cy={node.y} r={11.5} fill="none" stroke={here ? "#fff" : lit ? C.blue : "#a1a1aa"} />}
              <text x={node.x} y={node.y + 4} textAnchor="middle" fontSize={node.p ? 13 : 10} fontWeight={700} fill={here ? "#fff" : C.ink}>
                {node.p ? node.p[node.p.length - 1] : "go"}
              </text>
              {word && (
                <text x={node.x + 19} y={node.y + 4} fontSize={11} fill={C.text}>
                  {word.n}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="mt-3">
        <Narration>
          {typed ? (
            <>
              Card for “<strong>{typed}</strong>”: {card.map((x) => `${x.w} (${x.n})`).join(", ")}. {card.length < k ? `Only ${card.length === 1 ? "1 word begins" : `${card.length} words begin`} this way.` : "One look, and the list is ready."}
            </>
          ) : (
            <>Nothing typed yet. Press t.</>
          )}
        </Narration>
      </div>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Letters typed" value={String(typed.length)} />
          <Readout label="Slow way" value={`${reads.slow} words`} color={C.orange} sub="read all 5 at each letter" />
          <Readout label="Card way" value={reads.fast === 1 ? "1 card" : `${reads.fast} cards`} color={C.green} sub="one look at each letter" />
        </Readouts>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 2: how many questions does the browser send?
// ------------------------------------------------------------------

const RHYTHM = [1, 0.6, 1.4, 0.8, 2, 0.9, 1.6, 0.7, 1.2];

type Outcome = "server" | "browser" | "skipped";
type KeyRow = { time: number; box: string; outcome: Outcome };

/** What the box shows after each key: one wrong letter "q" is typed before the last letter, then removed. */
function boxValues(word: string): string[] {
  const out: string[] = [];
  for (let i = 1; i < word.length; i++) out.push(word.slice(0, i));
  const before = word.slice(0, -1);
  out.push(`${before}q`, before, word);
  return out;
}

/**
 * A question leaves only if the next key is more than `wait` ms away. Text asked before can come from the browser's memory.
 * Example: "laptop", gap 200, wait 150, memory on -> 8 keys, 6 to the server, 1 from memory, 1 skipped.
 */
function typeWord(word: string, gap: number, wait: number, memory: boolean): KeyRow[] {
  const values = boxValues(word);
  const asked: string[] = [];
  const rows: KeyRow[] = [];
  let time = 0;
  values.forEach((box, i) => {
    const next = Math.round(gap * RHYTHM[i % RHYTHM.length]);
    const last = i === values.length - 1;
    let outcome: Outcome = "skipped";
    if (last || next > wait) {
      outcome = memory && asked.includes(box) ? "browser" : "server";
      if (outcome === "server") asked.push(box);
    }
    rows.push({ time, box, outcome });
    time += next;
  });
  return rows;
}

const OUTCOME: Record<Outcome, { text: string; color: string }> = {
  server: { text: "▲ ask server", color: C.blue },
  browser: { text: "● from memory", color: C.green },
  skipped: { text: "✕ skipped", color: C.muted },
};

export function QuestionCounter() {
  const [word, setWord] = useState("laptop");
  const [gap, setGap] = useState(200);
  const [wait, setWait] = useState(150);
  const [memory, setMemory] = useState(true);

  const rows = typeWord(word, gap, wait, memory);
  const count = (o: Outcome) => rows.filter((r) => r.outcome === o).length;
  const sent = count("server");
  const fromMemory = count("browser");
  const skipped = count("skipped");

  return (
    <Figure
      title="How many questions do we send?"
      caption="Slide the wait and the typing speed. You type one wrong letter (q) near the end, then press back. The rhythm of the keys is made up."
      controls={
        <div className="space-y-3">
          <Segmented label="Word to type" value={word} onChange={setWord} options={["team", "laptop", "weather"].map((w) => ({ value: w, label: w }))} />
          <ControlGrid cols={2}>
            <Slider label="Browser waits (debounce)" value={wait} onChange={setWait} min={0} max={500} step={50} format={(v) => `${v} ms`} />
            <Slider label="Usual gap between keys" value={gap} onChange={setGap} min={100} max={600} step={50} format={(v) => `${v} ms`} hint="Smaller gap = faster typing." />
          </ControlGrid>
          <Toggle label="Browser remembers answers" checked={memory} onChange={setMemory} />
        </div>
      }
    >
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-zinc-200 text-zinc-500">
            <th className="py-1 font-medium">Time (ms)</th>
            <th className="py-1 font-medium">Box shows</th>
            <th className="py-1 font-medium">What happens</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-zinc-100">
              <td className="py-1 font-mono tabular-nums">{r.time}</td>
              <td className="py-1 font-mono">{r.box}</td>
              <td className="py-1 font-semibold" style={{ color: OUTCOME[r.outcome].color }}>
                {OUTCOME[r.outcome].text}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3">
        <Narration>
          {rows.length} key presses became {sent} {sent === 1 ? "question" : "questions"} to the server. The last one leaves {wait} ms after your last key.
          {skipped === 0 ? " The wait skipped nothing: every gap was longer than the wait." : ""}
        </Narration>
      </div>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="To the server" value={String(sent)} color={C.blue} />
          <Readout label="From browser memory" value={String(fromMemory)} color={C.green} />
          <Readout label="Skipped by the wait" value={String(skipped)} color={C.muted} />
        </Readouts>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 3: follow a letter through the system
// ------------------------------------------------------------------

type Hop = { from: string; to: string; color: string; note: string };
type Run = { hops: Hop[]; i: number; t: number } | null;
type System = { typed: number; version: 1 | 2; shown: string; note: string };

const TARGET = "tea";
const SYSTEM_START: System = { typed: 0, version: 1, shown: "empty", note: "Press “Type a letter”. Then try the late answer and the nightly build." };
const HOP_SECONDS = 0.8;

/** The list on the card for a prefix. Version 2 was built after 30 more searches for "ten". */
function listFor(prefix: string, version: 1 | 2): string {
  const words = START_WORDS.map((x) => (x.w === "ten" && version === 2 ? { ...x, n: 60 } : x));
  return cardFor(prefix, words, 2)
    .map((x) => x.w)
    .join(", ");
}

function typeHops(prefix: string, version: 1 | 2): Hop[] {
  const list = listFor(prefix, version);
  return [
    { from: "browser", to: "lb", color: C.blue, note: `The browser asks: what begins with “${prefix}”?` },
    { from: "lb", to: "server", color: C.blue, note: "The load balancer picks one card server." },
    { from: "server", to: "lb", color: C.green, note: `The server reads one card from memory, version ${version}.` },
    { from: "lb", to: "browser", color: C.green, note: `The answer is back. The box shows: ${list}.` },
  ];
}

function lateHops(version: 1 | 2): Hop[] {
  return [
    { from: "browser", to: "server", color: C.blue, note: "You type t. Question 1 leaves." },
    { from: "browser", to: "server", color: C.violet, note: "You type e. Question 2 leaves before answer 1 is back." },
    { from: "server", to: "browser", color: C.violet, note: `Answer 2 (for “te”) arrives first. The box says “te”, so show: ${listFor("te", version)}.` },
    { from: "server", to: "browser", color: C.red, note: "Answer 1 (for “t”) arrives late. The box says “te”, not “t”. Throw it away." },
  ];
}

const BUILD_HOPS: Hop[] = [
  { from: "server", to: "log", color: C.yellow, note: "During the day, finished searches go into the log. “ten” gets 30 more." },
  { from: "log", to: "counter", color: C.yellow, note: "At night the counter job adds them up: ten is now 60." },
  { from: "counter", to: "builder", color: C.orange, note: "The builder makes a full new set of cards." },
  { from: "builder", to: "server", color: C.orange, note: "Version 2 is loaded next to version 1. Then the server switches." },
];

/** Move the dot on. Returns null when the last hop is done. */
function stepRun(run: Run, dt: number): Run {
  if (!run) return null;
  const t = run.t + dt / HOP_SECONDS;
  if (t < 1) return { ...run, t };
  return run.i + 1 < run.hops.length ? { hops: run.hops, i: run.i + 1, t: 0 } : null;
}

export function LetterJourney() {
  const phone = usePhone();
  const [sys, setSys] = useState<System>(SYSTEM_START);
  const [run, setRun] = useState<Run>(null);
  useAnimationFrame(run !== null, (dt) => setRun((r) => stepRun(r, dt)));

  const busy = run !== null;
  const hop = run ? run.hops[run.i] : null;

  const typeLetter = () => {
    const prefix = TARGET.slice(0, sys.typed + 1);
    setRun({ hops: typeHops(prefix, sys.version), i: 0, t: 0 });
    setSys({ ...sys, typed: sys.typed + 1, shown: listFor(prefix, sys.version), note: `The box holds “${prefix}” and shows: ${listFor(prefix, sys.version)}.` });
  };
  const lateAnswer = () => {
    setRun({ hops: lateHops(sys.version), i: 0, t: 0 });
    setSys({ ...sys, typed: 2, shown: listFor("te", sys.version), note: "The late answer for “t” was thrown away. The list still matches the box, “te”." });
  };
  const build = () => {
    setRun({ hops: BUILD_HOPS, i: 0, t: 0 });
    const prefix = TARGET.slice(0, sys.typed);
    setSys({
      ...sys,
      version: 2,
      shown: prefix ? listFor(prefix, 2) : "empty",
      note: `Version 2 is live. The card for “te” changed from ${listFor("te", 1)} to ${listFor("te", 2)}.${prefix ? " The box shows the new card, as if it asked again." : ""}`,
    });
  };

  const tone = (id: string): Tone => (hop && hop.to === id ? "active" : "normal");
  const at = phone
    ? { browser: [80, 35], lb: [80, 125], server: [80, 215], log: [262, 215], counter: [262, 125], builder: [262, 35] }
    : { browser: [62, 55], lb: [250, 55], server: [460, 55], log: [460, 190], counter: [260, 190], builder: [62, 190] };
  const box = (id: keyof typeof at, w: number) => ({ id, x: at[id][0], y: at[id][1], w, tone: tone(id) });

  const nodes: ArchNode[] = [
    { ...box("browser", phone ? 110 : 108), label: "Browser", kind: "client", color: C.blue },
    { ...box("lb", phone ? 126 : 128), label: "Load balancer", kind: "lb", color: C.violet },
    { ...box("server", phone ? 134 : 140), label: "Card server", sub: `cards v${sys.version}`, kind: "service", color: C.green },
    { ...box("log", 116), label: "Search log", kind: "store", color: C.yellow },
    { ...box("counter", 116), label: "Counter job", kind: "worker", color: C.orange },
    { ...box("builder", 108), label: "Builder", kind: "worker", color: C.orange },
  ];
  const edges: ArchEdge[] = [
    { from: "browser", to: "lb", both: true },
    { from: "lb", to: "server", both: true },
    { from: "server", to: "log", dashed: true },
    { from: "log", to: "counter", dashed: true },
    { from: "counter", to: "builder", dashed: true },
    { from: "builder", to: "server", dashed: true },
  ];
  const packets: Packet[] = run && hop ? [{ id: "p", from: hop.from, to: hop.to, t: Math.min(1, run.t), color: hop.color, r: 6 }] : [];

  return (
    <Figure
      title="Follow a letter through the system"
      caption="Solid lines are the fast path while you type. Dashed lines are the slow path that makes new cards. Press the buttons in any order."
      controls={
        <div className="flex flex-wrap gap-2">
          <Button onClick={typeLetter} disabled={busy || sys.typed >= TARGET.length}>
            Type a letter
          </Button>
          <Button onClick={lateAnswer} disabled={busy}>
            Late answer arrives
          </Button>
          <Button onClick={build} disabled={busy || sys.version === 2}>
            Nightly build
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setRun(null);
              setSys(SYSTEM_START);
            }}
            disabled={sys === SYSTEM_START && !busy}
          >
            Reset
          </Button>
        </div>
      }
    >
      <ArchCanvas width={phone ? 340 : 540} height={phone ? 250 : 225} nodes={nodes} edges={edges} packets={packets} ariaLabel="Browser, load balancer and card server, with a slow path through a search log, a counter job and a builder back to the card server" />
      <div className="mt-3">
        <Narration>{hop ? hop.note : sys.note}</Narration>
      </div>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="In the box" value={sys.typed ? TARGET.slice(0, sys.typed) : "empty"} color={C.blue} />
          <Readout label="List shown" value={busy ? "…" : sys.shown} color={C.green} />
          <Readout label="Card version" value={String(sys.version)} color={C.orange} />
        </Readouts>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 4: hot letters
// ------------------------------------------------------------------

const ALPHA = "abcdefghijklmnopqrstuvwxyz";
// Made-up share of requests by first letter, in tenths of a percent. They add up to 1,000.
const SHARE = [60, 55, 80, 45, 30, 40, 30, 35, 30, 15, 15, 35, 60, 30, 20, 75, 5, 40, 130, 70, 15, 20, 45, 3, 10, 7];

type Group = { from: number; to: number; load: number };

function groupsFrom(cuts: number[]): Group[] {
  return cuts.slice(0, -1).map((from, i) => {
    const to = cuts[i + 1];
    return { from, to, load: SHARE.slice(from, to).reduce((a, b) => a + b, 0) };
  });
}

/** Each server gets (nearly) the same number of letters. Example: 2 servers -> a–m 53%, n–z 47%. */
function byLetters(n: number): Group[] {
  return groupsFrom(Array.from({ length: n + 1 }, (_, i) => Math.round((i * SHARE.length) / n)));
}

/** Ranges of letters, in order, chosen so that the busiest server is as light as it can be. */
function byLoad(n: number): Group[] {
  const sum = [0];
  for (const s of SHARE) sum.push(sum[sum.length - 1] + s);
  // With one server, the busiest load for the first i letters is all of them.
  let best = sum.map((v, i) => ({ worst: v, cuts: [0, i] }));
  for (let servers = 2; servers <= n; servers++) {
    const prev = best;
    best = sum.map((v, i) => {
      let found = { worst: Number.MAX_SAFE_INTEGER, cuts: [0] };
      for (let j = servers - 1; j < i; j++) {
        const worst = Math.max(prev[j].worst, v - sum[j]);
        if (worst < found.worst) found = { worst, cuts: [...prev[j].cuts, i] };
      }
      return found;
    });
  }
  return groupsFrom(best[SHARE.length].cuts);
}

const range = (g: Group) => (g.to - g.from === 1 ? ALPHA[g.from] : `${ALPHA[g.from]}–${ALPHA[g.to - 1]}`);
const percent = (tenths: number) => `${(tenths / 10).toFixed(1)}%`;

export function HotLetters() {
  const [servers, setServers] = useState(4);
  const [mode, setMode] = useState<"letters" | "load">("letters");

  const groups = mode === "letters" ? byLetters(servers) : byLoad(servers);
  const worst = Math.max(...groups.map((g) => g.load));
  const fair = 1000 / servers;
  const scale = worst * 1.05;
  const sShare = SHARE[ALPHA.indexOf("s")];

  return (
    <Figure
      title="Hot letters"
      caption="Choose how many servers, then switch the split rule. The shares per first letter are made up. The dark line on each bar marks a fair share."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Servers" value={servers} onChange={setServers} min={2} max={8} step={1} />
          <Segmented
            label="Split the alphabet by"
            value={mode}
            onChange={setMode}
            options={[
              { value: "letters", label: "equal letters" },
              { value: "load", label: "equal load" },
            ]}
          />
        </ControlGrid>
      }
    >
      <div className="space-y-2">
        {groups.map((g, i) => (
          <div key={i} className="flex items-center gap-2 text-[13px]">
            <div className="w-24 shrink-0 font-medium text-zinc-700">
              {i + 1}: <span className="font-mono">{range(g)}</span>
            </div>
            <div className="relative h-5 min-w-0 flex-1 rounded bg-zinc-100">
              <div className="h-5 rounded" style={{ width: `${((100 * g.load) / scale).toFixed(2)}%`, backgroundColor: g.load === worst ? C.orange : C.blue }} />
              <div className="absolute top-0 h-5 w-0.5" style={{ left: `${((100 * fair) / scale).toFixed(2)}%`, backgroundColor: C.ink }} />
            </div>
            <div className="w-24 shrink-0 text-right font-mono tabular-nums">
              {percent(g.load)}
              {g.load === worst ? " max" : ""}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <Narration>
          The busiest server does {(worst / fair).toFixed(2)} times a fair share.
          {sShare > fair ? ` The letter s alone is ${percent(sShare)}, more than a fair share of ${percent(fair)}. No split between letters can fix that: split s by its second letter.` : ""}
        </Narration>
      </div>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Busiest server" value={percent(worst)} color={C.orange} />
          <Readout label="Fair share" value={percent(fair)} color={C.ink} />
          <Readout label="Busiest ÷ fair" value={`${(worst / fair).toFixed(2)}×`} />
        </Readouts>
      </div>
    </Figure>
  );
}
