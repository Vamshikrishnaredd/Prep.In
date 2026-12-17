"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented } from "@/components/viz/controls";
import { C, textOn } from "@/components/viz/colors";
import { PracticeDrill, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";

/* ------------------------------------------------------------------ *
 *  Region engine.
 *  n sets (2 or 3). A region m (1..2^n-1) is the part of the Venn
 *  diagram inside exactly the sets whose bits are set in m.
 *  A "diagram" is a bit mask: bit (m-1) = 1 means region m has members.
 *  Rule used in exams: every group named in a statement has members.
 * ------------------------------------------------------------------ */

type Kind = "all" | "some" | "no" | "somenot";
type Stmt = { kind: Kind; x: number; y: number };
type Status = "definite" | "possible" | "false";

const KIND_LABEL: Record<Kind, string> = {
  all: "All X are Y",
  some: "Some X are Y",
  no: "No X is Y",
  somenot: "Some X are not Y",
};

function inSet(m: number, k: number): boolean {
  return ((m >> k) & 1) === 1;
}

function phrase(s: Stmt, names: string[]): string {
  const x = names[s.x];
  const y = names[s.y];
  if (s.kind === "all") return `All ${x} are ${y}`;
  if (s.kind === "some") return `Some ${x} are ${y}`;
  if (s.kind === "no") return `No ${x} are ${y}`;
  return `Some ${x} are not ${y}`;
}

function holds(s: Stmt, mask: number, n: number): boolean {
  const R = (1 << n) - 1;
  for (let m = 1; m <= R; m++) {
    const full = ((mask >> (m - 1)) & 1) === 1;
    if (!full) continue;
    const ix = inSet(m, s.x);
    const iy = inSet(m, s.y);
    if (s.kind === "all" && ix && !iy) return false;
    if (s.kind === "no" && ix && iy) return false;
    if (s.kind === "some" && ix && iy) return true;
    if (s.kind === "somenot" && ix && !iy) return true;
  }
  return s.kind === "all" || s.kind === "no";
}

function popcount(v: number): number {
  let c = 0;
  for (let b = v; b > 0; b >>= 1) c += b & 1;
  return c;
}

/** Every diagram that fits all the statements, fewest filled regions first. */
function buildModels(n: number, premises: Stmt[]): number[] {
  const R = (1 << n) - 1;
  const out: number[] = [];
  for (let mask = 0; mask < 1 << R; mask++) {
    let ok = true;
    for (let k = 0; k < n && ok; k++) {
      let any = false;
      for (let m = 1; m <= R; m++) {
        if (inSet(m, k) && ((mask >> (m - 1)) & 1) === 1) any = true;
      }
      if (!any) ok = false;
    }
    if (!ok) continue;
    if (premises.every((p) => holds(p, mask, n))) out.push(mask);
  }
  out.sort((a, b) => popcount(a) - popcount(b) || a - b);
  return out;
}

function verdict(c: Stmt, ms: number[], n: number): { count: number; total: number; status: Status } {
  let count = 0;
  for (const m of ms) if (holds(c, m, n)) count++;
  const total = ms.length;
  const status: Status = count === total && total > 0 ? "definite" : count > 0 ? "possible" : "false";
  return { count, total, status };
}

function conclusionsFor(n: number): Stmt[] {
  const out: Stmt[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      out.push({ kind: "all", x: i, y: j });
      out.push({ kind: "all", x: j, y: i });
      out.push({ kind: "some", x: i, y: j });
      out.push({ kind: "no", x: i, y: j });
      out.push({ kind: "somenot", x: i, y: j });
      out.push({ kind: "somenot", x: j, y: i });
    }
  }
  return out;
}

/** Exact opposites: Some/No on the same pair, or All/Some-not in the same direction. */
function isContra(a: Stmt, b: Stmt): boolean {
  const samePair = (a.x === b.x && a.y === b.y) || (a.x === b.y && a.y === b.x);
  if (!samePair) return false;
  if ((a.kind === "some" && b.kind === "no") || (a.kind === "no" && b.kind === "some")) return true;
  const sameDir = a.x === b.x && a.y === b.y;
  return sameDir && ((a.kind === "all" && b.kind === "somenot") || (a.kind === "somenot" && b.kind === "all"));
}

