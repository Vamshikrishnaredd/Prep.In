"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { mulberry32 } from "@/lib/rng";
import { ErrorBox, groupColor, tint } from "./_shared";

// ------------------------------------------------------------------
// Data + a tiny window-function engine (everything is computed in TS)
// ------------------------------------------------------------------

type Sale = { id: number; rep: string; dept: string; day: number; amount: number };

const SALES: Sale[] = [
  { id: 1, rep: "Ana", dept: "East", day: 1, amount: 120 },
  { id: 2, rep: "Ben", dept: "East", day: 2, amount: 150 },
  { id: 3, rep: "Cy", dept: "East", day: 3, amount: 150 },
  { id: 4, rep: "Dee", dept: "East", day: 5, amount: 90 },
  { id: 5, rep: "Eli", dept: "North", day: 1, amount: 200 },
  { id: 6, rep: "Fay", dept: "North", day: 2, amount: 80 },
  { id: 7, rep: "Gus", dept: "North", day: 4, amount: 200 },
  { id: 8, rep: "Hal", dept: "West", day: 1, amount: 60 },
  { id: 9, rep: "Ivy", dept: "West", day: 3, amount: 110 },
  { id: 10, rep: "Jo", dept: "West", day: 4, amount: 110 },
];
const DEPTS = ["East", "North", "West"];

type OrderCol = "amount" | "day";
type OrderKey = OrderCol | "none";
type Fn = "ROW_NUMBER" | "RANK" | "DENSE_RANK" | "LAG" | "LEAD" | "SUM" | "AVG" | "COUNT" | "MAX" | "MIN";

/** start: null = UNBOUNDED PRECEDING, negative = n PRECEDING, 0 = CURRENT ROW.
 *  end: null = UNBOUNDED FOLLOWING, 0 = CURRENT ROW, positive = n FOLLOWING. */
type Frame = { unit: "ROWS" | "RANGE"; start: number | null; end: number | null };

type Spec = { part: boolean; order: OrderKey; desc: boolean; tie?: (a: Sale, b: Sale) => number };
type Item = {
  row: Sale;
  index: number; // global position in the output
  part: number; // partition number
  base: number; // global index of the partition's first row
  pos: number; // position inside the partition
  size: number; // partition size
  peerStart: number; // first position with the same ORDER BY value
  peerEnd: number; // last position with the same ORDER BY value
};
type Out = { value: number | null; refs: number[] };

const byId = (a: Sale, b: Sale) => a.id - b.id;
const range = (a: number, b: number) => {
  const r: number[] = [];
  for (let k = a; k <= b; k++) r.push(k);
  return r;
};

/** Sort rows the way the window sees them and annotate partitions and peers. */
function layout(spec: Spec): Item[] {
  const key: OrderCol | null = spec.order === "none" ? null : spec.order;
  const pOf = (r: Sale) => (spec.part ? DEPTS.indexOf(r.dept) : 0);
  const tie = spec.tie ?? byId;
  const sorted = [...SALES].sort((a, b) => {
    if (pOf(a) !== pOf(b)) return pOf(a) - pOf(b);
    if (key) {
      const d = a[key] - b[key];
      if (d !== 0) return spec.desc ? -d : d;
    }
    return tie(a, b);
  });
  const items: Item[] = [];
  let start = 0;
  while (start < sorted.length) {
    const p = pOf(sorted[start]);
    let end = start;
    while (end + 1 < sorted.length && pOf(sorted[end + 1]) === p) end++;
    const size = end - start + 1;
    for (let k = 0; k < size; k++) {
      const row = sorted[start + k];
      let ps = k;
      let pe = k;
      if (!key) {
        ps = 0;
        pe = size - 1;
      } else {
        while (ps > 0 && sorted[start + ps - 1][key] === row[key]) ps--;
        while (pe < size - 1 && sorted[start + pe + 1][key] === row[key]) pe++;
      }
      items.push({ row, index: start + k, part: p, base: start, pos: k, size, peerStart: ps, peerEnd: pe });
    }
    start = end + 1;
  }
  return items;
}

