"use client";

import { useState, type ReactNode } from "react";
import { Button, Segmented } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { agg, orderBy, type Row } from "./_engine";
import { ErrorBox, GroupKey, MovingTable, SqlTable, SqlView, groupColor, tint, type ColSpec, type MRow } from "./_shared";

// ------------------------------------------------------------------
// Data
// ------------------------------------------------------------------

type User = { user_id: number; name: string; country: string };
type Order = { order_id: number; user_id: number; amount: number; status: string };

const USERS: User[] = [
  { user_id: 1, name: "Ana", country: "US" },
  { user_id: 2, name: "Ben", country: "UK" },
  { user_id: 3, name: "Chen", country: "US" },
  { user_id: 4, name: "Dara", country: "DE" },
  { user_id: 5, name: "Eli", country: "UK" },
  { user_id: 6, name: "Fay", country: "FR" },
];

const ORDERS: Order[] = [
  { order_id: 101, user_id: 1, amount: 120, status: "paid" },
  { order_id: 102, user_id: 2, amount: 40, status: "paid" },
  { order_id: 103, user_id: 1, amount: 35, status: "refunded" },
  { order_id: 104, user_id: 3, amount: 60, status: "paid" },
  { order_id: 105, user_id: 4, amount: 25, status: "paid" },
  { order_id: 106, user_id: 5, amount: 90, status: "paid" },
  { order_id: 107, user_id: 9, amount: 50, status: "paid" },
  { order_id: 108, user_id: 2, amount: 75, status: "paid" },
  { order_id: 109, user_id: 4, amount: 30, status: "pending" },
  { order_id: 110, user_id: 6, amount: 140, status: "paid" },
];

type Joined = Order & { u_user_id: number; name: string; country: string };
const JOINED: Joined[] = ORDERS.flatMap((o) => {
  const u = USERS.find((x) => x.user_id === o.user_id);
  return u ? [{ ...o, u_user_id: u.user_id, name: u.name, country: u.country }] : [];
});

// ------------------------------------------------------------------
// Stages
// ------------------------------------------------------------------

type StageId = "from" | "join" | "where" | "group" | "having" | "select" | "distinct" | "order" | "limit";
const STAGE_IDS: StageId[] = ["from", "join", "where", "group", "having", "select", "distinct", "order", "limit"];
const STAGE_LABEL: Record<StageId, string> = {
  from: "FROM",
  join: "JOIN … ON",
  where: "WHERE",
  group: "GROUP BY",
  having: "HAVING",
  select: "SELECT",
  distinct: "DISTINCT",
  order: "ORDER BY",
  limit: "LIMIT",
};

type Stage = { id: StageId; lines: number[]; cols: ColSpec[]; rows: MRow[]; slots: number; count: string; inRows: number; outRows: number; text: ReactNode };

const C_ORDER: ColSpec[] = [
  { key: "order_id", w: 78 },
  { key: "user_id", w: 70, align: "right" },
  { key: "amount", w: 70, align: "right" },
  { key: "status", w: 86 },
];
const C_JOIN: ColSpec[] = [
  ...C_ORDER,
  { key: "u_user_id", label: "u.user_id", w: 84, align: "right" },
  { key: "name", w: 62 },
  { key: "country", w: 70 },
];
const C_JOIN_FRESH: ColSpec[] = [...C_ORDER, ...C_JOIN.slice(4).map((c) => ({ ...c, fresh: true }))];

const orderCells = (o: Order): Row => ({ ...o });
const joinCells = (j: Joined): Row => ({ ...j });

const SQL_AGG = `SELECT u.country,
       COUNT(*)      AS orders,
       SUM(o.amount) AS revenue
FROM orders o
JOIN users u ON u.user_id = o.user_id
WHERE o.status = 'paid'
GROUP BY u.country
HAVING SUM(o.amount) > 100
ORDER BY revenue DESC
LIMIT 2;`;

const SQL_DISTINCT = `SELECT DISTINCT u.country
FROM orders o
JOIN users u ON u.user_id = o.user_id
WHERE o.amount >= 50
ORDER BY u.country
LIMIT 2;`;

function commonStart(fromLine: number, joinLine: number): Stage[] {
  const from: Stage = {
    id: "from",
    lines: [fromLine],
    cols: C_ORDER,
    rows: ORDERS.map((o, i) => ({ key: `o${o.order_id}`, slot: i, cells: orderCells(o) })),
    slots: ORDERS.length,
    count: "10",
    inRows: 10,
    outRows: 10,
    text: (
      <>
        <strong>FROM orders o</strong> runs first: the engine starts from every row of <code>orders</code>. Nothing is filtered and nothing is
        computed yet. The SELECT list does not exist at this point, so none of its aliases exist either.
      </>
    ),
  };
  const join: Stage = {
    id: "join",
    lines: [joinLine],
    cols: C_JOIN_FRESH,
    rows: ORDERS.map((o, i) => {
      const j = JOINED.find((x) => x.order_id === o.order_id);
      return j
        ? { key: `o${o.order_id}`, slot: i, cells: joinCells(j), note: `matches ${j.name}` }
        : { key: `o${o.order_id}`, slot: i, cells: { ...orderCells(o), u_user_id: null, name: null, country: null }, state: "out" as const, note: "no user 9" };
    }),
    slots: ORDERS.length,
    count: "9",
    inRows: 10,
    outRows: 9,
    text: (
      <>
        <strong>JOIN users u ON u.user_id = o.user_id</strong> glues each order to its user, adding the <code>u.*</code> columns. Order 107 points at
        user 9, who doesn&apos;t exist, so the inner join drops it: 10 → 9 rows.
      </>
    ),
  };
  return [from, join];
}

