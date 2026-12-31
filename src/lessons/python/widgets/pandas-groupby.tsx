"use client";

import { useState, type ReactNode } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Dot, Label, Legend, Plot, VLine } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { Console, DataTable, KeyChip, fmtFloat, show, tint, type TableCellStyle, type Val } from "./_shared-b";

// ------------------------------------------------------------------
// Data (checked against pandas 2.2)
// ------------------------------------------------------------------

type Dept = "eng" | "ops" | "sales";
type Person = { name: string; dept: Dept; salary: number | null; years: number };

const PEOPLE: Person[] = [
  { name: "ana", dept: "eng", salary: 120, years: 5 },
  { name: "ben", dept: "ops", salary: 85, years: 3 },
  { name: "cai", dept: "eng", salary: 135, years: 8 },
  { name: "dev", dept: "sales", salary: 70, years: 2 },
  { name: "eva", dept: "ops", salary: null, years: 6 },
  { name: "fin", dept: "eng", salary: 110, years: 1 },
  { name: "gus", dept: "sales", salary: 95, years: 7 },
  { name: "hal", dept: "ops", salary: 90, years: 4 },
];
const DEPTS: Dept[] = ["eng", "ops", "sales"];
const DEPT_COLOR: Record<Dept, string> = { eng: C.blue, ops: C.orange, sales: C.aqua };

const groupRows = (d: Dept) => PEOPLE.map((p, i) => ({ p, i })).filter((x) => x.p.dept === d);
const nonNull = (xs: (number | null)[]) => xs.filter((v): v is number => v !== null);

function DeptLegend() {
  return (
    <Legend
      className="mt-3"
      items={DEPTS.map((d) => ({ label: `dept == '${d}'`, color: DEPT_COLOR[d], shape: "box" as const }))}
    />
  );
}

// ------------------------------------------------------------------
// 1. loc vs iloc selector playground
// ------------------------------------------------------------------

type FrameId = "name" | "sorted";
type Frame = { columns: string[]; floatCol: number; labels: (string | number)[]; rows: Val[][]; indexName: string };

const SIX = PEOPLE.slice(0, 6);
const SORT_ORDER = [3, 1, 5, 0, 2, 4]; // df.reset_index().sort_values('salary').index (NaN last)
const FRAMES: Record<FrameId, Frame> = {
  name: {
    columns: ["dept", "salary", "years"],
    floatCol: 1,
    labels: SIX.map((p) => p.name),
    rows: SIX.map((p) => [p.dept, p.salary, p.years]),
    indexName: "name",
  },
  sorted: {
    columns: ["name", "dept", "salary", "years"],
    floatCol: 2,
    labels: SORT_ORDER,
    rows: SORT_ORDER.map((i) => [SIX[i].name, SIX[i].dept, SIX[i].salary, SIX[i].years]),
    indexName: "",
  },
};

/** Positions selected by a label slice a:b on a unique index (both ends included; empty if b comes before a). */
function labelSlice(labels: readonly (string | number)[], a: string | number, b: string | number): number[] {
  const i = labels.indexOf(a);
  const j = labels.indexOf(b);
  const out: number[] = [];
  for (let k = i; k <= j; k++) out.push(k);
  return out;
}
/** Python slice semantics for start:stop:step on length n. */
function pySlice(n: number, start = 0, stop = n, step = 1): number[] {
  const norm = (v: number) => (v < 0 ? Math.max(0, n + v) : Math.min(n, v));
  const out: number[] = [];
  for (let k = norm(start); k < norm(stop); k += step) out.push(k);
  return out;
}
const all = (n: number) => Array.from({ length: n }, (_, i) => i);

type Kind = "DataFrame" | "Series (a row)" | "Series (a column)" | "scalar";
type Expr = { group: string; frame: FrameId; code: string; rows: number[]; cols: number[]; kind: Kind; note: string };

