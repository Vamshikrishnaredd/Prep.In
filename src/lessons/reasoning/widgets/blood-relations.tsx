"use client";

import { useMemo, useState } from "react";
import { Figure } from "@/components/viz/figure";
import { Button, Segmented, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { C } from "@/components/viz/colors";

/* ------------------------------------------------------------------ */
/* Relation engine: people, links, paths, and relation names           */
/* ------------------------------------------------------------------ */

type Gender = "m" | "f" | "u";
type Step = "Fa" | "Mo" | "Br" | "Si" | "So" | "Da" | "Hu" | "Wi" | "Pa" | "Ch" | "Sb" | "Sp";
type Rel = { kind: "parent" | "sib" | "spouse"; a: string; b: string; inferred?: boolean };

const WORD: Record<Step, string> = {
  Fa: "father", Mo: "mother", Br: "brother", Si: "sister", So: "son", Da: "daughter", Hu: "husband", Wi: "wife",
  Pa: "parent", Ch: "child", Sb: "brother or sister", Sp: "husband or wife",
};
const STEP_G: Partial<Record<Step, Gender>> = { Fa: "m", Br: "m", So: "m", Hu: "m", Mo: "f", Si: "f", Da: "f", Wi: "f" };
const EXPAND: Partial<Record<Step, Step[]>> = { Pa: ["Fa", "Mo"], Ch: ["So", "Da"], Sb: ["Br", "Si"], Sp: ["Hu", "Wi"] };

const NAMES: Record<string, string> = {
  Fa: "Father", Mo: "Mother", Br: "Brother", Si: "Sister", So: "Son", Da: "Daughter", Hu: "Husband", Wi: "Wife",
  "Fa>Fa": "Paternal grandfather", "Fa>Mo": "Paternal grandmother",
  "Mo>Fa": "Maternal grandfather", "Mo>Mo": "Maternal grandmother",
  "Fa>Br": "Paternal uncle", "Fa>Si": "Paternal aunt", "Mo>Br": "Maternal uncle", "Mo>Si": "Maternal aunt",
  "Fa>Br>Wi": "Paternal aunt (wife of father's brother)",
  "Fa>Si>Hu": "Paternal uncle (husband of father's sister)",
  "Mo>Br>Wi": "Maternal aunt (wife of mother's brother)",
  "Mo>Si>Hu": "Maternal uncle (husband of mother's sister)",
  "Fa>Br>So": "Cousin", "Fa>Br>Da": "Cousin", "Fa>Si>So": "Cousin", "Fa>Si>Da": "Cousin",
  "Mo>Br>So": "Cousin", "Mo>Br>Da": "Cousin", "Mo>Si>So": "Cousin", "Mo>Si>Da": "Cousin",
  "Br>So": "Nephew", "Si>So": "Nephew", "Br>Da": "Niece", "Si>Da": "Niece",
  "Br>Wi": "Sister-in-law (brother's wife)", "Si>Hu": "Brother-in-law (sister's husband)",
  "Wi>Br": "Brother-in-law (wife's brother)", "Wi>Si": "Sister-in-law (wife's sister)",
  "Hu>Br": "Brother-in-law (husband's brother)", "Hu>Si": "Sister-in-law (husband's sister)",
  "Wi>Fa": "Father-in-law", "Hu>Fa": "Father-in-law", "Wi>Mo": "Mother-in-law", "Hu>Mo": "Mother-in-law",
  "So>Wi": "Daughter-in-law", "Da>Hu": "Son-in-law",
  "So>So": "Grandson", "Da>So": "Grandson", "So>Da": "Granddaughter", "Da>Da": "Granddaughter",
  "So>Wi>Fa": "Co-father-in-law (samdhi)", "Da>Hu>Fa": "Co-father-in-law (samdhi)",
  "So>Wi>Mo": "Co-mother-in-law (samdhin)", "Da>Hu>Mo": "Co-mother-in-law (samdhin)",
  "Fa>Fa>Br": "Paternal grand-uncle", "Mo>Fa>Br": "Maternal grand-uncle",
};

/** Simplify a chain: "father's wife" is "mother", "brother's brother" is "brother", and so on. */
function reduceSteps(steps: Step[]): Step[] {
  const s = steps.slice();
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i];
      const b = s[i + 1];
      const aSib = a === "Br" || a === "Si";
      const aPar = a === "Fa" || a === "Mo";
      const aKid = a === "So" || a === "Da";
      let rep: Step[] | null = null;
      if (a === "Fa" && b === "Wi") rep = ["Mo"];
      else if (a === "Mo" && b === "Hu") rep = ["Fa"];
      else if (aSib && (b === "Br" || b === "Si")) rep = [b];
      else if (aSib && (b === "Fa" || b === "Mo")) rep = [b];
      else if (aPar && b === "So") rep = ["Br"];
      else if (aPar && b === "Da") rep = ["Si"];
      else if (aKid && (b === "Br" || b === "Si")) rep = [b === "Br" ? "So" : "Da"];
      if (rep) {
        s.splice(i, 2, ...rep);
        changed = true;
        break;
      }
    }
  }
  return s;
}

function expandAll(steps: Step[]): Step[][] {
  let out: Step[][] = [[]];
  for (const st of steps) {
    const opts: Step[] = EXPAND[st] ?? [st];
    out = out.flatMap((p) => opts.map((o) => [...p, o]));
  }
  return out;
}

/** Names for a chain. More than one name means a gender was not given. */
function nameOf(steps: Step[]): { names: string[]; reduced: Step[] } {
  const names: string[] = [];
  let reduced: Step[] = steps;
  let first = true;
  for (const v of expandAll(steps)) {
    const r = reduceSteps(v);
    if (first) {
      reduced = r;
      first = false;
    }
    const n = NAMES[r.join(">")];
    if (n && !names.includes(n)) names.push(n);
  }
  return { names, reduced };
}

function joinNames(names: string[]): string {
  return names.map((n, k) => (k === 0 ? n : n.toLowerCase())).join(" or ");
}

