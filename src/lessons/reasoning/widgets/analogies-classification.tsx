"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Toggle } from "@/components/viz/controls";
import { C, textOn } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion } from "@/components/viz/drill";

type Rng = Parameters<typeof ri>[0];
type Tone = "plain" | "active" | "good" | "bad";

function Chip({ tone = "plain", onClick, children }: { tone?: Tone; onClick?: () => void; children: ReactNode }) {
  const bg = tone === "good" ? C.green : tone === "bad" ? C.red : tone === "active" ? C.blue : "transparent";
  const fg = tone === "plain" ? C.text : textOn(bg);
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border px-3 py-1 text-left text-sm font-medium"
      style={{ backgroundColor: bg, color: fg, borderColor: tone === "plain" ? C.grid : bg }}
    >
      {children}
    </button>
  );
}

const L = (p: number) => String.fromCharCode(64 + p);
const P = (ch: string) => ch.charCodeAt(0) - 64;
const wrap = (p: number) => ((((p - 1) % 26) + 26) % 26) + 1;

/* ---------------------------------------------------------------- 1. Relation finder */

const RELS = [
  { id: "worker", label: "Worker : workplace" },
  { id: "tool", label: "Tool : its use" },
  { id: "young", label: "Young one : adult" },
  { id: "instrument", label: "Instrument : what it measures" },
  { id: "home", label: "Animal : home" },
  { id: "part", label: "Part : whole" },
  { id: "synonym", label: "Synonym (same meaning)" },
  { id: "antonym", label: "Antonym (opposite)" },
  { id: "raw", label: "Raw material : product" },
  { id: "capital", label: "Country : capital" },
];

type RelPuzzle = {
  a: string;
  b: string;
  rel: string;
  c: string;
  opts: { t: string; why: string }[];
  ans: number;
};

const REL_PUZZLES: RelPuzzle[] = [
  {
    a: "Doctor", b: "Hospital", rel: "worker", c: "Teacher", ans: 0,
    opts: [
      { t: "School", why: "A teacher works in a school, like a doctor in a hospital." },
      { t: "Book", why: "A book is a tool of a teacher. That is tool : user, not worker : workplace." },
      { t: "Student", why: "A student is the person taught. It is a person, not a place." },
      { t: "Exam", why: "An exam is an activity, not the place where the teacher works." },
    ],
  },
  {
    a: "Pen", b: "Write", rel: "tool", c: "Knife", ans: 1,
    opts: [
      { t: "Sharp", why: "Sharp is a quality of a knife, not what it is used for." },
      { t: "Cut", why: "A pen is used to write, a knife is used to cut." },
      { t: "Kitchen", why: "Kitchen is a place where a knife may be kept, not its use." },
      { t: "Steel", why: "Steel is the material of a knife, not its use." },
    ],
  },
  {
    a: "Puppy", b: "Dog", rel: "young", c: "Kitten", ans: 2,
    opts: [
      { t: "Milk", why: "Milk is food of a kitten. It is not the grown-up animal." },
      { t: "Mouse", why: "A mouse is prey of a cat. It is not the same animal grown up." },
      { t: "Cat", why: "A puppy grows into a dog, a kitten grows into a cat." },
      { t: "Paw", why: "A paw is a part of the kitten, not its adult." },
    ],
  },
  {
    a: "Thermometer", b: "Temperature", rel: "instrument", c: "Barometer", ans: 3,
    opts: [
      { t: "Mercury", why: "Mercury is used inside some thermometers. It is not measured by a barometer." },
      { t: "Weather", why: "Weather is too broad. A barometer measures one thing only." },
      { t: "Wind", why: "Wind speed is measured by an anemometer, not a barometer." },
      { t: "Pressure", why: "A thermometer measures temperature, a barometer measures air pressure." },
    ],
  },
  {
    a: "Bee", b: "Hive", rel: "home", c: "Bird", ans: 0,
    opts: [
      { t: "Nest", why: "A bee lives in a hive, a bird lives in a nest." },
      { t: "Feather", why: "A feather is a part of a bird, not its home." },
      { t: "Fly", why: "Fly is an action, not a place." },
      { t: "Egg", why: "An egg is what a bird lays. It is not a home." },
    ],
  },
  {
    a: "Wheel", b: "Car", rel: "part", c: "Page", ans: 2,
    opts: [
      { t: "Paper", why: "Paper is the material of a page. A wheel is not the material of a car." },
      { t: "Write", why: "Write is an action done on a page, not the whole it belongs to." },
      { t: "Book", why: "A wheel is a part of a car, a page is a part of a book." },
      { t: "Library", why: "A library holds books. A page is a part of a book, not of a library." },
    ],
  },
  {
    a: "Big", b: "Large", rel: "synonym", c: "Begin", ans: 1,
    opts: [
      { t: "End", why: "End is the opposite of begin. Big and large mean the same, not opposite." },
      { t: "Start", why: "Big and large mean the same, begin and start mean the same." },
      { t: "Late", why: "Late is not related in meaning to begin." },
      { t: "Slow", why: "Slow has no link to begin." },
    ],
  },
  {
    a: "Hot", b: "Cold", rel: "antonym", c: "Day", ans: 3,
    opts: [
      { t: "Sun", why: "Sun is linked to day but it is not the opposite." },
      { t: "Light", why: "Light goes with day. The pair hot : cold needs an opposite." },
      { t: "Morning", why: "Morning is a part of the day, not the opposite." },
      { t: "Night", why: "Hot is the opposite of cold, day is the opposite of night." },
    ],
  },
  {
    a: "Cotton", b: "Cloth", rel: "raw", c: "Wood", ans: 0,
    opts: [
      { t: "Furniture", why: "Cloth is made from cotton, furniture is made from wood." },
      { t: "Tree", why: "Wood comes from a tree. That is the reverse direction." },
      { t: "Axe", why: "An axe is a tool used to cut wood, not a product." },
      { t: "Forest", why: "A forest is a place where trees grow, not a product." },
    ],
  },
  {
    a: "India", b: "New Delhi", rel: "capital", c: "Japan", ans: 2,
    opts: [
      { t: "Osaka", why: "Osaka is a big city of Japan, but not its capital." },
      { t: "Seoul", why: "Seoul is the capital of South Korea, not Japan." },
      { t: "Tokyo", why: "New Delhi is the capital of India, Tokyo is the capital of Japan." },
      { t: "Beijing", why: "Beijing is the capital of China, not Japan." },
    ],
  },
];