const STATUS: Record<Status, { label: string; color: string }> = {
  definite: { label: "Follows", color: C.green },
  possible: { label: "Possible", color: C.yellow },
  false: { label: "False", color: C.red },
};

/* ------------------------------------------------------------------ *
 *  Drawing
 * ------------------------------------------------------------------ */

const CIRC3: [number, number][] = [[110, 100], [190, 100], [150, 165]];
const CIRC2: [number, number][] = [[110, 90], [190, 90]];
const LAB3: [number, number][] = [[62, 40], [238, 40], [150, 256]];
const LAB2: [number, number][] = [[62, 22], [238, 22]];
const POS3: Record<number, [number, number]> = {
  1: [80, 85], 2: [220, 85], 3: [150, 78], 4: [150, 205], 5: [112, 145], 6: [188, 145], 7: [150, 118],
};
const POS2: Record<number, [number, number]> = { 1: [78, 90], 2: [222, 90], 3: [150, 90] };
const SET_COLORS = [C.blue, C.orange, C.green];

function regionLabel(m: number, n: number, names: string[]): string {
  const inside: string[] = [];
  const outside: string[] = [];
  for (let k = 0; k < n; k++) (inSet(m, k) ? inside : outside).push(names[k]);
  return outside.length === 0 ? `inside all: ${inside.join(", ")}` : `${inside.join(" + ")} (not ${outside.join(", ")})`;
}

function Venn({ n, mask, names }: { n: 2 | 3; mask: number; names: string[] }) {
  const circ = n === 3 ? CIRC3 : CIRC2;
  const lab = n === 3 ? LAB3 : LAB2;
  const pos = n === 3 ? POS3 : POS2;
  const R = (1 << n) - 1;
  const regions: number[] = [];
  for (let m = 1; m <= R; m++) regions.push(m);
  return (
    <svg
      viewBox={n === 3 ? "0 0 300 262" : "0 0 300 176"}
      role="img"
      aria-label={`Venn diagram of ${names.slice(0, n).join(", ")}`}
      className="mx-auto w-full max-w-[22rem]"
    >
      {circ.map(([cx, cy], k) => (
        <circle key={k} cx={cx} cy={cy} r={70} fill={SET_COLORS[k]} fillOpacity={0.13} stroke={SET_COLORS[k]} strokeWidth={2} />
      ))}
      {lab.map(([lx, ly], k) => (
        <text key={k} x={lx} y={ly} textAnchor="middle" fontSize={14} fontWeight={700} fill={SET_COLORS[k]}>
          {names[k]}
        </text>
      ))}
      {regions.map((m) => {
        const [px, py] = pos[m];
        const full = ((mask >> (m - 1)) & 1) === 1;
        return full ? (
          <g key={m}>
            <circle cx={px} cy={py} r={8} fill={C.ink} />
            <text x={px} y={py + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
              x
            </text>
            <title>{`${regionLabel(m, n, names)}: has members`}</title>
          </g>
        ) : (
          <g key={m}>
            <circle cx={px} cy={py} r={5} fill="none" stroke={C.faint} strokeWidth={1.5} strokeDasharray="2 2" />
            <title>{`${regionLabel(m, n, names)}: empty`}</title>
          </g>
        );
      })}
    </svg>
  );
}

function CaseViewer({
  n,
  names,
  ms,
  index,
  onIndex,
  note,
}: {
  n: 2 | 3;
  names: string[];
  ms: number[];
  index: number;
  onIndex: (i: number) => void;
  note?: ReactNode;
}) {
  const total = ms.length;
  const idx = Math.min(index, Math.max(0, total - 1));
  return (
    <div>
      {total === 0 ? (
        <p className="py-8 text-center text-sm">These statements cannot all be true together, so there is no diagram.</p>
      ) : (
        <Venn n={n} mask={ms[idx]} names={names} />
      )}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => onIndex(Math.max(0, idx - 1))} disabled={idx <= 0}>
          Previous
        </Button>
        <span className="text-sm tabular-nums">{total === 0 ? "No diagrams" : `Diagram ${idx + 1} of ${total}`}</span>
        <Button variant="secondary" size="sm" onClick={() => onIndex(Math.min(total - 1, idx + 1))} disabled={idx >= total - 1}>
          Next
        </Button>
      </div>
      <p className="mt-1 text-center text-xs opacity-70">x = at least one member. Dotted ring = empty region.</p>
      {note ? <div className="mt-2 text-center text-sm">{note}</div> : null}
    </div>
  );
}