const F1 = FRAMES.name;
const F2 = FRAMES.sorted;
const EXPRS: Expr[] = [
  { group: "loc", frame: "name", code: "df.loc['ben':'dev']", rows: labelSlice(F1.labels, "ben", "dev"), cols: all(3), kind: "DataFrame", note: "A label slice includes BOTH ends, so 'dev' is in." },
  { group: "loc", frame: "name", code: "df.loc['ben':'dev', 'salary':'years']", rows: labelSlice(F1.labels, "ben", "dev"), cols: [1, 2], kind: "DataFrame", note: "Rows and columns are both label slices, so both include their ends." },
  { group: "loc", frame: "name", code: "df.loc['cai']", rows: [2], cols: all(3), kind: "Series (a row)", note: "One label gives one row as a Series, labelled by the column names. Its type is 'object' because it mixes text and numbers." },
  { group: "loc", frame: "name", code: "df.loc[['cai']]", rows: [2], cols: all(3), kind: "DataFrame", note: "Put the label in a list [ ] to keep a table with 1 row." },
  { group: "loc", frame: "name", code: "df.loc['ben', 'salary']", rows: [1], cols: [1], kind: "scalar", note: "One row label plus one column label gives one value. (df.at['ben', 'salary'] is a faster way for one value.)" },
  { group: "loc", frame: "name", code: "df.loc[df['salary'] > 100, ['dept', 'salary']]", rows: [0, 2, 5], cols: [0, 1], kind: "DataFrame", note: "A True/False column picks rows, matched by label. eva's salary is blank (NaN), and NaN > 100 is False, so eva is out." },
  { group: "iloc", frame: "name", code: "df.iloc[1:3]", rows: pySlice(6, 1, 3), cols: all(3), kind: "DataFrame", note: "A position slice stops before the end, like a Python list: positions 1 and 2 only." },
  { group: "iloc", frame: "name", code: "df.iloc[1:3, 1:3]", rows: pySlice(6, 1, 3), cols: pySlice(3, 1, 3), kind: "DataFrame", note: "Rows and columns are both positions, so both stop before the end." },
  { group: "iloc", frame: "name", code: "df.iloc[-1]", rows: [5], cols: all(3), kind: "Series (a row)", note: "Negative positions count from the end. One position gives a Series (one row)." },
  { group: "iloc", frame: "name", code: "df.iloc[[0, 2, 4], [0, 1]]", rows: [0, 2, 4], cols: [0, 1], kind: "DataFrame", note: "Lists of positions pick exactly those rows and columns, in that order." },
  { group: "iloc", frame: "name", code: "df.iloc[::2, -1]", rows: pySlice(6, 0, 6, 2), cols: [2], kind: "Series (a column)", note: "Every second row of the last column. One column position gives a Series." },
  { group: "[ ]", frame: "name", code: "df['salary']", rows: all(6), cols: [1], kind: "Series (a column)", note: "One column name inside [] gives that column as a Series." },
  { group: "[ ]", frame: "name", code: "df[['salary']]", rows: all(6), cols: [1], kind: "DataFrame", note: "A list of names gives a table, even with one name. Double brackets = a table." },
  { group: "[ ]", frame: "name", code: "df[1:3]", rows: pySlice(6, 1, 3), cols: all(3), kind: "DataFrame", note: "Surprise: a slice inside [] picks ROWS, not columns. This confuses people, so use .loc or .iloc for rows." },
  { group: "[ ]", frame: "name", code: "df[df['years'] > 4]", rows: [0, 2, 4], cols: all(3), kind: "DataFrame", note: "A True/False column inside [] keeps the True rows. This is the everyday way to filter." },
  { group: "int index trap", frame: "sorted", code: "s.loc[0]", rows: [F2.labels.indexOf(0)], cols: all(4), kind: "Series (a row)", note: "loc[0] means the row LABELLED 0 (ana), which after sorting sits at position 3. Not the first row!" },
  { group: "int index trap", frame: "sorted", code: "s.iloc[0]", rows: [0], cols: all(4), kind: "Series (a row)", note: "iloc[0] is the first row by position: dev, the lowest salary." },
  { group: "int index trap", frame: "sorted", code: "s.loc[0:2]", rows: labelSlice(F2.labels, 0, 2), cols: all(4), kind: "DataFrame", note: "With labels out of order, the slice runs from where label 0 sits to where label 2 sits, both included. It does not mean 'labels 0 to 2'." },
  { group: "int index trap", frame: "sorted", code: "s.iloc[0:2]", rows: pySlice(6, 0, 2), cols: all(4), kind: "DataFrame", note: "The first two rows by position: the two lowest salaries." },
  { group: "int index trap", frame: "sorted", code: "s.loc[1:3]", rows: labelSlice(F2.labels, 1, 3), cols: all(4), kind: "DataFrame", note: "Label 3 sits BEFORE label 1, so the slice is empty. There is no error, only an empty table: a hidden bug." },
];
const GROUPS = ["loc", "iloc", "[ ]", "int index trap"];

function shapeOf(e: Expr): string {
  if (e.kind === "scalar") return "scalar";
  if (e.kind === "DataFrame") return `(${e.rows.length}, ${e.cols.length})`;
  return `(${e.kind === "Series (a row)" ? e.cols.length : e.rows.length},)`;
}

function ResultView({ e }: { e: Expr }) {
  const F = FRAMES[e.frame];
  const isFloat = (c: number) => c === F.floatCol;
  if (e.kind === "scalar") {
    const v = F.rows[e.rows[0]][e.cols[0]];
    return <div className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-center font-mono text-2xl font-bold text-zinc-900">{show(v, true)}</div>;
  }
  if (e.kind === "Series (a row)") {
    const r = e.rows[0];
    return (
      <div className="font-mono text-[13px]">
        <DataTable
          size="sm"
          columns={[""]}
          index={e.cols.map((c) => F.columns[c])}
          rows={e.cols.map((c) => {
            const v = F.rows[r][c];
            return [isFloat(c) && typeof v === "number" ? fmtFloat(v) : v];
          })}
        />
        <div className="mt-1 text-[11px] text-zinc-500">
          Name: {String(F.labels[r])}, dtype: object
        </div>
      </div>
    );
  }
  if (e.kind === "Series (a column)") {
    const c = e.cols[0];
    return (
      <div className="font-mono text-[13px]">
        <DataTable size="sm" columns={[""]} index={e.rows.map((r) => String(F.labels[r]))} rows={e.rows.map((r) => [F.rows[r][c]])} floatCols={isFloat(c) ? [0] : []} />
        <div className="mt-1 text-[11px] text-zinc-500">
          Name: {F.columns[c]}, dtype: {isFloat(c) ? "float64" : c === F.columns.length - 1 ? "int64" : "object"}
        </div>
      </div>
    );
  }
  if (e.rows.length === 0)
    return (
      <div className="rounded-lg border border-dashed border-rose-300 bg-rose-50/50 px-3 py-2 font-mono text-[12px] text-rose-700">
        Empty DataFrame
        <br />
        Columns: [{F.columns.join(", ")}]
        <br />
        Index: []
      </div>
    );
  return (
    <DataTable
      size="sm"
      columns={e.cols.map((c) => F.columns[c])}
      index={e.rows.map((r) => String(F.labels[r]))}
      indexName={F.indexName}
      rows={e.rows.map((r) => e.cols.map((c) => F.rows[r][c]))}
      floatCols={e.cols.map((c, j) => (isFloat(c) ? j : -1)).filter((j) => j >= 0)}
    />
  );
}