/** Frame as [lo, hi] positions inside the partition (lo > hi means an empty frame). */
function frameBounds(it: Item, f: Frame | null, hasOrder: boolean): [number, number] {
  if (f === null) return hasOrder ? [0, it.peerEnd] : [0, it.size - 1]; // the SQL default
  const rows = f.unit === "ROWS";
  const lo = f.start === null ? 0 : rows ? Math.max(0, it.pos + f.start) : it.peerStart;
  const hi = f.end === null ? it.size - 1 : rows ? Math.min(it.size - 1, it.pos + f.end) : it.peerEnd;
  return [lo, hi];
}

function aggregate(fn: Fn, v: number[]): number | null {
  if (fn === "COUNT") return v.length;
  if (v.length === 0) return null;
  if (fn === "SUM") return v.reduce((s, x) => s + x, 0);
  if (fn === "AVG") return v.reduce((s, x) => s + x, 0) / v.length;
  if (fn === "MAX") return Math.max(...v);
  if (fn === "MIN") return Math.min(...v);
  return null;
}

function computeFn(fn: Fn, items: Item[], key: OrderCol | null, offset: number, frame: Frame | null): Out[] {
  return items.map((it) => {
    if (fn === "ROW_NUMBER") return { value: it.pos + 1, refs: range(it.base, it.base + it.pos) };
    if (fn === "RANK") return { value: it.peerStart + 1, refs: range(it.base, it.base + it.peerEnd) };
    if (fn === "DENSE_RANK") {
      let d = 0;
      for (let k = 0; k <= it.peerStart; k++) {
        if (k === 0 || !key || items[it.base + k].row[key] !== items[it.base + k - 1].row[key]) d++;
      }
      return { value: d, refs: range(it.base, it.base + it.peerEnd) };
    }
    if (fn === "LAG" || fn === "LEAD") {
      const p = it.pos + (fn === "LAG" ? -offset : offset);
      if (p < 0 || p >= it.size) return { value: null, refs: [] };
      return { value: items[it.base + p].row.amount, refs: [it.base + p] };
    }
    const [lo, hi] = frameBounds(it, frame, key !== null);
    const refs = lo <= hi ? range(it.base + lo, it.base + hi) : [];
    return { value: aggregate(fn, refs.map((j) => items[j].row.amount)), refs };
  });
}

const fmtN = (v: number | null) => (v === null ? "NULL" : Number.isInteger(v) ? String(v) : v.toFixed(2));
const EMPTY: ReadonlySet<number> = new Set<number>();

function aggText(fn: Fn, vals: number[], value: number | null): string {
  if (vals.length === 0) return fn === "COUNT" ? "COUNT = 0" : `${fn} of an empty frame = NULL`;
  if (fn === "SUM") return `SUM = ${vals.join(" + ")} = ${fmtN(value)}`;
  if (fn === "AVG") return `AVG = (${vals.join(" + ")}) / ${vals.length} = ${fmtN(value)}`;
  if (fn === "COUNT") return `COUNT = ${vals.length} rows in the frame`;
  return `${fn} of (${vals.join(", ")}) = ${fmtN(value)}`;
}

function frameSql(f: Frame): string {
  const b = (x: number | null, side: "s" | "e") => {
    if (x === null) return side === "s" ? "UNBOUNDED PRECEDING" : "UNBOUNDED FOLLOWING";
    if (x === 0) return "CURRENT ROW";
    return x < 0 ? `${-x} PRECEDING` : `${x} FOLLOWING`;
  };
  return `${f.unit} BETWEEN ${b(f.start, "s")} AND ${b(f.end, "e")}`;
}

// ------------------------------------------------------------------
// Small presentational pieces
// ------------------------------------------------------------------

const TOKENS =
  /\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|PARTITION BY|OVER|AS|WINDOW|DESC|ASC|ROWS|RANGE|BETWEEN|AND|PRECEDING|FOLLOWING|CURRENT ROW|UNBOUNDED|DENSE_RANK|ROW_NUMBER|RANK|SUM|AVG|LAG|LEAD|COUNT|MAX|MIN)\b/;
const FUNCS = new Set(["DENSE_RANK", "ROW_NUMBER", "RANK", "SUM", "AVG", "LAG", "LEAD", "COUNT", "MAX", "MIN"]);

