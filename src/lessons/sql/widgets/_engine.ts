// A tiny "SQL engine" over literal JS arrays. No parser: each widget precomputes the rows of every
// stage with these helpers. Semantics follow PostgreSQL: three-valued logic, NULLs sort as larger
// than every value (ASC → NULLS LAST, DESC → NULLS FIRST), aggregates skip NULLs.

export type Val = string | number | boolean | null;
export type Row = Record<string, Val>;
/** SQL truth value: true, false or UNKNOWN (null). */
export type TV = boolean | null;

export const and3 = (a: TV, b: TV): TV => (a === false || b === false ? false : a === null || b === null ? null : true);
export const or3 = (a: TV, b: TV): TV => (a === true || b === true ? true : a === null || b === null ? null : false);
export const not3 = (a: TV): TV => (a === null ? null : !a);

export type CmpOp = "=" | "<>" | "<" | "<=" | ">" | ">=";

/** Compare two non-null values (numbers numerically, strings lexicographically). */
export function compareVals(a: Val, b: Val): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

/** a <op> b with NULL semantics: any NULL operand gives UNKNOWN. */
export function cmp3(a: Val, op: CmpOp, b: Val): TV {
  if (a === null || b === null) return null;
  const c = compareVals(a, b);
  switch (op) {
    case "=":
      return c === 0;
    case "<>":
      return c !== 0;
    case "<":
      return c < 0;
    case "<=":
      return c <= 0;
    case ">":
      return c > 0;
    default:
      return c >= 0;
  }
}

export type SortKey<T> = { get: (r: T) => Val; desc?: boolean; nulls?: "first" | "last" };

/** Stable ORDER BY with PostgreSQL NULL placement defaults. */
export function orderBy<T>(rows: readonly T[], keys: SortKey<T>[]): T[] {
  const idx = rows.map((r, i) => ({ r, i }));
  idx.sort((A, B) => {
    for (const k of keys) {
      const a = k.get(A.r);
      const b = k.get(B.r);
      const nullsFirst = k.nulls ? k.nulls === "first" : !!k.desc;
      if (a === null && b === null) continue;
      if (a === null) return nullsFirst ? -1 : 1;
      if (b === null) return nullsFirst ? 1 : -1;
      const c = compareVals(a, b);
      if (c !== 0) return k.desc ? -c : c;
    }
    return A.i - B.i;
  });
  return idx.map((x) => x.r);
}

/** GROUP BY: groups in ascending key order (NULL group last), rows in input order. */
export function groupBy<T>(rows: readonly T[], key: (r: T) => Val): { key: Val; rows: T[] }[] {
  const map = new Map<string, { key: Val; rows: T[] }>();
  for (const r of rows) {
    const k = key(r);
    const id = k === null ? "\u0000null" : `${typeof k}:${String(k)}`;
    const g = map.get(id);
    if (g) g.rows.push(r);
    else map.set(id, { key: k, rows: [r] });
  }
  return orderBy([...map.values()], [{ get: (g) => g.key }]);
}

const nonNull = (vs: readonly Val[]) => vs.filter((v): v is number | string | boolean => v !== null);

export const agg = {
  countStar: (vs: readonly Val[]) => vs.length,
  count: (vs: readonly Val[]) => nonNull(vs).length,
  countDistinct: (vs: readonly Val[]) => new Set(nonNull(vs).map(String)).size,
  sum: (vs: readonly Val[]): number | null => {
    const n = nonNull(vs) as number[];
    return n.length ? n.reduce((a, b) => a + b, 0) : null;
  },
  avg: (vs: readonly Val[]): number | null => {
    const n = nonNull(vs) as number[];
    return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null;
  },
  min: (vs: readonly Val[]): Val => {
    const n = nonNull(vs);
    return n.length ? n.reduce((a, b) => (compareVals(a, b) <= 0 ? a : b)) : null;
  },
  max: (vs: readonly Val[]): Val => {
    const n = nonNull(vs);
    return n.length ? n.reduce((a, b) => (compareVals(a, b) >= 0 ? a : b)) : null;
  },
};

/** Round for display without trailing float noise. */
export function round(n: number, d = 2): number {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

/** Day number <-> ISO date (UTC, deterministic). Day 0 = 2024-01-01. */
const EPOCH = Date.UTC(2024, 0, 1);
export function dayToIso(d: number): string {
  return new Date(EPOCH + d * 86400000).toISOString().slice(0, 10);
}
/** Short label like "Jan 03" for a day number. */
export function dayLabel(d: number): string {
  const dt = new Date(EPOCH + d * 86400000);
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][dt.getUTCMonth()];
  return `${m} ${String(dt.getUTCDate()).padStart(2, "0")}`;
}
