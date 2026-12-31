"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Segmented, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, seq, textOn } from "@/components/viz/colors";
import { mulberry32 } from "@/lib/rng";
import { SqlTable, SqlView, groupColor, tint } from "./_shared";
import type { ColSpec, Row, RowState } from "./_shared";
import { dayLabel, round } from "./_engine";

/* ====================================================================
   1. Pattern gallery: pick a classic question, step through its CTEs
   ==================================================================== */

type PStep = {
  title: string;
  note: string;
  sqlLines: number[];
  tableTitle: string;
  cols: ColSpec[];
  rows: Row[];
  state?: (r: Row) => RowState | undefined;
};
type Pattern = { sql: string; steps: PStep[]; fine: string };

const EMPLOYEES: Row[] = [
  { name: "Ana", dept: "Eng", salary: 150 },
  { name: "Bo", dept: "Eng", salary: 140 },
  { name: "Cy", dept: "Eng", salary: 140 },
  { name: "Di", dept: "Eng", salary: 120 },
  { name: "Eli", dept: "Sales", salary: 90 },
  { name: "Fay", dept: "Sales", salary: 90 },
  { name: "Gus", dept: "Sales", salary: 80 },
  { name: "Hal", dept: "Ops", salary: 70 },
  { name: "Ivy", dept: "Ops", salary: 60 },
];

function buildNth(n: number): Pattern {
  const sql = `WITH ranked AS (
  SELECT dept, name, salary,
         DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS dr
  FROM employees
)
SELECT DISTINCT dept, salary
FROM ranked
WHERE dr = ${n};`;
  const depts = [...new Set(EMPLOYEES.map((r) => r.dept as string))];
  const ranked: Row[] = EMPLOYEES.map((r) => {
    const distinct = [...new Set(EMPLOYEES.filter((e) => e.dept === r.dept).map((e) => e.salary as number))].sort((a, b) => b - a);
    return { ...r, dr: distinct.indexOf(r.salary as number) + 1 };
  });
  const hits = ranked.filter((r) => r.dr === n);
  const final: Row[] = [];
  for (const d of depts) {
    const h = hits.find((r) => r.dept === d);
    if (h) final.push({ dept: d, salary: h.salary });
  }
  const missing = depts.filter((d) => !final.some((f) => f.dept === d));
  const base: ColSpec[] = [{ key: "name" }, { key: "dept" }, { key: "salary", align: "right" }];
  return {
    sql,
    fine: `Ties matter. DENSE_RANK gives Bo and Cy the same place, so “2nd highest” in Eng is 140, not 120. ROW_NUMBER would pick only one of them. In Sales, two people share the top place, so RANK has no 2nd place there. ${
      missing.length ? `Teams with fewer than ${n} different salaries (${missing.join(", ")}) give no row. Say so, or LEFT JOIN from a table of teams to get NULL.` : ""
    }`,
    steps: [
      { title: "Start with the table", note: "Nine workers. Two ties: 140 and 140 in Eng, 90 and 90 in Sales.", sqlLines: [4], tableTitle: "employees", cols: base, rows: EMPLOYEES },
      {
        title: "Give places inside each team",
        note: "PARTITION BY dept starts again for each team. ORDER BY salary DESC puts the highest first. Equal salaries share a place, and no place is skipped.",
        sqlLines: [2, 3],
        tableTitle: "ranked",
        cols: [...base, { key: "dr", fresh: true, align: "right" }],
        rows: ranked,
      },
      {
        title: `Keep only dr = ${n}`,
        note: `WHERE cannot use a window function. So the place is made in a named step and filtered outside it. Rows kept: ${hits.length}.`,
        sqlLines: [8],
        tableTitle: "ranked",
        cols: [...base, { key: "dr", fresh: true, align: "right" }],
        rows: ranked,
        state: (r) => (r.dr === n ? "hit" : "out"),
      },
      {
        title: "SELECT DISTINCT dept, salary",
        note: `A tie gives a team two equal rows. DISTINCT keeps one of them. ${missing.length ? `No row for ${missing.join(", ")}: not enough different salaries.` : "Every team has an answer."}`,
        sqlLines: [6, 7],
        tableTitle: "result",
        cols: [{ key: "dept" }, { key: "salary", align: "right", fresh: true }],
        rows: final,
      },
    ],
  };
}

const SALES: { month: string; amount: number }[] = [
  { month: "2024-01", amount: 60 },
  { month: "2024-01", amount: 40 },
  { month: "2024-02", amount: 120 },
  { month: "2024-03", amount: 108 },
  { month: "2024-04", amount: 54 },
  { month: "2024-04", amount: 54 },
  { month: "2024-05", amount: 135 },
  { month: "2024-06", amount: 0 },
  { month: "2024-07", amount: 90 },
];