function Badge({ status, extra }: { status: Status; extra?: string }) {
  const s = STATUS[status];
  return (
    <span
      className="inline-block shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold"
      style={{ backgroundColor: s.color, color: textOn(s.color) }}
    >
      {s.label}
      {extra ? ` ${extra}` : ""}
    </span>
  );
}

function ConclusionTable({
  names,
  list,
  ms,
  n,
  sel,
  onSel,
}: {
  names: string[];
  list: Stmt[];
  ms: number[];
  n: number;
  sel: number;
  onSel: (i: number) => void;
}) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-2">
      {list.map((c, i) => {
        const v = verdict(c, ms, n);
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSel(i)}
            aria-pressed={sel === i}
            className={
              sel === i
                ? "flex items-center justify-between gap-2 rounded-lg border-2 border-blue-500 px-2.5 py-1.5 text-left text-sm"
                : "flex items-center justify-between gap-2 rounded-lg border border-neutral-300 px-2.5 py-1.5 text-left text-sm dark:border-neutral-600"
            }
          >
            <span>{phrase(c, names)}</span>
            <Badge status={v.status} extra={ms.length ? `${v.count}/${v.total}` : undefined} />
          </button>
        );
      })}
    </div>
  );
}

const SELECT_CLS =
  "rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm dark:border-neutral-600 dark:bg-neutral-900";

function StatementEditor({
  label,
  value,
  names,
  onChange,
}: {
  label: string;
  value: Stmt;
  names: string[];
  onChange: (s: Stmt) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-20 text-sm font-semibold">{label}</span>
      <select
        aria-label={`${label} type`}
        className={SELECT_CLS}
        value={value.kind}
        onChange={(e) => onChange({ ...value, kind: e.target.value as Kind })}
      >
        {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
          <option key={k} value={k}>
            {k === "all" ? "All" : k === "some" ? "Some" : k === "no" ? "No" : "Some ... are not"}
          </option>
        ))}
      </select>
      <select
        aria-label={`${label} first group`}
        className={SELECT_CLS}
        value={value.x}
        onChange={(e) => {
          const x = Number(e.target.value);
          onChange({ ...value, x, y: value.y === x ? (x + 1) % 3 : value.y });
        }}
      >
        {names.map((nm, i) => (
          <option key={i} value={i}>
            {nm}
          </option>
        ))}
      </select>
      <span className="text-sm">{value.kind === "no" ? "are" : value.kind === "somenot" ? "" : "are"}</span>
      <select
        aria-label={`${label} second group`}
        className={SELECT_CLS}
        value={value.y}
        onChange={(e) => {
          const y = Number(e.target.value);
          onChange({ ...value, y, x: value.x === y ? (y + 1) % 3 : value.x });
        }}
      >
        {names.map((nm, i) => (
          <option key={i} value={i}>
            {nm}
          </option>
        ))}
      </select>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 *  Figure 1: one statement -> its diagrams
 * ------------------------------------------------------------------ */

const TWO_NAMES = ["cats", "dogs"];