function SqlText({ code }: { code: string }) {
  return (
    <pre
      className="overflow-x-auto rounded-lg px-4 py-3 text-[12.5px] leading-relaxed max-sm:whitespace-pre-wrap max-sm:px-3 max-sm:text-[11.5px]"
      style={{ backgroundColor: "#0f172a", color: "#e2e8f0" }}
    >
      {code.split("\n").map((line, li) => {
        const ci = line.indexOf("--");
        const body = ci >= 0 ? line.slice(0, ci) : line;
        const cmt = ci >= 0 ? line.slice(ci) : "";
        return (
          <div key={li}>
            {body.split(TOKENS).map((t, ti) =>
              ti % 2 === 1 ? (
                <span key={ti} style={{ color: FUNCS.has(t) ? "#fcd34d" : "#7dd3fc", fontWeight: 600 }}>
                  {t}
                </span>
              ) : (
                <span key={ti}>{t}</span>
              ),
            )}
            {cmt ? <span style={{ color: "#94a3b8" }}>{cmt}</span> : null}
            {line === "" ? " " : null}
          </div>
        );
      })}
    </pre>
  );
}

function Pills<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: "#64748b" }}>
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className="rounded-md border px-2.5 py-1 text-xs font-semibold"
              style={{
                borderColor: on ? C.blue : "#cbd5e1",
                backgroundColor: on ? C.blue : "transparent",
                color: on ? "#ffffff" : undefined,
              }}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Th({ children, mark }: { children: ReactNode; mark?: string }) {
  return (
    <th
      className="whitespace-nowrap px-3 py-2 text-left text-xs font-semibold"
      style={{ backgroundColor: "#f1f5f9", color: "#334155", borderBottom: "1px solid #cbd5e1" }}
    >
      {children}
      {mark ? (
        <span className="ml-1 rounded px-1 text-[10px]" style={{ backgroundColor: C.blue, color: "#ffffff" }}>
          {mark}
        </span>
      ) : null}
    </th>
  );
}

type ResCol = { label: string; cell: (i: number) => ReactNode; bg?: (i: number) => string | undefined };