function buildMom(): Pattern {
  const sql = `WITH m AS (
  SELECT month, SUM(amount) AS rev FROM sales GROUP BY month
), x AS (
  SELECT month, rev, LAG(rev) OVER (ORDER BY month) AS prev FROM m
)
SELECT month, rev, prev,
       ROUND(100.0 * (rev - prev) / NULLIF(prev, 0), 1) AS mom_pct
FROM x;`;
  const months = [...new Set(SALES.map((s) => s.month))];
  const m: Row[] = months.map((mo) => ({ month: mo, rev: SALES.filter((s) => s.month === mo).reduce((a, s) => a + s.amount, 0) }));
  const x: Row[] = m.map((r, i) => ({ ...r, prev: i === 0 ? null : (m[i - 1].rev as number) }));
  const fin: Row[] = x.map((r) => {
    const prev = r.prev as number | null;
    const mom = prev === null || prev === 0 ? null : round((100 * ((r.rev as number) - prev)) / prev, 1);
    return { ...r, mom_pct: mom };
  });
  const c1: ColSpec[] = [{ key: "month" }, { key: "rev", align: "right" }];
  return {
    sql,
    fine: "Two blank (NULL) cases. The first month has no row before it. A month after 0 would divide by zero, so NULLIF(prev, 0) makes a NULL instead of an error. Also check that no month is missing: LAG looks at the row before, not the month before.",
    steps: [
      {
        title: "First, one row per month",
        note: "Window functions run after GROUP BY. So first add up the nine sales rows into one row per month.",
        sqlLines: [2],
        tableTitle: "m",
        cols: c1,
        rows: m,
      },
      {
        title: "Bring in last month with LAG",
        note: "LAG(rev), in month order, copies the value from the row before. The first row has nothing before it, so prev is NULL.",
        sqlLines: [4],
        tableTitle: "x",
        cols: [...c1, { key: "prev", align: "right", fresh: true }],
        rows: x,
      },
      {
        title: "Work out the growth in percent",
        note: "(rev - prev) / prev, times 100. June is 0, so July would divide by NULLIF(0, 0) = NULL. The answer is NULL, not an error.",
        sqlLines: [6, 7, 8],
        tableTitle: "result",
        cols: [...c1, { key: "prev", align: "right" }, { key: "mom_pct", align: "right", fresh: true }],
        rows: fin,
        state: (r) => (r.mom_pct === null ? "unk" : undefined),
      },
    ],
  };
}

const PRODUCTS: Row[] = [
  { product: "A", revenue: 400 },
  { product: "B", revenue: 250 },
  { product: "C", revenue: 150 },
  { product: "D", revenue: 100 },
  { product: "E", revenue: 60 },
  { product: "F", revenue: 40 },
];

function buildPareto(thr: number): Pattern {
  const f = thr / 100;
  const sql = `WITH t AS (
  SELECT product, revenue,
         SUM(revenue) OVER (ORDER BY revenue DESC
                            ROWS UNBOUNDED PRECEDING) AS running,
         SUM(revenue) OVER () AS total
  FROM products
)
SELECT product, revenue,
       ROUND(100.0 * running / total, 1) AS cum_pct
FROM t
WHERE running - revenue < ${f} * total;`;
  const total = PRODUCTS.reduce((a, r) => a + (r.revenue as number), 0);
  let run = 0;
  const t: Row[] = PRODUCTS.map((r) => {
    run += r.revenue as number;
    return { ...r, running: run, total };
  });
  const withPct: Row[] = t.map((r) => ({ ...r, cum_pct: round((100 * (r.running as number)) / total, 1) }));
  const keep = (r: Row) => (r.running as number) - (r.revenue as number) < f * total;
  const fin = withPct.filter(keep).map((r) => ({ product: r.product, revenue: r.revenue, cum_pct: r.cum_pct }));
  const c1: ColSpec[] = [{ key: "product" }, { key: "revenue", align: "right" }];
  return {
    sql,
    fine: `The test uses the total before this row (running - revenue), so the product that crosses ${thr}% stays. With running <= ${f} * total it could be dropped. If two revenues are equal, ORDER BY alone gives both the same running total. So write ROWS, and sort by a second column too.`,
    steps: [
      { title: "Start with money per product", note: `Six products, ${total} in total.`, sqlLines: [6], tableTitle: "products", cols: c1, rows: PRODUCTS },
      {
        title: "Running total and full total",
        note: "The first SUM adds from the biggest product down to this row. SUM() OVER () with empty brackets puts the full total on every row.",
        sqlLines: [2, 3, 4, 5],
        tableTitle: "t",
        cols: [...c1, { key: "running", align: "right", fresh: true }, { key: "total", align: "right", fresh: true }],
        rows: t,
      },
      {
        title: "Turn it into a running percent",
        note: "running / total × 100. Writing 100.0 keeps the decimals.",
        sqlLines: [8, 9],
        tableTitle: "t",
        cols: [...c1, { key: "running", align: "right" }, { key: "cum_pct", align: "right", fresh: true }],
        rows: withPct,
      },
      {
        title: `Keep the products that make the first ${thr}%`,
        note: `A product stays if the money before it is under ${thr}% of the total. Here ${fin.length} of 6 products bring at least ${thr}%.`,
        sqlLines: [11],
        tableTitle: "result",
        cols: [...c1, { key: "running", align: "right" }, { key: "cum_pct", align: "right" }],
        rows: withPct,
        state: (r) => (keep(r) ? "hit" : "out"),
      },
    ],
  };
}