function buildAgg(): Stage[] {
  const [from, join] = commonStart(4, 5);
  const pass = (j: Joined) => j.status === "paid";
  const where: Stage = {
    id: "where",
    lines: [6],
    cols: C_JOIN,
    rows: [
      ...JOINED.map((j, i) => ({
        key: `o${j.order_id}`,
        slot: i,
        cells: joinCells(j),
        state: pass(j) ? ("keep" as const) : ("out" as const),
        note: pass(j) ? "TRUE" : `'${j.status}' → FALSE`,
      })),
      { key: "o107", slot: 6, cells: {}, state: "gone" as const },
    ],
    slots: JOINED.length,
    count: "7",
    inRows: 9,
    outRows: 7,
    text: (
      <>
        <strong>WHERE o.status = &apos;paid&apos;</strong> is tested on each row. Orders 103 (refunded) and 109 (pending) evaluate to FALSE and are
        removed. No groups exist yet, which is why WHERE can&apos;t contain <code>COUNT</code> or <code>SUM</code>: 9 → 7 rows.
      </>
    ),
  };

  const survivors = JOINED.filter(pass);
  const groups = [...new Set(survivors.map((j) => j.country))].sort();
  const GAP = 0.35;
  const slotOf = new Map<number, number>();
  const groupStart = new Map<string, number>();
  {
    let s = 0;
    groups.forEach((g, gi) => {
      groupStart.set(g, s);
      for (const j of survivors.filter((x) => x.country === g)) {
        slotOf.set(j.order_id, s);
        s += 1;
      }
      if (gi < groups.length - 1) s += GAP;
    });
  }
  const groupSlots = (slotOf.size ? Math.max(...slotOf.values()) : 0) + 1;
  const colorOf = (g: string) => groupColor(groups.indexOf(g));
  const sumOf = (g: string) => agg.sum(survivors.filter((x) => x.country === g).map((x) => x.amount)) ?? 0;
  const countOf = (g: string) => survivors.filter((x) => x.country === g).length;
  const removed = JOINED.filter((j) => !pass(j)).map((j) => ({ key: `o${j.order_id}`, slot: 0, cells: {}, state: "gone" as const }));

  const group: Stage = {
    id: "group",
    lines: [7],
    cols: C_JOIN,
    rows: [
      ...survivors.map((j) => ({
        key: `o${j.order_id}`,
        slot: slotOf.get(j.order_id) ?? 0,
        cells: joinCells(j),
        color: colorOf(j.country),
        note: groupStart.get(j.country) === slotOf.get(j.order_id) ? `group '${j.country}'` : "",
      })),
      ...removed,
    ],
    slots: groupSlots,
    count: `${groups.length} groups`,
    inRows: 7,
    outRows: groups.length,
    text: (
      <>
        <strong>GROUP BY u.country</strong> sorts the surviving rows into buckets, one per country. From now on the query works with {groups.length}{" "}
        groups, not 7 rows, so every later clause may only use the grouping column or aggregates.
      </>
    ),
  };

  const keepGroup = (g: string) => sumOf(g) > 100;
  const having: Stage = {
    id: "having",
    lines: [8],
    cols: C_JOIN,
    rows: [
      ...survivors.map((j) => ({
        key: `o${j.order_id}`,
        slot: slotOf.get(j.order_id) ?? 0,
        cells: joinCells(j),
        color: colorOf(j.country),
        state: keepGroup(j.country) ? ("keep" as const) : ("out" as const),
        note:
          groupStart.get(j.country) === slotOf.get(j.order_id)
            ? `SUM = ${sumOf(j.country)} ${keepGroup(j.country) ? "> 100 ✓" : "≤ 100 ✗"}`
            : "",
      })),
      ...removed,
    ],
    slots: groupSlots,
    count: `${groups.filter(keepGroup).length} groups`,
    inRows: groups.length,
    outRows: groups.filter(keepGroup).length,
    text: (
      <>
        <strong>HAVING SUM(o.amount) &gt; 100</strong> filters whole groups with an aggregate. DE totals only 25, so its group is removed; FR (140), UK
        (205) and US (180) survive.
      </>
    ),
  };

  const kept = groups.filter(keepGroup);
  const C_SEL: ColSpec[] = [
    { key: "country", w: 90 },
    { key: "orders", w: 80, align: "right", fresh: true },
    { key: "revenue", w: 90, align: "right", fresh: true },
  ];
  const C_SEL_PLAIN = C_SEL.map((c) => ({ ...c, fresh: false }));
  const aggRow = (g: string): Row => ({ country: g, orders: countOf(g), revenue: sumOf(g) });
  const collapsed = (target: Map<string, number>) =>
    survivors.map((j) => ({ key: `o${j.order_id}`, slot: target.get(j.country) ?? 0, cells: {}, state: "gone" as const }));
  const selSlots = new Map(kept.map((g, i) => [g, i] as [string, number]));
  const select: Stage = {
    id: "select",
    lines: [1, 2, 3],
    cols: C_SEL,
    rows: [
      ...collapsed(selSlots),
      ...removed,
      ...kept.map((g, i) => ({
        key: `g${g}`,
        slot: i,
        cells: aggRow(g),
        color: colorOf(g),
        state: "new" as const,
        note: `${countOf(g)} rows → 1`,
      })),
    ],
    slots: kept.length,
    count: `${kept.length}`,
    inRows: kept.length,
    outRows: kept.length,
    text: (
      <>
        <strong>SELECT</strong> finally runs. Each group collapses to one row and <code>COUNT(*)</code>, <code>SUM(o.amount)</code> are computed. The
        aliases <code>orders</code> and <code>revenue</code> are born here, at step 6 (window functions are evaluated here too).
      </>
    ),
  };

  const sorted = orderBy(kept, [{ get: (g) => sumOf(g), desc: true }]);
  const sortedSlot = new Map(sorted.map((g, i) => [g, i] as [string, number]));
  const order: Stage = {
    id: "order",
    lines: [9],
    cols: C_SEL_PLAIN,
    rows: [
      ...collapsed(sortedSlot),
      ...removed,
      ...kept.map((g) => ({ key: `g${g}`, slot: sortedSlot.get(g) ?? 0, cells: aggRow(g), color: colorOf(g), note: `revenue ${sumOf(g)}` })),
    ],
    slots: kept.length,
    count: `${kept.length}`,
    inRows: kept.length,
    outRows: kept.length,
    text: (
      <>
        <strong>ORDER BY revenue DESC</strong> sorts the output rows. It runs after SELECT, which is exactly why it can use the alias{" "}
        <code>revenue</code> while WHERE could not.
      </>
    ),
  };

  const limit: Stage = {
    id: "limit",
    lines: [10],
    cols: C_SEL_PLAIN,
    rows: [
      ...collapsed(sortedSlot),
      ...removed,
      ...kept.map((g) => {
        const k = sortedSlot.get(g) ?? 0;
        return {
          key: `g${g}`,
          slot: k,
          cells: aggRow(g),
          color: colorOf(g),
          state: k < 2 ? ("keep" as const) : ("out" as const),
          note: k < 2 ? `row ${k + 1} ✓` : `row ${k + 1} > LIMIT 2`,
        };
      }),
    ],
    slots: kept.length,
    count: "2",
    inRows: kept.length,
    outRows: 2,
    text: (
      <>
        <strong>LIMIT 2</strong> keeps the first two rows of the <em>sorted</em> result: UK and US. Without ORDER BY, &quot;the first two&quot; would
        be whatever order the engine happened to produce.
      </>
    ),
  };
  return [from, join, where, group, having, select, order, limit];
}

