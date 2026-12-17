"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { PracticeDrill, ri, pick, choices, type Rng } from "@/components/viz/drill";
import { shuffle } from "@/lib/rng";
import { C } from "@/components/viz/colors";

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

type Clue = { text: string; test: (f: number[]) => boolean };

/** All arrangements of floors 1..n over n people: f[i] = floor of person i. */
function allPerms(n: number): number[][] {
  const out: number[][] = [];
  const used: boolean[] = Array.from({ length: n }, () => false);
  const cur: number[] = [];
  const go = () => {
    if (cur.length === n) {
      out.push(cur.slice());
      return;
    }
    for (let v = 1; v <= n; v++) {
      if (!used[v - 1]) {
        used[v - 1] = true;
        cur.push(v);
        go();
        cur.pop();
        used[v - 1] = false;
      }
    }
  };
  go();
  return out;
}

const on = (x: number, k: number) => (f: number[]) => f[x] === k;
const imm = (x: number, y: number) => (f: number[]) => f[x] === f[y] + 1;
const higher = (x: number, y: number) => (f: number[]) => f[x] > f[y];
const between = (x: number, y: number, z: number) => (f: number[]) => f[x] > Math.min(f[y], f[z]) && f[x] < Math.max(f[y], f[z]);
const even = (x: number) => (f: number[]) => f[x] % 2 === 0;

/** Which floors can person p still have among the arrangements `rem`? */
function possibleFloors(rem: number[][], p: number, n: number): number[] {
  const out: number[] = [];
  for (let fl = 1; fl <= n; fl++) if (rem.some((f) => f[p] === fl)) out.push(fl);
  return out;
}

export function SolvedTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="my-2 overflow-x-auto">
      <table className="min-w-[14rem] border-collapse text-sm">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="border border-slate-300 bg-slate-100 px-3 py-1 text-left font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className="border border-slate-300 px-3 py-1">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: floor puzzle solver                                       */
/* ------------------------------------------------------------------ */

type FloorPuzzle = { id: string; label: string; names: string[]; clues: Clue[] };

const FLOOR_PUZZLES: FloorPuzzle[] = [
  {
    id: "a",
    label: "5 floors, easy",
    names: ["Asha", "Bala", "Chitra", "Dev", "Esha"],
    clues: [
      { text: "Chitra lives on the top floor.", test: on(2, 5) },
      { text: "Dev lives on the bottom floor.", test: on(3, 1) },
      { text: "Asha lives immediately above Esha.", test: imm(0, 4) },
      { text: "Bala lives below Esha.", test: (f) => f[1] < f[4] },
    ],
  },
  {
    id: "b",
    label: "6 floors",
    names: ["Asha", "Bala", "Chitra", "Dev", "Esha", "Farid"],
    clues: [
      { text: "Bala lives on the top floor.", test: on(1, 6) },
      { text: "Dev lives on an even floor.", test: even(3) },
      { text: "Farid lives immediately above Dev.", test: imm(5, 3) },
      { text: "Chitra lives on the bottom floor.", test: on(2, 1) },
      { text: "Asha lives below Farid.", test: (f) => f[0] < f[5] },
      { text: "Esha lives on an even floor.", test: even(4) },
    ],
  },
  {
    id: "c",
    label: "5 floors, between",
    names: ["Gopal", "Hema", "Imran", "Jaya", "Kiran"],
    clues: [
      { text: "Imran lives between Jaya and Kiran.", test: between(2, 3, 4) },
      { text: "Hema lives on the top floor.", test: on(1, 5) },
      { text: "Gopal lives immediately above Jaya.", test: imm(0, 3) },
      { text: "Kiran does not live on the bottom floor.", test: (f) => f[4] !== 1 },
    ],
  },
];