const USERS: Row[] = [
  { id: 1, email: "a@x.com" },
  { id: 2, email: "B@x.com" },
  { id: 3, email: "a@x.com" },
  { id: 4, email: "c@x.com" },
  { id: 5, email: "b@x.com" },
  { id: 6, email: "A@x.com" },
  { id: 7, email: null },
  { id: 8, email: null },
];

function buildDupes(): Pattern {
  const sql = `WITH t AS (
  SELECT id, email,
         ROW_NUMBER() OVER (PARTITION BY LOWER(email) ORDER BY id) AS rn
  FROM users
)
SELECT id, email FROM t
WHERE rn > 1 AND email IS NOT NULL;`;
  const seen = new Map<string, number>();
  const t: Row[] = USERS.map((u) => {
    const key = u.email === null ? "\u0000NULL" : (u.email as string).toLowerCase();
    const rn = (seen.get(key) ?? 0) + 1;
    seen.set(key, rn);
    return { ...u, rn };
  });
  const keep = (r: Row) => (r.rn as number) > 1 && r.email !== null;
  const c1: ColSpec[] = [{ key: "id", align: "right" }, { key: "email" }];
  return {
    sql,
    fine: "rn > 1 picks the extra rows and keeps the first of each pile. GROUP BY ... HAVING COUNT(*) > 1 only says which emails repeat. ROW_NUMBER says which rows. All NULL emails fall in one pile, so leave them out. LOWER() ignores capital letters.",
    steps: [
      { title: "Start with the table", note: "Eight users. Some emails differ only in capital letters, and two are NULL.", sqlLines: [4], tableTitle: "users", cols: c1, rows: USERS },
      {
        title: "Number the rows in each email pile",
        note: "PARTITION BY LOWER(email) puts a@x.com, A@x.com and a@x.com together. ORDER BY id decides who is number 1, the one we keep. All NULLs land in one pile.",
        sqlLines: [2, 3],
        tableTitle: "t",
        cols: [...c1, { key: "rn", align: "right", fresh: true }],
        rows: t,
      },
      {
        title: "Filter rn > 1 AND email IS NOT NULL",
        note: "Green rows are real duplicates. The amber row is id 8. It is number 2 among the NULLs, but we cannot know that two blank emails are equal.",
        sqlLines: [6],
        tableTitle: "t",
        cols: [...c1, { key: "rn", align: "right" }],
        rows: t,
        state: (r) => (keep(r) ? "hit" : (r.rn as number) > 1 ? "unk" : "out"),
      },
      { title: "Final answer", note: "Ids 3, 5 and 6 are the extra copies. Ids 1, 2, 4, 7 and 8 stay.", sqlLines: [5, 6], tableTitle: "result", cols: c1, rows: t.filter(keep).map((r) => ({ id: r.id, email: r.email })) },
    ],
  };
}

type PatKey = "nth" | "mom" | "pareto" | "dupes";
const PAT_OPTIONS: { value: PatKey; label: string }[] = [
  { value: "nth", label: "Nth highest per group" },
  { value: "mom", label: "Monthly growth (LAG)" },
  { value: "pareto", label: "Running % (Pareto)" },
  { value: "dupes", label: "Find duplicates" },
];