function buildDistinct(): Stage[] {
  const [from, join] = commonStart(2, 3);
  const pass = (j: Joined) => j.amount >= 50;
  const where: Stage = {
    id: "where",
    lines: [4],
    cols: C_JOIN,
    rows: [
      ...JOINED.map((j, i) => ({
        key: `o${j.order_id}`,
        slot: i,
        cells: joinCells(j),
        state: pass(j) ? ("keep" as const) : ("out" as const),
        note: pass(j) ? "TRUE" : `${j.amount} >= 50 → FALSE`,
      })),
      { key: "o107", slot: 6, cells: {}, state: "gone" as const },
    ],
    slots: JOINED.length,
    count: "5",
    inRows: 9,
    outRows: 5,
    text: (
      <>
        <strong>WHERE o.amount &gt;= 50</strong> removes four cheap orders (102, 103, 105, 109): 9 → 5 rows. There is no GROUP BY or HAVING in this
        query, so those stages are skipped.
      </>
    ),
  };
  const surv = JOINED.filter(pass);
  const removed = JOINED.filter((j) => !pass(j)).map((j) => ({ key: `o${j.order_id}`, slot: 0, cells: {}, state: "gone" as const }));
  const C_C: ColSpec[] = [{ key: "country", w: 100, fresh: true }];
  const C_C_PLAIN: ColSpec[] = [{ key: "country", w: 100 }];
  const seen = new Set<string>();
  const dup = new Set<number>();
  for (const j of surv) {
    if (seen.has(j.country)) dup.add(j.order_id);
    seen.add(j.country);
  }
  const select: Stage = {
    id: "select",
    lines: [1],
    cols: C_C,
    rows: [
      ...surv.map((j, i) => ({ key: `o${j.order_id}`, slot: i, cells: { country: j.country }, note: `from order ${j.order_id}` })),
      ...removed,
      { key: "o107", slot: 0, cells: {}, state: "gone" as const },
    ],
    slots: surv.length,
    count: `${surv.length}`,
    inRows: 5,
    outRows: 5,
    text: (
      <>
        <strong>SELECT u.country</strong> projects each row down to one column. Five rows remain, with duplicates: US, US, UK, UK, FR.
      </>
    ),
  };
  const distinct: Stage = {
    id: "distinct",
    lines: [1],
    cols: C_C_PLAIN,
    rows: [
      ...surv.map((j, i) => ({
        key: `o${j.order_id}`,
        slot: i,
        cells: { country: j.country },
        state: dup.has(j.order_id) ? ("out" as const) : ("keep" as const),
        note: dup.has(j.order_id) ? "duplicate" : "first copy",
      })),
      ...removed,
      { key: "o107", slot: 0, cells: {}, state: "gone" as const },
    ],
    slots: surv.length,
    count: `${seen.size}`,
    inRows: 5,
    outRows: seen.size,
    text: (
      <>
        <strong>DISTINCT</strong> runs after SELECT, on the projected columns: duplicate countries are removed, 5 → 3 rows. This is why{" "}
        <code>ORDER BY</code> in a DISTINCT query may only use selected columns: the other columns are gone.
      </>
    ),
  };
  const uniq = surv.filter((j) => !dup.has(j.order_id));
  const sorted = orderBy(uniq, [{ get: (j) => j.country }]);
  const sl = new Map(sorted.map((j, i) => [j.order_id, i] as [number, number]));
  const goneDup = surv.filter((j) => dup.has(j.order_id)).map((j) => ({ key: `o${j.order_id}`, slot: 0, cells: {}, state: "gone" as const }));
  const order: Stage = {
    id: "order",
    lines: [5],
    cols: C_C_PLAIN,
    rows: [
      ...uniq.map((j) => ({ key: `o${j.order_id}`, slot: sl.get(j.order_id) ?? 0, cells: { country: j.country }, note: "" })),
      ...goneDup,
      ...removed,
      { key: "o107", slot: 0, cells: {}, state: "gone" as const },
    ],
    slots: uniq.length,
    count: `${uniq.length}`,
    inRows: 3,
    outRows: 3,
    text: (
      <>
        <strong>ORDER BY u.country</strong> sorts alphabetically: FR, UK, US.
      </>
    ),
  };
  const limit: Stage = {
    id: "limit",
    lines: [6],
    cols: C_C_PLAIN,
    rows: [
      ...uniq.map((j) => {
        const k = sl.get(j.order_id) ?? 0;
        return {
          key: `o${j.order_id}`,
          slot: k,
          cells: { country: j.country },
          state: k < 2 ? ("keep" as const) : ("out" as const),
          note: k < 2 ? `row ${k + 1} ✓` : `row ${k + 1} > LIMIT 2`,
        };
      }),
      ...goneDup,
      ...removed,
      { key: "o107", slot: 0, cells: {}, state: "gone" as const },
    ],
    slots: uniq.length,
    count: "2",
    inRows: 3,
    outRows: 2,
    text: (
      <>
        <strong>LIMIT 2</strong> runs last, after DISTINCT and ORDER BY, so you get two <em>distinct</em> countries (FR, UK), not two rows that
        happen to be duplicates.
      </>
    ),
  };
  return [from, join, where, select, distinct, order, limit];
}

