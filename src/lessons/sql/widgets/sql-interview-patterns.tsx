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
    fine: `Ties matter: DENSE_RANK gives Bo and Cy the same rank, so "2nd highest" in Eng is 140, not 120. ROW_NUMBER would silently pick one of them; RANK would skip rank 2 entirely. ${
      missing.length ? `Departments with fewer than ${n} distinct salaries (${missing.join(", ")}) return no row. Say so, or LEFT JOIN from a dept table to get NULL.` : ""
    }`,
    steps: [
      { title: "Start from the base table", note: "Nine employees; note the ties in Eng (140, 140) and Sales (90, 90).", sqlLines: [4], tableTitle: "employees", cols: base, rows: EMPLOYEES },
      {
        title: "Rank within each department",
        note: "DENSE_RANK restarts per PARTITION BY dept and orders by salary DESC. Tied salaries share a rank and the next rank is not skipped.",
        sqlLines: [2, 3],
        tableTitle: "ranked",
        cols: [...base, { key: "dr", fresh: true, align: "right" }],
        rows: ranked,
      },
      {
        title: `Keep only dr = ${n}`,
        note: `A window function cannot be used in WHERE, which is why the rank lives in a CTE and the filter sits outside. ${hits.length} row${hits.length === 1 ? "" : "s"} survive.`,
        sqlLines: [8],
        tableTitle: "ranked",
        cols: [...base, { key: "dr", fresh: true, align: "right" }],
        rows: ranked,
        state: (r) => (r.dr === n ? "hit" : "out"),
      },
      {
        title: "SELECT DISTINCT dept, salary",
        note: `Ties produce several rows per department; DISTINCT collapses them to one salary per dept. ${missing.length ? `${missing.join(", ")} vanish: not enough distinct salaries.` : "Every department has an answer."}`,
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
    fine: "Two NULL traps: the first month has no LAG row, and a previous month of 0 would divide by zero, so NULLIF(prev, 0) turns it into NULL instead of an error. Also check that no month is missing: LAG looks at the previous row, not the previous calendar month.",
    steps: [
      {
        title: "Aggregate to the grain you need",
        note: "Window functions run after GROUP BY, so first collapse nine sales rows to one row per month.",
        sqlLines: [2],
        tableTitle: "m",
        cols: c1,
        rows: m,
      },
      {
        title: "Fetch last month with LAG",
        note: "LAG(rev) over the month order copies the previous row's value into this row. The first row has nothing before it, so prev is NULL.",
        sqlLines: [4],
        tableTitle: "x",
        cols: [...c1, { key: "prev", align: "right", fresh: true }],
        rows: x,
      },
      {
        title: "Compute the growth percentage",
        note: "(rev - prev) / prev, scaled to a percent. June is 0, so July's denominator is NULLIF(0, 0) = NULL, giving NULL rather than a division error.",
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
    fine: `The filter uses the running total BEFORE this row (running - revenue), so the product that crosses ${thr}% is still included. Using running <= ${f} * total would drop it. With ties in revenue, ORDER BY alone defaults to a RANGE frame and tied rows get the same running total, so spell out ROWS and add a tiebreaker column.`,
    steps: [
      { title: "Start from per-product revenue", note: `Six products, total revenue ${total}.`, sqlLines: [6], tableTitle: "products", cols: c1, rows: PRODUCTS },
      {
        title: "Running total and grand total",
        note: "SUM() OVER (ORDER BY revenue DESC ROWS UNBOUNDED PRECEDING) accumulates from the biggest product down. SUM() OVER () with an empty window is the grand total on every row.",
        sqlLines: [2, 3, 4, 5],
        tableTitle: "t",
        cols: [...c1, { key: "running", align: "right", fresh: true }, { key: "total", align: "right", fresh: true }],
        rows: t,
      },
      {
        title: "Turn it into a cumulative percent",
        note: "running / total x 100. The 100.0 literal forces decimal arithmetic.",
        sqlLines: [8, 9],
        tableTitle: "t",
        cols: [...c1, { key: "running", align: "right" }, { key: "cum_pct", align: "right", fresh: true }],
        rows: withPct,
      },
      {
        title: `Keep products that make up the first ${thr}%`,
        note: `A product stays if the revenue before it is still under ${thr}% of the total. ${fin.length} of 6 products drive ${thr}%+ of revenue.`,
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
    fine: "rn > 1 gives you exactly the rows to delete or investigate while keeping the first one of each group. GROUP BY ... HAVING COUNT(*) > 1 only tells you which keys repeat; ROW_NUMBER tells you which rows. NULL emails form one partition, so the second NULL looks like a duplicate unless you exclude it. LOWER() makes the match case-insensitive.",
    steps: [
      { title: "Start from the base table", note: "Eight users. Some emails differ only by case, and two are NULL.", sqlLines: [4], tableTitle: "users", cols: c1, rows: USERS },
      {
        title: "Number rows inside each email group",
        note: "PARTITION BY LOWER(email) puts a@x.com, A@x.com and a@x.com together; ORDER BY id decides who is number 1 (the keeper). NULLs all land in a single partition.",
        sqlLines: [2, 3],
        tableTitle: "t",
        cols: [...c1, { key: "rn", align: "right", fresh: true }],
        rows: t,
      },
      {
        title: "Filter rn > 1 AND email IS NOT NULL",
        note: "Green rows are real duplicates. The amber row is id 8: it is rn = 2 in the NULL partition, but two unknown emails are not known to be equal, so we exclude it.",
        sqlLines: [6],
        tableTitle: "t",
        cols: [...c1, { key: "rn", align: "right" }],
        rows: t,
        state: (r) => (keep(r) ? "hit" : (r.rn as number) > 1 ? "unk" : "out"),
      },
      { title: "Final answer", note: "Ids 3, 5 and 6 are the extra copies, safe to delete while ids 1, 2 and 4 stay.", sqlLines: [5, 6], tableTitle: "result", cols: c1, rows: t.filter(keep).map((r) => ({ id: r.id, email: r.email })) },
    ],
  };
}

type PatKey = "nth" | "mom" | "pareto" | "dupes";
const PAT_OPTIONS: { value: PatKey; label: string }[] = [
  { value: "nth", label: "Nth highest per group" },
  { value: "mom", label: "MoM growth (LAG)" },
  { value: "pareto", label: "Cumulative % / Pareto" },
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
      {st.atEnd && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900">Edge cases: {pat.fine}</p>}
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
      title="Pattern gallery: step through the CTEs"
      caption="Pick a classic question, then press Next to watch each intermediate table appear. The highlighted query lines are the ones that produced the table on the right."
      controls={
        <div className="flex flex-wrap items-end gap-4">
          <Segmented options={PAT_OPTIONS} value={key} onChange={setKey} label="Question" />
          {key === "nth" && (
            <Segmented
              options={[1, 2, 3].map((v) => ({ value: String(v), label: `N = ${v}` }))}
              value={String(n)}
              onChange={(v) => setN(Number(v))}
              label="Which rank"
            />
          )}
          {key === "pareto" && (
            <Segmented
              options={[50, 80, 90].map((v) => ({ value: String(v), label: `${v}%` }))}
              value={String(thr)}
              onChange={(v) => setThr(Number(v))}
              label="Threshold"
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
      title="Gaps and islands: date minus ROW_NUMBER"
      caption="Consecutive dates grow by 1 and so does ROW_NUMBER, so their difference stays constant inside a streak and jumps at every gap. The constant is the island id."
      controls={
        <div className="flex flex-wrap items-end gap-4">
          <Segmented options={Object.keys(LOGINS).map((u) => ({ value: u, label: u }))} value={user} onChange={setUser} label="User" />
          <Toggle label="DISTINCT the dates first" checked={dedupe} onChange={setDedupe} />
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
          Day numbers (day 0 = {dayLabel(0)}). {showGrp ? "Small number = date - rn. Same color = same island." : "Filled cells are logins."}
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_1fr]">
        <SqlView code={sql} active={active} dimOthers title="The query" />
        <div className="grid gap-3">
          <SqlTable
            title={showAgg ? "g (rows tinted by island)" : "d"}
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
        {st.i === 0 && "The raw login dates for this user, as they sit in the table. Gaps are easy to see here but impossible to group on directly."}
        {st.i === 1 && "ROW_NUMBER numbers the dates 1, 2, 3 ... in order. Inside a streak both date and rn rise by exactly 1 per row."}
        {st.i === 2 && "date - rn is constant inside a streak and increases whenever a day is skipped. That value is a free GROUP BY key, no self-join needed."}
        {st.i === 3 && `GROUP BY the key, then MIN/MAX/COUNT give each streak. Longest streak: ${longest} ${longest === 1 ? "row" : "rows"} (highlighted).`}
      </Narration>
      <StepControls stepper={st} />
      <Readouts cols={3}>
        <Readout label="Islands found" value={String(islands.length)} />
        <Readout label="Longest streak" value={`${longest} rows`} color={!dedupe && hasDup ? C.red : undefined} />
        <Readout label="Distinct days" value={String(new Set(raw).size)} sub={hasDup ? "this user has a duplicate login" : "no duplicates"} />
      </Readouts>
      {!dedupe && hasDup && (
        <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-[13px] text-rose-900">
          Bug: two logins on the same day get different row numbers, so date - rn shifts, the streak splits and COUNT(*) counts the duplicate. Always de-duplicate to one row per user per day (DISTINCT or GROUP BY) before the trick.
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
      title="Cohort retention heatmap"
      caption={`${users.length} users sign up across five calendar weeks and generate ${nEvents} activity days. Click a cell to inspect it. Rows are signup cohorts; the staircase is right-censoring: a later cohort has had less time to be observed.`}
      controls={
        <div className="flex flex-wrap items-end gap-4">
          <Segmented
            options={[
              { value: "week", label: "Weekly cohort x week N" },
              { value: "day", label: "Classic Day-N retention" },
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
        <Readout label={mode === "week" ? `Week ${sel.c} ${distinct ? "active users" : "events counted"}` : `Day ${dayCols[sel.c]} retained`} value={cell ? `${cell.num} / ${cell.den}` : "n/a"} sub={mode === "day" && cell ? "denominator = users old enough to observe" : undefined} />
        <Readout label="Retention" value={cell ? `${round(pctOf(cell), 1)}%` : "not observable yet"} color={cell && cell.num > cell.den ? C.red : undefined} />
      </Readouts>
      {over100 && (
        <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-[13px] text-rose-900">
          Retention above 100% is impossible. COUNT(*) counts every active day, not every active user. Use COUNT(DISTINCT user_id).
        </p>
      )}
      {mode === "week" && !over100 && (
        <p className="mt-2 text-[12.5px] text-zinc-500">Week 0 is 100% because signing up counts as activity. Try the toggle: without DISTINCT, users who return on several days in the same week are counted several times.</p>
      )}
      {mode === "day" && (
        <p className="mt-2 text-[12.5px] text-zinc-500">
          Day-N asks &quot;was the user active exactly N days after signup?&quot;. Users who signed up less than N days before the data ends are left out of the denominator, otherwise recent cohorts look artificially bad.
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
      goal: "Goal: every customer with their number of orders, including customers with none.",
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
      options: ["The LEFT JOIN should be an INNER JOIN", "COUNT(*) counts the NULL-padded row, so Di shows 1 order", "GROUP BY should use c.id"],
      answer: 1,
      explain: "A LEFT JOIN keeps Di with one all-NULL order row. COUNT(*) counts rows, so it reports 1. COUNT(o.id) counts non-NULL values, so it correctly reports 0.",
      buggyRows: countStar,
      fixedRows: countCol,
      cols: [{ key: "name" }, { key: "n_orders", align: "right" }],
    },
    {
      key: "where",
      label: "2. Paid revenue",
      goal: "Goal: paid revenue for every customer, showing 0 for those with no paid orders.",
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
      options: ["COALESCE is not allowed around SUM", "WHERE runs after the join and throws away the NULL-padded rows, silently turning the LEFT JOIN into an INNER JOIN", "o.status should be compared with LIKE"],
      answer: 1,
      explain: "o.status = 'paid' is never true for a NULL-padded row, so Cy (only refunds) and Di (no orders) disappear. A condition on the right-hand table belongs in ON when you want to keep unmatched left rows.",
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
      options: ["Integer divided by integer truncates in most engines (Postgres, SQL Server, MySQL's DIV semantics differ), so 2 / 5 returns 0", "CASE cannot appear inside SUM", "COUNT(*) ignores refunded rows"],
      answer: 0,
      explain: "In PostgreSQL and SQL Server, 2 / 5 is integer division and returns 0. Multiply by 1.0 or CAST one side to NUMERIC before dividing. (MySQL's / already returns a decimal; know your dialect.)",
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
      caption="Each query runs without an error and returns plausible numbers. Pick what is wrong, then compare the buggy result with the corrected one."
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