function WinTable({
  items,
  cols,
  part,
  order,
  desc,
  selected,
  onSelect,
  refs,
}: {
  items: Item[];
  cols: ResCol[];
  part: boolean;
  order: OrderKey;
  desc: boolean;
  selected: number;
  onSelect: (i: number) => void;
  refs: ReadonlySet<number>;
}) {
  const arrow = desc ? "DESC" : "ASC";
  return (
    <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "#cbd5e1" }}>
      <table className="w-full border-collapse text-sm tabular-nums">
        <thead>
          <tr>
            <Th>id</Th>
            <Th>rep</Th>
            <Th mark={part ? "PARTITION" : undefined}>dept</Th>
            <Th mark={order === "day" ? `ORDER ${arrow}` : undefined}>day</Th>
            <Th mark={order === "amount" ? `ORDER ${arrow}` : undefined}>amount</Th>
            {cols.map((c) => (
              <Th key={c.label}>{c.label}</Th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => {
            const base = part ? groupColor(it.part) : C.blue;
            const isSel = i === selected;
            const isRef = refs.has(i);
            const bg = isSel ? tint(base, 0.4) : isRef ? tint(base, 0.62) : tint(base, 0.9);
            return (
              <tr
                key={it.row.id}
                tabIndex={0}
                onClick={() => onSelect(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(i);
                  }
                }}
                className="cursor-pointer"
                style={{
                  backgroundColor: bg,
                  color: "#0f172a",
                  fontWeight: isSel || isRef ? 600 : 400,
                  borderTop: it.pos === 0 && i > 0 ? `2px solid ${base}` : "1px solid #e2e8f0",
                }}
              >
                <td className="px-3 py-1.5" style={{ boxShadow: `inset 4px 0 0 ${base}` }}>
                  {it.row.id}
                </td>
                <td className="px-3 py-1.5">{it.row.rep}</td>
                <td className="px-3 py-1.5">{it.row.dept}</td>
                <td className="px-3 py-1.5">{it.row.day}</td>
                <td className="px-3 py-1.5">{it.row.amount}</td>
                {cols.map((c) => (
                  <td key={c.label} className="px-3 py-1.5 font-bold" style={{ backgroundColor: c.bg?.(i) }}>
                    {c.cell(i)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const nullCell = (v: number | null) =>
  v === null ? (
    <span className="text-xs font-normal italic" style={{ color: "#94a3b8" }}>
      NULL
    </span>
  ) : (
    fmtN(v)
  );

// ------------------------------------------------------------------
// Figure 1: GROUP BY collapses, a window keeps the rows
// ------------------------------------------------------------------

type AggFn = "SUM" | "AVG" | "COUNT" | "MAX";

export function GroupVsWindow() {
  const [agg, setAgg] = useState<AggFn>("SUM");
  const [focus, setFocus] = useState<string | null>(null);
  const [showRep, setShowRep] = useState(false);

  const groups = useMemo(
    () =>
      DEPTS.map((d) => {
        const v = SALES.filter((s) => s.dept === d).map((s) => s.amount);
        return { dept: d, n: v.length, value: aggregate(agg, v) };
      }),
    [agg],
  );
  const items = useMemo(() => layout({ part: true, order: "none", desc: false }), []);
  const outs = useMemo(() => computeFn(agg, items, null, 1, null), [agg, items]);
  const refs = useMemo(
    () => new Set(items.filter((it) => it.row.dept === focus).map((it) => it.index)),
    [items, focus],
  );
  const expr = agg === "COUNT" ? "COUNT(*)" : `${agg}(amount)`;
  const toggle = (d: string) => setFocus((f) => (f === d ? null : d));
  const focusGroup = groups.find((g) => g.dept === focus);

  return (
    <Figure
      title="Collapse or keep: GROUP BY vs OVER (PARTITION BY)"
      caption="Click a department on either side to link the two views."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Aggregate"
            size="sm"
            value={agg}
            options={[
              { value: "SUM", label: "SUM" },
              { value: "AVG", label: "AVG" },
              { value: "COUNT", label: "COUNT" },
              { value: "MAX", label: "MAX" },
            ]}
            onChange={(v) => setAgg(v as AggFn)}
          />
          <Toggle label="Also SELECT rep in the GROUP BY query" checked={showRep} onChange={setShowRep} />
        </ControlGrid>
      }
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <div className="text-xs font-bold uppercase tracking-wide" style={{ color: "#64748b" }}>
            GROUP BY: 10 rows in, 3 rows out
          </div>
          <SqlText
            code={`SELECT dept${showRep ? ", rep" : ""}, ${expr} AS dept_total\nFROM   sales\nGROUP  BY dept;`}
          />
          {showRep ? (
            <ErrorBox
              message={'column "sales.rep" must appear in the GROUP BY clause or be used in an aggregate function'}
              hint="the per-person detail is gone once rows are folded. Use a window function to keep it."
            />
          ) : (
            <div className="overflow-hidden rounded-lg border" style={{ borderColor: "#cbd5e1" }}>
              <table className="w-full border-collapse text-sm tabular-nums">
                <thead>
                  <tr>
                    <Th>dept</Th>
                    <Th>dept_total</Th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((g, gi) => {
                    const on = focus === g.dept;
                    return (
                      <tr
                        key={g.dept}
                        tabIndex={0}
                        onClick={() => toggle(g.dept)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggle(g.dept);
                          }
                        }}
                        className="cursor-pointer"
                        style={{
                          backgroundColor: tint(groupColor(gi), on ? 0.5 : 0.9),
                          color: "#0f172a",
                          fontWeight: on ? 700 : 400,
                          borderTop: "1px solid #e2e8f0",
                        }}
                      >
                        <td className="px-3 py-2" style={{ boxShadow: `inset 4px 0 0 ${groupColor(gi)}` }}>
                          {g.dept}
                        </td>
                        <td className="px-3 py-2 font-bold">{fmtN(g.value)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <div className="text-xs font-bold uppercase tracking-wide" style={{ color: "#64748b" }}>
            Window: 10 rows in, 10 rows out
          </div>
          <SqlText
            code={`SELECT rep, dept, amount,\n       ${expr} OVER (PARTITION BY dept) AS dept_total\nFROM   sales;`}
          />
          <WinTable
            items={items}
            part
            order="none"
            desc={false}
            selected={-1}
            refs={refs}
            onSelect={(i) => toggle(items[i].row.dept)}
            cols={[{ label: "dept_total", cell: (i) => nullCell(outs[i].value) }]}
          />
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="GROUP BY output" value="3 rows" sub="one per dept" color={C.orange} />
        <Readout label="Window output" value="10 rows" sub="every input row kept" color={C.blue} />
        <Readout
          label={focusGroup ? `${focusGroup.dept} ${agg}` : "Pick a dept"}
          value={focusGroup ? fmtN(focusGroup.value) : "-"}
          sub={focusGroup ? `same number on all ${focusGroup.n} of its rows` : "click a row"}
        />
      </Readouts>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 2: the window builder
// ------------------------------------------------------------------

const FN_OPTIONS: { value: Fn; label: string }[] = [
  { value: "ROW_NUMBER", label: "ROW_NUMBER" },
  { value: "RANK", label: "RANK" },
  { value: "DENSE_RANK", label: "DENSE_RANK" },
  { value: "SUM", label: "SUM" },
  { value: "AVG", label: "AVG" },
  { value: "LAG", label: "LAG" },
  { value: "LEAD", label: "LEAD" },
];

function explainRow(fn: Fn, it: Item, o: Out, items: Item[], offset: number, hasOrder: boolean): string {
  if (fn === "ROW_NUMBER") return `Position ${it.pos + 1} of ${it.size} in this partition after sorting, so ROW_NUMBER = ${o.value}.`;
  if (fn === "RANK")
    return `${it.peerStart} row(s) sort strictly ahead of this row and its ties, so RANK = ${it.peerStart} + 1 = ${o.value}.`;
  if (fn === "DENSE_RANK")
    return `${(o.value ?? 1) - 1} distinct ORDER BY value(s) come before this one, so DENSE_RANK = ${o.value}.`;
  if (fn === "LAG" || fn === "LEAD") {
    const dir = fn === "LAG" ? "back" : "ahead";
    if (o.value === null) return `There is no row ${offset} step(s) ${dir} inside this partition, so ${fn} returns NULL.`;
    const src = items[o.refs[0]].row;
    return `${fn} reads amount from ${src.rep}, ${offset} row(s) ${dir} in the sorted partition: ${o.value}.`;
  }
  const vals = o.refs.map((j) => items[j].row.amount);
  const why = hasOrder
    ? "Default frame with ORDER BY: partition start through the last tied row."
    : "No ORDER BY: the frame is the whole partition.";
  return `${why} ${aggText(fn, vals, o.value)}`;
}

export function WindowBuilder() {
  const [fn, setFn] = useState<Fn>("RANK");
  const [part, setPart] = useState<"none" | "dept">("dept");
  const [order, setOrder] = useState<OrderKey>("amount");
  const [desc, setDesc] = useState(true);
  const [offset, setOffset] = useState(1);
  const [sel, setSel] = useState(0);

  const key: OrderCol | null = order === "none" ? null : order;
  const items = useMemo(() => layout({ part: part === "dept", order, desc }), [part, order, desc]);
  const outs = useMemo(() => computeFn(fn, items, key, offset, null), [fn, items, key, offset]);
  const refs = useMemo(() => new Set(outs[sel]?.refs ?? []), [outs, sel]);

  const overParts: string[] = [];
  if (part === "dept") overParts.push("PARTITION BY dept");
  if (order !== "none") overParts.push(`ORDER BY ${order}${desc ? " DESC" : ""}`);
  const over = `OVER (${overParts.join(" ")})`;
  const call =
    fn === "ROW_NUMBER" || fn === "RANK" || fn === "DENSE_RANK"
      ? `${fn}()`
      : fn === "LAG" || fn === "LEAD"
        ? `${fn}(amount${offset === 1 ? "" : `, ${offset}`})`
        : `${fn}(amount)`;
  let note = "";
  if (fn === "SUM" || fn === "AVG")
    note =
      order === "none"
        ? "-- no ORDER BY: the frame is the whole partition"
        : "-- default frame: RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW";
  else if (fn === "LAG" || fn === "LEAD") note = "-- NULL when there is no row that far away in the partition";
  else note = "-- ranking functions ignore the frame";
  const sql = `SELECT rep, dept, day, amount,\n       ${call} ${over} AS result\nFROM   sales;\n${note}`;

  const isOffsetFn = fn === "LAG" || fn === "LEAD";
  const selItem = items[sel];
  const selOut = outs[sel];

  return (
    <Figure
      title="Build a window function"
      caption="Click any result row to see exactly which rows its window touches (highlighted)."
      controls={
        <div className="flex flex-col gap-3">
          <Pills label="Function" options={FN_OPTIONS} value={fn} onChange={setFn} />
          <ControlGrid cols={3}>
            <Segmented
              label="PARTITION BY"
              size="sm"
              value={part}
              options={[
                { value: "none", label: "none" },
                { value: "dept", label: "dept" },
              ]}
              onChange={(v) => setPart(v as "none" | "dept")}
            />
            <Segmented
              label="ORDER BY"
              size="sm"
              value={order}
              options={[
                { value: "none", label: "none" },
                { value: "amount", label: "amount" },
                { value: "day", label: "day" },
              ]}
              onChange={(v) => setOrder(v as OrderKey)}
            />
            <Segmented
              label="Direction"
              size="sm"
              value={desc ? "DESC" : "ASC"}
              options={[
                { value: "ASC", label: "ASC" },
                { value: "DESC", label: "DESC" },
              ]}
              onChange={(v) => setDesc(v === "DESC")}
            />
          </ControlGrid>
          {isOffsetFn ? <Slider label="Offset" value={offset} onChange={setOffset} min={1} max={3} step={1} /> : null}
        </div>
      }
    >
      <SqlText code={sql} />
      {order === "none" && fn !== "SUM" && fn !== "AVG" ? (
        <p className="text-sm" style={{ color: "#b45309" }}>
          Without ORDER BY the row order inside a partition is arbitrary, so results here are not reproducible (some engines reject{" "}
          {fn} without it). Shown in id order.
        </p>
      ) : null}
      <WinTable
        items={items}
        part={part === "dept"}
        order={order}
        desc={desc}
        selected={sel}
        onSelect={setSel}
        refs={refs}
        cols={[{ label: "result", cell: (i) => nullCell(outs[i].value) }]}
      />
      {selItem && selOut ? (
        <>
          <Readouts cols={3}>
            <Readout label="Selected row" value={selItem.row.rep} sub={`${selItem.row.dept}, day ${selItem.row.day}, amount ${selItem.row.amount}`} />
            <Readout label="Rows it looks at" value={String(selOut.refs.length)} sub={`partition has ${selItem.size} row(s)`} color={C.orange} />
            <Readout label="result" value={fmtN(selOut.value)} color={C.blue} />
          </Readouts>
          <p className="text-sm">{explainRow(fn, selItem, selOut, items, offset, order !== "none")}</p>
        </>
      ) : null}
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 3: ties - ROW_NUMBER vs RANK vs DENSE_RANK
// ------------------------------------------------------------------

export function RankTies() {
  const [part, setPart] = useState(false);
  const [tb, setTb] = useState(false);
  const [seed, setSeed] = useState(1);
  const [n, setN] = useState(2);

  const items = useMemo(() => {
    const k = (r: Sale) => mulberry32(seed * 101 + r.id)();
    return layout({
      part,
      order: "amount",
      desc: true,
      tie: tb ? byId : (a, b) => k(a) - k(b),
    });
  }, [part, tb, seed]);
  const rn = useMemo(() => computeFn("ROW_NUMBER", items, "amount", 1, null), [items]);
  const rk = useMemo(() => computeFn("RANK", items, "amount", 1, null), [items]);
  const dr = useMemo(() => computeFn("DENSE_RANK", items, "amount", 1, null), [items]);

  const kept = (o: Out[]) => o.filter((x) => (x.value ?? 99) <= n).length;
  const hot = (o: Out[]) => (i: number) => ((o[i].value ?? 99) <= n ? tint(C.green, 0.55) : undefined);
  const cols: ResCol[] = [
    { label: "row_number", cell: (i) => fmtN(rn[i].value), bg: hot(rn) },
    { label: "rank", cell: (i) => fmtN(rk[i].value), bg: hot(rk) },
    { label: "dense_rank", cell: (i) => fmtN(dr[i].value), bg: hot(dr) },
  ];
  const sql = `SELECT rep, dept, amount,\n       ROW_NUMBER() OVER w AS row_number,\n       RANK()       OVER w AS rank,\n       DENSE_RANK() OVER w AS dense_rank\nFROM   sales\nWINDOW w AS (${part ? "PARTITION BY dept " : ""}ORDER BY amount DESC${tb ? ", id" : ""});`;

  return (
    <Figure
      title="Ties: ROW_NUMBER vs RANK vs DENSE_RANK"
      caption={'Green cells are what "WHERE rank <= N" would keep. Shuffle the ties and watch who wins ROW_NUMBER.'}
      controls={
        <ControlGrid cols={2}>
          <Toggle label="PARTITION BY dept" checked={part} onChange={setPart} />
          <Toggle label="Add id as a tiebreaker" checked={tb} onChange={setTb} />
          <Slider label="Keep rank <= N" value={n} onChange={setN} min={1} max={4} step={1} />
          <div className="flex items-end">
            <Button onClick={() => setSeed((s) => s + 1)} variant="secondary" size="sm" disabled={tb}>
              Shuffle tied rows
            </Button>
          </div>
        </ControlGrid>
      }
    >
      <SqlText code={sql} />
      <WinTable items={items} cols={cols} part={part} order="amount" desc selected={-1} refs={EMPTY} onSelect={() => {}} />
      <Readouts cols={3}>
        <Readout label="ROW_NUMBER <= N" value={`${kept(rn)} rows`} sub="always N per partition" />
        <Readout label="RANK <= N" value={`${kept(rk)} rows`} sub="ties can overshoot N" color={C.orange} />
        <Readout label="DENSE_RANK <= N" value={`${kept(dr)} rows`} sub="N distinct values" color={C.violet} />
      </Readouts>
      <p className="text-sm">
        {tb
          ? "With a unique tiebreaker the order is fully determined, so ROW_NUMBER is reproducible."
          : "Tied rows are interchangeable to the database, so ROW_NUMBER may hand out 1, 2 to them in any order. RANK and DENSE_RANK never care."}
      </p>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 4: frame explorer
// ------------------------------------------------------------------

type Preset = "range-unb" | "rows-unb" | "rows-n" | "rows-c" | "whole";

function presetFrame(p: Preset, n: number): Frame {
  switch (p) {
    case "range-unb":
      return { unit: "RANGE", start: null, end: 0 };
    case "rows-unb":
      return { unit: "ROWS", start: null, end: 0 };
    case "rows-n":
      return { unit: "ROWS", start: -n, end: 0 };
    case "rows-c":
      return { unit: "ROWS", start: -n, end: n };
    default:
      return { unit: "ROWS", start: null, end: null };
  }
}

const PRESETS: { value: Preset; label: string }[] = [
  { value: "range-unb", label: "RANGE unbounded..current (default)" },
  { value: "rows-unb", label: "ROWS unbounded..current" },
  { value: "rows-n", label: "ROWS n preceding..current" },
  { value: "rows-c", label: "ROWS n before..n after" },
  { value: "whole", label: "Whole partition" },
];

export function FrameExplorer() {
  const [agg, setAgg] = useState<"SUM" | "AVG">("SUM");
  const [order, setOrder] = useState<OrderCol>("amount");
  const [part, setPart] = useState(true);
  const [preset, setPreset] = useState<Preset>("range-unb");
  const [n, setN] = useState(1);
  const [sel, setSel] = useState(2);

  const frame = presetFrame(preset, n);
  const items = useMemo(() => layout({ part, order, desc: false }), [part, order]);
  const outs = useMemo(
    () => computeFn(agg, items, order, 1, presetFrame(preset, n)),
    [agg, items, order, preset, n],
  );
  const refs = useMemo(() => new Set(outs[sel]?.refs ?? []), [outs, sel]);
  const maxV = Math.max(1, ...outs.map((o) => o.value ?? 0));

  const selItem = items[sel];
  const selOut = outs[sel];
  const vals = selOut ? selOut.refs.map((j) => items[j].row.amount) : [];
  const laterPeers = selItem ? selItem.peerEnd - selItem.pos : 0;

  const sql = `SELECT rep, dept, ${order === "day" ? "day, " : ""}amount,\n       ${agg}(amount) OVER (\n         ${part ? "PARTITION BY dept\n         " : ""}ORDER BY ${order}\n         ${frameSql(frame)}\n       ) AS result\nFROM   sales;`;

  return (
    <Figure
      title="Frame explorer: running totals and moving averages"
      caption="Click a row to see its frame. Order by amount (it has ties) and flip between RANGE and ROWS."
      controls={
        <div className="flex flex-col gap-3">
          <Pills label="Frame" options={PRESETS} value={preset} onChange={setPreset} />
          <ControlGrid cols={4}>
            <Segmented
              label="Aggregate"
              size="sm"
              value={agg}
              options={[
                { value: "SUM", label: "SUM" },
                { value: "AVG", label: "AVG" },
              ]}
              onChange={(v) => setAgg(v as "SUM" | "AVG")}
            />
            <Segmented
              label="ORDER BY"
              size="sm"
              value={order}
              options={[
                { value: "amount", label: "amount" },
                { value: "day", label: "day" },
              ]}
              onChange={(v) => setOrder(v as OrderCol)}
            />
            <Toggle label="PARTITION BY dept" checked={part} onChange={setPart} />
            <Slider
              label="n"
              value={n}
              onChange={setN}
              min={0}
              max={3}
              step={1}
              disabled={preset !== "rows-n" && preset !== "rows-c"}
            />
          </ControlGrid>
        </div>
      }
    >
      <SqlText code={sql} />
      <WinTable
        items={items}
        part={part}
        order={order}
        desc={false}
        selected={sel}
        onSelect={setSel}
        refs={refs}
        cols={[
          {
            label: "result",
            cell: (i) => (
              <div className="min-w-[96px]">
                <div>{nullCell(outs[i].value)}</div>
                <div
                  style={{
                    height: 5,
                    marginTop: 2,
                    borderRadius: 3,
                    backgroundColor: C.orange,
                    width: `${(((outs[i].value ?? 0) / maxV) * 100).toFixed(2)}%`,
                  }}
                />
              </div>
            ),
          },
          { label: "frame size", cell: (i) => String(outs[i].refs.length) },
        ]}
      />
      {selItem && selOut ? (
        <>
          <Readouts cols={3}>
            <Readout label="Selected row" value={selItem.row.rep} sub={`${selItem.row.dept}, ${order} = ${selItem.row[order]}`} />
            <Readout label="Frame size" value={String(selOut.refs.length)} sub="rows aggregated" color={C.orange} />
            <Readout label="result" value={fmtN(selOut.value)} color={C.blue} />
          </Readouts>
          <p className="text-sm">{aggText(agg, vals, selOut.value)}</p>
          {preset === "range-unb" && laterPeers > 0 ? (
            <p className="text-sm" style={{ color: "#b45309" }}>
              RANGE works on values, not positions: {laterPeers} tied row(s) after this one share its {order} value, so they are peers and
              are already inside the frame. Tied rows therefore get identical results.
            </p>
          ) : null}
          {(preset === "rows-unb" || preset === "rows-n" || preset === "rows-c") && order === "amount" && selItem.peerEnd > selItem.peerStart ? (
            <p className="text-sm" style={{ color: "#b45309" }}>
              ROWS counts physical positions, and tied rows are in arbitrary order, so their results depend on which one happened to
              come first. Add a unique tiebreaker to ORDER BY to make this deterministic.
            </p>
          ) : null}
        </>
      ) : null}
    </Figure>
  );
}
