"use client";

import { useState, type ReactNode } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Legend } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { Console, DataTable, fmtFloat, tint, type Val } from "./_shared-b";

// ------------------------------------------------------------------
// 1. Join visualizer (outputs checked against pandas 2.2)
// ------------------------------------------------------------------

type How = "inner" | "left" | "right" | "outer";

const CUST = [
  { id: 1, name: "Ana" },
  { id: 2, name: "Ben" },
  { id: 3, name: "Cai" },
  { id: 4, name: "Dev" },
];
const ORDERS = [
  { oid: 101, id: 2, amount: 30 },
  { oid: 102, id: 1, amount: 25 },
  { oid: 103, id: 2, amount: 40 },
  { oid: 104, id: 5, amount: 15 },
];
const KEY_COLOR: Record<number, string> = { 1: C.blue, 2: C.orange, 3: C.aqua, 4: C.yellow, 5: C.magenta };

type JRow = { l: number | null; r: number | null; key: number; tag: "both" | "left_only" | "right_only" };

function mergeRows(how: How): JRow[] {
  const out: JRow[] = [];
  if (how === "inner" || how === "left") {
    CUST.forEach((c, l) => {
      const m = ORDERS.map((o, r) => ({ o, r })).filter((x) => x.o.id === c.id);
      if (m.length) m.forEach((x) => out.push({ l, r: x.r, key: c.id, tag: "both" }));
      else if (how === "left") out.push({ l, r: null, key: c.id, tag: "left_only" });
    });
  } else if (how === "right") {
    ORDERS.forEach((o, r) => {
      const m = CUST.map((c, l) => ({ c, l })).filter((x) => x.c.id === o.id);
      if (m.length) m.forEach((x) => out.push({ l: x.l, r, key: o.id, tag: "both" }));
      else out.push({ l: null, r, key: o.id, tag: "right_only" });
    });
  } else {
    const keys = [...new Set([...CUST.map((c) => c.id), ...ORDERS.map((o) => o.id)])].sort((a, b) => a - b);
    for (const k of keys) {
      const ls = CUST.map((c, l) => ({ c, l })).filter((x) => x.c.id === k);
      const rs = ORDERS.map((o, r) => ({ o, r })).filter((x) => x.o.id === k);
      if (ls.length && rs.length) ls.forEach((x) => rs.forEach((y) => out.push({ l: x.l, r: y.r, key: k, tag: "both" })));
      else if (ls.length) ls.forEach((x) => out.push({ l: x.l, r: null, key: k, tag: "left_only" }));
      else rs.forEach((y) => out.push({ l: null, r: y.r, key: k, tag: "right_only" }));
    }
  }
  return out;
}

function VennIcon({ how }: { how: How }) {
  const fillL = how === "left" || how === "outer";
  const fillR = how === "right" || how === "outer";
  return (
    <svg width="26" height="16" viewBox="0 0 26 16" aria-hidden className="mr-1 inline-block align-[-3px]">
      <defs>
        <clipPath id={`vl-${how}`}>
          <circle cx="9" cy="8" r="6.5" />
        </clipPath>
      </defs>
      {fillL && <circle cx="9" cy="8" r="6.5" fill={C.indigo} opacity={0.45} />}
      {fillR && <circle cx="17" cy="8" r="6.5" fill={C.indigo} opacity={0.45} />}
      <circle cx="17" cy="8" r="6.5" fill={C.indigo} opacity={0.6} clipPath={`url(#vl-${how})`} />
      <circle cx="9" cy="8" r="6.5" fill="none" stroke={C.ink} strokeWidth={1} />
      <circle cx="17" cy="8" r="6.5" fill="none" stroke={C.ink} strokeWidth={1} />
    </svg>
  );
}

// Fixed geometry (px) so the SVG connector lines line up exactly with the table rows.
const TITLE_H = 20;
const ROW_H = 32;