export function StatementViewer() {
  const [kind, setKind] = useState<Kind>("all");
  const [ci, setCi] = useState(0);
  const [sel, setSel] = useState(0);
  const stmt = useMemo<Stmt>(() => ({ kind, x: 0, y: 1 }), [kind]);
  const ms = useMemo(() => buildModels(2, [stmt]), [stmt]);
  const list = useMemo(() => conclusionsFor(2), []);
  const showTrue = (i: number) => {
    setSel(i);
    const k = ms.findIndex((m) => holds(list[i], m, 2));
    if (k >= 0) setCi(k);
  };
  const always: string[] = [];
  list.forEach((c) => {
    if (verdict(c, ms, 2).status === "definite") always.push(phrase(c, TWO_NAMES));
  });
  const notes: Record<Kind, string> = {
    all: "Cats sit fully inside dogs. They may fill the dogs circle completely (diagram 1 has dogs outside cats empty), or dogs may have extra members.",
    some: "Only the overlap is certain to have a member. The other parts may be empty or full, so one statement fits several diagrams.",
    no: "The circles must be apart. Nothing is shared, and this is the only shape.",
    somenot: "Only the part of cats outside dogs is certain to have a member. Be careful: cats and dogs may or may not overlap too.",
  };
  return (
    <Figure
      title="One statement, many diagrams"
      caption="Pick a statement. Step through every diagram that fits it, then tap a line to see what is certain."
      controls={
        <Segmented
          label="Statement"
          value={kind}
          onChange={(v) => {
            setKind(v);
            setCi(0);
            setSel(0);
          }}
          options={[
            { value: "all", label: "All cats are dogs" },
            { value: "some", label: "Some cats are dogs" },
            { value: "no", label: "No cats are dogs" },
            { value: "somenot", label: "Some cats are not dogs" },
          ]}
        />
      }
    >
      <Readouts cols={3}>
        <Readout label="Statement" value={phrase(stmt, TWO_NAMES)} />
        <Readout label="Diagrams that fit" value={String(ms.length)} color={ms.length > 1 ? C.orange : C.green} />
        <Readout label="Always true" value={String(always.length)} sub="in every diagram" />
      </Readouts>
      <CaseViewer n={2} names={TWO_NAMES} ms={ms} index={ci} onIndex={setCi} />
      <Narration>{notes[kind]}</Narration>
      <p className="mb-1 mt-3 text-sm font-semibold">What follows from it? Tap a line to jump to a diagram where it is true.</p>
      <ConclusionTable names={TWO_NAMES} list={list} ms={ms} n={2} sel={sel} onSel={showTrue} />
      <p className="mt-2 text-sm">
        {always.length ? `Follows in every diagram: ${always.join("; ")}.` : "Nothing else follows for sure."}
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ *
 *  Figure 2: two premises -> all diagrams -> verdicts
 * ------------------------------------------------------------------ */

const NOUN_SETS: string[][] = [
  ["cats", "dogs", "birds"],
  ["pens", "pencils", "books"],
  ["doctors", "teachers", "farmers"],
  ["roses", "flowers", "trees"],
];

export function PairBuilder() {
  const [setIx, setSetIx] = useState(0);
  const [p1, setP1] = useState<Stmt>({ kind: "all", x: 0, y: 1 });
  const [p2, setP2] = useState<Stmt>({ kind: "some", x: 1, y: 2 });
  const [sel, setSel] = useState(0);
  const [ci, setCi] = useState(0);
  const names = NOUN_SETS[setIx];
  const ms = useMemo(() => buildModels(3, [p1, p2]), [p1, p2]);
  const list = useMemo(() => conclusionsFor(3), []);
  const idx = Math.min(ci, Math.max(0, ms.length - 1));
  const c = list[sel];
  const v = verdict(c, ms, 3);
  const trueHere = ms.length > 0 && holds(c, ms[idx], 3);
  const jump = (want: boolean) => {
    const k = ms.findIndex((m) => holds(c, m, 3) === want);
    if (k >= 0) setCi(k);
  };
  const canTrue = ms.some((m) => holds(c, m, 3));
  const canFalse = ms.some((m) => !holds(c, m, 3));
  const explain =
    ms.length === 0
      ? "These two statements clash, so no diagram exists."
      : v.status === "definite"
        ? `True in all ${v.total} diagrams, so it follows.`
        : v.status === "possible"
          ? `True in ${v.count} of ${v.total} diagrams and false in the rest. It may be true, but it does not follow.`
          : `False in all ${v.total} diagrams, so it is certainly wrong.`;
  return (
    <Figure
      title="Two statements: draw every diagram, test every conclusion"
      caption="Build your own pair. A conclusion follows only if it is true in every diagram."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Groups"
            value={String(setIx)}
            onChange={(val) => {
              setSetIx(Number(val));
              setCi(0);
            }}
            options={NOUN_SETS.map((s, i) => ({ value: String(i), label: s.join(", ") }))}
          />
          <StatementEditor
            label="Statement 1"
            value={p1}
            names={names}
            onChange={(s) => {
              setP1(s);
              setCi(0);
            }}
          />
          <StatementEditor
            label="Statement 2"
            value={p2}
            names={names}
            onChange={(s) => {
              setP2(s);
              setCi(0);
            }}
          />
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label="Diagrams that fit" value={String(ms.length)} color={ms.length > 1 ? C.orange : C.green} />
        <Readout label="Selected" value={phrase(c, names)} />
        <Readout label="Verdict" value={ms.length ? STATUS[v.status].label : "None"} color={ms.length ? STATUS[v.status].color : C.muted} sub={ms.length ? `true in ${v.count} of ${v.total}` : undefined} />
      </Readouts>
      <CaseViewer
        n={3}
        names={names}
        ms={ms}
        index={ci}
        onIndex={setCi}
        note={ms.length ? <span>In this diagram, &quot;{phrase(c, names)}&quot; is <b>{trueHere ? "true" : "false"}</b>.</span> : null}
      />
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => jump(true)} disabled={!canTrue}>
          Show a diagram where it is true
        </Button>
        <Button variant="ghost" size="sm" onClick={() => jump(false)} disabled={!canFalse}>
          Show a diagram where it is false
        </Button>
      </div>
      <Narration>{explain}</Narration>
      <p className="mb-1 mt-3 text-sm font-semibold">All possible conclusions. Tap one to test it.</p>
      <ConclusionTable names={names} list={list} ms={ms} n={3} sel={sel} onSel={setSel} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ *
 *  Figure 3: either-or
 * ------------------------------------------------------------------ */

type Scenario = { p: Stmt[]; label: string };
const SCENARIOS: Scenario[] = [
  { label: "Some, Some", p: [{ kind: "some", x: 0, y: 1 }, { kind: "some", x: 1, y: 2 }] },
  { label: "All, Some", p: [{ kind: "all", x: 0, y: 1 }, { kind: "some", x: 2, y: 1 }] },
  { label: "Some, All", p: [{ kind: "some", x: 0, y: 1 }, { kind: "all", x: 1, y: 2 }] },
];
const EO_NAMES = ["cats", "dogs", "birds"];
const PAIRS: { label: string; a: Stmt; b: Stmt }[] = [
  { label: "Some / No", a: { kind: "some", x: 0, y: 2 }, b: { kind: "no", x: 0, y: 2 } },
  { label: "All / Some not", a: { kind: "all", x: 0, y: 2 }, b: { kind: "somenot", x: 0, y: 2 } },
];

export function EitherOrLab() {
  const [sc, setSc] = useState(0);
  const [pr, setPr] = useState(0);
  const [ci, setCi] = useState(0);
  const scenario = SCENARIOS[sc];
  const pair = PAIRS[pr];
  const ms = useMemo(() => buildModels(3, scenario.p), [scenario]);
  const vi = verdict(pair.a, ms, 3);
  const vii = verdict(pair.b, ms, 3);
  const idx = Math.min(ci, Math.max(0, ms.length - 1));
  const iHere = ms.length > 0 && holds(pair.a, ms[idx], 3);
  const iiHere = ms.length > 0 && holds(pair.b, ms[idx], 3);
  const eitherOr = isContra(pair.a, pair.b) && vi.status !== "definite" && vii.status !== "definite";
  const result = vi.status === "definite" ? "Only I follows" : vii.status === "definite" ? "Only II follows" : eitherOr ? "Either I or II follows" : "Neither follows";
  const why =
    vi.status === "definite"
      ? "I is true in every diagram, so I follows. II is the opposite of I, so it is false."
      : vii.status === "definite"
        ? "II is true in every diagram, so II follows."
        : "Every diagram makes exactly one of I and II true, but neither one wins in all diagrams. Each is only possible. Such a pair of opposites gives: Either I or II follows.";
  return (
    <Figure
      title="Either-or: a complementary pair"
      caption="Step through the diagrams. In each one, exactly one of I and II is true."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Statements"
            value={String(sc)}
            onChange={(v) => {
              setSc(Number(v));
              setCi(0);
            }}
            options={SCENARIOS.map((s, i) => ({ value: String(i), label: s.label }))}
          />
          <Segmented
            label="Conclusions I / II"
            value={String(pr)}
            onChange={(v) => setPr(Number(v))}
            options={PAIRS.map((s, i) => ({ value: String(i), label: s.label }))}
          />
        </ControlGrid>
      }
    >
      <div className="mb-2 space-y-0.5 text-sm">
        <p>
          <b>Statements:</b> {scenario.p.map((s) => phrase(s, EO_NAMES)).join(". ")}.
        </p>
        <p>
          <b>I.</b> {phrase(pair.a, EO_NAMES)} <Badge status={vi.status} extra={`${vi.count}/${vi.total}`} />
        </p>
        <p>
          <b>II.</b> {phrase(pair.b, EO_NAMES)} <Badge status={vii.status} extra={`${vii.count}/${vii.total}`} />
        </p>
      </div>
      <Readouts cols={2}>
        <Readout label="Answer" value={result} color={eitherOr ? C.orange : C.green} />
        <Readout label="Diagrams" value={String(ms.length)} />
      </Readouts>
      <CaseViewer
        n={3}
        names={EO_NAMES}
        ms={ms}
        index={ci}
        onIndex={setCi}
        note={
          <span>
            Here: I is <b>{iHere ? "true" : "false"}</b>, II is <b>{iiHere ? "true" : "false"}</b>.
          </span>
        }
      />
      <Narration>{why}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ *
 *  Drill
 * ------------------------------------------------------------------ */

const POOL = [
  "cats", "dogs", "birds", "pens", "books", "tables", "doctors", "teachers", "farmers",
  "roses", "flowers", "trees", "buses", "trains", "cars", "students", "players", "clerks", "officers",
];

function pickNames(rng: Rng): string[] {
  const pool = [...POOL];
  const out: string[] = [];
  for (let k = 0; k < 3; k++) {
    const i = ri(rng, 0, pool.length - 1);
    out.push(pool[i]);
    pool.splice(i, 1);
  }
  return out;
}

const KINDS: Kind[] = ["all", "some", "no", "somenot"];
const FIVE: ReactNode[] = [
  "Only I follows",
  "Only II follows",
  "Either I or II follows",
  "Neither I nor II follows",
  "Both I and II follow",
];

function describe(label: string, c: Stmt, ms: number[], names: string[]): string {
  const v = verdict(c, ms, 3);
  const tail = v.status === "definite" ? "follows" : v.status === "possible" ? "is possible only" : "is false";
  return `${label} "${phrase(c, names)}": true in ${v.count} of ${v.total} diagrams, so it ${tail}.`;
}

function buildQuestion(rng: Rng, safe: boolean): DrillQuestion | null {
  const names = pickNames(rng);
  const o1 = ri(rng, 0, 1) === 1;
  const o2 = ri(rng, 0, 1) === 1;
  const p1: Stmt = safe
    ? { kind: "all", x: 0, y: 1 }
    : { kind: pick(rng, KINDS), x: o1 ? 1 : 0, y: o1 ? 0 : 1 };
  const p2: Stmt = safe
    ? { kind: "all", x: 1, y: 2 }
    : { kind: pick(rng, KINDS), x: o2 ? 2 : 1, y: o2 ? 1 : 2 };
  const ms = buildModels(3, [p1, p2]);
  if (ms.length === 0) return null;
  const cross = conclusionsFor(3).filter((c) => (c.x === 0 && c.y === 2) || (c.x === 2 && c.y === 0));
  const template = ri(rng, 0, 2);
  const stmts = (
    <span className="block">
      <b>Statements:</b> {phrase(p1, names)}. {phrase(p2, names)}.
    </span>
  );
  if (template === 0) {
    const c = pick(rng, cross);
    const v = verdict(c, ms, 3);
    const answer = v.status === "definite" ? 0 : v.status === "possible" ? 1 : 2;
    return {
      prompt: (
        <span className="block space-y-1">
          {stmts}
          <span className="block">
            <b>Conclusion:</b> {phrase(c, names)}.
          </span>
          <span className="block">Is it definitely true, only possible, or false?</span>
        </span>
      ),
      options: ["Definitely true (it follows)", "Only possible (it does not follow)", "Definitely false"],
      answer,
      solution: (
        <span className="block space-y-1">
          <span className="block">Draw every diagram that fits both statements: there are {ms.length}.</span>
          <span className="block">{describe("Check", c, ms, names)}</span>
        </span>
      ),
      shortcut: "Follows = true in every diagram. Possible = true in some. False = true in none.",
    };
  }
  let a: Stmt;
  let b: Stmt;
  if (template === 1) {
    const sets: [Stmt, Stmt][] = [
      [{ kind: "some", x: 0, y: 2 }, { kind: "no", x: 0, y: 2 }],
      [{ kind: "all", x: 0, y: 2 }, { kind: "somenot", x: 0, y: 2 }],
      [{ kind: "all", x: 2, y: 0 }, { kind: "somenot", x: 2, y: 0 }],
    ];
    const chosen = pick(rng, sets);
    const flip = ri(rng, 0, 1) === 1;
    a = flip ? chosen[1] : chosen[0];
    b = flip ? chosen[0] : chosen[1];
  } else {
    a = pick(rng, cross);
    b = pick(rng, cross);
    let guard = 0;
    while (b === a && guard < 20) {
      b = pick(rng, cross);
      guard++;
    }
    if (b === a) return null;
  }
  const va = verdict(a, ms, 3);
  const vb = verdict(b, ms, 3);
  const da = va.status === "definite";
  const db = vb.status === "definite";
  const answer = da && db ? 4 : da ? 0 : db ? 1 : isContra(a, b) ? 2 : 3;
  const shortcuts = [
    "I is true in every diagram. II is not.",
    "II is true in every diagram. I is not.",
    "I and II are exact opposites and neither is certain, so: Either I or II.",
    "Neither is true in every diagram. They are not a complementary pair.",
    "Both are true in every diagram.",
  ];
  return {
    prompt: (
      <span className="block space-y-1">
        {stmts}
        <span className="block">
          <b>I.</b> {phrase(a, names)}.
        </span>
        <span className="block">
          <b>II.</b> {phrase(b, names)}.
        </span>
      </span>
    ),
    options: FIVE,
    answer,
    solution: (
      <span className="block space-y-1">
        <span className="block">Diagrams that fit both statements: {ms.length}.</span>
        <span className="block">{describe("I", a, ms, names)}</span>
        <span className="block">{describe("II", b, ms, names)}</span>
      </span>
    ),
    shortcut: shortcuts[answer],
  };
}

function genSyllogism(rng: Rng): DrillQuestion {
  for (let t = 0; t < 80; t++) {
    const q = buildQuestion(rng, false);
    if (q) return q;
  }
  for (let t = 0; t < 80; t++) {
    const q = buildQuestion(rng, true);
    if (q) return q;
  }
  throw new Error("Could not build a syllogism question");
}

export function SyllogismDrill() {
  return (
    <PracticeDrill
      generate={genSyllogism}
      title="Practice: draw, test, decide"
      caption="Every answer is worked out by listing all the diagrams, never guessed."
    />
  );
}