function GalleryBody({ pat }: { pat: Pattern }) {
  const st = useStepper(pat.steps.length, { interval: 2200 });
  const step = pat.steps[st.i];
  const prevRows = st.i > 0 ? pat.steps[st.i - 1].rows.length : null;
  return (
    <>
      <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
        <SqlView code={pat.sql} active={step.sqlLines} dimOthers title="The query" />
        <SqlTable
          title={step.tableTitle}
          cols={step.cols}
          rows={step.rows}
          state={step.state ? (r) => step.state?.(r) : undefined}
          badge={prevRows !== null && prevRows !== step.rows.length ? `${prevRows} to ${step.rows.length} rows` : undefined}
          dense
        />
      </div>
      <Narration>
        <b>
          Step {st.i + 1} of {st.count}: {step.title}.
        </b>{" "}
        {step.note}
      </Narration>
      <StepControls stepper={st} />
      {st.atEnd && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900">Watch out: {pat.fine}</p>}
    </>
  );
}

export function PatternGallery() {
  const [key, setKey] = useState<PatKey>("nth");
  const [n, setN] = useState(2);
  const [thr, setThr] = useState(80);
  const pat = useMemo(() => (key === "nth" ? buildNth(n) : key === "mom" ? buildMom() : key === "pareto" ? buildPareto(thr) : buildDupes()), [key, n, thr]);
  return (
    <Figure
      title="Four classic questions, step by step"
      caption="Pick a question and press Next. The highlighted lines of the query make the table on the right."
      controls={
        <div className="flex flex-wrap items-end gap-4">
          <Segmented options={PAT_OPTIONS} value={key} onChange={setKey} label="Question" />
          {key === "nth" && (
            <Segmented
              options={[1, 2, 3].map((v) => ({ value: String(v), label: `N = ${v}` }))}
              value={String(n)}
              onChange={(v) => setN(Number(v))}
              label="Which place"
            />
          )}
          {key === "pareto" && (
            <Segmented
              options={[50, 80, 90].map((v) => ({ value: String(v), label: `${v}%` }))}
              value={String(thr)}
              onChange={(v) => setThr(Number(v))}
              label="Cut-off"
            />
          )}
        </div>
      }
    >
      <GalleryBody key={`${key}-${n}-${thr}`} pat={pat} />
    </Figure>
  );
}

/* ====================================================================
   2. Gaps and islands: date minus ROW_NUMBER is constant within a streak
   ==================================================================== */

const LOGINS: Record<string, number[]> = {
  Ana: [1, 2, 3, 5, 6, 6, 9, 10, 11, 12, 15],
  Bo: [0, 1, 2, 3, 4, 7, 8, 14, 15, 16, 17, 18, 19],
  Cy: [2, 4, 6, 8, 10, 11],
};

type IslandRow = { day: number; rn: number; grp: number; color: number };

function computeIslands(days: number[]): { rows: IslandRow[]; islands: { grp: number; color: number; start: number; end: number; n: number; distinct: number }[] } {
  const sorted = [...days].sort((a, b) => a - b);
  const rows: IslandRow[] = [];
  const order: number[] = [];
  sorted.forEach((d, i) => {
    const grp = d - (i + 1);
    if (!order.includes(grp)) order.push(grp);
    rows.push({ day: d, rn: i + 1, grp, color: order.indexOf(grp) });
  });
  const islands = order.map((g, ci) => {
    const rs = rows.filter((r) => r.grp === g);
    return { grp: g, color: ci, start: rs[0].day, end: rs[rs.length - 1].day, n: rs.length, distinct: new Set(rs.map((r) => r.day)).size };
  });
  return { rows, islands };
}

export function GapsAndIslands() {
  const [user, setUser] = useState("Ana");
  const [dedupe, setDedupe] = useState(true);
  const st = useStepper(4, { interval: 2000 });
  const raw = LOGINS[user];
  const { rows, islands } = useMemo(() => computeIslands(dedupe ? [...new Set(raw)] : raw), [raw, dedupe]);
  const longest = islands.reduce((m, x) => (x.n > m ? x.n : m), 0);
  const hasDup = raw.length !== new Set(raw).size;
  const showRn = st.i >= 1;
  const showGrp = st.i >= 2;
  const showAgg = st.i >= 3;
  const daySet = new Map<number, IslandRow>();
  rows.forEach((r) => {
    if (!daySet.has(r.day)) daySet.set(r.day, r);
  });
  const cols: ColSpec[] = [
    { key: "dayLabel", label: "login_date" },
    ...(showRn ? [{ key: "rn", label: "rn", align: "right" as const, fresh: true }] : []),
    ...(showGrp ? [{ key: "grp", label: "date - rn", align: "right" as const, fresh: true }] : []),
  ];
  const tableRows: Row[] = rows.map((r) => ({ dayLabel: `${dayLabel(r.day)} (day ${r.day})`, rn: r.rn, grp: r.grp }));
  const sql = `WITH d AS (
  SELECT ${dedupe ? "DISTINCT " : ""}user_id, login_date FROM logins
), g AS (
  SELECT user_id, login_date,
         login_date - ROW_NUMBER() OVER (
           PARTITION BY user_id ORDER BY login_date) * INTERVAL '1 day' AS grp
  FROM d
)
SELECT user_id, MIN(login_date) AS streak_start,
       MAX(login_date) AS streak_end, COUNT(*) AS days
FROM g
GROUP BY user_id, grp
ORDER BY days DESC;`;
  const active = st.i === 0 ? [2] : st.i === 1 ? [5] : st.i === 2 ? [4, 5, 6] : [8, 9, 10, 11];
  const cells = Array.from({ length: 22 }, (_, d) => d);
  return (
    <Figure
      title="Gaps and islands: date minus line number"
      caption="Inside a streak the date and the line number both go up by 1. So date minus line number (rn) stays the same, and jumps at a gap."
      controls={
        <div className="flex flex-wrap items-end gap-4">
          <Segmented options={Object.keys(LOGINS).map((u) => ({ value: u, label: u }))} value={user} onChange={setUser} label="User" />
          <Toggle label="Remove repeated days (DISTINCT)" checked={dedupe} onChange={setDedupe} />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <div className="grid min-w-[560px] gap-1" style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}>
          {cells.map((d) => {
            const r = daySet.get(d);
            const on = r !== undefined;
            const bg = on && showGrp ? groupColor(r.color) : on ? C.blue : undefined;
            return (
              <div
                key={d}
                className="flex h-12 flex-col items-center justify-center rounded-md border text-[10.5px] font-medium transition-colors duration-300"
                style={{ backgroundColor: bg ?? "#fafafa", borderColor: on ? "transparent" : "#e4e4e7", color: bg ? textOn(bg) : "#a1a1aa" }}
                title={`day ${d}`}
              >
                <span>{d}</span>
                {on && showGrp && <span className="text-[9px] opacity-80">{r.grp}</span>}
              </div>
            );
          })}
        </div>
        <div className="mt-1 text-[11px] text-zinc-500">
          Day numbers (day 0 = {dayLabel(0)}). {showGrp ? "Small number = date - rn. Same colour = same island." : "Filled boxes are logins."}
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_1fr]">
        <SqlView code={sql} active={active} dimOthers title="The query" />
        <div className="grid gap-3">
          <SqlTable
            title={showAgg ? "g (colour = island)" : "d"}
            cols={cols}
            rows={tableRows}
            cellStyle={(r, key, i) => (showGrp && key === "dayLabel" ? { backgroundColor: tint(groupColor(rows[i].color), 0.8) } : undefined)}
            dense
          />
          {showAgg && (
            <SqlTable
              title="streaks"
              cols={[
                { key: "streak_start" },
                { key: "streak_end" },
                { key: "days", align: "right", fresh: true },
              ]}
              rows={[...islands]
                .sort((a, b) => b.n - a.n)
                .map((x) => ({ streak_start: dayLabel(x.start), streak_end: dayLabel(x.end), days: x.n }))}
              state={(r) => (r.days === longest ? "hit" : undefined)}
              dense
            />
          )}
        </div>
      </div>
      <Narration>
        {st.i === 0 && "This person’s login dates. You can see the gaps, but no column says which streak a date is in."}
        {st.i === 1 && "ROW_NUMBER numbers the dates 1, 2, 3 ... in order. Inside a streak, date and rn both go up by 1."}
        {st.i === 2 && "date - rn stays the same inside a streak and grows when a day is missed. So we can GROUP BY it."}
        {st.i === 3 && `Make piles with GROUP BY. MIN, MAX and COUNT describe each streak. Longest: ${longest} ${longest === 1 ? "row" : "rows"} (highlighted).`}
      </Narration>
      <StepControls stepper={st} />
      <Readouts cols={3}>
        <Readout label="Islands (streaks)" value={String(islands.length)} />
        <Readout label="Longest streak" value={`${longest} rows`} color={!dedupe && hasDup ? C.red : undefined} />
        <Readout label="Different days" value={String(new Set(raw).size)} sub={hasDup ? "one day appears twice" : "no repeats"} />
      </Readouts>
      {!dedupe && hasDup && (
        <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-[13px] text-rose-900">
          Bug: two logins on one day get different line numbers. So the second copy can fall into the wrong pile, and later answers shift. Keep one row per person per day first (DISTINCT or GROUP BY).
        </p>
      )}
    </Figure>
  );
}