export function SelectorPlayground() {
  const [group, setGroup] = useState("loc");
  const [code, setCode] = useState("df.loc['ben':'dev']");
  const [predict, setPredict] = useState(false);
  const [guess, setGuess] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ right: 0, total: 0 });

  const e = EXPRS.find((x) => x.code === code) ?? EXPRS[0];
  const F = FRAMES[e.frame];
  const reveal = !predict || checked;
  const selR = new Set(e.rows);
  const selC = new Set(e.cols);
  const exact = guess.length === e.rows.length && guess.every((r) => selR.has(r));

  function choose(c: string) {
    setCode(c);
    setGuess([]);
    setChecked(false);
  }

  function check() {
    setChecked(true);
    setScore({ right: score.right + (exact ? 1 : 0), total: score.total + 1 });
  }

  const cellStyle = (r: number, c: number): TableCellStyle | undefined => {
    if (!reveal) return guess.includes(r) ? { bg: tint(C.orange, 0.16) } : undefined;
    const inR = selR.has(r);
    const inC = selC.has(c);
    if (inR && inC) return { bg: tint(C.blue, 0.3), bold: true, ring: predict && !guess.includes(r) ? C.yellow : undefined };
    if (predict && guess.includes(r) && !inR) return { bg: tint(C.red, 0.18), dim: true };
    return { dim: true };
  };

  const story = !reveal
    ? "Guess first: click the rows you think this picks, then press Check."
    : predict
      ? exact
        ? `Exactly right. ${e.note}`
        : `Not quite (yellow = rows you missed, red = rows that are not picked). ${e.note}`
      : e.note;

  return (
    <Figure
      title="Try loc and iloc"
      caption={
        <>
          The small gray numbers are <strong>positions</strong> (used by <code>iloc</code>). The bold names are <strong>labels</strong> (used by{" "}
          <code>loc</code>). Click a line of code to see which cells it picks and what comes back. Turn on <em>Predict</em> to guess the rows
          first. The &quot;int index trap&quot; tab has number labels that no longer match the positions, as after a sort.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="Way to pick"
              value={group}
              onChange={(g) => {
                setGroup(g);
                choose(EXPRS.find((x) => x.group === g)?.code ?? code);
              }}
              options={GROUPS.map((g) => ({ value: g, label: g }))}
            />
            <div className="flex-1" />
            <Toggle
              label="Predict before showing"
              checked={predict}
              onChange={(v) => {
                setPredict(v);
                setGuess([]);
                setChecked(false);
              }}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EXPRS.filter((x) => x.group === group).map((x) => (
              <button
                key={x.code}
                type="button"
                onClick={() => choose(x.code)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[12px] font-medium transition-colors ${
                  x.code === code ? "border-indigo-300 bg-indigo-50 text-indigo-800" : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                {x.code}
              </button>
            ))}
          </div>
          {predict && (
            <div className="flex flex-wrap items-center gap-3">
              <Readout label="Predictions right" value={`${score.right} / ${score.total}`} />
              <div className="flex-1" />
              <Button onClick={() => setGuess([])} variant="ghost" disabled={checked || guess.length === 0}>
                Clear
              </Button>
              <Button onClick={check} variant="primary" disabled={checked}>
                Check
              </Button>
            </div>
          )}
        </div>
      }
    >
      <Narration>{story}</Narration>
      {e.frame === "sorted" && (
        <div className="mt-3">
          <Console prompt="s = df.reset_index().sort_values('salary')   # labels 0..5 are now out of order" />
        </div>
      )}
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,15rem)]">
        <DataTable
          positions
          title={e.frame === "name" ? "df (index = name)" : "s (integer labels, sorted by salary)"}
          columns={F.columns.map((c, j) => (
            <span key={c} style={reveal && selC.has(j) ? { color: C.blue } : undefined}>
              {c}
            </span>
          ))}
          index={F.labels.map((l) => (
            <span key={String(l)} style={reveal && selR.has(F.labels.indexOf(l)) ? { color: C.blue } : undefined}>
              {typeof l === "string" ? `'${l}'` : l}
            </span>
          ))}
          indexName={F.indexName}
          rows={F.rows}
          floatCols={[F.floatCol]}
          cellStyle={cellStyle}
          onRowClick={
            predict && !checked
              ? (r) => setGuess(guess.includes(r) ? guess.filter((x) => x !== r) : [...guess, r])
              : undefined
          }
        />
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Result</div>
          {reveal ? (
            <div key={code} className="pi-pop space-y-2">
              <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700 ring-1 ring-indigo-100">{e.kind}</span>
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-zinc-700">shape {shapeOf(e)}</span>
              </div>
              <ResultView e={e} />
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-zinc-300 px-3 py-6 text-center text-[12px] text-zinc-400">hidden until you check</div>
          )}
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Boolean mask lab
// ------------------------------------------------------------------

