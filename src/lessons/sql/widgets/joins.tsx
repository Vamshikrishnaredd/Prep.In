"use client";

import { useState, type ReactNode } from "react";
import { Button, Segmented, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { cmp3, type Row, type TV, type Val } from "./_engine";
import { SqlTable, SqlView, fmtVal, groupColor, tint, type ColSpec } from "./_shared";

// ------------------------------------------------------------------
// 1. Join explorer: two tables, matching lines, result built row by row
// ------------------------------------------------------------------

type JUser = { id: number; name: string };
type JOrder = { order_id: number; user_id: number | null; amount: number };
const J_USERS: JUser[] = [
  { id: 1, name: "Ana" },
  { id: 2, name: "Ben" },
  { id: 3, name: "Cy" },
  { id: 4, name: "Dee" },
];
const J_ORDERS: JOrder[] = [
  { order_id: 101, user_id: 1, amount: 30 },
  { order_id: 102, user_id: 1, amount: 45 },
  { order_id: 103, user_id: 2, amount: 20 },
  { order_id: 104, user_id: 5, amount: 60 },
  { order_id: 105, user_id: null, amount: 15 },
];

type JoinType = "INNER" | "LEFT" | "RIGHT" | "FULL" | "CROSS";
type Ev = { l: number | null; r: number | null };

const matches = (u: JUser, o: JOrder) => cmp3(o.user_id, "=", u.id) === true;

function joinEvents(t: JoinType): Ev[] {
  const ev: Ev[] = [];
  if (t === "CROSS") {
    J_USERS.forEach((_, l) => J_ORDERS.forEach((__, r) => ev.push({ l, r })));
    return ev;
  }
  if (t === "RIGHT") {
    J_ORDERS.forEach((o, r) => {
      const ls = J_USERS.map((u, l) => (matches(u, o) ? l : -1)).filter((l) => l >= 0);
      if (ls.length) ls.forEach((l) => ev.push({ l, r }));
      else ev.push({ l: null, r });
    });
    return ev;
  }
  J_USERS.forEach((u, l) => {
    const rs = J_ORDERS.map((o, r) => (matches(u, o) ? r : -1)).filter((r) => r >= 0);
    if (rs.length) rs.forEach((r) => ev.push({ l, r }));
    else if (t === "LEFT" || t === "FULL") ev.push({ l, r: null });
  });
  if (t === "FULL") {
    J_ORDERS.forEach((o, r) => {
      if (!J_USERS.some((u) => matches(u, o))) ev.push({ l: null, r });
    });
  }
  return ev;
}

const JOIN_SQL: Record<JoinType, string> = {
  INNER: `SELECT u.id, u.name, o.order_id, o.user_id, o.amount
FROM users u
INNER JOIN orders o ON o.user_id = u.id;`,
  LEFT: `SELECT u.id, u.name, o.order_id, o.user_id, o.amount
FROM users u
LEFT JOIN orders o ON o.user_id = u.id;`,
  RIGHT: `SELECT u.id, u.name, o.order_id, o.user_id, o.amount
FROM users u
RIGHT JOIN orders o ON o.user_id = u.id;`,
  FULL: `SELECT u.id, u.name, o.order_id, o.user_id, o.amount
FROM users u
FULL OUTER JOIN orders o ON o.user_id = u.id;`,
  CROSS: `SELECT u.id, u.name, o.order_id, o.user_id, o.amount
FROM users u
CROSS JOIN orders o;          -- no ON: every pair`,
};

function evText(t: JoinType, e: Ev): ReactNode {
  const u = e.l === null ? null : J_USERS[e.l];
  const o = e.r === null ? null : J_ORDERS[e.r];
  if (t === "CROSS") return `${u?.name} is paired with order ${o?.order_id}: CROSS JOIN pairs every user with every order, matching or not.`;
  if (u && o) return `${u.name} (id ${u.id}) matches order ${o.order_id} because o.user_id = ${o.user_id} = u.id. One output row per matching pair.`;
  if (u && !o) return `${u.name} (id ${u.id}) has no orders. ${t} JOIN keeps every user anyway, padding the order columns with NULL.`;
  if (o && o.user_id === null)
    return `Order ${o.order_id} has user_id NULL. NULL = 1, NULL = 2, … are all UNKNOWN, so it matches nobody. ${t} JOIN keeps it with NULL user columns.`;
  return `Order ${o?.order_id} points at user ${o?.user_id}, who doesn't exist. ${t} JOIN keeps every order, padding the user columns with NULL.`;
}

const ROW_H = 30;
// title bar (28) + header row (30) + 3px colored top border
const HEAD_H = 61;

function Venn({ t }: { t: JoinType }) {
  if (t === "CROSS")
    return (
      <svg viewBox="0 0 80 48" className="h-12 w-20" aria-hidden>
        {[0, 1, 2, 3].map((i) =>
          [0, 1, 2, 3, 4].map((j) => <circle key={`${i}${j}`} cx={14 + j * 13} cy={8 + i * 11} r={3.2} fill={C.indigo} opacity={0.75} />),
        )}
      </svg>
    );
  const left = t === "LEFT" || t === "FULL";
  const right = t === "RIGHT" || t === "FULL";
  return (
    <svg viewBox="0 0 80 48" className="h-12 w-20" aria-hidden>
      <defs>
        <clipPath id="vc-l">
          <circle cx={30} cy={24} r={19} />
        </clipPath>
      </defs>
      <circle cx={30} cy={24} r={19} fill={left ? tint(C.blue, 0.45) : "#fff"} stroke={C.blue} strokeWidth={1.5} />
      <circle cx={50} cy={24} r={19} fill={right ? tint(C.orange, 0.45) : "#fff"} stroke={C.orange} strokeWidth={1.5} fillOpacity={right ? 1 : 0} />
      <circle cx={50} cy={24} r={19} clipPath="url(#vc-l)" fill={C.indigo} opacity={0.75} />
      <circle cx={30} cy={24} r={19} fill="none" stroke={C.blue} strokeWidth={1.5} />
    </svg>
  );
}

function MiniTable<T extends Record<string, Val>>({
  title,
  cols,
  rows,
  active,
  matched,
  color,
}: {
  title: string;
  cols: { key: keyof T & string; w: number; align?: "right" }[];
  rows: T[];
  active: number | null;
  matched: (i: number) => boolean;
  color: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white" style={{ borderTop: `3px solid ${color}` }}>
      <div className="flex h-[28px] items-center border-b border-zinc-100 bg-zinc-50/80 px-2.5 font-mono text-[12px] font-semibold text-zinc-700">{title}</div>
      <div className="flex h-[30px] items-center border-b border-zinc-200 font-mono text-[11px] font-semibold text-zinc-500">
        {cols.map((c) => (
          <span key={c.key} className={`px-2 ${c.align === "right" ? "text-right" : ""}`} style={{ width: c.w }}>
            {c.key}
          </span>
        ))}
      </div>
      {rows.map((r, i) => (
        <div
          key={i}
          className={`flex items-center border-b border-zinc-100 font-mono text-[12.5px] tabular-nums transition-colors duration-300 last:border-0 ${
            active === i ? "font-semibold" : matched(i) ? "" : "text-zinc-400"
          }`}
          style={{ height: ROW_H, background: active === i ? tint(color, 0.75) : undefined }}
        >
          {cols.map((c) => (
            <span key={c.key} className={`truncate px-2 ${c.align === "right" ? "text-right" : ""}`} style={{ width: c.w }}>
              {fmtVal(r[c.key] as Val)}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export function JoinExplorer() {
  const [t, setT] = useState<JoinType>("LEFT");
  const events = joinEvents(t);
  const st = useStepper(events.length + 1, { interval: t === "CROSS" ? 450 : 1100 });
  const shown = events.slice(0, st.i);
  const cur = st.i > 0 ? events[st.i - 1] : null;
  const padded = shown.filter((e) => e.l === null || e.r === null).length;

  const rows: Row[] = shown.map((e) => {
    const u = e.l === null ? null : J_USERS[e.l];
    const o = e.r === null ? null : J_ORDERS[e.r];
    return {
      id: u?.id ?? null,
      name: u?.name ?? null,
      order_id: o?.order_id ?? null,
      user_id: o?.user_id ?? null,
      amount: o?.amount ?? null,
      _pl: e.l === null ? 1 : 0,
      _pr: e.r === null ? 1 : 0,
    };
  });
  const padStyle = (r: Row, key: string) => {
    const leftCol = key === "id" || key === "name";
    if ((leftCol && r._pl) || (!leftCol && r._pr)) return { background: "#fef3c7" };
    return undefined;
  };

  const W = 96;
  const yL = (i: number) => HEAD_H + i * ROW_H + ROW_H / 2;
  const allPairs = J_USERS.flatMap((u, l) => J_ORDERS.map((o, r) => ({ l, r, m: matches(u, o) })));

  return (
    <Figure
      title="Join explorer: build the result row by row"
      caption={
        <>
          Faint lines connect rows whose keys match. Press Play: each step emits one output row. Amber cells are NULL padding added by outer joins.
          Watch order 105 (user_id NULL): it never matches anything, not even in a FULL join, because NULL = x is UNKNOWN.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <Segmented
              label="Join type"
              value={t}
              onChange={(v) => {
                setT(v);
                st.reset();
              }}
              options={(["INNER", "LEFT", "RIGHT", "FULL", "CROSS"] as JoinType[]).map((v) => ({ value: v, label: v }))}
            />
            <Venn t={t} />
            <div className="flex-1" />
            <Button size="sm" onClick={() => st.set(events.length)}>
              Show all
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="Output rows" value={`${shown.length} / ${events.length}`} />
            <Readout label="Matched pairs" value={shown.length - padded} color={C.indigo} />
            <Readout label="NULL-padded rows" value={padded} color={C.yellow} />
          </Readouts>
          <StepControls stepper={st} label={st.i === 0 ? "Ready" : `Output row ${st.i} of ${events.length}`} />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <div className="mx-auto grid w-max grid-cols-[150px_96px_230px] items-start">
          <MiniTable
            title="users u"
            cols={[
              { key: "id", w: 50 },
              { key: "name", w: 100 },
            ]}
            rows={J_USERS}
            active={cur?.l ?? null}
            matched={(i) => t === "CROSS" || J_ORDERS.some((o) => matches(J_USERS[i], o)) || t === "LEFT" || t === "FULL"}
            color={C.blue}
          />
          <svg width={W} height={HEAD_H + J_ORDERS.length * ROW_H} className="block" aria-label="Lines between matching rows">
            {allPairs
              .filter((p) => p.m)
              .map((p) => (
                <line key={`m${p.l}-${p.r}`} x1={0} y1={yL(p.l)} x2={W} y2={yL(p.r)} stroke={C.indigo} strokeOpacity={0.22} strokeWidth={1.5} />
              ))}
            {cur && cur.l !== null && cur.r !== null && (
              <line key={`c${st.i}`} className="pi-pop" x1={0} y1={yL(cur.l)} x2={W} y2={yL(cur.r)} stroke={C.indigo} strokeWidth={3} />
            )}
            {cur && cur.l !== null && cur.r === null && (
              <g className="pi-pop" key={`pl${st.i}`}>
                <line x1={0} y1={yL(cur.l)} x2={W / 2} y2={yL(cur.l)} stroke={C.yellow} strokeWidth={3} strokeDasharray="4 3" />
                <text x={W / 2 + 4} y={yL(cur.l) + 4} fontSize={11} fontWeight={700} fill={C.yellow}>
                  NULL
                </text>
              </g>
            )}
            {cur && cur.l === null && cur.r !== null && (
              <g className="pi-pop" key={`pr${st.i}`}>
                <line x1={W / 2} y1={yL(cur.r)} x2={W} y2={yL(cur.r)} stroke={C.yellow} strokeWidth={3} strokeDasharray="4 3" />
                <text x={W / 2 - 4} y={yL(cur.r) + 4} fontSize={11} fontWeight={700} fill={C.yellow} textAnchor="end">
                  NULL
                </text>
              </g>
            )}
          </svg>
          <MiniTable
            title="orders o"
            cols={[
              { key: "order_id", w: 80 },
              { key: "user_id", w: 76, align: "right" },
              { key: "amount", w: 72, align: "right" },
            ]}
            rows={J_ORDERS}
            active={cur?.r ?? null}
            matched={(i) => t === "CROSS" || J_USERS.some((u) => matches(u, J_ORDERS[i])) || t === "RIGHT" || t === "FULL"}
            color={C.orange}
          />
        </div>
      </div>
      <div className="mt-4">
        <Narration>
          {cur
            ? evText(t, cur)
            : t === "CROSS"
              ? "CROSS JOIN has no condition: 4 users × 5 orders = 20 rows. Press Play."
              : `Press Play to run the ${t} JOIN. Unmatched rows are greyed out in the source tables.`}
        </Narration>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <SqlView code={JOIN_SQL[t]} active={[3]} title="Query" />
        <SqlTable
          title="result"
          cols={[
            { key: "id", label: "u.id", align: "right" },
            { key: "name", label: "u.name" },
            { key: "order_id", label: "o.order_id", align: "right" },
            { key: "user_id", label: "o.user_id", align: "right" },
            { key: "amount", label: "o.amount", align: "right" },
          ]}
          rows={rows}
          state={(_, i) => (i === rows.length - 1 ? "new" : undefined)}
          cellStyle={padStyle}
          rowKey={(_, i) => `${t}${i}`}
          empty="(no rows yet)"
          dense
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Fan-out: duplicate keys multiply rows
// ------------------------------------------------------------------

const FAN_USERS = [
  { id: 1, name: "Ana", amounts: [30, 45, 25, 50] },
  { id: 2, name: "Ben", amounts: [20, 35, 40, 15] },
  { id: 3, name: "Cy", amounts: [60, 10, 55, 30] },
];

function CountStepper({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        aria-label={`Fewer ${label}`}
        onClick={() => onChange(Math.max(0, value - 1))}
        className="size-6 rounded-md border border-zinc-200 bg-white text-[13px] font-bold text-zinc-600 hover:bg-zinc-50"
      >
        −
      </button>
      <span className="w-4 text-center font-mono text-[13px] font-semibold">{value}</span>
      <button
        type="button"
        aria-label={`More ${label}`}
        onClick={() => onChange(Math.min(4, value + 1))}
        className="size-6 rounded-md border border-zinc-200 bg-white text-[13px] font-bold text-zinc-600 hover:bg-zinc-50"
      >
        +
      </button>
    </span>
  );
}

export function FanOutCounter() {
  const [nOrd, setNOrd] = useState([2, 1, 3]);
  const [nSes, setNSes] = useState([3, 2, 0]);
  const [left, setLeft] = useState(false);

  const per = FAN_USERS.map((u, k) => {
    const L = nOrd[k];
    const R = nSes[k];
    const mult = left ? Math.max(R, 1) : R;
    const rev = u.amounts.slice(0, L).reduce((a, b) => a + b, 0);
    return { L, R, rows: L * mult, rev, joinedRev: rev * mult, mult };
  });
  const inRows = per.reduce((a, p) => a + p.L + p.R, 0);
  const outRows = per.reduce((a, p) => a + p.rows, 0);
  const trueRev = per.reduce((a, p) => a + p.rev, 0);
  const joinedRev = per.reduce((a, p) => a + p.joinedRev, 0);
  const err = trueRev === 0 ? 0 : (joinedRev - trueRev) / trueRev;

  const set = (arr: number[], k: number, v: number) => arr.map((x, i) => (i === k ? v : x));

  return (
    <Figure
      title="Fan-out: duplicate keys multiply rows"
      caption={
        <>
          Each user has some orders (left) and some sessions (right). Joining on user_id pairs <em>every</em> order with <em>every</em> session of the
          same user, so a key with L rows on one side and R on the other produces L × R rows. Add sessions and watch the &quot;revenue&quot; inflate;
          set one user&apos;s sessions to 0 and watch their revenue vanish from an inner join.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {FAN_USERS.map((u, k) => (
              <div key={u.id} className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
                <div className="mb-1 flex items-center gap-1.5 text-[12.5px] font-semibold text-zinc-800">
                  <span className="size-2.5 rounded-sm" style={{ background: groupColor(k) }} />
                  {u.name} (user_id {u.id})
                </div>
                <div className="flex items-center justify-between text-[12px] text-zinc-600">
                  orders <CountStepper value={nOrd[k]} onChange={(v) => setNOrd(set(nOrd, k, v))} label="orders" />
                </div>
                <div className="mt-1 flex items-center justify-between text-[12px] text-zinc-600">
                  sessions <CountStepper value={nSes[k]} onChange={(v) => setNSes(set(nSes, k, v))} label="sessions" />
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Toggle label="LEFT JOIN instead of INNER" checked={left} onChange={setLeft} />
          </div>
          <Readouts cols={4}>
            <Readout label="Rows in (L + R)" value={inRows} />
            <Readout label="Rows out (Σ L×R)" value={outRows} color={outRows > inRows ? C.red : undefined} />
            <Readout label="True revenue" value={trueRev} color={C.green} />
            <Readout
              label="SUM after join"
              value={joinedRev}
              color={joinedRev === trueRev ? C.green : C.red}
              sub={joinedRev === trueRev ? "correct" : `${err > 0 ? "+" : ""}${Math.round(err * 100)}% wrong`}
            />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {FAN_USERS.map((u, k) => {
          const p = per[k];
          const H = Math.max(p.L, p.R, 1) * 22 + 12;
          const yl = (i: number) => 12 + i * 22 + 6;
          const color = groupColor(k);
          return (
            <div key={u.id} className="rounded-xl border border-zinc-200 bg-white p-2.5" style={{ borderTop: `3px solid ${color}` }}>
              <div className="flex items-baseline justify-between">
                <span className="text-[12.5px] font-semibold text-zinc-800">{u.name}</span>
                <span key={`${p.L}x${p.mult}`} className="pi-pop font-mono text-[12.5px] font-bold" style={{ color: p.rows > 0 ? color : C.faint }}>
                  {p.L} × {p.mult} = {p.rows} rows
                </span>
              </div>
              <svg viewBox={`0 0 200 ${H}`} className="mt-1 block h-auto w-full" aria-label={`${p.L} orders by ${p.R} sessions for ${u.name}`}>
                <text x={6} y={9} fontSize={9} fill={C.muted}>
                  orders
                </text>
                <text x={194} y={9} fontSize={9} fill={C.muted} textAnchor="end">
                  sessions
                </text>
                {Array.from({ length: p.L }, (_, i) =>
                  Array.from({ length: p.R }, (__, j) => (
                    <line key={`${i}-${j}`} x1={62} y1={yl(i)} x2={138} y2={yl(j)} stroke={color} strokeWidth={1.4} strokeOpacity={0.7} />
                  )),
                )}
                {left &&
                  p.R === 0 &&
                  Array.from({ length: p.L }, (_, i) => (
                    <g key={`n${i}`}>
                      <line x1={62} y1={yl(i)} x2={128} y2={yl(0)} stroke={C.yellow} strokeWidth={1.4} strokeDasharray="3 3" />
                    </g>
                  ))}
                {left && p.R === 0 && p.L > 0 && (
                  <text x={160} y={yl(0) + 3} fontSize={9} fontWeight={700} fill={C.yellow} textAnchor="middle">
                    NULL
                  </text>
                )}
                {Array.from({ length: p.L }, (_, i) => (
                  <g key={`o${i}`}>
                    <rect x={4} y={yl(i) - 8} width={58} height={16} rx={4} fill={tint(color, 0.8)} stroke={color} />
                    <text x={33} y={yl(i) + 3.5} fontSize={9.5} textAnchor="middle" fill={C.ink} fontFamily="ui-monospace, monospace">
                      ${u.amounts[i]}
                    </text>
                  </g>
                ))}
                {Array.from({ length: p.R }, (_, j) => (
                  <g key={`s${j}`}>
                    <rect x={138} y={yl(j) - 8} width={58} height={16} rx={4} fill="#fff" stroke={color} />
                    <text x={167} y={yl(j) + 3.5} fontSize={9.5} textAnchor="middle" fill={C.ink} fontFamily="ui-monospace, monospace">
                      s{j + 1}
                    </text>
                  </g>
                ))}
              </svg>
              <div className="mt-1 text-[11.5px] text-zinc-500">
                revenue {p.rev} → counted {p.joinedRev === p.rev ? "once" : p.joinedRev === 0 ? "0 times" : `${p.mult}× = ${p.joinedRev}`}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <SqlView
          title="Inflated: join first, aggregate second"
          code={`SELECT SUM(o.amount) AS revenue,
       COUNT(*)      AS sessions
FROM orders o
${left ? "LEFT JOIN" : "JOIN"} sessions s ON s.user_id = o.user_id;`}
          bad={[1, 2]}
        />
        <SqlView
          title="Correct: aggregate each side, then join"
          code={`WITH o AS (SELECT user_id, SUM(amount) AS revenue
           FROM orders GROUP BY user_id),
     s AS (SELECT user_id, COUNT(*) AS sessions
           FROM sessions GROUP BY user_id)
SELECT o.user_id, o.revenue,
       COALESCE(s.sessions, 0) AS sessions
FROM o LEFT JOIN s ON s.user_id = o.user_id;`}
          good={[1, 2, 3, 4]}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. ON vs WHERE on a LEFT JOIN (and the anti-join)
// ------------------------------------------------------------------

const OW_USERS = [
  { id: 1, name: "Ana" },
  { id: 2, name: "Ben" },
  { id: 3, name: "Cy" },
  { id: 4, name: "Dee" },
];
const OW_ORDERS = [
  { order_id: 101, user_id: 1, status: "paid" },
  { order_id: 102, user_id: 1, status: "refunded" },
  { order_id: 103, user_id: 2, status: "refunded" },
  { order_id: 104, user_id: 3, status: "paid" },
];

type OwVariant = "base" | "on" | "where" | "anti" | "antipaid";
const OW: Record<OwVariant, { label: string; sql: string; onPaid: boolean; where: null | "paid" | "isnull"; story: ReactNode }> = {
  base: {
    label: "plain LEFT JOIN",
    sql: `SELECT u.id, u.name, o.order_id, o.status
FROM users u
LEFT JOIN orders o
  ON o.user_id = u.id;`,
    onPaid: false,
    where: null,
    story: <>Every user appears at least once. Dee has no orders, so she gets one NULL-padded row. 5 rows.</>,
  },
  on: {
    label: "filter in ON",
    sql: `SELECT u.id, u.name, o.order_id, o.status
FROM users u
LEFT JOIN orders o
  ON o.user_id = u.id
 AND o.status = 'paid';`,
    onPaid: true,
    where: null,
    story: (
      <>
        The status test is part of the <em>matching</em> rule. Ana&apos;s refunded order and Ben&apos;s refunded order simply don&apos;t match, but the
        LEFT JOIN still keeps every user: Ben and Dee get NULL padding. Read it as &quot;all users, with their paid orders if any&quot;.
      </>
    ),
  },
  where: {
    label: "filter in WHERE",
    sql: `SELECT u.id, u.name, o.order_id, o.status
FROM users u
LEFT JOIN orders o
  ON o.user_id = u.id
WHERE o.status = 'paid';`,
    onPaid: false,
    where: "paid",
    story: (
      <>
        WHERE runs <em>after</em> the join, on the padded rows. Dee&apos;s row has <code>o.status</code> = NULL, and <code>NULL = &apos;paid&apos;</code> is
        UNKNOWN, so she is dropped, along with Ben. The LEFT JOIN has silently become an INNER JOIN. This is the classic trap.
      </>
    ),
  },
  anti: {
    label: "anti-join",
    sql: `SELECT u.id, u.name
FROM users u
LEFT JOIN orders o
  ON o.user_id = u.id
WHERE o.order_id IS NULL;`,
    onPaid: false,
    where: "isnull",
    story: (
      <>
        Here a WHERE on the right table is exactly what we want: keep only the padded rows, i.e. users with <strong>no</strong> orders. Test a column
        that can&apos;t be NULL in a real match (the primary key), not a nullable one.
      </>
    ),
  },
  antipaid: {
    label: "no paid orders",
    sql: `SELECT u.id, u.name
FROM users u
LEFT JOIN orders o
  ON o.user_id = u.id
 AND o.status = 'paid'
WHERE o.order_id IS NULL;`,
    onPaid: true,
    where: "isnull",
    story: (
      <>
        Combine both: the ON filter defines what counts as a match (a paid order), and the WHERE keeps users without one. Ben (only a refund) and Dee
        (nothing) are returned. Putting <code>status = &apos;paid&apos;</code> in WHERE instead would return no rows at all.
      </>
    ),
  },
};

type OwRow = { id: number; name: string; order_id: number | null; status: string | null };

function owJoin(onPaid: boolean): OwRow[] {
  return OW_USERS.flatMap((u): OwRow[] => {
    const ms = OW_ORDERS.filter((o) => o.user_id === u.id && (!onPaid || o.status === "paid"));
    return ms.length
      ? ms.map((o) => ({ id: u.id, name: u.name, order_id: o.order_id, status: o.status }))
      : [{ id: u.id, name: u.name, order_id: null, status: null }];
  });
}

export function OnVsWhere() {
  const [v, setV] = useState<OwVariant>("where");
  const cfg = OW[v];
  const joined = owJoin(cfg.onPaid);
  const test = (r: OwRow): TV => (cfg.where === "paid" ? cmp3(r.status, "=", "paid") : cfg.where === "isnull" ? r.order_id === null : true);
  const final = joined.filter((r) => test(r) === true);
  const cols: ColSpec[] = [
    { key: "id", label: "u.id", align: "right" },
    { key: "name", label: "u.name" },
    { key: "order_id", label: "o.order_id", align: "right" },
    { key: "status", label: "o.status" },
  ];
  const padStyle = (r: Row, key: string) => (r.order_id === null && (key === "order_id" || key === "status") ? { background: "#fef3c7" } : undefined);

  return (
    <Figure
      title="ON vs WHERE in a LEFT JOIN"
      caption={
        <>
          Left grid: the ON condition evaluated for every (user, order) pair; a user with no ✓ in their row gets a NULL-padded row. Middle: the join
          output. Right: what survives WHERE. Compare &quot;filter in ON&quot; with &quot;filter in WHERE&quot;: same condition, different question.
        </>
      }
      controls={
        <Segmented size="sm" label="Variant" value={v} onChange={setV} options={(Object.keys(OW) as OwVariant[]).map((k) => ({ value: k, label: OW[k].label }))} />
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <SqlView code={cfg.sql} active={cfg.onPaid ? [4, 5] : [4]} bad={v === "where" ? [5] : []} good={cfg.where === "isnull" ? [cfg.onPaid ? 6 : 5] : []} title="Query" />
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white p-3">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">ON evaluated per pair</div>
          <table className="border-separate border-spacing-1 font-mono text-[11.5px]">
            <thead>
              <tr>
                <th />
                {OW_ORDERS.map((o) => (
                  <th key={o.order_id} className="px-1 text-center font-semibold text-zinc-500">
                    {o.order_id}
                    <div className="text-[10px] font-normal text-zinc-400">
                      u{o.user_id} · {o.status}
                    </div>
                  </th>
                ))}
                <th className="px-1 text-zinc-400">→</th>
              </tr>
            </thead>
            <tbody>
              {OW_USERS.map((u) => {
                const ms = OW_ORDERS.map((o) => o.user_id === u.id && (!cfg.onPaid || o.status === "paid"));
                return (
                  <tr key={u.id}>
                    <th className="pr-1 text-left font-semibold text-zinc-700">{u.name}</th>
                    {ms.map((m, j) => (
                      <td
                        key={j}
                        className={`h-7 w-14 rounded-md text-center font-bold transition-colors duration-300 ${m ? "bg-emerald-100 text-emerald-700" : "bg-zinc-50 text-zinc-300"}`}
                      >
                        {m ? "✓" : "✗"}
                      </td>
                    ))}
                    <td className="pl-1 text-[11px] font-sans">
                      {ms.some(Boolean) ? (
                        <span className="text-emerald-700">{ms.filter(Boolean).length} row(s)</span>
                      ) : (
                        <span className="font-semibold text-amber-600">pad NULL</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <SqlTable title="1 · after JOIN … ON" cols={cols} rows={joined} cellStyle={padStyle} dense rowKey={(r, i) => `${v}${i}`} />
        <SqlTable
          title={cfg.where ? "2 · after WHERE" : "2 · no WHERE: same rows"}
          cols={cols}
          rows={joined}
          state={(r) => {
            const t = test(r as unknown as OwRow);
            return t === true ? "keep" : t === false ? "out" : "unk";
          }}
          cellStyle={padStyle}
          badge={`${final.length} row${final.length === 1 ? "" : "s"} kept`}
          dense
          rowKey={(r, i) => `${v}w${i}`}
        />
      </div>
      <div className="mt-3">
        <Narration>{cfg.story}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Self join on an org chart
// ------------------------------------------------------------------

type Emp = { id: number; name: string; manager_id: number | null; salary: number };
const EMPS: Emp[] = [
  { id: 1, name: "Maya", manager_id: null, salary: 250 },
  { id: 2, name: "Raj", manager_id: 1, salary: 180 },
  { id: 3, name: "Lena", manager_id: 1, salary: 190 },
  { id: 4, name: "Omar", manager_id: 2, salary: 120 },
  { id: 5, name: "Ivy", manager_id: 2, salary: 185 },
  { id: 6, name: "Tom", manager_id: 3, salary: 110 },
  { id: 7, name: "Zoe", manager_id: 3, salary: 195 },
];
const POS: Record<number, [number, number]> = { 1: [300, 40], 2: [160, 125], 3: [440, 125], 4: [90, 210], 5: [230, 210], 6: [370, 210], 7: [510, 210] };
const mgr = (e: Emp) => EMPS.find((m) => m.id === e.manager_id) ?? null;

type SelfQ = "inner" | "left" | "richer" | "reports";
const SELF: Record<SelfQ, { label: string; sql: string; story: ReactNode }> = {
  inner: {
    label: "employee + manager",
    sql: `SELECT e.name, m.name AS manager
FROM employees e
JOIN employees m ON e.manager_id = m.id;`,
    story: (
      <>
        The same table appears twice under two aliases: <code>e</code> plays &quot;employee&quot;, <code>m</code> plays &quot;manager&quot;. Each arrow is one
        matched pair. Maya has <code>manager_id</code> NULL, so the inner join drops her: 6 rows.
      </>
    ),
  },
  left: {
    label: "LEFT: keep the CEO",
    sql: `SELECT e.name, m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;`,
    story: <>LEFT JOIN keeps employees without a manager. Maya now appears with a NULL manager: 7 rows.</>,
  },
  richer: {
    label: "earns more than manager",
    sql: `SELECT e.name, e.salary,
       m.name AS manager, m.salary AS mgr_salary
FROM employees e
JOIN employees m ON e.manager_id = m.id
WHERE e.salary > m.salary;`,
    story: (
      <>
        The self join puts each employee&apos;s salary and their manager&apos;s salary on the <em>same row</em>, so a plain WHERE can compare them. Ivy
        (185 &gt; Raj&apos;s 180) and Zoe (195 &gt; Lena&apos;s 190) qualify. A classic interview question.
      </>
    ),
  },
  reports: {
    label: "direct-report count",
    sql: `SELECT m.name, COUNT(e.id) AS reports
FROM employees m
LEFT JOIN employees e ON e.manager_id = m.id
GROUP BY m.id, m.name
ORDER BY reports DESC, m.name;`,
    story: (
      <>
        Flip the roles: start from <code>m</code> and LEFT JOIN its reports. <code>COUNT(e.id)</code>, not <code>COUNT(*)</code>, so people with no
        reports get 0 instead of 1 (their padded row has e.id = NULL).
      </>
    ),
  },
};

export function SelfJoin() {
  const [q, setQ] = useState<SelfQ>("richer");
  const cfg = SELF[q];

  let cols: ColSpec[];
  let rows: Row[];
  if (q === "reports") {
    const r = EMPS.map((m) => ({ name: m.name, reports: EMPS.filter((e) => e.manager_id === m.id).length }));
    rows = [...r].sort((a, b) => b.reports - a.reports || (a.name < b.name ? -1 : 1));
    cols = [{ key: "name", label: "m.name" }, { key: "reports", align: "right", fresh: true }];
  } else if (q === "richer") {
    rows = EMPS.filter((e) => {
      const m = mgr(e);
      return m !== null && e.salary > m.salary;
    }).map((e) => ({ name: e.name, salary: e.salary, manager: mgr(e)?.name ?? null, mgr_salary: mgr(e)?.salary ?? null }));
    cols = [{ key: "name", label: "e.name" }, { key: "salary", align: "right" }, { key: "manager" }, { key: "mgr_salary", align: "right" }];
  } else {
    rows = EMPS.filter((e) => q === "left" || mgr(e) !== null).map((e) => ({ name: e.name, manager: mgr(e)?.name ?? null }));
    cols = [{ key: "name", label: "e.name" }, { key: "manager" }];
  }

  const highlighted = (e: Emp) => (q === "richer" ? (mgr(e) !== null && e.salary > (mgr(e)?.salary ?? 0)) : q === "left" ? true : q === "inner" ? e.manager_id !== null : false);

  return (
    <Figure
      title="Self join: a table joined to itself"
      caption="Each arrow is one row of employees e matched to employees m via e.manager_id = m.id. Switch questions and watch which arrows and people light up."
      controls={<Segmented size="sm" label="Question" value={q} onChange={setQ} options={(Object.keys(SELF) as SelfQ[]).map((k) => ({ value: k, label: SELF[k].label }))} />}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg viewBox="0 0 600 250" className="block h-auto w-full" role="img" aria-label="Org chart with manager arrows">
            <defs>
              <marker id="sj-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill={C.indigo} />
              </marker>
              <marker id="sj-arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill={C.red} />
              </marker>
            </defs>
            {EMPS.filter((e) => e.manager_id !== null).map((e) => {
              const [x1, y1] = POS[e.id];
              const [x2, y2] = POS[e.manager_id as number];
              const hot = q === "richer" && highlighted(e);
              const on = q === "reports" || q === "left" || q === "inner" || hot;
              return (
                <line
                  key={e.id}
                  x1={x1}
                  y1={y1 - 18}
                  x2={x2}
                  y2={y2 + 20}
                  stroke={hot ? C.red : C.indigo}
                  strokeWidth={hot ? 3 : 1.8}
                  strokeOpacity={on ? 0.9 : 0.25}
                  markerEnd={hot ? "url(#sj-arrow-hot)" : "url(#sj-arrow)"}
                  className="transition-all duration-300"
                />
              );
            })}
            {EMPS.map((e) => {
              const [x, y] = POS[e.id];
              const hot = highlighted(e);
              const isCeoDropped = q === "inner" && e.manager_id === null;
              const reports = EMPS.filter((x2) => x2.manager_id === e.id).length;
              return (
                <g key={e.id} className="transition-opacity duration-300" opacity={isCeoDropped ? 0.35 : 1}>
                  <rect
                    x={x - 52}
                    y={y - 18}
                    width={104}
                    height={38}
                    rx={9}
                    fill={q === "richer" && hot ? tint(C.red, 0.85) : hot ? tint(C.indigo, 0.9) : "#fff"}
                    stroke={q === "richer" && hot ? C.red : C.indigo}
                    strokeWidth={hot ? 2 : 1}
                    strokeDasharray={isCeoDropped ? "4 3" : undefined}
                  />
                  <text x={x} y={y - 2} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.ink}>
                    {e.name}
                  </text>
                  <text x={x} y={y + 13} textAnchor="middle" fontSize={10.5} fill={C.muted} fontFamily="ui-monospace, monospace">
                    {q === "reports" ? `${reports} report${reports === 1 ? "" : "s"}` : `id ${e.id} · $${e.salary}k`}
                  </text>
                </g>
              );
            })}
            {q === "inner" && (
              <text x={300} y={12} textAnchor="middle" fontSize={11} fill={C.red} fontWeight={600}>
                manager_id NULL → no match → dropped
              </text>
            )}
          </svg>
        </div>
        <div className="space-y-3">
          <SqlView code={cfg.sql} title="Query" />
          <SqlTable title="result" cols={cols} rows={rows} dense rowKey={(r, i) => `${q}${i}`} />
        </div>
      </div>
      <div className="mt-3">
        <Narration>{cfg.story}</Narration>
      </div>
    </Figure>
  );
}