/** Input table with fixed row heights; dropped rows fade, key cells take the key color. */
function FixedTable({
  title,
  columns,
  rows,
  keyCol,
  keys,
  kept,
  width,
}: {
  title: string;
  columns: string[];
  rows: (string | number)[][];
  keyCol: number;
  keys: number[];
  kept: (r: number) => boolean;
  width: number;
}) {
  return (
    <div style={{ width }}>
      <div className="truncate text-[11px] font-semibold uppercase tracking-wide text-zinc-500" style={{ height: TITLE_H }}>
        {title}
      </div>
      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white font-mono text-[13px] tabular-nums">
        <div className="flex items-center border-b border-zinc-200 bg-zinc-50/80 font-semibold text-zinc-600" style={{ height: ROW_H - 1 }}>
          {columns.map((c) => (
            <div key={c} className="flex-1 px-2 text-right">
              {c}
            </div>
          ))}
        </div>
        {rows.map((row, r) => (
          <div
            key={r}
            className={`flex items-center transition-opacity duration-300 ${kept(r) ? "" : "opacity-30"}`}
            style={{ height: ROW_H, boxShadow: `inset 3px 0 0 ${KEY_COLOR[keys[r]]}` }}
          >
            {row.map((v, c) => (
              <div key={c} className={`flex-1 px-2 text-right ${c === keyCol ? "font-bold" : "text-zinc-800"}`} style={c === keyCol ? { color: KEY_COLOR[keys[r]] } : undefined}>
                {v}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
const TAG_COLOR = { both: C.green, left_only: C.blue, right_only: C.orange } as const;

const HOW_TEXT: Record<How, ReactNode> = {
  inner: (
    <>
      <strong>inner</strong>: keeps only keys that are in both tables. Cai and Dev (no orders) and order 104 (there is no customer 5) disappear
      without any warning. Rows stay in the left table&apos;s order.
    </>
  ),
  left: (
    <>
      <strong>left</strong>: every customer stays. Customers without orders get NaN (a blank) in the order columns. Those columns then turn from
      whole numbers into decimals (102 → 102.0).
    </>
  ),
  right: (
    <>
      <strong>right</strong>: every order stays, in the right table&apos;s order. Order 104 has no customer, so <code>name</code> is NaN.
    </>
  ),
  outer: (
    <>
      <strong>outer</strong>: keeps every key from both tables, with NaN where one side has nothing. Keys come out sorted. Ben has two orders, so Ben
      appears twice in every join type. That is one-to-many, not a bug.
    </>
  ),
};

export function JoinVisualizer() {
  const [how, setHow] = useState<How>("inner");
  const [indicator, setIndicator] = useState(true);
  const rows = mergeRows(how);
  const leftKept = new Set(rows.map((r) => r.l).filter((x) => x !== null));
  const rightKept = new Set(rows.map((r) => r.r).filter((x) => x !== null));
  const anyNullR = rows.some((r) => r.r === null);
  const cols = ["cust_id", "name", "order_id", "amount", ...(indicator ? ["_merge"] : [])];
  const data: Val[][] = rows.map((r) => {
    const c = r.l === null ? null : CUST[r.l];
    const o = r.r === null ? null : ORDERS[r.r];
    const oid: Val = o ? (anyNullR ? fmtFloat(o.oid) : o.oid) : null;
    const amt: Val = o ? (anyNullR ? fmtFloat(o.amount) : o.amount) : null;
    return [r.key, c ? c.name : null, oid, amt, ...(indicator ? [r.tag] : [])];
  });
  const nanCells = data.reduce((acc, row) => acc + row.filter((v) => v === null).length, 0);

  // Matching lines between the two input tables.
  const pairs = CUST.flatMap((c, l) => ORDERS.map((o, r) => ({ l, r, key: c.id })).filter((p) => ORDERS[p.r].id === c.id));
  const W = 92;
  const H = TITLE_H + 5 * ROW_H + 2;
  // +1 for the table's top border; the header row is ROW_H tall (31 px + 1 px border).
  const yL = (i: number) => TITLE_H + 1 + ROW_H + i * ROW_H + ROW_H / 2;

  return (
    <Figure
      title="Which rows survive a join?"
      caption={
        <>
          Lines join rows with the same <code>cust_id</code>. Change the join type. Faded rows are dropped, and NaN marks a blank.{" "}
          <code>indicator=True</code> adds a <code>_merge</code> column that says where each row came from. It is a quick way to check a join.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-5">
            <Segmented
              label="how="
              value={how}
              onChange={setHow}
              options={(["inner", "left", "right", "outer"] as How[]).map((h) => ({
                value: h,
                label: (
                  <span className="inline-flex items-center">
                    <VennIcon how={h} />
                    {h}
                  </span>
                ),
              }))}
            />
            <Toggle label="indicator=True" checked={indicator} onChange={setIndicator} />
          </div>
          <Readouts cols={4}>
            <Readout label="result rows" value={rows.length} />
            <Readout label="customers kept" value={`${leftKept.size} / 4`} color={C.blue} />
            <Readout label="orders kept" value={`${rightKept.size} / 4`} color={C.orange} />
            <Readout label="NaN cells" value={nanCells} />
          </Readouts>
        </div>
      }
    >
      <Narration>{HOW_TEXT[how]}</Narration>
      <div className="mt-3">
        <Console prompt={`customers.merge(orders, on="cust_id", how="${how}"${indicator ? ", indicator=True" : ""})`} />
      </div>
      <div className="mt-4 overflow-x-auto">
        <div className="mx-auto flex w-max items-start">
          <FixedTable
            title="customers (left)"
            columns={["cust_id", "name"]}
            rows={CUST.map((c) => [c.id, c.name])}
            keyCol={0}
            keys={CUST.map((c) => c.id)}
            kept={(r) => leftKept.has(r)}
            width={170}
          />
          <svg width={W} height={H} className="shrink-0" aria-hidden>
            {pairs.map((p) => (
              <path
                key={`${how}-${p.l}-${p.r}`}
                d={`M0,${yL(p.l)} C${W / 2},${yL(p.l)} ${W / 2},${yL(p.r)} ${W},${yL(p.r)}`}
                fill="none"
                stroke={KEY_COLOR[p.key]}
                strokeWidth={2.5}
                className="pi-pop"
              />
            ))}
            {CUST.map((c, l) =>
              !ORDERS.some((o) => o.id === c.id) ? (
                <text key={`u${l}`} x={6} y={yL(l) + 4} fontSize={10} fill={how === "left" || how === "outer" ? C.blue : C.faint}>
                  {how === "left" || how === "outer" ? "→ NaN" : "✗"}
                </text>
              ) : null,
            )}
            {ORDERS.map((o, r) =>
              !CUST.some((c) => c.id === o.id) ? (
                <text key={`v${r}`} x={W - 6} y={yL(r) + 4} fontSize={10} textAnchor="end" fill={how === "right" || how === "outer" ? C.orange : C.faint}>
                  {how === "right" || how === "outer" ? "NaN ←" : "✗"}
                </text>
              ) : null,
            )}
          </svg>
          <FixedTable
            title="orders (right)"
            columns={["order_id", "cust_id", "amount"]}
            rows={ORDERS.map((o) => [o.oid, o.id, o.amount])}
            keyCol={1}
            keys={ORDERS.map((o) => o.id)}
            kept={(r) => rightKept.has(r)}
            width={230}
          />
        </div>
      </div>
      <div className="mx-auto mt-4 max-w-xl" key={`${how}-${indicator}`}>
        <DataTable
          title={`result: ${rows.length} rows`}
          columns={cols}
          index={rows.map((_, i) => i)}
          rows={data}
          rowStripe={(r) => KEY_COLOR[rows[r].key]}
          rowPop={() => true}
          cellStyle={(r, c) => (c === 4 ? { color: TAG_COLOR[rows[r].tag], bold: true } : data[r][c] === null ? { bg: tint(C.red, 0.08) } : undefined)}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Many-to-many blowup + validate=
// ------------------------------------------------------------------

type Validate = "none" | "one_to_one" | "one_to_many" | "many_to_one" | "many_to_many";

function validateMsg(v: Validate, leftUnique: boolean, rightUnique: boolean): string | null {
  const base = "MergeError: Merge keys are not unique in";
  if (v === "one_to_one") {
    if (!leftUnique && !rightUnique) return `${base} either left or right dataset; not a one-to-one merge`;
    if (!leftUnique) return `${base} left dataset; not a one-to-one merge`;
    if (!rightUnique) return `${base} right dataset; not a one-to-one merge`;
  }
  if (v === "one_to_many" && !leftUnique) return `${base} left dataset; not a one-to-many merge`;
  if (v === "many_to_one" && !rightUnique) return `${base} right dataset; not a many-to-one merge`;
  return null;
}

const KEY_LETTERS = ["a", "b", "c"] as const;

export function ManyToManyBlowup() {
  const [la, setLa] = useState(3);
  const [ra, setRa] = useState(4);
  const [val, setVal] = useState<Validate>("none");
  const [users, setUsers] = useState(4); // log10
  const [perL, setPerL] = useState(20);
  const [perR, setPerR] = useState(50);

  // key -> [left count, right count]
  const counts: Record<(typeof KEY_LETTERS)[number], [number, number]> = { a: [la, ra], b: [1, 2], c: [1, 0] };
  const nL = KEY_LETTERS.reduce((s, k) => s + counts[k][0], 0);
  const nR = KEY_LETTERS.reduce((s, k) => s + counts[k][1], 0);
  const nOut = KEY_LETTERS.reduce((s, k) => s + counts[k][0] * counts[k][1], 0);
  const leftUnique = KEY_LETTERS.every((k) => counts[k][0] <= 1);
  const rightUnique = KEY_LETTERS.every((k) => counts[k][1] <= 1);
  const err = validateMsg(val, leftUnique, rightUnique);
  const keyColor = { a: C.blue, b: C.orange, c: C.aqua } as const;

  const U = Math.round(10 ** users);
  const big = U * perL * perR;
  const fmtBig = (n: number) => (n >= 1e9 ? `${fmt(n / 1e9, 1)} billion` : n >= 1e6 ? `${fmt(n / 1e6, 1)} million` : n.toLocaleString("en-US"));

  return (
    <Figure
      title="How repeated keys multiply rows"
      caption={
        <>
          For each key, every left row meets every right row. Each dot is one result row. Drag the two counts for key <code>a</code> and watch
          the dots multiply. Then pick a <code>validate=</code> rule to see which one stops the join. nL(k) means left rows with key k.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="rows with key 'a' in left" value={la} min={1} max={6} step={1} onChange={setLa} />
            <Slider label="rows with key 'a' in right" value={ra} min={1} max={6} step={1} onChange={setRa} />
          </ControlGrid>
          <Segmented
            label="validate="
            value={val}
            onChange={setVal}
            size="sm"
            options={(["none", "one_to_one", "one_to_many", "many_to_one", "many_to_many"] as Validate[]).map((v) => ({ value: v, label: v === "none" ? "(not set)" : `"${v}"` }))}
          />
          <Readouts cols={4}>
            <Readout label="left rows" value={nL} color={C.blue} />
            <Readout label="right rows" value={nR} color={C.orange} />
            <Readout label="inner-join rows" value={nOut} sub="Σ nL(k) × nR(k)" />
            <Readout label="result ÷ larger input" value={`${fmt(nOut / Math.max(nL, nR), 2)}×`} />
          </Readouts>
        </div>
      }
    >
      {err ? (
        <Console prompt={`left.merge(right, on="k", validate="${val}")`} error>
          {err}
        </Console>
      ) : (
        <Console prompt={`left.merge(right, on="k"${val === "none" ? "" : `, validate="${val}"`})`}>
          {`# ${nOut} rows${val === "none" ? "  (no check: repeats pass without a warning)" : "  (rule passed)"}`}
        </Console>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {KEY_LETTERS.map((k) => {
          const [l, r] = counts[k];
          return (
            <div key={k} className="rounded-xl border border-zinc-200 p-3">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-sm font-semibold" style={{ color: keyColor[k] }}>
                  key &apos;{k}&apos;
                </span>
                <span className="font-mono text-[12px] text-zinc-500">
                  {l} × {r} = <strong className="text-zinc-900">{l * r}</strong>
                </span>
              </div>
              <div className="mt-2 flex gap-2">
                <div className="flex flex-col gap-1 pt-5">
                  {Array.from({ length: l }, (_, i) => (
                    <span key={i} className="pi-pop flex h-4 w-6 items-center justify-center rounded-sm font-mono text-[9px] text-white" style={{ background: C.blue }}>
                      L{i}
                    </span>
                  ))}
                </div>
                <div>
                  <div className="mb-1 flex h-4 gap-1">
                    {Array.from({ length: r }, (_, j) => (
                      <span key={j} className="pi-pop flex h-4 w-4 items-center justify-center rounded-sm font-mono text-[9px] text-white" style={{ background: C.orange }}>
                        {j}
                      </span>
                    ))}
                  </div>
                  <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.max(r, 1)}, 1rem)` }}>
                    {Array.from({ length: l * r }, (_, q) => (
                      <span key={`${k}-${q}`} className="pi-pop size-4 rounded-full" style={{ background: tint(keyColor[k], 0.55), boxShadow: `inset 0 0 0 1.5px ${keyColor[k]}` }} />
                    ))}
                  </div>
                  {r === 0 && <div className="text-[11px] italic text-zinc-400">no match → dropped by inner join</div>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-5 rounded-xl border border-zinc-200 p-4">
        <div className="text-[13px] font-semibold text-zinc-900">Now with big tables: join orders to events on user_id</div>
        <ControlGrid cols={3} className="mt-3">
          <Slider label="users" value={users} min={2} max={6} step={0.5} onChange={setUsers} format={(v) => Math.round(10 ** v).toLocaleString("en-US")} />
          <Slider label="orders per user" value={perL} min={1} max={50} step={1} onChange={setPerL} />
          <Slider label="events per user" value={perR} min={1} max={200} step={1} onChange={setPerR} />
        </ControlGrid>
        <div className="mt-3">
          <Readouts cols={3}>
            <Readout label="orders table" value={fmtBig(U * perL)} color={C.blue} />
            <Readout label="events table" value={fmtBig(U * perR)} color={C.orange} />
            <Readout label="joined rows" value={fmtBig(big)} sub={`≈ ${fmtBig(big * 100)} bytes at ~100 B/row`} />
          </Readouts>
        </div>
        <p className="mt-2 text-[12.5px] text-zinc-500">
          The result can be far bigger than both inputs, because the counts per user multiply. The usual fix is to first summarize one side to one
          row per key. Or join on a more exact key (user_id + session_id).
        </p>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Long <-> wide: pivot, pivot_table, melt, stack, unstack
// ------------------------------------------------------------------

type Scenario = "clean" | "missing" | "duplicate";
type Layout = "long" | "wide" | "melted" | "stacked";
type Rec = { id: string; date: string; city: string; temp: number };

const DATES = ["Mon", "Tue", "Wed"];
const CITIES = ["Oslo", "Rome"];
const BASE_RECS: Rec[] = [
  { id: "m-o", date: "Mon", city: "Oslo", temp: -2 },
  { id: "m-r", date: "Mon", city: "Rome", temp: 12 },
  { id: "t-o", date: "Tue", city: "Oslo", temp: 0 },
  { id: "t-r", date: "Tue", city: "Rome", temp: 14 },
  { id: "w-o", date: "Wed", city: "Oslo", temp: 1 },
  { id: "w-r", date: "Wed", city: "Rome", temp: 11 },
];
function recsFor(sc: Scenario): Rec[] {
  if (sc === "missing") return BASE_RECS.filter((r) => r.id !== "w-r");
  if (sc === "duplicate") return [...BASE_RECS, { id: "t-r2", date: "Tue", city: "Rome", temp: 16 }];
  return BASE_RECS;
}

const RX = { idx: 0, date: 30, city: 92, val: 160 };
const RY = 30;
const CHIP_W = 54;
const WX = (c: number) => 92 + c * 68;

export function ReshapeAnimator() {
  const [sc, setSc] = useState<Scenario>("clean");
  const [layout, setLayout] = useState<Layout>("long");
  const [error, setError] = useState(false);
  const [usedTable, setUsedTable] = useState(false);
  const [code, setCode] = useState("long   # one row per (date, city) reading");

  const recs = recsFor(sc);
  const float = sc !== "clean" && layout !== "long";
  // Cells of the wide table (date-major): mean of records (pivot_table) or the single record.
  const cells = DATES.flatMap((d) =>
    CITIES.map((c) => {
      const rs = recs.filter((r) => r.date === d && r.city === c);
      return { d, c, rs, v: rs.length ? rs.reduce((s, r) => s + r.temp, 0) / rs.length : null };
    }),
  );
  const cellOf = (d: string, c: string) => cells[DATES.indexOf(d) * CITIES.length + CITIES.indexOf(c)];
  const fromWide = layout !== "long";
  // Order of cells in each long-shaped layout derived from wide.
  const meltOrder = CITIES.flatMap((c) => DATES.map((d) => cellOf(d, c)));
  const stackOrder = cells.filter((x) => x.v !== null);
  const posIn = (cell: (typeof cells)[number]) => (layout === "melted" ? meltOrder : stackOrder).indexOf(cell);

  type Chip = { key: string; text: string; x: number; y: number; show: boolean; nan?: boolean; agg?: boolean };
  const valText = (v: number | null) => (v === null ? "NaN" : float ? fmtFloat(v, 1) : String(v));
  // One chip per original reading.
  const recChips: Chip[] = recs.map((r, k) => {
    const cell = cellOf(r.date, r.city);
    const multi = cell.rs.length > 1;
    if (layout === "wide") return { key: r.id, text: valText(r.temp), x: WX(CITIES.indexOf(r.city)), y: 2 * RY + DATES.indexOf(r.date) * RY, show: !multi };
    if (layout === "melted" || layout === "stacked") {
      const pos = posIn(cell);
      return { key: r.id, text: valText(r.temp), x: RX.val, y: RY + Math.max(pos, 0) * RY, show: !multi && pos >= 0 };
    }
    return { key: r.id, text: valText(r.temp), x: RX.val, y: RY + k * RY, show: true };
  });
  // Aggregated (pivot_table) and NaN chips only exist once the data has been through the wide shape.
  const extraChips: Chip[] = cells
    .filter((cell) => cell.rs.length !== 1)
    .map((cell) => {
      const base = { key: `agg-${cell.d}-${cell.c}`, text: valText(cell.v), nan: cell.v === null, agg: cell.rs.length > 1 };
      if (layout === "melted" || layout === "stacked") {
        const pos = posIn(cell);
        return { ...base, x: RX.val, y: RY + Math.max(pos, 0) * RY, show: pos >= 0 };
      }
      return { ...base, x: WX(CITIES.indexOf(cell.c)), y: 2 * RY + DATES.indexOf(cell.d) * RY, show: fromWide };
    });
  const chips = [...recChips, ...extraChips];

  const nRows = layout === "long" ? recs.length : layout === "melted" ? meltOrder.length : layout === "stacked" ? stackOrder.length : DATES.length;
  const H = layout === "wide" ? 2 * RY + 3 * RY + 6 : RY + nRows * RY + 6;

  function go(next: Layout, c: string, table = false) {
    setLayout(next);
    setCode(c);
    setError(false);
    setUsedTable(table);
  }
  function pivot() {
    if (sc === "duplicate") {
      setError(true);
      setCode('long.pivot(index="date", columns="city", values="temp")');
      return;
    }
    go("wide", 'wide = long.pivot(index="date", columns="city", values="temp")');
  }

  const rowLabels: { d: string; c: string }[] =
    layout === "long" ? recs.map((r) => ({ d: r.date, c: r.city })) : layout === "melted" ? meltOrder.map((x) => ({ d: x.d, c: x.c })) : stackOrder.map((x) => ({ d: x.d, c: x.c }));

  const story: ReactNode = error ? (
    <>
      Tuesday in Rome has two readings (14 and 16). <code>pivot</code> cannot choose one for that cell, so it stops with an error.{" "}
      <code>pivot</code> only reshapes. <code>pivot_table</code> reshapes <em>and combines</em> repeats (mean by default).
    </>
  ) : layout === "long" ? (
    <>
      <strong>Long (tidy) shape</strong>: one row per reading, one column per kind of fact. It is easy to filter, group and add to. Most charting
      and model libraries want it.
    </>
  ) : layout === "wide" ? (
    <>
      <strong>Wide shape</strong>: one row per date, one column per city. The numbers moved into a grid. The cities are now column names, and{" "}
      <code>date</code> is the index (the row labels). {usedTable ? "The two Tuesday/Rome readings became their mean, 15.0. The two original values no longer show." : ""}
      {sc === "missing" ? " Wednesday/Rome has no reading, so its cell is NaN (a blank), and the column turned into decimals." : ""}
    </>
  ) : layout === "melted" ? (
    <>
      <strong>melt</strong> goes back to long, column by column: all of Oslo, then all of Rome. Rows are numbered again from 0.
      {sc === "missing" ? " The blank cell becomes a row with NaN: melt keeps it." : ""}
    </>
  ) : (
    <>
      <strong>stack</strong> moves the column names into the row labels, row by row: date by date. The result is a Series (one column) with two
      levels of labels, called a MultiIndex.
      {sc === "missing"
        ? " The old stack() in pandas 2.x drops the NaN reading. The new version (future_stack=True, the default in pandas 3.0) keeps it."
        : ""}
    </>
  );

  return (
    <Figure
      title="Long ↔ wide: move the numbers"
      caption={
        <>
          Each number is a chip that moves when you change the shape. Go long → wide with <code>pivot</code>, and back with <code>melt</code> or{" "}
          <code>stack</code>. Compare the row order. Then try the “missing reading” and “duplicate reading” data.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Data"
            value={sc}
            onChange={(v) => {
              setSc(v);
              go("long", "long   # one row per (date, city) reading");
            }}
            options={[
              { value: "clean", label: "clean" },
              { value: "missing", label: "missing reading" },
              { value: "duplicate", label: "duplicate reading" },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            {layout === "long" || layout === "melted" ? (
              <>
                <Button variant="primary" onClick={layout === "melted" ? () => go("wide", 'wide = melted.pivot(index="date", columns="city", values="temp")') : pivot}>
                  pivot →
                </Button>
                {sc === "duplicate" && layout === "long" && (
                  <Button onClick={() => go("wide", 'wide = long.pivot_table(index="date", columns="city", values="temp", aggfunc="mean")', true)}>
                    pivot_table(aggfunc=&quot;mean&quot;) →
                  </Button>
                )}
              </>
            ) : layout === "stacked" ? (
              <Button variant="primary" onClick={() => go("wide", "wide = stacked.unstack()")}>
                unstack →
              </Button>
            ) : (
              <>
                <Button variant="primary" onClick={() => go("melted", 'melted = wide.reset_index().melt(id_vars="date", value_name="temp")')}>
                  ← melt
                </Button>
                <Button onClick={() => go("stacked", "stacked = wide.stack()")}>← stack</Button>
              </>
            )}
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => go("long", "long   # one row per (date, city) reading")} disabled={layout === "long" && !error}>
              Reset
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="shape" value={layout === "wide" ? `(3, 2)` : layout === "stacked" ? `(${nRows},)` : `(${nRows}, 3)`} />
            <Readout label="object" value={layout === "stacked" ? "Series" : "DataFrame"} />
            <Readout label="index" value={<span className="text-[12px]">{layout === "wide" ? "date" : layout === "stacked" ? "(date, city)" : "0 … n−1"}</span>} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Console prompt={code} error={error}>
          {error ? "ValueError: Index contains duplicate entries, cannot reshape" : undefined}
        </Console>
      </div>
      <div className="mt-4 overflow-x-auto">
        <div className="relative mx-auto font-mono text-[12.5px] transition-[height] duration-500" style={{ width: 240, height: H }}>
          {/* Headers and labels (static per layout, popping in) */}
          {layout === "wide" ? (
            <div key={`w-${sc}`} className="pi-pop">
              <div className="absolute font-semibold text-zinc-400" style={{ left: RX.date, top: 4 }}>
                city
              </div>
              {CITIES.map((c, j) => (
                <div key={c} className="absolute text-center font-semibold text-zinc-700" style={{ left: WX(j), top: 4, width: CHIP_W }}>
                  {c}
                </div>
              ))}
              <div className="absolute font-semibold text-zinc-400" style={{ left: RX.date, top: RY + 4 }}>
                date
              </div>
              {DATES.map((d, i) => (
                <div key={d} className="absolute font-semibold text-zinc-900" style={{ left: RX.date, top: 2 * RY + i * RY + 4 }}>
                  {d}
                </div>
              ))}
            </div>
          ) : (
            <div key={`${layout}-${sc}`} className="pi-pop">
              {layout !== "stacked" && (
                <div className="absolute font-semibold text-zinc-500" style={{ left: RX.date, top: 4 }}>
                  date
                </div>
              )}
              {layout !== "stacked" && (
                <div className="absolute font-semibold text-zinc-500" style={{ left: RX.city, top: 4 }}>
                  city
                </div>
              )}
              {layout === "stacked" && (
                <div className="absolute text-[11px] text-zinc-400" style={{ left: RX.date, top: 4 }}>
                  date &nbsp; city
                </div>
              )}
              <div className="absolute text-center font-semibold text-zinc-500" style={{ left: RX.val, top: 4, width: CHIP_W }}>
                {layout === "stacked" ? "" : "temp"}
              </div>
              {rowLabels.map((l, k) => (
                <div key={k}>
                  {layout !== "stacked" && (
                    <div className="absolute text-[10px] text-zinc-400" style={{ left: RX.idx, top: RY + k * RY + 5 }}>
                      {k}
                    </div>
                  )}
                  <div
                    className={`absolute ${layout === "stacked" ? "font-semibold text-zinc-900" : "text-zinc-700"}`}
                    style={{ left: RX.date, top: RY + k * RY + 4 }}
                  >
                    {layout === "stacked" && k > 0 && rowLabels[k - 1].d === l.d ? "" : l.d}
                  </div>
                  <div className={`absolute ${layout === "stacked" ? "font-semibold text-zinc-900" : "text-zinc-700"}`} style={{ left: RX.city, top: RY + k * RY + 4 }}>
                    {l.c}
                  </div>
                </div>
              ))}
            </div>
          )}
          {/* Value chips */}
          {chips.map((ch) => (
            <div
              key={ch.key}
              className="absolute flex items-center justify-center rounded-md font-semibold tabular-nums transition-all duration-700 ease-in-out"
              style={{
                left: ch.x,
                top: ch.y,
                width: CHIP_W,
                height: 24,
                opacity: ch.show ? 1 : 0,
                transform: ch.show ? "none" : "scale(0.7)",
                background: ch.nan ? "#ffffff" : ch.agg ? tint(C.violet, 0.3) : tint(C.blue, 0.22),
                border: ch.nan ? `1.5px dashed ${C.red}` : `1.5px solid ${ch.agg ? C.violet : C.blue}`,
                color: ch.nan ? C.red : C.ink,
              }}
            >
              {ch.text}
            </div>
          ))}
        </div>
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: "a reading", color: C.blue, shape: "box" },
          { label: "combined by pivot_table", color: C.violet, shape: "box" },
          { label: "NaN (no reading)", color: C.red, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. concat along axis 0 / 1
// ------------------------------------------------------------------

const Q1 = { cols: ["store", "sales"], index: [0, 1], rows: [["A", 10], ["B", 20]] as Val[][] };
const Q2 = { cols: ["store", "sales", "returns"], index: [0], rows: [["C", 30, 2]] as Val[][] };
const XA = { cols: ["x"], index: ["r1", "r2", "r3"], rows: [[1], [2], [3]] as Val[][] };
const XB = { cols: ["y"], index: ["r2", "r4"], rows: [[10], [20]] as Val[][] };

export function ConcatVisualizer() {
  const [axis, setAxis] = useState<0 | 1>(0);
  const [join, setJoin] = useState<"outer" | "inner">("outer");
  const [ignore, setIgnore] = useState(false);

  let cols: string[];
  let index: (string | number)[];
  let rows: Val[][];
  let src: (0 | 1)[][]; // which input each cell came from
  if (axis === 0) {
    cols = join === "outer" ? ["store", "sales", "returns"] : ["store", "sales"];
    const pick = (t: typeof Q1, r: Val[]) => cols.map((c) => (t.cols.includes(c) ? r[t.cols.indexOf(c)] : null));
    rows = [...Q1.rows.map((r) => pick(Q1, r)), ...Q2.rows.map((r) => pick(Q2, r))];
    index = ignore ? [0, 1, 2] : [...Q1.index, ...Q2.index];
    src = [...Q1.rows.map(() => cols.map(() => 0 as const)), ...Q2.rows.map(() => cols.map(() => 1 as const))];
    // returns becomes float64 once NaN appears
    if (join === "outer") rows = rows.map((r) => [r[0], r[1], r[2] === null ? null : fmtFloat(r[2] as number)]);
  } else {
    cols = ["x", "y"];
    index = join === "outer" ? ["r1", "r2", "r3", "r4"] : ["r2"];
    const get = (t: typeof XA, i: string | number) => {
      const k = t.index.indexOf(i as string);
      return k >= 0 ? t.rows[k][0] : null;
    };
    rows = index.map((i) => [get(XA, i), get(XB, i)]);
    if (join === "outer") rows = rows.map((r) => r.map((v) => (v === null ? null : fmtFloat(v as number))));
    src = index.map(() => [0, 1] as (0 | 1)[]);
  }
  const dupIndex = new Set(index).size !== index.length;
  const nan = rows.reduce((a, r) => a + r.filter((v) => v === null).length, 0);
  const code =
    axis === 0
      ? `pd.concat([q1, q2]${join === "inner" ? ', join="inner"' : ""}${ignore ? ", ignore_index=True" : ""})`
      : `pd.concat([a, b], axis=1${join === "inner" ? ', join="inner"' : ""})`;
  const srcColor = [C.blue, C.orange];

  const story =
    axis === 0 ? (
      <>
        <strong>axis=0</strong> puts rows under each other and <em>matches columns by name</em>. {join === "outer" ? "q1 has no 'returns' column, so its rows get NaN there." : "join=\"inner\" keeps only the columns both tables have, so 'returns' is gone."}{" "}
        {dupIndex ? (
          <>
            The row labels are now <strong>0, 1, 0</strong>, so 0 repeats. <code>.loc[0]</code> (pick rows by label) would give two rows. Use{" "}
            <code>ignore_index=True</code>.
          </>
        ) : (
          "ignore_index=True numbers the rows again from 0."
        )}
      </>
    ) : (
      <>
        <strong>axis=1</strong> puts tables side by side and <em>matches rows by row label</em>, not by position.{" "}
        {join === "outer" ? "r1 and r3 have no y, and r4 has no x. They get NaN, and whole numbers turn into decimals." : "join=\"inner\" keeps only labels that both tables have: r2."}
      </>
    );

  return (
    <Figure
      title="concat: under each other, or side by side"
      caption={
        <>
          <code>concat</code> never matches on the <em>values</em> in cells (<code>merge</code> does that). It glues tables in one direction and lines up
          the other by labels. Cell colour shows which table a value came from.
        </>
      }
      controls={
        <div className="flex flex-wrap items-end gap-5">
          <Segmented
            label="axis"
            value={axis}
            onChange={(v) => {
              setAxis(v);
              setIgnore(false);
            }}
            options={[
              { value: 0, label: "0 (rows)" },
              { value: 1, label: "1 (columns)" },
            ]}
          />
          <Segmented
            label="join"
            value={join}
            onChange={setJoin}
            options={[
              { value: "outer", label: "outer" },
              { value: "inner", label: "inner" },
            ]}
          />
          {axis === 0 && <Toggle label="ignore_index=True" checked={ignore} onChange={setIgnore} />}
          <Readouts cols={2}>
            <Readout label="result shape" value={`(${rows.length}, ${cols.length})`} />
            <Readout label="NaN cells" value={nan} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Console prompt={code} />
      </div>
      <div className="mt-4 grid items-start gap-4 sm:grid-cols-[auto_auto_minmax(0,1fr)]">
        <div className="space-y-3">
          {(axis === 0 ? [Q1, Q2] : [XA, XB]).map((t, i) => (
            <DataTable
              key={i}
              size="sm"
              title={axis === 0 ? (i === 0 ? "q1" : "q2") : i === 0 ? "a" : "b"}
              columns={t.cols}
              index={t.index}
              rows={t.rows}
              cellStyle={() => ({ bg: tint(srcColor[i], 0.14) })}
            />
          ))}
        </div>
        <div className="hidden self-center text-2xl text-zinc-300 sm:block">→</div>
        <div key={`${axis}-${join}-${ignore}`} className="pi-pop">
          <DataTable
            title="result"
            columns={cols}
            index={index}
            rows={rows}
            cellStyle={(r, c) => (rows[r][c] === null ? { bg: tint(C.red, 0.08) } : { bg: tint(srcColor[src[r][c]], 0.14) })}
            rowClassName={(r) => (dupIndex && index.indexOf(index[r]) !== index.lastIndexOf(index[r]) ? "bg-rose-50" : "")}
          />
          {dupIndex && <p className="mt-1 text-[12px] text-rose-600">duplicate index label 0</p>}
        </div>
      </div>
      <Legend
        className="mt-3"
        items={[
          { label: axis === 0 ? "from q1" : "from a", color: C.blue, shape: "box" },
          { label: axis === 0 ? "from q2" : "from b", color: C.orange, shape: "box" },
          { label: "NaN (nothing to line up)", color: C.red, shape: "box" },
        ]}
      />
    </Figure>
  );
}
