"use client";

import { useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { C, mix, textOn } from "@/components/viz/colors";
import { choices, pick, PracticeDrill, ri } from "@/components/viz/drill";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";

/* ------------------------------------------------------------------ */
/* Rule engine (shared by every figure and by the drill)               */
/* ------------------------------------------------------------------ */

type Kind = "fwd" | "back" | "alt" | "opp" | "rev" | "pos";
type Rule = { kind: Kind; k: number };
type Rng = Parameters<typeof ri>[0];

const posOf = (ch: string) => ch.charCodeAt(0) - 64;
const letterOf = (p: number) => String.fromCharCode(64 + p);
const wrap = (p: number) => ((((p - 1) % 26) + 26) % 26) + 1;

function deltaAt(rule: Rule, i: number): number {
  switch (rule.kind) {
    case "fwd":
      return rule.k;
    case "back":
      return -rule.k;
    case "alt":
      return i % 2 === 0 ? 1 : -1;
    case "pos":
      return i + 1;
    default:
      return 0;
  }
}

function encode(word: string, rule: Rule, dir = 1): string {
  if (rule.kind === "rev") return word.split("").reverse().join("");
  return word
    .split("")
    .map((ch, i) =>
      rule.kind === "opp" ? letterOf(27 - posOf(ch)) : letterOf(wrap(posOf(ch) + dir * deltaAt(rule, i))),
    )
    .join("");
}

function ruleName(rule: Rule): string {
  switch (rule.kind) {
    case "fwd":
      return `Shift +${rule.k}`;
    case "back":
      return `Shift −${rule.k}`;
    case "alt":
      return "Alternating +1, −1";
    case "opp":
      return "Opposite letter";
    case "rev":
      return "Reverse the word";
    default:
      return "Shift by position";
  }
}

function ruleExplain(rule: Rule): string {
  switch (rule.kind) {
    case "fwd":
      return `Every letter moves ${rule.k} step${rule.k > 1 ? "s" : ""} forward.`;
    case "back":
      return `Every letter moves ${rule.k} step${rule.k > 1 ? "s" : ""} back.`;
    case "alt":
      return "Letters move +1, −1, +1, −1 ... in turn.";
    case "opp":
      return "Every letter becomes its opposite: position 27 − n.";
    case "rev":
      return "The word is written backwards. No letter changes.";
    default:
      return "Letter 1 moves +1, letter 2 moves +2, letter 3 moves +3 ...";
  }
}

/** Signed difference from position a to position b, in -13..13. */
function sd(a: number, b: number): number {
  let d = (((b - a) % 26) + 26) % 26;
  if (d > 13) d -= 26;
  return d;
}
const signed = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`);

function stepText(word: string, rule: Rule, i: number): string {
  const n = word.length;
  if (rule.kind === "rev") {
    const s = n - 1 - i;
    return `Code letter ${i + 1} is letter ${s + 1} of the word, counted from the left: ${word[s]}.`;
  }
  const ch = word[i];
  const p = posOf(ch);
  if (rule.kind === "opp") {
    return `${ch} is ${p}. 27 − ${p} = ${27 - p}, and ${27 - p} is ${letterOf(27 - p)}.`;
  }
  const d = deltaAt(rule, i);
  const raw = p + d;
  const np = wrap(raw);
  const extra = raw > 26 ? ` Past Z, so subtract 26: ${np}.` : raw < 1 ? ` Before A, so add 26: ${np}.` : "";
  return `${ch} is ${p}. ${p} ${d >= 0 ? "+" : "−"} ${Math.abs(d)} = ${raw}.${extra} Position ${np} is ${letterOf(np)}.`;
}

const WORDS = [
  "TRAIN", "MANGO", "RIVER", "PLANT", "HOUSE", "CLOUD", "SMILE", "BREAD", "TIGER", "WORLD", "STONE", "FLAME",
  "BRAVE", "CHAIR", "DREAM", "FIELD",
];

const KIND_OPTIONS = [
  { value: "fwd", label: "Shift +k" },
  { value: "back", label: "Shift −k" },
  { value: "alt", label: "Alternating" },
  { value: "opp", label: "Opposite" },
  { value: "rev", label: "Reverse" },
  { value: "pos", label: "By position" },
];

const cleanWord = (s: string, max: number) => s.toUpperCase().replace(/[^A-Z]/g, "").slice(0, max);

function Tile({ ch, bg, ring }: { ch: string; bg?: string; ring?: string }) {
  return (
    <span
      className={
        "inline-flex h-9 w-8 items-center justify-center rounded-md font-mono text-sm font-semibold sm:w-9 " +
        (bg ? "" : "bg-black/5 dark:bg-white/10")
      }
      style={{
        backgroundColor: bg,
        color: bg ? textOn(bg) : undefined,
        boxShadow: ring ? `0 0 0 2px ${ring}` : undefined,
      }}
    >
      {ch}
    </span>
  );
}

const inputCls =
  "w-full rounded-md border border-black/15 bg-transparent px-3 py-2 font-mono text-sm uppercase tracking-widest dark:border-white/20";

/* ------------------------------------------------------------------ */
/* 1. Alphabet strip                                                   */
/* ------------------------------------------------------------------ */

const ANCHORS = [5, 10, 15, 20, 25];

export function AlphabetStrip() {
  const [sel, setSel] = useState(13);
  const [showAnchors, setShowAnchors] = useState(true);
  const opp = 27 - sel;
  let best = ANCHORS[0];
  for (const a of ANCHORS) if (Math.abs(a - sel) < Math.abs(best - sel)) best = a;
  const off = sel - best;
  const nearest = off === 0 ? `${letterOf(sel)} is an anchor` : `${letterOf(sel)} = ${letterOf(best)} ${off > 0 ? "+" : "−"} ${Math.abs(off)}`;
  return (
    <Figure
      title="The alphabet strip"
      caption="Tap or hover a letter. Its opposite lights up in orange. Purple edges mark E, J, O, T, Y."
      controls={<Toggle label="Show the EJOTY anchors" checked={showAnchors} onChange={setShowAnchors} />}
    >
      <div className="grid grid-cols-9 gap-1 sm:grid-cols-[repeat(13,minmax(0,1fr))]">
        {Array.from({ length: 26 }, (_, idx) => {
          const n = idx + 1;
          const isSel = n === sel;
          const isOpp = n === opp && !isSel;
          const isAnchor = showAnchors && ANCHORS.includes(n);
          const bg = isSel ? C.blue : isOpp ? C.orange : undefined;
          return (
            <button
              key={n}
              type="button"
              onClick={() => setSel(n)}
              onMouseEnter={() => setSel(n)}
              className={
                "flex flex-col items-center rounded-md py-1 font-mono " +
                (bg ? "" : "bg-black/5 dark:bg-white/10")
              }
              style={{
                backgroundColor: bg,
                color: bg ? textOn(bg) : undefined,
                boxShadow: isAnchor ? `inset 0 0 0 2px ${C.violet}` : undefined,
              }}
              aria-label={`${letterOf(n)}, position ${n}`}
            >
              <span className="text-sm font-semibold">{letterOf(n)}</span>
              <span className="text-[11px] opacity-80">{n}</span>
              <span className="text-[10px] opacity-60">{27 - n}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-xs opacity-70">Top number: from the left. Small number: from the right (27 − n).</p>
      <Readouts cols={4}>
        <Readout label="Letter" value={letterOf(sel)} color={C.blue} />
        <Readout label="From left / right" value={`${sel} / ${opp}`} />
        <Readout label="Opposite" value={`${letterOf(opp)} (${opp})`} color={C.orange} sub={`${sel} + ${opp} = 27`} />
        <Readout label="EJOTY helper" value={nearest} color={C.violet} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2a. Shift lab                                                       */
/* ------------------------------------------------------------------ */

export function ShiftLab() {
  const [word, setWord] = useState("TRAIN");
  const [kind, setKind] = useState<Kind>("fwd");
  const [k, setK] = useState(3);
  const rule: Rule = { kind, k };
  const len = Math.max(1, word.length);
  const st = useStepper(len, { interval: 900 });
  const i = Math.min(Math.max(0, st.i), len - 1);
  const code = encode(word, rule);
  const src = kind === "rev" ? word.length - 1 - i : i;
  const hasWord = word.length > 0;
  return (
    <Figure
      title="Shift lab: watch a code being built"
      caption="Type a word, pick a rule, then step through it one letter at a time."
      controls={
        <>
          <input
            className={inputCls}
            value={word}
            maxLength={8}
            aria-label="Word to code"
            placeholder="Type a word"
            onChange={(e) => {
              setWord(cleanWord(e.target.value, 8));
              st.reset();
            }}
          />
          <Segmented options={KIND_OPTIONS} value={kind} onChange={(v) => setKind(v as Kind)} label="Rule" size="sm" />
          <ControlGrid cols={2}>
            <Slider label="k (for shifts)" value={k} onChange={setK} min={1} max={25} step={1} disabled={kind !== "fwd" && kind !== "back"} />
            <StepControls stepper={st} />
          </ControlGrid>
        </>
      }
    >
      {hasWord ? (
        <>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="w-12 text-xs opacity-70">Word</span>
              {word.split("").map((ch, j) => (
                <Tile key={j} ch={ch} bg={j === src ? C.orange : undefined} />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="w-12 text-xs opacity-70">Code</span>
              {code.split("").map((ch, j) => (
                <Tile key={j} ch={j <= i ? ch : "?"} bg={j === i ? C.blue : j < i ? mix(C.green, "#ffffff", 0.35) : undefined} />
              ))}
            </div>
          </div>
          <Narration>{stepText(word, rule, i)}</Narration>
          <Readouts cols={3}>
            <Readout label="Rule" value={ruleName(rule)} />
            <Readout label="Letter / position" value={`${word[src]} = ${posOf(word[src])}`} color={C.orange} />
            <Readout label="Code so far" value={code.slice(0, i + 1)} color={C.blue} />
          </Readouts>
        </>
      ) : (
        <Narration>Type a word of up to 8 letters to start.</Narration>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2b. Crack the code                                                  */
/* ------------------------------------------------------------------ */

type Puzzle = { word: string; rule: Rule };

function randomPuzzle(): Puzzle {
  const kinds: Kind[] = ["fwd", "back", "alt", "opp", "rev", "pos"];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const k = kind === "fwd" || kind === "back" ? 1 + Math.floor(Math.random() * 5) : 0;
  return { word: WORDS[Math.floor(Math.random() * WORDS.length)], rule: { kind, k } };
}

export function CrackTheCode() {
  const [pz, setPz] = useState<Puzzle>({ word: "TRAIN", rule: { kind: "fwd", k: 3 } });
  const [guess, setGuess] = useState<Kind>("fwd");
  const [checked, setChecked] = useState(false);
  const [peek, setPeek] = useState(false);
  const code = encode(pz.word, pz.rule);
  const show = checked || peek;
  const diffs = pz.word.split("").map((ch, j) => sd(posOf(ch), posOf(code[j])));
  const right = guess === pz.rule.kind;
  return (
    <Figure
      title="Crack the code"
      caption="Look at the word and its code. Guess the rule. Then see the letter-by-letter differences."
      controls={
        <>
          <Segmented options={KIND_OPTIONS} value={guess} onChange={(v) => { setGuess(v as Kind); setChecked(false); }} label="Your guess" size="sm" />
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setChecked(true)}>Check my guess</Button>
            <Button variant="secondary" onClick={() => { setPz(randomPuzzle()); setChecked(false); setPeek(false); }}>
              New puzzle
            </Button>
            <Toggle label="Show differences" checked={peek} onChange={setPeek} />
          </div>
        </>
      }
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="w-12 text-xs opacity-70">Word</span>
          {pz.word.split("").map((ch, j) => (
            <Tile key={j} ch={ch} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <span className="w-12 text-xs opacity-70">Code</span>
          {code.split("").map((ch, j) => (
            <Tile key={j} ch={ch} bg={C.blue} />
          ))}
        </div>
        {show && pz.rule.kind !== "rev" && (
          <div className="flex flex-wrap items-center gap-1">
            <span className="w-12 text-xs opacity-70">Shift</span>
            {diffs.map((d, j) => (
              <span key={j} className="inline-flex h-9 w-8 items-center justify-center rounded-md font-mono text-xs sm:w-9" style={{ backgroundColor: mix(C.yellow, "#ffffff", 0.4), color: "#111" }}>
                {signed(d)}
              </span>
            ))}
          </div>
        )}
      </div>
      <Narration>
        {checked
          ? `${right ? "Correct. " : `Not quite. The rule is: ${ruleName(pz.rule)}. `}${ruleExplain(pz.rule)}`
          : "Clue: same shift each time means a plain shift. +1, −1, +1 means alternating. 1, 2, 3, 4 means by position. Same letters in a new order means reverse. Plain + code positions = 27 means opposite."}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Number codes                                                     */
/* ------------------------------------------------------------------ */

const NUM_MODES = [
  { value: "pos", label: "Positions" },
  { value: "sum", label: "Sum" },
  { value: "prod", label: "Product" },
  { value: "sq", label: "Sum of squares" },
  { value: "rsum", label: "Reverse sum" },
];

export function NumberCodes() {
  const [word, setWord] = useState("CAT");
  const [mode, setMode] = useState("sum");
  const ps = word.split("").map(posOf);
  const rps = ps.map((p) => 27 - p);
  const sum = ps.reduce((a, b) => a + b, 0);
  const prod = ps.reduce((a, b) => a * b, 1);
  const sq = ps.reduce((a, b) => a + b * b, 0);
  const rsum = rps.reduce((a, b) => a + b, 0);
  let line = "";
  let total = "";
  if (ps.length > 0) {
    if (mode === "pos") {
      line = ps.join(" ");
      total = ps.join("");
    } else if (mode === "sum") {
      line = `${ps.join(" + ")} = ${sum}`;
      total = String(sum);
    } else if (mode === "prod") {
      line = `${ps.join(" × ")} = ${prod}`;
      total = String(prod);
    } else if (mode === "sq") {
      line = `${ps.map((p) => `${p}²`).join(" + ")} = ${sq}`;
      total = String(sq);
    } else {
      line = `${rps.join(" + ")} = ${rsum}`;
      total = String(rsum);
    }
  }
  return (
    <Figure
      title="Number code calculator"
      caption="A = 1, B = 2 ... Z = 26. Change the word and the rule. Each letter shows its position and its reverse position."
      controls={
        <>
          <input
            className={inputCls}
            value={word}
            maxLength={6}
            aria-label="Word"
            placeholder="Type a word"
            onChange={(e) => setWord(cleanWord(e.target.value, 6))}
          />
          <Segmented options={NUM_MODES} value={mode} onChange={setMode} label="Number rule" size="sm" />
        </>
      }
    >
      {ps.length > 0 ? (
        <>
          <div className="flex flex-wrap gap-1">
            {word.split("").map((ch, j) => (
              <div key={j} className="flex flex-col items-center gap-0.5">
                <Tile ch={ch} bg={C.blue} />
                <span className="font-mono text-xs">{ps[j]}</span>
                <span className="font-mono text-[11px] opacity-60">{rps[j]}</span>
              </div>
            ))}
          </div>
          <Narration>{line}</Narration>
          <Readouts cols={3}>
            <Readout label="Code" value={total} color={C.blue} />
            <Readout label="Letters" value={String(ps.length)} />
            <Readout label="Sum / reverse sum" value={`${sum} / ${rsum}`} sub={`${sum} + ${rsum} = ${27 * ps.length}`} />
          </Readouts>
        </>
      ) : (
        <Narration>Type a word of up to 6 letters.</Narration>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Sentence coding                                                  */
/* ------------------------------------------------------------------ */

const SENT = [
  { words: ["sun", "is", "hot"], codes: ["pa", "ka", "la"] },
  { words: ["sun", "is", "bright"], codes: ["ro", "la", "ka"] },
  { words: ["very", "bright", "sun"], codes: ["ti", "ka", "ro"] },
];
const ALL_WORDS = ["sun", "is", "hot", "bright", "very"];
const ALL_CODES = ["ka", "la", "pa", "ro", "ti"];
const PAIRS: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 2],
];

function inS(list: string[][], item: string, s: number) {
  return list[s].includes(item);
}

export function SentenceCoding() {
  const [pair, setPair] = useState("0");
  const [applied, setApplied] = useState<boolean[]>([false, false, false]);
  const pi = Number(pair);
  const [a, b] = PAIRS[pi];
  const wordLists = SENT.map((s) => s.words);
  const codeLists = SENT.map((s) => s.codes);
  const commonWords = SENT[a].words.filter((w) => SENT[b].words.includes(w));
  const commonCodes = SENT[a].codes.filter((c) => SENT[b].codes.includes(c));

  const possible = (w: string, c: string) =>
    PAIRS.every(([x, y], idx) => {
      if (!applied[idx]) return true;
      return inS(wordLists, w, x) === inS(codeLists, c, x) && inS(wordLists, w, y) === inS(codeLists, c, y);
    });
  const counts = ALL_WORDS.map((w) => ALL_CODES.filter((c) => possible(w, c)).length);
  const solved = counts.every((n) => n === 1);

  return (
    <Figure
      title="Sentence coding: find each word's code"
      caption="Three sentences, three coded lines. The codes are shuffled. Compare two sentences, then cross out what cannot match."
      controls={
        <>
          <Segmented
            options={[
              { value: "0", label: "Sentence 1 & 2" },
              { value: "1", label: "Sentence 1 & 3" },
              { value: "2", label: "Sentence 2 & 3" },
            ]}
            value={pair}
            onChange={setPair}
            label="Compare"
            size="sm"
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setApplied((p) => p.map((v, idx) => (idx === pi ? !v : v)))}>
              {applied[pi] ? "Undo this comparison" : "Use this comparison"}
            </Button>
            <Button variant="secondary" onClick={() => setApplied([false, false, false])}>
              Reset
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-1 text-sm">
        {SENT.map((s, idx) => (
          <div key={idx} className="flex flex-wrap items-center gap-x-2" style={{ opacity: idx === a || idx === b ? 1 : 0.55 }}>
            <span className="w-4 font-semibold">{idx + 1}.</span>
            <span>
              {s.words.map((w, j) => (
                <span key={j} className="mr-1 rounded px-1" style={{ backgroundColor: (idx === a || idx === b) && commonWords.includes(w) ? mix(C.orange, "#ffffff", 0.5) : undefined, color: (idx === a || idx === b) && commonWords.includes(w) ? "#111" : undefined }}>
                  {w}
                </span>
              ))}
            </span>
            <span className="opacity-60">=</span>
            <span className="font-mono">
              {s.codes.map((c, j) => (
                <span key={j} className="mr-1 rounded px-1" style={{ backgroundColor: (idx === a || idx === b) && commonCodes.includes(c) ? mix(C.blue, "#ffffff", 0.5) : undefined, color: (idx === a || idx === b) && commonCodes.includes(c) ? "#111" : undefined }}>
                  {c}
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>
      <Narration>
        {`Common words: ${commonWords.join(", ") || "none"}. Common codes: ${commonCodes.join(", ") || "none"}. ${applied[pi] ? "Crossed out in the grid." : "Press Use this comparison to cross out."}`}
      </Narration>
      <div className="overflow-x-auto">
        <table className="mx-auto border-separate border-spacing-1 text-center text-sm">
          <thead>
            <tr>
              <th />
              {ALL_CODES.map((c) => (
                <th key={c} className="font-mono">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ALL_WORDS.map((w, r) => (
              <tr key={w}>
                <th className="pr-2 text-right font-normal">{w}</th>
                {ALL_CODES.map((c) => {
                  const ok = possible(w, c);
                  const only = ok && counts[r] === 1;
                  return (
                    <td
                      key={c}
                      className="h-8 w-9 rounded"
                      style={{
                        backgroundColor: only ? C.green : ok ? undefined : "rgba(128,128,128,0.18)",
                        color: only ? "#fff" : undefined,
                      }}
                    >
                      {only ? "✓" : ok ? "?" : "×"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Narration>
        {solved
          ? "Solved. Every word has exactly one code. Notice that you needed all three comparisons."
          : "Cells with ? are still possible. Use more comparisons until every word has one tick."}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Practice drill                                                   */
/* ------------------------------------------------------------------ */

const CANDS: Rule[] = [
  ...Array.from({ length: 25 }, (_, n): Rule => ({ kind: "fwd", k: n + 1 })),
  { kind: "alt", k: 0 },
  { kind: "opp", k: 0 },
  { kind: "rev", k: 0 },
  { kind: "pos", k: 0 },
];
const KINDS: Kind[] = ["fwd", "back", "alt", "opp", "rev", "pos"];
const NUM_WORDS = ["BAD", "CAB", "DOG", "FACE", "HEN", "JAM", "KEY", "LEG", "MAP", "PEN", "RAT", "SUN", "TEA", "BED", "FAN", "BEAD", "CAGE", "DEAF"];

function Code({ children }: { children: string }) {
  return <b className="font-mono tracking-wider">{children}</b>;
}

function pickMany(rng: Rng, list: string[], n: number): string[] {
  const pool = [...list];
  const out: string[] = [];
  while (out.length < n && pool.length > 0) {
    const x = pick(rng, pool);
    pool.splice(pool.indexOf(x), 1);
    out.push(x);
  }
  return out;
}

function buildInfer(rng: Rng, rule: Rule, w1: string, w2: string) {
  const code1 = encode(w1, rule);
  const correct = encode(w2, rule);
  const s = rule.kind === "fwd" ? rule.k : rule.kind === "back" ? -rule.k : 0;
  const near: Rule[] = [
    { kind: "fwd", k: 1 },
    { kind: "back", k: 1 },
    { kind: "fwd", k: 2 },
    { kind: "alt", k: 0 },
    { kind: "opp", k: 0 },
    { kind: "rev", k: 0 },
    { kind: "pos", k: 0 },
  ];
  if (s !== 0) {
    near.push({ kind: s + 1 > 0 ? "fwd" : "back", k: Math.abs(s + 1) || 1 });
    near.push({ kind: s - 1 > 0 ? "fwd" : "back", k: Math.abs(s - 1) || 1 });
    near.push({ kind: s > 0 ? "back" : "fwd", k: Math.abs(s) });
  }
  const wrongs = Array.from(new Set(near.map((r) => encode(w2, r)))).filter((x) => x !== correct);
  const { options, answer } = choices(rng, correct, wrongs.slice(0, 6));
  return { code1, correct, options, answer };
}

function genInfer(rng: Rng) {
  let rule: Rule = { kind: "fwd", k: 2 };
  let w1 = "TRAIN";
  let w2 = "MANGO";
  for (let t = 0; t < 40; t++) {
    const kind = pick(rng, KINDS);
    const r: Rule = { kind, k: kind === "fwd" || kind === "back" ? ri(rng, 1, 5) : 0 };
    const a = pick(rng, WORDS);
    const b = pick(rng, WORDS);
    if (a === b) continue;
    const code1 = encode(a, r);
    const correct = encode(b, r);
    const ambiguous = CANDS.some((c) => encode(a, c) === code1 && encode(b, c) !== correct);
    rule = r;
    w1 = a;
    w2 = b;
    if (!ambiguous && code1 !== a) break;
  }
  const { code1, correct, options, answer } = buildInfer(rng, rule, w1, w2);
  const diffs = w1.split("").map((ch, j) => signed(sd(posOf(ch), posOf(code1[j])))).join(", ");
  const steps = w2
    .split("")
    .map((ch, j) => `${ch}→${encode(w2, rule)[j]}`)
    .join("  ");
  return {
    prompt: (
      <span>
        If <Code>{w1}</Code> is coded as <Code>{code1}</Code>, then <Code>{w2}</Code> is coded as?
      </span>
    ),
    options,
    answer,
    solution: (
      <span>
        {rule.kind === "rev" ? "Same letters, new order: the word is reversed." : `Letter shifts from ${w1} to ${code1}: ${diffs}.`} Rule: {ruleName(rule)}. {ruleExplain(rule)} On {w2}: {rule.kind === "rev" ? correct : steps}.
      </span>
    ),
    shortcut: "Compare the first two letters only. Find the rule, then test it on the last letter before you choose.",
  };
}

function genNumber(rng: Rng) {
  const mode = pick(rng, ["sum", "rsum", "prod"]);
  if (mode === "prod") {
    const l1 = ri(rng, 2, 7);
    const l2 = ri(rng, 2, 7);
    const w = letterOf(l1) + letterOf(l2);
    const correct = l1 * l2;
    const { options, answer } = choices(rng, correct, [l1 + l2, l1 * l2 + 1, l1 * l2 - 1, l1 * l2 * 2]);
    return {
      prompt: (
        <span>
          In a code, each letter has its position (A = 1, B = 2 ...). The code of a word is the <b>product</b> of its letter positions. Find the code of <Code>{w}</Code>.
        </span>
      ),
      options,
      answer,
      solution: `${w[0]} = ${l1} and ${w[1]} = ${l2}. Product = ${l1} × ${l2} = ${correct}.`,
      shortcut: "Product, not sum. Read the rule word before you calculate.",
    };
  }
  const w = pick(rng, NUM_WORDS);
  const ps = w.split("").map(posOf);
  const sum = ps.reduce((x, y) => x + y, 0);
  const rsum = 27 * ps.length - sum;
  const correct = mode === "sum" ? sum : rsum;
  const { options, answer } = choices(rng, correct, [mode === "sum" ? rsum : sum, correct + ps.length, correct - ps.length, correct + 10]);
  return {
    prompt: (
      <span>
        {mode === "sum"
          ? "Each letter has its position from the left (A = 1 ... Z = 26). The code of a word is the sum of its letters. "
          : "Each letter has its position from the right (Z = 1 ... A = 26). The code of a word is the sum of its letters. "}
        Find the code of <Code>{w}</Code>.
      </span>
    ),
    options,
    answer,
    solution:
      mode === "sum"
        ? `${ps.join(" + ")} = ${sum}.`
        : `From the right each letter is 27 − n: ${ps.map((p) => 27 - p).join(" + ")} = ${rsum}. Shortcut: 27 × ${ps.length} − ${sum} = ${rsum}.`,
    shortcut: "Reverse sum = 27 × (number of letters) − normal sum.",
  };
}

function genDecode(rng: Rng) {
  const kind = pick(rng, ["fwd", "back", "alt", "pos"] as Kind[]);
  const rule: Rule = { kind, k: kind === "fwd" || kind === "back" ? ri(rng, 1, 5) : 0 };
  const w = pick(rng, WORDS);
  const code = encode(w, rule);
  const wrongRules: Rule[] = [
    { kind: "fwd", k: 1 },
    { kind: "back", k: 1 },
    { kind: "fwd", k: 2 },
    { kind: "alt", k: 0 },
    { kind: "pos", k: 0 },
    { kind: "opp", k: 0 },
  ];
  const wrongs = new Set<string>([code, encode(code, rule), encode(code, rule, -1) === w ? "" : encode(code, rule, -1)]);
  for (const r of wrongRules) {
    wrongs.add(encode(code, r));
    wrongs.add(encode(code, r, -1));
  }
  wrongs.delete(w);
  wrongs.delete("");
  const list = pickMany(rng, Array.from(wrongs), 6);
  const { options, answer } = choices(rng, w, list);
  return {
    prompt: (
      <span>
        A word is coded with this rule: <b>{ruleName(rule)}</b>. {ruleExplain(rule)} Its code is <Code>{code}</Code>. What was the word?
      </span>
    ),
    options,
    answer,
    solution: `To decode, do the opposite move. ${code} → ${w}. Check by coding ${w} again: you get ${code}.`,
    shortcut: "Decoding means undoing. Forward becomes back, and back becomes forward.",
  };
}

function genCoding(rng: Rng) {
  const t = ri(rng, 1, 6);
  if (t <= 3) return genInfer(rng);
  if (t <= 5) return genDecode(rng);
  return genNumber(rng);
}

export function CodingDrill() {
  return <PracticeDrill generate={genCoding} title="Coding–decoding drill" caption="Find the rule first. Then apply it." />;
}