/* ====================================================================
   3. Cohort retention heatmap
   ==================================================================== */

const LAST_DAY = 34;
const N_COHORTS = 5;
const PER_COHORT = 12;

type CUser = { id: number; signup: number; cohort: number; days: Set<number> };

function buildCohortData(): CUser[] {
  const rnd = mulberry32(2024);
  const users: CUser[] = [];
  let id = 1;
  for (let c = 0; c < N_COHORTS; c++) {
    for (let k = 0; k < PER_COHORT; k++) {
      const signup = c * 7 + Math.floor(rnd() * 7);
      const engagement = 0.55 + rnd() * 0.75 - c * 0.04;
      const days = new Set<number>([signup]);
      for (let d = signup + 1; d <= LAST_DAY; d++) {
        const age = d - signup;
        const p = Math.min(0.95, (0.1 + 0.55 * Math.exp(-age / 6)) * engagement);
        if (rnd() < p) days.add(d);
      }
      users.push({ id: id++, signup, cohort: Math.floor(signup / 7), days });
    }
  }
  return users;
}

type CellInfo = { num: number; den: number };

export function CohortHeatmap() {
  const [mode, setMode] = useState<"week" | "day">("week");
  const [distinct, setDistinct] = useState(true);
  const [sel, setSel] = useState<{ r: number; c: number }>({ r: 0, c: 1 });
  const users = useMemo(() => buildCohortData(), []);
  const dayCols = [1, 2, 3, 5, 7, 10, 14];
  const nCols = mode === "week" ? N_COHORTS : dayCols.length;
  const grid: (CellInfo | null)[][] = useMemo(() => {
    const out: (CellInfo | null)[][] = [];
    for (let c = 0; c < N_COHORTS; c++) {
      const cu = users.filter((u) => u.cohort === c);
      const row: (CellInfo | null)[] = [];
      if (mode === "week") {
        for (let w = 0; w < N_COHORTS; w++) {
          if (c + w >= N_COHORTS) {
            row.push(null);
            continue;
          }
          let num = 0;
          for (const u of cu) {
            const inWeek = [...u.days].filter((d) => Math.floor(d / 7) === c + w);
            num += distinct ? (inWeek.length > 0 ? 1 : 0) : inWeek.length;
          }
          row.push({ num, den: cu.length });
        }
      } else {
        for (const n of dayCols) {
          const eligible = cu.filter((u) => u.signup + n <= LAST_DAY);
          if (eligible.length === 0) {
            row.push(null);
            continue;
          }
          row.push({ num: eligible.filter((u) => u.days.has(u.signup + n)).length, den: eligible.length });
        }
      }
      out.push(row);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users, mode, distinct]);
  const cell = grid[sel.r]?.[sel.c] ?? null;
  const nEvents = users.reduce((a, u) => a + u.days.size, 0);
  const sqlWeek = `WITH c AS (
  SELECT user_id, DATE_TRUNC('week', signup_date) AS cohort_week
  FROM users
), a AS (
  SELECT c.cohort_week,
         (DATE_TRUNC('week', e.event_date)::date - c.cohort_week::date) / 7 AS week_n,
         ${distinct ? "COUNT(DISTINCT e.user_id)" : "COUNT(*)"} AS active
  FROM c JOIN events e USING (user_id)
  GROUP BY 1, 2
)
SELECT a.cohort_week, a.week_n,
       ROUND(100.0 * a.active / s.size, 1) AS retention_pct
FROM a
JOIN (SELECT cohort_week, COUNT(*) AS size
      FROM c GROUP BY 1) s USING (cohort_week);`;
  const sqlDay = `SELECT DATE_TRUNC('week', u.signup_date) AS cohort_week,
       COUNT(DISTINCT u.user_id) AS eligible,
       COUNT(DISTINCT e.user_id) AS retained,
       ROUND(100.0 * COUNT(DISTINCT e.user_id)
             / COUNT(DISTINCT u.user_id), 1) AS d_${dayCols[Math.min(sel.c, dayCols.length - 1)]}_pct
FROM users u
LEFT JOIN events e
  ON  e.user_id = u.user_id
  AND e.event_date = u.signup_date + ${dayCols[Math.min(sel.c, dayCols.length - 1)]}
WHERE u.signup_date + ${dayCols[Math.min(sel.c, dayCols.length - 1)]} <= DATE '2024-02-04'
GROUP BY 1;`;
  const pctOf = (x: CellInfo) => (100 * x.num) / x.den;
  const over100 = grid.some((r) => r.some((x) => x && x.num > x.den));
  const colHead = (j: number) => (mode === "week" ? `Week ${j}` : `Day ${dayCols[j]}`);
  const SQL = mode === "week" ? sqlWeek : sqlDay;
  return (
    <Figure
      title="Who came back? (cohort retention)"
      caption={`${users.length} users sign up over five weeks and have ${nEvents} active days. Tap a square. Each row is one signup week. Later groups have fewer squares, because less time has passed for them.`}
      controls={
        <div className="flex flex-wrap items-end gap-4">
          <Segmented
            options={[
              { value: "week", label: "By week" },
              { value: "day", label: "Exactly day N" },
            ]}
            value={mode}
            onChange={(v) => {
              setMode(v);
              setSel({ r: 0, c: v === "week" ? 1 : 0 });
            }}
            label="View"
          />
          {mode === "week" && <Toggle label="COUNT(DISTINCT user_id)" checked={distinct} onChange={setDistinct} />}
        </div>
      }
    >
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-1 text-center text-[12px]">
            <thead>
              <tr>
                <th className="px-1 text-left text-[11px] font-semibold text-zinc-500">Cohort</th>
                <th className="px-1 text-[11px] font-semibold text-zinc-500">Size</th>
                {Array.from({ length: nCols }, (_, j) => (
                  <th key={j} className="min-w-[52px] px-1 text-[11px] font-semibold text-zinc-500">
                    {colHead(j)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.map((row, r) => (
                <tr key={r}>
                  <td className="whitespace-nowrap pr-2 text-left font-mono text-[11.5px] text-zinc-700">Wk of {dayLabel(r * 7)}</td>
                  <td className="font-mono text-[11.5px] text-zinc-500">{PER_COHORT}</td>
                  {row.map((x, c2) => {
                    if (!x) return <td key={c2} className="h-10 rounded-md bg-zinc-50 text-[11px] text-zinc-300">-</td>;
                    const p = pctOf(x);
                    const bg = seq(Math.min(1, p / 100));
                    const isSel = sel.r === r && sel.c === c2;
                    const bad = x.num > x.den;
                    return (
                      <td key={c2} className="p-0">
                        <button
                          type="button"
                          onClick={() => setSel({ r, c: c2 })}
                          className="h-10 w-full min-w-[52px] rounded-md font-mono text-[12px] font-semibold transition-transform hover:scale-105"
                          style={{
                            backgroundColor: bg,
                            color: textOn(bg),
                            boxShadow: isSel ? `0 0 0 2px ${bad ? C.red : "#4f46e5"}` : bad ? `0 0 0 2px ${C.red}` : undefined,
                          }}
                          title={`${x.num} of ${x.den}`}
                        >
                          {Math.round(p)}%
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SqlView code={SQL} title="Query behind the grid" />
      </div>
      <Readouts cols={3}>
        <Readout label="Selected cohort" value={`Wk of ${dayLabel(sel.r * 7)}`} sub={`${PER_COHORT} users`} />
        <Readout label={mode === "week" ? `Week ${sel.c} ${distinct ? "active users" : "events counted"}` : `Day ${dayCols[sel.c]} retained`} value={cell ? `${cell.num} / ${cell.den}` : "n/a"} sub={mode === "day" && cell ? "bottom number = users who signed up early enough" : undefined} />
        <Readout label="Retention" value={cell ? `${round(pctOf(cell), 1)}%` : "not reached yet"} color={cell && cell.num > cell.den ? C.red : undefined} />
      </Readouts>
      {over100 && (
        <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-[13px] text-rose-900">
          A share of people cannot pass 100%. COUNT(*) counts every active day, not every active user. Use COUNT(DISTINCT user_id).
        </p>
      )}
      {mode === "week" && !over100 && (
        <p className="mt-2 text-[12.5px] text-zinc-500">Week 0 is 100% because signing up counts as activity. Switch DISTINCT off: a user active on several days in one week is then counted several times.</p>
      )}
      {mode === "day" && (
        <p className="mt-2 text-[12.5px] text-zinc-500">
          Day-N asks &quot;was the user active exactly N days after signup?&quot;. Users who signed up less than N days before the data ends are left out of the bottom number. If not, new groups would look worse than they are.
        </p>
      )}
    </Figure>
  );
}

/* ====================================================================
   4. Spot the bug
   ==================================================================== */

const CUSTOMERS: Row[] = [
  { id: 1, name: "Ana" },
  { id: 2, name: "Bo" },
  { id: 3, name: "Cy" },
  { id: 4, name: "Di" },
];
const ORDERS: Row[] = [
  { id: 101, cust_id: 1, amount: 50, status: "paid" },
  { id: 102, cust_id: 1, amount: 30, status: "refunded" },
  { id: 103, cust_id: 2, amount: 20, status: "paid" },
  { id: 104, cust_id: 2, amount: 40, status: "paid" },
  { id: 105, cust_id: 3, amount: 25, status: "refunded" },
];

type BugCase = {
  key: string;
  label: string;
  goal: string;
  buggy: string;
  fixed: string;
  badLines: number[];
  goodLines: number[];
  options: string[];
  answer: number;
  explain: string;
  buggyRows: Row[];
  fixedRows: Row[];
  cols: ColSpec[];
};

function buildCases(): BugCase[] {
  const countStar: Row[] = CUSTOMERS.map((c) => ({ name: c.name, n_orders: Math.max(1, ORDERS.filter((o) => o.cust_id === c.id).length) }));
  const countCol: Row[] = CUSTOMERS.map((c) => ({ name: c.name, n_orders: ORDERS.filter((o) => o.cust_id === c.id).length }));
  const paidWhere: Row[] = CUSTOMERS.filter((c) => ORDERS.some((o) => o.cust_id === c.id && o.status === "paid")).map((c) => ({
    name: c.name,
    paid: ORDERS.filter((o) => o.cust_id === c.id && o.status === "paid").reduce((a, o) => a + (o.amount as number), 0),
  }));
  const paidOn: Row[] = CUSTOMERS.map((c) => ({
    name: c.name,
    paid: ORDERS.filter((o) => o.cust_id === c.id && o.status === "paid").reduce((a, o) => a + (o.amount as number), 0),
  }));
  const refunds = ORDERS.filter((o) => o.status === "refunded").length;
  const intDiv = Math.trunc(refunds / ORDERS.length);
  return [
    {
      key: "count",
      label: "1. Orders per customer",
      goal: "Goal: every customer with their number of orders, also those with none.",
      buggy: `SELECT c.name, COUNT(*) AS n_orders
FROM customers c
LEFT JOIN orders o ON o.cust_id = c.id
GROUP BY c.name;`,
      fixed: `SELECT c.name, COUNT(o.id) AS n_orders
FROM customers c
LEFT JOIN orders o ON o.cust_id = c.id
GROUP BY c.name;`,
      badLines: [1],
      goodLines: [1],
      options: ["The LEFT JOIN should be an INNER JOIN", "COUNT(*) counts the row filled with NULLs, so Di shows 1 order", "GROUP BY should use c.id"],
      answer: 1,
      explain: "A LEFT JOIN keeps Di with one row whose order columns are NULL. COUNT(*) counts rows, so it says 1. COUNT(o.id) counts only filled values, so it says 0.",
      buggyRows: countStar,
      fixedRows: countCol,
      cols: [{ key: "name" }, { key: "n_orders", align: "right" }],
    },
    {
      key: "where",
      label: "2. Paid revenue",
      goal: "Goal: money paid by every customer, with 0 for those who paid nothing.",
      buggy: `SELECT c.name, COALESCE(SUM(o.amount), 0) AS paid
FROM customers c
LEFT JOIN orders o ON o.cust_id = c.id
WHERE o.status = 'paid'
GROUP BY c.name;`,
      fixed: `SELECT c.name, COALESCE(SUM(o.amount), 0) AS paid
FROM customers c
LEFT JOIN orders o ON o.cust_id = c.id
                  AND o.status = 'paid'
GROUP BY c.name;`,
      badLines: [4],
      goodLines: [3, 4],
      options: ["COALESCE is not allowed around SUM", "WHERE runs after the join and drops the rows filled with NULLs, so the LEFT JOIN acts like an INNER JOIN", "o.status should be compared with LIKE"],
      answer: 1,
      explain: "Cy has only refunds and Di has no orders, so both vanish: no row of theirs says paid. To keep every customer, put the test on the orders table inside ON.",
      buggyRows: paidWhere,
      fixedRows: paidOn,
      cols: [{ key: "name" }, { key: "paid", align: "right" }],
    },
    {
      key: "intdiv",
      label: "3. Refund rate",
      goal: "Goal: the share of orders that were refunded (2 of 5 = 0.4).",
      buggy: `SELECT SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END)
       / COUNT(*) AS refund_rate
FROM orders;`,
      fixed: `SELECT SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END) * 1.0
       / COUNT(*) AS refund_rate
FROM orders;`,
      badLines: [1, 2],
      goodLines: [1],
      options: ["A whole number divided by a whole number drops the fraction in many databases, so 2 / 5 gives 0", "CASE cannot appear inside SUM", "COUNT(*) ignores refunded rows"],
      answer: 0,
      explain: "In PostgreSQL and SQL Server, 2 / 5 gives 0. Multiply by 1.0, or CAST one side to NUMERIC, before dividing. MySQL’s / already gives a decimal, so know your database.",
      buggyRows: [{ refund_rate: intDiv }],
      fixedRows: [{ refund_rate: refunds / ORDERS.length }],
      cols: [{ key: "refund_rate", align: "right" }],
    },
  ];
}

export function SpotTheBug() {
  const cases = useMemo(() => buildCases(), []);
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>([null, null, null]);
  const cs = cases[idx];
  const pick = picks[idx];
  const revealed = pick !== null;
  return (
    <Figure
      title="Spot the bug"
      caption="Each query runs without an error and its numbers look fine. Pick what is wrong, then compare the two results."
      controls={<Segmented options={cases.map((c, i) => ({ value: String(i), label: c.label }))} value={String(idx)} onChange={(v) => setIdx(Number(v))} label="Case" />}
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="grid gap-3">
          <SqlTable title="customers" cols={[{ key: "id", align: "right" }, { key: "name" }]} rows={CUSTOMERS} dense />
          <SqlTable title="orders" cols={[{ key: "id", align: "right" }, { key: "cust_id", align: "right" }, { key: "amount", align: "right" }, { key: "status" }]} rows={ORDERS} dense />
        </div>
        <div className="grid gap-3">
          <p className="text-[13px] text-zinc-600">{cs.goal}</p>
          <SqlView code={cs.buggy} bad={revealed ? cs.badLines : []} title="The query" />
          <div className="grid gap-1.5">
            {cs.options.map((o, i) => {
              const chosen = pick === i;
              const right = i === cs.answer;
              const cls = !revealed
                ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/50"
                : right
                  ? "border-emerald-400 bg-emerald-50"
                  : chosen
                    ? "border-rose-400 bg-rose-50"
                    : "border-zinc-200 bg-white opacity-60";
              return (
                <button
                  key={i}
                  type="button"
                  disabled={revealed}
                  onClick={() => setPicks((p) => p.map((v, k) => (k === idx ? i : v)))}
                  className={`rounded-lg border px-3 py-2 text-left text-[13px] text-zinc-800 transition-colors ${cls}`}
                >
                  {o}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {revealed && (
        <>
          <Narration>
            <b>{pick === cs.answer ? "Correct. " : "Not quite. "}</b>
            {cs.explain}
          </Narration>
          <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_1fr_1fr]">
            <SqlTable title="buggy result" cols={cs.cols} rows={cs.buggyRows} accent={C.red} dense />
            <SqlTable title="fixed result" cols={cs.cols} rows={cs.fixedRows} accent={C.green} dense />
            <SqlView code={cs.fixed} good={cs.goodLines} title="Fixed query" />
          </div>
        </>
      )}
    </Figure>
  );
}
