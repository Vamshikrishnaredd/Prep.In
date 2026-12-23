"use client";

import { useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Segmented, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { cmp3, or3, not3 } from "./_engine";
import { SqlTable, TruthBadge, TableFrame, type ColSpec, type Row, type TV } from "./_shared";

// ------------------------------------------------------------------
// Shared data
// ------------------------------------------------------------------

type Emp = { id: number; name: string; dept: string; salary: number; mgr: number | null };

const EMP: Emp[] = [
  { id: 1, name: "Ava", dept: "Exec", salary: 200, mgr: null },
  { id: 2, name: "Ben", dept: "Eng", salary: 150, mgr: 1 },
  { id: 3, name: "Cleo", dept: "Eng", salary: 120, mgr: 2 },
  { id: 4, name: "Dev", dept: "Eng", salary: 110, mgr: 2 },
  { id: 5, name: "Eli", dept: "Sales", salary: 100, mgr: 1 },
  { id: 6, name: "Fay", dept: "Sales", salary: 80, mgr: 5 },
  { id: 7, name: "Gus", dept: "Sales", salary: 70, mgr: 5 },
  { id: 8, name: "Hana", dept: "Ops", salary: 90, mgr: 1 },
  { id: 9, name: "Ivan", dept: "Ops", salary: 60, mgr: 8 },
  { id: 10, name: "Jo", dept: "Eng", salary: 95, mgr: 3 },
];

const avgOf = (xs: Emp[]) => xs.reduce((s, e) => s + e.salary, 0) / xs.length;

const mono = "rounded-lg bg-zinc-900 px-3 py-2 font-mono text-[12px] leading-5 text-zinc-100";

function Sql({ lines, hot }: { lines: string[]; hot?: (i: number) => boolean }) {
  return (
    <pre className={`${mono} overflow-x-auto whitespace-pre max-sm:whitespace-pre-wrap max-sm:text-[11.5px]`}>
      {lines.map((l, i) => (
        <div
          key={i}
          className="transition-colors duration-300"
          style={{
            backgroundColor: hot?.(i) ? "rgba(99,102,241,0.38)" : "transparent",
            opacity: hot && !hot(i) ? 0.55 : 1,
            margin: "0 -12px",
            padding: "0 12px",
          }}
        >
          {l || " "}
        </div>
      ))}
    </pre>
  );
}

// ------------------------------------------------------------------
// 1. Scalar vs correlated
// ------------------------------------------------------------------

export function CorrelatedStepper() {
  const [mode, setMode] = useState<"scalar" | "corr">("corr");
  const st = useStepper(EMP.length, { interval: 1100 });
  const i = st.i;
  const cur = EMP[i];

  const innerFor = (e: Emp) => (mode === "scalar" ? avgOf(EMP) : avgOf(EMP.filter((x) => x.dept === e.dept)));
  const rows: Row[] = EMP.map((e, idx) => {
    const done = idx <= i;
    const inner = innerFor(e);
    return { id: e.id, name: e.name, dept: e.dept, salary: e.salary, inner: done ? inner : null, ok: done ? e.salary > inner : null, done };
  });
  const kept = rows.filter((r) => r.done && r.ok === true).length;
  const innerRows: Emp[] = mode === "scalar" ? EMP : EMP.filter((x) => x.dept === cur.dept);
  const innerAvg = innerFor(cur);

  const cols: ColSpec[] = [
    { key: "id", label: "id", align: "right" },
    { key: "name" },
    { key: "dept" },
    { key: "salary", align: "right" },
    { key: "inner", label: mode === "scalar" ? "inner AVG" : "inner AVG(dept)", align: "right", fresh: true, render: (v) => (v === null ? <span className="text-zinc-300">·</span> : fmt(v as number, 2)) },
    {
      key: "ok",
      label: "salary > avg",
      align: "center",
      render: (v, r) => (r.done ? <TruthBadge v={v as TV} size="sm" /> : <span className="text-zinc-300">·</span>),
    },
  ];

  const sql =
    mode === "scalar"
      ? ["SELECT name, dept, salary", "FROM employees", "WHERE salary > (SELECT AVG(salary) FROM employees);"]
      : ["SELECT name, dept, salary", "FROM employees e", "WHERE salary > (SELECT AVG(salary) FROM employees", "                 WHERE dept = e.dept);"];

  return (
    <Figure
      title="Scalar vs correlated: how often does the inner query run?"
      caption="Step through the outer table. In the correlated version the inner query is parameterised by the current outer row, so it is re-evaluated for every row."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Subquery"
            options={[
              { value: "scalar", label: "Scalar (uncorrelated)" },
              { value: "corr", label: "Correlated" },
            ]}
            value={mode}
            onChange={(v) => {
              setMode(v as "scalar" | "corr");
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <Sql lines={sql} hot={(l) => (mode === "scalar" ? l === 2 : l >= 2)} />
      <Readouts cols={3}>
        <Readout label="Inner query runs" value={mode === "scalar" ? "1" : String(i + 1)} color={mode === "scalar" ? C.green : C.orange} sub={mode === "scalar" ? "once, then reused" : `so far (of ${EMP.length})`} />
        <Readout label="Current parameter" value={mode === "scalar" ? "none" : `e.dept = '${cur.dept}'`} color={C.violet} />
        <Readout label="Rows kept so far" value={String(kept)} color={C.blue} />
      </Readouts>
      <div className="grid gap-3 md:grid-cols-2">
        <SqlTable
          cols={cols}
          rows={rows}
          title="outer: employees e"
          dense
          state={(r, idx) => (idx === i ? "focus" : r.done ? (r.ok ? "keep" : "out") : "dim")}
        />
        <SqlTable
          cols={[
            { key: "name" },
            { key: "dept" },
            { key: "salary", align: "right" },
          ]}
          rows={innerRows.map((e) => ({ name: e.name, dept: e.dept, salary: e.salary }))}
          title={mode === "scalar" ? "inner: all employees" : `inner: WHERE dept = '${cur.dept}'`}
          badge={`AVG = ${fmt(innerAvg, 2)}`}
          accent={C.orange}
          dense
          state={(r) => (r.name === cur.name ? "focus" : "keep")}
        />
      </div>
      <Narration>
        {mode === "scalar" ? (
          <>
            The inner query does not mention the outer row, so the database computes AVG(salary) = <b>{fmt(innerAvg, 2)}</b> once and compares every row to that single number.{" "}
            <b>{cur.name}</b> earns {cur.salary}: {cur.salary} {">"} {fmt(innerAvg, 2)} is <b>{String(cur.salary > innerAvg).toUpperCase()}</b>.
          </>
        ) : (
          <>
            For outer row <b>{cur.name}</b> (dept <b>{cur.dept}</b>) the inner query re-runs with dept = &apos;{cur.dept}&apos;, averaging {innerRows.length} row{innerRows.length === 1 ? "" : "s"} to{" "}
            <b>{fmt(innerAvg, 2)}</b>. {cur.salary} {">"} {fmt(innerAvg, 2)} is <b>{String(cur.salary > innerAvg).toUpperCase()}</b>
            {innerRows.length === 1 ? ". A department of one can never beat its own average." : "."}
          </>
        )}
      </Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. IN vs EXISTS vs JOIN, and the NOT IN + NULL trap
// ------------------------------------------------------------------

type Cust = { id: number; name: string };
const CUSTS: Cust[] = [
  { id: 1, name: "Acme" },
  { id: 2, name: "Bolt" },
  { id: 3, name: "Cirrus" },
  { id: 4, name: "Delta" },
  { id: 5, name: "Echo" },
];
type Ord = { id: number; cid: number | null; amount: number };
const ORDERS: Ord[] = [
  { id: 101, cid: 1, amount: 120 },
  { id: 102, cid: 1, amount: 80 },
  { id: 103, cid: 2, amount: 200 },
  { id: 104, cid: 4, amount: 45 },
];
const GUEST: Ord = { id: 105, cid: null, amount: 50 };

type Method = "in" | "exists" | "join";
type Question = "has" | "none";

export function InExistsJoin() {
  const [method, setMethod] = useState<Method>("in");
  const [question, setQuestion] = useState<Question>("none");
  const [withNull, setWithNull] = useState(false);
  const [sel, setSel] = useState(2);

  const orders = withNull ? [...ORDERS, GUEST] : ORDERS;
  const none = question === "none";

  // truth value of the WHERE predicate per customer
  const evals = CUSTS.map((c) => {
    const matches = orders.filter((o) => o.cid === c.id);
    let t: TV;
    if (method === "in") {
      const inV = orders.reduce<TV>((acc, o) => or3(acc, cmp3(c.id, "=", o.cid)), false);
      t = none ? not3(inV) : inV;
    } else if (method === "exists") {
      t = none ? matches.length === 0 : matches.length > 0;
    } else {
      t = none ? matches.length === 0 : matches.length > 0;
    }
    return { c, matches, t };
  });

  const kept = evals.filter((e) => e.t === true);
  const resultRows: Row[] =
    method === "join" && !none
      ? kept.flatMap((e) => e.matches.map((o) => ({ name: e.c.name, order_id: o.id, amount: o.amount })))
      : kept.map((e) => ({ name: e.c.name }));

  const sqlMap: Record<Method, Record<Question, string[]>> = {
    in: {
      has: ["SELECT name FROM customers", "WHERE id IN (SELECT customer_id FROM orders);"],
      none: ["SELECT name FROM customers", "WHERE id NOT IN (SELECT customer_id FROM orders);"],
    },
    exists: {
      has: ["SELECT name FROM customers c", "WHERE EXISTS (SELECT 1 FROM orders o", "              WHERE o.customer_id = c.id);"],
      none: ["SELECT name FROM customers c", "WHERE NOT EXISTS (SELECT 1 FROM orders o", "                  WHERE o.customer_id = c.id);"],
    },
    join: {
      has: ["SELECT c.name, o.id AS order_id, o.amount", "FROM customers c", "JOIN orders o ON o.customer_id = c.id;"],
      none: ["SELECT c.name", "FROM customers c", "LEFT JOIN orders o ON o.customer_id = c.id", "WHERE o.id IS NULL;"],
    },
  };

  const listText = orders.map((o) => (o.cid === null ? "NULL" : String(o.cid))).join(", ");
  const s = evals[sel];

  const cols: ColSpec[] = [
    { key: "id", align: "right" },
    { key: "name" },
    method === "join"
      ? { key: "n", label: "matching orders", align: "right", fresh: true }
      : { key: "t", label: method === "in" ? (none ? "id NOT IN (…)" : "id IN (…)") : none ? "NOT EXISTS" : "EXISTS", align: "center", fresh: true, render: (v) => <TruthBadge v={v as TV} size="sm" /> },
  ];
  const tableRows: Row[] = evals.map((e) => ({ id: e.c.id, name: e.c.name, n: e.matches.length, t: e.t }));

  let why: ReactNode;
  if (method === "in") {
    const parts = orders.map((o) => cmp3(s.c.id, "=", o.cid));
    const inV = orders.reduce<TV>((acc, o) => or3(acc, cmp3(s.c.id, "=", o.cid)), false);
    why = (
      <>
        <b>{s.c.name}</b> (id {s.c.id}) is compared to each value in ({listText}): {parts.map((p) => (p === true ? "T" : p === false ? "F" : "?")).join(" ")}. OR-ing those gives{" "}
        <b>{inV === null ? "UNKNOWN" : String(inV).toUpperCase()}</b> for IN
        {none ? (
          <>
            , and NOT of that is <b>{s.t === null ? "UNKNOWN" : String(s.t).toUpperCase()}</b>. WHERE only keeps TRUE.
          </>
        ) : (
          "."
        )}
        {none && inV === null && " A single NULL turns every would-be FALSE into UNKNOWN, so the row is dropped."}
      </>
    );
  } else if (method === "exists") {
    why = (
      <>
        EXISTS looks for any order with customer_id = {s.c.id}: found <b>{s.matches.length}</b>. EXISTS only ever returns TRUE or FALSE, and the NULL order never satisfies the equality, so it is simply ignored.
      </>
    );
  } else {
    why = (
      <>
        <b>{s.c.name}</b> matches <b>{s.matches.length}</b> order{s.matches.length === 1 ? "" : "s"}.{" "}
        {none ? "LEFT JOIN keeps a NULL-padded row when there is no match; the filter o.id IS NULL keeps just those." : s.matches.length > 1 ? "A JOIN emits one output row per match, so this customer is duplicated (add DISTINCT or use EXISTS)." : "One match, one row."}
      </>
    );
  }

  const trap = method === "in" && none && withNull && kept.length === 0;

  return (
    <Figure
      title="IN vs EXISTS vs JOIN: the same question three ways"
      caption="Toggle the NULL guest order into orders.customer_id and watch NOT IN collapse to zero rows while NOT EXISTS and the anti-join do not care. Click a customer to see its evaluation."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Question" options={[{ value: "has", label: "Customers with orders" }, { value: "none", label: "Customers with no orders" }]} value={question} onChange={(v) => setQuestion(v as Question)} />
          <Segmented label="Written as" options={[{ value: "in", label: "IN" }, { value: "exists", label: "EXISTS" }, { value: "join", label: "JOIN" }]} value={method} onChange={(v) => setMethod(v as Method)} />
          <Toggle label="Add order with customer_id = NULL" checked={withNull} onChange={setWithNull} />
        </div>
      }
    >
      <Sql lines={sqlMap[method][question]} />
      <div className="grid gap-3 md:grid-cols-2">
        <SqlTable
          cols={cols}
          rows={tableRows}
          title="customers"
          dense
          onRowClick={setSel}
          state={(r, idx) => (idx === sel && r.t === true ? "focus" : r.t === true ? "keep" : r.t === false ? "out" : "unk")}
        />
        <SqlTable
          cols={[{ key: "id", align: "right" }, { key: "customer_id", align: "right" }, { key: "amount", align: "right" }]}
          rows={orders.map((o) => ({ id: o.id, customer_id: o.cid, amount: o.amount }))}
          title="orders"
          dense
          accent={C.orange}
          state={(r) => (r.customer_id === null ? "unk" : "keep")}
        />
      </div>
      <TableFrame title="result" badge={`${resultRows.length} row${resultRows.length === 1 ? "" : "s"}`} accent={trap ? C.red : C.green}>
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 font-mono text-[12.5px]">
          {resultRows.length === 0 ? (
            <span className="font-sans italic text-zinc-400">(0 rows){trap ? " - the NULL poisoned NOT IN" : ""}</span>
          ) : (
            resultRows.map((r, k) => (
              <span key={k} className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-800 ring-1 ring-emerald-200">
                {r.name}
                {r.order_id !== undefined && <span className="text-emerald-600"> #{r.order_id}</span>}
              </span>
            ))
          )}
        </div>
      </TableFrame>
      <Narration>{why}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. CTE pipeline
// ------------------------------------------------------------------

const CTE_SQL = [
  "WITH dept_avg AS (",
  "  SELECT dept, AVG(salary) AS avg_sal",
  "  FROM employees GROUP BY dept",
  "),",
  "above_avg AS (",
  "  SELECT e.name, e.dept, e.salary, d.avg_sal",
  "  FROM employees e JOIN dept_avg d ON d.dept = e.dept",
  "  WHERE e.salary > d.avg_sal",
  ")",
  "SELECT dept, COUNT(*) AS n_above, MAX(salary) AS top_pay",
  "FROM above_avg GROUP BY dept ORDER BY n_above DESC, dept;",
];
const CTE_STEP_OF_LINE = [1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3];
const CTE_NAMES = ["employees", "dept_avg", "above_avg", "final result"];

export function CtePipeline() {
  const st = useStepper(4, { interval: 1800 });
  const s = st.i;

  const depts = Array.from(new Set(EMP.map((e) => e.dept)));
  const deptAvg: Row[] = depts.map((d) => ({ dept: d, avg_sal: avgOf(EMP.filter((e) => e.dept === d)) }));
  const avgMap = new Map(deptAvg.map((r) => [r.dept as string, r.avg_sal as number]));
  const above: Row[] = EMP.filter((e) => e.salary > (avgMap.get(e.dept) ?? Infinity)).map((e) => ({ name: e.name, dept: e.dept, salary: e.salary, avg_sal: avgMap.get(e.dept) ?? null }));
  const finalRows: Row[] = depts
    .map((d) => {
      const g = above.filter((r) => r.dept === d);
      return { dept: d, n_above: g.length, top_pay: g.length ? Math.max(...g.map((r) => r.salary as number)) : null };
    })
    .filter((r) => (r.n_above as number) > 0)
    .sort((a, b) => (b.n_above as number) - (a.n_above as number) || String(a.dept).localeCompare(String(b.dept)));

  const accents = [C.muted, C.blue, C.orange, C.green];
  const empRows: Row[] = EMP.map((e) => ({ id: e.id, name: e.name, dept: e.dept, salary: e.salary }));

  const frame = (k: number, node: ReactNode) => (
    <div key={k} className={`transition-opacity duration-300 ${k > s ? "hidden" : k < s ? "opacity-45" : "opacity-100"}`}>
      {node}
    </div>
  );

  const narr = [
    "Start from the raw employees table. A CTE is just a name for a query result, defined before the main query.",
    "dept_avg is evaluated first: one row per department with its average salary. Nothing outside the CTE chain can see it.",
    "above_avg reads dept_avg like a table, joins it back to employees and keeps people above their department's average. Note: no correlated subquery needed.",
    "The final SELECT reads above_avg only. Each stage is small enough to debug on its own: change the last line to SELECT * FROM above_avg to inspect it.",
  ];

  return (
    <Figure
      title="A WITH query as a pipeline of named tables"
      caption="Click a stage (or press play) and the matching lines of the query light up. Earlier stages stay on screen, dimmed, as the inputs of later ones."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CTE_NAMES.map((n, k) => (
              <button
                key={n}
                type="button"
                onClick={() => st.set(k)}
                className="rounded-full px-3 py-1 font-mono text-[12px] font-semibold ring-1 transition-colors"
                style={{
                  backgroundColor: k === s ? accents[k] : "#ffffff",
                  color: k === s ? "#ffffff" : "#52525b",
                  borderColor: accents[k],
                  boxShadow: `inset 0 0 0 1px ${k === s ? accents[k] : "#e4e4e7"}`,
                }}
              >
                {k}. {n}
              </button>
            ))}
          </div>
          <StepControls stepper={st} />
        </div>
      }
    >
      <Sql lines={CTE_SQL} hot={s === 0 ? undefined : (l) => CTE_STEP_OF_LINE[l] === s} />
      <div className="grid gap-3 md:grid-cols-2">
        {frame(0, <SqlTable cols={[{ key: "id", align: "right" }, { key: "name" }, { key: "dept" }, { key: "salary", align: "right" }]} rows={empRows} title="employees" dense accent={accents[0]} />)}
        {frame(1, <SqlTable cols={[{ key: "dept" }, { key: "avg_sal", align: "right", fresh: true }]} rows={deptAvg} title="WITH dept_avg" dense accent={accents[1]} />)}
        {frame(2, <SqlTable cols={[{ key: "name" }, { key: "dept" }, { key: "salary", align: "right" }, { key: "avg_sal", align: "right", fresh: true }]} rows={above} title="WITH above_avg" dense accent={accents[2]} />)}
        {frame(3, <SqlTable cols={[{ key: "dept" }, { key: "n_above", align: "right", fresh: true }, { key: "top_pay", align: "right", fresh: true }]} rows={finalRows} title="final SELECT" dense accent={accents[3]} />)}
      </div>
      <Narration>{narr[s]}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Recursive CTE
// ------------------------------------------------------------------

const MAX_DEPTH = 7;

type OrgStep = { iter: number; fresh: Row[]; all: Row[]; input: Row[]; end: "empty" | "cap" | null };

function buildOrg(startId: number, cycle: boolean): OrgStep[] {
  const emps = EMP.map((e) => (cycle && e.id === 1 ? { ...e, mgr: 10 } : e));
  const toRow = (e: Emp, lvl: number): Row => ({ id: e.id, name: e.name, mgr: e.mgr, lvl });
  const steps: OrgStep[] = [];
  let fresh: Row[] = emps.filter((e) => e.id === startId).map((e) => toRow(e, 0));
  let all: Row[] = [...fresh];
  steps.push({ iter: 0, fresh, all, input: [], end: null });
  for (let it = 1; ; it++) {
    const input = fresh;
    const ids = new Set(input.map((r) => r.id as number));
    fresh = emps.filter((e) => e.mgr !== null && ids.has(e.mgr)).map((e) => toRow(e, it));
    if (fresh.length === 0) {
      steps.push({ iter: it, fresh, all, input, end: "empty" });
      break;
    }
    all = [...all, ...fresh];
    if (it >= MAX_DEPTH) {
      steps.push({ iter: it, fresh, all, input, end: "cap" });
      break;
    }
    steps.push({ iter: it, fresh, all, input, end: null });
  }
  return steps;
}

const REC_SQL = [
  "WITH RECURSIVE org AS (",
  "  SELECT id, name, mgr, 0 AS lvl        -- anchor",
  "  FROM employees WHERE id = :start",
  "  UNION ALL",
  "  SELECT e.id, e.name, e.mgr, o.lvl + 1  -- recursive step",
  "  FROM employees e JOIN org o ON e.mgr = o.id",
  ")",
  "SELECT * FROM org ORDER BY lvl, id;",
];

function OrgRun({ startId, cycle }: { startId: number; cycle: boolean }) {
  const steps = buildOrg(startId, cycle);
  const st = useStepper(steps.length, { interval: 1500 });
  const cur = steps[st.i];
  const startName = EMP.find((e) => e.id === startId)?.name ?? "";
  const cols: ColSpec[] = [
    { key: "id", align: "right" },
    { key: "name", render: (v, r) => <span style={{ paddingLeft: (r.lvl as number) * 14 }}>{(r.lvl as number) > 0 ? "└ " : ""}{v}</span> },
    { key: "mgr", align: "right" },
    { key: "lvl", align: "right", fresh: true },
  ];
  const isNew = (r: Row) => cur.fresh.some((f) => f.id === r.id && f.lvl === r.lvl);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <StepControls stepper={st} />
      </div>
      <Sql lines={REC_SQL.map((l) => l.replace(":start", String(startId)))} hot={(l) => (cur.iter === 0 ? l >= 1 && l <= 2 : l >= 3 && l <= 5)} />
      <Readouts cols={3}>
        <Readout label="Iteration" value={cur.iter === 0 ? "anchor" : String(cur.iter)} color={C.violet} />
        <Readout label="New rows this round" value={String(cur.fresh.length)} color={cur.fresh.length ? C.green : C.red} />
        <Readout label="org so far" value={String(cur.all.length)} color={C.blue} />
      </Readouts>
      <div className="grid gap-3 md:grid-cols-2">
        <SqlTable
          cols={[{ key: "id", align: "right" }, { key: "name" }, { key: "lvl", align: "right" }]}
          rows={cur.input}
          title="working table (previous round)"
          empty={cur.iter === 0 ? "(nothing yet: anchor runs first)" : "(0 rows)"}
          accent={C.orange}
          dense
        />
        <SqlTable cols={cols} rows={cur.all} title="org (accumulated result)" accent={C.green} dense state={(r) => (isNew(r) ? "new" : "keep")} />
      </div>
      <Narration>
        {cur.iter === 0 ? (
          <>The anchor member runs once: <b>{startName}</b> enters org at level 0. It also becomes the first working table.</>
        ) : cur.end === "empty" ? (
          <>Join employees to the working table on e.mgr = o.id: <b>no rows</b> come back, so the recursion stops. UNION ALL of everything produced is the final result.</>
        ) : cur.end === "cap" ? (
          <>
            The data contains a <b>cycle</b> (Ava reports to Jo), so every round finds more rows and the query would never end. Our demo stops at depth {MAX_DEPTH}; in a real database add a depth guard (WHERE lvl {"<"} 10), track the visited path, or use UNION with a cycle-safe key.
          </>
        ) : (
          <>
            Join employees to the {cur.input.length} working-table row{cur.input.length === 1 ? "" : "s"} on e.mgr = o.id: <b>{cur.fresh.length}</b> new employee{cur.fresh.length === 1 ? "" : "s"} at level {cur.iter} ({cur.fresh.map((r) => r.name).join(", ")}). They become the next working table.
          </>
        )}
      </Narration>
    </>
  );
}

export function RecursiveOrg() {
  const [startId, setStartId] = useState(1);
  const [cycle, setCycle] = useState(false);
  return (
    <Figure
      title="Recursive CTE: walking an org chart one level per iteration"
      caption="The anchor seeds the result; each iteration joins employees to only the rows produced by the previous iteration, until a round returns nothing."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Anchor" options={[{ value: "1", label: "Ava (CEO)" }, { value: "2", label: "Ben (Eng head)" }, { value: "5", label: "Eli (Sales head)" }]} value={String(startId)} onChange={(v) => setStartId(Number(v))} />
          <Toggle label="Corrupt data: Ava reports to Jo (cycle)" checked={cycle} onChange={setCycle} />
        </div>
      }
    >
      <OrgRun key={`${startId}-${cycle}`} startId={startId} cycle={cycle} />
    </Figure>
  );
}
