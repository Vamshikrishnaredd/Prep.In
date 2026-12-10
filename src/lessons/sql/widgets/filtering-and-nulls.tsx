"use client";

import { useState, type ReactNode } from "react";
import { Segmented, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { C } from "@/components/viz/colors";
import { and3, cmp3, groupBy, not3, or3, orderBy, type Row, type TV, type Val } from "./_engine";
import { MovingTable, NullTag, SqlTable, SqlView, TruthBadge, fmtVal, groupColor, type ColSpec, type MRow, type RowState } from "./_shared";

const tvState = (v: TV): RowState => (v === true ? "keep" : v === false ? "out" : "unk");
const tvName = (v: TV) => (v === true ? "TRUE" : v === false ? "FALSE" : "UNKNOWN");

// ------------------------------------------------------------------
// 1. Three-valued logic truth tables
// ------------------------------------------------------------------

const TVS: TV[] = [true, false, null];
type LogicOp = "AND" | "OR" | "NOT";

function apply(op: LogicOp, a: TV, b: TV): TV {
  return op === "AND" ? and3(a, b) : op === "OR" ? or3(a, b) : not3(a);
}

/** Replace each UNKNOWN by both TRUE and FALSE and evaluate every combination. */
function expansions(op: LogicOp, a: TV, b: TV): { a: boolean; b: boolean; r: boolean }[] {
  const as = a === null ? [true, false] : [a];
  const bs = op === "NOT" ? [false] : b === null ? [true, false] : [b];
  return as.flatMap((x) => bs.map((y) => ({ a: x, b: y, r: apply(op, x, y) as boolean })));
}

export function TruthTables() {
  const [op, setOp] = useState<LogicOp>("AND");
  const [sel, setSel] = useState<[number, number]>([2, 1]);
  const a = TVS[sel[0]];
  const b = op === "NOT" ? null : TVS[sel[1]];
  const r = apply(op, a, b);
  const ex = expansions(op, a, b);
  const hasUnknown = a === null || (op !== "NOT" && b === null);
  const agree = ex.every((e) => e.r === ex[0].r);

  const explain: ReactNode = !hasUnknown ? (
    <>Both inputs are known, so this is ordinary two-valued logic.</>
  ) : agree ? (
    <>
      Every way of filling in the unknown gives <strong>{ex[0].r ? "TRUE" : "FALSE"}</strong>, so SQL can answer with certainty even though it
      doesn&apos;t know the missing value.{" "}
      {op === "AND" && !ex[0].r && <>One FALSE is enough to make AND false.</>}
      {op === "OR" && ex[0].r && <>One TRUE is enough to make OR true.</>}
    </>
  ) : (
    <>
      Filling in the unknown as TRUE and as FALSE gives <strong>different answers</strong>, so the honest result is <strong>UNKNOWN</strong>. In a
      WHERE clause, UNKNOWN behaves like FALSE: the row is dropped.
    </>
  );

  const label = op === "NOT" ? `NOT ${tvName(a)}` : `${tvName(a)} ${op} ${tvName(b)}`;

  return (
    <Figure
      title="Three-valued logic, decoded"
      caption={
        <>
          Click any cell. Read UNKNOWN as &quot;TRUE or FALSE, we don&apos;t know which&quot;: the panel tries both values. If every possibility agrees,
          that&apos;s the answer; if they disagree, the answer is UNKNOWN. That one trick reproduces every entry of the table.
        </>
      }
      controls={
        <Segmented
          label="Operator"
          value={op}
          onChange={(v) => {
            setOp(v);
            if (v === "NOT") setSel([sel[0], 0]);
          }}
          options={[
            { value: "AND", label: "AND" },
            { value: "OR", label: "OR" },
            { value: "NOT", label: "NOT" },
          ]}
        />
      }
    >
      <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-1.5 font-mono text-[12px]">
            <thead>
              <tr>
                <th className="px-2 text-[11px] font-semibold text-zinc-400">{op === "NOT" ? "A" : "A \\ B"}</th>
                {op === "NOT" ? (
                  <th className="px-2 text-[11px] font-semibold text-zinc-500">NOT A</th>
                ) : (
                  TVS.map((v, j) => (
                    <th key={j} className="px-1 text-center">
                      <TruthBadge v={v} size="sm" />
                    </th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {TVS.map((va, i) => (
                <tr key={i}>
                  <th className="pr-1 text-right">
                    <TruthBadge v={va} size="sm" />
                  </th>
                  {(op === "NOT" ? [null] : TVS).map((vb, j) => {
                    const on = sel[0] === i && (op === "NOT" || sel[1] === j);
                    const res = apply(op, va, vb);
                    return (
                      <td key={j}>
                        <button
                          type="button"
                          onClick={() => setSel([i, j])}
                          className={`flex h-12 w-24 items-center justify-center rounded-xl border-2 transition-all duration-200 ${
                            on ? "scale-105 border-indigo-500 bg-indigo-50 shadow-md" : "border-zinc-200 bg-white hover:border-indigo-300"
                          }`}
                        >
                          <TruthBadge v={res} />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[14px] font-semibold text-zinc-800">
            {label} = <TruthBadge v={r} />
          </div>
          {hasUnknown && (
            <div key={`${op}${sel.join()}`} className="pi-pop space-y-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Try every value for the unknown</div>
              {ex.map((e, k) => (
                <div key={k} className="flex flex-wrap items-center gap-1.5 font-mono text-[12px]">
                  {op === "NOT" ? (
                    <>
                      NOT <TruthBadge v={e.a} size="sm" />
                    </>
                  ) : (
                    <>
                      <TruthBadge v={e.a} size="sm" /> {op} <TruthBadge v={e.b} size="sm" />
                    </>
                  )}
                  <span className="text-zinc-400">→</span>
                  <TruthBadge v={e.r} size="sm" />
                </div>
              ))}
              <div className={`pt-1 text-[12.5px] font-semibold ${agree ? "text-emerald-700" : "text-amber-700"}`}>
                {agree ? "All agree → the result is certain." : "They disagree → UNKNOWN."}
              </div>
            </div>
          )}
          <Narration>{explain}</Narration>
          <div
            className={`rounded-lg px-3 py-1.5 text-[12.5px] font-semibold ${r === true ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}
          >
            In <code>WHERE {label.replaceAll("UNKNOWN", "NULL")}</code> the row is {r === true ? "kept" : "filtered out"}.
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. WHERE playground over a table with NULLs
// ------------------------------------------------------------------

type U = { user_id: number; name: string; country: string | null; age: number | null; referrer_id: number | null };
const USERS: U[] = [
  { user_id: 1, name: "Ana", country: "US", age: 34, referrer_id: null },
  { user_id: 2, name: "Ben", country: "UK", age: null, referrer_id: 1 },
  { user_id: 3, name: "Chen", country: null, age: 28, referrer_id: 1 },
  { user_id: 4, name: "Dara", country: "US", age: null, referrer_id: null },
  { user_id: 5, name: "Eli", country: "DE", age: 41, referrer_id: 3 },
  { user_id: 6, name: "Fay", country: null, age: null, referrer_id: 2 },
  { user_id: 7, name: "Gus", country: "UK", age: 25, referrer_id: null },
];

type Pred = { id: string; sql: string; f: (u: U) => TV };
const PREDS: Pred[] = [
  { id: "age>30", sql: "age > 30", f: (u) => cmp3(u.age, ">", 30) },
  { id: "age<=30", sql: "age <= 30", f: (u) => cmp3(u.age, "<=", 30) },
  { id: "us", sql: "country = 'US'", f: (u) => cmp3(u.country, "=", "US") },
  { id: "notus", sql: "country <> 'US'", f: (u) => cmp3(u.country, "<>", "US") },
  { id: "refnull", sql: "referrer_id IS NULL", f: (u) => u.referrer_id === null },
  { id: "eqnull", sql: "age = NULL", f: () => null },
  { id: "coalesce", sql: "COALESCE(age, 0) > 30", f: (u) => (u.age ?? 0) > 30 },
  { id: "isdistinct", sql: "country IS DISTINCT FROM 'US'", f: (u) => u.country !== "US" },
];
const predById = (id: string) => PREDS.find((p) => p.id === id) ?? PREDS[0];

type Comb = "none" | "AND" | "OR";

export function WherePlayground() {
  const [pa, setPa] = useState("age>30");
  const [comb, setComb] = useState<Comb>("none");
  const [pb, setPb] = useState("us");
  const [neg, setNeg] = useState(false);
  const A = predById(pa);
  const B = predById(pb);

  const inner = (u: U): TV => (comb === "none" ? A.f(u) : comb === "AND" ? and3(A.f(u), B.f(u)) : or3(A.f(u), B.f(u)));
  const full = (u: U): TV => (neg ? not3(inner(u)) : inner(u));
  const res = USERS.map(full);
  const nT = res.filter((v) => v === true).length;
  const nF = res.filter((v) => v === false).length;
  const nU = res.filter((v) => v === null).length;
  const keptPos = USERS.filter((u) => inner(u) === true).length;
  const keptNeg = USERS.filter((u) => not3(inner(u)) === true).length;

  const cond = comb === "none" ? A.sql : `${A.sql} ${comb} ${B.sql}`;
  const where = neg ? `NOT (${cond})` : cond;
  const sql = `SELECT *\nFROM users\nWHERE ${where};`;

  const cols: ColSpec[] = [
    { key: "user_id", label: "id" },
    { key: "name" },
    { key: "country" },
    { key: "age", align: "right" },
    { key: "referrer_id", label: "referrer_id", align: "right" },
    { key: "_a", label: "A", align: "center", render: (_, r) => <TruthBadge v={A.f(r as unknown as U)} size="sm" /> },
    ...(comb === "none"
      ? []
      : [{ key: "_b", label: "B", align: "center" as const, render: (_: Val, r: Row) => <TruthBadge v={B.f(r as unknown as U)} size="sm" /> }]),
    { key: "_w", label: "WHERE", align: "center", fresh: true, render: (_, r) => <TruthBadge v={full(r as unknown as U)} size="sm" /> },
  ];

  const story =
    pa === "eqnull" || (comb !== "none" && pb === "eqnull")
      ? "age = NULL compares with an unknown value, so it is UNKNOWN for every row, including the rows where age IS NULL. Nothing equals NULL; use IS NULL."
      : nU === 0
        ? "Every row evaluates to TRUE or FALSE here, so ordinary logic applies. Now try a predicate on age or country, which contain NULLs."
        : neg
          ? `NOT flips TRUE and FALSE, but NOT UNKNOWN is still UNKNOWN. The ${nU} amber row${nU === 1 ? "" : "s"} vanish from both WHERE p and WHERE NOT p: ${keptPos} + ${keptNeg} = ${keptPos + keptNeg}, not 7.`
          : `${nU} row${nU === 1 ? "" : "s"} evaluate${nU === 1 ? "s" : ""} to UNKNOWN (amber). WHERE keeps only TRUE, so they are dropped exactly like FALSE rows. Toggle NOT to see that they don't come back.`;

  return (
    <Figure
      title="WHERE playground: only TRUE survives"
      caption={
        <>
          Build a WHERE clause from two predicates. Each row shows what A, B and the whole condition evaluate to. Red rows are FALSE, amber rows are
          UNKNOWN; both are removed. The &quot;p + NOT p&quot; readout exposes rows that belong to neither side.
        </>
      }
      controls={
        <div className="space-y-3">
          <Segmented size="sm" label="Predicate A" value={pa} onChange={setPa} options={PREDS.map((p) => ({ value: p.id, label: p.sql }))} />
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              size="sm"
              label="Combine with B"
              value={comb}
              onChange={setComb}
              options={[
                { value: "none", label: "—" },
                { value: "AND", label: "AND" },
                { value: "OR", label: "OR" },
              ]}
            />
            <Toggle label="Wrap in NOT ( … )" checked={neg} onChange={setNeg} />
          </div>
          {comb !== "none" && (
            <Segmented size="sm" label="Predicate B" value={pb} onChange={setPb} options={PREDS.map((p) => ({ value: p.id, label: p.sql }))} />
          )}
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <SqlView code={sql} active={[3]} title="Query" />
        <Readouts cols={2}>
          <Readout label="TRUE (kept)" value={nT} color={C.green} />
          <Readout label="FALSE" value={nF} color={C.red} />
          <Readout label="UNKNOWN" value={nU} color={C.yellow} />
          <Readout label="p + NOT p" value={`${keptPos} + ${keptNeg} = ${keptPos + keptNeg}`} sub="of 7 rows" />
        </Readouts>
      </div>
      <div className="mt-4">
        <SqlTable cols={cols} rows={USERS} state={(r) => tvState(full(r as unknown as U))} title="users" badge={`${nT} of 7 rows returned`} />
      </div>
      <div className="mt-3">
        <Narration>{story}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. The NOT IN trap
// ------------------------------------------------------------------

const NI_USERS = [
  { user_id: 1, name: "Ana" },
  { user_id: 2, name: "Ben" },
  { user_id: 3, name: "Chen" },
  { user_id: 4, name: "Dara" },
  { user_id: 5, name: "Eli" },
];
type Method = "notin" | "notexists" | "anti";
const METHOD_LABEL: Record<Method, string> = { notin: "NOT IN", notexists: "NOT EXISTS", anti: "LEFT JOIN … IS NULL" };
const METHOD_SQL: Record<Method, string> = {
  notin: `SELECT u.*
FROM users u
WHERE u.user_id NOT IN (SELECT b.user_id
                        FROM banned b);`,
  notexists: `SELECT u.*
FROM users u
WHERE NOT EXISTS (SELECT 1
                  FROM banned b
                  WHERE b.user_id = u.user_id);`,
  anti: `SELECT u.*
FROM users u
LEFT JOIN banned b ON b.user_id = u.user_id
WHERE b.user_id IS NULL;`,
};

function evalMethod(m: Method, uid: number, banned: (number | null)[]): TV {
  if (m === "notin") return banned.reduce<TV>((acc, b) => and3(acc, cmp3(uid, "<>", b)), true);
  if (m === "notexists") return !banned.some((b) => cmp3(b, "=", uid) === true);
  return !banned.some((b) => b === uid);
}

export function NotInTrap() {
  const [withNull, setWithNull] = useState(true);
  const [method, setMethod] = useState<Method>("notin");
  const [pick, setPick] = useState(2);
  const banned: (number | null)[] = withNull ? [2, 4, null] : [2, 4];
  const u = NI_USERS[pick];
  const counts = (["notin", "notexists", "anti"] as Method[]).map((m) => NI_USERS.filter((x) => evalMethod(m, x.user_id, banned) === true).length);
  const res = evalMethod(method, u.user_id, banned);

  const cols: ColSpec[] = [
    { key: "user_id" },
    { key: "name" },
    ...(["notin", "notexists", "anti"] as Method[]).map((m) => ({
      key: `_${m}`,
      label: METHOD_LABEL[m].replace("LEFT JOIN … IS NULL", "anti-join"),
      align: "center" as const,
      render: (_: Val, r: Row) => <TruthBadge v={evalMethod(m, r.user_id as number, banned)} size="sm" />,
    })),
  ];

  let chain: ReactNode;
  if (method === "notin") {
    const terms = banned.map((b) => cmp3(u.user_id, "<>", b));
    chain = (
      <div className="space-y-2">
        <div className="font-mono text-[13px] text-zinc-700">
          {u.user_id} NOT IN ({banned.map((b) => (b === null ? "NULL" : b)).join(", ")}) means
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[12.5px]">
          {banned.map((b, k) => (
            <span key={k} className="pi-pop inline-flex items-center gap-1.5">
              {k > 0 && <span className="font-semibold text-violet-700">AND</span>}
              <span className="rounded-md bg-white px-1.5 py-0.5 ring-1 ring-zinc-200">
                {u.user_id} &lt;&gt; {b === null ? <NullTag /> : b}
              </span>
              <TruthBadge v={terms[k]} size="sm" />
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2 font-mono text-[12.5px]">
          <span className="text-zinc-400">⇒</span> <TruthBadge v={res} />
        </div>
      </div>
    );
  } else if (method === "notexists") {
    chain = (
      <div className="space-y-2">
        <div className="text-[13px] text-zinc-700">
          Does any banned row satisfy <code>b.user_id = {u.user_id}</code>? Only a TRUE match counts.
        </div>
        <div className="flex flex-wrap gap-1.5 font-mono text-[12.5px]">
          {banned.map((b, k) => (
            <span key={k} className="pi-pop inline-flex items-center gap-1.5 rounded-md bg-white px-1.5 py-0.5 ring-1 ring-zinc-200">
              {b === null ? <NullTag /> : b} = {u.user_id} <TruthBadge v={cmp3(b, "=", u.user_id)} size="sm" />
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
          EXISTS is <TruthBadge v={!res} size="sm" /> so NOT EXISTS is <TruthBadge v={res} size="sm" />
          <span className="text-zinc-500">(EXISTS is never UNKNOWN)</span>
        </div>
      </div>
    );
  } else {
    const match = banned.filter((b) => b === u.user_id);
    chain = (
      <div className="space-y-2 text-[13px] text-zinc-700">
        <div>
          LEFT JOIN finds {match.length ? <strong>a matching banned row</strong> : <strong>no matching banned row</strong>} for user {u.user_id}
          {match.length ? `, so b.user_id = ${u.user_id}.` : ", so the row is padded and b.user_id is NULL."}
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[12.5px]">
          b.user_id IS NULL → <TruthBadge v={res} size="sm" />
        </div>
      </div>
    );
  }

  const story =
    method === "notin" && withNull
      ? `With a NULL in the list, x NOT IN (…) can never be TRUE: for non-banned users the last comparison, x <> NULL, is UNKNOWN, and TRUE AND UNKNOWN is UNKNOWN. The query returns 0 rows, silently.`
      : method === "notin"
        ? "Without NULLs, NOT IN works as expected: users 1, 3 and 5. Now add the NULL back: one bad row in the subquery wipes out the whole result."
        : method === "notexists"
          ? "NOT EXISTS only asks whether some row matched with TRUE. A NULL row produces UNKNOWN, which isn't a match, so it is harmless. Same 3 users with or without the NULL."
          : "The anti-join keeps users whose join found no partner (NULL-padded). NULL keys never match, so the NULL in banned is harmless here too.";

  return (
    <Figure
      title="The NOT IN trap"
      caption={
        <>
          Click a user to see how each method evaluates them, and toggle the NULL in <code>banned</code>. With the NULL present, NOT IN returns nothing
          while NOT EXISTS and the anti-join keep working. Imagine this as &quot;users not in the churned list&quot; in a production dashboard.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="Explain method"
              value={method}
              onChange={setMethod}
              options={(["notin", "notexists", "anti"] as Method[]).map((m) => ({ value: m, label: METHOD_LABEL[m] }))}
            />
            <Toggle label="banned contains a NULL" checked={withNull} onChange={setWithNull} />
          </div>
          <Readouts cols={3}>
            <Readout label="NOT IN returns" value={`${counts[0]} rows`} color={counts[0] === 0 ? C.red : C.green} />
            <Readout label="NOT EXISTS returns" value={`${counts[1]} rows`} color={C.green} />
            <Readout label="Anti-join returns" value={`${counts[2]} rows`} color={C.green} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,0.7fr)]">
        <SqlTable
          title="users  (click a row)"
          cols={cols}
          rows={NI_USERS}
          onRowClick={setPick}
          state={(r, i) => (i === pick ? "focus" : undefined)}
          badge=""
        />
        <SqlTable
          title="banned"
          cols={[{ key: "user_id" }]}
          rows={banned.map((b) => ({ user_id: b }))}
          state={(r) => (r.user_id === null ? "hit" : undefined)}
          rowKey={(r, i) => `${i}${r.user_id}`}
        />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <SqlView code={METHOD_SQL[method]} title={METHOD_LABEL[method]} />
        <div key={`${method}${pick}${withNull}`} className="pi-pop rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
            <span>
              User {u.user_id} ({u.name})
            </span>
            <span className={res === true ? "text-emerald-700" : "text-rose-700"}>{res === true ? "returned" : "not returned"}</span>
          </div>
          {chain}
        </div>
      </div>
      <div className="mt-3">
        <Narration>{story}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. NULLs in aggregates, ORDER BY and GROUP BY
// ------------------------------------------------------------------

type Review = { review_id: number; product: string; rating: number | null };
const REVIEWS: Review[] = [
  { review_id: 1, product: "mug", rating: 5 },
  { review_id: 2, product: "mug", rating: null },
  { review_id: 3, product: "lamp", rating: 3 },
  { review_id: 4, product: "lamp", rating: 4 },
  { review_id: 5, product: "desk", rating: null },
  { review_id: 6, product: "desk", rating: 4 },
  { review_id: 7, product: "chair", rating: null },
  { review_id: 8, product: "chair", rating: 2 },
];

type AggId = "countstar" | "count" | "countdistinct" | "sum" | "avg" | "avgcoalesce" | "max";
type AggDef = { id: AggId; sql: string; contrib: (r: Review, i: number) => Val | "skip" | "dup"; result: string; formula: string };

const nn = REVIEWS.filter((r) => r.rating !== null).map((r) => r.rating as number);
const sumNN = nn.reduce((a, b) => a + b, 0);
const firstIdx = new Map<number, number>();
REVIEWS.forEach((r, i) => {
  if (r.rating !== null && !firstIdx.has(r.rating)) firstIdx.set(r.rating, i);
});

const AGGS: AggDef[] = [
  { id: "countstar", sql: "COUNT(*)", contrib: () => 1, result: String(REVIEWS.length), formula: `counts rows: ${REVIEWS.length}` },
  { id: "count", sql: "COUNT(rating)", contrib: (r) => (r.rating === null ? "skip" : 1), result: String(nn.length), formula: `counts non-NULL values: ${nn.length}` },
  {
    id: "countdistinct",
    sql: "COUNT(DISTINCT rating)",
    contrib: (r, i) => (r.rating === null ? "skip" : firstIdx.get(r.rating) === i ? 1 : "dup"),
    result: String(firstIdx.size),
    formula: `distinct non-NULL values {${[...firstIdx.keys()].join(", ")}}: ${firstIdx.size}`,
  },
  { id: "sum", sql: "SUM(rating)", contrib: (r) => (r.rating === null ? "skip" : r.rating), result: String(sumNN), formula: `${nn.join(" + ")} = ${sumNN}` },
  {
    id: "avg",
    sql: "AVG(rating)",
    contrib: (r) => (r.rating === null ? "skip" : r.rating),
    result: String(+(sumNN / nn.length).toFixed(2)),
    formula: `${sumNN} / ${nn.length} non-NULL = ${+(sumNN / nn.length).toFixed(2)}`,
  },
  {
    id: "avgcoalesce",
    sql: "AVG(COALESCE(rating, 0))",
    contrib: (r) => r.rating ?? 0,
    result: String(+(sumNN / REVIEWS.length).toFixed(2)),
    formula: `${sumNN} / ${REVIEWS.length} rows = ${+(sumNN / REVIEWS.length).toFixed(2)}`,
  },
  { id: "max", sql: "MAX(rating)", contrib: (r) => (r.rating === null ? "skip" : r.rating), result: String(Math.max(...nn)), formula: `largest non-NULL value: ${Math.max(...nn)}` },
];

type NullMode = "agg" | "order" | "group";

function groupedRows(groups: { key: Val; rows: Review[] }[]): MRow[] {
  const out: MRow[] = [];
  let s = 0;
  for (let gi = 0; gi < groups.length; gi++) {
    for (const r of groups[gi].rows) {
      out.push({ key: `r${r.review_id}`, slot: s, cells: r, color: groupColor(gi) });
      s += 1;
    }
    s += 0.3;
  }
  return out;
}

export function NullAggregates() {
  const [mode, setMode] = useState<NullMode>("agg");
  const [aggId, setAggId] = useState<AggId>("avg");
  const [dir, setDir] = useState<"ASC" | "DESC">("ASC");
  const [nulls, setNulls] = useState<"default" | "first" | "last">("default");
  const A = AGGS.find((a) => a.id === aggId) ?? AGGS[0];

  const baseCols: ColSpec[] = [{ key: "review_id", label: "id" }, { key: "product" }, { key: "rating", align: "right" }];

  let body: ReactNode;
  let sql: string;
  let story: ReactNode;
  if (mode === "agg") {
    sql = `SELECT ${A.sql}\nFROM reviews;`;
    const cols: ColSpec[] = [
      ...baseCols,
      {
        key: "_c",
        label: "contributes",
        align: "right",
        fresh: true,
        render: (_, r) => {
          const c = A.contrib(r as unknown as Review, (r.review_id as number) - 1);
          return c === "skip" ? <span className="text-zinc-400">skipped</span> : c === "dup" ? <span className="text-zinc-400">duplicate</span> : fmtVal(c);
        },
      },
    ];
    body = (
      <SqlTable
        title="reviews"
        cols={cols}
        rows={REVIEWS}
        state={(r) => {
          const c = A.contrib(r as unknown as Review, (r.review_id as number) - 1);
          return c === "skip" || c === "dup" ? "dim" : "hit";
        }}
      />
    );
    story = (
      <>
        <code>{A.sql}</code> = <strong>{A.result}</strong>: {A.formula}.{" "}
        {aggId === "avg" && <>AVG divides by the number of non-NULL values (5), not by the number of rows (8).</>}
        {aggId === "avgcoalesce" && <>Treating missing ratings as 0 drags the average down. Only do this if missing really means zero.</>}
        {aggId === "countstar" && <>COUNT(*) counts rows, NULLs included. It is the only aggregate that doesn&apos;t look at values.</>}
        {aggId === "count" && <>COUNT(column) skips NULLs. COUNT(*) − COUNT(rating) = 3 is the number of missing ratings.</>}
        {aggId === "countdistinct" && <>NULL is not counted as a distinct value, and duplicates count once.</>}
        {aggId === "sum" && <>NULLs are skipped, not treated as 0. (If every value were NULL, or there were no rows, SUM would return NULL, not 0.)</>}
        {aggId === "max" && <>MIN and MAX also ignore NULLs.</>}
      </>
    );
  } else if (mode === "order") {
    const desc = dir === "DESC";
    const sorted = orderBy(REVIEWS, [
      { get: (r) => r.rating, desc, nulls: nulls === "default" ? undefined : nulls },
      { get: (r) => r.review_id },
    ]);
    const slot = new Map(sorted.map((r, i) => [r.review_id, i] as [number, number]));
    const rows: MRow[] = REVIEWS.map((r) => ({
      key: `r${r.review_id}`,
      slot: slot.get(r.review_id) ?? 0,
      cells: r,
      color: r.rating === null ? C.yellow : undefined,
    }));
    const nullsSql = nulls === "default" ? "" : ` NULLS ${nulls.toUpperCase()}`;
    sql = `SELECT *\nFROM reviews\nORDER BY rating ${dir}${nullsSql}, review_id;`;
    body = <MovingTable cols={baseCols.map((c) => ({ ...c, w: 110 }))} rows={rows} rowH={30} title="result" />;
    const nullsFirst = nulls === "default" ? desc : nulls === "first";
    story = (
      <>
        NULLs land <strong>{nullsFirst ? "first" : "last"}</strong>.{" "}
        {nulls === "default" ? (
          <>
            PostgreSQL (and Oracle) sort NULL as if it were larger than every value: last in ASC, first in DESC. MySQL, SQLite and SQL Server do the
            opposite. Write <code>NULLS FIRST/LAST</code> to make it explicit; a &quot;top ratings&quot; query with <code>DESC</code> otherwise shows
            the unrated items on top.
          </>
        ) : (
          <>An explicit NULLS {nulls.toUpperCase()} overrides the default and makes the query portable in intent.</>
        )}
      </>
    );
  } else {
    const groups = groupBy(REVIEWS, (r) => r.rating);
    const rows = groupedRows(groups);
    sql = `SELECT rating,\n       COUNT(*)      AS n,\n       COUNT(rating) AS n_rated\nFROM reviews\nGROUP BY rating\nORDER BY rating;`;
    const result = groups.map((g) => ({ rating: g.key, n: g.rows.length, n_rated: g.rows.filter((r) => r.rating !== null).length }));
    body = (
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <MovingTable cols={baseCols.map((c) => ({ ...c, w: 96 }))} rows={rows} title="rows sorted into groups" />
        <SqlTable
          title="result"
          cols={[{ key: "rating", align: "right" }, { key: "n", align: "right" }, { key: "n_rated", align: "right", fresh: true }]}
          rows={result}
          rowTint={(_, i) => groupColor(i)}
        />
      </div>
    );
    story = (
      <>
        Even though <code>NULL = NULL</code> is UNKNOWN, GROUP BY puts all NULLs into <strong>one</strong> group (as do DISTINCT, UNION and
        PARTITION BY: they treat NULLs as &quot;not distinct&quot;). Notice <code>n_rated</code> = 0 for that group: COUNT(rating) counts no NULLs.
      </>
    );
  }

  return (
    <Figure
      title="NULLs in aggregates, sorting and grouping"
      caption="Pick an aggregate and watch which rows contribute (highlighted) and which are skipped (faded). Then switch tabs to see where NULLs sort and how they group."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Show"
            value={mode}
            onChange={setMode}
            options={[
              { value: "agg", label: "Aggregates" },
              { value: "order", label: "ORDER BY" },
              { value: "group", label: "GROUP BY" },
            ]}
          />
          {mode === "agg" && <Segmented size="sm" label="Expression" value={aggId} onChange={setAggId} options={AGGS.map((a) => ({ value: a.id, label: a.sql }))} />}
          {mode === "order" && (
            <div className="flex flex-wrap gap-4">
              <Segmented
                size="sm"
                label="Direction"
                value={dir}
                onChange={setDir}
                options={[
                  { value: "ASC", label: "ASC" },
                  { value: "DESC", label: "DESC" },
                ]}
              />
              <Segmented
                size="sm"
                label="NULL placement"
                value={nulls}
                onChange={setNulls}
                options={[
                  { value: "default", label: "default" },
                  { value: "first", label: "NULLS FIRST" },
                  { value: "last", label: "NULLS LAST" },
                ]}
              />
            </div>
          )}
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-3">
          <SqlView code={sql} title="Query" />
          {mode === "agg" && (
            <div key={aggId} className="pi-pop rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3">
              <div className="font-mono text-[12px] text-indigo-700">{A.sql}</div>
              <div className="font-mono text-[26px] font-bold text-indigo-900">{A.result}</div>
            </div>
          )}
        </div>
        <div className="min-w-0">{body}</div>
      </div>
      <div className="mt-3">
        <Narration>{story}</Narration>
      </div>
    </Figure>
  );
}
