"use client";

import { useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Plot, FnPath, Dot, Label } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { PracticeDrill, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";

/* ------------------------------------------------------------------ */
/* Engine: brute force over a small candidate set                      */
/* ------------------------------------------------------------------ */

type Letter = "A" | "B" | "C" | "D" | "E";
type Stmt<T> = (t: T) => boolean;

const LETTERS: Letter[] = ["A", "B", "C", "D", "E"];
const LETTER_TEXT: Record<Letter, string> = {
  A: "I alone is enough, II alone is not",
  B: "II alone is enough, I alone is not",
  C: "either statement alone is enough",
  D: "both together are needed, neither alone is enough",
  E: "even both together are not enough",
};

function distinctAnswers<T>(set: T[], ans: (t: T) => string): string[] {
  return [...new Set(set.map(ans))];
}
/** Enough = the set is not empty and every candidate gives the same answer. */
function isEnough<T>(set: T[], ans: (t: T) => string): boolean {
  return set.length > 0 && distinctAnswers(set, ans).length === 1;
}
function full<T>(all: T[], f1: Stmt<T>, f2: Stmt<T>, ans: (t: T) => string) {
  const set1 = all.filter(f1);
  const set2 = all.filter(f2);
  const setb = all.filter((t) => f1(t) && f2(t));
  const e1 = isEnough(set1, ans);
  const e2 = isEnough(set2, ans);
  const eb = isEnough(setb, ans);
  let letter: Letter;
  if (e1 && e2) letter = "C";
  else if (e1) letter = "A";
  else if (e2) letter = "B";
  else if (eb) letter = "D";
  else letter = "E";
  return { set1, set2, setb, e1, e2, eb, letter };
}

type Pt = { x: number; y: number };
const line = (lo: number, hi: number): Pt[] => Array.from({ length: hi - lo + 1 }, (_, i) => ({ x: lo + i, y: 0 }));
const gridPts = (lo: number, hi: number): Pt[] => {
  const out: Pt[] = [];
  for (let y = lo; y <= hi; y++) for (let x = lo; x <= hi; x++) out.push({ x, y });
  return out;
};
const r3 = (v: number) => Math.round(v * 1000) / 1000;

type Preset = {
  id: string;
  short: string;
  q: string;
  kind: "value" | "yesno";
  cands: Pt[];
  ans: (p: Pt) => string;
  t1: string;
  t2: string;
  f1: Stmt<Pt>;
  f2: Stmt<Pt>;
};

const PRESETS: Preset[] = [
  {
    id: "age",
    short: "Age",
    q: "What is Ravi's age x? (a whole number from 1 to 30)",
    kind: "value",
    cands: line(1, 30),
    ans: (p) => String(p.x),
    t1: "x is a multiple of 4.",
    t2: "x is between 9 and 15.",
    f1: (p) => p.x % 4 === 0,
    f2: (p) => p.x > 9 && p.x < 15,
  },
  {
    id: "system",
    short: "Two numbers",
    q: "What is x? (x and y are whole numbers from 1 to 10)",
    kind: "value",
    cands: gridPts(1, 10).filter((p) => p.x >= 1),
    ans: (p) => String(p.x),
    t1: "x + y = 10.",
    t2: "x − y = 2.",
    f1: (p) => p.x + p.y === 10,
    f2: (p) => p.x - p.y === 2,
  },
  {
    id: "yesno",
    short: "Yes / no",
    q: "Is x greater than 5? (x is a whole number from 1 to 20)",
    kind: "yesno",
    cands: line(1, 20),
    ans: (p) => (p.x > 5 ? "Yes" : "No"),
    t1: "x is a multiple of 6.",
    t2: "x is less than 10.",
    f1: (p) => p.x % 6 === 0,
    f2: (p) => p.x < 10,
  },
  {
    id: "rank",
    short: "Rank",
    q: "What is Meena's rank from the top? (1 to 30)",
    kind: "value",
    cands: line(1, 30),
    ans: (p) => String(p.x),
    t1: "Meena is 4th from the bottom in a class of 25.",
    t2: "Meena is 10 places below Anil, who is 12th from the top.",
    f1: (p) => p.x === 25 - 4 + 1,
    f2: (p) => p.x === 12 + 10,
  },
  {
    id: "direction",
    short: "Direction",
    q: "Is Ravi now to the north-east of his start? (grid: east is +x, north is +y, in km)",
    kind: "yesno",
    cands: gridPts(-5, 5),
    ans: (p) => (p.x > 0 && p.y > 0 ? "Yes" : "No"),
    t1: "He is exactly 5 km from the start in a straight line.",
    t2: "He is to the east of the start.",
    f1: (p) => p.x * p.x + p.y * p.y === 25,
    f2: (p) => p.x > 0,
  },
  {
    id: "weight",
    short: "Weight",
    q: "What is Sita's weight x in kg? (a whole number from 30 to 60)",
    kind: "value",
    cands: line(30, 60),
    ans: (p) => String(p.x),
    t1: "x is more than 40.",
    t2: "x is a multiple of 17 and more than 40.",
    f1: (p) => p.x > 40,
    f2: (p) => p.x % 17 === 0 && p.x > 40,
  },
];

function keptOf(p: Preset, on1: boolean, on2: boolean): Pt[] {
  return p.cands.filter((c) => (!on1 || p.f1(c)) && (!on2 || p.f2(c)));
}

/* ------------------------------------------------------------------ */
/* 1. Flowchart of the five options                                    */
/* ------------------------------------------------------------------ */

type FNode = { id: string; x: number; y: number; w: number; label: string; leaf: boolean };
const FNODES: FNode[] = [
  { id: "N1", x: 320, y: 28, w: 150, label: "I alone enough?", leaf: false },
  { id: "N2y", x: 170, y: 118, w: 150, label: "II alone enough?", leaf: false },
  { id: "N2n", x: 470, y: 118, w: 150, label: "II alone enough?", leaf: false },
  { id: "C", x: 60, y: 218, w: 116, label: "C: either alone", leaf: true },
  { id: "A", x: 200, y: 218, w: 116, label: "A: I alone", leaf: true },
  { id: "B", x: 340, y: 218, w: 116, label: "B: II alone", leaf: true },
  { id: "N3", x: 510, y: 218, w: 150, label: "Together enough?", leaf: false },
  { id: "D", x: 435, y: 298, w: 116, label: "D: both needed", leaf: true },
  { id: "E", x: 575, y: 298, w: 116, label: "E: not enough", leaf: true },
];
const FEDGES: [string, string, string][] = [
  ["N1", "N2y", "Yes"],
  ["N1", "N2n", "No"],
  ["N2y", "C", "Yes"],
  ["N2y", "A", "No"],
  ["N2n", "B", "Yes"],
  ["N2n", "N3", "No"],
  ["N3", "D", "Yes"],
  ["N3", "E", "No"],
];
function pathFor(l: Letter): string[] {
  if (l === "A") return ["N1", "N2y", "A"];
  if (l === "C") return ["N1", "N2y", "C"];
  if (l === "B") return ["N1", "N2n", "B"];
  if (l === "D") return ["N1", "N2n", "N3", "D"];
  return ["N1", "N2n", "N3", "E"];
}
const nodeById = (id: string): FNode => FNODES.find((n) => n.id === id) ?? FNODES[0];

function enoughText(e: boolean, who: string, n: number): string {
  if (n === 0) return `${who} leaves no case at all.`;
  return e
    ? `${who} leaves ${n} case${n === 1 ? "" : "s"} but they all give one answer, so it is enough.`
    : `${who} leaves ${n} case${n === 1 ? "" : "s"} with different answers, so it is not enough.`;
}

export function FlowWidget() {
  const [pid, setPid] = useState("age");
  const st = useStepper(4);
  const p = PRESETS.find((x) => x.id === pid) ?? PRESETS[0];
  const r = full(p.cands, p.f1, p.f2, p.ans);
  const path = pathFor(r.letter);
  const s = Math.max(0, Math.min(st.i, path.length - 1));
  const lit = path.slice(0, s + 1);
  const cur = path[s];

  let text: string;
  if (cur === "N1") text = `Test statement I alone. ${enoughText(r.e1, "I", r.set1.length)}`;
  else if (cur === "N2y" || cur === "N2n") text = `Now test statement II alone. ${enoughText(r.e2, "II", r.set2.length)}`;
  else if (cur === "N3") text = `Neither alone works, so put them together. ${enoughText(r.eb, "I and II together", r.setb.length)}`;
  else text = `Answer ${r.letter}: ${LETTER_TEXT[r.letter]}.`;

  return (
    <Figure
      title="Walk the flowchart"
      caption="Pick a sample question, then press Next. The lit path is the test you just did."
      controls={
        <div className="flex flex-col gap-3">
          <Segmented
            label="Sample question"
            options={PRESETS.map((x) => ({ value: x.id, label: x.short }))}
            value={pid}
            onChange={(v) => {
              setPid(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="mb-3 space-y-1 text-sm">
        <p>
          <b>Question:</b> {p.q}
        </p>
        <p>
          <b>I.</b> {p.t1}
        </p>
        <p>
          <b>II.</b> {p.t2}
        </p>
      </div>
      <svg viewBox="0 0 640 330" className="w-full" role="img" aria-label="Flowchart for the five data sufficiency options">
        {FEDGES.map(([a, b, lab]) => {
          const na = nodeById(a);
          const nb = nodeById(b);
          const on = lit.includes(a) && lit.includes(b) && path.indexOf(b) === path.indexOf(a) + 1;
          const mx = r3((na.x + nb.x) / 2);
          const my = r3((na.y + 17 + nb.y - 17) / 2);
          return (
            <g key={`${a}-${b}`}>
              <line x1={na.x} y1={na.y + 17} x2={nb.x} y2={nb.y - 17} stroke={on ? C.blue : C.faint} strokeWidth={on ? 3 : 1.5} />
              <text x={mx + (nb.x < na.x ? -14 : nb.x > na.x ? 14 : 14)} y={my} textAnchor="middle" fontSize={12} fill={on ? C.blue : C.muted}>
                {lab}
              </text>
            </g>
          );
        })}
        {FNODES.map((n) => {
          const on = lit.includes(n.id);
          const final = on && n.leaf;
          const fill = final ? C.green : on ? C.blue : "none";
          return (
            <g key={n.id}>
              <rect x={n.x - n.w / 2} y={n.y - 17} width={n.w} height={34} rx={n.leaf ? 17 : 6} fill={fill} stroke={on ? fill : C.faint} strokeWidth={1.5} />
              <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize={14} fontWeight={on ? 700 : 400} fill={on ? "#fff" : C.muted}>
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>
      <Narration>{text}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Possibility sets                                                  */
/* ------------------------------------------------------------------ */

function SetView({ p, on1, on2 }: { p: Preset; on1: boolean; on2: boolean }) {
  const xs = [...new Set(p.cands.map((c) => c.x))].sort((a, b) => a - b);
  const ys = [...new Set(p.cands.map((c) => c.y))].sort((a, b) => b - a);
  const oneD = ys.length === 1;
  const cell = oneD ? 20 : 26;
  const ml = oneD ? 4 : 24;
  const mb = 18;
  const W = ml + xs.length * cell + 4;
  const H = ys.length * cell + mb + 4;
  const kept = keptOf(p, on1, on2);
  const keptSet = new Set(kept.map((c) => `${c.x},${c.y}`));
  const single = kept.length === 1;
  return (
    <div className="min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: W * 1.4 }} role="img" aria-label="Candidate cases still possible">
        {xs.map((x, i) =>
          oneD && xs.length > 16 && x % 5 !== 0 && !keptSet.has(`${x},0`) ? null : (
            <text key={`lx${x}`} x={r3(ml + (i + 0.5) * cell)} y={ys.length * cell + 14} textAnchor="middle" fontSize={9} fill={C.muted}>
              {x}
            </text>
          ),
        )}
        {!oneD &&
          ys.map((y, j) => (
            <text key={`ly${y}`} x={ml - 6} y={r3((j + 0.5) * cell + 3)} textAnchor="end" fontSize={9} fill={C.muted}>
              {y}
            </text>
          ))}
        {p.cands.map((c) => {
          const i = xs.indexOf(c.x);
          const j = ys.indexOf(c.y);
          const key = `${c.x},${c.y}`;
          const k = keptSet.has(key);
          const a = p.ans(c);
          const fill = !k ? C.faint : p.kind === "yesno" ? (a === "Yes" ? C.green : C.orange) : single ? C.green : C.blue;
          return (
            <circle key={key} cx={r3(ml + (i + 0.5) * cell)} cy={r3((j + 0.5) * cell)} r={cell * 0.33} fill={fill} opacity={k ? 1 : 0.3}>
              <title>{`${oneD ? `x = ${c.x}` : `x = ${c.x}, y = ${c.y}`}: answer ${a}`}</title>
            </circle>
          );
        })}
      </svg>
    </div>
  );
}

export function PossibilityWidget() {
  const [pid, setPid] = useState("age");
  const [on1, setOn1] = useState(false);
  const [on2, setOn2] = useState(false);
  const p = PRESETS.find((x) => x.id === pid) ?? PRESETS[0];
  const kept = keptOf(p, on1, on2);
  const ans = distinctAnswers(kept, p.ans);
  const enough = kept.length > 0 && ans.length === 1;
  const r = full(p.cands, p.f1, p.f2, p.ans);
  let text: string;
  if (kept.length === 0) text = "No case fits both statements. Real exam data never does this.";
  else if (enough) text = p.kind === "yesno" ? `Every case left gives "${ans[0]}". One answer, so this is enough.` : `Only one answer is left: ${ans[0]}. This is enough.`;
  else text = p.kind === "yesno" ? "Both Yes and No are still possible. Not enough yet." : `${ans.length} different answers are still possible. Not enough yet.`;
  return (
    <Figure
      title="Statements shrink the set of possible cases"
      caption="Dots are the cases that could be true. Switch statements on and off. Green or one colour means one answer."
      controls={
        <div className="flex flex-col gap-3">
          <Segmented
            label="Question"
            options={PRESETS.map((x) => ({ value: x.id, label: x.short }))}
            value={pid}
            onChange={(v) => {
              setPid(v);
              setOn1(false);
              setOn2(false);
            }}
          />
          <Toggle label={`Use I: ${p.t1}`} checked={on1} onChange={setOn1} />
          <Toggle label={`Use II: ${p.t2}`} checked={on2} onChange={setOn2} />
        </div>
      }
    >
      <p className="mb-2 text-sm">
        <b>Question:</b> {p.q}
        {p.kind === "yesno" ? " Green dots answer Yes, orange dots answer No." : ""}
      </p>
      <SetView p={p} on1={on1} on2={on2} />
      <Readouts cols={3}>
        <Readout label="Cases left" value={`${kept.length} of ${p.cands.length}`} />
        <Readout label="Different answers" value={ans.length} color={enough ? C.green : C.orange} />
        <Readout label="Enough?" value={enough ? "Yes" : "No"} color={enough ? C.green : C.red} />
      </Readouts>
      <Narration>
        {text} Exam answer for this question: <b>{r.letter}</b> ({LETTER_TEXT[r.letter]}).
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Reasoning topics: relation, direction, ranking                    */
/* ------------------------------------------------------------------ */

type Scene = {
  q: string;
  t1: string;
  t2: string;
  left: number;
  total: number;
  distinct: number;
  enough: boolean;
  letter: Letter;
  hint: string;
  picture: ReactNode;
};

function analyse<T>(all: T[], f1: Stmt<T>, f2: Stmt<T>, ans: (t: T) => string, on1: boolean, on2: boolean) {
  const kept = all.filter((t) => (!on1 || f1(t)) && (!on2 || f2(t)));
  const d = distinctAnswers(kept, ans);
  return { kept, distinct: d.length, enough: kept.length > 0 && d.length === 1, letter: full(all, f1, f2, ans).letter };
}

/* --- blood relation --- */
type Rel = { name: string; gen: number; mother: boolean; mgf: boolean; pos: [number, number] };
const RELS: Rel[] = [
  { name: "Maasi", gen: 1, mother: false, mgf: true, pos: [50, 105] },
  { name: "Mother", gen: 1, mother: true, mgf: true, pos: [132, 105] },
  { name: "Bua", gen: 1, mother: false, mgf: false, pos: [296, 105] },
  { name: "Chachi", gen: 1, mother: false, mgf: false, pos: [372, 105] },
  { name: "Sister", gen: 0, mother: false, mgf: false, pos: [273, 185] },
  { name: "Grandmother", gen: 2, mother: false, mgf: false, pos: [213, 25] },
];

function relScene(on1: boolean, on2: boolean): Scene {
  const f1: Stmt<Rel> = (r) => r.gen === 1 && !r.mother;
  const f2: Stmt<Rel> = (r) => r.mgf;
  const a = analyse(RELS, f1, f2, (r) => r.name, on1, on2);
  const names = new Set(a.kept.map((r) => r.name));
  const picture = (
    <svg viewBox="0 0 420 220" className="w-full" style={{ maxWidth: 560 }} role="img" aria-label="Family tree with the possible places for Meena">
      {on1 && <rect x={6} y={78} width={408} height={54} rx={8} fill={C.blue} opacity={0.12} />}
      {on2 && <rect x={14} y={70} width={170} height={70} rx={8} fill={C.violet} opacity={0.14} />}
      {on1 && (
        <text x={410} y={74} textAnchor="end" fontSize={10} fill={C.blue}>
          one generation above Raju, not his mother
        </text>
      )}
      {on2 && (
        <text x={20} y={152} fontSize={10} fill={C.violet}>
          born in mother&apos;s father&apos;s family
        </text>
      )}
      <line x1={214} y1={105} x2={132} y2={105} stroke={C.text} strokeWidth={2} />
      <line x1={173} y1={105} x2={173} y2={160} stroke={C.text} strokeWidth={2} />
      <circle cx={214} cy={105} r={22} fill={C.ink} />
      <text x={214} y={109} textAnchor="middle" fontSize={11} fill="#fff">
        Father
      </text>
      <circle cx={173} cy={185} r={22} fill={C.ink} />
      <text x={173} y={189} textAnchor="middle" fontSize={11} fill="#fff">
        Raju
      </text>
      {RELS.map((r) => {
        const on = names.has(r.name);
        const only = on && a.kept.length === 1;
        return (
          <g key={r.name} opacity={on ? 1 : 0.2}>
            <circle cx={r.pos[0]} cy={r.pos[1]} r={22} fill={only ? C.green : C.blue} />
            <text x={r.pos[0]} y={r.pos[1] + 4} textAnchor="middle" fontSize={r.name.length > 7 ? 9 : 11} fill="#fff">
              {r.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
  return {
    q: "How is Meena related to Raju? (Maasi = mother's sister, Bua = father's sister, Chachi = wife of father's brother.)",
    t1: "Meena is one generation above Raju and is not his mother.",
    t2: "Meena was born in the family of Raju's mother's father.",
    left: a.kept.length,
    total: RELS.length,
    distinct: a.distinct,
    enough: a.enough,
    letter: a.letter,
    hint: "Each statement cuts the tree. Circles that stay bright are still possible places for Meena.",
    picture,
  };
}

/* --- direction --- */
const LEGS = Array.from({ length: 12 }, (_, i) => i + 1);
const dist = (L: number) => Math.sqrt(36 + L * L);
function dirScene(on1: boolean, on2: boolean): Scene {
  const f1: Stmt<number> = (L) => L === 8;
  const f2: Stmt<number> = (L) => L >= 5;
  const ans = (L: number) => (dist(L) > 8 ? "Yes" : "No");
  const a = analyse(LEGS, f1, f2, ans, on1, on2);
  const set = new Set(a.kept);
  const hx = 30;
  const hy = 190;
  const ay = 82;
  const one = a.kept.length === 1 ? a.kept[0] : null;
  const picture = (
    <svg viewBox="0 0 290 220" className="w-full" style={{ maxWidth: 480 }} role="img" aria-label="Kiran walks north then east">
      <circle cx={hx} cy={hy} r={144} fill="none" stroke={C.muted} strokeDasharray="4 4" />
      <text x={r3(hx + 102)} y={r3(hy - 102)} fontSize={10} fill={C.muted}>
        8 km from home
      </text>
      <line x1={hx} y1={hy} x2={hx} y2={ay} stroke={C.text} strokeWidth={3} />
      <text x={hx - 5} y={r3((hy + ay) / 2)} textAnchor="end" fontSize={10} fill={C.text}>
        6 km N
      </text>
      <line x1={hx} y1={ay} x2={hx + 18 * 12 + 8} y2={ay} stroke={C.faint} strokeDasharray="3 3" />
      {LEGS.map((L) => {
        const k = set.has(L);
        const fill = !k ? C.faint : ans(L) === "Yes" ? C.green : C.orange;
        return (
          <g key={L}>
            <circle cx={hx + 18 * L} cy={ay} r={6} fill={fill} opacity={k ? 1 : 0.3}>
              <title>{`East leg ${L} km: distance ${dist(L).toFixed(1)} km`}</title>
            </circle>
            <text x={hx + 18 * L} y={ay - 11} textAnchor="middle" fontSize={8} fill={C.muted}>
              {L}
            </text>
          </g>
        );
      })}
      {one !== null && (
        <g>
          <line x1={hx} y1={ay} x2={hx + 18 * one} y2={ay} stroke={C.text} strokeWidth={3} />
          <line x1={hx} y1={hy} x2={hx + 18 * one} y2={ay} stroke={C.blue} strokeWidth={2} strokeDasharray="5 3" />
          <text x={r3(hx + 9 * one + 8)} y={r3((hy + ay) / 2 + 12)} fontSize={11} fill={C.blue}>
            {`${dist(one).toFixed(1)} km`}
          </text>
        </g>
      )}
      <rect x={hx - 8} y={hy - 8} width={16} height={16} fill={C.ink} />
      <text x={hx + 14} y={hy + 16} fontSize={10} fill={C.text}>
        Home
      </text>
    </svg>
  );
  return {
    q: "Kiran walks 6 km north from home, turns right, walks some km, and stops. Is he now more than 8 km from home?",
    t1: "The last stretch (east) was 8 km.",
    t2: "The last stretch was at least 5 km.",
    left: a.kept.length,
    total: LEGS.length,
    distinct: a.distinct,
    enough: a.enough,
    letter: a.letter,
    hint: "Dots on the east road are the possible lengths of the last stretch. Outside the dashed circle means more than 8 km (green).",
    picture,
  };
}

/* --- ranking --- */
const PEOPLE = ["Anil", "Bala", "Chitra", "Divya"];
const PERMS: number[][] = [];
for (let a = 0; a < 4; a++)
  for (let b = 0; b < 4; b++)
    for (let c = 0; c < 4; c++)
      for (let d = 0; d < 4; d++) if (new Set([a, b, c, d]).size === 4) PERMS.push([a, b, c, d]);
const taller = (o: number[], x: number, y: number) => o.indexOf(x) < o.indexOf(y);
const NPOS: [number, number][] = [
  [70, 105],
  [200, 35],
  [200, 105],
  [200, 175],
];
function arrowAt(a: [number, number], b: [number, number], pad: number) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy);
  return { x1: r3(a[0] + (dx / d) * pad), y1: r3(a[1] + (dy / d) * pad), x2: r3(b[0] - (dx / d) * pad), y2: r3(b[1] - (dy / d) * pad) };
}
function rankScene(on1: boolean, on2: boolean): Scene {
  const f1: Stmt<number[]> = (o) => taller(o, 1, 2) && taller(o, 2, 3);
  const f2: Stmt<number[]> = (o) => taller(o, 1, 0);
  const a = analyse(PERMS, f1, f2, (o) => PEOPLE[o[0]], on1, on2);
  const tops = new Set(a.kept.map((o) => o[0]));
  const arrows: [number, number][] = [];
  if (on1) arrows.push([1, 2], [2, 3]);
  if (on2) arrows.push([1, 0]);
  const picture = (
    <svg viewBox="0 0 280 210" className="w-full" style={{ maxWidth: 420 }} role="img" aria-label="Who is taller than whom">
      <defs>
        <marker id="ds-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={C.text} />
        </marker>
      </defs>
      {arrows.map(([x, y]) => {
        const e = arrowAt(NPOS[x], NPOS[y], 24);
        return <line key={`${x}-${y}`} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={C.text} strokeWidth={2} markerEnd="url(#ds-arrow)" />;
      })}
      {PEOPLE.map((n, i) => {
        const possible = tops.has(i);
        const only = possible && tops.size === 1;
        return (
          <g key={n}>
            <rect x={NPOS[i][0] - 35} y={NPOS[i][1] - 15} width={70} height={30} rx={8} fill={only ? C.green : possible ? C.blue : "none"} stroke={possible ? "none" : C.faint} />
            <text x={NPOS[i][0]} y={NPOS[i][1] + 5} textAnchor="middle" fontSize={13} fill={possible ? "#fff" : C.muted}>
              {n}
            </text>
          </g>
        );
      })}
      <text x={276} y={14} textAnchor="end" fontSize={10} fill={C.muted}>
        arrow = taller than
      </text>
    </svg>
  );
  return {
    q: "Four friends have different heights. Who is the tallest?",
    t1: "Bala is taller than Chitra, and Chitra is taller than Divya.",
    t2: "Anil is shorter than Bala.",
    left: a.kept.length,
    total: PERMS.length,
    distinct: a.distinct,
    enough: a.enough,
    letter: a.letter,
    hint: "Each statement adds arrows. Blue names can still be the tallest; a green name is the only one left.",
    picture,
  };
}

export function ReasoningDsWidget() {
  const [kind, setKind] = useState("rel");
  const [on1, setOn1] = useState(false);
  const [on2, setOn2] = useState(false);
  const sc = kind === "dir" ? dirScene(on1, on2) : kind === "rank" ? rankScene(on1, on2) : relScene(on1, on2);
  const unit = kind === "rel" ? "relations" : kind === "dir" ? "lengths" : "orders";
  return (
    <Figure
      title="Tap the statements, watch the diagram grow"
      caption="Each statement draws only its own part of the picture. The cases that survive are the possible answers."
      controls={
        <div className="flex flex-col gap-3">
          <Segmented
            label="Topic"
            options={[
              { value: "rel", label: "Blood relation" },
              { value: "dir", label: "Direction" },
              { value: "rank", label: "Ranking" },
            ]}
            value={kind}
            onChange={(v) => {
              setKind(v);
              setOn1(false);
              setOn2(false);
            }}
          />
          <Toggle label={`Use I: ${sc.t1}`} checked={on1} onChange={setOn1} />
          <Toggle label={`Use II: ${sc.t2}`} checked={on2} onChange={setOn2} />
        </div>
      }
    >
      <p className="mb-2 text-sm">
        <b>Question:</b> {sc.q}
      </p>
      {sc.picture}
      <Readouts cols={3}>
        <Readout label={`Possible ${unit}`} value={`${sc.left} of ${sc.total}`} />
        <Readout label="Different answers" value={sc.distinct} color={sc.enough ? C.green : C.orange} />
        <Readout label="Enough?" value={sc.enough ? "Yes" : "No"} color={sc.enough ? C.green : C.red} />
      </Readouts>
      <Narration>
        {sc.hint} Exam answer: <b>{sc.letter}</b> ({LETTER_TEXT[sc.letter]}).
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Traps                                                             */
/* ------------------------------------------------------------------ */

type Eq = { a: number; b: number; c: number };
const EQ1: Eq = { a: 1, b: 1, c: 10 };
const EQ2: Record<string, { eq: Eq; text: string }> = {
  same: { eq: { a: 2, b: 2, c: 20 }, text: "2x + 2y = 20" },
  cross: { eq: { a: 1, b: -1, c: 2 }, text: "x − y = 2" },
  par: { eq: { a: 1, b: 1, c: 12 }, text: "x + y = 12" },
};

function DotRow({ items }: { items: { label: string; kept: boolean; color: string }[] }) {
  const cell = 26;
  const W = items.length * cell + 4;
  return (
    <div className="min-w-0">
      <svg viewBox={`0 0 ${W} 46`} className="w-full" style={{ maxWidth: W * 1.5 }} role="img" aria-label="Candidate values">
        {items.map((it, i) => (
          <g key={it.label}>
            <circle cx={r3(2 + (i + 0.5) * cell)} cy={16} r={9} fill={it.kept ? it.color : C.faint} opacity={it.kept ? 1 : 0.3} />
            <text x={r3(2 + (i + 0.5) * cell)} y={40} textAnchor="middle" fontSize={10} fill={C.muted}>
              {it.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

const isPrime = (n: number) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};

export function TrapsWidget() {
  const [tab, setTab] = useState("line");
  const [second, setSecond] = useState("same");
  const [extra, setExtra] = useState("none");
  const [bound, setBound] = useState(6);

  let body: ReactNode;
  if (tab === "line") {
    const e2 = EQ2[second] ?? EQ2.same;
    const det = EQ1.a * e2.eq.b - e2.eq.a * EQ1.b;
    const yOf = (q: Eq) => (x: number) => (q.c - q.a * x) / q.b;
    const px = det !== 0 ? (EQ1.c * e2.eq.b - e2.eq.c * EQ1.b) / det : 0;
    const py = det !== 0 ? (EQ1.a * e2.eq.c - e2.eq.a * EQ1.c) / det : 0;
    const result = det !== 0 ? `one point (${px}, ${py})` : second === "same" ? "every point on the line" : "no common point";
    body = (
      <>
        <p className="mb-2 text-sm">
          <b>Question:</b> What is x? <b>I.</b> x + y = 10. <b>II.</b> Choose below.
        </p>
        <Segmented
          label="Statement II"
          options={Object.entries(EQ2).map(([k, v]) => ({ value: k, label: v.text }))}
          value={second}
          onChange={setSecond}
        />
        <Plot x={[0, 12]} y={[0, 12]} ariaLabel="Two lines" xLabel="x" yLabel="y" axes="frame" grid height={280}>
          {(s) => (
            <>
              <FnPath s={s} f={yOf(EQ1)} color={C.blue} width={5} />
              <FnPath s={s} f={yOf(e2.eq)} color={C.orange} width={2} dash="6 4" />
              {det !== 0 && <Dot s={s} x={px} y={py} r={6} color={C.green} />}
              {det !== 0 && (
                <Label s={s} x={px} y={py} dx={10} dy={-10} color={C.green}>
                  {`(${px}, ${py})`}
                </Label>
              )}
            </>
          )}
        </Plot>
        <Readouts cols={3}>
          <Readout label="a₁b₂ − a₂b₁" value={det} sub={det === 0 ? "same direction" : "different directions"} />
          <Readout label="Common solutions" value={result} color={det !== 0 ? C.green : C.red} />
          <Readout label="Is x known?" value={det !== 0 ? "Yes, together" : "No"} color={det !== 0 ? C.green : C.red} />
        </Readouts>
        <Narration>
          {second === "same"
            ? "II is I multiplied by 2. It is the same line, so it adds nothing. Two equations are not always two facts. Answer E."
            : second === "par"
              ? "These lines never meet, so no (x, y) fits both. Real questions will not do this, but it shows II adds no way to find x."
              : "The lines cross at one point, so both together give x = 6. Alone, each line has many points. Answer D."}
        </Narration>
      </>
    );
  } else if (tab === "square") {
    const all = Array.from({ length: 13 }, (_, i) => i - 6);
    const ex: Record<string, { t: string; f: Stmt<number> }> = {
      none: { t: "(nothing added)", f: () => true },
      pos: { t: "x > 0", f: (x) => x > 0 },
      even: { t: "x is even", f: (x) => x % 2 === 0 },
      odd: { t: "x is odd", f: (x) => x % 2 !== 0 },
    };
    const e = ex[extra] ?? ex.none;
    const kept = all.filter((x) => x * x === 9 && e.f(x));
    const ok = kept.length === 1;
    body = (
      <>
        <p className="mb-2 text-sm">
          <b>Question:</b> What is x? <b>I.</b> x² = 9. <b>II.</b> Choose below.
        </p>
        <Segmented
          label="Statement II"
          options={Object.entries(ex).map(([k, v]) => ({ value: k, label: v.t }))}
          value={extra}
          onChange={setExtra}
        />
        <DotRow items={all.map((x) => ({ label: String(x), kept: x * x === 9 && e.f(x), color: ok ? C.green : C.blue }))} />
        <Readouts cols={3}>
          <Readout label="Values left" value={kept.length === 0 ? "none" : kept.join(", ")} />
          <Readout label="Different answers" value={kept.length} color={ok ? C.green : C.orange} />
          <Readout label="Enough?" value={ok ? "Yes" : "No"} color={ok ? C.green : C.red} />
        </Readouts>
        <Narration>
          {extra === "none"
            ? "x² = 9 gives two values, 3 and −3. A square always hides a plus and a minus. Statement I alone is not enough."
            : extra === "even"
              ? "Neither 3 nor −3 is even, so nothing is left. Statements in the exam never clash, but notice that 'even' did not help."
              : "II must pick one sign. x > 0 keeps 3. x is odd keeps both 3 and −3, so it does not help. Check what II really removes."}
        </Narration>
      </>
    );
  } else {
    const all = Array.from({ length: 20 }, (_, i) => i + 1);
    const f: Stmt<number> = (x) => isPrime(x) && x < bound;
    const kept = all.filter(f);
    const ans = (x: number) => (x % 7 === 0 ? "Yes" : "No");
    const d = distinctAnswers(kept, ans);
    const ok = kept.length > 0 && d.length === 1;
    body = (
      <>
        <p className="mb-2 text-sm">
          <b>Question:</b> Is x a multiple of 7? <b>I.</b> x is a prime number less than N. Green means Yes, orange means No.
        </p>
        <Slider label="N" value={bound} onChange={setBound} min={3} max={20} step={1} />
        <DotRow items={all.map((x) => ({ label: String(x), kept: f(x), color: ans(x) === "Yes" ? C.green : C.orange }))} />
        <Readouts cols={3}>
          <Readout label="Values left" value={kept.length} />
          <Readout label="Answers seen" value={d.join(" and ") || "none"} color={ok ? C.green : C.orange} />
          <Readout label="Enough?" value={ok ? "Yes" : "No"} color={ok ? C.green : C.red} />
        </Readouts>
        <Narration>
          {ok
            ? `Several values are left, but every one answers "No". A sure "No" is a real answer, so this is enough.`
            : "Now 7 is in the set. 7 answers Yes and the others answer No, so the answer is not fixed. Not enough."}
        </Narration>
      </>
    );
  }

  return (
    <Figure
      title="Three traps, three small experiments"
      caption="Open each trap and change the statement. The verdict updates at once."
      controls={
        <Segmented
          label="Trap"
          options={[
            { value: "line", label: "Same line" },
            { value: "square", label: "Square gives ±" },
            { value: "no", label: "All “No”" },
          ]}
          value={tab}
          onChange={setTab}
        />
      }
    >
      {body}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Drill                                                             */
/* ------------------------------------------------------------------ */

type Pred = { t: string; f: Stmt<Pt> };

function singlePred(rng: Rng): Pred {
  const k = ri(rng, 0, 6);
  if (k === 0) {
    const m = ri(rng, 2, 7);
    return { t: `x is a multiple of ${m}`, f: (c) => c.x % m === 0 };
  }
  if (k === 1) {
    const a = ri(rng, 1, 12);
    const b = a + ri(rng, 4, 9);
    return { t: `x is between ${a} and ${b}`, f: (c) => c.x > a && c.x < b };
  }
  if (k === 2) return { t: "x is a prime number", f: (c) => isPrime(c.x) };
  if (k === 3) {
    const odd = ri(rng, 0, 1) === 1;
    return { t: odd ? "x is odd" : "x is even", f: (c) => (c.x % 2 === 1) === odd };
  }
  if (k === 4) {
    const a = ri(rng, 3, 16);
    const gt = ri(rng, 0, 1) === 1;
    return { t: gt ? `x is greater than ${a}` : `x is less than ${a}`, f: (c) => (gt ? c.x > a : c.x < a) };
  }
  if (k === 5) return { t: "x is a perfect square", f: (c) => [1, 4, 9, 16].includes(c.x) };
  const m = ri(rng, 3, 6);
  const r = ri(rng, 1, m - 1);
  return { t: `x leaves remainder ${r} when divided by ${m}`, f: (c) => c.x % m === r };
}

function pairPred(rng: Rng): Pred {
  const k = ri(rng, 0, 6);
  if (k === 0) {
    const s = ri(rng, 6, 14);
    return { t: `x + y = ${s}`, f: (c) => c.x + c.y === s };
  }
  if (k === 1) {
    const d = ri(rng, 1, 4);
    return { t: `x − y = ${d}`, f: (c) => c.x - c.y === d };
  }
  if (k === 2) {
    const m = ri(rng, 2, 3);
    return { t: `x = ${m} × y`, f: (c) => c.x === m * c.y };
  }
  if (k === 3) {
    const p = ri(rng, 2, 5) * ri(rng, 3, 7);
    return { t: `x × y = ${p}`, f: (c) => c.x * c.y === p };
  }
  if (k === 4) return { t: "x is greater than y", f: (c) => c.x > c.y };
  if (k === 5) {
    const ev = ri(rng, 0, 1) === 1;
    return { t: ev ? "x is even" : "y is odd", f: (c) => (ev ? c.x % 2 === 0 : c.y % 2 === 1) };
  }
  return { t: "x + y is even", f: (c) => (c.x + c.y) % 2 === 0 };
}

type Cfg = { q: string; domain: string; all: Pt[]; ans: (p: Pt) => string; gen: () => Pred; pair: boolean };

function makeCfg(rng: Rng, k: number): Cfg {
  const one = line(1, 20);
  const two = gridPts(1, 10);
  if (k === 0)
    return { q: "What is the value of x?", domain: "x is a whole number from 1 to 20.", all: one, ans: (p) => String(p.x), gen: () => singlePred(rng), pair: false };
  if (k === 1) {
    const w = ri(rng, 0, 3);
    const t = ri(rng, 6, 14);
    const m = ri(rng, 3, 6);
    const spec: [string, Stmt<Pt>][] = [
      ["Is x even?", (p) => p.x % 2 === 0],
      [`Is x greater than ${t}?`, (p) => p.x > t],
      [`Is x a multiple of ${m}?`, (p) => p.x % m === 0],
      ["Is x a prime number?", (p) => isPrime(p.x)],
    ];
    const [q, f] = spec[w];
    return { q, domain: "x is a whole number from 1 to 20.", all: one, ans: (p) => (f(p) ? "Yes" : "No"), gen: () => singlePred(rng), pair: false };
  }
  if (k === 2)
    return { q: "What is the value of x?", domain: "x and y are whole numbers from 1 to 10.", all: two, ans: (p) => String(p.x), gen: () => pairPred(rng), pair: true };
  const w = ri(rng, 0, 2);
  const spec: [string, Stmt<Pt>][] = [
    ["Is x greater than y?", (p) => p.x > p.y],
    ["Is x + y even?", (p) => (p.x + p.y) % 2 === 0],
    ["Is x even?", (p) => p.x % 2 === 0],
  ];
  const [q, f] = spec[w];
  return { q, domain: "x and y are whole numbers from 1 to 10.", all: two, ans: (p) => (f(p) ? "Yes" : "No"), gen: () => pairPred(rng), pair: true };
}

const fmtC = (c: Pt, pair: boolean) => (pair ? `(${c.x}, ${c.y})` : String(c.x));
function describeSet(set: Pt[], cfg: Cfg): string {
  if (set.length === 0) return "no case";
  const shown = set.slice(0, 8).map((c) => fmtC(c, cfg.pair)).join(", ");
  const more = set.length > 8 ? `, … (${set.length} cases)` : "";
  return `{${shown}${more}} gives answer${distinctAnswers(set, cfg.ans).length === 1 ? "" : "s"}: ${distinctAnswers(set, cfg.ans).join(" / ")}`;
}

const OPTIONS = [
  "Statement I alone is enough, II alone is not",
  "Statement II alone is enough, I alone is not",
  "Either statement alone is enough",
  "Both together are needed; neither alone is enough",
  "Even both together are not enough",
];

function genDS(rng: Rng): DrillQuestion {
  const target = pick(rng, LETTERS);
  const cfg = makeCfg(rng, ri(rng, 0, 3));
  let best: { p1: Pred; p2: Pred; r: ReturnType<typeof full<Pt>> } | null = null;
  for (let k = 0; k < 500; k++) {
    const p1 = cfg.gen();
    const p2 = cfg.gen();
    if (p1.t === p2.t) continue;
    // Skip a statement that only restates the question (or its opposite), like "Is x even?" / "x is odd".
    const restates = (p: Pred) =>
      cfg.all.every((c) => p.f(c) === (cfg.ans(c) === "Yes")) || cfg.all.every((c) => p.f(c) === (cfg.ans(c) === "No"));
    if (restates(p1) || restates(p2)) continue;
    const r = full(cfg.all, p1.f, p2.f, cfg.ans);
    if (r.set1.length === 0 || r.set2.length === 0 || r.setb.length === 0) continue;
    best = { p1, p2, r };
    if (r.letter === target) break;
  }
  if (best === null) {
    const p1: Pred = { t: "x is greater than 0", f: (c) => c.x > 0 };
    const p2: Pred = { t: "x is less than 11", f: (c) => c.x < 11 };
    best = { p1, p2, r: full(cfg.all, p1.f, p2.f, cfg.ans) };
  }
  const { p1, p2, r } = best;
  const idx = LETTERS.indexOf(r.letter);
  return {
    prompt: (
      <div className="space-y-1">
        <p>
          <b>Question:</b> {cfg.q} <span className="text-sm">({cfg.domain})</span>
        </p>
        <p>
          <b>I.</b> {p1.t}.
        </p>
        <p>
          <b>II.</b> {p2.t}.
        </p>
      </div>
    ),
    options: OPTIONS,
    answer: idx,
    solution: (
      <div className="space-y-1">
        <p>
          I alone: {describeSet(r.set1, cfg)}. {r.e1 ? "Enough." : "Not enough."}
        </p>
        <p>
          II alone: {describeSet(r.set2, cfg)}. {r.e2 ? "Enough." : "Not enough."}
        </p>
        <p>
          Together: {describeSet(r.setb, cfg)}. {r.eb ? "Enough." : "Not enough."}
        </p>
        <p>
          So the answer is option {r.letter}: {LETTER_TEXT[r.letter]}.
        </p>
      </div>
    ),
    shortcut: "Test I alone, then II alone, then both. Enough means every case left gives the same answer.",
  };
}

export function DataSufficiencyDrill() {
  return <PracticeDrill generate={genDS} title="Data sufficiency drill" caption="Each question is checked by brute force over all cases, so the key is always right." />;
}
