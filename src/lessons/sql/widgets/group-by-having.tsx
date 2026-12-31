"use client";

import { useState, type ReactNode } from "react";
import { Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { orderBy, round, type Row, type Val } from "./_engine";
import { ErrorBox, GroupKey, MovingTable, SqlTable, SqlView, fmtVal, groupColor, tint, type ColSpec, type MRow } from "./_shared";

type Ord = { order_id: number; region: string; category: string; customer_id: string; amount: number; status: string };
const GB_ORDERS: Ord[] = [
  { order_id: 1, region: "EU", category: "books", customer_id: "c1", amount: 20, status: "paid" },
  { order_id: 2, region: "US", category: "games", customer_id: "c2", amount: 50, status: "paid" },
  { order_id: 3, region: "EU", category: "games", customer_id: "c3", amount: 35, status: "refunded" },
  { order_id: 4, region: "APAC", category: "books", customer_id: "c4", amount: 15, status: "paid" },
  { order_id: 5, region: "US", category: "books", customer_id: "c2", amount: 40, status: "paid" },
  { order_id: 6, region: "EU", category: "books", customer_id: "c1", amount: 25, status: "paid" },
  { order_id: 7, region: "US", category: "games", customer_id: "c5", amount: 60, status: "refunded" },
  { order_id: 8, region: "APAC", category: "games", customer_id: "c4", amount: 45, status: "paid" },
  { order_id: 9, region: "EU", category: "games", customer_id: "c6", amount: 30, status: "pending" },
  { order_id: 10, region: "US", category: "books", customer_id: "c7", amount: 10, status: "paid" },
];

const ROW_COLS: ColSpec[] = [
  { key: "order_id", label: "id", w: 46, align: "right" },
  { key: "region", w: 70 },
  { key: "category", w: 86 },
  { key: "customer_id", label: "customer", w: 84 },
  { key: "amount", w: 74, align: "right" },
];

type KeyId = "region" | "category" | "both";
const KEY_COLS: Record<KeyId, ("region" | "category")[]> = { region: ["region"], category: ["category"], both: ["region", "category"] };
const keyOf = (o: Ord, k: KeyId) => KEY_COLS[k].map((c) => o[c]).join(" · ");

type AggId = "count" | "sum" | "avg" | "max" | "countdistinct";
const AGG_SQL: Record<AggId, string> = {
  count: "COUNT(*)",
  sum: "SUM(amount)",
  avg: "AVG(amount)",
  max: "MAX(amount)",
  countdistinct: "COUNT(DISTINCT customer_id)",
};
const AGG_ALIAS: Record<AggId, string> = { count: "n", sum: "revenue", avg: "avg_amount", max: "max_amount", countdistinct: "customers" };

function computeAgg(a: AggId, rows: Ord[]): { v: number; how: string } {
  const am = rows.map((r) => r.amount);
  const s = am.reduce((x, y) => x + y, 0);
  switch (a) {
    case "count":
      return { v: rows.length, how: `${rows.length} row${rows.length === 1 ? "" : "s"}` };
    case "sum":
      return { v: s, how: `${am.join(" + ")} = ${s}` };
    case "avg":
      return { v: round(s / rows.length, 2), how: `${s} / ${rows.length} = ${round(s / rows.length, 2)}` };
    case "max":
      return { v: Math.max(...am), how: `max(${am.join(", ")}) = ${Math.max(...am)}` };
    default: {
      const d = [...new Set(rows.map((r) => r.customer_id))].sort();
      return { v: d.length, how: `{${d.join(", ")}} → ${d.length}` };
    }
  }
}

function groupsFor(k: KeyId): { key: string; rows: Ord[] }[] {
  const keys = [...new Set(GB_ORDERS.map((o) => keyOf(o, k)))].sort();
  return keys.map((key) => ({ key, rows: GB_ORDERS.filter((o) => keyOf(o, k) === key) }));
}

function foldRows(k: KeyId, a: AggId, phase: number): { rows: MRow[]; cols: ColSpec[]; slots: number } {
  const groups = groupsFor(k);
  const gi = new Map(groups.map((g, i) => [g.key, i] as [string, number]));
  const color = (o: Ord) => groupColor(gi.get(keyOf(o, k)) ?? 0);
  if (phase <= 1) {
    return {
      cols: ROW_COLS.map((c) => ({ ...c, fresh: phase === 1 && KEY_COLS[k].includes(c.key as "region" | "category") })),
      rows: GB_ORDERS.map((o, i) => ({ key: `o${o.order_id}`, slot: i, cells: o, color: phase === 1 ? color(o) : undefined })),
      slots: GB_ORDERS.length,
    };
  }
  if (phase === 2) {
    const out: MRow[] = [];
    let s = 0;
    for (let g = 0; g < groups.length; g++) {
      for (const o of groups[g].rows) {
        out.push({ key: `o${o.order_id}`, slot: s, cells: o, color: groupColor(g), note: o === groups[g].rows[0] ? `group ${groups[g].key}` : "" });
        s += 1;
      }
      if (g < groups.length - 1) s += 0.35;
    }
    return { cols: ROW_COLS, rows: out, slots: s };
  }
  const aggCol: ColSpec = { key: "agg", label: AGG_ALIAS[a], w: 96, align: "right", fresh: true };
  const keyCols: ColSpec[] = KEY_COLS[k].map((c) => ({ key: c, w: 86 }));
  const rows: MRow[] = [
    ...GB_ORDERS.map((o) => ({ key: `o${o.order_id}`, slot: gi.get(keyOf(o, k)) ?? 0, cells: {}, state: "gone" as const })),
    ...groups.map((g, i) => {
      const r = computeAgg(a, g.rows);
      const cells: Row = { agg: r.v };
      for (const c of KEY_COLS[k]) cells[c] = g.rows[0][c];
      return { key: `g${g.key}`, slot: i, cells, color: groupColor(i), state: "new" as const, note: r.how };
    }),
  ];
  return { cols: [...keyCols, aggCol], rows, slots: groups.length };
}

const FOLD_TEXT = [
  "Ten orders, as stored. GROUP BY has not happened yet: each row stands alone.",
  "Step 1: read each row's group key. Rows with the same key get the same color.",
  "Step 2: rows with the same key move into one pile. The database does this by sorting, or with a lookup table (hashing).",
  "Step 3: each pile becomes exactly one row. Only the key columns and the totals are left.",
];

export function GroupFold() {
  const [k, setK] = useState<KeyId>("region");
  const [a, setA] = useState<AggId>("sum");
  const st = useStepper(4, { interval: 1600 });
  const { rows, cols, slots } = foldRows(k, a, st.i);
  const groups = groupsFor(k);
  const keySql = KEY_COLS[k].join(", ");
  const sql = `SELECT ${keySql},\n       ${AGG_SQL[a]} AS ${AGG_ALIAS[a]}\nFROM orders\nGROUP BY ${keySql};`;

  return (
    <Figure
      title="Watch rows fold into piles"
      caption={
        <>
          Press Play. Rows get a color, move into piles, and each pile becomes one row. The working shows on the right. Then group by{" "}
          <code>region, category</code>: the key is now two values.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <Segmented
              size="sm"
              label="GROUP BY"
              value={k}
              onChange={(v) => {
                setK(v);
                st.reset();
              }}
              options={[
                { value: "region", label: "region" },
                { value: "category", label: "category" },
                { value: "both", label: "region, category" },
              ]}
            />
            <Segmented size="sm" label="Aggregate" value={a} onChange={setA} options={(Object.keys(AGG_SQL) as AggId[]).map((x) => ({ value: x, label: AGG_SQL[x] }))} />
          </div>
          <StepControls stepper={st} label={["All rows", "Find keys", "Make piles", "One row each"][st.i]} />
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="space-y-3">
          <SqlView code={sql} active={st.i === 0 ? [3] : st.i < 3 ? [4] : [1, 2]} dimOthers title="Query" />
          <Narration>{FOLD_TEXT[st.i]}</Narration>
          {st.i >= 1 && <GroupKey items={groups.map((g, i) => ({ label: g.key, color: groupColor(i) }))} />}
        </div>
        <MovingTable cols={cols} rows={rows} slots={slots} noteW={st.i === 3 ? 150 : 90} title={st.i === 3 ? "result" : "orders"} />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. WHERE vs HAVING
// ------------------------------------------------------------------

type Extra = "none" | "where" | "having";

export function WhereVsHaving() {
  const [minAmt, setMinAmt] = useState(0);
  const [minSum, setMinSum] = useState(100);
  const [extra, setExtra] = useState<Extra>("none");

  const rowPass = (o: Ord) => o.amount >= minAmt && (extra !== "where" || o.region !== "APAC");
  const surv = GB_ORDERS.filter(rowPass);
  const regions = [...new Set(surv.map((o) => o.region))].sort();
  const groups = regions.map((r) => {
    const rs = surv.filter((o) => o.region === r);
    return { region: r, n: rs.length, revenue: rs.reduce((s, o) => s + o.amount, 0) };
  });
  const groupPass = (g: { region: string; revenue: number }) => g.revenue >= minSum && (extra !== "having" || g.region !== "APAC");
  const kept = groups.filter(groupPass);
  const allRegions = ["APAC", "EU", "US"];
  const color = (r: string) => groupColor(allRegions.indexOf(r));

  const sqlLines = [
    "SELECT region, COUNT(*) AS n,",
    "       SUM(amount) AS revenue",
    "FROM orders",
    `WHERE amount >= ${minAmt}`,
    ...(extra === "where" ? ["  AND region <> 'APAC'"] : []),
    "GROUP BY region",
    `HAVING SUM(amount) >= ${minSum}`,
    ...(extra === "having" ? ["   AND region <> 'APAC'"] : []),
  ];
  const sql = sqlLines.join("\n") + ";";
  const whereLines = extra === "where" ? [4, 5] : [4];
  const havingStart = sqlLines.findIndex((l) => l.startsWith("HAVING")) + 1;
  const havingLines = extra === "having" ? [havingStart, havingStart + 1] : [havingStart];

  return (
    <Figure
      title="WHERE filters rows, HAVING filters groups"
      caption={
        <>
          Slide WHERE up: rows drop out <em>before</em> they are added, so the totals change. Slide HAVING up: whole groups drop out <em>after</em>{" "}
          adding. Then put the APAC test in WHERE or in HAVING. The answer is the same.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <Slider label="WHERE amount ≥" value={minAmt} min={0} max={60} step={5} onChange={setMinAmt} />
            <Slider label="HAVING SUM(amount) ≥" value={minSum} min={0} max={200} step={10} onChange={setMinSum} />
          </div>
          <Segmented
            size="sm"
            label="Also exclude APAC…"
            value={extra}
            onChange={setExtra}
            options={[
              { value: "none", label: "no" },
              { value: "where", label: "in WHERE" },
              { value: "having", label: "in HAVING" },
            ]}
          />
          <Readouts cols={4}>
            <Readout label="Rows read" value={GB_ORDERS.length} />
            <Readout label="Rows added up" value={surv.length} color={C.blue} />
            <Readout label="Piles made" value={groups.length} color={C.orange} />
            <Readout label="Piles shown" value={kept.length} color={C.green} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="space-y-3">
          <SqlView code={sql} active={whereLines} good={havingLines} title="Query" />
          <SqlTable
            title="after HAVING"
            cols={[
              { key: "region" },
              { key: "n", align: "right" },
              { key: "revenue", align: "right", fresh: true },
            ]}
            rows={groups}
            state={(g) => (groupPass(g as { region: string; revenue: number }) ? "keep" : "out")}
            rowTint={(g) => color(g.region as string)}
            badge={`${kept.length} of ${groups.length} groups`}
            dense
            rowKey={(g) => String(g.region)}
          />
        </div>
        <SqlTable
          title="orders → WHERE (row by row)"
          cols={[
            { key: "order_id", label: "id", align: "right" },
            { key: "region" },
            { key: "amount", align: "right" },
            {
              key: "_w",
              label: "WHERE",
              align: "center",
              render: (_, r) =>
                rowPass(r as unknown as Ord) ? <span className="font-bold text-emerald-700">✓</span> : <span className="font-bold text-rose-600">✗</span>,
            },
          ]}
          rows={orderBy(GB_ORDERS, [{ get: (o) => o.region }, { get: (o) => o.order_id }])}
          state={(r) => (rowPass(r as unknown as Ord) ? "keep" : "out")}
          rowTint={(r) => color(r.region as string)}
          badge={`${surv.length} of ${GB_ORDERS.length} rows pass`}
          dense
        />
      </div>
      <div className="mt-3">
        <Narration>
          {extra === "having"
            ? "Testing region in HAVING gives the same answer. But on paper, the APAC rows are piled and added, then thrown away. Put tests on plain columns in WHERE. Databases often move them there for you."
            : extra === "where"
              ? "The APAC test is in WHERE: those rows never reach a pile. There are fewer rows to add and fewer piles."
              : minAmt > 0
                ? `WHERE dropped ${GB_ORDERS.length - surv.length} small orders before piling. So HAVING now checks smaller totals.`
                : "First drag the HAVING slider: whole regions drop out. Then drag WHERE and watch the totals shrink."}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. "must appear in the GROUP BY clause"
// ------------------------------------------------------------------

type ItemId = "region" | "category" | "customer_id" | "count" | "sum" | "cd" | "agg";
const ITEMS: { id: ItemId; sql: string; kind: "col" | "agg" }[] = [
  { id: "region", sql: "region", kind: "col" },
  { id: "category", sql: "category", kind: "col" },
  { id: "customer_id", sql: "customer_id", kind: "col" },
  { id: "count", sql: "COUNT(*)", kind: "agg" },
  { id: "sum", sql: "SUM(amount)", kind: "agg" },
  { id: "cd", sql: "COUNT(DISTINCT customer_id)", kind: "agg" },
  { id: "agg", sql: "STRING_AGG(DISTINCT category, ',' ORDER BY category)", kind: "agg" },
];

function itemValue(id: ItemId, rows: Ord[]): Val {
  switch (id) {
    case "count":
      return rows.length;
    case "sum":
      return rows.reduce((s, o) => s + o.amount, 0);
    case "cd":
      return new Set(rows.map((o) => o.customer_id)).size;
    case "agg":
      return [...new Set(rows.map((o) => o.category))].sort().join(",");
    default:
      return null;
  }
}

export function GroupByRule() {
  const [k, setK] = useState<KeyId>("region");
  const [on, setOn] = useState<Record<ItemId, boolean>>({ region: true, category: true, customer_id: false, count: true, sum: false, cd: false, agg: false });
  const groups = groupsFor(k);
  const keyCols = KEY_COLS[k] as string[];
  const selected = ITEMS.filter((it) => on[it.id]);
  const bad = selected.filter((it) => it.kind === "col" && !keyCols.includes(it.id));
  const keySql = keyCols.join(", ");
  const sql = `SELECT ${selected.map((s) => s.sql).join(",\n       ") || "COUNT(*)"}\nFROM orders\nGROUP BY ${keySql};`;
  const badLines = sql
    .split("\n")
    .map((l, i) => (bad.some((b) => l.replace(/^SELECT\s+|^\s+/, "").replace(/,$/, "") === b.sql) ? i + 1 : 0))
    .filter(Boolean);

  return (
    <Figure
      title='"must appear in the GROUP BY clause"'
      caption={
        <>
          Choose what to SELECT. Each card is one group, so one row of the answer. A grouping column has one value (green). An aggregate gives one
          value (indigo). Any other column may hold several (red), or one by luck (amber). SQL will not pick for you.
        </>
      }
      controls={
        <div className="space-y-3">
          <Segmented
            size="sm"
            label="GROUP BY"
            value={k}
            onChange={setK}
            options={[
              { value: "region", label: "region" },
              { value: "category", label: "category" },
              { value: "both", label: "region, category" },
            ]}
          />
          <div>
            <div className="mb-1.5 text-[13px] font-medium text-zinc-700">SELECT list</div>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {ITEMS.map((it) => (
                <Toggle key={it.id} label={<code className="text-[12px]">{it.sql}</code>} checked={on[it.id]} onChange={(v) => setOn({ ...on, [it.id]: v })} />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <SqlView code={sql} bad={badLines} title="Query" />
        <div>
          {bad.length > 0 ? (
            <ErrorBox
              message={`column "orders.${bad[0].sql}" must appear in the GROUP BY clause or be used in an aggregate function`}
              hint={
                <>
                  add <code>{bad[0].sql}</code> to GROUP BY (one row then means something new), or wrap it in an aggregate such as{" "}
                  <code>MAX({bad[0].sql})</code> or <code>STRING_AGG(…)</code>, which joins the text values into one.
                </>
              }
            />
          ) : (
            <SqlTable
              title="result"
              cols={(selected.length ? selected : [ITEMS[3]]).map((s) => ({ key: s.id, label: s.id === "agg" ? "string_agg" : s.sql, align: s.kind === "agg" ? "right" : "left", fresh: s.kind === "agg" }))}
              rows={groups.map((g) => {
                const r: Row = {};
                for (const s of selected.length ? selected : [ITEMS[3]]) r[s.id] = s.kind === "col" ? (g.rows[0][s.id as keyof Ord] as Val) : itemValue(s.id, g.rows);
                return r;
              })}
              rowTint={(_, i) => groupColor(i)}
              dense
            />
          )}
        </div>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g, gi) => (
          <div key={g.key} className="rounded-xl border border-zinc-200 bg-white p-2.5" style={{ borderTop: `3px solid ${groupColor(gi)}` }}>
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="font-mono text-[12px] font-bold text-zinc-800">group {g.key}</span>
              <span className="text-[11px] text-zinc-400">{g.rows.length} rows</span>
            </div>
            <div className="space-y-1">
              {selected.map((s) => {
                if (s.kind === "agg")
                  return (
                    <div key={s.id} className="flex items-center justify-between gap-2 rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11.5px]">
                      <span className="truncate text-indigo-700">{s.id === "agg" ? "STRING_AGG(…)" : s.sql}</span>
                      <span className="font-bold text-indigo-900">{fmtVal(itemValue(s.id, g.rows))}</span>
                    </div>
                  );
                const vals = [...new Set(g.rows.map((o) => String(o[s.id as keyof Ord])))].sort();
                const grouped = keyCols.includes(s.id);
                return (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between gap-2 rounded-md px-2 py-0.5 font-mono text-[11.5px] ${
                      grouped ? "bg-emerald-50 text-emerald-800" : vals.length > 1 ? "bg-rose-50 text-rose-800" : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    <span>{s.sql}</span>
                    <span className="truncate font-bold">{grouped ? vals[0] : vals.length > 1 ? `{${vals.join(", ")}} ?` : `${vals[0]} ?`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <Narration>
          {bad.length === 0
            ? "Each SELECT item is a grouping column or an aggregate. So each group gives one clear row."
            : bad.some((b) => groups.every((g) => new Set(g.rows.map((o) => o[b.id as keyof Ord])).size === 1))
              ? "Each group happens to hold one value (amber), but the query still fails. The rule checks the query, not the data."
              : `In most groups ${bad[0].sql} has several values. Which one goes in the single row? The database raises an error rather than guess.`}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Conditional aggregation
// ------------------------------------------------------------------

type Metric = "paidrev" | "refunds" | "rate" | "filter";
const METRICS: Record<Metric, { label: string; expr: string; alias: string; perRow: (o: Ord) => Val; combine: (vs: Val[]) => Val; story: ReactNode }> = {
  paidrev: {
    label: "paid money",
    expr: "SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END)",
    alias: "paid_revenue",
    perRow: (o) => (o.status === "paid" ? o.amount : 0),
    combine: (vs) => vs.reduce<number>((s, v) => s + (v as number), 0),
    story: <>CASE turns each row into “the amount if it counts, else 0”. SUM adds these up. One read of the table gives a paid total per group.</>,
  },
  refunds: {
    label: "refund count",
    expr: "COUNT(CASE WHEN status = 'refunded' THEN 1 END)",
    alias: "refunds",
    perRow: (o) => (o.status === "refunded" ? 1 : null),
    combine: (vs) => vs.filter((v) => v !== null).length,
    story: (
      <>
        With no ELSE, other rows give NULL (blank), and COUNT skips blanks. Writing <code>ELSE 0</code> here would be a bug: COUNT counts zeros.
      </>
    ),
  },
  rate: {
    label: "refund rate",
    expr: "AVG(CASE WHEN status = 'refunded' THEN 1.0 ELSE 0 END)",
    alias: "refund_rate",
    perRow: (o) => (o.status === "refunded" ? 1 : 0),
    combine: (vs) => round((vs as number[]).reduce((s, v) => s + v, 0) / vs.length, 3),
    story: <>The average of 1s and 0s is the share of 1s. Write 1.0, not 1: some databases would drop the decimals.</>,
  },
  filter: {
    label: "FILTER clause",
    expr: "COUNT(*) FILTER (WHERE status = 'paid')",
    alias: "paid_orders",
    perRow: (o) => (o.status === "paid" ? 1 : null),
    combine: (vs) => vs.filter((v) => v !== null).length,
    story: (
      <>
        <code>FILTER (WHERE …)</code> works in PostgreSQL, SQLite and DuckDB. It does the same job as CASE inside the aggregate, and reads more
        clearly. Each aggregate gets its own filter.
      </>
    ),
  },
};

export function ConditionalAgg() {
  const [m, setM] = useState<Metric>("paidrev");
  const cfg = METRICS[m];
  const rows = orderBy(GB_ORDERS, [{ get: (o) => o.region }, { get: (o) => o.order_id }]);
  const regions = ["APAC", "EU", "US"];
  const result = regions.map((r) => {
    const rs = GB_ORDERS.filter((o) => o.region === r);
    return { region: r, total: rs.length, [cfg.alias]: cfg.combine(rs.map(cfg.perRow)) } as Row;
  });
  const sql = `SELECT region,
       COUNT(*) AS orders,
       ${cfg.expr}
         AS ${cfg.alias}
FROM orders
GROUP BY region;`;

  return (
    <Figure
      title="A test inside the aggregate"
      caption="The last column shows what each row feeds into the aggregate. Status labels: paid green, refunded red, pending yellow. Every measure uses the same GROUP BY."
      controls={
        <Segmented size="sm" label="Measure" value={m} onChange={setM} options={(Object.keys(METRICS) as Metric[]).map((x) => ({ value: x, label: METRICS[x].label }))} />
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <SqlView code={sql} active={[3, 4]} title="Query" />
          <SqlTable
            title="result"
            cols={[
              { key: "region" },
              { key: "total", label: "orders", align: "right" },
              { key: cfg.alias, align: "right", fresh: true },
            ]}
            rows={result}
            rowTint={(_, i) => groupColor(i)}
            dense
            rowKey={(r) => `${m}${r.region}`}
          />
        </div>
        <SqlTable
          title="orders, with the per-row value"
          cols={[
            { key: "order_id", label: "id", align: "right" },
            { key: "region" },
            {
              key: "status",
              render: (v) => (
                <span
                  className="rounded px-1.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    background: tint(v === "paid" ? C.green : v === "refunded" ? C.red : C.yellow, 0.82),
                    color: v === "paid" ? C.green : v === "refunded" ? C.red : "#9a6700",
                  }}
                >
                  {String(v)}
                </span>
              ),
            },
            { key: "amount", align: "right" },
            { key: "_v", label: m === "filter" ? "passes FILTER" : "CASE →", align: "right", fresh: true, render: (_, r) => fmtVal(cfg.perRow(r as unknown as Ord)) },
          ]}
          rows={rows}
          rowTint={(r) => groupColor(regions.indexOf(r.region as string))}
          state={(r) => (cfg.perRow(r as unknown as Ord) === null || cfg.perRow(r as unknown as Ord) === 0 ? "dim" : undefined)}
          dense
        />
      </div>
      <div className="mt-3">
        <Narration>{cfg.story}</Narration>
      </div>
    </Figure>
  );
}

export function GbOrdersTable() {
  return (
    <SqlTable
      title="orders"
      cols={[
        { key: "order_id", label: "id", align: "right" },
        { key: "region" },
        { key: "category" },
        { key: "customer_id" },
        { key: "amount", align: "right" },
        { key: "status" },
      ]}
      rows={GB_ORDERS}
      dense
      className="my-6"
    />
  );
}
