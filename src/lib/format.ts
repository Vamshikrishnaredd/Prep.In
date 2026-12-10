/** Format a number for display: fixed digits, no "-0", trailing zeros trimmed when trim = true. */
export function fmt(n: number, digits = 2, trim = false): string {
  if (!Number.isFinite(n)) return n > 0 ? "∞" : n < 0 ? "−∞" : "—";
  let s = n.toFixed(digits);
  if (trim && s.includes(".")) s = s.replace(/\.?0+$/, "");
  if (/^-0(\.0+)?$/.test(s)) s = s.slice(1);
  return s.replace("-", "−");
}

/** Percentage: 0.1234 -> "12.3%". */
export function pct(p: number, digits = 1): string {
  return `${fmt(p * 100, digits)}%`;
}

/** Signed number with explicit + for positives. */
export function signed(n: number, digits = 2): string {
  const s = fmt(n, digits);
  return n > 0 && !s.startsWith("0.00") ? `+${s}` : s;
}