function possessive(steps: Step[]): string {
  return "my " + steps.map((s) => WORD[s]).map((w, k, a) => (k < a.length - 1 ? w + "'s" : w)).join(" ");
}

function neighbours(genders: Record<string, Gender>, rels: Rel[], n: string): { to: string; step: Step }[] {
  const out: { to: string; step: Step }[] = [];
  for (const r of rels) {
    if (r.kind === "parent") {
      if (r.a === n) {
        const g = genders[r.b] ?? "u";
        out.push({ to: r.b, step: g === "m" ? "So" : g === "f" ? "Da" : "Ch" });
      } else if (r.b === n) {
        const g = genders[r.a] ?? "u";
        out.push({ to: r.a, step: g === "m" ? "Fa" : g === "f" ? "Mo" : "Pa" });
      }
    } else {
      const o = r.a === n ? r.b : r.b === n ? r.a : null;
      if (o === null) continue;
      const g = genders[o] ?? "u";
      if (r.kind === "sib") out.push({ to: o, step: g === "m" ? "Br" : g === "f" ? "Si" : "Sb" });
      else {
        const gn = genders[n] ?? "u";
        out.push({ to: o, step: g === "m" ? "Hu" : g === "f" ? "Wi" : gn === "f" ? "Hu" : gn === "m" ? "Wi" : "Sp" });
      }
    }
  }
  return out;
}

function findPath(genders: Record<string, Gender>, rels: Rel[], from: string, to: string): { ids: string[]; steps: Step[] } | null {
  const seen = new Set<string>([from]);
  const queue: { id: string; ids: string[]; steps: Step[] }[] = [{ id: from, ids: [from], steps: [] }];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (!cur) break;
    if (cur.id === to) return { ids: cur.ids, steps: cur.steps };
    for (const nb of neighbours(genders, rels, cur.id)) {
      if (seen.has(nb.to)) continue;
      seen.add(nb.to);
      queue.push({ id: nb.to, ids: [...cur.ids, nb.to], steps: [...cur.steps, nb.step] });
    }
  }
  return null;
}

/** "How is a related to b?" means: a is the ___ of b. Walk from b to a. */
function relationOf(genders: Record<string, Gender>, rels: Rel[], a: string, b: string) {
  const p = findPath(genders, rels, b, a);
  if (!p) return null;
  const { names, reduced } = nameOf(p.steps);
  return { ...p, names, reduced };
}

/* ------------------------------------------------------------------ */
/* Tree drawing                                                        */
/* ------------------------------------------------------------------ */

type TNode = { id: string; name: string; g: Gender; x: number; y: number; fill?: string; ring?: string };
type TEdge = { kind: Rel["kind"]; a: string; b: string; dashed?: boolean; hl?: boolean; label?: string };

const HALF = 18;
const EDGE_COLOR = { parent: C.blue, sib: C.orange, spouse: C.magenta };
const r3 = (v: number) => Math.round(v * 1000) / 1000;

function wrap(s: string, max: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const w of s.split(" ")) {
    if (cur && (cur + " " + w).length > max) {
      out.push(cur);
      cur = w;
    } else cur = cur ? cur + " " + w : w;
  }
  if (cur) out.push(cur);
  return out;
}