export function RelationFinder() {
  const [pi, setPi] = useState(0);
  const [tryRel, setTryRel] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const pz = REL_PUZZLES[pi];
  const solved = tryRel === pz.rel;
  const relLabel = RELS.find((r) => r.id === pz.rel)?.label ?? "";

  const go = (i: number) => {
    setPi(i);
    setTryRel(null);
    setPicked(null);
  };

  return (
    <Figure
      title="Find the relation, then apply it"
      caption="Step 1: name the relation in the first pair. Step 2: pick the option with the same relation."
      controls={
        <div className="flex flex-wrap gap-2">
          {REL_PUZZLES.map((p, i) => (
            <Chip key={p.a} tone={i === pi ? "active" : "plain"} onClick={() => go(i)}>
              {p.a} : {p.b}
            </Chip>
          ))}
        </div>
      }
    >
      <div className="space-y-4 p-2">
        <div className="text-center text-2xl font-semibold" style={{ color: C.text }}>
          {pz.a} : {pz.b}
        </div>
        <div className="text-sm" style={{ color: C.muted }}>
          Step 1. What is the relation between the two words?
        </div>
        <div className="flex flex-wrap gap-2">
          {RELS.map((r) => (
            <Chip
              key={r.id}
              tone={tryRel === r.id ? (r.id === pz.rel ? "good" : "bad") : "plain"}
              onClick={() => {
                setTryRel(r.id);
                setPicked(null);
              }}
            >
              {r.label}
            </Chip>
          ))}
        </div>
        {tryRel !== null && !solved && (
          <Narration>Not this one. Say the pair in a sentence: &quot;{pz.a} ... {pz.b}&quot;. Which relation fits? Try again.</Narration>
        )}
        {solved && (
          <>
            <Narration>
              Correct: {relLabel}. Now use the same sentence for the second pair.
            </Narration>
            <div className="text-center text-2xl font-semibold" style={{ color: C.text }}>
              {pz.a} : {pz.b} :: {pz.c} : ?
            </div>
            <div className="flex flex-wrap gap-2">
              {pz.opts.map((o, i) => (
                <Chip
                  key={o.t}
                  tone={picked === null ? "plain" : i === pz.ans ? "good" : picked === i ? "bad" : "plain"}
                  onClick={() => setPicked(i)}
                >
                  {o.t}
                </Chip>
              ))}
            </div>
            {picked !== null && (
              <ul className="space-y-1 text-sm">
                {pz.opts.map((o, i) => (
                  <li key={o.t} style={{ color: i === pz.ans ? C.green : C.muted }}>
                    <b>{o.t}</b>: {o.why}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </Figure>
  );
}

/* ---------------------------------------------------------------- 2. Number rules */

const RULES: { name: string; f: (n: number) => number }[] = [
  { name: "n²", f: (n) => n * n },
  { name: "n³", f: (n) => n * n * n },
  { name: "n² + 1", f: (n) => n * n + 1 },
  { name: "n² − 1", f: (n) => n * n - 1 },
  { name: "n³ − 1", f: (n) => n * n * n - 1 },
  { name: "2n + 1", f: (n) => 2 * n + 1 },
  { name: "n × (n + 1)", f: (n) => n * (n + 1) },
  { name: "2 × n²", f: (n) => 2 * n * n },
];

const NUM_PUZZLES = [
  { a: 3, b: 27, c: 4 },
  { a: 5, b: 26, c: 7 },
  { a: 6, b: 35, c: 8 },
  { a: 4, b: 9, c: 7 },
  { a: 3, b: 12, c: 6 },
  { a: 3, b: 18, c: 5 },
];

export function NumberRules() {
  const [pi, setPi] = useState(0);
  const [tried, setTried] = useState<number[]>([]);
  const pz = NUM_PUZZLES[pi];
  const fitIdx = RULES.findIndex((r) => r.f(pz.a) === pz.b);
  const found = tried.includes(fitIdx);

  const test = (i: number) => setTried((t) => (t.includes(i) ? t : [...t, i]));

  return (
    <Figure
      title="Test a rule on the first pair"
      caption="Click a rule. If it turns the first number into the second, it is the rule. Then apply it to the next number."
      controls={
        <Segmented
          label="Puzzle"
          options={NUM_PUZZLES.map((p, i) => ({ value: String(i), label: `${p.a} : ${p.b}` }))}
          value={String(pi)}
          onChange={(v) => {
            setPi(Number(v));
            setTried([]);
          }}
        />
      }
    >
      <div className="space-y-4 p-2">
        <div className="text-center text-2xl font-semibold" style={{ color: C.text }}>
          {pz.a} : {pz.b} :: {pz.c} : {found ? RULES[fitIdx].f(pz.c) : "?"}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {RULES.map((r, i) => {
            const isTried = tried.includes(i);
            const val = r.f(pz.a);
            const ok = val === pz.b;
            return (
              <button
                key={r.name}
                type="button"
                onClick={() => test(i)}
                className="rounded-lg border p-2 text-sm"
                style={{
                  borderColor: isTried ? (ok ? C.green : C.red) : C.grid,
                  backgroundColor: "transparent",
                  color: C.text,
                }}
              >
                <div className="font-semibold">{r.name}</div>
                <div style={{ color: isTried ? (ok ? C.green : C.red) : C.faint }}>
                  {isTried ? `${pz.a} gives ${val} ${ok ? "= " : "≠ "}${pz.b}` : "tap to test"}
                </div>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setTried(RULES.map((_, i) => i))}>
            Test every rule
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setTried([])}>
            Clear
          </Button>
        </div>
        {found ? (
          <Narration>
            Rule found: {RULES[fitIdx].name}. Check: {pz.a} gives {pz.b}. Apply it to {pz.c}: {pz.c} gives {RULES[fitIdx].f(pz.c)}.
          </Narration>
        ) : (
          <Narration>
            Tip: look at the size of the answer first. If {pz.b} is far bigger than {pz.a}, think of squares or cubes. If it is only a little
            bigger, think of &quot;+1&quot; or &quot;−1&quot; forms.
          </Narration>
        )}
        <Readouts cols={3}>
          <Readout label="Rules tried" value={String(tried.length)} />
          <Readout label="Rules that fit" value={tried.length === RULES.length ? "1" : "?"} sub="only one should fit" />
          <Readout label="Answer" value={found ? String(RULES[fitIdx].f(pz.c)) : "?"} color={found ? C.green : C.muted} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ---------------------------------------------------------------- 3. Letter strip */

type LetterRule = { kind: "shift"; ks: number[] } | { kind: "opp" };
type LetterPuzzle = { a: string; c: string; rule: LetterRule; label: string };

function applyRule(g: string, rule: LetterRule): string {
  return g
    .split("")
    .map((ch, i) => (rule.kind === "opp" ? L(27 - P(ch)) : L(wrap(P(ch) + rule.ks[i]))))
    .join("");
}

const LETTER_PUZZLES: LetterPuzzle[] = [
  { a: "ACE", c: "GIK", rule: { kind: "shift", ks: [1, 1, 1] }, label: "ACE : ?" },
  { a: "BCD", c: "KLM", rule: { kind: "shift", ks: [2, 2, 2] }, label: "BCD : ?" },
  { a: "CDE", c: "MNO", rule: { kind: "shift", ks: [1, 2, 3] }, label: "CDE : ?" },
  { a: "FHJ", c: "PRT", rule: { kind: "shift", ks: [-1, -1, -1] }, label: "FHJ : ?" },
  { a: "ABC", c: "DEF", rule: { kind: "opp" }, label: "ABC : ?" },
];

function ruleText(r: LetterRule): string {
  if (r.kind === "opp") return "opposite letter (A↔Z, B↔Y, C↔X ...)";
  return r.ks.map((k) => (k > 0 ? `+${k}` : `${k}`)).join(", ");
}

const CELL = 22;
const cx = (p: number) => 11 + (p - 1) * CELL + CELL / 2;

function Arcs({ from, to, up, color }: { from: string; to: string; up: boolean; color: string }) {
  return (
    <>
      {from.split("").map((ch, i) => {
        const x1 = cx(P(ch));
        const x2 = cx(P(to[i]));
        if (x1 === x2) return null;
        const y0 = up ? 46 : 74;
        const h = Math.round(Math.min(34, 10 + Math.abs(x2 - x1) / 8 + i * 3));
        const yc = up ? y0 - h * 2 : y0 + h * 2;
        return (
          <g key={`${ch}${i}`}>
            <path d={`M ${x1} ${y0} Q ${Math.round((x1 + x2) / 2)} ${yc} ${x2} ${y0}`} fill="none" stroke={color} strokeWidth={2} />
            <circle cx={x2} cy={y0} r={3} fill={color} />
          </g>
        );
      })}
    </>
  );
}

export function LetterStrip() {
  const [pi, setPi] = useState(0);
  const [step2, setStep2] = useState(false);
  const pz = LETTER_PUZZLES[pi];
  const b = applyRule(pz.a, pz.rule);
  const ans = applyRule(pz.c, pz.rule);

  const fill = (p: number): string => {
    const ch = L(p);
    if (step2 && ans.includes(ch)) return C.green;
    if (step2 && pz.c.includes(ch)) return C.orange;
    if (b.includes(ch)) return C.aqua;
    if (pz.a.includes(ch)) return C.blue;
    return "transparent";
  };

  return (
    <Figure
      title="Letters on the A to Z strip"
      caption="Blue letters move to the aqua letters. Step 2 moves the orange letters the same way to the green answer."
      controls={
        <div className="space-y-2">
          <Segmented
            label="Puzzle"
            options={LETTER_PUZZLES.map((p, i) => ({ value: String(i), label: p.label }))}
            value={String(pi)}
            onChange={(v) => {
              setPi(Number(v));
              setStep2(false);
            }}
          />
          <Toggle label="Step 2: apply the rule to the second group" checked={step2} onChange={setStep2} />
        </div>
      }
    >
      <div className="space-y-3 p-2">
        <div className="text-center text-2xl font-semibold tracking-wide" style={{ color: C.text }}>
          {pz.a} : {b} :: {pz.c} : {step2 ? ans : "?"}
        </div>
        <div className="min-w-0">
          <svg viewBox="0 0 582 120" className="block h-auto w-full" role="img" aria-label="Alphabet strip with arrows showing how each letter moves">
            {Array.from({ length: 26 }, (_, i) => i + 1).map((p) => {
              const f = fill(p);
              return (
                <g key={p}>
                  <rect x={11 + (p - 1) * CELL} y={48} width={CELL} height={24} fill={f} stroke={C.grid} />
                  <text x={cx(p)} y={65} textAnchor="middle" fontSize={13} fontWeight={600} fill={f === "transparent" ? C.muted : textOn(f)}>
                    {L(p)}
                  </text>
                </g>
              );
            })}
            <Arcs from={pz.a} to={b} up color={C.blue} />
            {step2 && <Arcs from={pz.c} to={ans} up={false} color={C.orange} />}
          </svg>
        </div>
        <Narration>
          {step2
            ? `Same rule on ${pz.c}: ${pz.c.split("").join(" ")} becomes ${ans.split("").join(" ")}. Answer: ${ans}.`
            : `Step 1: compare letter by letter. ${pz.a} to ${b} uses: ${ruleText(pz.rule)}.`}
        </Narration>
        <Readouts cols={3}>
          <Readout label="Positions of first group" value={pz.a.split("").map((ch) => P(ch)).join(", ")} />
          <Readout label="Positions of result" value={b.split("").map((ch) => P(ch)).join(", ")} />
          <Readout label="Rule" value={pz.rule.kind === "opp" ? "27 − position" : ruleText(pz.rule)} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ---------------------------------------------------------------- 4. Odd one out */

type OddSet = { id: string; name: string; props: string[]; items: { label: string; tags: boolean[] }[]; odd: number; rule: string };

const isPrime = (n: number) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));

const num = (n: number, fs: ((n: number) => boolean)[]) => ({ label: String(n), tags: fs.map((f) => f(n)) });

const ODD_SETS: OddSet[] = [
  {
    id: "prime", name: "Primes", props: ["Prime", "Odd", "Less than 20"],
    items: [3, 5, 9, 11, 13].map((n) => num(n, [isPrime, (x) => x % 2 === 1, (x) => x < 20])),
    odd: 2, rule: "9 = 3 × 3 is not prime. Every other number has only 1 and itself as factors.",
  },
  {
    id: "square", name: "Squares", props: ["Perfect square", "Even", "Less than 40"],
    items: [4, 9, 16, 25, 30].map((n) => num(n, [isSquare, (x) => x % 2 === 0, (x) => x < 40])),
    odd: 4, rule: "30 is not a perfect square. The others are 2², 3², 4², 5².",
  },
  {
    id: "seven", name: "Multiples of 7", props: ["Multiple of 7", "Even", "Two digits"],
    items: [14, 21, 35, 48, 56].map((n) => num(n, [(x) => x % 7 === 0, (x) => x % 2 === 0, (x) => x >= 10])),
    odd: 3, rule: "48 is not in the 7 times table. 14, 21, 35, 56 are 7 × 2, 3, 5, 8.",
  },
  {
    id: "word", name: "Words", props: ["Is a fruit", "Grows under the ground", "Sweet taste"],
    items: [
      { label: "Apple", tags: [true, false, true] },
      { label: "Mango", tags: [true, false, true] },
      { label: "Banana", tags: [true, false, true] },
      { label: "Potato", tags: [false, true, false] },
      { label: "Grapes", tags: [true, false, true] },
    ],
    odd: 3, rule: "Potato is a vegetable (a root). The other four are fruits.",
  },
  {
    id: "letter", name: "Letter groups", props: ["Gap is 2", "Both consonants", "First letter in even position"],
    items: ["BD", "FH", "JL", "NQ", "RT"].map((g) => ({
      label: g,
      tags: [P(g[1]) - P(g[0]) === 2, !"AEIOU".includes(g[0]) && !"AEIOU".includes(g[1]), P(g[0]) % 2 === 0],
    })),
    odd: 3, rule: "In NQ the gap is 3 (N, O, P, Q). In every other group the second letter is 2 ahead.",
  },
];

export function OddOneOut() {
  const [si, setSi] = useState(0);
  const [pick1, setPick1] = useState<number | null>(null);
  const set = ODD_SETS[si];
  const n = set.items.length;
  const done = pick1 !== null;

  return (
    <Figure
      title="Tap the odd one out"
      caption="Find the item that breaks the group. Then look at the property table to see which test splits the group 4 to 1."
      controls={
        <Segmented
          label="Group type"
          options={ODD_SETS.map((s, i) => ({ value: String(i), label: s.name }))}
          value={String(si)}
          onChange={(v) => {
            setSi(Number(v));
            setPick1(null);
          }}
        />
      }
    >
      <div className="space-y-4 p-2">
        <div className="flex flex-wrap justify-center gap-3">
          {set.items.map((it, i) => (
            <button
              key={it.label}
              type="button"
              onClick={() => setPick1(i)}
              className="min-w-16 rounded-lg border px-4 py-3 text-lg font-semibold"
              style={{
                backgroundColor: !done ? "transparent" : i === set.odd ? C.green : pick1 === i ? C.red : "transparent",
                color: !done ? C.text : i === set.odd || pick1 === i ? "#ffffff" : C.text,
                borderColor: C.grid,
              }}
            >
              {it.label}
            </button>
          ))}
        </div>
        {!done && <Narration>Which one does not belong? Try each property in your head: prime? square? same gap?</Narration>}
        {done && (
          <>
            <Narration>
              {pick1 === set.odd ? "Correct. " : `Not quite, the odd one is ${set.items[set.odd].label}. `}
              {set.rule}
            </Narration>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-center text-sm">
                <thead>
                  <tr>
                    <th className="p-1 text-left" style={{ color: C.muted }}>Item</th>
                    {set.props.map((p) => (
                      <th key={p} className="p-1" style={{ color: C.muted }}>{p}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {set.items.map((it, i) => (
                    <tr key={it.label}>
                      <td className="p-1 text-left font-semibold" style={{ color: i === set.odd ? C.green : C.text }}>{it.label}</td>
                      {it.tags.map((t, j) => (
                        <td key={j} className="p-1" style={{ color: t ? C.blue : C.faint }}>{t ? "yes" : "no"}</td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td className="p-1 text-left font-semibold" style={{ color: C.muted }}>Splits 4 : 1?</td>
                    {set.props.map((p, j) => {
                      const cnt = set.items.filter((it) => it.tags[j]).length;
                      const splits = cnt === 1 || cnt === n - 1;
                      const minority = cnt === 1 ? true : false;
                      const who = set.items.find((it) => it.tags[j] === minority);
                      return (
                        <td key={p} className="p-1 font-semibold" style={{ color: splits ? C.green : C.faint }}>
                          {splits && who ? `yes, only ${who.label} differs` : "no, useless"}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Figure>
  );
}

/* ---------------------------------------------------------------- 5. Drill generators */

function shuffle<T>(rng: Rng, arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = ri(rng, 0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function genNumAnalogy(rng: Rng): DrillQuestion {
  let r = 0, a = 3, c = 4;
  for (let t = 0; t < 60; t++) {
    r = ri(rng, 0, RULES.length - 1);
    a = ri(rng, 3, 9); // 2 : 4 fits n², 2n, n + 2 and 2ⁿ alike
    c = ri(rng, 2, 9);
    const b = RULES[r].f(a);
    if (c !== a && RULES.filter((x) => x.f(a) === b).length === 1) break;
  }
  const b = RULES[r].f(a);
  const ans = RULES[r].f(c);
  // Readers also try "× k", "+ k" and 2ⁿ on the first pair; drop options those would give.
  const alt = [(c * b) / a, c + (b - a), b === 2 ** a ? 2 ** c : NaN];
  const wrong = RULES.map((x) => x.f(c)).filter((v) => v !== ans && !alt.includes(v));
  const { options, answer } = choices(rng, ans, wrong);
  return {
    prompt: `${a} : ${b} :: ${c} : ?`,
    options,
    answer,
    solution: `Test the rules on ${a} : ${b}. ${RULES[r].name} turns ${a} into ${b}. Apply it to ${c}: ${ans}.`,
    shortcut: "If the second number is much bigger, test squares and cubes first. If it is close, test n² ± 1 or 2n + 1.",
  };
}

function genLetterAnalogy(rng: Rng): DrillQuestion {
  const g = ri(rng, 1, 3);
  const mk = (p: number) => [p, p + g, p + 2 * g].map(L).join("");
  const pa = ri(rng, 4, 26 - 2 * g - 4);
  let pc = ri(rng, 4, 26 - 2 * g - 4);
  if (pc === pa) pc = pa + 1;
  const a = mk(pa);
  const c = mk(pc);
  const t = ri(rng, 0, 3);
  const k = pick(rng, [1, 2, 3, -1, -2]);
  const rule: LetterRule =
    t === 0 ? { kind: "shift", ks: [k, k, k] }
    : t === 1 ? { kind: "shift", ks: [1, 2, 3] }
    : t === 2 ? { kind: "shift", ks: [3, 2, 1] }
    : { kind: "opp" };
  const b = applyRule(a, rule);
  const ans = applyRule(c, rule);
  const cand = [
    applyRule(c, { kind: "shift", ks: [1, 1, 1] }),
    applyRule(c, { kind: "shift", ks: [2, 2, 2] }),
    applyRule(c, { kind: "shift", ks: [-1, -1, -1] }),
    applyRule(c, { kind: "shift", ks: [1, 2, 3] }),
    applyRule(c, { kind: "shift", ks: [3, 2, 1] }),
    applyRule(c, { kind: "opp" }),
    ans.split("").reverse().join(""),
    c,
  ].filter((x) => x !== ans);
  const { options, answer } = choices(rng, ans, cand);
  return {
    prompt: `${a} : ${b} :: ${c} : ?`,
    options,
    answer,
    solution: `Compare ${a} with ${b} letter by letter: ${ruleText(rule)}. Do the same to ${c} and you get ${ans}.`,
    shortcut: "Write the position numbers (A=1 ... Z=26). The same change in numbers is the rule.",
  };
}

function genOddNumber(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 3);
  let members: number[] = [];
  let intruder = 0;
  let text = "";
  if (t === 0) {
    members = shuffle(rng, [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]).slice(0, 4);
    intruder = pick(rng, [9, 15, 21, 25, 27, 33, 35, 39, 45, 49]);
    text = `${intruder} is not prime (it has other factors). The rest are prime.`;
  } else if (t === 1) {
    const bases = shuffle(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    members = bases.slice(0, 4).map((x) => x * x);
    do {
      intruder = bases[4] * bases[4] + pick(rng, [-3, -2, -1, 1, 2, 3]);
    } while (isSquare(intruder) || members.includes(intruder));
    text = `${intruder} is not a perfect square. The rest are squares.`;
  } else if (t === 2) {
    const bases = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    members = bases.slice(0, 4).map((x) => x * x * x);
    intruder = bases[4] * bases[4] * bases[4] + pick(rng, [-1, 1]);
    text = `${intruder} is not a perfect cube. The rest are cubes.`;
  } else {
    const m = pick(rng, [4, 6, 7, 8, 9, 11]);
    members = shuffle(rng, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 5).map((x) => x * m);
    intruder = members[4] + ri(rng, 1, m - 1);
    members = members.slice(0, 4);
    text = `${intruder} is not a multiple of ${m}. The rest are in the ${m} times table.`;
  }
  const all = shuffle(rng, [...members, intruder]);
  return {
    prompt: "Find the odd one out.",
    options: all.map((x) => String(x)),
    answer: all.indexOf(intruder),
    solution: text,
    shortcut: "Test one property at a time: prime, square, cube, multiple of a number. The right test splits 4 against 1.",
  };
}

function genOddLetters(rng: Rng): DrillQuestion {
  const g = ri(rng, 1, 4);
  let g2 = ri(rng, 1, 5);
  if (g2 === g) g2 = g + 1;
  const starts = shuffle(rng, Array.from({ length: 19 }, (_, i) => i + 1)).slice(0, 5);
  const groups = starts.map((p, i) => `${L(p)}${L(p + (i === 0 ? g2 : g))}`);
  const odd = groups[0];
  const all = shuffle(rng, groups);
  return {
    prompt: "Find the odd letter group.",
    options: all,
    answer: all.indexOf(odd),
    solution: `In four groups the second letter is ${g} step${g > 1 ? "s" : ""} after the first. In ${odd} it is ${g2} steps after. So ${odd} is the odd one.`,
    shortcut: "Count the gap inside each group first. If all gaps match, look at the gap between groups.",
  };
}

type WPair = { a: string; b: string; d: string[] };
const WORD_BANK: { rel: string; say: string; pairs: WPair[] }[] = [
  {
    rel: "worker : workplace", say: "works in a",
    pairs: [
      { a: "Doctor", b: "Hospital", d: ["Medicine", "Nurse", "Patient", "Stethoscope"] },
      { a: "Teacher", b: "School", d: ["Book", "Student", "Chalk", "Lesson"] },
      { a: "Farmer", b: "Field", d: ["Crop", "Tractor", "Grain", "Village"] },
      { a: "Judge", b: "Court", d: ["Law", "Verdict", "Lawyer", "Justice"] },
      { a: "Chef", b: "Kitchen", d: ["Food", "Spoon", "Recipe", "Hotel"] },
    ],
  },
  {
    rel: "tool : its use", say: "is used to",
    pairs: [
      { a: "Pen", b: "Write", d: ["Ink", "Paper", "Pencil", "Letter"] },
      { a: "Knife", b: "Cut", d: ["Sharp", "Steel", "Kitchen", "Fruit"] },
      { a: "Broom", b: "Sweep", d: ["Floor", "Dust", "Clean", "Handle"] },
      { a: "Needle", b: "Sew", d: ["Thread", "Cloth", "Sharp", "Tailor"] },
      { a: "Key", b: "Unlock", d: ["Door", "Lock", "Metal", "Pocket"] },
    ],
  },
  {
    rel: "young one : adult", say: "grows up to be a",
    pairs: [
      { a: "Puppy", b: "Dog", d: ["Bark", "Milk", "Bone", "Tail"] },
      { a: "Calf", b: "Cow", d: ["Milk", "Bull", "Horse", "Grass"] },
      { a: "Foal", b: "Horse", d: ["Rider", "Race", "Cow", "Stable"] },
      { a: "Cub", b: "Lion", d: ["Roar", "Jungle", "Meat", "Mane"] },
      { a: "Lamb", b: "Sheep", d: ["Wool", "Goat", "Grass", "Shepherd"] },
    ],
  },
  {
    rel: "instrument : what it measures", say: "measures",
    pairs: [
      { a: "Thermometer", b: "Temperature", d: ["Mercury", "Fever", "Heat", "Doctor"] },
      { a: "Barometer", b: "Pressure", d: ["Weather", "Rain", "Mercury", "Wind"] },
      { a: "Ammeter", b: "Current", d: ["Wire", "Battery", "Switch", "Bulb"] },
      { a: "Speedometer", b: "Speed", d: ["Car", "Road", "Driver", "Petrol"] },
    ],
  },
  {
    rel: "animal : home", say: "lives in a",
    pairs: [
      { a: "Bee", b: "Hive", d: ["Honey", "Flower", "Sting", "Wing"] },
      { a: "Bird", b: "Nest", d: ["Wing", "Sky", "Feather", "Egg"] },
      { a: "Lion", b: "Den", d: ["Mane", "Meat", "Roar", "Cub"] },
      { a: "Spider", b: "Web", d: ["Insect", "Legs", "Fly", "Wall"] },
    ],
  },
  {
    rel: "part : whole", say: "is a part of a",
    pairs: [
      { a: "Wheel", b: "Car", d: ["Road", "Driver", "Petrol", "Race"] },
      { a: "Page", b: "Book", d: ["Paper", "Pen", "Read", "Author"] },
      { a: "Petal", b: "Flower", d: ["Colour", "Garden", "Smell", "Bee"] },
      { a: "Branch", b: "Tree", d: ["Forest", "Shade", "Axe", "Soil"] },
    ],
  },
  {
    rel: "country : capital", say: "has the capital",
    pairs: [
      { a: "India", b: "New Delhi", d: ["Mumbai", "Kolkata", "Chennai", "Agra"] },
      { a: "Japan", b: "Tokyo", d: ["Osaka", "Kyoto", "Seoul", "Beijing"] },
      { a: "Nepal", b: "Kathmandu", d: ["Pokhara", "Dhaka", "Colombo", "Thimphu"] },
      { a: "France", b: "Paris", d: ["Lyon", "Rome", "London", "Berlin"] },
    ],
  },
  {
    rel: "antonym (opposite)", say: "is the opposite of",
    pairs: [
      { a: "Hot", b: "Cold", d: ["Warm", "Fire", "Summer", "Boil"] },
      { a: "Day", b: "Night", d: ["Sun", "Light", "Morning", "Noon"] },
      { a: "Rich", b: "Poor", d: ["Money", "Gold", "Wealth", "Happy"] },
    ],
  },
  {
    rel: "synonym (same meaning)", say: "means the same as",
    pairs: [
      { a: "Big", b: "Large", d: ["Small", "Tiny", "Heavy", "Tall"] },
      { a: "Begin", b: "Start", d: ["End", "Finish", "Late", "Stop"] },
      { a: "Happy", b: "Glad", d: ["Sad", "Angry", "Smile", "Laugh"] },
    ],
  },
  {
    rel: "raw material : product", say: "is made into",
    pairs: [
      { a: "Cotton", b: "Cloth", d: ["Seed", "Farm", "Needle", "Plant"] },
      { a: "Wood", b: "Furniture", d: ["Tree", "Axe", "Forest", "Carpenter"] },
      { a: "Milk", b: "Cheese", d: ["Cow", "White", "Glass", "Dairy"] },
      { a: "Sugarcane", b: "Sugar", d: ["Field", "Sweet", "Farmer", "Stalk"] },
    ],
  },
];

function genWordAnalogy(rng: Rng): DrillQuestion {
  const grp = pick(rng, WORD_BANK);
  const i = ri(rng, 0, grp.pairs.length - 1);
  let j = ri(rng, 0, grp.pairs.length - 1);
  if (j === i) j = (i + 1) % grp.pairs.length;
  const p1 = grp.pairs[i];
  const p2 = grp.pairs[j];
  const { options, answer } = choices(rng, p2.b, p2.d);
  return {
    prompt: `${p1.a} : ${p1.b} :: ${p2.a} : ?`,
    options,
    answer,
    solution: `Relation: ${grp.rel}. ${p1.a} ${grp.say} ${p1.b}, so ${p2.a} ${grp.say} ${p2.b}. The other options have a different link to ${p2.a}.`,
    shortcut: "Make one sentence from the first pair, then try the same sentence on every option.",
  };
}

function genAnalogyMix(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 4);
  return t === 0 ? genNumAnalogy(rng) : t === 1 ? genLetterAnalogy(rng) : t === 2 ? genOddNumber(rng) : t === 3 ? genOddLetters(rng) : genWordAnalogy(rng);
}

export function AnalogyDrill() {
  return <PracticeDrill generate={genAnalogyMix} title="Analogy and odd-one-out drill" caption="Mixed questions: number, letter and word analogies, odd number, odd letter group." />;
}