const PIPELINES = { agg: buildAgg(), distinct: buildDistinct() };

export function PipelineRunner() {
  const [q, setQ] = useState<"agg" | "distinct">("agg");
  const stages = PIPELINES[q];
  const st = useStepper(stages.length, { interval: 2100 });
  const cur = stages[st.i];
  const used = new Set(stages.map((s) => s.id));
  const groupItems =
    q === "agg" && (cur.id === "group" || cur.id === "having")
      ? ["DE", "FR", "UK", "US"].map((g, i) => ({ label: g, color: groupColor(i) }))
      : null;

  return (
    <Figure
      title="Watch a query run, clause by clause"
      caption={
        <>
          Step through the logical pipeline. Rows that a clause removes turn red and slide away at the next step; groups get colors; computed columns
          light up in indigo. Switch queries to see DISTINCT, which only exists in the second one. Grey stages aren&apos;t in the current query.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Segmented
              label="Query"
              value={q}
              onChange={(v) => {
                setQ(v);
                st.reset();
              }}
              options={[
                { value: "agg", label: "Revenue by country" },
                { value: "distinct", label: "Distinct countries" },
              ]}
            />
            <Readouts cols={2}>
              <Readout label="Rows in" value={cur.inRows} />
              <Readout label="Rows out" value={cur.outRows} color={cur.outRows < cur.inRows ? C.red : C.green} />
            </Readouts>
          </div>
          <StepControls stepper={st} label={`Stage ${st.i + 1} of ${stages.length}: ${STAGE_LABEL[cur.id]}`} />
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-1">
        {STAGE_IDS.map((id, k) => {
          const idx = stages.findIndex((s) => s.id === id);
          const isUsed = used.has(id);
          const on = idx === st.i;
          const past = isUsed && idx < st.i;
          return (
            <span key={id} className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={!isUsed}
                onClick={() => st.set(idx)}
                className={`flex flex-col items-center rounded-lg px-2 py-1 font-mono text-[11px] font-semibold ring-1 transition-all duration-300 ${
                  on
                    ? "bg-indigo-600 text-white ring-indigo-600 shadow-sm"
                    : past
                      ? "bg-indigo-50 text-indigo-700 ring-indigo-200 hover:bg-indigo-100"
                      : isUsed
                        ? "bg-white text-zinc-600 ring-zinc-200 hover:bg-zinc-50"
                        : "border-dashed bg-zinc-50 text-zinc-300 ring-zinc-200 line-through"
                }`}
              >
                <span>{STAGE_LABEL[id]}</span>
                <span className={`text-[10px] font-medium ${on ? "text-indigo-100" : "text-zinc-400"}`}>
                  {isUsed ? (stages[idx].id === id && idx <= st.i ? stages[idx].count : "·") : "—"}
                </span>
              </button>
              {k < STAGE_IDS.length - 1 && <span className="text-zinc-300">→</span>}
            </span>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <SqlView code={q === "agg" ? SQL_AGG : SQL_DISTINCT} active={cur.lines} dimOthers title="Written order" />
        <div className="flex flex-col gap-3">
          <Narration>{cur.text}</Narration>
          {groupItems && <GroupKey items={groupItems} />}
        </div>
      </div>

      <div className="mt-4">
        <MovingTable
          cols={cur.cols}
          rows={cur.rows}
          slots={cur.slots}
          noteW={130}
          title={`after ${STAGE_LABEL[cur.id]}`}
          badge={cur.count.includes("group") ? cur.count : `${cur.outRows} row${cur.outRows === 1 ? "" : "s"}`}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Game: put the clauses in execution order
// ------------------------------------------------------------------

const SHUFFLED: StageId[] = ["select", "limit", "where", "distinct", "from", "having", "order", "join", "group"];
const WRITTEN: StageId[] = ["select", "distinct", "from", "join", "where", "group", "having", "order", "limit"];

export function ClauseOrderGame() {
  const [picked, setPicked] = useState<StageId[]>([]);
  const [revealed, setRevealed] = useState(false);
  const done = picked.length === STAGE_IDS.length;
  const score = picked.filter((id, i) => STAGE_IDS[i] === id).length;
  const showDiagram = done || revealed;

  const msg = revealed
    ? "Here is the logical order. The surprise for most people: SELECT is evaluated sixth, after the rows have been filtered and grouped."
    : done
      ? score === 9
        ? "Perfect: 9 / 9. You know the pipeline. The diagram shows how far SELECT has to travel from where you write it."
        : `${score} / 9 in the right place. Red slots show the correct clause underneath. The diagram below shows the full reordering.`
      : picked.length === 0
        ? "Click the clauses in the order the database logically evaluates them. Click a placed clause to take it back."
        : `${picked.length} placed. What comes next?`;

  return (
    <Figure
      title="Game: put the clauses in execution order"
      caption={
        <>
          You write <code>SELECT</code> first, but it runs sixth. The crossing lines (after you finish) are the whole lesson in one picture: every
          clause can only see what the clauses above it in the right column have produced.
        </>
      }
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Readouts cols={2}>
            <Readout label="Placed" value={`${picked.length} / 9`} />
            <Readout label="Score" value={done && !revealed ? `${score} / 9` : "–"} color={done ? (score === 9 ? C.green : C.orange) : undefined} />
          </Readouts>
          <div className="flex-1" />
          <Button
            variant="ghost"
            onClick={() => {
              setPicked([]);
              setRevealed(false);
            }}
          >
            Reset
          </Button>
          <Button
            onClick={() => {
              setPicked(STAGE_IDS.slice());
              setRevealed(true);
            }}
          >
            Show answer
          </Button>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-9">
        {STAGE_IDS.map((correct, i) => {
          const p = picked[i];
          const ok = p === correct;
          const judged = done;
          return (
            <button
              key={i}
              type="button"
              disabled={!p || revealed}
              onClick={() => p && setPicked(picked.filter((x) => x !== p))}
              className={`flex h-16 flex-col items-center justify-center rounded-xl border-2 px-1 text-center transition-all duration-300 ${
                !p
                  ? "border-dashed border-zinc-200 bg-zinc-50"
                  : judged
                    ? ok
                      ? "border-emerald-300 bg-emerald-50"
                      : "border-rose-300 bg-rose-50"
                    : "pi-pop border-indigo-200 bg-indigo-50 hover:border-rose-300"
              }`}
            >
              <span className="text-[10px] font-semibold text-zinc-400">{i + 1}</span>
              <span className={`font-mono text-[11.5px] font-bold ${!p ? "text-zinc-300" : judged ? (ok ? "text-emerald-800" : "text-rose-700") : "text-indigo-800"}`}>
                {p ? STAGE_LABEL[p] : "?"}
              </span>
              {judged && !ok && <span className="font-mono text-[10px] text-emerald-700">{STAGE_LABEL[correct]}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex min-h-10 flex-wrap gap-2">
        {SHUFFLED.filter((id) => !picked.includes(id)).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setPicked([...picked, id])}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-[12.5px] font-bold text-zinc-800 shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:text-indigo-700"
          >
            {STAGE_LABEL[id]}
          </button>
        ))}
      </div>
      {showDiagram && <OrderDiagram />}
    </Figure>
  );
}

function OrderDiagram() {
  const W = 520;
  const rowH = 30;
  const H = WRITTEN.length * rowH + 34;
  const bw = 130;
  const lx = 40;
  const rx = W - 40 - bw;
  const y = (i: number) => 30 + i * rowH;
  return (
    <div className="pi-pop mt-5 overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-[560px]" role="img" aria-label="Lines connecting the written order of clauses to their logical execution order">
        <text x={lx + bw / 2} y={14} textAnchor="middle" fontSize={11} fontWeight={600} fill={C.muted}>
          AS WRITTEN
        </text>
        <text x={rx + bw / 2} y={14} textAnchor="middle" fontSize={11} fontWeight={600} fill={C.muted}>
          AS EVALUATED
        </text>
        {WRITTEN.map((id, i) => {
          const j = STAGE_IDS.indexOf(id);
          const jump = Math.abs(j - i);
          const col = id === "select" || id === "distinct" ? C.indigo : jump > 0 ? C.orange : C.faint;
          return (
            <path
              key={`l${id}`}
              d={`M${lx + bw},${y(i) + 11} C${W / 2},${y(i) + 11} ${W / 2},${y(j) + 11} ${rx},${y(j) + 11}`}
              fill="none"
              stroke={col}
              strokeWidth={id === "select" || id === "distinct" ? 2.5 : 1.5}
              opacity={0.85}
            />
          );
        })}
        {WRITTEN.map((id, i) => (
          <g key={`w${id}`}>
            <rect x={lx} y={y(i)} width={bw} height={22} rx={6} fill={tint(C.indigo, 0.92)} stroke={tint(C.indigo, 0.6)} />
            <text x={lx + bw / 2} y={y(i) + 15} textAnchor="middle" fontSize={11.5} fontFamily="ui-monospace, monospace" fontWeight={700} fill={C.ink}>
              {STAGE_LABEL[id]}
            </text>
          </g>
        ))}
        {STAGE_IDS.map((id, j) => (
          <g key={`e${id}`}>
            <rect x={rx} y={y(j)} width={bw} height={22} rx={6} fill={id === "select" || id === "distinct" ? C.indigo : "#fff"} stroke={tint(C.indigo, 0.5)} />
            <text x={rx - 8} y={y(j) + 15} textAnchor="end" fontSize={10.5} fill={C.muted}>
              {j + 1}
            </text>
            <text
              x={rx + bw / 2}
              y={y(j) + 15}
              textAnchor="middle"
              fontSize={11.5}
              fontFamily="ui-monospace, monospace"
              fontWeight={700}
              fill={id === "select" || id === "distinct" ? "#fff" : C.ink}
            >
              {STAGE_LABEL[id]}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// ------------------------------------------------------------------
// Where can an alias be used?
// ------------------------------------------------------------------

type AliasOrder = { order_id: number; amount: number; discount: number; status: string };
const A_ORDERS: AliasOrder[] = [
  { order_id: 101, amount: 120, discount: 20, status: "paid" },
  { order_id: 102, amount: 40, discount: 0, status: "paid" },
  { order_id: 103, amount: 35, discount: 5, status: "refunded" },
  { order_id: 104, amount: 60, discount: 15, status: "paid" },
  { order_id: 105, amount: 90, discount: 30, status: "pending" },
];

type AliasCase = {
  id: string;
  label: string;
  sql: string;
  line: number;
  use: StageId;
  born: StageId | null;
  verdict: "ok" | "error" | "extension";
  error?: string;
  hint?: ReactNode;
  explain: ReactNode;
  result?: { cols: ColSpec[]; rows: Row[] };
};

const netRows = A_ORDERS.map((o) => ({ order_id: o.order_id, net: o.amount - o.discount }));
const statusCounts = (() => {
  const m = new Map<string, number>();
  for (const o of A_ORDERS) m.set(o.status, (m.get(o.status) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([s, n]) => ({ s, n }));
})();

const ALIAS_CASES: AliasCase[] = [
  {
    id: "where",
    label: "WHERE net",
    sql: `SELECT order_id,
       amount - discount AS net
FROM orders
WHERE net > 50;`,
    line: 4,
    use: "where",
    born: "select",
    verdict: "error",
    error: 'column "net" does not exist',
    hint: (
      <>
        repeat the expression (<code>WHERE amount - discount &gt; 50</code>) or compute it in a subquery / CTE first.
      </>
    ),
    explain: (
      <>
        WHERE is stage 3; <code>net</code> is created in SELECT at stage 6. When WHERE runs, the only columns that exist are the ones FROM produced.
      </>
    ),
  },
  {
    id: "repeat",
    label: "Repeat expression",
    sql: `SELECT order_id,
       amount - discount AS net
FROM orders
WHERE amount - discount > 50;`,
    line: 4,
    use: "where",
    born: null,
    verdict: "ok",
    explain: (
      <>
        No alias needed: <code>amount</code> and <code>discount</code> exist from stage 1, so WHERE can compute the same expression itself. The
        optimizer evaluates it once per row either way.
      </>
    ),
    result: {
      cols: [{ key: "order_id" }, { key: "net", align: "right" }],
      rows: netRows.filter((r) => r.net > 50),
    },
  },
  {
    id: "subquery",
    label: "Subquery",
    sql: `SELECT *
FROM (SELECT order_id,
             amount - discount AS net
      FROM orders) AS t
WHERE net > 50;`,
    line: 5,
    use: "where",
    born: "from",
    verdict: "ok",
    explain: (
      <>
        The derived table <code>t</code> is evaluated inside the outer query&apos;s FROM (stage 1). By the time the outer WHERE runs, <code>net</code>{" "}
        is an ordinary column of <code>t</code>. A CTE works the same way.
      </>
    ),
    result: {
      cols: [{ key: "order_id" }, { key: "net", align: "right" }],
      rows: netRows.filter((r) => r.net > 50),
    },
  },
  {
    id: "order",
    label: "ORDER BY net",
    sql: `SELECT order_id,
       amount - discount AS net
FROM orders
ORDER BY net DESC;`,
    line: 4,
    use: "order",
    born: "select",
    verdict: "ok",
    explain: <>ORDER BY is stage 8, after SELECT, so the alias already exists. This works in every major database.</>,
    result: {
      cols: [{ key: "order_id" }, { key: "net", align: "right" }],
      rows: orderBy(netRows, [{ get: (r) => r.net, desc: true }]),
    },
  },
  {
    id: "orderexpr",
    label: "ORDER BY net / amount",
    sql: `SELECT order_id,
       amount - discount AS net
FROM orders
ORDER BY net / amount DESC;`,
    line: 4,
    use: "order",
    born: "select",
    verdict: "error",
    error: 'column "net" does not exist',
    hint: (
      <>
        write <code>ORDER BY (amount - discount) / amount DESC</code>, or select the ratio as its own alias and sort by that.
      </>
    ),
    explain: (
      <>
        A PostgreSQL subtlety: ORDER BY matches an output alias only when it stands <em>alone</em>. Inside an expression, names are looked up among
        the input columns, and there is no input column called <code>net</code>.
      </>
    ),
  },
  {
    id: "group",
    label: "GROUP BY s",
    sql: `SELECT status AS s, COUNT(*) AS n
FROM orders
GROUP BY s
ORDER BY s;`,
    line: 3,
    use: "group",
    born: "select",
    verdict: "extension",
    explain: (
      <>
        Runs in PostgreSQL, MySQL, SQLite and BigQuery, which let a bare GROUP BY name refer to a SELECT alias by substituting its expression. It is
        not standard SQL: SQL Server and Oracle reject it. The logical order hasn&apos;t changed; the parser is just being helpful.
      </>
    ),
    result: { cols: [{ key: "s" }, { key: "n", align: "right" }], rows: statusCounts },
  },
  {
    id: "having",
    label: "HAVING n",
    sql: `SELECT status AS s, COUNT(*) AS n
FROM orders
GROUP BY status
HAVING n > 1;`,
    line: 4,
    use: "having",
    born: "select",
    verdict: "error",
    error: 'column "n" does not exist',
    hint: (
      <>
        repeat the aggregate: <code>HAVING COUNT(*) &gt; 1</code> (returns paid, 3). MySQL accepts the alias; PostgreSQL does not.
      </>
    ),
    explain: <>HAVING is stage 5. The SELECT list, and the alias n, comes at stage 6.</>,
  },
];

export function AliasScope() {
  const [id, setId] = useState("where");
  const c = ALIAS_CASES.find((x) => x.id === id) ?? ALIAS_CASES[0];
  const useIdx = STAGE_IDS.indexOf(c.use);
  const bornIdx = c.born ? STAGE_IDS.indexOf(c.born) : -1;
  const color = c.verdict === "ok" ? C.green : c.verdict === "error" ? C.red : C.yellow;

  return (
    <Figure
      title="Where does an alias exist?"
      caption={
        <>
          The green flag marks the stage where <code>net</code> (or <code>n</code>) is born; the arrow marks the stage that tries to use it. A
          reference that points <em>back in time</em> fails. Try each variant, including the two PostgreSQL edge cases.
        </>
      }
      controls={
        <Segmented
          size="sm"
          label="Reference the alias in…"
          value={id}
          onChange={setId}
          options={ALIAS_CASES.map((x) => ({ value: x.id, label: x.label }))}
        />
      }
    >
      <div className="overflow-x-auto pb-1">
        <div className="relative grid min-w-[620px] grid-cols-9 gap-1 pt-6 pb-7">
          {STAGE_IDS.map((sid, i) => {
            const isUse = i === useIdx;
            const isBorn = i === bornIdx;
            return (
              <div key={sid} className="relative flex flex-col items-center">
                {isBorn && (
                  <span className="pi-pop absolute -top-6 whitespace-nowrap rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {c.id === "subquery" ? "t.net exists" : "alias born"}
                  </span>
                )}
                <div
                  className={`w-full rounded-lg py-1.5 text-center font-mono text-[10.5px] font-bold ring-1 transition-all duration-300 ${
                    isUse ? "text-white" : isBorn ? "bg-emerald-50 text-emerald-800 ring-emerald-300" : "bg-white text-zinc-500 ring-zinc-200"
                  }`}
                  style={isUse ? { background: color, boxShadow: `0 0 0 1px ${color}` } : undefined}
                >
                  {STAGE_LABEL[sid]}
                </div>
                <span className="mt-0.5 text-[10px] text-zinc-400">{i + 1}</span>
                {isUse && (
                  <span className="pi-pop absolute -bottom-1 whitespace-nowrap text-[10.5px] font-semibold" style={{ color }}>
                    ▲ used here
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 grid gap-4 md:grid-cols-2">
        <SqlView
          code={c.sql}
          bad={c.verdict === "error" ? [c.line] : []}
          good={c.verdict === "ok" ? [c.line] : []}
          active={c.verdict === "extension" ? [c.line] : []}
          title="Query"
        />
        <div className="space-y-3">
          {c.verdict === "error" ? (
            <ErrorBox message={c.error} hint={c.hint} />
          ) : (
            c.result && (
              <SqlTable
                title={c.verdict === "extension" ? "result (PostgreSQL)" : "result"}
                cols={c.result.cols}
                rows={c.result.rows}
                accent={c.verdict === "extension" ? C.yellow : C.green}
                dense
              />
            )
          )}
        </div>
      </div>
      <div className="mt-3">
        <Narration>{c.explain}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Game: will it run?
// ------------------------------------------------------------------

type Puzzle = { sql: string; runs: boolean; bad?: number; error?: string; result?: string; why: ReactNode };

const PUZZLES: Puzzle[] = [
  {
    sql: `SELECT country, COUNT(*) AS n
FROM users
GROUP BY country
HAVING COUNT(*) > 1;`,
    runs: true,
    result: "UK 2, US 2",
    why: <>Textbook: group, then filter groups with an aggregate in HAVING. (DE and FR have one user each.)</>,
  },
  {
    sql: `SELECT name, COUNT(*)
FROM users
GROUP BY country;`,
    runs: false,
    bad: 1,
    error: 'column "users.name" must appear in the GROUP BY clause or be used in an aggregate function',
    why: <>After GROUP BY there is one row per country, but a country has several names. Which one should SELECT show? SQL refuses to guess.</>,
  },
  {
    sql: `SELECT country
FROM users
WHERE COUNT(*) > 1
GROUP BY country;`,
    runs: false,
    bad: 3,
    error: "aggregate functions are not allowed in WHERE",
    why: <>WHERE runs before GROUP BY, so there are no groups to count yet. Move the condition to HAVING.</>,
  },
  {
    sql: `SELECT order_id, amount * 2 AS doubled
FROM orders
ORDER BY doubled DESC;`,
    runs: true,
    result: "10 rows, order 110 (280) first",
    why: <>ORDER BY runs after SELECT, so the alias is visible.</>,
  },
  {
    sql: `SELECT order_id,
       ROW_NUMBER() OVER (ORDER BY amount DESC) AS rn
FROM orders
WHERE rn <= 3;`,
    runs: false,
    bad: 4,
    error: 'column "rn" does not exist',
    why: (
      <>
        Window functions are computed in SELECT (stage 6), after WHERE. Even writing the function itself in WHERE fails (&quot;window functions are not
        allowed in WHERE&quot;). Wrap it in a subquery or CTE, or use <code>QUALIFY</code> where supported.
      </>
    ),
  },
  {
    sql: `SELECT DISTINCT country
FROM users
ORDER BY name;`,
    runs: false,
    bad: 3,
    error: "for SELECT DISTINCT, ORDER BY expressions must appear in select list",
    why: <>DISTINCT collapses rows before ORDER BY runs. After that, a country has no single name to sort by.</>,
  },
  {
    sql: `SELECT user_id, SUM(amount)
FROM orders
GROUP BY user_id
HAVING amount > 100;`,
    runs: false,
    bad: 4,
    error: 'column "orders.amount" must appear in the GROUP BY clause or be used in an aggregate function',
    why: <>HAVING sees groups, not rows. Use an aggregate (<code>SUM(amount) &gt; 100</code>) or move a row filter to WHERE.</>,
  },
  {
    sql: `-- user_id is the PRIMARY KEY of users
SELECT *
FROM users
GROUP BY user_id;`,
    runs: true,
    result: "6 rows, one per user",
    why: (
      <>
        PostgreSQL knows every column of <code>users</code> is functionally dependent on its primary key, so grouping by the key makes the other
        columns unambiguous. (Many other databases still reject it.)
      </>
    ),
  },
];

export function WillItRun() {
  const [answers, setAnswers] = useState<(boolean | null)[]>(() => PUZZLES.map(() => null));
  const [i, setI] = useState(0);
  const p = PUZZLES[i];
  const a = answers[i];
  const answered = a !== null;
  const correct = answered && a === p.runs;
  const score = answers.filter((x, k) => x !== null && x === PUZZLES[k].runs).length;
  const nDone = answers.filter((x) => x !== null).length;
  const finished = nDone === PUZZLES.length;

  function answer(v: boolean) {
    if (answered) return;
    setAnswers(answers.map((x, k) => (k === i ? v : x)));
  }

  return (
    <Figure
      title="Game: will it run?"
      caption="Each query targets the users and orders tables above, in PostgreSQL. Decide before you click, then read why. Everything here follows from the execution order."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1.5">
            {PUZZLES.map((q, k) => {
              const x = answers[k];
              const ok = x !== null && x === q.runs;
              return (
                <button
                  key={k}
                  type="button"
                  aria-label={`Question ${k + 1}`}
                  onClick={() => setI(k)}
                  className={`size-6 rounded-full font-mono text-[11px] font-bold ring-2 transition-all ${k === i ? "ring-indigo-500" : "ring-transparent"} ${
                    x === null ? "bg-zinc-200 text-zinc-600" : ok ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                  }`}
                >
                  {k + 1}
                </button>
              );
            })}
          </div>
          <div className="flex-1" />
          <span className="font-mono text-[13px] font-semibold text-zinc-700">
            Score {score} / {nDone}
          </span>
          <Button
            variant="ghost"
            onClick={() => {
              setAnswers(PUZZLES.map(() => null));
              setI(0);
            }}
          >
            Restart
          </Button>
          <Button variant="primary" onClick={() => setI((i + 1) % PUZZLES.length)}>
            Next →
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <SqlView
            code={p.sql}
            title={`Query ${i + 1} of ${PUZZLES.length}`}
            bad={answered && p.bad ? [p.bad] : []}
          />
        </div>
        <div className="flex flex-col gap-3">
          {!answered ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-4">
              <div className="text-[13.5px] font-medium text-zinc-600">Does this query run?</div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => answer(true)}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-emerald-500"
                >
                  ✓ Runs
                </button>
                <button
                  type="button"
                  onClick={() => answer(false)}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-rose-500"
                >
                  ✗ Error
                </button>
              </div>
            </div>
          ) : (
            <div className="pi-pop space-y-3">
              <div className={`rounded-xl px-3.5 py-2 text-[13.5px] font-semibold ${correct ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
                {correct ? "Correct!" : "Not quite."} It {p.runs ? "runs" : "fails"}.
              </div>
              {p.runs ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2 font-mono text-[12.5px] text-emerald-900">
                  ✓ {p.result}
                </div>
              ) : (
                <ErrorBox message={p.error} />
              )}
              <p className="text-[14px] leading-relaxed text-zinc-700">{p.why}</p>
            </div>
          )}
          {finished && (
            <div className="rounded-xl bg-indigo-50 px-3.5 py-2 text-[13.5px] font-medium text-indigo-900">
              Final score: {score} / {PUZZLES.length}. {score >= 7 ? "Interview-ready." : "Replay the pipeline above and try again."}
            </div>
          )}
        </div>
      </div>
    </Figure>
  );
}

export { USERS as QEO_USERS, ORDERS as QEO_ORDERS };
export function QeoTables() {
  return (
    <div className="my-6 grid gap-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <SqlTable title="users" cols={[{ key: "user_id" }, { key: "name" }, { key: "country" }]} rows={USERS} dense />
      <SqlTable
        title="orders"
        cols={[{ key: "order_id" }, { key: "user_id", align: "right" }, { key: "amount", align: "right" }, { key: "status" }]}
        rows={ORDERS}
        dense
      />
    </div>
  );
}