function Tree({ nodes, edges, width, height, label }: { nodes: TNode[]; edges: TEdge[]; width: number; height: number; label: string }) {
  const byId = new Map(nodes.map((n) => [n.id, n] as const));
  return (
    <div className="min-w-0">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="mx-auto block h-auto w-full max-w-[560px]">
        {edges.map((e, k) => {
          const a = byId.get(e.a);
          const b = byId.get(e.b);
          if (!a || !b) return null;
          const col = EDGE_COLOR[e.kind];
          const sw = e.hl ? 4.5 : 2.5;
          const dash = e.dashed ? "6 4" : undefined;
          if (e.kind === "parent") {
            const y1 = a.y + HALF;
            const y2 = b.y - HALF;
            const ym = r3((y1 + y2) / 2);
            return (
              <g key={k}>
                <path d={`M ${a.x} ${y1} L ${a.x} ${ym} L ${b.x} ${ym} L ${b.x} ${y2}`} fill="none" stroke={col} strokeWidth={sw} strokeDasharray={dash} />
                {e.label && (
                  <text x={r3((a.x + b.x) / 2)} y={r3(ym - 4)} textAnchor="middle" fontSize={10} fill="#52525b">{e.label}</text>
                )}
              </g>
            );
          }
          const x1 = a.x < b.x ? a.x + HALF + 2 : a.x - HALF - 2;
          const x2 = a.x < b.x ? b.x - HALF - 2 : b.x + HALF + 2;
          const mid = r3((x1 + x2) / 2);
          if (e.kind === "sib") {
            return (
              <g key={k}>
                <line x1={x1} y1={a.y} x2={x2} y2={b.y} stroke={col} strokeWidth={sw} strokeDasharray={dash} />
                {e.label && <text x={mid} y={a.y - 8} textAnchor="middle" fontSize={10} fill="#52525b">{e.label}</text>}
              </g>
            );
          }
          return (
            <g key={k}>
              <line x1={x1} y1={a.y - 3} x2={x2} y2={b.y - 3} stroke={col} strokeWidth={e.hl ? 3 : 2} />
              <line x1={x1} y1={a.y + 3} x2={x2} y2={b.y + 3} stroke={col} strokeWidth={e.hl ? 3 : 2} />
              {e.label && <text x={mid} y={a.y - 10} textAnchor="middle" fontSize={10} fill="#52525b">{e.label}</text>}
            </g>
          );
        })}
        {nodes.map((n) => {
          const fill = n.fill ?? "#ffffff";
          const stroke = n.ring ?? "#3f3f46";
          const sw = n.ring ? 3.5 : 2;
          const lines = wrap(n.name, 12);
          return (
            <g key={n.id}>
              {n.g === "m" && <rect x={n.x - HALF} y={n.y - HALF} width={HALF * 2} height={HALF * 2} rx={4} fill={fill} stroke={stroke} strokeWidth={sw} />}
              {n.g === "f" && <circle cx={n.x} cy={n.y} r={HALF} fill={fill} stroke={stroke} strokeWidth={sw} />}
              {n.g === "u" && (
                <polygon
                  points={`${n.x},${n.y - HALF - 4} ${n.x + HALF + 4},${n.y} ${n.x},${n.y + HALF + 4} ${n.x - HALF - 4},${n.y}`}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={sw}
                />
              )}
              <text x={n.x} y={n.y + 6} textAnchor="middle" fontSize={17} fontWeight={700} fill="#27272a">
                {n.g === "m" ? "+" : n.g === "f" ? "−" : "?"}
              </text>
              <text textAnchor="middle" fontSize={12.5} fontWeight={600} fill="#18181b">
                {lines.map((ln, k) => (
                  <tspan key={k} x={n.x} y={n.y + HALF + 17 + k * 14}>{ln}</tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function NotationKey() {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-zinc-600">
      <span><b>+ square</b> = male</span>
      <span><b>{"−"} circle</b> = female</span>
      <span><b>? diamond</b> = gender not given</span>
      <span style={{ color: C.orange }}><b>one line</b> = brother / sister</span>
      <span style={{ color: C.magenta }}><b>double line</b> = husband and wife</span>
      <span style={{ color: C.blue }}><b>line down</b> = parent to child</span>
    </div>
  );
}

const HL_NEW = "#e0e7ff";
const HL_PATH = "#fde68a";
const RING = "#4f46e5";

/* ------------------------------------------------------------------ */
/* Figure 1: statement puzzles grow a tree                             */
/* ------------------------------------------------------------------ */

type Person = { id: string; g: Gender; gKnown: number; x: number; gen: number };
type Stmt = { text: string; show: string[]; rels: Rel[]; note: string };
type Puzzle = { key: string; label: string; people: Person[]; stmts: Stmt[]; a: string; b: string; wrong: string[]; slot: number };

const PUZZLES: Puzzle[] = [
  {
    key: "p1",
    label: "Puzzle 1",
    people: [
      { id: "Ravi", g: "m", gKnown: 1, x: 0, gen: 0 },
      { id: "Sita", g: "f", gKnown: 2, x: 1, gen: 0 },
      { id: "Hari", g: "m", gKnown: 4, x: 2, gen: 0 },
      { id: "Kiran", g: "m", gKnown: 3, x: 1, gen: 1 },
      { id: "Meena", g: "u", gKnown: 99, x: 2, gen: 1 },
    ],
    stmts: [
      { text: "Ravi is the brother of Sita.", show: ["Ravi", "Sita"], rels: [{ kind: "sib", a: "Ravi", b: "Sita" }], note: "Brother and sister sit on the same row, joined by one line. “Brother” tells us Ravi is male. It does not tell us anything about Sita yet." },
      { text: "Sita is the mother of Kiran.", show: ["Kiran"], rels: [{ kind: "parent", a: "Sita", b: "Kiran" }], note: "“Mother” means Sita is female. A child goes one row down. Kiran's gender is still not known." },
      { text: "Kiran is the brother of Meena.", show: ["Meena"], rels: [{ kind: "sib", a: "Kiran", b: "Meena" }, { kind: "parent", a: "Sita", b: "Meena", inferred: true }], note: "Kiran is male. Brothers and sisters have the same parents, so Meena also hangs from Sita (dashed = we worked it out). Meena's gender is never given, so she stays a diamond." },
      { text: "Hari is the husband of Sita.", show: ["Hari"], rels: [{ kind: "spouse", a: "Hari", b: "Sita" }], note: "A double line joins husband and wife. Hari is male." },
    ],
    a: "Ravi",
    b: "Meena",
    wrong: ["Paternal uncle", "Brother", "Cousin"],
    slot: 1,
  },
  {
    key: "p2",
    label: "Puzzle 2",
    people: [
      { id: "Arun", g: "m", gKnown: 1, x: 0.75, gen: 0 },
      { id: "Bala", g: "m", gKnown: 2, x: 0, gen: 1 },
      { id: "Dev", g: "m", gKnown: 3, x: 1.5, gen: 1 },
      { id: "Chitra", g: "u", gKnown: 99, x: 0, gen: 2 },
      { id: "Esha", g: "f", gKnown: 4, x: 1.5, gen: 2 },
    ],
    stmts: [
      { text: "Arun is the father of Bala.", show: ["Arun", "Bala"], rels: [{ kind: "parent", a: "Arun", b: "Bala" }], note: "Arun is male and one row above Bala." },
      { text: "Bala is the father of Chitra.", show: ["Chitra"], rels: [{ kind: "parent", a: "Bala", b: "Chitra" }], note: "Bala is male. Chitra is a child of Bala. We are not told if Chitra is a boy or a girl." },
      { text: "Dev is the brother of Bala.", show: ["Dev"], rels: [{ kind: "sib", a: "Dev", b: "Bala" }, { kind: "parent", a: "Arun", b: "Dev", inferred: true }], note: "Dev is male and shares Bala's parents, so Arun is Dev's father too (dashed line)." },
      { text: "Esha is the daughter of Dev.", show: ["Esha"], rels: [{ kind: "parent", a: "Dev", b: "Esha" }], note: "Esha is female and one row below Dev." },
    ],
    a: "Esha",
    b: "Chitra",
    wrong: ["Sister", "Niece", "Paternal aunt"],
    slot: 2,
  },
  {
    key: "p3",
    label: "Puzzle 3",
    people: [
      { id: "Mohan", g: "m", gKnown: 1, x: 0, gen: 0 },
      { id: "Lata", g: "f", gKnown: 1, x: 1, gen: 0 },
      { id: "Neha", g: "f", gKnown: 3, x: 1, gen: 1 },
      { id: "Om", g: "m", gKnown: 3, x: 2, gen: 1 },
      { id: "Pooja", g: "f", gKnown: 4, x: 3, gen: 1 },
    ],
    stmts: [
      { text: "Mohan is the husband of Lata.", show: ["Mohan", "Lata"], rels: [{ kind: "spouse", a: "Mohan", b: "Lata" }], note: "Husband means Mohan is male, so Lata (his wife) is female." },
      { text: "Lata is the mother of Neha.", show: ["Neha"], rels: [{ kind: "parent", a: "Lata", b: "Neha" }], note: "Neha is Lata's child, one row down. Her gender comes in the next line." },
      { text: "Neha is the wife of Om.", show: ["Om"], rels: [{ kind: "spouse", a: "Neha", b: "Om" }], note: "Neha is female (wife), so Om is male. Married people share a row." },
      { text: "Pooja is the sister of Om.", show: ["Pooja"], rels: [{ kind: "sib", a: "Pooja", b: "Om" }], note: "Pooja is female and Om's sister. She is on Neha's husband's side of the family." },
    ],
    a: "Pooja",
    b: "Neha",
    wrong: ["Sister", "Sister-in-law (brother's wife)", "Cousin"],
    slot: 0,
  },
];

function solvePuzzle(p: Puzzle) {
  const genders: Record<string, Gender> = {};
  for (const x of p.people) genders[x.id] = x.g;
  const rels = p.stmts.flatMap((s) => s.rels);
  return relationOf(genders, rels, p.a, p.b);
}

const PX = (x: number) => 60 + Math.round(x * 120);
const PY = (g: number) => 44 + g * 96;

export function FamilyTreeBuilder() {
  const [pi, setPi] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const st = useStepper(5);
  const p = PUZZLES[pi];
  const i = st.i;
  const sol = useMemo(() => solvePuzzle(p), [p]);
  const correct = sol ? (sol.names[0] ?? "?") : "?";
  const options = useMemo(() => {
    const arr = p.wrong.slice();
    arr.splice(p.slot, 0, correct);
    return arr;
  }, [p, correct]);

  const shownStmts = p.stmts.slice(0, i);
  const shownIds = new Set(shownStmts.flatMap((s) => s.show));
  const newIds = new Set(i > 0 ? p.stmts[i - 1].show : []);
  const atQuestion = i === p.stmts.length;
  const answered = choice !== null;
  const pathIds = new Set(answered && sol ? sol.ids : []);
  const pathPairs = new Set<string>();
  if (answered && sol) for (let k = 0; k + 1 < sol.ids.length; k++) pathPairs.add([sol.ids[k], sol.ids[k + 1]].sort().join("|"));

  const nodes: TNode[] = p.people
    .filter((x) => shownIds.has(x.id))
    .map((x) => ({
      id: x.id,
      name: x.id,
      g: i >= x.gKnown ? x.g : "u",
      x: PX(x.x),
      y: PY(x.gen),
      fill: pathIds.has(x.id) ? HL_PATH : newIds.has(x.id) ? HL_NEW : undefined,
      ring: atQuestion && (x.id === p.a || x.id === p.b) ? RING : undefined,
    }));
  const edges: TEdge[] = shownStmts.flatMap((s) =>
    s.rels.map((r) => ({ kind: r.kind, a: r.a, b: r.b, dashed: r.inferred, hl: pathPairs.has([r.a, r.b].sort().join("|")) })),
  );

  return (
    <Figure
      title="Family-tree builder"
      caption="Read one statement at a time and draw it. Never try to hold the whole family in your head."
      controls={
        <div className="space-y-3">
          <Segmented
            options={PUZZLES.map((q) => ({ value: q.key, label: q.label }))}
            value={p.key}
            onChange={(v) => {
              const k = PUZZLES.findIndex((q) => q.key === v);
              setPi(k < 0 ? 0 : k);
              setChoice(null);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="space-y-3">
        <Tree nodes={nodes} edges={edges} width={480} height={270} label={`Family tree after ${i} statements`} />
        <NotationKey />
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-[14px] leading-relaxed text-zinc-800">
          {i === 0 ? (
            <p>Press <b>Next</b> to read the first statement. The tree is empty now.</p>
          ) : (
            <>
              <ol className="list-decimal space-y-0.5 pl-5">
                {shownStmts.map((s, k) => (
                  <li key={k} className={k === i - 1 ? "font-semibold text-indigo-700" : "text-zinc-600"}>{s.text}</li>
                ))}
              </ol>
              <p className="mt-2 text-[13.5px] text-zinc-700"><b>Draw:</b> {p.stmts[i - 1].note}</p>
            </>
          )}
        </div>
        {atQuestion && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
            <div className="text-[14.5px] font-semibold text-zinc-900">How is {p.a} related to {p.b}?</div>
            <div className="text-[12.5px] text-zinc-600">({p.a} is the ___ of {p.b}.) Read it off the tree, then tap an answer.</div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {options.map((o, k) => {
                const isRight = o === correct;
                const cls =
                  choice === null
                    ? "border-zinc-200 bg-white hover:border-indigo-300"
                    : isRight
                      ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                      : k === choice
                        ? "border-rose-400 bg-rose-50 text-rose-900"
                        : "border-zinc-200 bg-white opacity-60";
                return (
                  <button key={k} type="button" onClick={() => setChoice(k)} className={`rounded-lg border px-3 py-2 text-left text-[13.5px] font-medium transition ${cls}`}>
                    {o}
                  </button>
                );
              })}
            </div>
            {answered && sol && (
              <p className="mt-3 text-[13.5px] leading-relaxed text-zinc-800">
                Start at {p.b} and walk to {p.a}: {sol.ids.join(" → ")}. The steps are {sol.steps.map((s) => WORD[s]).join(", ")}.
                {sol.reduced.join(">") !== sol.steps.join(">") && <> Simplified, that is {possessive(sol.reduced)}.</>} So {p.a} is the <b>{correct.toLowerCase()}</b> of {p.b}.
              </p>
            )}
          </div>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: relation calculator                                       */
/* ------------------------------------------------------------------ */

const BASE_STEPS: Step[] = ["Fa", "Mo", "Br", "Si", "So", "Da", "Hu", "Wi"];
const QUICK: { label: string; me: Gender; steps: Step[] }[] = [
  { label: "father's sister's son", me: "m", steps: ["Fa", "Si", "So"] },
  { label: "mother's brother's wife", me: "m", steps: ["Mo", "Br", "Wi"] },
  { label: "wife's brother", me: "m", steps: ["Wi", "Br"] },
  { label: "husband's sister", me: "f", steps: ["Hu", "Si"] },
  { label: "father's wife's brother", me: "m", steps: ["Fa", "Wi", "Br"] },
  { label: "son's wife's father", me: "m", steps: ["So", "Wi", "Fa"] },
];

function shortName(steps: Step[]): string {
  const n = nameOf(steps).names[0];
  return n ? n.split(" (")[0] : "Relative";
}

function buildChain(me: Gender, steps: Step[]) {
  const lv: number[] = [0];
  for (const s of steps) {
    const d = s === "Fa" || s === "Mo" ? -1 : s === "So" || s === "Da" ? 1 : 0;
    lv.push(lv[lv.length - 1] + d);
  }
  const minL = Math.min(...lv);
  const nodes: TNode[] = [];
  const edges: TEdge[] = [];
  let g: Gender = me;
  for (let k = 0; k <= steps.length; k++) {
    if (k > 0) g = STEP_G[steps[k - 1]] ?? "u";
    const last = k === steps.length;
    nodes.push({
      id: `n${k}`,
      name: k === 0 ? "Me" : shortName(steps.slice(0, k)),
      g,
      x: 56 + k * 96,
      y: 36 + (lv[k] - minL) * 46,
      fill: last && k > 0 ? HL_PATH : k === 0 ? HL_NEW : undefined,
      ring: last && k > 0 ? RING : undefined,
    });
    if (k > 0) {
      const s = steps[k - 1];
      const kind: Rel["kind"] = s === "Fa" || s === "Mo" || s === "So" || s === "Da" ? "parent" : s === "Br" || s === "Si" ? "sib" : "spouse";
      const upward = s === "Fa" || s === "Mo";
      edges.push({ kind, a: upward ? `n${k}` : `n${k - 1}`, b: upward ? `n${k - 1}` : `n${k}`, label: WORD[s] });
    }
  }
  return { nodes, edges };
}

export function RelationCalculator() {
  const [me, setMe] = useState<Gender>("m");
  const [steps, setSteps] = useState<Step[]>(["Fa", "Si", "So"]);
  const lastG: Gender = steps.length === 0 ? me : (STEP_G[steps[steps.length - 1]] ?? "u");
  const res = nameOf(steps);
  const { nodes, edges } = buildChain(me, steps);
  const phrase = steps.length === 0 ? "me" : possessive(steps);
  const changed = res.reduced.join(">") !== steps.join(">");

  return (
    <Figure
      title="Relation calculator"
      caption="Build a chain one word at a time. Each word moves you one step: up a row for a parent, down for a child, sideways for a brother, sister or spouse."
      controls={
        <div className="space-y-3">
          <Segmented
            label="I am"
            options={[{ value: "m", label: "A man" }, { value: "f", label: "A woman" }]}
            value={me}
            onChange={(v) => {
              setMe(v === "f" ? "f" : "m");
              setSteps([]);
            }}
          />
          <div className="flex flex-wrap gap-1.5">
            {BASE_STEPS.map((s) => {
              const off = steps.length >= 4 || (s === "Hu" && lastG !== "f") || (s === "Wi" && lastG !== "m");
              return (
                <Button key={s} size="sm" variant="secondary" disabled={off} onClick={() => setSteps((p) => [...p, s])}>
                  {WORD[s]}
                </Button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="ghost" disabled={steps.length === 0} onClick={() => setSteps((p) => p.slice(0, -1))}>Undo</Button>
            <Button size="sm" variant="ghost" disabled={steps.length === 0} onClick={() => setSteps([])}>Clear</Button>
          </div>
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Try one</div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK.map((q) => (
                <Button key={q.label} size="sm" variant="ghost" onClick={() => { setMe(q.me); setSteps(q.steps); }}>
                  {q.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        <Tree nodes={nodes} edges={edges} width={500} height={290} label={`Path for ${phrase}`} />
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-[14px] leading-relaxed text-zinc-800">
          <div className="text-zinc-600">Chain: <b className="text-zinc-900">{phrase}</b></div>
          {steps.length === 0 ? (
            <p className="mt-1">Tap the words above to start a chain.</p>
          ) : (
            <>
              <div className="mt-1 text-[16px] font-bold text-indigo-700">{res.names[0] ?? "A more distant relative (read the path on the tree)"}</div>
              {changed && <p className="mt-1 text-[13px] text-zinc-600">Simplify first: {phrase} is the same as <b>{possessive(res.reduced)}</b>.</p>}
              {steps.length === 1 && <p className="mt-1 text-[13px] text-zinc-600">One step is a direct relation.</p>}
            </>
          )}
        </div>
        <NotationKey />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: coded relations                                           */
/* ------------------------------------------------------------------ */

type OpDef = { sym: string; word: string; rel: "parentOf" | "childOf" | "sibOf" | "spouseOf"; g: "m" | "f" };

const SETS: OpDef[][] = [
  [
    { sym: "+", word: "mother", rel: "parentOf", g: "f" },
    { sym: "−", word: "brother", rel: "sibOf", g: "m" },
    { sym: "×", word: "sister", rel: "sibOf", g: "f" },
    { sym: "÷", word: "father", rel: "parentOf", g: "m" },
  ],
  [
    { sym: "+", word: "father", rel: "parentOf", g: "m" },
    { sym: "−", word: "wife", rel: "spouseOf", g: "f" },
    { sym: "×", word: "brother", rel: "sibOf", g: "m" },
    { sym: "÷", word: "daughter", rel: "childOf", g: "f" },
  ],
];

function buildCoded(letters: string[], ops: OpDef[], upto: number) {
  const genders: Record<string, Gender> = {};
  const rels: Rel[] = [];
  let ok = true;
  for (let k = 0; k < upto; k++) {
    const a = letters[k];
    const b = letters[k + 1];
    const op = ops[k];
    const wanted: Gender[] = [op.g];
    if (op.rel === "spouseOf") rels.push({ kind: "spouse", a, b });
    else if (op.rel === "sibOf") rels.push({ kind: "sib", a, b });
    else if (op.rel === "parentOf") rels.push({ kind: "parent", a, b });
    else rels.push({ kind: "parent", a: b, b: a });
    if (genders[a] && genders[a] !== wanted[0]) ok = false;
    genders[a] = op.g;
    if (op.rel === "spouseOf") {
      const og: Gender = op.g === "m" ? "f" : "m";
      if (genders[b] && genders[b] !== og) ok = false;
      genders[b] = og;
    }
  }
  return { genders, rels, ok };
}

function inferParents(rels: Rel[]): Rel[] {
  const out: Rel[] = [];
  for (let pass = 0; pass < 3; pass++) {
    for (const p of [...rels, ...out]) {
      if (p.kind !== "parent") continue;
      for (const s of rels) {
        if (s.kind !== "sib" || (s.a !== p.b && s.b !== p.b)) continue;
        const d = s.a === p.b ? s.b : s.a;
        if (![...rels, ...out].some((r) => r.kind === "parent" && r.a === p.a && r.b === d)) out.push({ kind: "parent", a: p.a, b: d, inferred: true });
      }
    }
  }
  return out;
}

function levelsOf(letters: string[], rels: Rel[]): Record<string, number> {
  const lv: Record<string, number> = { [letters[0]]: 0 };
  for (let pass = 0; pass < 5; pass++) {
    for (const r of rels) {
      const da = r.kind === "parent" ? 1 : 0;
      if (lv[r.a] !== undefined && lv[r.b] === undefined) lv[r.b] = lv[r.a] + da;
      else if (lv[r.b] !== undefined && lv[r.a] === undefined) lv[r.a] = lv[r.b] - da;
    }
  }
  const mn = Math.min(...Object.values(lv));
  for (const k of Object.keys(lv)) lv[k] -= mn;
  return lv;
}

type Expr = { set: 0 | 1; text: string; a: string; b: string };
const EXPRS: Expr[] = [
  { set: 0, text: "P + Q − R × S", a: "P", b: "S" },
  { set: 0, text: "A ÷ B × C + D", a: "A", b: "D" },
  { set: 0, text: "M − N ÷ O + R", a: "M", b: "O" },
  { set: 1, text: "P + Q − R × S", a: "P", b: "R" },
  { set: 1, text: "A ÷ B + C − D", a: "D", b: "A" },
  { set: 1, text: "X × Y ÷ Z + W", a: "X", b: "W" },
];

function parseExpr(e: Expr) {
  const tokens = e.text.split(" ");
  const letters = tokens.filter((_, k) => k % 2 === 0);
  const ops = tokens.filter((_, k) => k % 2 === 1).map((s) => SETS[e.set].find((o) => o.sym === s) as OpDef);
  return { tokens, letters, ops };
}

function genderLabel(g: Gender) {
  return g === "m" ? "male" : g === "f" ? "female" : "not known";
}

export function CodedRelations() {
  const [set, setSet] = useState(0);
  const [ex, setEx] = useState(0);
  const [flip, setFlip] = useState(false);
  const [reveal, setReveal] = useState(false);
  const st = useStepper(4);
  const i = st.i;
  const inSet = EXPRS.filter((e) => e.set === set);
  const e = inSet[Math.min(ex, inSet.length - 1)];
  const { tokens, letters, ops } = parseExpr(e);
  const full = buildCoded(letters, ops, ops.length);
  const lv = levelsOf(letters, full.rels);
  const maxLv = Math.max(...Object.values(lv));
  const part = buildCoded(letters, ops, i);
  const inferred = inferParents(part.rels);
  const shown = letters.slice(0, i + 1);
  const asked: [string, string] = flip ? [e.b, e.a] : [e.a, e.b];
  const done = i === ops.length;
  const res = done ? relationOf(full.genders, full.rels, asked[0], asked[1]) : null;

  const nodes: TNode[] = shown.map((id, idx) => ({
    id,
    name: id,
    g: part.genders[id] ?? "u",
    x: 50 + idx * 100,
    y: 40 + (lv[id] ?? 0) * 84,
    fill: idx === i ? HL_NEW : undefined,
    ring: done && (id === asked[0] || id === asked[1]) ? RING : undefined,
  }));
  const edges: TEdge[] = [
    ...part.rels.map((r) => ({ kind: r.kind, a: r.a, b: r.b })),
    ...inferred.map((r) => ({ kind: r.kind, a: r.a, b: r.b, dashed: true })),
  ];
  const reset = () => {
    st.reset();
    setReveal(false);
  };

  return (
    <Figure
      title="Decode a coded relation"
      caption="Tap the signs one by one. Each sign is a relation between the two letters beside it. Watch which genders are known and which are not."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Code"
            options={[{ value: "0", label: "Code 1" }, { value: "1", label: "Code 2" }]}
            value={String(set)}
            onChange={(v) => {
              setSet(v === "1" ? 1 : 0);
              setEx(0);
              setFlip(false);
              reset();
            }}
          />
          <Segmented
            label="Expression"
            options={inSet.map((q, k) => ({ value: String(k), label: q.text }))}
            value={String(Math.min(ex, inSet.length - 1))}
            onChange={(v) => {
              setEx(Number(v));
              setFlip(false);
              reset();
            }}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-[13px] sm:grid-cols-2">
          {SETS[set].map((o) => (
            <div key={o.sym}><b className="font-mono text-indigo-700">A {o.sym} B</b> means A is the {o.word} of B</div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[20px] font-semibold">
          {tokens.map((t, k) => {
            const isOp = k % 2 === 1;
            const idx = isOp ? (k - 1) / 2 : k / 2;
            const active = isOp ? idx === i - 1 : idx === i;
            const on = isOp ? idx < i : idx <= i;
            return (
              <button
                key={k}
                type="button"
                onClick={() => {
                  st.set(isOp ? idx + 1 : idx);
                  setReveal(false);
                }}
                className={`min-w-9 rounded-lg border px-2 py-1 font-mono transition ${
                  active ? "border-indigo-500 bg-indigo-100 text-indigo-900" : on ? "border-zinc-300 bg-white text-zinc-900" : "border-zinc-200 bg-zinc-50 text-zinc-400"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
        <Tree nodes={nodes} edges={edges} width={400} height={Math.round(40 + maxLv * 84 + 62)} label={`Tree for ${e.text} after ${i} signs`} />
        <NotationKey />
        <div className="rounded-xl border border-zinc-200 bg-white p-3 text-[13.5px] leading-relaxed text-zinc-800">
          {i === 0 ? (
            <p>Only the first letter is on the board. Press <b>Next</b> to decode the first sign.</p>
          ) : (
            <ul className="space-y-1">
              {ops.slice(0, i).map((o, k) => (
                <li key={k}>
                  <b className="font-mono">{letters[k]} {o.sym} {letters[k + 1]}</b>: {letters[k]} is the {o.word} of {letters[k + 1]}, so {letters[k]} is <b>{o.g === "m" ? "male" : "female"}</b>.
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5 text-[12px]">
            {shown.map((id) => (
              <span key={id} className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5">{id}: {genderLabel(part.genders[id] ?? "u")}</span>
            ))}
          </div>
        </div>
        {done && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 text-[14px] text-zinc-800">
            <div className="font-semibold text-zinc-900">How is {asked[0]} related to {asked[1]}?</div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Toggle label="Ask it the other way round" checked={flip} onChange={(v) => { setFlip(v); setReveal(false); }} />
              <Button size="sm" onClick={() => setReveal(true)}>Show the answer</Button>
            </div>
            {reveal && res && (
              <div className="mt-3 space-y-2">
                <div className="text-[16px] font-bold text-indigo-700">{asked[0]} is the {joinNames(res.names) || "a distant relative"} of {asked[1]}</div>
                <p className="text-[13px] text-zinc-700">
                  Walk from {asked[1]} to {asked[0]}: {res.ids.join(" → ")} ({res.steps.map((s) => WORD[s]).join(", ")}).
                  {res.reduced.join(">") !== res.steps.join(">") && <> Simplified: {possessive(res.reduced)}.</>}
                </p>
                {res.names.length > 1 && (
                  <p className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-[13px] text-amber-900">
                    <b>Gender trap.</b> No sign says whether {res.ids[res.ids.length - 1]} is male or female, so the answer can be {joinNames(res.names)}. Do not pick one. In an exam this is often the option &ldquo;cannot be determined&rdquo;.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: practice drill                                            */
/* ------------------------------------------------------------------ */

const POOL_M = ["Arun", "Ravi", "Kiran", "Suresh", "Mahesh", "Ramesh", "Sunil", "Vijay", "Anil", "Rajesh"];
const POOL_F = ["Sita", "Lata", "Meena", "Radha", "Anita", "Divya", "Sunita", "Kavita", "Lakshmi"];
const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "J", "K", "L", "M", "N", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"];

const DRILL_CHAINS: Step[][] = [
  ["Fa", "Si"], ["Mo", "Br"], ["Fa", "Br", "So"], ["Mo", "Si", "Da"], ["Br", "Wi"], ["Si", "Hu"], ["Wi", "Br"], ["Hu", "Si"],
  ["Si", "So"], ["Br", "Da"], ["Wi", "Fa"], ["So", "Wi"], ["Da", "Hu"], ["Fa", "Br", "Wi"], ["Mo", "Si", "Hu"],
  ["Fa", "Fa"], ["Mo", "Mo"], ["Mo", "Fa"], ["So", "So"], ["Da", "Da"],
  ["Fa", "Wi", "Br"], ["Mo", "Hu", "Si"], ["Mo", "So", "Da"], ["Fa", "Da", "So"], ["Mo", "Mo", "Hu"], ["So", "Wi", "Fa"],
].filter((c) => nameOf(c as Step[]).names.length === 1) as Step[][];

const DRILL_NAMES = Array.from(new Set(DRILL_CHAINS.map((c) => nameOf(c).names[0])));

function sample<T>(rng: Rng, arr: readonly T[], n: number): T[] {
  const a = [...arr];
  for (let k = a.length - 1; k > 0; k--) {
    const j = ri(rng, 0, k);
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a.slice(0, n);
}

function distractorsFor(rng: Rng, name: string): string[] {
  const out: string[] = [];
  if (name.includes("Paternal")) out.push(name.replace("Paternal", "Maternal"));
  else if (name.includes("Maternal")) out.push(name.replace("Maternal", "Paternal"));
  const pool = DRILL_NAMES.filter((n) => n !== name && !out.includes(n));
  return out.concat(sample(rng, pool, 4)).slice(0, 3);
}

function shortcutFor(name: string): string | undefined {
  if (name === "Cousin") return "Children of your uncles and aunts are your cousins.";
  if (name.includes("Paternal") || name.includes("Maternal")) return "Paternal = father's side, maternal = mother's side. A parent's brother is an uncle, a parent's sister is an aunt.";
  if (name.includes("in-law") || name.includes("samdhi") || name.includes("samdhin")) return "In-law = related by marriage: your spouse's close family, or the spouse of your brother or sister.";
  if (name === "Nephew" || name === "Niece") return "A brother's or sister's child is your nephew (boy) or niece (girl).";
  return undefined;
}

function pointPhrase(chain: Step[]): string {
  const last = WORD[chain[chain.length - 1]];
  const inner = chain.slice(0, -1);
  const parts = inner.map((s, k) => (k > 0 && k === inner.length - 1 && (s === "Br" || s === "Si" || s === "So" || s === "Da") ? "only " : "") + WORD[s]);
  return `the ${last} of my ` + parts.map((w, k) => (k < parts.length - 1 ? w + "'s" : w)).join(" ");
}

function speakerGender(rng: Rng, chain: Step[]): Gender {
  if (chain[0] === "Wi") return "m";
  if (chain[0] === "Hu") return "f";
  if ((chain[0] === "Fa" || chain[0] === "Mo") && (chain[1] === "So" || chain[1] === "Da")) return chain[1] === "So" ? "f" : "m";
  return ri(rng, 0, 1) === 0 ? "m" : "f";
}

function genPhoto(rng: Rng): DrillQuestion {
  const chain = pick(rng, DRILL_CHAINS);
  const g = speakerGender(rng, chain);
  const who = g === "m" ? pick(rng, POOL_M) : pick(rng, POOL_F);
  const res = nameOf(chain);
  const ans = res.names[0];
  const lastG = STEP_G[chain[chain.length - 1]] ?? "m";
  const noun = lastG === "m" ? "man" : "woman";
  const he = lastG === "m" ? "He" : "She";
  const { options, answer } = choices(rng, ans, distractorsFor(rng, ans));
  const simplified = res.reduced.join(">") !== chain.join(">");
  return {
    prompt: `Pointing to a photograph of a ${noun}, ${who} says, "${he} is ${pointPhrase(chain)}." How is the ${noun} related to ${who}?`,
    options,
    answer,
    solution: `Start with ${who} and follow the chain: ${chain.map((s) => WORD[s]).join(" → ")}.${simplified ? ` Simplify first: ${possessive(chain)} is the same as ${possessive(res.reduced)}.` : ""} So the ${noun} is ${who}'s ${ans.toLowerCase()}.`,
    shortcut: shortcutFor(ans),
  };
}

function genTrap(rng: Rng): DrillQuestion {
  const female = ri(rng, 0, 1) === 0;
  const boy = ri(rng, 0, 1) === 0;
  const who = female ? pick(rng, POOL_F) : pick(rng, POOL_M);
  const ans = boy ? "Son" : "Daughter";
  const { options, answer } = choices(rng, ans, boy ? ["Brother", "Nephew", "Cousin"] : ["Sister", "Niece", "Cousin"]);
  const line = female ? `${boy ? "His" : "Her"} mother is the only daughter of my mother.` : `${boy ? "His" : "Her"} father is the only son of my father.`;
  return {
    prompt: `Pointing to a ${boy ? "boy" : "girl"}, ${who} says, "${line}" How is the ${boy ? "boy" : "girl"} related to ${who}?`,
    options,
    answer,
    solution: female
      ? `The only daughter of ${who}'s mother is ${who} herself. So the child's mother is ${who}, and the ${boy ? "boy is her son" : "girl is her daughter"}.`
      : `The only son of ${who}'s father is ${who} himself. So the child's father is ${who}, and the ${boy ? "boy is his son" : "girl is his daughter"}.`,
    shortcut: "Watch for “only”: if the speaker has the same gender as the “only son/daughter”, that person is the speaker.",
  };
}

function genCoded(rng: Rng): DrillQuestion {
  let found: { set: OpDef[]; o: OpDef[]; ids: string[] } | null = null;
  for (let t = 0; t < 200 && !found; t++) {
    const set = SETS[ri(rng, 0, 1)];
    const o = [pick(rng, set), pick(rng, set)];
    const ids = sample(rng, LETTERS, 3);
    const b = buildCoded(ids, o, 2);
    if (!b.ok) continue;
    const r = relationOf(b.genders, b.rels, ids[0], ids[2]);
    if (r && r.names.length === 1) found = { set, o, ids };
  }
  const f = found ?? { set: SETS[0], o: [SETS[0][0], SETS[0][3]], ids: ["A", "B", "C"] };
  const b = buildCoded(f.ids, f.o, 2);
  const r = relationOf(b.genders, b.rels, f.ids[0], f.ids[2]);
  const ans = r ? r.names[0] : "Mother";
  const expr = `${f.ids[0]} ${f.o[0].sym} ${f.ids[1]} ${f.o[1].sym} ${f.ids[2]}`;
  const { options, answer } = choices(rng, ans, distractorsFor(rng, ans));
  const legend = f.set.map((o) => `A ${o.sym} B means A is the ${o.word} of B`).join("; ");
  return {
    prompt: `${legend}. In ${expr}, how is ${f.ids[0]} related to ${f.ids[2]}?`,
    options,
    answer,
    solution: `${f.ids[0]} ${f.o[0].sym} ${f.ids[1]}: ${f.ids[0]} is the ${f.o[0].word} of ${f.ids[1]}. ${f.ids[1]} ${f.o[1].sym} ${f.ids[2]}: ${f.ids[1]} is the ${f.o[1].word} of ${f.ids[2]}. Walk from ${f.ids[2]} to ${f.ids[0]}: ${r ? r.steps.map((s) => WORD[s]).join(", ") : ""}.${r && r.reduced.join(">") !== r.steps.join(">") ? ` Simplified: ${possessive(r.reduced)}.` : ""} So ${f.ids[0]} is the ${ans.toLowerCase()} of ${f.ids[2]}.`,
    shortcut: shortcutFor(ans),
  };
}

function genRelations(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 5);
  if (t <= 2) return genPhoto(rng);
  if (t === 3) return genTrap(rng);
  return genCoded(rng);
}

export function RelationsDrill() {
  return <PracticeDrill generate={genRelations} title="Blood relations drill" caption="Photograph sentences, chained relations and coded relations. Draw a quick tree on paper for each one." />;
}