function PossGrid({ names, n, rem }: { names: string[]; n: number; rem: number[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="border-collapse text-center text-sm">
        <thead>
          <tr>
            <th className="px-2 py-1 text-left text-xs font-medium text-slate-500">Person</th>
            {Array.from({ length: n }, (_, k) => (
              <th key={k} className="px-1 py-1 text-xs font-medium text-slate-500">
                F{k + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {names.map((nm, p) => (
            <tr key={nm}>
              <td className="px-2 py-1 text-left font-medium">{nm}</td>
              {Array.from({ length: n }, (_, k) => {
                const fl = k + 1;
                const c = rem.filter((f) => f[p] === fl).length;
                const fixed = rem.length > 0 && c === rem.length;
                const dead = c === 0;
                return (
                  <td
                    key={k}
                    className="h-9 w-9 border border-slate-200 text-sm font-semibold sm:w-11"
                    style={{
                      backgroundColor: fixed ? "#dcfce7" : dead ? "#f1f5f9" : "#ffffff",
                      color: fixed ? C.green : dead ? "#94a3b8" : C.text,
                    }}
                    title={`${nm}, floor ${fl}: ${c} arrangements`}
                  >
                    {fixed ? "✓" : dead ? "✗" : <span className="text-xs font-normal text-slate-500">{c}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FloorSolver() {
  const [pi, setPi] = useState(0);
  const [k, setK] = useState(0);
  const pz = FLOOR_PUZZLES[pi];
  const n = pz.names.length;
  const levels = useMemo(() => {
    const out: number[][][] = [allPerms(n)];
    for (const c of pz.clues) out.push(out[out.length - 1].filter(c.test));
    return out;
  }, [pz, n]);
  const rem = levels[k];
  const prev = k > 0 ? levels[k - 1].length : rem.length;
  const lastK = pz.clues.length;
  const final = levels[lastK];
  const solvedLine = rem.length === 1 ? Array.from({ length: n }, (_, j) => n - j).map((fl) => `F${fl}: ${pz.names[rem[0].indexOf(fl)]}`).join("   ") : "";
  return (
    <Figure
      title="Floor puzzle: clues cut the possibilities"
      caption={`Each cell shows how many of the arrangements still keep that person on that floor. A cross means that cell is impossible. A tick means it is certain. All ${levels[0].length} arrangements are counted by a computer.`}
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Puzzle"
            value={pz.id}
            onChange={(v) => {
              setPi(FLOOR_PUZZLES.findIndex((p) => p.id === v));
              setK(0);
            }}
            options={FLOOR_PUZZLES.map((p) => ({ value: p.id, label: p.label }))}
          />
          <Button variant="secondary" size="sm" disabled={k === 0} onClick={() => setK((v) => Math.max(0, v - 1))}>
            Remove last clue
          </Button>
          <Button size="sm" disabled={k >= lastK} onClick={() => setK((v) => Math.min(lastK, v + 1))}>
            Add next clue
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setK(0)}>
            Reset
          </Button>
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label="Clues used" value={`${k} of ${lastK}`} />
        <Readout label="Arrangements left" value={String(rem.length)} color={rem.length === 1 ? C.green : C.blue} />
        <Readout label="Cells settled" value={`${pz.names.filter((_, p) => possibleFloors(rem, p, n).length === 1).length} of ${n}`} />
      </Readouts>
      <div className="grid gap-4 md:grid-cols-2">
        <ol className="space-y-1 text-sm">
          {pz.clues.map((c, j) => (
            <li
              key={j}
              className="rounded-md px-2 py-1"
              style={{ backgroundColor: j < k ? "#e0f2fe" : "#f8fafc", color: j < k ? C.text : "#94a3b8", fontWeight: j === k - 1 ? 700 : 400 }}
            >
              {j + 1}. {j < k ? c.text : "(hidden)"}
            </li>
          ))}
        </ol>
        <PossGrid names={pz.names} n={n} rem={rem} />
      </div>
      <Narration>
        {k === 0
          ? `No clue yet. Every one of the ${rem.length} orders is possible. People: ${pz.names.join(", ")}. Floors 1 (bottom) to ${n} (top).`
          : `Clue ${k} cut ${prev} arrangements down to ${rem.length}.${rem.length === 1 ? ` Solved. From the top: ${solvedLine}` : ""}${rem.length === 0 ? " Contradiction." : ""}${k === lastK && final.length === 1 ? " The final answer is unique." : ""}`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: case splitting                                            */
/* ------------------------------------------------------------------ */

const CASE_NAMES = ["Asha", "Bala", "Chitra", "Dev", "Esha"];
const CASE_CLUES: Clue[] = [
  { text: "Bala lives immediately above Asha.", test: imm(1, 0) },
  { text: "Chitra lives on the top floor.", test: on(2, 5) },
  { text: "Dev lives below Esha.", test: (f) => f[3] < f[4] },
];
const CASE_VALUES = [2, 4];

export function CaseSplit() {
  const st = useStepper(4);
  const data = useMemo(() => {
    const base = allPerms(5);
    return CASE_VALUES.map((a) => {
      const levels: number[][][] = [base.filter((f) => f[0] === a)];
      for (const c of CASE_CLUES) levels.push(levels[levels.length - 1].filter(c.test));
      const deadAt = levels.findIndex((l, j) => j > 0 && l.length === 0);
      return { a, levels, deadAt };
    });
  }, []);
  const i = Math.max(0, st.i);
  const total = allPerms(5).length;
  const alive = data.filter((d) => d.levels[i].length > 0).length;
  const left = data.reduce((s, d) => s + d.levels[i].length, 0);
  return (
    <Figure
      title="Case splitting: write the cases in columns"
      caption="Clue 1 says: Asha lives on an even floor. On floors 1 to 5 that means floor 2 or floor 4. Do not guess. Follow both cases, and cross a case out as soon as a clue breaks it."
    >
      <Readouts cols={3}>
        <Readout label="Clues applied" value={`${i} of 3 more`} />
        <Readout label="Cases alive" value={`${alive} of 2`} color={alive === 1 ? C.green : C.blue} />
        <Readout label="Arrangements left" value={`${left} of ${total}`} sub="over both cases" />
      </Readouts>
      <div className="mb-2 rounded-md bg-slate-50 px-3 py-2 text-sm">
        <span className="font-semibold">Clue 1.</span> Asha lives on an even floor. {i >= 1 && <><br /><span className="font-semibold">Clue 2.</span> {CASE_CLUES[0].text}</>}
        {i >= 2 && <><br /><span className="font-semibold">Clue 3.</span> {CASE_CLUES[1].text}</>}
        {i >= 3 && <><br /><span className="font-semibold">Clue 4.</span> {CASE_CLUES[2].text}</>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {data.map((d) => {
          const rem = d.levels[i];
          const dead = rem.length === 0;
          return (
            <div
              key={d.a}
              className="rounded-lg border p-2 text-sm"
              style={{ borderColor: dead ? "#fca5a5" : "#cbd5e1", backgroundColor: dead ? "#fef2f2" : "#ffffff" }}
            >
              <div className="mb-1 font-semibold" style={{ color: dead ? C.red : C.text, textDecoration: dead ? "line-through" : "none" }}>
                Case {d.a === 2 ? "A" : "B"}: Asha on floor {d.a}
              </div>
              {dead ? (
                <div className="text-xs" style={{ color: C.red }}>
                  Dead. Clue {d.deadAt + 1} breaks it (no arrangement fits). Stop working on this column.
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {CASE_NAMES.map((nm, p) => {
                    const fl = possibleFloors(rem, p, 5);
                    return (
                      <li key={nm} className="flex justify-between gap-2">
                        <span>{nm}</span>
                        <span className="font-mono" style={{ color: fl.length === 1 ? C.green : C.muted, fontWeight: fl.length === 1 ? 700 : 400 }}>
                          {fl.length === 1 ? `floor ${fl[0]}` : fl.join(" or ")}
                        </span>
                      </li>
                    );
                  })}
                  <li className="pt-1 text-xs text-slate-500">{rem.length} arrangement{rem.length === 1 ? "" : "s"} left</li>
                </ul>
              )}
            </div>
          );
        })}
      </div>
      <StepControls stepper={st} />
      <Narration>
        {i === 0 && "After clue 1 there are two cases. Both are alive. Press next to add clue 2."}
        {i === 1 && "Bala is right above Asha. Case A puts Bala on 3. Case B puts Bala on 5. Both still work."}
        {i === 2 && "Chitra is on the top floor (5). In case B, Bala is already on 5. Two people cannot share a floor, so case B dies. Cross the whole column out."}
        {i === 3 && "Only case A is left. Dev and Esha share floors 1 and 4. Dev is below Esha, so Dev is on 1 and Esha on 4. One answer."}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: two-attribute grid                                        */
/* ------------------------------------------------------------------ */

const T_PEOPLE = ["Asha", "Bala", "Chitra", "Dev"];
const T_DAYS = ["Mon", "Tue", "Wed", "Thu"];
const T_SUBJ = ["Maths", "English", "Science", "History"];
const T_DAY_OF = [2, 0, 3, 1];
const T_SUBJ_OF = [2, 3, 0, 1];
const T_CLUES = [
  "Bala's class is on Monday.",
  "Dev's class is on Tuesday.",
  "The Maths class is exactly two days after the English class.",
  "The Science class is on Wednesday.",
  "Asha's class is before Chitra's class.",
];
const BLOCKS = [
  { title: "Person and day", rows: T_PEOPLE, cols: T_DAYS },
  { title: "Person and subject", rows: T_PEOPLE, cols: T_SUBJ },
  { title: "Subject and day", rows: T_SUBJ, cols: T_DAYS },
];
const TRUTH: boolean[] = (() => {
  const t: boolean[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) t.push(T_DAY_OF[r] === c);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) t.push(T_SUBJ_OF[r] === c);
  for (let s = 0; s < 4; s++) for (let d = 0; d < 4; d++) t.push(T_DAY_OF[T_SUBJ_OF.indexOf(s)] === d);
  return t;
})();
const DEDS: { b: number; r: number; c: number; why: string }[] = [
  { b: 0, r: 1, c: 0, why: "Clue 1 says Bala is on Monday. Tick Bala/Mon." },
  { b: 0, r: 3, c: 1, why: "Clue 2 says Dev is on Tuesday. Tick Dev/Tue." },
  { b: 2, r: 2, c: 2, why: "Clue 4 says Science is on Wednesday. Tick Science/Wed." },
  { b: 2, r: 1, c: 1, why: "Clue 3: Maths is two days after English. Either English Mon and Maths Wed, or English Tue and Maths Thu. Wednesday is Science, so English is Tuesday." },
  { b: 2, r: 0, c: 3, why: "Clue 3 again: English is Tuesday, so Maths is Thursday." },
  { b: 2, r: 3, c: 0, why: "Only Monday is left for History." },
  { b: 0, r: 0, c: 2, why: "Asha and Chitra have Wednesday and Thursday left. Clue 5: Asha is before Chitra, so Asha is on Wednesday." },
  { b: 0, r: 2, c: 3, why: "Chitra gets the last day, Thursday." },
  { b: 1, r: 1, c: 3, why: "Bala is on Monday and History is on Monday, so Bala has History." },
  { b: 1, r: 3, c: 1, why: "Dev is on Tuesday and English is on Tuesday, so Dev has English." },
  { b: 1, r: 0, c: 2, why: "Asha is on Wednesday and Science is on Wednesday, so Asha has Science." },
  { b: 1, r: 2, c: 0, why: "Chitra is on Thursday and Maths is on Thursday, so Chitra has Maths." },
];

function applyMark(m: number[], idx: number, v: number, auto: boolean): number[] {
  const next = m.slice();
  next[idx] = v;
  if (v === 1 && auto) {
    const b = Math.floor(idx / 16);
    const r = Math.floor((idx % 16) / 4);
    const c = idx % 4;
    for (let k = 0; k < 4; k++) {
      const a = b * 16 + r * 4 + k;
      const z = b * 16 + k * 4 + c;
      if (a !== idx && next[a] === 0) next[a] = 2;
      if (z !== idx && next[z] === 0) next[z] = 2;
    }
  }
  return next;
}

function MarkBlock({
  bi,
  marks,
  bad,
  hi,
  onTap,
}: {
  bi: number;
  marks: number[];
  bad: boolean[];
  hi: number;
  onTap: (idx: number) => void;
}) {
  const bl = BLOCKS[bi];
  return (
    <div>
      <div className="mb-1 text-xs font-semibold text-slate-600">{bl.title}</div>
      <table className="border-collapse text-center text-xs">
        <thead>
          <tr>
            <th />
            {bl.cols.map((c) => (
              <th key={c} className="px-0.5 pb-1 font-medium text-slate-500">
                {c.slice(0, 4)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bl.rows.map((r, ri2) => (
            <tr key={r}>
              <td className="pr-1 text-left font-medium">{r}</td>
              {bl.cols.map((c, ci) => {
                const idx = bi * 16 + ri2 * 4 + ci;
                const m = marks[idx];
                return (
                  <td key={c} className="p-0">
                    <button
                      type="button"
                      aria-label={`${r} and ${c}: ${m === 1 ? "yes" : m === 2 ? "no" : "blank"}`}
                      onClick={() => onTap(idx)}
                      className="h-9 w-9 border border-slate-300 text-base font-bold"
                      style={{
                        backgroundColor: bad[idx] ? "#fecaca" : idx === hi ? "#fef9c3" : m === 1 ? "#dcfce7" : "#ffffff",
                        color: m === 1 ? C.green : C.red,
                      }}
                    >
                      {m === 1 ? "✓" : m === 2 ? "✗" : ""}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GridPuzzle() {
  const [marks, setMarks] = useState<number[]>(() => Array.from({ length: 48 }, () => 0));
  const [auto, setAuto] = useState(true);
  const [checking, setChecking] = useState(false);
  const [msg, setMsg] = useState("");
  const [hi, setHi] = useState(-1);

  const ticks = marks.filter((m, i) => m === 1 && TRUTH[i]).length;
  const bad = marks.map((m, i) => (m === 1 && !TRUTH[i]) || (m === 2 && TRUTH[i]));
  const nBad = bad.filter(Boolean).length;
  const noBad = Array.from({ length: 48 }, () => false);

  function tap(idx: number) {
    setChecking(false);
    setHi(-1);
    setMarks((m) => applyMark(m, idx, (m[idx] + 1) % 3, auto));
  }
  function hint() {
    setChecking(false);
    const d = DEDS.find((x) => marks[x.b * 16 + x.r * 4 + x.c] !== 1);
    if (!d) {
      setMsg("Every tick is already in place.");
      return;
    }
    const idx = d.b * 16 + d.r * 4 + d.c;
    setMarks((m) => applyMark(m, idx, 1, auto));
    setHi(idx);
    setMsg(`${BLOCKS[d.b].rows[d.r]} and ${BLOCKS[d.b].cols[d.c]}: ${d.why}`);
  }
  return (
    <Figure
      title="Fill the grid: four friends, four days, four subjects"
      caption="Tap a cell: blank, then tick (yes), then cross (no). Each person has one day and one subject. Each day and each subject is used once. With auto-cross on, a tick crosses out the rest of its row and column."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={() => { setChecking(true); setMsg(""); }}>
            Check
          </Button>
          <Button variant="secondary" size="sm" onClick={hint}>
            Hint
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setMarks(Array.from({ length: 48 }, () => 0));
              setChecking(false);
              setMsg("");
              setHi(-1);
            }}
          >
            Clear grid
          </Button>
          <Toggle label="Auto-cross" checked={auto} onChange={setAuto} />
        </div>
      }
    >
      <ol className="mb-3 list-decimal space-y-0.5 pl-5 text-sm">
        {T_CLUES.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-4">
        {BLOCKS.map((_, bi) => (
          <MarkBlock key={bi} bi={bi} marks={marks} bad={checking ? bad : noBad} hi={hi} onTap={tap} />
        ))}
      </div>
      <Readouts cols={2}>
        <Readout label="Correct ticks" value={`${ticks} of 12`} color={ticks === 12 ? C.green : C.blue} />
        <Readout label="Wrong marks" value={checking ? String(nBad) : "?"} color={checking && nBad > 0 ? C.red : C.muted} sub={checking ? "shown in red" : "press Check"} />
      </Readouts>
      <Narration>
        {msg ||
          (checking
            ? nBad > 0
              ? `${nBad} mark${nBad === 1 ? " is" : "s are"} wrong (red cells). A wrong tick breaks a clue. A wrong cross hides a true fact. Undo them and try again.`
              : ticks === 12
                ? "Solved. Asha: Wednesday, Science. Bala: Monday, History. Chitra: Thursday, Maths. Dev: Tuesday, English."
                : "No wrong marks so far. Keep going. Start with the clues that name one person and one day."
            : "Start with clues that give a direct fact (clues 1, 2, 4). Press Hint if you are stuck: it ticks the next forced cell and shows the clue that forces it.")}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: scheduling                                                */
/* ------------------------------------------------------------------ */

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LECT = ["Maths", "English", "Physics", "Chemistry", "Biology"];
const SCHED: { text: string; involves: number[]; test: (d: number[]) => boolean }[] = [
  { text: "Physics is immediately after English (the next day).", involves: [2, 1], test: (d) => d[2] === d[1] + 1 },
  { text: "Exactly one day is between Maths and English.", involves: [0, 1], test: (d) => Math.abs(d[0] - d[1]) === 2 },
  { text: "Chemistry and Biology are not on consecutive days.", involves: [3, 4], test: (d) => Math.abs(d[3] - d[4]) !== 1 },
  { text: "Biology is the last lecture of the week.", involves: [0, 1, 2, 3, 4], test: (d) => d[4] === Math.max(...d) },
  { text: "Maths is the first lecture of the week.", involves: [0, 1, 2, 3, 4], test: (d) => d[0] === Math.min(...d) },
  { text: "Chemistry is after Physics.", involves: [3, 2], test: (d) => d[3] > d[2] },
];

export function WeekScheduler() {
  const [place, setPlace] = useState<number[]>(() => Array.from({ length: 5 }, () => -1));
  const status = SCHED.map((c) => (c.involves.every((l) => place[l] >= 0) ? (c.test(place) ? "ok" : "bad") : "wait"));
  const placed = place.filter((p) => p >= 0).length;
  const bad = status.filter((s) => s === "bad").length;
  const ok = status.filter((s) => s === "ok").length;
  const solved = placed === 5 && bad === 0;
  function tap(l: number, d: number) {
    setPlace((p) => {
      if (p[l] === d) return p.map((v, i) => (i === l ? -1 : v));
      if (p.some((v, i) => v === d && i !== l)) return p;
      return p.map((v, i) => (i === l ? d : v));
    });
  }
  return (
    <Figure
      title="Week planner: five lectures, one per day"
      caption="Tap a day to place a lecture there. Tap it again to remove it. A day can hold one lecture. Each clue turns green when it holds and red when it is broken. A clue waits until all its lectures are placed."
      controls={
        <Button variant="ghost" size="sm" onClick={() => setPlace(Array.from({ length: 5 }, () => -1))}>
          Clear week
        </Button>
      }
    >
      <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs">
        {WEEK.map((w, d) => {
          const l = place.indexOf(d);
          return (
            <div
              key={w}
              className="rounded-md border px-0.5 py-1"
              style={{ borderColor: l >= 0 ? C.blue : "#e2e8f0", backgroundColor: l >= 0 ? "#e0f2fe" : "#f8fafc" }}
            >
              <div className="font-semibold">{w}</div>
              <div className="truncate text-[11px]" style={{ color: l >= 0 ? C.text : "#94a3b8" }}>
                {l >= 0 ? LECT[l] : "free"}
              </div>
            </div>
          );
        })}
      </div>
      <div className="space-y-1">
        {LECT.map((nm, l) => (
          <div key={nm} className="flex items-center gap-1">
            <div className="w-16 shrink-0 text-xs font-medium sm:w-20 sm:text-sm">{nm}</div>
            <div className="grid flex-1 grid-cols-7 gap-1">
              {WEEK.map((w, d) => {
                const mine = place[l] === d;
                const taken = !mine && place.includes(d);
                return (
                  <button
                    key={w}
                    type="button"
                    aria-label={`${nm} on ${w}`}
                    onClick={() => tap(l, d)}
                    className="h-8 rounded border text-xs font-semibold"
                    style={{
                      borderColor: mine ? C.blue : "#e2e8f0",
                      backgroundColor: mine ? C.blue : taken ? "#f1f5f9" : "#ffffff",
                      color: mine ? "#ffffff" : "#94a3b8",
                    }}
                  >
                    {mine ? "●" : w.slice(0, 2)}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <ol className="my-3 space-y-1 text-sm">
        {SCHED.map((c, j) => (
          <li
            key={c.text}
            className="rounded-md px-2 py-1"
            style={{
              backgroundColor: status[j] === "ok" ? "#dcfce7" : status[j] === "bad" ? "#fee2e2" : "#f8fafc",
              color: status[j] === "wait" ? "#64748b" : C.text,
            }}
          >
            {status[j] === "ok" ? "✓ " : status[j] === "bad" ? "✗ " : "… "}
            {c.text}
          </li>
        ))}
      </ol>
      <Readouts cols={3}>
        <Readout label="Placed" value={`${placed} of 5`} />
        <Readout label="Clues holding" value={`${ok} of ${SCHED.length}`} color={C.green} />
        <Readout label="Clues broken" value={String(bad)} color={bad > 0 ? C.red : C.muted} />
      </Readouts>
      <Narration>
        {solved
          ? "Solved. Maths Mon, English Wed, Physics Thu, Chemistry Fri, Biology Sun. Notice the method: place the chained pair (English then Physics) as one block, then slide it along the week."
          : placed === 0
            ? "Try this order. First build the block English then Physics (two days in a row). Then put Maths one day before or after English, leaving exactly one gap."
            : bad > 0
              ? "A red clue means your placement breaks it. Move one of the lectures named in it."
              : "No clue is broken yet. Keep placing. Remember: Maths is first and Biology is last."}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Drill: random floor puzzle with a unique answer                     */
/* ------------------------------------------------------------------ */

const DRILL_NAMES = ["Asha", "Bala", "Chitra", "Dev", "Esha", "Farid", "Gopal", "Hema", "Imran", "Jaya", "Kiran", "Lata", "Mohan", "Neha"];

function randomClue(rng: Rng, names: string[], n: number, f: number[]): Clue {
  for (let tries = 0; tries < 60; tries++) {
    const kind = ri(rng, 0, 9);
    const idx = shuffle(rng, names.map((_, i) => i));
    const [x, y, z] = idx;
    let c: Clue;
    switch (kind) {
      case 0:
        c = { text: `${names[x]} lives above ${names[y]}.`, test: higher(x, y) };
        break;
      case 1:
        c = { text: `${names[x]} lives below ${names[y]}.`, test: (g) => g[x] < g[y] };
        break;
      case 2:
        c = { text: `${names[x]} lives immediately above ${names[y]}.`, test: imm(x, y) };
        break;
      case 3:
        c = { text: `${names[x]} lives between ${names[y]} and ${names[z]}.`, test: between(x, y, z) };
        break;
      case 4:
        c = { text: `${names[x]} lives on an even floor.`, test: even(x) };
        break;
      case 5:
        c = { text: `${names[x]} lives on an odd floor.`, test: (g) => g[x] % 2 === 1 };
        break;
      case 6:
        c = { text: `${names[x]} does not live on the top floor.`, test: (g) => g[x] !== n };
        break;
      case 7:
        c = { text: `${names[x]} does not live on the bottom floor.`, test: (g) => g[x] !== 1 };
        break;
      case 8:
        c = { text: `${names[x]} lives on the top floor.`, test: on(x, n) };
        break;
      default:
        c = { text: `${names[x]} lives on the bottom floor.`, test: on(x, 1) };
    }
    if (c.test(f)) return c;
  }
  return { text: `${names[0]} lives on floor ${f[0]}.`, test: on(0, f[0]) };
}

function genFloors(rng: Rng) {
  const n = pick(rng, [4, 5, 5]);
  const names = shuffle(rng, DRILL_NAMES).slice(0, n);
  const f = shuffle(rng, Array.from({ length: n }, (_, i) => i + 1));
  const all = allPerms(n);
  let cur = all;
  let clues: Clue[] = [];
  for (let a = 0; a < 300 && cur.length > 1; a++) {
    const c = randomClue(rng, names, n, f);
    const next = cur.filter(c.test);
    if (next.length < cur.length) {
      clues.push(c);
      cur = next;
    }
  }
  for (let p = 0; p < n && cur.length > 1; p++) {
    const c: Clue = { text: `${names[p]} lives on floor ${f[p]}.`, test: on(p, f[p]) };
    clues.push(c);
    cur = cur.filter(c.test);
  }
  // Drop clues that are not needed, in random order.
  for (const k of shuffle(rng, clues.map((_, i) => i))) {
    const kept = clues.filter((_, i) => i !== k);
    if (all.filter((g) => kept.every((c) => c.test(g))).length === 1) clues = kept;
  }
  return { n, names, f, clues };
}

function genFloorQuestion(rng: Rng) {
  const { n, names, f, clues } = genFloors(rng);
  const kind = ri(rng, 0, 2);
  const none = "Cannot be determined";
  const [x, y] = shuffle(rng, names.map((_, i) => i));
  let qText: ReactNode;
  let opts: { options: (string | number)[]; answer: number };
  let working: string;
  if (kind === 0) {
    const k = ri(rng, 1, n);
    const who = names[f.indexOf(k)];
    qText = <>Who lives on floor {k}?</>;
    opts = choices<string | number>(rng, who, [...names.filter((nm) => nm !== who), none]);
    working = `Floor ${k} is ${who}.`;
  } else if (kind === 1) {
    qText = <>On which floor does {names[x]} live?</>;
    opts = choices<string | number>(rng, `Floor ${f[x]}`, [...Array.from({ length: n }, (_, i) => `Floor ${i + 1}`).filter((s) => s !== `Floor ${f[x]}`), none]);
    working = `${names[x]} is on floor ${f[x]}.`;
  } else {
    const d = Math.abs(f[x] - f[y]) - 1;
    qText = <>How many floors are between {names[x]} and {names[y]}?</>;
    opts = choices<string | number>(rng, d, Array.from({ length: n }, (_, i) => i).filter((v) => v !== d));
    working = `${names[x]} is on ${f[x]} and ${names[y]} is on ${f[y]}, so ${d} floor${d === 1 ? "" : "s"} between.`;
  }
  const top = Array.from({ length: n }, (_, j) => n - j).map((fl) => `${fl}: ${names[f.indexOf(fl)]}`).join(", ");
  return {
    prompt: (
      <div>
        <p className="mb-1">
          {n} people live in a building with {n} floors (floor 1 is the lowest). Each floor has one person. Read the clues.
        </p>
        <ol className="mb-2 list-decimal space-y-0.5 pl-5">
          {clues.map((c, i) => (
            <li key={i}>{c.text}</li>
          ))}
        </ol>
        <p className="font-semibold">{qText}</p>
      </div>
    ),
    options: opts.options as ReactNode[],
    answer: opts.answer,
    solution: (
      <div>
        <p>Use the sure clues first (top, bottom, even, odd). Then place the linked pairs. Cross out cells as you go.</p>
        <p className="mt-1">Full arrangement (floor: person): {top}.</p>
        <p className="mt-1">{working}</p>
      </div>
    ),
    shortcut: "Draw the floors as a column. Fix the sure clues, then write each remaining person's possible floors beside the name.",
  };
}

export function FloorDrill() {
  return <PracticeDrill generate={genFloorQuestion} count={8} target={90} title="Floor puzzle drill" caption="Every puzzle has exactly one arrangement. Every clue is needed." />;
}