type Combo = "A" | "B" | "A & B" | "A | B" | "~A";
type Bad = null | "and" | "parens";

export function BooleanMaskLab() {
  const [thr, setThr] = useState(100);
  const [dept, setDept] = useState<Dept>("eng");
  const [combo, setCombo] = useState<Combo>("A & B");
  const [bad, setBad] = useState<Bad>(null);

  const A = PEOPLE.map((p) => p.salary !== null && p.salary > thr);
  const B = PEOPLE.map((p) => p.dept === dept);
  const mask = PEOPLE.map((_, i) => (combo === "A" ? A[i] : combo === "B" ? B[i] : combo === "A & B" ? A[i] && B[i] : combo === "A | B" ? A[i] || B[i] : !A[i]));
  const kept = PEOPLE.map((p, i) => ({ p, i })).filter((x) => mask[x.i]);
  const aStr = `(df['salary'] > ${thr})`;
  const bStr = `(df['dept'] == '${dept}')`;
  const expr =
    combo === "A" ? aStr : combo === "B" ? bStr : combo === "A & B" ? `${aStr} & ${bStr}` : combo === "A | B" ? `${aStr} | ${bStr}` : `~${aStr}`;
  const binary = combo === "A & B" || combo === "A | B";
  const badCode =
    bad === "and"
      ? `df[${aStr} ${combo === "A & B" ? "and" : "or"} ${bStr}]`
      : `df[df['salary'] > ${thr} ${combo === "A & B" ? "&" : "|"} df['dept'] == '${dept}']`;
  const nanFlip = combo === "~A";

  const tf = (v: boolean) => (v ? "True" : "False");
  const tfStyle = (v: boolean): TableCellStyle => ({ color: v ? C.green : C.faint, bold: v });

  return (
    <Figure
      title="Build a True/False filter"
      caption={
        <>
          A mask is a column of True and False, one for each row. Drag the salary limit, change the department and how the two tests join. Then
          try the two common mistakes. Watch eva (blank salary): with <code>~</code> (“not”), eva comes in. <code>NaN &gt; t</code> is False, and
          “not False” is True.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="A: salary limit t" value={thr} min={60} max={140} step={5} onChange={(v) => { setThr(v); setBad(null); }} format={(v) => `> ${v}`} />
            <Segmented label="B: dept ==" value={dept} onChange={(v) => { setDept(v); setBad(null); }} options={DEPTS.map((d) => ({ value: d, label: `'${d}'` }))} />
          </ControlGrid>
          <Segmented
            label="Join the tests"
            value={combo}
            onChange={(v) => {
              setCombo(v);
              setBad(null);
            }}
            options={(["A", "B", "A & B", "A | B", "~A"] as Combo[]).map((c) => ({ value: c, label: c }))}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-zinc-700">Common mistakes:</span>
            <Button size="sm" onClick={() => setBad("and")} disabled={!binary}>
              use {combo === "A | B" ? "or" : "and"}
            </Button>
            <Button size="sm" onClick={() => setBad("parens")} disabled={!binary}>
              drop the parentheses
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setBad(null)} disabled={!bad}>
              fix it
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="mask.sum()" value={mask.filter(Boolean).length} sub="rows kept" />
            <Readout label="mask.mean()" value={fmt(mask.filter(Boolean).length / mask.length, 3)} sub="share kept" />
            <Readout label="len(df)" value={PEOPLE.length} />
          </Readouts>
        </div>
      }
    >
      {bad ? (
        <div className="space-y-2">
          <Console prompt={badCode} error>
            {bad === "and"
              ? "ValueError: The truth value of a Series is ambiguous. …"
              : `TypeError: Cannot perform '${combo === "A & B" ? "rand_" : "ror_"}' with a dtyped [object] array and scalar of type [bool]`}
          </Console>
          <Narration>
            {bad === "and" ? (
              <>
                <code>and</code>/<code>or</code> want <em>one</em> True or False for a whole column. There are many, so pandas refuses. Use{" "}
                <code>&amp;</code>, <code>|</code>, <code>~</code>, which work row by row.
              </>
            ) : (
              <>
                <code>&amp;</code> and <code>|</code> are done before <code>&gt;</code> and <code>==</code>, so Python first tries{" "}
                <code>{thr} {combo === "A & B" ? "&" : "|"} df[&apos;dept&apos;]</code> and fails. (With a number column there you
                would get the &quot;truth value is ambiguous&quot; error instead.) Put brackets around each test.
              </>
            )}
          </Narration>
        </div>
      ) : (
        <>
          <Console prompt={`mask = ${expr}`} />
          <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <DataTable
              title="df with the True/False columns"
              columns={[
                "name",
                "dept",
                "salary",
                <span key="a" style={{ color: C.blue }}>
                  A
                </span>,
                <span key="b" style={{ color: C.orange }}>
                  B
                </span>,
                <span key="m" className="text-zinc-900">
                  mask
                </span>,
              ]}
              index={PEOPLE.map((_, i) => i)}
              rows={PEOPLE.map((p, i) => [p.name, p.dept, p.salary, tf(A[i]), tf(B[i]), tf(mask[i])])}
              floatCols={[2]}
              rowStripe={(r) => (mask[r] ? C.green : undefined)}
              cellStyle={(r, c) =>
                c === 3 ? tfStyle(A[r]) : c === 4 ? tfStyle(B[r]) : c === 5 ? { ...tfStyle(mask[r]), bg: mask[r] ? tint(C.green, 0.14) : undefined } : mask[r] ? undefined : { dim: true }
              }
            />
            <div>
              <DataTable
                title={`df[mask]: ${kept.length} row${kept.length === 1 ? "" : "s"}`}
                columns={["name", "dept", "salary"]}
                index={kept.map((x) => x.i)}
                rows={kept.map((x) => [x.p.name, x.p.dept, x.p.salary])}
                floatCols={[2]}
                rowPop={() => true}
              />
              <p className="mt-2 text-[12px] leading-relaxed text-zinc-500">
                Rows keep their old labels after filtering (see the gaps). So <code>.loc[0]</code> after a filter can fail.
              </p>
            </div>
          </div>
          {nanFlip && (
            <div className="pi-pop mt-3 rounded-xl bg-amber-50 px-4 py-2.5 text-[13.5px] text-amber-950 ring-1 ring-amber-200">
              eva is in <code>df[~(df[&apos;salary&apos;] &gt; {thr})]</code> but <strong>not</strong> in <code>df[df[&apos;salary&apos;] &lt;= {thr}]</code>.
              With a blank, &quot;not greater than&quot; is not the same as &quot;less than or equal&quot;.
            </div>
          )}
        </>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Split-apply-combine animation
// ------------------------------------------------------------------

type AggFn = "sum" | "mean" | "count" | "size" | "max";

function aggregate(vals: (number | null)[], fn: AggFn): number | null {
  const nn = nonNull(vals);
  if (fn === "size") return vals.length;
  if (fn === "count") return nn.length;
  if (fn === "sum") return nn.reduce((a, b) => a + b, 0);
  if (!nn.length) return null;
  if (fn === "mean") return nn.reduce((a, b) => a + b, 0) / nn.length;
  return Math.max(...nn);
}
const isIntAgg = (fn: AggFn) => fn === "count" || fn === "size";

const RW = 178;
const RH = 28;
const RG = 32;
const PILE_X = (g: number) => 8 + g * 206;
const PILE_Y0 = 34;
const AGG_Y = PILE_Y0 + 3 * RG + 8;
const RES_X = 250;
const RES_Y0 = 214;

export function SplitApplyCombine() {
  const st = useStepper(4, { interval: 1500 });
  const [fn, setFn] = useState<AggFn>("sum");
  const [asIndex, setAsIndex] = useState(true);
  const phase = st.i;

  const pos = PEOPLE.map((p, i) => {
    if (phase === 0) return { x: 8, y: PILE_Y0 + i * RG };
    const g = DEPTS.indexOf(p.dept);
    const j = groupRows(p.dept).findIndex((x) => x.i === i);
    return { x: PILE_X(g), y: PILE_Y0 + j * RG };
  });
  const results = DEPTS.map((d) => ({ d, v: aggregate(groupRows(d).map((x) => x.p.salary), fn) }));
  const fmtRes = (v: number | null) => (isIntAgg(fn) ? String(v) : fmtFloat(v));
  const skips = fn !== "size";
  const H = phase === 3 ? RES_Y0 + 3 * 30 + 30 : phase === 0 ? PILE_Y0 + 8 * RG + 4 : AGG_Y + 40;
  const call = `df.groupby('dept'${asIndex ? "" : ", as_index=False"})['salary'].${fn}()`;

  const stories: ReactNode[] = [
    <>
      The table, with each row coloured by its <code>dept</code>. Nothing has happened yet: <code>df.groupby(&apos;dept&apos;)</code> alone only
      notes which rows belong together.
    </>,
    <>
      <strong>Split.</strong> The rows go into one pile per department. Piles are in A to Z order (<code>sort=True</code> unless you say
      otherwise). Inside a pile, rows keep their order and labels.
    </>,
    <>
      <strong>Apply.</strong> <code>{fn}</code> works on the <code>salary</code> values of each pile by itself.{" "}
      {fn === "size"
        ? "size counts rows, blanks too: ops has 3."
        : fn === "count"
          ? "count counts filled cells: eva's blank is skipped, so ops has 2 (size would say 3)."
          : `The blank is skipped (skipna=True): ops ${fn === "mean" ? "averages 85 and 90 → 87.5" : fn === "sum" ? "sums 85 + 90 → 175.0" : "takes max(85, 90) → 90.0"}.`}
    </>,
    <>
      <strong>Combine.</strong> The answers from the piles are put together.{" "}
      {asIndex ? (
        <>
          The keys become the <strong>row labels</strong> of the result (a Series).
        </>
      ) : (
        <>
          With <code>as_index=False</code> the key stays an ordinary column, and you get a table with new labels 0, 1, 2.
        </>
      )}
    </>,
  ];

  return (
    <Figure
      title="Split → apply → combine"
      caption={
        <>
          Press through the three steps, then pick another calculation and play again. Compare <code>count</code> with <code>size</code> on the
          ops pile, which has a blank.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented label="Calculation" value={fn} onChange={setFn} options={(["sum", "mean", "count", "size", "max"] as AggFn[]).map((f) => ({ value: f, label: f }))} />
            <Toggle label="as_index=False" checked={!asIndex} onChange={(v) => setAsIndex(!v)} />
          </div>
          <StepControls stepper={st} label={["DataFrame", "Split", "Apply", "Combine"][phase]} />
        </div>
      }
    >
      <Narration>{stories[phase]}</Narration>
      <div className="mt-3">
        <Console prompt={call} />
      </div>
      <div className="mt-3 overflow-x-auto">
        <div className="relative mx-auto transition-[height] duration-500" style={{ width: 8 + 3 * 206, height: H }}>
          {phase === 0 && <div className="absolute left-2 top-2 font-mono text-[11px] font-semibold text-zinc-500">df</div>}
          {phase > 0 &&
            DEPTS.map((d, g) => (
              <div key={d} className="pi-pop absolute" style={{ left: PILE_X(g), top: 4 }}>
                <KeyChip label={`dept == '${d}'`} color={DEPT_COLOR[d]} />
              </div>
            ))}
          {PEOPLE.map((p, i) => {
            const col = DEPT_COLOR[p.dept];
            const skipped = phase >= 2 && skips && p.salary === null;
            return (
              <div
                key={p.name}
                className="absolute flex items-center gap-2 rounded-md px-2 font-mono text-[12px] transition-all duration-700 ease-in-out"
                style={{
                  left: pos[i].x,
                  top: pos[i].y,
                  width: RW,
                  height: RH,
                  background: tint(col, 0.16),
                  boxShadow: `inset 3px 0 0 ${col}`,
                  opacity: phase === 3 ? 0.35 : 1,
                }}
              >
                <span className="w-4 text-right text-[10px] text-zinc-400">{i}</span>
                <span className="w-10 font-semibold text-zinc-900">{p.name}</span>
                <span className="w-11 text-zinc-600">{p.dept}</span>
                <span className={`ml-auto tabular-nums ${skipped ? "text-zinc-400 line-through" : "text-zinc-900"}`}>{show(p.salary, true)}</span>
              </div>
            );
          })}
          {phase === 3 && (
            <div className="pi-pop absolute font-mono text-[11px] font-semibold text-zinc-500" style={{ left: RES_X - 120, top: RES_Y0 - 22 }}>
              {asIndex ? `result: Series (index = dept)` : "result: DataFrame"}
            </div>
          )}
          {phase === 3 &&
            results.map((r, g) => (
              <div key={r.d} className="pi-pop absolute flex items-center gap-2 font-mono text-[12px]" style={{ left: RES_X - 120, top: RES_Y0 + g * 30, height: RH }}>
                {!asIndex && <span className="w-4 text-right text-[10px] text-zinc-400">{g}</span>}
                <KeyChip label={r.d} color={DEPT_COLOR[r.d]} />
              </div>
            ))}
          {results.map((r, g) => (
            <div
              key={`agg-${r.d}`}
              className="absolute flex items-center justify-between gap-2 rounded-md px-2 font-mono text-[12px] font-bold text-white transition-all duration-700 ease-in-out"
              style={{
                left: phase === 3 ? RES_X : PILE_X(g),
                top: phase === 3 ? RES_Y0 + g * 30 : AGG_Y,
                width: phase === 3 ? 110 : RW,
                height: RH,
                background: DEPT_COLOR[r.d],
                opacity: phase >= 2 ? 1 : 0,
                transform: phase >= 2 ? "none" : "scale(0.8)",
              }}
            >
              {phase < 3 && <span className="font-medium opacity-90">{fn}</span>}
              <span className="ml-auto tabular-nums">{fmtRes(r.v)}</span>
            </div>
          ))}
          {phase === 3 && (
            <div className="pi-pop absolute font-mono text-[11px] text-zinc-500" style={{ left: RES_X - 120, top: RES_Y0 + 3 * 30 + 4 }}>
              {asIndex ? `Name: salary, dtype: ${isIntAgg(fn) ? "int64" : "float64"}` : "columns: dept, salary"}
            </div>
          )}
        </div>
      </div>
      <DeptLegend />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. agg vs transform vs apply vs filter
// ------------------------------------------------------------------

type Mode = "agg" | "transform" | "apply" | "filter";
const MEANS: Record<Dept, number> = Object.fromEntries(
  DEPTS.map((d) => {
    const nn = nonNull(groupRows(d).map((x) => x.p.salary));
    return [d, nn.reduce((a, b) => a + b, 0) / nn.length];
  }),
) as Record<Dept, number>;

const MODE_INFO: Record<Mode, { code: (t: number) => string; type: string; per: string; index: string }> = {
  agg: { code: () => "df.groupby('dept')['salary'].agg('mean')", type: "Series", per: "one row per pile", index: "the keys" },
  transform: { code: () => "df.groupby('dept')['salary'].transform('mean')", type: "Series", per: "one row per input row", index: "same as df (0..7)" },
  apply: { code: () => "df.groupby('dept')['salary'].apply(lambda s: s.nlargest(2))", type: "Series", per: "whatever the function returns", index: "MultiIndex (dept, original label)" },
  filter: { code: (t) => `df.groupby('dept').filter(lambda g: g['salary'].mean() > ${t})`, type: "DataFrame", per: "the rows of the piles that pass", index: "some of df's labels" },
};

export function AggTransformCompare() {
  const [mode, setMode] = useState<Mode>("agg");
  const [thr, setThr] = useState(100);
  const info = MODE_INFO[mode];

  let out: ReactNode;
  let length = 0;
  if (mode === "agg") {
    length = 3;
    out = (
      <DataTable
        columns={["salary"]}
        index={DEPTS.map((d) => <KeyChip key={d} label={d} color={DEPT_COLOR[d]} />)}
        indexName="dept"
        rows={DEPTS.map((d) => [+MEANS[d].toFixed(2)])}
        floatCols={[0]}
        rowPop={() => true}
      />
    );
  } else if (mode === "transform") {
    length = 8;
    out = (
      <DataTable
        columns={["transform", "salary − it"]}
        index={PEOPLE.map((_, i) => i)}
        rows={PEOPLE.map((p) => [+MEANS[p.dept].toFixed(2), p.salary === null ? null : +(p.salary - MEANS[p.dept]).toFixed(2)])}
        floatCols={[0, 1]}
        rowStripe={(r) => DEPT_COLOR[PEOPLE[r].dept]}
        rowPop={() => true}
      />
    );
  } else if (mode === "apply") {
    const rows = DEPTS.flatMap((d) =>
      groupRows(d)
        .filter((x) => x.p.salary !== null)
        .sort((a, b) => (b.p.salary as number) - (a.p.salary as number))
        .slice(0, 2)
        .map((x) => ({ d, ...x })),
    );
    length = rows.length;
    out = (
      <DataTable
        columns={["", "salary"]}
        index={rows.map((r, k) => (k > 0 && rows[k - 1].d === r.d ? "" : <KeyChip key={r.d} label={r.d} color={DEPT_COLOR[r.d]} />))}
        indexName="dept"
        rows={rows.map((r) => [r.i, r.p.salary])}
        floatCols={[1]}
        cellStyle={(_, c) => (c === 0 ? { color: C.muted } : undefined)}
        rowPop={() => true}
      />
    );
  } else {
    const keep = PEOPLE.map((p, i) => ({ p, i })).filter((x) => MEANS[x.p.dept] > thr);
    length = keep.length;
    out = (
      <DataTable
        columns={["dept", "name", "salary"]}
        index={keep.map((x) => x.i)}
        rows={keep.map((x) => [x.p.dept, x.p.name, x.p.salary])}
        floatCols={[2]}
        rowStripe={(r) => DEPT_COLOR[keep[r].p.dept]}
        rowPop={() => true}
      />
    );
  }

  const story: Record<Mode, ReactNode> = {
    agg: (
      <>
        <strong>agg</strong> turns each pile into one value. 8 rows in, 3 out, labelled by the keys. Use it for summaries and reports.
      </>
    ),
    transform: (
      <>
        <strong>transform</strong> works per pile but writes the answer on every row, so it lines up with <code>df</code>. Use it for new
        columns: difference from the pile average, rank in the pile, share of the department total.
      </>
    ),
    apply: (
      <>
        <strong>apply</strong> gives each pile to any Python function and joins whatever comes back. Here: the top 2 salaries per department (
        <code>nlargest</code> leaves out eva&apos;s blank). It can do the most, but is usually slowest, so try it last.
      </>
    ),
    filter: (
      <>
        <strong>filter</strong> keeps or drops <em>whole piles</em> with one test per pile, and returns the original rows. Pile averages: eng{" "}
        {fmt(MEANS.eng, 2)}, ops {fmt(MEANS.ops, 2)}, sales {fmt(MEANS.sales, 2)}. Drag the limit to watch piles drop out.
      </>
    ),
  };

  return (
    <Figure
      title="agg vs transform vs apply vs filter"
      caption="The same piles, four methods, four kinds of result. Ask each time: one row per pile, or one row per input row?"
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-6">
            <Segmented label="Method" value={mode} onChange={setMode} options={(["agg", "transform", "apply", "filter"] as Mode[]).map((m) => ({ value: m, label: m }))} />
            {mode === "filter" && (
              <div className="min-w-[14rem] flex-1">
                <Slider label="keep piles with average salary >" value={thr} min={70} max={130} step={2.5} onChange={setThr} format={(v) => fmt(v, 1)} />
              </div>
            )}
          </div>
          <Readouts cols={4}>
            <Readout label="returns" value={info.type} />
            <Readout label="length" value={length} sub={`input has ${PEOPLE.length}`} />
            <Readout label="one row per" value={<span className="text-[12px]">{info.per}</span>} />
            <Readout label="row labels" value={<span className="text-[12px]">{info.index}</span>} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story[mode]}</Narration>
      <div className="mt-3">
        <Console prompt={info.code(thr)} />
      </div>
      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <DataTable
          title="df"
          columns={["dept", "name", "salary"]}
          index={PEOPLE.map((_, i) => i)}
          rows={PEOPLE.map((p) => [p.dept, p.name, p.salary])}
          floatCols={[2]}
          rowStripe={(r) => DEPT_COLOR[PEOPLE[r].dept]}
          rowDim={(r) => mode === "filter" && !(MEANS[PEOPLE[r].dept] > thr)}
          size="sm"
        />
        <div className="hidden self-center text-2xl text-zinc-300 md:block">→</div>
        <div key={`${mode}-${mode === "filter" ? thr : 0}`}>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">output ({length} rows)</div>
          {out}
        </div>
      </div>
      <DeptLegend />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. NaN in aggregations
// ------------------------------------------------------------------

const BASE = [4, 7, 7, 1, 2, 6];
const START_NAN = [false, true, false, false, true, false];

export function NaNAggregations() {
  const [nan, setNan] = useState<boolean[]>(START_NAN);
  const vals = BASE.map((v, i) => (nan[i] ? null : v));
  const nn = nonNull(vals);
  const anyNan = nan.some(Boolean);
  const sum = nn.reduce((a, b) => a + b, 0);
  const mean = nn.length ? sum / nn.length : null;
  const fillMean = sum / vals.length;
  const f = (v: number | null) => fmtFloat(v);

  const story = !nn.length
    ? "Every value is blank (NaN). sum() gives 0.0 (the sum of nothing), but mean() and max() give NaN. To keep the sum blank, use sum(min_count=1)."
    : !anyNan
      ? "No blanks: the ways of working it out agree. Click a number to blank it."
      : `${nan.filter(Boolean).length} blank. pandas skips blanks (average of ${nn.length} values = ${f(mean)}). NumPy, another number tool, answers nan. fillna(0) treats blanks as zeros, so the average drops to ${f(fillMean)}.`;

  return (
    <Figure
      title="What a blank does to sums and averages"
      caption={
        <>
          Click a number to make it blank (NaN) or bring it back. pandas usually skips blanks (<code>skipna=True</code>), while NumPy does not.
          The gap between the two dashed lines is the error you add by filling blanks with 0.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setNan(BASE.map(() => false))}>
              No NaN
            </Button>
            <Button size="sm" onClick={() => setNan(START_NAN)}>
              Two NaN
            </Button>
            <Button size="sm" onClick={() => setNan(BASE.map(() => true))}>
              All NaN
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="s.sum()" value={f(sum)} color={C.blue} />
            <Readout label="s.mean()" value={f(mean)} color={C.blue} />
            <Readout label="s.count()" value={nn.length} sub="filled cells" />
            <Readout label="s.size / len(s)" value={vals.length} sub="all rows" />
            <Readout label="s.sum(min_count=1)" value={f(nn.length >= 1 ? sum : null)} />
            <Readout label="s.sum(skipna=False)" value={f(anyNan ? null : sum)} />
            <Readout label="s.fillna(0).mean()" value={f(fillMean)} color={C.orange} />
            <Readout label="np.mean(s.to_numpy())" value={f(anyNan ? null : sum / vals.length)} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="mr-1 font-mono text-[13px] text-zinc-500">s =</span>
        {vals.map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setNan(nan.map((x, j) => (j === i ? !x : x)))}
            className={`flex h-11 w-14 flex-col items-center justify-center rounded-lg border font-mono text-[13px] font-semibold transition-colors ${
              v === null ? "border-dashed border-rose-300 bg-rose-50 text-rose-500" : "border-zinc-300 bg-white text-zinc-900 hover:border-indigo-400"
            }`}
            aria-label={`Blank or restore value ${i}`}
          >
            {show(v, true)}
            <span className="text-[9px] font-normal text-zinc-400">[{i}]</span>
          </button>
        ))}
      </div>
      <div className="mt-3">
        <Plot x={[0, 8]} y={[0, 1]} height={120} yTicks={[]} xLabel="value" ariaLabel="Number line with the values, the average that skips blanks and the average with blanks as zero">
          {(s) => (
            <>
              {nn.length > 0 && mean !== null && <VLine s={s} x={mean} color={C.blue} width={2} dash="6 4" />}
              <VLine s={s} x={fillMean} color={C.orange} width={2} dash="2 4" />
              {vals.map((v, i) => (v === null ? <Dot key={i} s={s} x={0} y={0.25 + (i % 3) * 0.15} r={5} color="#ffffff" stroke={C.red} /> : <Dot key={i} s={s} x={v} y={0.5} r={6} color={C.ink} />))}
              {mean !== null && (
                <Label s={s} x={mean} y={0.9} dx={5} color={C.blue} size={11}>
                  mean (skipna) {f(mean)}
                </Label>
              )}
              <Label s={s} x={fillMean} y={0.12} dx={5} color={C.orange} size={11}>
                fillna(0).mean() {f(fillMean)}
              </Label>
            </>
          )}
        </Plot>
        <Legend
          items={[
            { label: "value", color: C.ink, shape: "dot" },
            { label: "blank filled as 0", color: C.red, shape: "dot" },
            { label: "mean, blanks skipped", color: C.blue, dash: true },
            { label: "mean after fillna(0)", color: C.orange, dash: true },
          ]}
        />
      </div>
    </Figure>
  );
}
